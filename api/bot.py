"""Telegram bot (webhook). Vercel har bir xabarni shu funksiyaga yuboradi: /api/bot"""
import hashlib
import json
import os
import sys
import threading
import time
import traceback
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(__file__))
import _store as db  # noqa: E402
from _games import GAMES, LINE  # noqa: E402

TOKEN = os.getenv("BOT_TOKEN", "")
SECRET = hashlib.sha256(TOKEN.encode()).hexdigest()[:32]  # Telegram'dan kelganini tekshirish uchun
SITE = os.getenv("SITE_URL") or f"https://{os.getenv('VERCEL_PROJECT_PRODUCTION_URL', 'localhost')}"
BOT_GAMES = {k: g for k, g in GAMES.items() if not g.live}  # jonli o'yinlar faqat saytda


def tg(method, **data):
    return json.loads(db.post(f"https://api.telegram.org/bot{TOKEN}/{method}", json.dumps(data).encode(), {})[1])


_local = threading.local()  # webhook paytida []: birinchi javob Telegram'ga HTTP javobning o'zida ketadi — bitta so'rov kam, bot tezroq


def reply(method, **data):
    if getattr(_local, "reply", None) == []:
        _local.reply.append({"method": method, **data})
        return {"ok": True}
    return tg(method, **data)


def kb(rows):
    return {"inline_keyboard": [[{"text": t, "callback_data": d} for t, d in row] for row in rows]}


def site_btn(private):
    # web_app tugmasi faqat shaxsiy chatda ishlaydi, guruhda oddiy havola
    return {"text": "🕹 3D/2D o'yinlar saytini ochish", **({"web_app": {"url": SITE}} if private else {"url": SITE})}


def lobby(g):
    """O'yin matni va tugmalari; hali boshlanmagan bo'lsa — uzunligini tanlash qatori ham."""
    text, rows = g.view()
    if not g.ready:
        rows = rows + [[("➖", f"l:{g.key}:-1"), (f"{g.LENS[0]}: {g.length}", f"l:{g.key}:0"), ("➕", f"l:{g.key}:1")]]
    return text, rows


def menu():
    # har qatorda bitta o'yinning ikki varianti: chapda raqib bo'lib, o'ngda sherik bo'lib
    btn = lambda g: (f"{g.emoji} {g.name}", f"j:{g.key}")  # noqa: E731
    rows = [[btn(g), btn(BOT_GAMES[g.pair])] for g in BOT_GAMES.values() if not g.coop]
    text = (f"🎮 <b>O'YINLAR MARKAZI</b>\n{LINE}\n"
            f"Har bir o'yinning ikki turi bor:\n⚔️ <b>chapda</b> — raqib bo'lib\n🤝 <b>o'ngda</b> — sherik bo'lib, bir jamoada\n\n"
            f"🍕 3D pitseriya, 🍚 osh, 🍔 burger, 🏎 poyga, 💥 tanklar, 🏀 basketbol va boshqa jonli o'yinlar — saytda!\n\nO'yinni tanlang 👇")
    return text, rows


def top_text():
    best = db.top()
    medals = ["🥇", "🥈", "🥉"] + [f"{k}." for k in range(4, 11)]
    lines = [f"{m} {s['name']} — <b>{s['w']}</b> g'alaba / {s['g']} o'yin" for m, s in zip(medals, best)]
    return f"🏆 <b>REYTING</b>\n{LINE}\n" + ("\n".join(lines) or "Hali hech kim o'ynamadi. Birinchi bo'ling! 🚀")


def on_message(m):
    text, chat = m.get("text", ""), m["chat"]
    if not text.startswith("/"):
        return
    command = text.split()[0].split("@")[0].lower()
    send = lambda t, markup=None: reply("sendMessage", chat_id=chat["id"], text=t, parse_mode="HTML",  # noqa: E731
                                     reply_markup=markup)
    arg = text.split()[1] if len(text.split()) > 1 else ""
    if command == "/start" and arg.startswith("r") and arg[1:].isalnum() and len(arg) <= 13:
        g = db.load(f"room:{arg[1:]}")
        if g is None:
            return send("😕 Bu o'yin xonasi topilmadi yoki eskirgan.")
        btn = {"text": f"{g.emoji} O'yinga kirish", **({"web_app": {"url": f"{SITE}/?room={arg[1:]}"}}
                                                     if chat["type"] == "private" else {"url": f"{SITE}/?room={arg[1:]}"})}
        host = g.players[0][1] if g.players else "Do'stingiz"
        return send(f"🎮 <b>{host}</b> sizni <b>{g.emoji} {g.name}</b> o'yiniga chaqiryapti!\n{g.LENS[0]}: <b>{g.length} {g.LENS[1]}</b>\n\n<i>{g.about()}</i>",
                    {"inline_keyboard": [[btn]]})
    if command == "/start":
        private = chat["type"] == "private"
        rows = [[site_btn(private)], [{"text": "👥 Do'st bilan o'ynash", "switch_inline_query": ""}],
                [{"text": "🎮 Bot o'yinlari", "callback_data": "menu"}, {"text": "🏆 Reyting", "callback_data": "top"}]]
        name = m.get("from", {}).get("first_name", "do'st").replace("<", "").replace(">", "")
        send(f"👋 Salom, <b>{name}</b>!\n{LINE}\n"
             f"🎮 Bu yerda {len(GAMES)} ta o'yin bor: 3D pitseriya, osh, burger, magazin, mehmonxona, poyga, basketbol, zombi, X-O, viktorina...\n\n"
             "⚔️ <b>Raqib bo'lib</b> — do'stingizni yenging\n🤝 <b>Sherik bo'lib</b> — birga g'alaba qozoning\n"
             "💬 Saytdagi o'yinlarda chat ham bor!\n\n"
             "<b>Qanday o'ynash:</b>\n"
             "1️⃣ «Do'st bilan o'ynash» → do'stingiz chatini tanlang → o'yinni tanlang\n"
             "2️⃣ Ikkalangiz «✅ Qo'shilish» ni bosing\n"
             "3️⃣ 3D/2D o'yinlar uchun saytni oching 👇", {"inline_keyboard": rows})
    elif command in ("/play", "/games", "/oyin"):
        text, rows = menu()
        send(text, kb(rows))
    elif command == "/top":
        send(top_text())


