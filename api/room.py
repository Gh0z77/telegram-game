"""Sayt o'yinlari API: POST /api/room  {op: list|create|join|move|again|chat|state, ...}"""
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
from _games import GAMES  # noqa: E402

TTL = 6 * 3600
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


def state(rid, g, pid, after=0):
    text, rows = g.view()
    cmds = [("LRANGE", f"chat:{rid}", -50, -1)]
    if g.players:
        cmds.append(("MGET", *[f"rt:{rid}:{p[0]}" for p in g.players]))
    chat_raw, *rts = db.pipe(*cmds)
    chat = [{"id": m["id"], "n": m["n"], "t": m["t"], "mine": m["p"] == pid}
            for m in map(json.loads, chat_raw or []) if m["id"] > after]
    return {"room": rid, "game": g.key, "me": g.idx(pid), "ready": g.ready, "over": g.over, "winners": g.winners,
            "players": [p[1] for p in g.players], "text": text, "rows": rows, "chat": chat, "now": time.time(),
            "live": {"seed": g.seed, "t0": g.t0, "res": g.res} if g.live and g.ready else None,
            "rt": [json.loads(v) if v else None for v in (rts[0] if rts else [])]}


def handle(b):
    op = b.get("op")
    if op == "list":
        return {"db_missing": db.MISSING, "games": [{"key": k, "name": g.name, "emoji": g.emoji, "rules": g.rules, "coop": g.coop, "live": g.live,
                           "dim": getattr(g, "dim", ""), "file": getattr(g, "file", ""), "pair": g.pair} for k, g in GAMES.items()]}
    if op == "top":
        return {"top": db.top(20)}
    if op == "judge":  # kompyuter bilan mashq: natijani o'yinning o'z qoidasi bilan hisoblaymiz (reytingga yozilmaydi)
        cls = GAMES.get(b.get("game"))
        if not cls or not cls.live:
            raise Bad("game")
        g = cls([("me", html.escape(str(b.get("name") or "Siz")[:20])), ("bot", "Robot 🤖")])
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

    if op == "create":
        if b.get("game") not in GAMES:
            raise Bad("game")
        rid = secrets.token_hex(3)
        g = GAMES[b["game"]]()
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
                    g = type(g)(g.players[::-1])
            elif not g.over:
                try:
                    msg = g.move(g.idx(pid), str(b.get("data", ""))[:40])
                except (ValueError, IndexError, KeyError):
                    msg = "?"
                if g.over:
                    db.record(g.players, g.winners)
            db.save(key, g, TTL)
        return {**state(rid, g, pid, int(b.get("after", 0))), "msg": msg}

    g = db.load(key)
    if g is None:
        return {"error": "Xona topilmadi yoki eskirgan 😕"}
    if op == "chat":
        text = str(b.get("text", "")).strip()[:200]
        if text:
            n = db.cmd("INCR", f"chatn:{rid}")
            db.pipe(("RPUSH", f"chat:{rid}", json.dumps({"id": n, "n": name, "t": text, "p": pid}, ensure_ascii=False)),
                    ("LTRIM", f"chat:{rid}", -50, -1), ("EXPIRE", f"chat:{rid}", TTL), ("EXPIRE", f"chatn:{rid}", TTL))
    elif op != "state":
        raise Bad("op")
    rt = b.get("rt")
    rt_json = json.dumps(rt) if isinstance(rt, dict) else ""
    if rt_json and len(rt_json) <= 8000 and g.idx(pid) is not None:  # kesilgan JSON o'qilmay qoladi, shuning uchun kesmaymiz
        db.cmd("SET", f"rt:{rid}:{pid}", rt_json, "EX", 120)
    return state(rid, g, pid, int(b.get("after", 0)))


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
        self.end_headers()
        self.wfile.write(body)
