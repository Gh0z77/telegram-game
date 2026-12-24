"""O'yinlar mantiqi. Telegramdan mustaqil: har bir o'yin matn + tugmalar qaytaradi."""
import html
import random
import time

LINE = "━━━━━━━━━━━━━━━━"

# O'yin uzunligini o'yinchining o'zi tanlaydi: (nomi, birligi, variantlar, odatdagisi)
TIME = ("⏱ O'yin vaqti", "daqiqa", (1, 2, 3, 5, 7, 10, 15, 20), 3)
LONG = ("⏱ O'yin vaqti", "daqiqa", (2, 3, 5, 7, 10, 15, 20, 30), 5)  # oshxona va do'konlar
ROUNDS = ("🔁 Nechta raund", "raund", (1, 3, 5, 7, 10, 15), 3)
POINTS = ("🎯 Necha ochkogacha", "ochko", (3, 5, 7, 10, 15, 20), 5)
ASKS = ("❓ Nechta savol", "ta savol", (5, 10, 15, 20, 25, 30), 10)


def bar(hp, mx=100, n=10):
    full = max(0, min(n, round(hp / mx * n)))
    color = "🟩" if hp > mx / 2 else "🟨" if hp > mx / 4 else "🟥"
    return color * full + "⬛" * (n - full)


def line_win(b, n, p):
    """b — 2D ro'yxat; p — o'yinchi. n ta ketma-ket bo'lsa — o'sha kataklar, bo'lmasa []."""
    rows, cols = len(b), len(b[0])
    for r in range(rows):
        for c in range(cols):
            for dr, dc in ((0, 1), (1, 0), (1, 1), (1, -1)):
                if all(0 <= r + dr * k < rows and 0 <= c + dc * k < cols and b[r + dr * k][c + dc * k] == p
                       for k in range(n)):
                    return [[r + dr * k, c + dc * k] for k in range(n)]
    return []


class Game:
    key = name = emoji = rules = ""
    coop = False   # True — sherik bo'lib, False — raqib bo'lib
    turns = True   # navbat bilanmi yoki bir vaqtda
    live = False   # True — faqat saytda (real vaqt)
    LENS = TIME
    RATE = 0       # sherik rejimi: tanlangan uzunlikning bir birligiga jamoa maqsadi
    v = 0          # har o'zgarishda oshadi: sayt kechikib kelgan eski javobni shu orqali taniydi

    def __init__(self, players=None, length=None):
        self.players = list(players or [])  # [(uid, ism)]
        self.length = next((n for n in self.LENS[2] if n == length), self.LENS[3])
        self.turn = 0
        self.over = False
        self.result = ""
        self.winners = []
        self.last = ""
        if self.ready:
            self.start()

    @classmethod
    def goal(cls, n):
        """n uzunlikdagi o'yinda jamoa birga nechta yig'ishi kerak."""
        return round(cls.RATE * n)

    def about(self):
        return self.rules.replace("{}", str(self.goal(self.length)))

    def again(self):
        """Shu o'yinchilar va shu uzunlik bilan yangi o'yin; birinchi yurish almashadi."""
        return type(self)(self.players[::-1], self.length)

    @property
    def ready(self):
        return len(self.players) == 2

    def join(self, uid, name):
        if self.idx(uid) is not None:
            return "Siz allaqachon qo'shilgansiz 👌"
        if self.ready:
            return "O'yin to'lgan 😕"
        self.players.append((uid, html.escape(name)))
        if self.ready:
            self.start()
        return "Qo'shildingiz! 🎉"

    def idx(self, uid):
        return next((i for i, p in enumerate(self.players) if p[0] == uid), None)

    def pname(self, i):
        return self.players[i][1]

    def need_turn(self, i):
        if i != self.turn:
            return f"⏳ Hozir {self.pname(self.turn)} navbati"

    def status(self):
        if self.over:
            return self.result
        return f"🟢 NAVBAT: <b>{self.pname(self.turn)}</b> 👈" if self.turns else ""

    def ui(self, i):
        """Sayt uchun holat (matn emas, ma'lumot): i — so'ragan o'yinchi. Yashirin narsalar bu yerga qo'shilmaydi."""
        return {}

    def vs(self, a="👤", b="👤"):
        if self.coop:
            return f"🤝 {a} {self.pname(0)} + {self.pname(1)}   vs   {b} Robot"
        return f"{a} {self.pname(0)}   vs   {b} {self.pname(1)}"

    def win(self, i):
        self.over, self.winners = True, [i]
        self.result = f"🏆 <b>{self.pname(i)}</b> g'olib bo'ldi! 🎉"

    def draw(self):
        self.over, self.result = True, "🤝 <b>Durang!</b>"

    def team(self, ok):
        self.over, self.winners = True, [0, 1] if ok else []
        self.result = "🎉 <b>Jamoa yutdi!</b> Zo'r hamkorlik! 💪" if ok else "💀 <b>Jamoa yutqazdi...</b> Yana urinib ko'ring!"

    def head(self):
        mode = "🤝 Sherik bo'lib" if self.coop else "⚔️ Raqib bo'lib"
        return f"{self.emoji} <b>{self.name}</b>  ·  {mode}\n{LINE}\n"

    def view(self):
        head = self.head()
        if not self.ready:
            who = "\n".join(f"👤 {k + 1}. {self.pname(k)}" for k in range(len(self.players)))
            wait = "\n".join(f"⏳ {k + 1}. <i>kutilmoqda...</i>" for k in range(len(self.players), 2))
            text = f"{head}<i>{self.about()}</i>\n\n{who}\n{wait}\n\nO'ynash uchun tugmani bosing 👇".replace("\n\n\n", "\n\n")
            return text, [[("✅ Qo'shilish", f"j:{self.key}")]]
        text, rows = self.board()
        if self.over:
            rows = rows + [[("🔄 Yana o'ynash", "again")]]
        return head + text, rows

    def board(self):
        raise NotImplementedError

    def move(self, i, d):
        raise NotImplementedError


# ───────────────────────── RAQIB BO'LIB ─────────────────────────

class Series(Game):
    """Bir necha raund: ko'p raund yutgan g'olib. score — [1-o'yinchi, 2-o'yinchi], sherik rejimida [jamoa, robot].
    O'yin klassi deal() bilan taxtani yangilaydi, face() bilan uning holatini beradi, raund tugasa win/team/draw chaqiradi."""
    LENS = ROUNDS
    rnd, past, shot = 0, None, None  # nechta raund tugadi; oxirgi tugagan taxta: saytga (past) va botga (shot)

    def start(self):
        self.score = [0, 0]
        self.deal()

    def ui(self, i):
        return {**self.face(), "score": self.score, "rnd": self.rnd, "of": self.length, "past": self.past}

    def win(self, i):
        self.close(i)

    def team(self, ok):
        self.close(0 if ok else 1)

    def draw(self):
        self.close(None)

    def close(self, w):
        if w is not None:
            self.score[w] += 1
        (a, b), left = self.score, self.length - self.rnd - 1
        if left and abs(a - b) <= left:  # hali hal bo'lmadi — keyingi raund
            who = "durang" if w is None else ("jamoa" if w == 0 else "robot") + " yutdi" if self.coop else f"{self.pname(w)} yutdi"
            self.over, self.last, self.result = True, "", f"🏁 {self.rnd + 1}-raund: <b>{who}</b>"
            text, rows = self.board()
            self.shot = self.head() + text, [[(t, "-") for t, _ in row] for row in rows]  # tugmalari ishlamaydi
            self.past = {**self.face(), "w": w}
            self.over, self.last, self.result = False, self.result, ""
            self.rnd += 1
            self.deal()
            self.turn = self.rnd % 2
        elif a == b:
            super().draw()
        elif self.coop:
            super().team(a > b)
        else:
            super().win(0 if a > b else 1)

    def vs(self, a="👤", b="👤"):
        top = super().vs(a, b)
        return top if self.length == 1 else f"{top}\n🔁 Raund {min(self.rnd + 1, self.length)}/{self.length}  ·  <b>{self.score[0]} : {self.score[1]}</b>"


