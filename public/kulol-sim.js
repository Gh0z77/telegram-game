// 🏺 Kulolchilik: sof mantiq — idish shakllari, loy qo'l ostida qanday o'zgaradi, gullari, bahosi, kunlar va do'kon.
import { biz, pick, grade, clamp } from "./craft-sim.js";

export const ROWS = 36, ANG = 40, TOL = 0.075; // idish balandligi va aylanasi shuncha bo'lakka bo'lingan
export const PAINT = { // price — do'konda ochish narxi (ming so'm)
  oq: { name: "Oq", c: "#f7f2e6", light: true }, kok: { name: "Ko'k", c: "#1c4db8" }, feruza: { name: "Feruza", c: "#10a3b4" },
  sariq: { name: "Sariq", c: "#f2b431", light: true, price: 70 }, yashil: { name: "Yashil", c: "#2c9150", price: 130 }, anor: { name: "Anor", c: "#c0302b", price: 210 },
};
export const KEYS = Object.keys(PAINT);
// p: [balandligi (0..1), radiusi]; flat — yassi idish: guli ichiga solinadi
export const SHAPES = {
  piyola: { name: "Piyola", H: 0.86, price: 14, p: [[0, 0.36], [0.14, 0.38], [0.5, 0.66], [1, 0.82]] },
  kosa: { name: "Kosa", H: 0.9, price: 18, p: [[0, 0.44], [0.12, 0.46], [0.5, 0.94], [1, 1.12]] },
  guldon: { name: "Guldon", H: 1.6, price: 23, p: [[0, 0.5], [0.32, 0.92], [0.66, 0.5], [0.82, 0.42], [1, 0.62]] },
  lagan: { name: "Lagan", H: 0.42, price: 25, flat: true, p: [[0, 0.62], [0.3, 0.86], [1, 1.36]] },
  kuza: { name: "Ko'za", H: 1.72, price: 29, p: [[0, 0.46], [0.34, 0.94], [0.6, 0.72], [0.78, 0.36], [0.9, 0.34], [1, 0.46]] },
  xum: { name: "Xum", H: 1.5, price: 34, p: [[0, 0.56], [0.45, 1.12], [0.84, 0.76], [0.93, 0.74], [1, 0.84]] },
};
export const MOTIF = { nuqta: { name: "Marjon", n: 8 }, gul: { name: "Gul", n: 6 }, bodom: { name: "Bodom", n: 6 }, yulduz: { name: "Yulduz", n: 6 }, paxta: { name: "Paxta", n: 6 } };

/** Shaklning y balandlikdagi radiusi: nuqtalar orasi silliq egri chiziq. */
export function radius(k, y) {
  const { p, H } = SHAPES[k], t = clamp(y / H), i = Math.max(1, p.findIndex(([a]) => a >= t)), [a0, r0] = p[i - 1], [a1, r1] = p[i], L = a1 - a0, q = (t - a0) / L;
  const slope = (j) => { const a = p[Math.max(0, j - 1)], b = p[Math.min(p.length - 1, j + 1)]; return ((b[1] - a[1]) / (b[0] - a[0])) * L; }, q2 = q * q, q3 = q2 * q;
  return (2 * q3 - 3 * q2 + 1) * r0 + (q3 - 2 * q2 + q) * slope(i - 1) + (3 * q2 - 2 * q3) * r1 + (q3 - q2) * slope(i);
}
/** Charxga qo'yilgan loy. */
export const lump = () => ({ H: 0.92, r: Float32Array.from({ length: ROWS }, (_, i) => 0.66 - 0.2 * (i / (ROWS - 1)) ** 3) });
export function at(c, y) { const k = clamp(y / c.H) * (ROWS - 1), i = Math.min(ROWS - 2, Math.floor(k)); return c.r[i] + (c.r[i + 1] - c.r[i]) * (k - i); }

