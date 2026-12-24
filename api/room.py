"""Sayt o'yinlari API: POST /api/room  {op: list|create|join|move|again|chat|state|pizza, ...}"""
import hashlib
import html
import hmac
import json
import os
import secrets
import sys
import time
import urllib.parse
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(__file__))
import _store as db  # noqa: E402
from _games import GAMES, SHOPS  # noqa: E402

TTL = 6 * 3600
GONE = 30  # soniya: shuncha vaqt aloqasi yo'q o'yinchi chiqib ketgan hisoblanadi
TOKEN = os.getenv("BOT_TOKEN", "")


class Bad(Exception):
    pass


def pid_of(sid):
    # mehmon: brauzer maxfiy sid yuboradi, boshqalar faqat uning xeshini ko'radi — birovning nomidan yurib bo'lmaydi
    return "g" + hashlib.sha256(f"p:{sid}".encode()).hexdigest()[:11]


def tg_user(init_data):
    """Telegram Mini App ichida: initData imzosini bot tokeni bilan tekshiramiz — soxta akkaunt bo'lmaydi."""
    if not init_data or not TOKEN:
        return None
    d = dict(urllib.parse.parse_qsl(init_data, keep_blank_values=True))
    got = d.pop("hash", "")
    check = "\n".join(f"{k}={v}" for k, v in sorted(d.items()))
    secret = hmac.new(b"WebAppData", TOKEN.encode(), hashlib.sha256).digest()
    if not hmac.compare_digest(hmac.new(secret, check.encode(), hashlib.sha256).hexdigest(), got):
        return None
    if time.time() - int(d.get("auth_date", 0)) > 86400:
        return None
    u = json.loads(d.get("user", "{}"))
    return u if u.get("id") else None


PIDS = {}  # xona → o'yinchilar id'lari: iliq serverda hammasi bazaga bitta murojaatda o'qiladi (tezroq va Upstash limitini tejaydi)


def rt_keys(rid, g):
    return [f"rt:{rid}:{p[0]}" for p in g.players]


def state(rid, g, pid, after=0, chat_raw=None, rts=()):
    text, rows = g.view()
    if chat_raw is None:
        chat_raw = db.cmd("LRANGE", f"chat:{rid}", -50, -1)
    chat = [{"id": m["id"], "n": m["n"], "t": m["t"], "mine": m["p"] == pid}
            for m in map(json.loads, chat_raw or []) if m["id"] > after]
    return {"room": rid, "game": g.key, "me": g.idx(pid), "ready": g.ready, "over": g.over, "winners": g.winners,
            "players": [p[1] for p in g.players], "text": text, "rows": rows, "chat": chat, "now": time.time(),
            "len": g.length, "v": g.v, "turn": g.turn if g.turns and g.ready and not g.over else None, "result": g.result,
            "ui": g.ui(g.idx(pid)) if g.ready and not g.live else None,
            "live": {"seed": g.seed, "t0": g.t0, "res": g.res, "target": g.goal(g.length)} if g.live and g.ready else None,
            "rt": [json.loads(v) if v else None for v in rts]}


def gone(rid, g, me):
    """Men tugatdim, raqib esa GONE soniyadan beri jim — uni cheksiz kutmaymiz."""
    if not (g.live and g.ready) or g.res[me] is None or time.time() < g.t0 + GONE:
        return False
    v = db.cmd("GET", rt_keys(rid, g)[1 - me])
    return not v or time.time() - json.loads(v)["at"] > GONE


