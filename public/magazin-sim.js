// 🛒 Magazin: sof mantiq — tovarlar, xaltaga joylash, qaytim, baho, kunlar va do'kon.
import { biz, pick, grade, clamp } from "./craft-sim.js";

export const GOODS = { // unit — narxi (ming so'm), w — og'irligi 1..3, soft — mo'rt (ustiga og'iri tushsa ezilir), kg — shtrix-kodsiz, tarozida tortiladi, price — do'konda ochish narxi
  sut: { name: "Sut", unit: 8, w: 3 }, suv: { name: "Suv", unit: 4, w: 3 }, konserva: { name: "Konserva", unit: 10, w: 3 }, makaron: { name: "Makaron", unit: 7, w: 2 }, shokolad: { name: "Shokolad", unit: 6, w: 1 },
  non: { name: "Non", unit: 4, w: 1, soft: true }, tuxum: { name: "Tuxum", unit: 12, w: 1, soft: true }, olma: { name: "Olma", unit: 8, w: 2, kg: true }, kartoshka: { name: "Kartoshka", unit: 6, w: 3, kg: true }, pomidor: { name: "Pomidor", unit: 8, w: 1, soft: true, kg: true },
  sharbat: { name: "Sharbat", unit: 10, w: 3, price: 60 }, chips: { name: "Chips", unit: 8, w: 1, soft: true, price: 90 }, banan: { name: "Banan", unit: 11, w: 1, soft: true, kg: true, price: 130 }, choy: { name: "Choy", unit: 12, w: 2, price: 180 },
  kolbasa: { name: "Kolbasa", unit: 16, w: 2, price: 260 }, uzum: { name: "Uzum", unit: 13, w: 1, soft: true, kg: true, price: 340 }, tort: { name: "Tort", unit: 24, w: 1, soft: true, price: 480 },
};
export const NOTES = [1, 2, 5, 10, 20, 50]; // kassadagi pullar, ming so'm
export const MAX = 9;

/** Xaltaga yana bitta tovar tushdi: og'ir narsa ostidagi mo'rtlar eziladi. bag: [{ k, bad }], sturdy — mustahkam xalta. Ezilganlar qaytadi. */
export function pack(bag, k, sturdy = false) {
  const hit = GOODS[k].w >= (sturdy ? 3 : 2) ? bag.filter((x) => GOODS[x.k].soft && !x.bad) : [];
  for (const x of hit) x.bad = true;
  bag.push({ k, bad: false });
  return hit;
}
/** Mijoz qancha beradi: eng yaqin katta pul. */
export const gives = (sum, big) => { const l = [10, 20, 50, 100, 200, 500].filter((n) => n > sum); return big && l[1] ? l[1] : l[0]; };
/** Qaytimni eng kam qog'oz bilan yig'ish. */
export function change(n) { const out = []; for (const v of [...NOTES].reverse()) while (n >= v) { out.push(v); n -= v; } return out; }

export const LABEL = { scan: "Kassa", pack: "Xalta", pay: "To'lov" };
/** r: { miss — kassadagi xatolar, bag: [{ k, bad }], need — qaytim, got — berilgani, tries — karta urinishlari } */
export function judge(r) {
  const bad = r.bag.filter((x) => x.bad).length, d = r.got - r.need;
  const j = grade({ scan: clamp(1 - r.miss * 0.28), pack: clamp(1 - bad * 0.4), pay: r.card ? clamp(1.1 - r.tries * 0.2) : d ? clamp(d < 0 ? 0.25 + d / 20 : 0.6 - d / 15) : 1 }, { scan: 0.3, pack: 0.35, pay: 0.35 });
  return { ...j, worst: j.worst === "pay" ? (r.card ? "card" : d < 0 ? "less" : d > 0 ? "more" : "pay") : j.worst };
}
export const PEOPLE = {
  bobo: ["Assalomu alaykum! Nonni ustiga qo'ying, bolam.", "Qaytimini sanab bering, ko'zim o'tmaydi."], buvi: ["Tuxumlarni ehtiyot qiling, o'g'lim.", "Nevaralarga shirinlik oldim."],
  talaba: ["Oxirgi pulimga oldim...", "Tezroq, dars boshlanyapti!"], bola: ["Oyim ro'yxat berganlar!", "Shokoladni o'zim olaman!"],
  futbol: ["Suv ko'proq kerak, o'yin bor.", "Hammasini o'zim ko'taraman."], shifokor: ["Meva-sabzavot — eng yaxshi dori.", "Smenadan keyin eng birinchi ish — non."],
  militsiya: ["Hammasi joyidami, kassir?", "Navbatda turib oldim, qoida — qoida."], blogger: ["Do'stlar, bugun haftalik xarid!", "Xaltani chiroyli joylang, suratga olaman."],
  kosmos: ["Yerdagi pomidor... qanday go'zal!", "Bizda hamma narsa tubikda."], biznes: ["Karta o'tadimi?", "Vaqt — pul. Tezroq, iltimos."],
  robot: ["SHTRIX-KOD: ANIQLANDI. BIP.", "XARID RO'YXATI: 100% BAJARILDI."], oshpaz: ["Bugun katta ziyofat, masalliq kerak.", "Kartoshkasi yaxshi ekanmi?"], tanqid: ["Xizmat madaniyatiga baho beraman.", "Tuxum bitta ham sinmasin."],
};
export const SAYS = {
  5: ["Eng chaqqon kassir ekansiz! 🤩", "Xalta juda chiroyli joylangan!", "Endi faqat shu do'konga kelaman!", "Qaytimi ham aniq, rahmat!", "Navbat tez yuradi-ya sizda!"],
  4: ["Rahmat, zo'r xizmat!", "Tez va aniq, barakalla!", "Yana kelaman!"], 3: ["Mayli, bo'laveradi.", "Yomon emas, rahmat.", "Xo'p, sog' bo'ling."],
};
export const GRUMBLE = { scan: "Kassada adashib ketdingiz-ku!", pack: "Mo'rt narsalarim ezilib ketibdi-ku! 🥚", less: "Qaytimim kam-ku! Sanang!", more: "Ko'p berdingiz-ku... mayli 😄", card: "Kartam charchab qoldi...", pay: "To'lovda chalkashdingiz!", late: "Navbat yurmayapti! Ketdim!" };