class TicTacToe(Series):
    key, name, emoji, rules = "xo", "X-O", "❌", "3 ta belgini bir qatorga tering! Ko'p raund yutgan — g'olib."
    SYM = ("❌", "⭕")
    LINE_N = 3
    put = ()  # oxirgi yurishda qo'yilgan kataklar (sherik rejimida: o'yinchi, keyin robot)

    def deal(self):
        self.b, self.put = [[None] * 3 for _ in range(3)], ()

    def face(self):
        return {"b": self.b, "put": self.put, "win": line_win(self.b, self.LINE_N, 0) or line_win(self.b, self.LINE_N, 1)}

    def board(self):
        rows = [[(self.SYM[v] if v is not None else "▫️", f"{r}{c}") for c, v in enumerate(row)]
                for r, row in enumerate(self.b)]
        return f"{self.vs(*self.SYM)}\n\n{self.last}\n{self.status()}".replace("\n\n\n", "\n\n"), rows

    def move(self, i, d):
        if e := self.need_turn(i):
            return e
        r, c = int(d[0]), int(d[1])
        if self.b[r][c] is not None:
            return "Bu katak band 🚫"
        self.b[r][c] = i
        self.put = [[r, c]]
        if line_win(self.b, 3, i):
            self.win(i)
        elif all(v is not None for row in self.b for v in row):
            self.draw()
        else:
            self.turn ^= 1


class ConnectFour(Series):
    key, name, emoji, rules = "c4", "To'rtlik", "🔴", "Ustunga tosh tashlang. 4 tasini qatorga tering! Ko'p raund yutgan — g'olib."
    SYM = ("🔴", "🟡")
    R, C, LINE_N = 6, 7, 4
    put = ()
    face = TicTacToe.face

    def deal(self):
        self.b, self.put = [[None] * self.C for _ in range(self.R)], ()

    def board(self):
        grid = "\n".join("".join(self.SYM[v] if v is not None else "⚪" for v in row) for row in self.b)
        nums = "1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣"
        text = f"{self.vs(*self.SYM)}\n\n{grid}\n{nums}\n\n{self.last}\n{self.status()}".replace("\n\n\n", "\n\n")
        return text, [] if self.over else [[(str(c + 1), f"c{c}") for c in range(self.C)]]

    def move(self, i, d):
        if e := self.need_turn(i):
            return e
        c = int(d[1:])
        r = next((r for r in range(self.R - 1, -1, -1) if self.b[r][c] is None), None)
        if r is None:
            return "Bu ustun to'lgan 🚫"
        self.b[r][c] = i
        self.put = [[r, c]]
        if line_win(self.b, 4, i):
            self.win(i)
        elif all(v is not None for v in self.b[0]):
            self.draw()
        else:
            self.turn ^= 1


class Nim(Series):
    key, name, emoji, rules = "nim", "Gugurt", "🔥", "Navbat bilan 1–3 ta gugurt oling. Oxirgisini olgan yutqazadi!"

    took = ()  # oxirgi yurish: [[kim, nechta], ...]; kim = 2 — robot

    def deal(self):
        self.n, self.took = 21, ()

    def face(self):
        return {"n": self.n, "took": self.took}

    def board(self):
        sticks = "\n".join("🔥" * min(7, self.n - k) for k in range(0, self.n, 7)) or "—"
        text = f"{self.vs('👤', '🤖' if self.coop else '👤')}\nQoldi: <b>{self.n}</b> ta\n\n{sticks}\n\n{self.last}\n{self.status()}"
        rows = [] if self.over else [[(f"🔥×{k}", f"t{k}") for k in (1, 2, 3) if k <= self.n]]
        return text, rows

    def move(self, i, d):
        if e := self.need_turn(i):
            return e
        k = int(d[1:])
        if k > self.n:
            return "Shuncha gugurt yo'q"
        self.n -= k
        self.took = [[i, k]]
        self.last = f"✋ {self.pname(i)} {k} ta oldi"
        if self.n == 0:
            self.win(1 - i)
        else:
            self.turn ^= 1


class RoundGame(Game):
    """Ikkalasi bir vaqtda tanlaydi, tanlangan ochkogacha."""
    turns = False
    LENS = POINTS
    buttons = []
    rnd, shown = 0, None  # nechanchi raund va oxirgi ochilgan raund (sayt animatsiyasi uchun)

    def ui(self, i):
        return {"score": self.score, "target": self.length, "picked": [p is not None for p in self.pick],
                "mine": self.pick[i] if i is not None else None, "rnd": self.rnd, "shown": self.shown}

    def start(self):
        self.score, self.pick = [0, 0], [None, None]

    def board(self):
        lines = "\n".join(f"{'✅' if self.pick[k] is not None else '🤔'} {self.pname(k)} — <b>{self.score[k]}</b>"
                          for k in (0, 1))
        text = f"🎯 {self.length} ochkogacha\n\n{lines}\n\n{self.last}\n{self.status()}"
        return text, [] if self.over else [self.buttons]

    def move(self, i, d):
        if self.pick[i] is not None:
            return "⏳ Raqib tanlashini kuting"
        self.pick[i] = self.choose(d)
        if None in self.pick:
            return "✅ Qabul qilindi"
        self.rnd += 1
        self.shown = {"picks": self.pick}
        self.settle()
        self.pick = [None, None]

    def settle(self):
        w = self.decide(*self.pick)
        self.shown["w"] = w
        self.last = self.describe(w)
        if w is not None:
            self.score[w] += 1
            if self.score[w] == self.length:
                self.win(w)

    def choose(self, d):
        return d

    def describe(self, w):
        return f"➡️ Raund: <b>{self.pname(w)}</b>" if w is not None else "➡️ Raund: durang"


class RPS(RoundGame):
    key, name, emoji, rules = "rps", "Tosh-qaychi-qog'oz", "✊", "Yashirin tanlang! Kerakli ochkoni birinchi to'plagan yutadi."
    E = {"r": "✊", "p": "✋", "s": "✌️"}
    BEATS = {"r": "s", "s": "p", "p": "r"}
    buttons = [("✊ Tosh", "r"), ("✋ Qog'oz", "p"), ("✌️ Qaychi", "s")]

    def decide(self, a, b):
        return None if a == b else 0 if self.BEATS[a] == b else 1

    def describe(self, w):
        a, b = self.pick
        return f"{self.E[a]} vs {self.E[b]}  " + super().describe(w)


class Dice(RoundGame):
    key, name, emoji, rules = "dice", "Zar dueli", "🎲", "Ikkita zar tashlang, kattasi raundni oladi!"
    buttons = [("🎲 Tashlash", "roll")]

    def choose(self, d):
        return random.randint(1, 6), random.randint(1, 6)

    def decide(self, a, b):
        return None if sum(a) == sum(b) else 0 if sum(a) > sum(b) else 1

    def describe(self, w):
        s = "\n".join(f"🎲 {self.pname(k)}: {p[0]} + {p[1]} = <b>{sum(p)}</b>" for k, p in enumerate(self.pick))
        return s + "\n" + super().describe(w)


