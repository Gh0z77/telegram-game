"""Kompyuterda sinash: py scripts/dev.py  →  http://localhost:8000  (Redis kerak emas, xotirada ishlaydi)"""
import http.server
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "api"))
import room  # noqa: E402


class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"  # ulanish qayta ishlatiladi: ba'zi Windows himoya dasturlari har yangi ulanishning bir qismini uzib qo'yadi

    def __init__(self, *a, **k):
        super().__init__(*a, directory=os.path.join(ROOT, "public"), **k)

    def do_POST(self):
        if self.path.startswith("/api/room"):
            return room.handler.do_POST(self)
        self.send_error(404)

    def log_message(self, *a):
        pass


http.server.ThreadingHTTPServer.request_queue_size = 128  # bir nechta oynada birdan sinash uchun
print("http://localhost:8000")
http.server.ThreadingHTTPServer(("127.0.0.1", 8000), H).serve_forever()
