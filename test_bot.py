"""Bot webhook'ini Telegram'siz sinaydi: py test_bot.py"""
import io
import os
import sys

os.environ["BOT_TOKEN"] = "123:TEST"
sys.path.insert(0, "api")
import bot  # noqa: E402

calls = []
bot.tg = lambda method, **d: calls.append((method, d)) or {"ok": True}
ali, vali = {"id": 1, "first_name": "Ali"}, {"id": 2, "first_name": "Vali"}
chat = {"id": -100, "type": "group"}

bot.handle({"message": {"text": "/start", "chat": {"id": 1, "type": "private"}, "from": ali}})
assert calls[-1][0] == "sendMessage" and "web_app" in calls[-1][1]["reply_markup"]["inline_keyboard"][0][0]
bot.handle({"message": {"text": "/play@bot", "chat": chat, "from": ali}})
keys = [b["callback_data"] for row in calls[-1][1]["reply_markup"]["inline_keyboard"] for b in row]
assert "j:xo" in keys and "j:race" not in keys  # jonli o'yinlar faqat saytda

bot.handle({"inline_query": {"id": "q", "query": "", "from": ali}})
assert calls[-1][0] == "answerInlineQuery" and len(calls[-1][1]["results"]) == len(bot.BOT_GAMES)

msg = {"chat": chat, "message_id": 7}
cb = lambda u, d: bot.handle({"callback_query": {"id": "c", "from": u, "data": d, "message": msg}})  # noqa: E731
chips = lambda: [b["text"] for b in calls[-1][1]["reply_markup"]["inline_keyboard"][1]]  # noqa: E731
cb(ali, "j:xo")
assert chips()[1].endswith(": 3"), chips()
cb(vali, "l:xo:-1"); assert chips()[1].endswith(": 1")
cb(vali, "l:xo:-1"); assert chips()[1].endswith(": 1")  # chegaradan chiqmaydi
cb(vali, "j:xo")
cb(ali, "l:xo:1"); assert bot.db.load("tg:-100:7").length == 1  # boshlangan o'yinda o'zgarmaydi
cb(vali, "00"); assert calls[-2][1]["text"].startswith("⏳")
for u, d in [(ali, "00"), (vali, "10"), (ali, "01"), (vali, "11"), (ali, "02")]:
    cb(u, d)
assert "Ali" in calls[-1][1]["text"] and "g'olib" in calls[-1][1]["text"]
assert "Ali" in bot.top_text() and "1</b> g'alaba" in bot.top_text()
cb({"id": 3, "first_name": "X"}, "again"); assert calls[-1][1]["show_alert"]  # begona odam

# bir necha raund: yutgan taxta bir oz ko'rinib turadi, keyin yangi raund ochiladi
bot.time = type("T", (), {"sleep": staticmethod(lambda s: None)})
msg["message_id"] = 9
cb(ali, "j:xo"); cb(vali, "j:xo")
for u, d in [(ali, "00"), (vali, "10"), (ali, "01"), (vali, "11")]:
    cb(u, d)
n = len(calls)
cb(ali, "02")
end, new = [d for m, d in calls[n:] if m == "editMessageText"]
assert "1-raund" in end["text"] and "Raund 2/3" in new["text"] and "1 : 0" in new["text"]
assert all(b["callback_data"] == "-" for row in end["reply_markup"]["inline_keyboard"] for b in row)
cb(ali, "-")  # eski taxtaning tugmasi hech narsa qilmaydi
assert bot.db.load("tg:-100:9").rnd == 1

# juftlik: mos kelmagan ikki karta keyingi yurishni kutmasdan o'zi yopiladi
msg["message_id"] = 8
cb(ali, "j:memvs"); cb(vali, "j:memvs")
cards = bot.db.load("tg:-100:8").cards
b = next(k for k in range(1, 20) if cards[k] != cards[0])
n = len(calls)
cb(ali, "m0"); cb(ali, f"m{b}")
shown = [sum(x["text"] != "❔" for row in d["reply_markup"]["inline_keyboard"] for x in row)
         for m, d in calls[n:] if m == "editMessageText"]
assert shown == [1, 2, 0], shown
assert bot.db.load("tg:-100:8").turn == 1


# --- sayt: Telegram akkaunti bilan kirish (initData imzosi), umumiy reyting, /start r<xona> ---
import hashlib, hmac, json, time, urllib.parse  # noqa: E401,E402
import room  # noqa: E402