QUESTIONS = [
    ("O'zbekiston poytaxti qaysi shahar?", "Toshkent", "Samarqand", "Buxoro", "Xiva"),
    ("Quyosh sistemasidagi eng katta sayyora?", "Yupiter", "Saturn", "Mars", "Yer"),
    ("Oddiy yilda necha kun bor?", "365", "360", "366", "354"),
    ("Suvning kimyoviy formulasi?", "H₂O", "CO₂", "O₂", "NaCl"),
    ("\"Alpomish\" qanday asar?", "Doston", "Roman", "Ertak", "Hikoya"),
    ("Eng katta okean qaysi?", "Tinch okeani", "Atlantika", "Hind okeani", "Shimoliy Muz"),
    ("Futbol jamoasida maydonda nechta o'yinchi bo'ladi?", "11", "10", "9", "12"),
    ("Alisher Navoiyning \"Xamsa\"si nechta dostondan iborat?", "5", "4", "7", "3"),
    ("Dunyodagi eng baland tog' cho'qqisi?", "Everest", "Elbrus", "Kilimanjaro", "Monblan"),
    ("Inson tanasidagi eng katta organ?", "Teri", "Jigar", "O'pka", "Yurak"),
    ("7 × 8 = ?", "56", "54", "64", "48"),
    ("Qaysi hayvon \"cho'l kemasi\" deb ataladi?", "Tuya", "Ot", "Fil", "Eshak"),
    ("Kompyuterning \"miyasi\" nima?", "Protsessor", "Monitor", "Sichqoncha", "Klaviatura"),
    ("O'zbekiston mustaqilligi qaysi yili e'lon qilingan?", "1991", "1990", "1992", "1989"),
    ("Muz necha gradusda eriydi?", "0 °C", "10 °C", "-10 °C", "100 °C"),
    ("Quyosh sistemasida nechta sayyora bor?", "8", "9", "7", "10"),
    ("\"Mona Liza\" kartinasining muallifi?", "Leonardo da Vinchi", "Mikelanjelo", "Rafael", "Pikasso"),
    ("Ulug'bek rasadxonasi qaysi shaharda?", "Samarqand", "Buxoro", "Toshkent", "Xiva"),
    ("Bir soatda necha sekund bor?", "3600", "360", "6000", "1200"),
    ("Xona haroratida suyuq bo'ladigan metall?", "Simob", "Temir", "Mis", "Oltin"),
    ("Eng tez yuguradigan quruqlik hayvoni?", "Gepard", "Sher", "Ot", "Bo'ri"),
    ("Ingliz tilida \"kitob\" qanday bo'ladi?", "Book", "Pen", "Table", "Door"),
    ("Kamalakda nechta rang bor?", "7", "5", "6", "8"),
    ("Ibn Sino qaysi soha bilan mashhur?", "Tibbiyot", "Me'morchilik", "Musiqa", "Dengizchilik"),
    ("Shaxmat taxtasida nechta katak bor?", "64", "81", "49", "100"),
    ("Eng kichik tub son?", "2", "1", "3", "0"),
    ("Amir Temur qayerda tug'ilgan?", "Shahrisabz (Kesh)", "Toshkent", "Xiva", "Termiz"),
    ("Yer Quyosh atrofini necha kunda aylanib chiqadi?", "≈365", "≈30", "≈180", "≈730"),
    ("O'rgimchakning nechta oyog'i bor?", "8", "6", "10", "4"),
    ("Qaysi qit'a eng katta?", "Osiyo", "Afrika", "Yevropa", "Avstraliya"),
    ("Yaponiya poytaxti qaysi shahar?", "Tokio", "Seul", "Pekin", "Osaka"),
    ("Eng uzun daryolardan biri — Nil qaysi qit'ada?", "Afrika", "Osiyo", "Janubiy Amerika", "Yevropa"),
    ("12 × 12 = ?", "144", "124", "154", "142"),
    ("Bir kilogrammda necha gramm bor?", "1000", "100", "10 000", "500"),
    ("Asal qaysi hasharotdan olinadi?", "Asalari", "Chumoli", "Kapalak", "Ninachi"),
    ("Uchburchak ichki burchaklari yig'indisi?", "180°", "90°", "360°", "270°"),
    ("Qaysi sayyora \"qizil sayyora\" deyiladi?", "Mars", "Venera", "Yupiter", "Neptun"),
    ("Navro'z qaysi kuni nishonlanadi?", "21-mart", "1-mart", "8-mart", "1-aprel"),
    ("Registon maydoni qaysi shaharda?", "Samarqand", "Buxoro", "Toshkent", "Qo'qon"),
    ("Ichan qal'a qaysi shaharda joylashgan?", "Xiva", "Termiz", "Nukus", "Andijon"),
    ("Odamda nechta barmoq bor (qo'l va oyoqda)?", "20", "10", "18", "24"),
    ("Pingvinlar yovvoyi holda qayerda yashaydi?", "Antarktida", "Arktika", "Sibir", "Grenlandiya"),
    ("Fransiya poytaxti qaysi shahar?", "Parij", "Rim", "London", "Madrid"),
    ("Eyfel minorasi qaysi mamlakatda?", "Fransiya", "Italiya", "Germaniya", "Ispaniya"),
    ("Suv necha gradusda qaynaydi (dengiz sathida)?", "100 °C", "90 °C", "120 °C", "80 °C"),
    ("Bir sutkada necha soat bor?", "24", "12", "20", "48"),
    ("O'simliklar qaysi gazni chiqaradi?", "Kislorod", "Azot", "Vodorod", "Geliy"),
    ("Futbol o'yini necha daqiqa davom etadi?", "90", "60", "80", "100"),
    ("Al-Xorazmiy nomidan qaysi so'z kelib chiqqan?", "Algoritm", "Geometriya", "Atom", "Robot"),
    ("Eng tez uchadigan qush?", "Lochin", "Kaptar", "Burgut", "Qaldirg'och"),
    ("Dunyodagi eng katta hayvon?", "Ko'k kit", "Fil", "Akula", "Jirafa"),
    ("O'zbekiston bayrog'ida nechta yulduz bor?", "12", "10", "7", "15"),
    ("Paxtadan nima olinadi?", "Mato", "Shisha", "Temir", "Yog'och"),
    ("Bir asrda necha yil bor?", "100", "10", "1000", "50"),
    ("Elektr lampochkani kim ixtiro qilgani bilan mashhur?", "Tomas Edison", "Albert Eynshteyn", "Isaak Nyuton", "Galileo Galiley"),
    ("Misrdagi piramidalar kimlar uchun qurilgan?", "Fir'avnlar", "Askarlar", "Savdogarlar", "Dehqonlar"),
    ("81 ning kvadrat ildizi?", "9", "8", "7", "18"),
    ("Qaysi hayvon rangini o'zgartira oladi?", "Xameleyon", "Toshbaqa", "Quyon", "Bo'ri"),
    ("Orol dengizi qaysi mintaqada?", "Markaziy Osiyo", "Yevropa", "Afrika", "Avstraliya"),
    ("Bir chorakda (o'quv yili emas, yil choragi) necha oy bor?", "3", "4", "2", "6"),
]


