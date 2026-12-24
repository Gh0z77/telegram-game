// 🏨 Mehmonxona: sof mantiq — xona holati, mehmon istaklari, baho, kunlar va do'kon.
import { biz, pick, grade, clamp } from "./craft-sim.js";

export const EXTRA = { // xonaga qo'yiladiganlar: unit — narxi, price — do'konda ochish narxi (ming so'm)
  gul: { name: "Gul", unit: 5 }, meva: { name: "Meva", unit: 6 }, sochiq: { name: "Sochiq", unit: 4 },
  shippak: { name: "Shippak", unit: 4, price: 60 }, choy: { name: "Choy", unit: 5, price: 100 }, shokolad: { name: "Shokolad", unit: 5, price: 160 }, kitob: { name: "Kitob", unit: 4, price: 240 }, ayiq: { name: "Ayiqcha", unit: 8, price: 350 },
};
export const STAY = 13; // mehmon shuncha soniya uxlaydi
export const DUST = 56; // poldagi chang nuqtalari
export const PILLOWS = 2;

/** Yangi (iflos) xona. trash — axlatlar soni, dust — tozalangan nuqtalar, sheet: "old" | null | "new", fold — choyshab g'ijimligi 1..0 */
export const dirty = (n = 4) => ({ trash: n, all: n, dust: 0, sheet: "old", fold: 1, pillows: 0, extra: [] });
export const clean = (r) => ({ trash: 1 - r.trash / Math.max(1, r.all), dust: clamp(r.dust / (DUST * 0.93)), bed: r.sheet === "new" ? clamp((1 - r.fold) * 1.08) * 0.7 + (r.pillows / PILLOWS) * 0.3 : 0 });
/** Xona qancha tayyor: 0..1 (qo'shimchalarsiz). */
export const ready = (r) => { const c = clean(r); return c.trash * 0.3 + c.dust * 0.3 + c.bed * 0.4; };
export const LABEL = { tidy: "Tozaligi", bed: "O'rin-ko'rpasi", wish: "Istaklari" };
export function judge(r, o) {
  const c = clean(r), left = [...o.want], hit = r.extra.reduce((a, k) => { const i = left.indexOf(k); return i < 0 ? a : (left.splice(i, 1), a + 1); }, 0), n = Math.max(o.want.length, r.extra.length);
  const j = grade({ tidy: clamp(Math.min(c.trash, c.dust) * 0.65 + (c.trash + c.dust) * 0.18), // bittasi chala bo'lsa ham xona toza emas
     bed: c.bed, wish: n ? hit / n : 1 }, { tidy: 0.36, bed: 0.34, wish: 0.3 });
  return { ...j, worst: j.worst === "tidy" ? (c.trash < c.dust ? "trash" : "dust") : j.worst === "bed" && r.sheet !== "new" ? "sheet" : j.worst };
}

export const PEOPLE = {
  bobo: ["Yo'ldan charchadim, bolam. Tinch xona bormi?", "Nevaramning to'yiga keldim!"], buvi: ["Choyshabi toza bo'lsin, qizim.", "Uyimdagidek shinam bo'lsa bas."],
  talaba: ["Eng arzonidan... lekin shinamrog'idan!", "Ertaga imtihon, uxlab olay."], bola: ["Biz dengizga ketyapmiz!", "Karavotda sakrasa bo'ladimi?"],
  futbol: ["Ertaga final. Yaxshi uxlashim kerak!", "Oyoqlarim dam olsin."], shifokor: ["Konferensiyaga keldim. Tozalik — birinchi.", "Changga allergiyam bor."],
  militsiya: ["Xizmat safari. Bir kechaga.", "Eshigi yaxshi yopiladimi?"], blogger: ["Do'stlar, xona sharhi! Boshladik!", "Xona chiroyli bo'lsa — tavsiya qilaman!"],
  kosmos: ["Olti oy vaznsizlikda uxladim. Karavot!", "Yulduz ko'rinadigan xona bormi?"], biznes: ["Bir kecha. Eng yaxshi xona.", "Ertalab soat 6 da uyg'oting."],
  robot: ["QUVVATLASH UCHUN XONA KERAK.", "CHANG DARAJASI: TEKSHIRILADI."], oshpaz: ["Oshxonangiz bormi? Shunchaki so'radim.", "Mehmondo'stlikni ko'raylik-chi."], tanqid: ["Yulduzlaringizni sanab ko'raman.", "Choyshabdagi har bir g'ijimni ko'raman."],
};
export const SAYS = {
  5: ["Uyimdan ham shinam ekan! 🤩", "Choyshabi oynadek tekis!", "Besh yulduzli mehmonxona!", "Shu yerda qolib ketsam bo'ladimi?", "Hammasi aytganimdek, rahmat!"],
  4: ["Juda yaxshi xona, rahmat!", "Toza va shinam!", "Yaxshi dam olaman."], 3: ["Mayli, bir kechaga bo'ladi.", "Yomon emas.", "Xo'p, uxlab chiqaman."],
};
export const GRUMBLE = { trash: "Xonada axlat yotibdi-ku!", dust: "Pol chang-ku! Apchxu! 🤧", tidy: "Xona yaxshi tozalanmagan!", sheet: "Choyshab qani?! Eski-ku bu!", bed: "O'rin g'ijim-g'ijim-ku!", wish: "Men so'ragan narsalar qani?", late: "Boshqa mehmonxonaga ketdim!" };

