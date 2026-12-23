// 🔥 Shashlikxona: sof mantiq — sixga nima teriladi, cho'g'da qanday pishadi, qanday baholanadi, kunlar va do'kon.
import { biz, pick, grade, clamp, avg } from "./craft-sim.js";

export const SECT = 8; // six aylanasi shuncha bo'lakka bo'linib, har biri alohida pishadi
export const MAX = 5; // sixga eng ko'pi nechta bo'lak sig'adi
export const ITEMS = { // unit — bo'lagining narxi, price — do'konda ochish narxi (ming so'm); raw/done — xomi va pishgani
  gosht: { name: "Mol go'shti", unit: 4, meat: true, raw: "#b8202c", done: "#74371a", marb: 0.7 },
  piyoz: { name: "Piyoz", unit: 1.5, raw: "#e3b4dc", done: "#b9813f" },
  pomidor: { name: "Pomidor", unit: 2, raw: "#e2281a", done: "#b0341a" },
  tovuq: { name: "Tovuq", unit: 3.5, meat: true, raw: "#f2b59c", done: "#cf8330", price: 60 },
  bulgor: { name: "Bulg'or qalampiri", unit: 2, raw: "#36a236", done: "#5b7f2a", price: 90 },
  dumba: { name: "Dumba yog'i", unit: 3, meat: true, raw: "#fbe9dc", done: "#e0a344", price: 150 },
  qoziqorin: { name: "Qo'ziqorin", unit: 2.5, raw: "#ead9c0", done: "#a87440", price: 220 },
  lula: { name: "Lula kabob", unit: 5, meat: true, raw: "#a8473d", done: "#69361a", price: 380 },
};
const PATTERN = [[0, 1, 0], [0, 1, 0, 1], [0, 1, 2, 0], [0, 1, 0, 1, 0], [0, 1, 2, 1, 0], [0, 0, 1, 2, 0], [2, 0, 1, 0, 2]];