class Quiz(Game):
    key, name, emoji, rules = "quiz", "Viktorina", "🧠", "Kim birinchi to'g'ri javob bersa — ochko o'shaniki!"
    turns = False
    LENS = ASKS
    prev, at, picks = None, 0, {}

    def start(self):
        self.qs = self.make_qs()
        self.n, self.score = 0, [0, 0]
        self.lives = self.full = 3 + self.length // 10  # savol ko'p bo'lsa, jon ham ko'proq (faqat sherik rejimida)
        self.ask()
        self.at = time.time() + 2.5

    def ui(self, i):
        return {"n": self.n, "total": self.length, "score": self.score, "lives": self.lives if self.coop else None, "full": self.full,
                "q": None if self.over else self.qs[self.n][0], "opts": self.opts, "at": self.at,
                "locked": sorted(self.locked), "mine": self.picks.get(i), "prev": self.prev}

    def make_qs(self):
        return random.sample(QUESTIONS, self.length)

    def ask(self):
        q = self.qs[self.n]
        self.ans, self.locked, self.picks = q[1], set(), {}
        self.opts = random.sample(q[1:], 4)

    def reveal(self):
        # to'g'ri javob ~2 soniya ko'rsatiladi; keyingi savol ikkala ekranda bir vaqtda (at) ochiladi
        self.prev = {"n": self.n, "q": self.qs[self.n][0], "opts": self.opts, "ans": self.opts.index(self.ans),
                     "picks": [self.picks.get(0), self.picks.get(1)]}
        self.at = time.time() + 2.4

    def next(self):
        self.reveal()
        self.n += 1
        if self.n == self.length:
            self.end()
        else:
            self.ask()

    def end(self):
        a, b = self.score
        self.draw() if a == b else self.win(0 if a > b else 1)

    def scores(self):
        return "\n".join(f"👤 {self.pname(k)} — <b>{self.score[k]}</b>" for k in (0, 1))

    def board(self):
        text = self.scores() + "\n\n"
        if not self.over:
            text += f"❓ <b>Savol {self.n + 1}/{self.length}</b>\n{self.qs[self.n][0]}\n\n"
        text += f"{self.last}\n{self.status()}"
        rows = [] if self.over else [[(o, f"a{k}:{self.n}") for k, o in enumerate(self.opts[r:r + 2], r)] for r in (0, 2)]
        return text, rows

    def answer(self, d):
        """"a2:5" → 5-savolga 2-variant. Savol almashib bo'lgan bo'lsa None: kech bosilgan javob keyingi savolga o'tib ketmasin."""
        k, _, n = d[1:].partition(":")
        if not 0 <= int(k) < 4:
            raise ValueError(d)
        return int(k) if not n or int(n) == self.n else None

    def move(self, i, d):
        k = self.answer(d)
        if k is None:
            return "⏱ Ulgurmadingiz — keyingi savol"
        if i in self.locked:
            return "Siz bu savolga javob berib bo'ldingiz ❌"
        ok = self.opts[k] == self.ans
        self.picks[i] = k
        if ok:
            self.score[i] += 1
            self.last = f"✅ {self.pname(i)} topdi: <b>{self.ans}</b>"
            self.next()
            return "✅ To'g'ri!"
        self.locked.add(i)
        if len(self.locked) == 2:
            self.last = f"❌ Hech kim topmadi. Javob: <b>{self.ans}</b>"
            self.next()
        return "❌ Noto'g'ri!"


def math_q():
    op = random.choice("+−×")
    if op == "×":
        a, b = random.randint(3, 15), random.randint(3, 12)
        r = a * b
    elif op == "+":
        a, b = random.randint(10, 99), random.randint(10, 99)
        r = a + b
    else:
        a, b = random.randint(40, 99), random.randint(10, 39)
        r = a - b
    wrong = set()
    while len(wrong) < 3:
        wrong.add(r + random.choice((-10, -3, -2, -1, 1, 2, 3, 10)))
    return (f"<b>{a} {op} {b} = ?</b>", str(r), *map(str, wrong))


class MathRace(Quiz):
    key, name, emoji, rules = "math", "Matematik poyga", "➕", "Misolni birinchi bo'lib yeching!"

    def make_qs(self):
        return [math_q() for _ in range(self.length)]


ACTS = {"atk": "⚔️ Hujum", "pow": "💥 Kuchli zarba", "def": "🛡 Himoya", "heal": "💚 Davolash"}


CRIT = {str(q) for q in range(88, 101)}


def strike(d):
    """"atk" / "pow" — botda tasodifiy; saytda "atk:87" — o'yinchi zarbani qanchalik aniq mo'ljallagani (0–100)."""
    kind, _, q = d.partition(":")
    if q:
        q = max(0, min(100, int(q))) / 100
        if kind == "atk":
            return 10 + round(10 * q) + random.randint(0, 2)
        return 0 if q < .55 else 24 + round((q - .55) / .45 * 14)
    if kind == "atk":
        return random.randint(12, 20)
    return random.randint(25, 38) if random.random() < 0.55 else 0


class Duel(Game):
    key, name, emoji, rules = "duel", "Jang", "⚔️", "Navbat bilan hujum qiling. Kuchli zarba xato ketishi mumkin, davolash cheklangan."
    LENS = ("❤️ Jon miqdori", "jon", (100, 150, 200, 300, 400, 500), 150)

    def start(self):
        n = 3 * self.length // 100
        self.hp, self.guard, self.heals = [self.length] * 2, [False, False], [n, n]
        self.last = "🔔 Jang boshlandi!"

    ev = None  # oxirgi zarba (sayt animatsiyasi uchun)

    def ui(self, i):
        return {"hp": self.hp, "full": self.length, "guard": self.guard, "heals": self.heals, "ev": self.ev}

    def board(self):
        lines = "\n\n".join(
            f"{'👉 ' if self.turn == k and not self.over else ''}<b>{self.pname(k)}</b> {'🛡' if self.guard[k] else ''}\n"
            f"{bar(self.hp[k], self.length)} {self.hp[k]}❤️  💚×{self.heals[k]}" for k in (0, 1))
        rows = [] if self.over else [[(ACTS["atk"], "atk"), (ACTS["pow"], "pow")], [(ACTS["def"], "def"), (ACTS["heal"], "heal")]]
        return f"{lines}\n\n{self.last}\n{self.status()}", rows

    def move(self, i, d):
        if e := self.need_turn(i):
            return e
        j, me = 1 - i, self.pname(i)
        self.guard[i] = False
        if d == "heal":
            if not self.heals[i]:
                return "Davolash tugagan 😬"
            v = random.randint(12, 20)
            self.hp[i] = min(self.length, self.hp[i] + v)
            self.heals[i] -= 1
            self.ev = {"by": i, "act": d, "heal": v}
            self.last = f"💚 {me} +{v} HP tikladi"
        elif d == "def":
            self.guard[i] = True
            self.ev = {"by": i, "act": d}
            self.last = f"🛡 {me} himoyaga o'tdi (keyingi zarba ×½)"
        else:
            dmg = strike(d)
            if dmg and self.guard[j]:
                dmg //= 2
            self.hp[j] = max(0, self.hp[j] - dmg)
            crit, d = d.partition(":")[2] in CRIT, d[:3]
            self.ev = {"by": i, "act": d, "dmg": dmg, "blocked": self.guard[j], "crit": crit}
            self.last = f"{'💥' if d == 'pow' else '⚔️'} {me} → −{dmg} HP" if dmg else f"💨 {me} xato ketdi!"
            if not self.hp[j]:
                return self.win(i)
        self.turn = j


