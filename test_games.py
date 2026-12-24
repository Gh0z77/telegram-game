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

# to'liq sinov ~1 daqiqa; bo'lib, parallel ishlatish mumkin: py test_games.py 0/4 ... 3/4
part, of = map(int, (sys.argv[1] if len(sys.argv) > 1 else "0/1").split("/"))
for key, cls in list(GAMES.items())[part::of]:
    title, unit, opts, usual = cls.LENS
    assert usual in opts and list(opts) == sorted(set(opts)), key
    assert cls(None, "x").length == cls(None, 10 ** 9).length == cls().length == usual  # begona qiymat — odatdagisi
    if "{}" in cls.rules:
        goals = [cls.goal(n) for n in opts]
        assert goals == sorted(goals) and goals[0] > 0, (key, goals)
    for trial in range(300):
        g = cls(None, opts[trial % len(opts)])
        assert g.length == opts[trial % len(opts)] and "{}" not in g.about()
        text, rows = g.view()
        assert rows == [[("✅ Qo'shilish", f"j:{key}")]], key
        g = pickle.loads(pickle.dumps(g))  # bazaga saqlanib, qayta o'qiladi
        g.join(1, "Ali"); assert "Siz allaqachon" in g.join(1, "Ali"); g.join(2, "<Vali>")
        assert "&lt;Vali&gt;" in g.view()[0]
        for step in range(30000):
            if g.over:
                break
            data = [d for row in g.view()[1] for _, d in row] or [f"done:{random.randint(1, 99)}"]
            g.move(random.randint(0, 1), random.choice(data))
        assert g.over, (key, "tugamadi")
        assert len(g.view()[0]) < 4096 and g.view()[1][-1] == [("🔄 Yana o'ynash", "again")]
        assert all(len(d.encode()) <= 64 for row in g.view()[1] for _, d in row)
        again = g.again(); assert again.ready and not again.over and again.length == g.length and again.players == g.players[::-1]
    print(f"✅ {cls.emoji} {cls.name}")

# raundlar: hisob yig'iladi, yutgan taxta alohida ko'rsatiladi, hal bo'lgan zahoti tugaydi
g = GAMES["xo"]([(1, "Ali"), (2, "Vali")], 3)
play = lambda *m: [g.move(g.turn, c) for c in m]  # noqa: E731
play("00", "10", "01", "11", "02")
assert g.score == [1, 0] and g.rnd == 1 and not g.over and g.turn == 1 and g.past["w"] == 0 and g.past["win"] and not any(map(any, g.b))
assert "1-raund" in g.shot[0] and "Ali yutdi" in g.shot[0] and all(d == "-" for row in g.shot[1] for _, d in row)
play("00", "10", "01", "11", "20", "12")  # Vali boshlaydi, Ali ikkinchi raundni ham yutadi
assert g.over and g.winners == [0] and g.score == [2, 0] and g.rnd == 1
for w, res in (([0, 1, None], []), ([None, None, 1], [1]), ([None] * 3, [])):
    g = GAMES["xo"]([(1, "Ali"), (2, "Vali")], 3)
    [g.close(x) for x in w]
    assert g.over and g.winners == res, (w, g.winners)
print("Hammasi joyida!")