/** Barmoq (fx — o'qdan uzoqligi, fy — balandligi) loyni o'sha joyga tortadi. k — kuchi 0..1, want — shakl, mag — andaza: chiziqqa yaqin kelsa, aniq o'tiradi. */
export function mould(c, fx, fy, k, want, mag) {
  const T = SHAPES[want], top = c.r[ROWS - 1], rim = Math.abs(fy - T.H) < mag + 0.05, near = Math.abs(fx - radius(want, fy)) < mag;
  let to = 0;
  if (rim && Math.abs(fx - radius(want, T.H)) < mag + 0.14) to = T.H; // chizilgan labiga tegdi
  else if (fy > c.H - 0.06 && fx < top + 0.45) to = rim ? T.H : fy; // tepaga tortadi
  else if (fx < top * 0.6 && fy > c.H - 0.35) to = rim ? T.H : fy; // ustidan bosadi
  if (to) { const was = c.H; c.H += (clamp(to, 0.3, 2) - was) * k * 0.7; const q = (was / c.H) ** 0.4; for (let i = 0; i < ROWS; i++) c.r[i] *= q; }
  if (fx < 0.14) return;
  for (let i = 0; i < ROWS; i++) { const y = (i / (ROWS - 1)) * c.H, w = Math.exp(-(((y - fy) / 0.17) ** 2)); if (w > 0.01) c.r[i] += (clamp(near ? radius(want, y) : fx, 0.18, 1.5) - c.r[i]) * w * k; }
}
/** Loy chizmaga qanchalik mos: ok — har qatori, share — mos ulushi, err — o'rtacha xato. */
export function fit(c, want) {
  const { H } = SHAPES[want], ok = []; let err = 0;
  for (let j = 0; j < ROWS; j++) { const y = (j / (ROWS - 1)) * H, d = Math.abs((y > c.H + 0.05 ? 0 : at(c, y)) - radius(want, y)); ok.push(d < TOL); err += Math.min(0.5, d); }
  const h = Math.abs(c.H - H);
  return { ok, share: (ok.filter(Boolean).length / ROWS) * (h < 0.09 ? 1 : 0.85), err: err / ROWS + Math.min(1, h) * 0.35 };
}

// ───────────── bo'yoq: o.zones = [{ a, b, c }] — pastdan tepaga (laganda — o'rtadan chetga), o.motif = { z, t, c, n } ─────────────
export const zoneAt = (o, s) => { const i = o.zones.findIndex((z) => s < z.b); return i < 0 ? o.zones.length - 1 : i; };
const rowS = (i) => (i + 0.5) / ROWS;
/** z-hoshiyaning to'g'ri bo'yalgan ulushi. */
export function coat(cells, o, z) { const want = KEYS.indexOf(o.zones[z].c) + 1; let n = 0, all = 0; for (let i = 0; i < ROWS; i++) if (zoneAt(o, rowS(i)) === z) for (let j = 0; j < ANG; j++) { all++; if (cells[i * ANG + j] === want) n++; } return n / (all || 1); }
export const dress = (t, o) => { const m = o.zones.reduce((s, z, i) => s + coat(t.cells, o, i) * (z.b - z.a), 0), M = o.motif; return M ? m * 0.62 + 0.38 * Math.min(1, t.stamps.filter((s) => s.t === M.t && s.c === M.c).reduce((s, q) => s + q.q, 0) / M.n) : m; };

export const LABEL = { shape: "Shakli", paint: "Bezagi", glaze: "Siri", fire: "Pishishi" };
/** t: { r, H, cells, stamps, glaze, bake } — tayyor idish, o — buyurtma. */
export function judge(t, o) {
  const j = grade({ shape: clamp(1.08 - (fit(t, o.shape).err - 0.02) * 4.2), paint: clamp(dress(t, o) * 1.04), glaze: clamp((t.glaze - 0.2) / 0.7), fire: t.bake < 0.9 ? clamp((t.bake - 0.35) / 0.55) : clamp(1 - (t.bake - 1.5) / 0.25) }, { shape: 0.36, paint: 0.34, glaze: 0.12, fire: 0.18 });
  return { ...j, worst: j.worst === "fire" ? (t.bake < 1 ? "raw" : "burnt") : j.worst };
}

