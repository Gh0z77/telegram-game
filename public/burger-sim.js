// 🍔 Burgerxona: sof mantiq — qatlamlar tartibi, kotlet pishishi, sous, baho, kunlar va do'kon.
import { biz, pick, grade, clamp, avg } from "./craft-sim.js";

export const MAX = 9; // bulochkalar orasiga eng ko'pi bilan shuncha qatlam
export const WIDE = 0.47; // burger radiusi
export const FRY = 8; // kotletning bir tomoni shuncha soniyada pishadi
export const ITEMS = { // h — qalinligi, unit — narxi, price — do'konda ochish narxi (ming so'm), sauce — sous rangi
  kotlet: { name: "Kotlet", h: 0.15, unit: 8 },
  pishloq: { name: "Pishloq", h: 0.035, unit: 2.5 },
  salat: { name: "Salat bargi", h: 0.06, unit: 1.5 },
  pomidor: { name: "Pomidor", h: 0.055, unit: 2 },
  ketchup: { name: "Ketchup", h: 0.022, unit: 1, sauce: "#cf2212" },
  mayonez: { name: "Mayonez", h: 0.022, unit: 1, sauce: "#fbeecb" },
  piyoz: { name: "Piyoz", h: 0.05, unit: 1, price: 40 },
  bodring: { name: "Tuzlangan bodring", h: 0.045, unit: 1.5, price: 70 },
  xantal: { name: "Xantal", h: 0.022, unit: 1.5, sauce: "#eaa914", price: 100 },
  tuxum: { name: "Qovurilgan tuxum", h: 0.055, unit: 3.5, price: 160 },
  bekon: { name: "Mol bekoni", h: 0.055, unit: 4.5, price: 260 },
  qalampir: { name: "Achchiq qalampir", h: 0.045, unit: 2, price: 340 },
  avokado: { name: "Avokado", h: 0.06, unit: 4, price: 450 },
};

/** Kotlet plitada: down — pastdagi tomoni (0 | 1); yupqa bosilgani tez pishadi, pishgani sekinroq kuyadi. */
export function fry(p, dt, hot = 1) {
  const thin = 0.35 + 0.65 * Math.min(1.3, p.flat), c = p.cook;
  c[p.down] += (dt / FRY) * hot * thin * (c[p.down] > 1 ? 0.6 : 1);
  c[1 - p.down] += (dt / FRY) * hot * 0.06;
}
/** Terilgani buyurtmaga qanchalik mos (0..1): tartibi ham hisobga olinadi. */
export function match(have, want) {
  const m = have.length, n = want.length, t = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0)), left = [...want];
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) t[i][j] = have[i - 1] === want[j - 1] ? t[i - 1][j - 1] + 1 : Math.max(t[i - 1][j], t[i][j - 1]);
  const kinds = have.reduce((a, k) => { const i = left.indexOf(k); return i < 0 ? a : (left.splice(i, 1), a + 1); }, 0);
  return Math.max(t[m][n], kinds * 0.75) / (Math.max(m, n) || 1);
}
export const LABEL = { order: "Qatlamlar", bake: "Kotlet", neat: "Tekisligi", sauce: "Sousi" };
const side = (c) => clamp(1 - (Math.abs(c - 1.03) - 0.18) / 0.42);
/** b: { items, patties: [{ cook: [a, b], flat }], off: [har qatlam markazdan qancha siljigan], sauces: [{ cov, over }] } */
export function judge(b, o) {
  const c = b.patties.flatMap((p) => p.cook), raw = c.filter((v) => v < 0.6).length / (c.length || 1), burnt = c.filter((v) => v > 1.5).length / (c.length || 1);
  const j = grade({
    order: match(b.items, o.want),
    bake: c.length ? clamp(avg(c.map(side)) * 0.85 + avg(b.patties.map((p) => clamp(1.2 - Math.abs(p.flat - 1) * 1.7))) * 0.15 - raw * 0.35 - burnt * 0.45) : undefined,
    neat: clamp(1.18 - (avg(b.off) / WIDE) * 2.6),
    sauce: b.sauces.length ? clamp(avg(b.sauces.map((s) => Math.min(1, s.cov / 0.45) - s.over))) : undefined,
  }, { order: 0.36, bake: 0.32, neat: 0.18, sauce: 0.14 });
  return { ...j, worst: j.worst === "bake" ? (raw > burnt ? "raw" : burnt ? "burnt" : "bake") : j.worst };
}