def on_inline(q):
    s = q.get("query", "").lower().strip()
    res = []
    for key, cls in BOT_GAMES.items():
        if s and s not in cls.name.lower():
            continue
        text, rows = lobby(cls())
        res.append({"type": "article", "id": key, "title": f"{cls.emoji} {cls.name}  ·  {'🤝 Sherik' if cls.coop else '⚔️ Raqib'}",
                    "description": cls().about(), "reply_markup": kb(rows),
                    "input_message_content": {"message_text": text, "parse_mode": "HTML"}})
    reply("answerInlineQuery", inline_query_id=q["id"], results=res, cache_time=1, is_personal=True)


def on_callback(q):
    d, u = q.get("data", ""), q["from"]
    answer = lambda t="", alert=False: reply("answerCallbackQuery", callback_query_id=q["id"], text=t, show_alert=alert)  # noqa: E731
    if d == "top":
        return answer(top_text().replace("<b>", "").replace("</b>", "")[:200], True)
    if d == "menu":
        answer()
        text, rows = menu()
        return tg("sendMessage", chat_id=q["message"]["chat"]["id"], text=text, parse_mode="HTML", reply_markup=kb(rows))

    inline_id = q.get("inline_message_id")
    key = inline_id or f"{q['message']['chat']['id']}:{q['message']['message_id']}"
    shot = None
    with db.lock(key):
        g = db.load(f"tg:{key}")
        if d.startswith("j:"):
            if d[2:] not in BOT_GAMES:
                return answer()
            if g is None or g.over:
                g = BOT_GAMES[d[2:]]()
            msg = g.join(u["id"], u.get("first_name", "O'yinchi"))
        elif d.startswith("l:"):  # uzunlikni tanlash: ikkinchi o'yinchi qo'shilguncha
            _, k, step = d.split(":")
            if k not in BOT_GAMES or (g and (g.ready or g.key != k)):
                return answer()
            g = g or BOT_GAMES[k]()
            opts = g.LENS[2]
            g.length = opts[max(0, min(len(opts) - 1, opts.index(g.length) + int(step)))]
            msg = f"{g.LENS[0]}: {g.length} {g.LENS[1]}"
        elif g is None:
            return answer("Bu o'yin eskirgan. /play bilan yangisini boshlang 🙏", True)
        elif g.idx(u["id"]) is None:
            return answer("Siz bu o'yinda emassiz 👀", True)
        elif d == "again":
            g = g.again()
            msg = "🔄 Yangi o'yin!"
        elif g.over:
            return answer("O'yin tugagan")
        else:
            rnd = getattr(g, "rnd", 0)
            try:
                msg = g.move(g.idx(u["id"]), d)
            except (ValueError, IndexError, KeyError):  # soxta callback_data
                return answer()
            if g.over:
                db.record(g.players, g.winners)
            if not g.over and getattr(g, "shot", None) and g.rnd != rnd:
                shot = g.shot
        db.save(f"tg:{key}", g)
    answer(msg or "")
    where = {"inline_message_id": inline_id} if inline_id else {"chat_id": q["message"]["chat"]["id"],
                                                               "message_id": q["message"]["message_id"]}

    def show(g, view=None):
        text, rows = view or lobby(g)
        tg("editMessageText", text=text, parse_mode="HTML", reply_markup=kb(rows), **where)
    if shot:  # raund tugadi: yutgan taxtani bir oz ko'rsatamiz, keyin yangi raund ochiladi
        show(g, shot)
        time.sleep(2)
        g = db.load(f"tg:{key}") or g
    show(g)
    if not g.over and len(getattr(g, "open", ())) == 2:  # juftlik: mos kelmagan kartalar o'zi yopiladi
        time.sleep(1.5)
        with db.lock(key):
            now = db.load(f"tg:{key}")
            if now and now.key == g.key and (now.moves, now.open) == (g.moves, g.open):  # shu orada hech kim yurmagan
                now.hide()
                db.save(f"tg:{key}", now)
                show(now)


def handle(update):
    if "message" in update:
        on_message(update["message"])
    elif "inline_query" in update:
        on_inline(update["inline_query"])
    elif "callback_query" in update:
        on_callback(update["callback_query"])


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if not TOKEN or self.headers.get("X-Telegram-Bot-Api-Secret-Token") != SECRET:
            self.send_response(403)
            return self.end_headers()
        _local.reply = []
        try:
            handle(json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0)))))
        except Exception:  # Telegram xatoli xabarni qayta-qayta yubormasin
            traceback.print_exc()
        body = json.dumps(_local.reply[0]).encode() if _local.reply else b""
        _local.reply = None
        self.send_response(200)
        if body:
            self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.end_headers()
        lines = ["🤖 Bot ishlayapti" if TOKEN else "⚠️ BOT_TOKEN qo'yilmagan",
                 "⚠️ Baza (Upstash Redis) ulanmagan — xonalar yo'qoladi. README: 3-qadam" if db.MISSING else "🗄 Baza ulangan"]
        self.wfile.write("\n".join(lines).encode())