def init_data(user, token="123:TEST", age=0):
    d = {"auth_date": str(int(time.time()) - age), "query_id": "q", "user": json.dumps(user)}
    check = "\n".join(f"{k}={v}" for k, v in sorted(d.items()))
    secret = hmac.new(b"WebAppData", token.encode(), hashlib.sha256).digest()
    return urllib.parse.urlencode({**d, "hash": hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()})


assert room.handle({"op": "me", "tg": init_data(vali)}) == {"tg": True, "name": "Vali"}
assert room.handle({"op": "me", "tg": init_data(vali, token="9:FAKE"), "sid": "x" * 20, "name": "Soxta"})["tg"] is False
assert room.handle({"op": "me", "tg": init_data(vali, age=90000), "sid": "x" * 20})["tg"] is False  # eskirgan
s = room.handle({"op": "create", "game": "stack", "tg": init_data(vali)})
rid = s["room"]
room.handle({"op": "join", "room": rid, "data": "j:stack", "sid": "g" * 20, "name": "Mehmon"})
assert room.handle({"op": "move", "room": rid, "data": "done:12", "tg": init_data(vali)})["msg"] is None
r = room.handle({"op": "move", "room": rid, "data": "done:3", "sid": "g" * 20})
assert r["over"] and r["winners"] == [0]
top = {t["name"]: t for t in room.handle({"op": "top"})["top"]}
assert top["Vali"]["w"] == 1 and "Mehmon" not in top  # botdagi Vali bilan bitta hisob, mehmon reytingga tushmaydi

# kompyuter bilan mashq: natija o'yin qoidasi bilan, reytingga yozilmaydi
j = room.handle({"op": "judge", "game": "race", "len": 3, "a": 80, "b": 95.5, "name": "Ali"})
assert j["winners"] == [0] and "Robot" in j["text"]
assert room.handle({"op": "judge", "game": "baseco", "len": 10, "a": 1015, "b": 700})["winners"] == []
assert room.handle({"op": "judge", "game": "baseco", "len": 10, "a": 1015, "b": 1001})["winners"] == [0, 1]
assert room.handle({"op": "judge", "game": "tank", "a": None, "b": 40})["winners"] == [1]  # chiqib ketgan — eng yomon natija
assert "Robot" not in json.dumps(room.handle({"op": "top"}))

# uzunlik: o'yinchi tanlaydi, begona qiymat — odatdagisi; ro'yxatda jamoa maqsadi har uzunlik uchun
info = {g["key"]: g for g in room.handle({"op": "list"})["games"]}
assert all(len(g["goals"]) == len(g["len"][2]) and g["len"] == info[g["pair"]]["len"] for g in info.values())
A, B = {"sid": "a" * 20, "name": "Ali"}, {"sid": "b" * 20, "name": "Vali"}
s = room.handle({"op": "create", "game": "spaceco", "len": 7, **A})
assert s["len"] == 7 and room.handle({"op": "create", "game": "spaceco", "len": 999, **A})["len"] == 3
rid2 = s["room"]
s = room.handle({"op": "join", "room": rid2, "data": "j:spaceco", **B})
assert s["live"]["target"] == info["spaceco"]["goals"][info["spaceco"]["len"][2].index(7)]

# jonli o'yin so'rovi: birinchisidan keyin hammasi bazaga bitta murojaatda; "quiet" bo'lsa chat o'qilmaydi
seen = []
pipe = room.db.pipe
room.db.pipe = lambda *c: seen.append([x[0] for x in c]) or pipe(*c)
poll = lambda who, v, **kw: room.handle({"op": "state", "room": rid2, "rt": {"v": v}, **who, **kw})  # noqa: E731
poll(A, 1); poll(B, 2)
room.handle({"op": "chat", "room": rid2, "text": "salom", **A})
seen.clear()
s = poll(A, 3, quiet=True)
assert seen == [["MGET", "SET"]] and s["rt"][1]["v"] == 2 and s["chat"] == [], (seen, s["rt"])
s = poll(B, 4)
assert s["rt"][0]["v"] == 3 and [m["t"] for m in s["chat"]] == ["salom"]
s = poll({"sid": "z" * 20}, 666)  # begona odam holatni ko'radi, lekin o'zinikini yoza olmaydi
assert s["me"] is None and len(s["rt"]) == 0 and f"rt:{rid2}:{room.pid_of('z' * 20)}" not in room.db.MEM and sum(k.startswith(f"rt:{rid2}:") for k in room.db.MEM) == 2
room.db.pipe = pipe