const item = (k, icon, about) => ({ tab: "ing", icon, name: GOODS[k].name, about, price: [GOODS[k].price] });
const UPS = {
  sharbat: item("sharbat", "🧃", "Yangi tovar: sharbat"), chips: item("chips", "🍟", "Mo'rt, lekin hamma oladi"), banan: item("banan", "🍌", "Tarozida tortiladi"), choy: item("choy", "🫖", "Ko'k choy — mehmonga"),
  kolbasa: item("kolbasa", "🌭", "Qimmatroq xaridlar"), uzum: item("uzum", "🍇", "Eng shirin, eng mo'rt"), tort: item("tort", "🎂", "Eng qimmat tovar"),
  scan: { tab: "osh", icon: "🔦", name: "Kuchli skaner", about: "Shtrix-kodni osonroq o'qiydi", price: [90, 360] },
  bag: { tab: "osh", icon: "🛍️", name: "Mustahkam xalta", about: "Mo'rt narsalarni faqat eng og'irlari ezadi", price: [150] },
  scale: { tab: "osh", icon: "⚖️", name: "Aqlli tarozi", about: "Tarozi tugmalari kamroq — topish oson", price: [120] },
  till: { tab: "osh", icon: "🧮", name: "Aqlli kassa", about: "Qaysi pulni berishni ko'rsatib turadi", price: [240] },
  belt: { tab: "osh", icon: "🎞️", name: "Tez lenta", about: "Keyingi mijoz tovari tezroq keladi", price: [100, 380] },
};
const DAYS = [
  ["Ochilish kuni", "Lenta yurdi, skaner bip dedi!"],
  ["Maktab bozori", "Hamma shirinlik oladi", { who: ["bola", "buvi", "bola", "talaba"] }], ["Tekshiruvchi keldi!", "Xizmat madaniyati — a'lo bo'lsin!", { vip: true }], ["Meva-sabzavot kuni 🥕", "Tarozi dam olmaydi", { fresh: true }],
  ["Shanba navbati", "Hamma birdan keladi", { rush: 0.65 }], ["Katta xarid", "Xaltalar to'la bo'ladi", { big: true }], ["Futbol oldidan ⚽", "Suv va chips tugab qolmasin", { who: ["futbol", "talaba", "futbol", "blogger"] }],
  ["Koinot tanaffusi", "Ular pomidorni birinchi marta ko'rishi", { who: ["kosmos", "robot", "kosmos", "robot"] }], ["Bayram arafasi 🎉", "Tort va mevalar uchun navbat", { big: true, who: ["oshpaz", "buvi", "biznes", "shifokor"] }],
];
/** Bitta xarid. o: { lvl, who, vip, g: { items }, big?, fresh? } */
export function order(R, o) {
  const all = o.g.items, n = Math.min(MAX - 1, (o.lvl < 0.9 ? 3 : o.lvl < 3 ? 4 : 4 + Math.floor(R() * 2.4)) + (o.big ? 2 : 0) + (o.vip ? 1 : 0)), kg = all.filter((k) => GOODS[k].kg), code = all.filter((k) => !GOODS[k].kg), want = [];
  for (let i = 0; i < n; i++) { const l = (o.lvl >= 0.9 && R() < (o.fresh ? 0.6 : 0.28) ? kg : code), k = pick(R, l); if (want.filter((x) => x === k).length < 2) want.push(k); else i -= R() < 0.8 ? 1 : 0; }
  const price = want.reduce((a, k) => a + GOODS[k].unit, 0), card = o.lvl >= 2 && (o.who === "biznes" || o.who === "robot" || R() < 0.25);
  return { who: o.who, vip: !!o.vip, want, price, card, give: card ? price : gives(price, R() < 0.3), line: pick(R, PEOPLE[o.who]) };
}
export const BIZ = biz({
  key: "magazin", icon: "🛒", unit: "xaridor", client: "xaridor", open: "Magazinni ochish", gold: "Oltin kassa",
  tabs: [["ing", "🧃 Tovarlar"], ["osh", "🖥️ Kassa"], ["zal", "🛋️ Zal"]], ups: UPS, days: DAYS, order, crowd: [4, 13], gap: 7, wait: [120, 78],
  ranks: [[0, "Yangi kassir"], [350, "Kassir"], [1100, "Katta kassir"], [2800, "Do'kon mudiri"], [6000, "Supermarket egasi"], [11000, "Savdo qiroli 👑"]],
  fair: { sharbat: 1, chips: 1, banan: 1, choy: 1, scan: 1 },
  gear: (u) => ({ items: Object.keys(GOODS).filter((k) => !GOODS[k].price || u(k)), laser: [0.5, 0.72, 1][u("scan")], sturdy: !!u("bag"), keys: u("scale") ? 3 : 4, hintPay: !!u("till"), speed: [1, 1.7, 2.6][u("belt")] }),
});