class Memory(Game):
    key, name, emoji, rules = "memvs", "Juftlik dueli", "🃏", "Ikki karta oching. Juftini topsangiz — yana yurasiz. Ko'p juft topgan yutadi!"
    LENS = ("🃏 Nechta juft", "juft", (6, 8, 10, 12, 15, 18), 10)
    CARDS = ["🍎", "🍌", "🍇", "🍓", "🍒", "🍉", "🥝", "🍍", "🍋", "🥕", "🌽", "🍄", "🧀", "🍩", "🍕", "🍔", "🍭", "🥑"]
    limit = None
    pair2 = None  # oxirgi ochilgan ikki karta: sayt ularni ko'rsatib, mos kelmasa o'zi yopadi

    def ui(self, i):
        up = [k in self.found or k in self.open or self.over for k in range(2 * self.length)]
        return {"cards": [c if u else None for c, u in zip(self.cards, up)], "found": sorted(self.found), "open": self.open,
                "score": self.score, "moves": self.moves, "limit": self.limit, "pair": self.pair2}

    def hide(self):
        """Mos kelmagan ikki kartani yopadi (botda ham, saytda ham navbatdagi yurishni kutmasdan)."""
        if len(self.open) == 2:
            self.open = []

    def start(self):
        self.cards = random.sample(self.CARDS[:self.length] * 2, 2 * self.length)
        self.found, self.open, self.score, self.moves = set(), [], [0, 0], 0

    def board(self):
        w = 4 if self.length < 11 else 6
        rows = [[(self.cards[k] if k in self.found or k in self.open or self.over else "❔", f"m{k}")
                 for k in range(r, r + w)] for r in range(0, 2 * self.length, w)]
        if self.coop:
            top = f"🤝 {self.pname(0)} + {self.pname(1)}\n🔁 Urinishlar: <b>{self.moves}/{self.limit}</b>   ✨ Juftlar: <b>{len(self.found) // 2}/{self.length}</b>"
        else:
            top = "\n".join(f"👤 {self.pname(k)} — <b>{self.score[k]}</b> juft" for k in (0, 1))
        return f"{top}\n\n{self.last}\n{self.status()}", rows

    def move(self, i, d):
        if e := self.need_turn(i):
            return e
        k = int(d[1:])
        if not 0 <= k < 2 * self.length:
            raise ValueError(d)
        self.hide()
        if k in self.found or k in self.open:
            return "Bu karta ochiq"
        self.open.append(k)
        if len(self.open) < 2:
            return
        a, b = self.open
        self.moves += 1
        self.pair2 = {"c": [a, b], "e": [self.cards[a], self.cards[b]], "ok": self.cards[a] == self.cards[b], "by": i}
        if self.cards[a] == self.cards[b]:
            self.found |= {a, b}
            self.open = []
            self.score[i] += 1
            self.last = f"✨ {self.pname(i)} juft topdi: {self.cards[a]}"
            if len(self.found) == 2 * self.length:
                self.end()
        else:
            self.last = "🙈 Mos kelmadi"
            self.turn ^= 1
        if self.coop and not self.over and self.moves >= self.limit:
            self.team(False)

    def end(self):
        a, b = self.score
        self.draw() if a == b else self.win(0 if a > b else 1)


# ───────────────────────── SHERIK BO'LIB ─────────────────────────

class MemoryCoop(Memory):
    key, name, emoji, rules = "memco", "Juftlik jamoasi", "🧩", "Hamma juftni birga toping, urinishlar soni cheklangan!"
    coop = True

    def start(self):
        super().start()
        self.limit = self.length * 9 // 4

    def end(self):
        self.team(True)


class QuizCoop(Quiz):
    key, name, emoji, rules = "quizco", "Jamoa viktorinasi", "🎓", "Birga javob bering! Har bir xato — bitta ❤️ ketadi."
    coop = True

    def scores(self):
        return f"🤝 {self.pname(0)} + {self.pname(1)}\n❤️ Jon: {'❤️' * self.lives}{'🖤' * (self.full - self.lives)}   ⭐ Ball: <b>{sum(self.score)}</b>"

    def move(self, i, d):
        k = self.answer(d)
        if k is None:
            return "⏱ Ulgurmadingiz — keyingi savol"
        ok = self.opts[k] == self.ans
        self.picks[i] = k
        if ok:
            self.score[i] += 1
            self.last = f"✅ {self.pname(i)} topdi: <b>{self.ans}</b>"
            self.next()
            return "✅ To'g'ri!"
        self.lives -= 1
        self.last = f"❌ {self.pname(i)} xato qildi. Javob: <b>{self.ans}</b>"
        if not self.lives:
            self.reveal()
            self.team(False)
        else:
            self.next()
        return "❌ Noto'g'ri!"

    def end(self):
        self.team(True)


class Boss(Game):
    key, name, emoji, rules = "boss", "Boss jangi", "🐉", "Ikkalangiz birga Ajdarni yenging! Sherigingizni davolang, qalqon qo'ying."
    coop = True
    LENS = Duel.LENS

    def start(self):
        self.big = self.length * 11 // 5  # ajdarning to'liq joni
        self.hp, self.boss, self.heals, self.shield, self.t = [self.length] * 2, self.big, self.length // 25, False, 0
        self.last = "🐉 Ajdar uyg'ondi!"

    ev = None

    def ui(self, i):
        return {"hp": self.hp, "full": self.length, "boss": self.boss, "max": self.big, "heals": self.heals, "shield": self.shield, "ev": self.ev}

    def board(self):
        lines = "\n".join(
            f"{'👉 ' if self.turn == k and not self.over else ''}<b>{self.pname(k)}</b>  {bar(self.hp[k], self.length, 8)} {self.hp[k]}❤️"
            + (" 💀" if not self.hp[k] else "") for k in (0, 1))
        text = (f"🐉 <b>Ajdar</b> {bar(self.boss, self.big)} {self.boss}\n\n{lines}\n\n"
                f"💚 Davolash: ×{self.heals}   {'🛡 Qalqon faol' if self.shield else ''}\n\n{self.last}\n{self.status()}")
        rows = [] if self.over else [[(ACTS["atk"], "atk"), (ACTS["pow"], "pow")],
                                     [("🛡 Qalqon", "def"), ("💚 Sherikni davolash", "heal")]]
        return text, rows

    def move(self, i, d):
        if e := self.need_turn(i):
            return e
        j, me = 1 - i, self.pname(i)
        if d == "heal":
            if not self.heals:
                return "Davolash tugagan 😬"
            v = 30 if not self.hp[j] else random.randint(18, 28)
            self.hp[j] = min(self.length, self.hp[j] + v)
            self.heals -= 1
            self.ev = {"by": i, "act": d, "heal": v}
            log = f"💚 {me} sherigini +{v} davoladi"
        elif d == "def":
            self.shield = True
            self.ev = {"by": i, "act": d}
            log = f"🛡 {me} jamoaga qalqon qo'ydi"
        else:
            dmg = strike(d)
            self.boss = max(0, self.boss - dmg)
            crit, d = d.partition(":")[2] in CRIT, d[:3]
            self.ev = {"by": i, "act": d, "dmg": dmg, "crit": crit}
            log = f"{'💥' if d == 'pow' else '⚔️'} {me} → Ajdar −{dmg}" if dmg else f"💨 {me} xato ketdi"
            if not self.boss:
                self.last = log
                return self.team(True)
        # Ajdar navbati
        self.t += 1
        alive = [k for k in (0, 1) if self.hp[k]]
        targets = alive if self.t % 4 == 0 else [random.choice(alive)]
        hits = []
        for k in targets:
            dmg = random.randint(8, 15) // (2 if self.shield else 1)
            self.hp[k] = max(0, self.hp[k] - dmg)
            hits.append(f"{self.pname(k)} −{dmg}")
            self.ev.setdefault("hits", []).append([k, dmg])
        self.ev.update(rage=self.t % 4 == 0, blocked=self.shield)
        self.shield = False
        self.last = f"{log}\n{'🔥 Ajdar g’azabi! ' if self.t % 4 == 0 else '🐉 Ajdar: '}{', '.join(hits)}"
        if not any(self.hp):
            return self.team(False)
        self.turn = j if self.hp[j] else i