# doimiy pitseriya: mehmonniki telefonida, Telegram foydalanuvchisiniki serverda; eski nusxa yangisini bosib ketmaydi
def pizza(save=None, **kw):
    return room.handle({"op": "pizza", **({"save": save} if save is not None else {}), **(kw or {"tg": init_data(vali)})})


cafe = {"v": 1, "money": 40, "total": 90, "day": 3, "up": {"oven": 1}, "ing": ["red"]}
assert pizza({"total": 5}, sid="g" * 20) == {"guest": True} and pizza() == {"save": None}
assert pizza(cafe) == {"save": cafe} and pizza() == {"save": cafe}
assert pizza({**cafe, "total": 80}) == {"save": cafe} and pizza({**cafe, "money": 90, "up": {}}) == {"save": cafe}  # sotib olingan narsa yo'qolmaydi
assert pizza({**cafe, "day": 4})["save"]["day"] == 4 and pizza()["save"]["day"] == 4
for bad in ["x", [], {"total": "9", "money": 1, "day": 1}, {**cafe, "total": 999, "ing": ["z" * 3000]}]:
    try:
        pizza(bad)
        raise SystemExit(f"yomon saqlash o'tib ketdi: {str(bad)[:40]}")
    except room.Bad:
        pass
assert pizza()["save"]["total"] == 90


# avtomoyka, shashlikxona, kulolchilik: har birining puli alohida turadi
def shop(game, save=None):
    return room.handle({"op": "save", "game": game, "tg": init_data(vali), **({"save": save} if save else {})})


pots = {"total": 7, "money": 7, "day": 1}
assert shop("kulol") == {"save": None} and shop("kulol", pots) == shop("kulol") == {"save": pots}
assert shop("pizza") == pizza() and shop("moyka") == shop("kabob") == {"save": None}
for bad in ("hoop", "room", None):
    try:
        shop(bad)
        raise SystemExit(f"begona kalitga saqlandi: {bad}")
    except room.Bad:
        pass
assert {g["key"] for g in room.handle({"op": "list"})["games"] if g.get("own")} == set(room.SHOPS)

bot.handle({"message": {"text": f"/start r{rid}", "chat": {"id": 2, "type": "private"}, "from": vali}})
btn = calls[-1][1]["reply_markup"]["inline_keyboard"][0][0]
assert btn["web_app"]["url"].endswith(f"/?room={rid}") and "Minora" in calls[-1][1]["text"]
bot.handle({"message": {"text": "/start rzzz", "chat": {"id": 2, "type": "private"}, "from": vali}})
assert "topilmadi" in calls[-1][1]["text"]


class Req:  # webhook maxfiy kaliti tekshiruvi
    def __init__(self, secret, body=b"{}"):
        self.headers = {"X-Telegram-Bot-Api-Secret-Token": secret, "Content-Length": str(len(body))}
        self.rfile = io.BytesIO(body)
        self.wfile = io.BytesIO()
        self.code = None
        self.send_response = lambda c: setattr(self, "code", c)
        self.send_header = lambda k, v: None
        self.end_headers = lambda: None


for secret, code in [("wrong", 403), (bot.SECRET, 200)]:
    r = Req(secret)
    bot.handler.do_POST(r)
    assert r.code == code, (secret, r.code)

# tezlik: /start javobi alohida so'rovsiz, webhook javobining o'zida qaytadi
n = len(calls)
r = Req(bot.SECRET, json.dumps({"message": {"text": "/start", "chat": {"id": 5, "type": "private"}, "from": {"first_name": "Ali"}}}).encode())
bot.handler.do_POST(r)
out = json.loads(r.wfile.getvalue())
assert out["method"] == "sendMessage" and out["chat_id"] == 5 and len(calls) == n and bot._local.reply is None
# baza kalitlari: Vercel prefiks qo'shsa ham topiladi; Vercel'da bazasiz — ogohlantirish
import importlib  # noqa: E402
import _store  # noqa: E402
os.environ.update(VERCEL="1", STORAGE_KV_REST_API_URL="https://a.upstash.io", STORAGE_KV_REST_API_TOKEN="t")
importlib.reload(_store)
assert (_store.URL, _store.TOKEN, _store.MISSING) == ("https://a.upstash.io", "t", False)
for k in ("STORAGE_KV_REST_API_URL", "STORAGE_KV_REST_API_TOKEN"):
    del os.environ[k]
importlib.reload(_store)
assert _store.URL is None and _store.MISSING
print("Bot: hammasi joyida!")