const item = (k, icon, about) => ({ tab: "ing", icon, name: EXTRA[k].name, about, price: [EXTRA[k].price] });
const UPS = {
  shippak: item("shippak", "🩴", "Yumshoq shippak — uydagidek"), choy: item("choy", "🍵", "Xonaga issiq choy"), shokolad: item("shokolad", "🍫", "Yostiq ustida kichik sovg'a"), kitob: item("kitob", "📖", "Uxlashdan oldin o'qiydiganlarga"), ayiq: item("ayiq", "🧸", "Eng qimmat xonalar shu bilan"),
  room: { tab: "osh", icon: "🚪", name: "Yana bir xona", about: "Bir vaqtda ko'proq mehmon yashaydi", price: [160, 620] },
  vac: { tab: "osh", icon: "🌀", name: "Kuchli changyutgich", about: "Bir yurishda kengroq tozalaydi", price: [90, 340] },
  iron: { tab: "osh", icon: "🧺", name: "Dazmollangan choyshab", about: "Choyshab kamroq g'ijim bo'lib tushadi", price: [80, 300] },
  bin: { tab: "osh", icon: "🗑️", name: "Katta chelak", about: "Axlatni yaqinidan o'tkazsangiz ham tushadi", price: [70] },
  bell: { tab: "osh", icon: "🛎️", name: "Tezkor ro'yxat", about: "Mehmonlar xonani tezroq bo'shatadi", price: [130, 480] },
};
const DAYS = [
  ["Ochilish kuni", "Qizil gilam yozildi, xush kelibsiz!"],
  ["Sayyohlar avtobusi", "Hamma birdan joylashmoqchi", { rush: 0.65 }], ["Yulduz tekshiruvchisi!", "Changning zarrasi ham qolmasin!", { vip: true }], ["To'y mehmonlari 🎉", "Gul va mevani ko'p so'rashadi", { rich: true, who: ["bobo", "buvi", "blogger", "oshpaz"] }],
  ["Shifokorlar anjumani", "Tozalik — eng muhimi", { who: ["shifokor", "shifokor", "biznes", "militsiya"] }], ["Futbol finali ⚽", "Jamoa erta yotadi", { who: ["futbol", "futbol", "talaba", "futbol"] }], ["Oilaviy dam olish", "Bolalar ayiqcha so'raydi", { who: ["bola", "buvi", "bola", "bobo"] }],
  ["Kosmik mehmonlar", "Ular karavotni birinchi marta ko'rishi", { who: ["kosmos", "robot", "kosmos", "robot"] }], ["Ishbilarmonlar kuni", "Vaqt tig'iz, choychaqa katta", { who: ["biznes", "biznes", "blogger", "militsiya"], rush: 0.8 }],
];
/** Bitta mehmon. o: { lvl, who, vip, g: { items }, rich? } */
export function order(R, o) {
  const l = [...o.g.items], want = []; for (let i = Math.min(l.length, (o.lvl < 0.9 ? 1 : o.lvl < 3 ? 2 : 1 + Math.floor(R() * 3)) + (o.vip || o.rich ? 1 : 0)); i--; ) want.push(...l.splice(Math.floor(R() * l.length), 1));
  return { who: o.who, vip: !!o.vip, want, price: Math.round(17 + want.reduce((a, k) => a + EXTRA[k].unit, 0)), line: pick(R, PEOPLE[o.who]) };
}
export const BIZ = biz({
  key: "hotel", icon: "🏨", unit: "mehmon", client: "mehmon", open: "Mehmon kutish", gold: "Oltin qabulxona",
  tabs: [["ing", "🌸 Qulaylik"], ["osh", "🚪 Xonalar"], ["zal", "🛋️ Zal"]], ups: UPS, days: DAYS, order, crowd: [4, 12], gap: 9, wait: [130, 86],
  ranks: [[0, "Farrosh"], [350, "Xona bekasi"], [1100, "Administrator"], [2800, "Menejer"], [6000, "Direktor"], [11000, "Mehmonxona egasi 👑"]],
  fair: { shippak: 1, choy: 1, vac: 1 },
  gear: (u) => ({ items: Object.keys(EXTRA).filter((k) => !EXTRA[k].price || u(k)), rooms: 2 + u("room"), vac: [0.34, 0.45, 0.58][u("vac")], crisp: [1, 0.72, 0.48][u("iron")], bin: u("bin") ? 0.75 : 0.45, stay: [1, 0.8, 0.6][u("bell")] }),
});