# ───────────── SHERIK BO'LIB: ikkalangiz bir jamoa, robotga qarshi ─────────────

def robot_pick(options, wins, blocks, mistake=0.25):
    """Robot: yutadigan yurish → to'sish → qolgani tasodifiy. Ba'zan xato qiladi, aks holda yengib bo'lmaydi."""
    if random.random() >= mistake:
        for test in (wins, blocks):
            good = [o for o in options if test(o)]
            if good:
                return random.choice(good)
    return random.choice(options)


class XOCoop(TicTacToe):
    key, name, emoji, rules = "xoco", "X-O jamoasi", "🤖", "Ikkalangiz navbat bilan ❌ qo'yasiz, robot — ⭕. Robotni birga yenging!"
    coop = True

    def move(self, i, d):
        if e := self.need_turn(i):
            return e
        r, c = int(d[0]), int(d[1])
        if self.b[r][c] is not None:
            return "Bu katak band 🚫"
        self.b[r][c] = 0
        self.put = [[r, c]]
        if line_win(self.b, 3, 0):
            return self.team(True)
        free = [(r, c) for r in range(3) for c in range(3) if self.b[r][c] is None]
        if not free:
            return self.draw()

        def wins_for(p):
            def test(cell):
                self.b[cell[0]][cell[1]] = p
                ok = line_win(self.b, 3, p)
                self.b[cell[0]][cell[1]] = None
                return ok
            return test
        rr, cc = robot_pick(free, wins_for(1), wins_for(0))
        self.b[rr][cc] = 1
        self.put.append([rr, cc])
        self.last = "🤖 Robot ⭕ qo'ydi"
        if line_win(self.b, 3, 1):
            return self.team(False)
        if len(free) == 1:
            return self.draw()
        self.turn ^= 1


class C4Coop(ConnectFour):
    key, name, emoji, rules = "c4co", "To'rtlik jamoasi", "🟡", "Navbat bilan 🔴 tashlaysiz, robot — 🟡. Birga 4 tasini tering!"
    coop = True

    def drop(self, c):
        return next((r for r in range(self.R - 1, -1, -1) if self.b[r][c] is None), None)

    def move(self, i, d):
        if e := self.need_turn(i):
            return e
        c = int(d[1:])
        r = self.drop(c)
        if r is None:
            return "Bu ustun to'lgan 🚫"
        self.b[r][c] = 0
        self.put = [[r, c]]
        if line_win(self.b, 4, 0):
            return self.team(True)
        cols = [c for c in range(self.C) if self.b[0][c] is None]
        if not cols:
            return self.draw()

        def wins_for(p):
            def test(col):
                row = self.drop(col)
                self.b[row][col] = p
                ok = line_win(self.b, 4, p)
                self.b[row][col] = None
                return ok
            return test
        rc = robot_pick(cols, wins_for(1), wins_for(0), mistake=0.2)
        rr = self.drop(rc)
        self.b[rr][rc] = 1
        self.put.append([rr, rc])
        self.last = f"🤖 Robot {rc + 1}-ustunga tashladi"
        if line_win(self.b, 4, 1):
            return self.team(False)
        if all(v is not None for v in self.b[0]):
            return self.draw()
        self.turn ^= 1


class NimCoop(Nim):
    key, name, emoji, rules = "nimco", "Gugurt jamoasi", "🕯️", "Navbat bilan 1–3 ta oling, keyin robot oladi. Oxirgi gugurtni robotga oldiring!"
    coop = True

    def move(self, i, d):
        if e := self.need_turn(i):
            return e
        k = int(d[1:])
        if k > self.n:
            return "Shuncha gugurt yo'q"
        self.n -= k
        self.took = [[i, k]]
        if self.n == 0:
            self.last = f"✋ {self.pname(i)} oxirgisini oldi"
            return self.team(False)
        # robot raqibga 4k+1 qoldirishga harakat qiladi (yutuq strategiyasi), ba'zan adashadi
        r = (self.n - 1) % 4 if random.random() > 0.35 else 0
        r = min(self.n, r or random.randint(1, 3))
        self.n -= r
        self.took.append([2, r])
        self.last = f"✋ {self.pname(i)} {k} ta oldi · 🤖 Robot {r} ta oldi"
        if self.n == 0:
            return self.team(True)
        self.turn ^= 1


class RoundCoop:
    """RoundGame'ning sherik varianti: score = [jamoa, robot]."""
    coop = True

    def board(self):
        lines = "\n".join(f"{'✅' if self.pick[k] is not None else '🤔'} {self.pname(k)}" for k in (0, 1))
        text = (f"🎯 {self.length} ochkogacha\n🤝 Jamoa — <b>{self.score[0]}</b>   🤖 Robot — <b>{self.score[1]}</b>\n\n"
                f"{lines}\n\n{self.last}\n{self.status()}")
        return text, [] if self.over else [self.buttons]

    def point(self, team, robot):
        self.score[0] += team
        self.score[1] += robot
        a, b = self.score
        if max(a, b) >= self.length and a != b:  # teng bo'lsa — hal qiluvchi raund
            self.team(a > b)


class RPSCoop(RoundCoop, RPS):
    key, name, emoji, rules = "rpsco", "Robotga qarshi", "🦾", "Ikkalangiz robot bilan bir vaqtda o'ynaysiz: kim robotni yutsa — jamoaga ochko!"

    def settle(self):
        bot = random.choice("rps")
        res = [0 if a == bot else 1 if self.BEATS[a] == bot else -1 for a in self.pick]
        self.shown.update(bot=bot, res=res)
        mark = {1: "✅", 0: "➖", -1: "❌"}
        self.last = f"🤖 Robot: {self.E[bot]}\n" + "  ".join(f"{self.pname(k)} {self.E[a]}{mark[res[k]]}" for k, a in enumerate(self.pick))
        self.point(res.count(1), res.count(-1))


class DiceCoop(RoundCoop, Dice):
    key, name, emoji, rules = "diceco", "Zar jamoasi", "🎰", "Ikkalangizning zarlaringiz qo'shiladi, robot 4 ta zar tashlaydi. Kattasi raundni oladi!"

    def settle(self):
        bot = [random.randint(1, 6) for _ in range(4)]
        team = sum(map(sum, self.pick))
        self.shown["bot"] = bot
        self.last = (f"🎲 Jamoa: {' + '.join(str(v) for p in self.pick for v in p)} = <b>{team}</b>\n"
                     f"🤖 Robot: {' + '.join(map(str, bot))} = <b>{sum(bot)}</b>")
        self.point(team > sum(bot), sum(bot) > team)