export const PEOPLE = {
  bobo: ["Choyni faqat sopol piyolada ichaman, bolam.", "Otam ham kulol edi. Qani, ko'ray-chi."], buvi: ["Sepga beraman, chiroyli bo'lsin.", "Eskisini nevaram sindirib qo'ydi."],
  talaba: ["Yotoqxonada bitta ham idish qolmadi!", "Osh yeydigan idish kerak. Katta bo'lsin!"], bola: ["Oyimga sovg'a! Sirimni aytmang!", "Men sindirmadim, o'zi sindi..."],
  futbol: ["Kubok yo'q, shunga o'xshash narsa bo'ladimi?", "Yutgan jamoaga sovg'a kerak!"], shifokor: ["Asabga eng yaxshi dori — loy.", "Kasalxona uchun, quvnoqroq bo'lsin."],
  militsiya: ["Dalil sinib qoldi. Yangisi kerak.", "Hammasi qonuniy bo'lsin, usta."], blogger: ["Do'stlar, hozir loydan mo'jiza chiqadi!", "Kadrga chiroyli tushadigani bormi?"],
  kosmos: ["Bizda idish uchib ketadi. Og'irroq qiling.", "Yer sovg'asi — loydan. Zo'r!"], biznes: ["Ofisga. Qimmat ko'rinsin.", "Hamkorlarga sovg'a, tezroq iltimos."],
  robot: ["IDISH SO'RALDI. SHAKL ANIQLIGI: 99%.", "MOY QUYISH UCHUN IDISH KERAK."], oshpaz: ["Oshim chiroyli idishda yurishi kerak.", "Chetini tekis qil, hamkasb!"], tanqid: ["Rishton maktabimi bu? Ko'ramiz.", "Bir millimetr ham muhim."],
};
export const SAYS = { 5: ["Muzeyga qo'ysa bo'ladi! 🤩", "Qo'lingiz oltin ekan, usta!", "Rishtonlik ustalar ham havas qiladi!", "Buni hech kimga bermayman!", "Quyoshda yaltirashini qarang!"], 4: ["Juda chiroyli!", "Zo'r chiqibdi, rahmat!", "Dasturxonimning ko'rki bo'ladi."], 3: ["Bo'ladi, ishlatamiz.", "Yomon emas."] };
export const GRUMBLE = { shape: "Bu nimaning shakli? Kartoshkami?", paint: "Gullari boshqacha edi-ku!", glaze: "Yaltirashi qani? Siri yo'q-ku!", raw: "Voy, hali ho'l! Qo'limda ezilib ketdi!", burnt: "Yorilib ketibdi-ku!", late: "Choyim sovib, muz bo'ldi..." };