/** Cho'g' ustida bir on: pastga qaragan tomon tez pishadi, pishgani esa sekinroq kuyadi (ulgurib olish mumkin bo'lsin). rot — six burilishi, heat — cho'g' kuchi (≈1), even — keng six issiqni tarqatadi. */
export function bake(cook, dt, T, rot, heat, even = 0) {
  for (let i = 0; i < SECT; i++) { const c = Math.max(0, Math.cos((i / SECT) * 2 * Math.PI - rot + Math.PI / 2)) ** 1.3; cook[i] += (dt / T) * heat * (cook[i] > 1 ? 0.65 : 1) * (0.2 + even + (2 - even * 3.3) * c); }
}
/** Terilgani buyurtmaga qanchalik mos (0..1); teskari tomondan terilgan bo'lsa ham to'g'ri. */
export function match(have, want) {
  const L = Math.max(have.length, want.length) || 1, same = (l) => l.reduce((a, k, i) => a + (k === want[i]), 0) / L;
  const left = [...want], kinds = have.reduce((a, k) => { const i = left.indexOf(k); return i < 0 ? a : (left.splice(i, 1), a + 1); }, 0) / L;
  return Math.max(same(have), same([...have].reverse()), kinds * 0.7); // tartibi buzilgan, lekin hammasi bor — yarim baho
}
export const LABEL = { order: "Terilishi", bake: "Pishishi", even: "Tekisligi", salt: "Tuzi" };
/** k: { items, cook, salt } — tayyor six, o.want — buyurtma. */
export function judge(k, o) {
  const c = [...k.cook], m = avg(c), raw = c.filter((v) => v < 0.6).length / SECT, burnt = c.filter((v) => v > 1.45).length / SECT;
  const j = grade({ order: match(k.items, o.want), bake: clamp(1 - (Math.abs(m - 1) - 0.14) / 0.42 - raw * 0.5 - burnt * 0.8), even: clamp(1.15 - avg(c.map((v) => Math.abs(v - m))) * 3.4), salt: clamp(1.25 - Math.abs(k.salt - 0.62) * 2.1) }, { order: 0.36, bake: 0.34, even: 0.16, salt: 0.14 });
  return { ...j, worst: j.worst === "bake" || j.worst === "even" ? (raw > burnt ? "raw" : burnt ? "burnt" : j.worst) : j.worst === "salt" ? (k.salt > 0.62 ? "salty" : "salt") : j.worst };
}
export const PEOPLE = {
  bobo: ["Yumshoqroq bo'lsin, bolam, tish yo'q.", "Hidi ko'chaning boshidan olib keldi!"], buvi: ["Nevaralarga olib boraman, chiroyli tering.", "Non bilan yeyiladi-da bu!"],
  talaba: ["Imtihondan o'tdim! Nishonlaymiz!", "Ochman. Juda ochman."], bola: ["Amaki, menga KATTASIDAN!", "Pomidorini oyimga beraman."],
  futbol: ["Yutdik! Hammaga shashlik!", "Oqsil kerak, murabbiy aytdi."], shifokor: ["Kuygani zararli. Ehtiyot bo'ling.", "Tanaffus — o'n daqiqa. Ulgurasizmi?"],
  militsiya: ["Tutun bor degan xabar tushdi... mazali tutun.", "Bir six — va hech kim ko'rmadi."], blogger: ["Do'stlar, eng zo'r shashlikxonani topdim!", "Olov kadrga tushsin!"],
  kosmos: ["Bizda olov yonmaydi. Kislorod yo'q.", "Marsga ham olib ketsam bo'ladimi?"], biznes: ["Tezroq, telefonim jiringlayapti.", "Eng yaxshisidan. Narxi muhim emas."],
  robot: ["HARORAT: 240°. ISHTAHA: 100%.", "SIX SO'RALADI. TARTIB MUHIM."], oshpaz: ["Hamkasb, cho'g'ingni ko'rsat-chi.", "Tuzini me'yorida sol, xo'pmi?"], tanqid: ["Hmm. Cho'g'i bir tekismi?", "Shashlik — sinov. Ko'ramiz."],
};
export const SAYS = { 5: ["Og'izda eriydi! 🤩", "Sharbati oqib turibdi-ya!", "Cho'g' ustasi ekansiz!", "Samarqandda ham bunaqasi yo'q!", "Yana bittasini tayyorlayvering!"], 4: ["Juda mazali!", "Zo'r pishibdi, rahmat.", "Hidi ham, ta'mi ham joyida!"], 3: ["Bo'ladi, non bilan ketadi.", "Yomon emas."] };
export const GRUMBLE = { order: "Men boshqacha so'ragandim-ku!", raw: "Bu hali xom! Ma'rab yuboradi hozir! 🐑", burnt: "Bu go'shtmi, ko'mirmi?! 🔥", bake: "Pishishi joyida emas...", even: "Bir tomoni kuygan, bir tomoni xom!", salt: "Tuzini qizg'anibsiz-ku!", salty: "Voy, tuz konimi bu?!", late: "Ochdan o'ldirdingiz-ku!" };