class MathCoop(QuizCoop):
    key, name, emoji, rules = "mathco", "Matematik jamoa", "🧮", "Misollarni birga yeching! Har bir xato — bitta ❤️ ketadi."
    make_qs = MathRace.make_qs


# ───────────────────────── JONLI (faqat saytda) ─────────────────────────

class Live(Game):
    """Real vaqtli o'yin: brauzer o'zi hisoblaydi, serverga faqat yakuniy natija keladi ("done:<son>")."""
    turns = False
    live = True
    unit = ""
    worst = 0  # chiqib ketgan o'yinchiga beriladigan natija

    def limit(self):
        """Shuncha soniyadan keyin tugatmagan o'yinchi kutilmaydi."""
        return self.length * 60 + 20

    def start(self):
        self.seed = random.randint(1, 10 ** 9)
        self.t0 = time.time() + 4  # 3-2-1 sanog'i uchun
        self.res = [None, None]

    def board(self):
        lines = "\n".join(f"👤 {self.pname(k)} — " + (f"<b>{self.fmt(self.res[k])}</b>" if self.res[k] is not None
                                                      else "<i>o'ynamoqda...</i>") for k in (0, 1))
        return f"{lines}\n\n{self.status()}", []

    def fmt(self, v):
        return f"{v:g}{self.unit}"

    def timeout(self):
        """Raqib chiqib ketgan: tugatmaganga eng yomon natija yoziladi."""
        self.res = [self.worst if v is None else v for v in self.res]
        self.decide(*self.res)

    def move(self, i, d):
        if d == "timeout" and time.time() > self.t0 + self.limit():
            return self.timeout()
        if self.res[i] is not None or not d.startswith("done:"):
            return
        v = float(d[5:])
        if v != v or v < 0 or v > 10 ** 5:  # NaN yoki soxta qiymat
            return "?"
        self.res[i] = round(v, 2)
        if None not in self.res:
            self.decide(*self.res)

    def decide(self, a, b):  # ko'p ochko yutadi
        self.draw() if a == b else self.win(0 if a > b else 1)


class Together:
    """Sherik rejimi: ikkalasining natijasi birga goal() ga yetsa — yutuq."""
    coop = True

    def decide(self, a, b):
        need = self.goal(self.length)
        self.team(a + b >= need)
        self.result += f"\n⭐ Jami: <b>{a + b:g}</b> / {need}{self.unit}"


class Race(Live):
    key, name, emoji, rules = "race", "3D Poyga", "🏎️", "Gaz, rul va nitro — hammasi qo'lingizda. Sariq chiziqlar nitro bakini to'ldiradi, marraga birinchi yeting!"
    unit = " s"
    worst = 9999
    LENS = ("🏁 Necha aylana", "aylana", (1, 2, 3, 5, 7, 10, 15, 20), 5)

    def limit(self):
        return self.length * 80

    def decide(self, a, b):  # kam vaqt yutadi
        self.draw() if a == b else self.win(0 if a < b else 1)


class Space(Live):
    key, name, emoji, rules = "space", "Kosmik jang", "🚀", "Asteroidlarni o'zingiz otib tushiring, qurol qizib ketmasin. Ko'p ochko yig'gan yutadi!"
    unit = " ochko"


class SpaceCoop(Together, Space):
    key, name, emoji, rules = "spaceco", "Kosmik jamoa", "🛸", "Ikkalangiz birga {} ochko yig'ing!"
    RATE = 1200


class Tank(Live):
    key, name, emoji, rules = "tank", "3D Tanklar", "💥", "Arenada raqib tankini yo'q qiling! Vaqt ko'p bo'lsa, zirh ham qalinroq. Ko'p jon qolgan yutadi."
    dim, file = "3D", "tank"
    unit = " HP"


class Stack(Live):
    key, name, emoji, rules = "stack", "3D Minora", "🧱", "Bloklarni aniq tushiring! Adashsangiz 3 qavat qulaydi. Vaqt tugaguncha eng baland minora yutadi."
    dim, file = "3D", "stack"
    unit = " qavat"


class StackCoop(Together, Stack):
    key, name, emoji, rules = "stackco", "Minora jamoasi", "🏗️", "Ikkalangiz birga jami {} qavat quring!"
    RATE = 45


class Runner(Live):
    key, name, emoji, rules = "run", "Parkur poyga", "🏃", "Yuguring va sakrang, tanga yig'ing. Yiqilsangiz — vaqt yo'qotasiz. Kim uzoqqa borsa — yutadi!"
    dim, file = "2D", "runner"
    unit = " m"


class Base(Live):
    key, name, emoji, rules = "base", "Baza mudofaasi", "🏰", "Minoralar quring, tangalarni yig'ing, qal'a to'pini oting va raqibga dushman yuboring!"
    dim, file = "2D", "base"
    unit = " ball"
    LENS = ("🌊 Nechta to'lqin", "to'lqin", (5, 10, 15, 20, 25, 30), 15)

    def limit(self):
        return self.length * 20 + 130  # base.js dagi MAXT bilan bir xil


class BaseCoop(Base):
    key, name, emoji, rules = "baseco", "Baza ittifoqi", "🛡️", "Ikkalangiz hamma to'lqinga dosh bering! Sherigingizga oltin yuboring, qal'asini ta'mirlang."
    coop = True

    def decide(self, a, b):  # har to'lqin 100 ball + qolgan jon
        self.team(min(a, b) > 100 * self.length)


class RaceCoop(Race):
    key, name, emoji, rules = "raceco", "Jamoa poygasi", "🚓", "Ikkalangiz ham marraga oltin vaqtdan tez yeting! (100% dan kam bo'lsin)"
    coop = True
    unit = "% oltin vaqt"

    def decide(self, a, b):
        self.team(max(a, b) <= 100)


class TankCoop(Together, Tank):
    key, name, emoji, rules = "tankco", "Tank jamoasi", "🪖", "Birga dushman tanklari to'lqinlarini yo'q qiling! Jami {} ta — g'alaba."
    unit = " ta"
    RATE = 10


class RunnerCoop(Together, Runner):
    key, name, emoji, rules = "runco", "Parkur jamoasi", "🧗", "Ikkalangiz birga jami {} metr yuguring!"
    RATE = 1300


def timed(key, dim, name, emoji, rules, co_name, co_emoji, co_rules, unit, rate, lens=TIME):
    """Vaqtga o'ynaladigan juftlik: raqib rejimida ko'p ochko yutadi, sherik rejimida ikkalasi birga maqsadga yetadi (daqiqasiga rate)."""
    a = type(key.title(), (Live,), dict(key=key, dim=dim, file=key, name=name, emoji=emoji, rules=rules, unit=unit, LENS=lens))
    b = type(key.title() + "Coop", (Together, a), dict(key=key + "co", name=co_name, emoji=co_emoji, rules=co_rules, RATE=rate))
    globals().update({c.__name__: c for c in (a, b)})  # bazaga pickle bilan saqlanadi — klass modul ichida nomi bilan topilishi shart
    return a, b