const color = (k, about) => ({ tab: "rang", icon: "🎨", name: `${PAINT[k].name} bo'yoq`, about, price: [PAINT[k].price] }), form = (icon, name, about, price) => ({ tab: "shakl", icon, name, about, price });
const UPS = {
  lagan: form("🍽️", "Lagan", "Yangi buyurtmalar: guli ichida", [90]), kuza: form("🏺", "Ko'za", "Bo'yni ingichka — qimmatroq", [180]), xum: form("⚱️", "Xum", "Eng katta va eng qimmat idish", [340]),
  sariq: color("sariq", "Quyoshday iliq rang"), yashil: color("yashil", "Yangi gullar uchun"), anor: color("anor", "Eng sotiladigan rang"),
  naqsh: { tab: "rang", icon: "🌸", name: "Naqsh qoliplari", about: "Bodom, yulduz, paxta: gulli idish qimmatroq", price: [80, 240, 520] },
  mold: { tab: "ish", icon: "📐", name: "Andaza", about: "Loy chizilgan shaklga osonroq o'tiradi", price: [110, 460] },
  brush: { tab: "ish", icon: "🖌️", name: "Keng cho'tka", about: "Bir surishda ko'proq bo'yaydi", price: [80, 340] },
  wheel: { tab: "ish", icon: "🛞", name: "Og'ir charx", about: "Tepgandan keyin uzoqroq aylanadi", price: [90, 380] },
  motor: { tab: "ish", icon: "⚡", name: "Elektr charx", about: "Endi pedalni tepish shart emas", price: [900] },
  kiln: { tab: "ish", icon: "🧱", name: "Katta xumdon", about: "Yana bitta idish sig'adi", price: [150, 520] },
  clay: { tab: "ish", icon: "🔥", name: "Qalin devor", about: "Xumdon issiqni uzoqroq ushlaydi", price: [100, 400] },
};
const DAYS = [
  ["Ochilish kuni", "Charx aylandi, loy tayyor!"],
  ["Mahalla choyi 🫖", "Hammaga piyola kerak", { shapes: ["piyola", "kosa"] }], ["Bahor bozori 🌷", "Gulli idishlar kuni", { flower: true }],
  ["Tanqidchi keldi!", "Har bir chiziqqa qaraydi!", { vip: true }], ["To'y kuni 🎉", "Sovg'alar kerak, tezroq!", { rush: 0.7 }],
  ["Uchar likopcha tushdi", "Ular lagandan uchib kelgan ekan", { who: ["kosmos", "robot", "kosmos", "robot"], shapes: ["lagan", "kosa"] }], ["Bolalar kuni 🎈", "Eng quvnoq ranglar", { who: ["bola", "talaba", "bola", "futbol"] }],
  ["Ko'rgazma 🖼️", "Faqat eng chiroylilari", { flower: true }], ["Bozor kuni", "Bobo va buvilar navbatda", { who: ["bobo", "buvi", "oshpaz", "buvi"] }],
];
const CUTS = { 2: [[0.5], [0.36], [0.66]], 3: [[0.26, 0.72], [0.2, 0.62], [0.36, 0.78]], 4: [[0.18, 0.5, 0.8], [0.22, 0.6, 0.84]] };
/** Bitta buyurtma. o: { lvl, who, vip, g: { shapes, colors, motifs }, shapes?, flower? } */
export function order(R, o) {
  const { g, lvl } = o, own = o.shapes?.filter((k) => g.shapes.includes(k)), shape = pick(R, lvl < 0.9 ? ["piyola", "kosa"] : own?.length ? own : lvl < 1.9 ? g.shapes.slice(0, 3) : g.shapes);
  const n = lvl < 0.9 ? 2 : lvl < 2.6 ? 3 : 3 + (R() < 0.35 || o.vip ? 1 : 0), cut = [0, ...pick(R, CUTS[n]), 1], zones = [];
  for (let i = 0; i < n; i++) { const was = zones[i - 1]?.c, l = g.colors.filter((c) => c !== was && (!was || !PAINT[was].light || !PAINT[c].light)); zones.push({ a: cut[i], b: cut[i + 1], c: pick(R, l) }); }
  const flower = o.flower || o.vip || (lvl >= 1.4 && R() < 0.7), z = zones.reduce((m, q, i) => (q.b - q.a > zones[m].b - zones[m].a ? i : m), 0), t = pick(R, g.motifs);
  const motif = flower && { z, t, n: MOTIF[t].n, c: PAINT[zones[z].c].light ? pick(R, g.colors.filter((c) => !PAINT[c].light)) : pick(R, g.colors.filter((c) => PAINT[c].light)) };
  return { who: o.who, vip: !!o.vip, shape, zones, ...(motif ? { motif } : {}), price: Math.round(SHAPES[shape].price + n * 3 + (motif ? 9 : 0)), line: pick(R, PEOPLE[o.who]) };
}
export const BIZ = biz({
  key: "kulol", icon: "🏺", unit: "idish", client: "xaridor", open: "Charxni aylantirish", gold: "Oltin ustaxona",
  tabs: [["shakl", "🏺 Shakl"], ["rang", "🎨 Bezak"], ["ish", "⚙️ Dastgoh"], ["zal", "🛋️ Zal"]], ups: UPS, days: DAYS, order, crowd: [3, 9], gap: 9, wait: [170, 125],
  ranks: [[0, "Shogird"], [350, "Kulol"], [1100, "Usta kulol"], [2800, "Rishton ustasi"], [6000, "Bosh usta"], [11000, "Kulollar qiroli 👑"]],
  fair: { lagan: 1, sariq: 1, mold: 1, brush: 1, wheel: 1, kiln: 1, clay: 1, naqsh: 1 },
  gear: (u) => ({ shapes: Object.keys(SHAPES).filter((k) => !UPS[k] || u(k)), colors: KEYS.filter((k) => !PAINT[k].price || u(k)), motifs: Object.keys(MOTIF).slice(0, 2 + u("naqsh")), mag: [0.13, 0.17, 0.23][u("mold")], brush: [0.09, 0.12, 0.16][u("brush")], hold: [11, 17, 30][u("wheel")], motor: !!u("motor"), slots: 2 + u("kiln"), cool: [26, 40, 64][u("clay")] }),
});
