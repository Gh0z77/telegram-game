"""Har bir o'yinni tasodifiy yurishlar bilan oxirigacha o'ynatadi: py test_games.py"""
import pickle
import random
import sys; sys.path.insert(0, "api")
from _games import GAMES, line_win, strike

assert line_win([[0, 0, 0], [None] * 3, [None] * 3], 3, 0)
assert line_win([[1, None, None], [None, 1, None], [None, None, 1]], 3, 1)
assert not line_win([[0, 1, 0], [1, 0, 1], [1, 0, 1]], 3, 0)

# aniq zarba kuchliroq, mo'ljalsiz kuchli zarba esa doim xato
assert min(strike("atk:100") for _ in range(50)) >= 20 > max(strike("atk:0") for _ in range(50))
assert strike("pow:100") == 38 and strike("pow:40") == 0 and strike("pow:999") == 38

for key, cls in GAMES.items():
    for trial in range(300):
        g = cls()
        text, rows = g.view()
        assert rows == [[("✅ Qo'shilish", f"j:{key}")]], key
        g = pickle.loads(pickle.dumps(g))  # bazaga saqlanib, qayta o'qiladi
        g.join(1, "Ali"); assert "Siz allaqachon" in g.join(1, "Ali"); g.join(2, "<Vali>")
        assert "&lt;Vali&gt;" in g.view()[0]
        for step in range(3000):
            if g.over:
                break
            data = [d for row in g.view()[1] for _, d in row] or [f"done:{random.randint(1, 99)}"]
            g.move(random.randint(0, 1), random.choice(data))
        assert g.over, (key, "tugamadi")
        assert len(g.view()[0]) < 4096 and g.view()[1][-1] == [("🔄 Yana o'ynash", "again")]
        assert all(len(d.encode()) <= 64 for row in g.view()[1] for _, d in row)
        again = cls(g.players[::-1]); assert again.ready and not again.over
    print(f"✅ {cls.emoji} {cls.name}")
print("Hammasi joyida!")