def handle(b):
    op = b.get("op")
    if op == "list":
        return {"db_missing": db.MISSING, "games": [{"key": k, "name": g.name, "emoji": g.emoji, "rules": g.rules, "coop": g.coop, "live": g.live,
                           "dim": getattr(g, "dim", ""), "file": getattr(g, "file", ""), "pair": g.pair, "own": SHOPS.get(k),
                           "len": g.LENS, "goals": [g.goal(n) for n in g.LENS[2]]} for k, g in GAMES.items()]}
    if op == "top":
        return {"top": db.top(20)}
    if op == "judge":  # kompyuter bilan mashq: natijani o'yinning o'z qoidasi bilan hisoblaymiz (reytingga yozilmaydi)
        cls = GAMES.get(b.get("game"))
        if not cls or not cls.live:
            raise Bad("game")
        g = cls([("me", html.escape(str(b.get("name") or "Siz")[:20])), ("bot", "Robot 🤖")], b.get("len"))
        res = []
        for v in (b.get("a"), b.get("b")):
            v = cls.worst if v is None else float(v)
            if v != v or not 0 <= v <= 10 ** 5:
                raise Bad("value")
            res.append(round(v, 2))
        g.res = res
        g.decide(*res)
        return {"text": g.view()[0].split("\n", 2)[2], "winners": g.winners}
    user = tg_user(str(b.get("tg", "")))
    if user:
        pid = str(user["id"])  # botdagi bilan bir xil id — reyting umumiy
        name = " ".join(filter(None, [user.get("first_name"), user.get("last_name")])).strip()[:20] or "O'yinchi"
    else:
        sid = str(b.get("sid", ""))
        if not 16 <= len(sid) <= 64:
            raise Bad("sid")
        pid = pid_of(sid)
        name = str(b.get("name") or "").strip()[:20] or "O'yinchi"
    if op == "me":
        return {"tg": bool(user), "name": name}

    if op in ("save", "pizza"):  # o'z biznesim: Telegram akkauntiga muddatsiz saqlanadi, mehmonniki faqat o'z telefonida turadi ("pizza" — eski sahifalar uchun)
        shop = b.get("game") if op == "save" else "pizza"
        if shop not in SHOPS:
            raise Bad("game")
        if not user:
            return {"guest": True}
        key, new = f"{shop}:{pid}", b.get("save")
        if new is None:
            return {"save": json.loads(db.cmd("GET", key) or "null")}
        age = lambda d: (d["total"], -d["money"], d["day"])  # qaysi nusxa keyingi (pizza-sim.js va craft-sim.js dagi newer bilan bir xil)
        if not isinstance(new, dict) or any(not isinstance(new.get(k), int) for k in ("total", "money", "day")) or len(json.dumps(new)) > 2000:
            raise Bad("save")
        with db.lock(key):  # kechikib kelgan eski nusxa yangisini bosib ketmasin
            old = json.loads(db.cmd("GET", key) or "null")
            if old and age(old) > age(new):
                return {"save": old}
            db.cmd("SET", key, json.dumps(new))
        return {"save": new}

    if op == "create":
        if b.get("game") not in GAMES:
            raise Bad("game")
        rid = secrets.token_hex(3)
        g = GAMES[b["game"]](None, b.get("len"))
        g.join(pid, name)
        db.save(f"room:{rid}", g, TTL)
        return state(rid, g, pid)

    rid = str(b.get("room", ""))
    if not (rid.isalnum() and len(rid) <= 12):
        raise Bad("room")
    key = f"room:{rid}"

    if op in ("join", "move", "again"):
        msg = None
        with db.lock(key):
            g = db.load(key)
            if g is None:
                return {"error": "Xona topilmadi yoki eskirgan 😕"}
            if op == "join":
                msg = g.join(pid, name)
            elif g.idx(pid) is None:
                msg = "Siz bu o'yinda emassiz 👀"
            elif op == "again":
                if g.over:
                    v, g = g.v, g.again()
                    g.v = v
            elif not g.over:
                data = str(b.get("data", ""))[:40]
                try:
                    if data == "timeout" and gone(rid, g, g.idx(pid)):
                        g.timeout()
                    else:
                        msg = g.move(g.idx(pid), data)
                except (ValueError, IndexError, KeyError):
                    msg = "?"
                if g.over:
                    db.record(g.players, g.winners)
            g.v += 1
            db.save(key, g, TTL)
        return {**state(rid, g, pid, int(b.get("after", 0))), "msg": msg}

    rt, ids = b.get("rt"), PIDS.get(rid, ())
    rt = json.dumps({**rt, "at": round(time.time(), 2)}) if op == "state" and isinstance(rt, dict) else ""  # at — server vaqti: aloqa uzilganini shundan bilamiz
    put = ("SET", f"rt:{rid}:{pid}", rt, "EX", 120) if 0 < len(rt) <= 8000 else None  # kesilgan JSON o'qilmay qoladi, shuning uchun kesmaymiz
    known = put and pid in ids
    todo = [("MGET", key, *(f"rt:{rid}:{p}" for p in ids if known))]
    todo += [("LRANGE", f"chat:{rid}", -50, -1)] * (not b.get("quiet")) + [put] * bool(known)
    (raw, *rts), *rest = db.pipe(*todo)
    chat_raw = [] if b.get("quiet") else rest[0]
    g = db.unpack(raw)
    if g is None:
        return {"error": "Xona topilmadi yoki eskirgan 😕"}
    if op == "chat":
        chat_raw = None
        text = str(b.get("text", "")).strip()[:200]
        if text:
            n = db.cmd("INCR", f"chatn:{rid}")
            db.pipe(("RPUSH", f"chat:{rid}", json.dumps({"id": n, "n": name, "t": text, "p": pid}, ensure_ascii=False)),
                    ("LTRIM", f"chat:{rid}", -50, -1), ("EXPIRE", f"chat:{rid}", TTL), ("EXPIRE", f"chatn:{rid}", TTL))
    elif op != "state":
        raise Bad("op")
    if known:
        rts = [dict(zip(ids, rts)).get(p[0]) for p in g.players]  # "yana" bosilganda o'yinchilar o'rni almashadi
    elif put and g.idx(pid) is not None:
        rts = db.pipe(put, ("MGET", *rt_keys(rid, g)))[1]
        if g.ready:
            if len(PIDS) > 500:
                PIDS.clear()
            PIDS[rid] = [p[0] for p in g.players]
    return state(rid, g, pid, int(b.get("after", 0)), chat_raw, rts)


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            n = int(self.headers.get("Content-Length", 0))
            if n > 16000:
                raise Bad("size")
            code, out = 200, handle(json.loads(self.rfile.read(n)))
        except (Bad, ValueError, TypeError, AttributeError) as e:
            code, out = 400, {"error": f"Noto'g'ri so'rov ({e})"}
        body = json.dumps(out, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