# yangi o'yinlar: public/<key>.js
SHOPS = {  # doimiy "o'z biznesim" rejimi bor o'yinlar: [nomi, izohi]; saqlangan puli bazada "<o'yin>:<odam>" kalitida
    "pizza": ["Mening pitseriyam", "Doimiy o'yin: pul yig'ing, yangi masalliq, pech va bezaklar oling. Hammasi saqlanib qoladi."],
    "burger": ["Mening burgerxonam", "Doimiy o'yin: burger soting, yangi masalliq, keng plita va bezaklar oling. Hammasi saqlanib qoladi."],
    "osh": ["Mening oshxonam", "Doimiy o'yin: osh damlab soting, katta qozon, yangi qo'shimcha va bezaklar oling. Hammasi saqlanib qoladi."],
    "magazin": ["Mening magazinim", "Doimiy o'yin: kassada savdo qiling, yangi tovar, kuchli skaner va bezaklar oling. Hammasi saqlanib qoladi."],
    "hotel": ["Mening mehmonxonam", "Doimiy o'yin: xonalarni tayyorlab mehmon kuting, yangi xona, qulaylik va bezaklar oling. Hammasi saqlanib qoladi."],
    "moyka": ["Mening avtomoykam", "Doimiy o'yin: iflos mashinalarni yuving, kuchli nasos va yangi uskunalar oling. Hammasi saqlanib qoladi."],
    "kabob": ["Mening shashlikxonam", "Doimiy o'yin: shashlik soting, yangi go'sht, katta mangal va bezaklar oling. Hammasi saqlanib qoladi."],
    "kulol": ["Mening ustaxonam", "Doimiy o'yin: loydan idish yasab soting, yangi bo'yoq va pech oling. Hammasi saqlanib qoladi."],
}

TIMED = [
    timed("pizza", "3D", "3D Pitseriya", "🍕", "Xamirni yoying, sousni surting, pechga o'zingiz suring va soting! Kim ko'p pul topadi?",
          "Oshpazlar jamoasi", "👨‍🍳", "Ikkalangiz birga {} ming so'mlik pitsa soting!", " ming", 120, LONG),
    timed("burger", "3D", "3D Burgerxona", "🍔", "Kotletni bosib qovuring, ag'daring, qatlamlarni aniq tashlab tering! Kim ko'p pul topadi?",
          "Burger jamoasi", "🍟", "Ikkalangiz birga {} ming so'mlik burger soting!", " ming", 110, LONG),
    timed("osh", "3D", "3D Oshxona", "🍚", "Zirvak qovuring, sabzi to'g'rang, guruch yoyib damlang va laganga suzing! Kim ko'p pul topadi?",
          "Oshpazlar to'yi", "🫕", "Ikkalangiz birga {} ming so'mlik osh soting!", " ming", 90, LONG),
    timed("kabob", "3D", "3D Shashlikxona", "🍢", "Sixga o'zingiz tering, tuzlang, cho'g'ni yelpib aylantirib pishiring! Kim ko'p pul topadi?",
          "Mangal jamoasi", "🔥", "Ikkalangiz birga {} ming so'mlik shashlik soting!", " ming", 120, LONG),
    timed("magazin", "3D", "3D Magazin", "🛒", "Tovarni skanerlang, tarozida torting, xaltaga to'g'ri joylang va qaytim bering! Kim ko'p savdo qiladi?",
          "Kassirlar jamoasi", "🧾", "Ikkalangiz birga {} ming so'mlik savdo qiling!", " ming", 120, LONG),
    timed("hotel", "3D", "3D Mehmonxona", "🏨", "Xonani tozalang, choyshabni barmoq bilan tekislang, so'ralgan narsalarni qo'yib, kalitni bering! Kim ko'p topadi?",
          "Mehmondo'stlar jamoasi", "🛎️", "Ikkalangiz birga {} ming so'mlik mehmon joylashtiring!", " ming", 100, LONG),
    timed("moyka", "3D", "3D Avtomoyka", "🚿", "Iflos mashinani suv, ko'pik va gubka bilan yaltirating! Kim ko'p pul topadi?",
          "Moykachilar jamoasi", "🧽", "Ikkalangiz birga {} ming so'mlik mashina yuving!", " ming", 160, LONG),
    timed("kulol", "3D", "3D Kulolchilik", "🏺", "Loyni charxda barmoq bilan shakllantiring, bo'yang va xumdonda pishiring! Kim ko'p pul topadi?",
          "Kulollar jamoasi", "🎨", "Ikkalangiz birga {} ming so'mlik idish yasab soting!", " ming", 80, LONG),
    timed("hoop", "3D", "3D Basketbol", "🏀", "To'pni torting va savatga oting! Toza tushsa 3 ochko, ketma-ket tushsa — olov 🔥",
          "Basket jamoasi", "⛹️", "Ikkalangiz birga {} ochko to'plang!", " ochko", 70),
    timed("zombi", "3D", "3D Zombi", "🧟", "Bir barmoq yuradi, ikkinchisi otadi! Kim ko'p zombini yo'q qiladi?",
          "Zombi ovchilari", "🔦", "Yelkama-yelka turib {} ochkolik zombini yo'q qiling!", " ochko", 120),
    timed("plane", "3D", "3D Samolyot", "✈️", "Halqalar turbo yig'adi, uni o'zingiz yoqasiz — ochko ikki barobar. To'siqlarga urilmang.",
          "Qanotdoshlar", "🛩️", "Ikkalangiz halqalardan jami {} ochko yig'ing!", " ochko", 850),
    timed("snake", "2D", "Ilon jangi", "🐍", "Sharchalarni yeb kattalashing, ⚡ bilan tezlashing, birovning tanasiga urilmang! Eng uzun ilon yutadi.",
          "Ilonlar jamoasi", "🐲", "Ikkala ilon birga {} uzunlikka yeting!", "", 0),
    timed("slice", "2D", "Meva kesar", "🍉", "Mevalarni barmoq bilan kesing, bombaga tegmang! 3 tasini birdan kessangiz — kombo.",
          "Mevazor jamoasi", "🥝", "Ikkalangiz birga {} ochkolik meva kesing!", " ochko", 220),
    timed("hop", "2D", "Osmonga sakra", "🐸", "Barmoqni tortib qo'yib yuboring — qurbaqa otiladi. Kim balandroq chiqadi?",
          "Bulut jamoasi", "☁️", "Ikkalangiz jami {} metr balandlikka chiqing!", " m", 300),
]

for _g, _d, _f in ((Race, "3D", "race"), (Space, "2D", "space")):
    _g.dim, _g.file = _d, _f

# har bir o'yinning ikki varianti: (raqib bo'lib, sherik bo'lib) — sayt ularni bitta kartada ko'rsatadi
PAIRS = TIMED + [(Race, RaceCoop), (Tank, TankCoop), (Stack, StackCoop), (Runner, RunnerCoop), (Space, SpaceCoop),
         (Base, BaseCoop), (TicTacToe, XOCoop), (ConnectFour, C4Coop), (RPS, RPSCoop), (Dice, DiceCoop),
         (Nim, NimCoop), (Quiz, QuizCoop), (MathRace, MathCoop), (Duel, Boss), (Memory, MemoryCoop)]
for _a, _b in PAIRS:
    _a.pair, _b.pair = _b.key, _a.key
GAMES = {g.key: g for pair in PAIRS for g in pair}
GAMES["snakeco"].goal = staticmethod(lambda n: round(60 + 110 * n ** .5))  # urilganda yarmi yo'qoladi: uzunlik vaqtga teng o'smaydi