const item = (k, icon, about) => ({ tab: "ing", icon, name: ITEMS[k].name, about, price: [ITEMS[k].price] });
const UPS = {
  tovuq: item("tovuq", "🍗", "Yangi buyurtmalar: tovuqli six"), bulgor: item("bulgor", "🫑", "Sabzavotli sixlar qimmatroq"), dumba: item("dumba", "🥓", "Dumbali shashlik — bobolar sevimlisi"),
  qoziqorin: item("qoziqorin", "🍄", "Go'shtsiz six yeydiganlar uchun"), lula: item("lula", "🌭", "Eng qimmat six"),
  long: { tab: "osh", icon: "🧱", name: "Uzun mangal", about: "Yana bitta six sig'adi", price: [130, 460] },
  coal: { tab: "osh", icon: "🪵", name: "Saksovul ko'mir", about: "Cho'g' sekinroq so'nadi", price: [80, 330] },
  fan: { tab: "osh", icon: "🪭", name: "Katta yelpig'ich", about: "Bir yelpishda ko'proq qizdiradi", price: [60, 260] },
  wide: { tab: "osh", icon: "🗡️", name: "Keng six", about: "Go'sht tekisroq pishadi", price: [110, 480] },
  shaker: { tab: "osh", icon: "🧂", name: "Usta tuzdoni", about: "Tuzni oshirib yuborish qiyinroq", price: [140] },
};
const DAYS = [
  ["Ochilish kuni", "Ko'mir yondi, hid taraldi!"],
  ["Mahalla yig'ildi", "Hid hammani uyidan olib chiqdi"], ["Talabalar kuni", "Och qorin — katta ishtaha", { who: ["talaba", "bola", "talaba", "blogger"] }],
  ["Tanqidchi keldi!", "Cho'g'dan ko'z uzmang!", { vip: true }], ["Futbol kechasi ⚽", "Hamma birdan keladi", { who: ["futbol", "bola", "futbol", "militsiya"], rush: 0.6 }],
  ["To'y kuni 🎉", "Hamma uzun six so'raydi", { long: true }], ["Uchar likopcha tushdi", "Ular olovni birinchi marta ko'rishi", { who: ["kosmos", "robot", "kosmos", "robot"] }],
  ["Go'shtsiz kun 🥦", "Bugun sabzavotli six urfda", { veg: true }], ["Bozor kuni", "Bobo va buvilar navbatda", { who: ["bobo", "buvi", "oshpaz", "buvi"] }],
];
/** Bitta six buyurtmasi. o: { lvl, who, vip, g: { items }, long?, veg? } */
export function order(R, o) {
  const all = o.g.items, meat = all.filter((k) => ITEMS[k].meat), veg = all.filter((k) => !ITEMS[k].meat), green = o.veg && R() < 0.6 && veg.length > 2;
  const p = o.long || o.vip ? pick(R, PATTERN.slice(3)) : pick(R, PATTERN.slice(0, o.lvl < 0.9 ? 1 : o.lvl < 2.5 ? 3 : PATTERN.length)), a = pick(R, green ? veg : meat), rest = (green ? veg : [...veg, ...meat]).filter((k) => k !== a), b = pick(R, o.lvl < 0.9 ? veg : rest), c = pick(R, rest.filter((k) => k !== b).length ? rest.filter((k) => k !== b) : [b]);
  const want = p.map((i) => [a, b, c][i]);
  return { who: o.who, vip: !!o.vip, want, price: Math.round(9 + want.reduce((s, k) => s + ITEMS[k].unit, 0)), line: pick(R, PEOPLE[o.who]) };
}
export const BIZ = biz({
  key: "kabob", icon: "🍢", unit: "six", client: "mijoz", open: "Cho'g'ni yoqish", gold: "Oltin mangal",
  tabs: [["ing", "🥩 Masalliq"], ["osh", "🔥 Mangal"], ["zal", "🛋️ Zal"]], ups: UPS, days: DAYS, order, crowd: [4, 13], gap: 7, wait: [80, 52],
  ranks: [[0, "Shogird"], [350, "Kabobpaz"], [1100, "Usta kabobpaz"], [2800, "Cho'g' ustasi"], [6000, "Bosh kabobpaz"], [11000, "Shashlik qiroli 👑"]],
  fair: { tovuq: 1, bulgor: 1, long: 1, coal: 1, fan: 1, wide: 1 },
  gear: (u) => ({ items: Object.keys(ITEMS).filter((k) => !ITEMS[k].price || u(k)), slots: 3 + u("long"), cool: [26, 38, 60][u("coal")], blow: [1, 1.4, 1.9][u("fan")], even: [0, 0.12, 0.26][u("wide")], salt: u("shaker") ? 0.6 : 1 }),
});
