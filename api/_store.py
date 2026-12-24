"""Ombor: Vercel'da Upstash Redis (REST), kompyuterda esa oddiy xotira.
Vercel serverless funksiyalari har so'rovda yangidan ishga tushadi, shuning uchun o'yinlar shu yerda saqlanadi."""
import base64
import contextlib
import http.client
import json
import os
import pickle
import time
import urllib.parse

def _env(*ends, has=""):
    # Vercel bazani ulaganda nomga prefiks qo'shishi mumkin (masalan STORAGE_KV_REST_API_URL) — oxiri bo'yicha qidiramiz
    return next((v for k, v in sorted(os.environ.items()) if v and has in v and k.endswith(ends)), None)


URL = _env("KV_REST_API_URL", "REDIS_REST_URL")
TOKEN = _env("KV_REST_API_TOKEN", "REDIS_REST_TOKEN")
_raw = _env("REDIS_URL", "KV_URL", has="upstash.io")
if not (URL and TOKEN) and _raw:
    # Upstash ba'zan faqat rediss://default:PAROL@xost:6379 beradi; REST xuddi shu xost va parol bilan ishlaydi
    _u = urllib.parse.urlparse(_raw)
    URL, TOKEN = f"https://{_u.hostname}", urllib.parse.unquote(_u.password or "")
if not TOKEN:
    URL = None
# Vercel'da bazasiz ishlamaydi: har so'rov boshqa server nusxasiga tushadi va xonalar "yo'qoladi"
MISSING = bool(os.getenv("VERCEL")) and not URL
MEM = {}
_conns = {}  # xost → bo'sh ulanishlar; bir ulanishni bir vaqtda faqat bitta so'rov ishlatadi (Vercel so'rovlarni parallel beradi)


def post(url, body, headers):
    """HTTPS POST, ulanish qayta ishlatiladi: har so'rovda yangi TLS ulanish ochish ~0.1–0.3 s yeydi."""
    u = urllib.parse.urlparse(url)
    for attempt in (0, 1):
        idle = _conns.setdefault(u.netloc, [])
        try:
            c = idle.pop()
        except IndexError:
            c = http.client.HTTPSConnection(u.netloc, timeout=10)
        try:
            c.request("POST", u.path or "/", body=body, headers={**headers, "Content-Type": "application/json"})
            r = c.getresponse()
            out = r.status, r.read()
            idle.append(c)
            return out
        except (http.client.HTTPException, OSError):
            # shortcut: eskirgan ulanish yopilgan bo'lsa bir marta qayta urinamiz (server so'rovni olmagan bo'ladi)
            c.close()
            idle.clear()
            if attempt:
                raise


def pipe(*cmds):
    if not URL:
        return [_mem(*c) for c in cmds]
    status, raw = post(URL.rstrip("/") + "/pipeline", json.dumps([[str(a) for a in c] for c in cmds]).encode(),
                       {"Authorization": f"Bearer {TOKEN}"})
    if status != 200:
        raise RuntimeError(f"Upstash {status}: {raw[:200]!r}")
    out = []
    for r in json.loads(raw):
        if "error" in r:
            raise RuntimeError(r["error"])
        out.append(r["result"])
    return out


def cmd(*c):
    return pipe(c)[0]


def _rng(lst, a, b):
    a, b = int(a), int(b)
    a = max(0, len(lst) + a if a < 0 else a)
    b = len(lst) + b if b < 0 else b
    return lst[a:b + 1]


def _mem(op, key=None, *a):
    # shortcut: lokal sinov uchun Redis'ning kichik qismi, muddat (EX/PX) e'tiborsiz; Vercel'da haqiqiy Redis ishlaydi
    op = op.upper()
    if op == "GET":
        return MEM.get(key)
    if op == "MGET":
        return [MEM.get(k) for k in (key, *a)]
    if op == "SET":
        if "NX" in a and key in MEM:
            return None
        MEM[key] = str(a[0])
        return "OK"
    if op == "DEL":
        return int(MEM.pop(key, None) is not None)
    if op == "INCR":
        MEM[key] = str(int(MEM.get(key, 0)) + 1)
        return int(MEM[key])
    if op == "RPUSH":
        MEM.setdefault(key, []).extend(map(str, a))
        return len(MEM[key])
    if op == "LTRIM":
        MEM[key] = _rng(MEM.get(key, []), *a)
        return "OK"
    if op == "LRANGE":
        return _rng(MEM.get(key, []), *a)
    if op == "HSET":
        MEM.setdefault(key, {})[a[0]] = str(a[1])
        return 1
    if op == "HGET":
        return MEM.get(key, {}).get(a[0])
    if op == "HGETALL":
        return [x for kv in MEM.get(key, {}).items() for x in kv]
    if op == "EXPIRE":
        return 1
    raise ValueError(op)


@contextlib.contextmanager
def lock(name):
    """Ikki o'yinchi bir vaqtda bossa, holat yo'qolmasin."""
    for _ in range(60):
        if cmd("SET", f"lock:{name}", 1, "NX", "PX", 4000):
            break
        time.sleep(0.05)
    try:
        yield
    finally:
        cmd("DEL", f"lock:{name}")


def unpack(v):
    g = pickle.loads(base64.b64decode(v)) if v else None  # faqat o'zimiz yozgan qiymatlar
    return g if hasattr(g, "length") else None  # saytning oldingi versiyasida boshlangan o'yin — eskirgan hisoblanadi


def load(key):
    return unpack(cmd("GET", key))


def save(key, obj, ttl=3 * 86400):
    cmd("SET", key, base64.b64encode(pickle.dumps(obj)).decode(), "EX", ttl)


def record(players, winners):
    """Reyting: faqat Telegram akkauntlari (bot va saytdagi Telegram o'yinchilar bir xil id bilan)."""
    for k, (uid, name) in enumerate(players):
        if not str(uid).isdigit():
            continue  # mehmon
        s = json.loads(cmd("HGET", "stats", str(uid)) or '{"w": 0, "g": 0}')
        s.update(name=name, g=s["g"] + 1, w=s["w"] + (k in winners))
        cmd("HSET", "stats", str(uid), json.dumps(s, ensure_ascii=False))


def top(n=10):
    flat = cmd("HGETALL", "stats") or []
    return sorted((json.loads(v) for v in flat[1::2]), key=lambda s: (-s["w"], s["g"]))[:n]