export const PEOPLE = {
  bobo: ["Bu qanday somsa, bolam? Ikki qavatli non-ku!", "Nevaram maqtadi, bir ko'ray-chi."], buvi: ["Ko'katini ko'proq qo'ying, foydali.", "Ikkita ol, dedim, bittasi uyga."],
  talaba: ["Stipendiya tushdi! Eng kattasidan!", "Kechasi dars qildim, ochman."], bola: ["Men pishloqlisini xohlayma-an!", "O'yinchog'i ham bormi?"],
  futbol: ["Mashg'ulotdan keyin bir burger — qonun!", "Go'shti qalin bo'lsin, usta."], shifokor: ["Haftada bir marta mumkin. Bugun o'sha kun.", "Ko'katsiz bermang."],
  militsiya: ["Patrul to'xtadi: burger tanaffusi.", "Hujjat kerakmas, burger kerak."], blogger: ["Do'stlar, bugun burger testi!", "Kesimini kadrga olaman, chiroyli tering!"],
  kosmos: ["Tubikdagi ovqat jonga tegdi.", "Vaznsizlikda qatlamlari uchib ketmaydimi?"], biznes: ["Yig'ilish 5 daqiqadan keyin. Tez!", "Hisobga yozing, eng yaxshisidan."],
  robot: ["QATLAMLAR TARTIBI: MUHIM.", "BURGER = NON + GO'SHT + BAXT."], oshpaz: ["Hamkasb, kotletni bosib qovurasanmi?", "Sousini tekis sur, xo'pmi?"], tanqid: ["Ko'ramiz, minorangiz qiyshiq emasmi.", "Kotletni ikki tomonidan tekshiraman."],
};
export const SAYS = {
  5: ["Burger emas, qo'shiq! 🤩", "Sharbati qo'limdan oqyapti!", "Umrimda yemagan burgerim!", "Kotleti rosa qarsillaydi!", "Yana bitta! Yo'q, ikkita!"],
  4: ["Zo'r chiqibdi!", "Mazali, rahmat!", "Hammasi joyida, usta!"], 3: ["Bo'ladi, qornim to'ydi.", "Yomon emas.", "O'rtacha, lekin yeyman."],
};
export const GRUMBLE = {
  order: "Men boshqacha so'ragandim-ku!", raw: "Kotlet hali xom! Mo'lab yuboradi! 🐄", burnt: "Kotlet emas, ko'mir-ku! 🔥", bake: "Kotleti joyida pishmagan...",
  neat: "Bu burgermi, Piza minorasimi?!", sauce: "Sousi qani? Quruq-ku!", late: "Och qoldim, boshqa joyga ketdim!",
};

const item = (k, icon, about) => ({ tab: "ing", icon, name: ITEMS[k].name, about, price: [ITEMS[k].price] });
const UPS = {
  piyoz: item("piyoz", "🧅", "Yangi buyurtmalar: piyozli burger"), bodring: item("bodring", "🥒", "Klassik amerikacha ta'm"), xantal: item("xantal", "🟡", "Uchinchi sous idishi"),
  tuxum: item("tuxum", "🍳", "Nonushtaga burger so'raydiganlar uchun"), bekon: item("bekon", "🥓", "Qarsildoq mol bekoni"), qalampir: item("qalampir", "🌶️", "Achchiqni sevadiganlar ko'p"), avokado: item("avokado", "🥑", "Eng qimmat burgerlar shu bilan"),
  wide: { tab: "osh", icon: "🍳", name: "Keng plita", about: "Yana bitta kotlet sig'adi", price: [130, 380, 900] },
  gas: { tab: "osh", icon: "🔥", name: "Kuchli olov", about: "Kotlet tezroq pishadi", price: [90, 340] },
  press: { tab: "osh", icon: "🔨", name: "Cho'yan press", about: "Kotletni kerakli qalinlikda bosish osonroq", price: [80] },
  plate: { tab: "osh", icon: "🍽️", name: "Chuqur laganda", about: "Qatlamlar o'rtaga yaxshiroq tushadi", price: [110, 420] },
  nozzle: { tab: "osh", icon: "🧴", name: "Keng uchli idish", about: "Sous ikki barobar tez surkaladi", price: [120] },
};
const DAYS = [
  ["Ochilish kuni", "Plita qizidi, non hidi taraldi!"],
  ["Maktabdan keyin", "Bolalar to'g'ri shu yerga yuguradi", { who: ["bola", "talaba", "bola", "blogger"] }], ["Tanqidchi keldi!", "Minorani tik tering!", { vip: true }],
  ["Katta burgerlar kuni", "Bugun ikki kotletlisi urfda", { big: true }], ["Final kechasi ⚽", "Hamma birdan keladi", { who: ["futbol", "bola", "futbol", "militsiya"], rush: 0.6 }],
  ["Tungi smena", "Shifokor ham, patrul ham och", { who: ["shifokor", "militsiya", "biznes", "talaba"] }], ["Yengil tushlik 🥗", "Go'shtsiz burger so'rashadi", { veg: true }],
  ["Kosmik tushlik", "Ular burgerni birinchi marta ko'rishi", { who: ["kosmos", "robot", "kosmos", "robot"] }], ["Oila kuni", "Bobo ham, nevara ham navbatda", { who: ["bobo", "bola", "buvi", "bola"] }],
];
const mix = (R, l) => l.map((v) => [R(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
/** Bitta burger buyurtmasi, want — pastdan yuqoriga. o: { lvl, who, vip, g: { items }, big?, veg? } */
export function order(R, o) {
  const all = o.g.items, wet = all.filter((k) => ITEMS[k].sauce), dry = mix(R, all.filter((k) => !ITEMS[k].sauce && k !== "kotlet")), green = o.veg && R() < 0.6;
  const n = (o.lvl < 0.9 ? 1 : o.lvl < 2.5 ? 2 : 2 + Math.floor(R() * 2.6)) + (o.vip ? 1 : 0) + (green ? 1 : 0), add = dry.slice(0, n), want = green ? [] : ["kotlet"];
  if (add.includes("pishloq")) want.push("pishloq"); // pishloq issiq kotlet ustida eriydi
  want.push(...add.filter((k) => k !== "pishloq"));
  const slip = (k) => { const a = want[1] === "pishloq" ? 2 : 1; want.splice(a + Math.floor(R() * (want.length - a + 1)), 0, k); };
  if (!green && (o.big ? R() < 0.7 : o.lvl > 1.5 && R() < 0.25)) slip("kotlet");
  for (let i = o.lvl > 3 && R() < 0.35 ? 2 : 1; i--; ) slip(pick(R, wet));
  for (let i = want.length - 1; i > 0; i--) if (want[i] === want[i - 1]) want.splice(i, 1); // bir xil qatlam ketma-ket kelmaydi
  return { who: o.who, vip: !!o.vip, want: want.slice(0, MAX), price: Math.round(10 + want.reduce((s, k) => s + ITEMS[k].unit, 0)), line: pick(R, PEOPLE[o.who]) };
}
export const BIZ = biz({
  key: "burger", icon: "🍔", unit: "burger", client: "mijoz", open: "Plitani yoqish", gold: "Oltin plita",
  tabs: [["ing", "🥬 Masalliq"], ["osh", "🍳 Oshxona"], ["zal", "🛋️ Zal"]], ups: UPS, days: DAYS, order, crowd: [4, 13], gap: 8, wait: [92, 60],
  ranks: [[0, "Yordamchi"], [350, "Burgerchi"], [1100, "Plita ustasi"], [2800, "Bosh oshpaz"], [6000, "Burger ustasi"], [11000, "Burger qiroli 👑"]],
  fair: { piyoz: 1, bodring: 1, xantal: 1, tuxum: 1, wide: 1, plate: 1 },
  gear: (u) => ({ items: Object.keys(ITEMS).filter((k) => !ITEMS[k].price || u(k)), slots: 3 + u("wide"), hot: [1, 1.22, 1.5][u("gas")], soft: u("press") ? 0.14 : 0, pull: [0.4, 0.55, 0.7][u("plate")], jet: u("nozzle") ? 2 : 1 }),
});
