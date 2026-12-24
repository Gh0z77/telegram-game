// 🍚 Oshxona: sof mantiq — qozondagi bosqichlar, qovurish, damlash, osh sifati, lagandagi porsiya, kunlar va do'kon.
import { biz, pick, grade, clamp, avg } from "./craft-sim.js";

/** Osh bosqichlari: [kalit, belgi, nima qilinadi]. "suz" — tayyor oshni suzish. */
export const STEPS = [
  ["olov", "🔥", "🪵 O'tinni qozon tagiga tashlang"], ["yog", "🛢️", "🛢️ Yog' idishini qozon ustida ushlab turing"], ["gosht", "🥩", "🥩 Go'shtni qozonga soling"], ["piyoz", "🧅", "🧅 Piyozni soling"],
  ["sabzi", "🥕", "🥕 To'g'ralgan sabzini qozonga soling"], ["suv", "💧", "💧 Ko'zadan belgigacha suv quying"], ["tuz", "🧂", "🧂 Tuz va zirani qozon ustida seping"], ["guruch", "🍚", "🍚 Guruchni qozon bo'ylab tekis yoying"],
  ["damla", "🫕", "🫕 Qopqoqni yoping — osh damlansin"], ["aralash", "🥄", "🥄 Kapgir bilan aylantirib aralashtiring"], ["suz", "🍽️", "🥄 Qozondan oshni laganga suzing"],
];
export const step = (k) => STEPS.findIndex((s) => s[0] === k);
export const FRY = { gosht: 6.5, piyoz: 4.5, sabzi: 5 }; // qovurilish vaqti, soniya
export const STEAM = 9; // damlash, soniya
export const TOPS = { // laganga qo'yiladiganlar: unit — narxi, price — do'konda ochish narxi (ming so'm)
  salat: { name: "Achchiq-chuchuk", unit: 4 }, tuxum: { name: "Tuxum", unit: 3 }, qazi: { name: "Qazi", unit: 9, price: 90 }, sarimsoq: { name: "Sarimsoq", unit: 3, price: 60 },
  noxat: { name: "No'xat", unit: 3, price: 130 }, mayiz: { name: "Mayiz", unit: 3, price: 180 }, bedana: { name: "Bedana tuxumi", unit: 6, price: 320 },
};
export const HOT = [0.55, 1.35]; // qovurish uchun yaxshi olov; damlashda 1.0 dan oshsa — tagi kuyadi

/** Yangi qozon. oil, water, salt: 1 — aynan me'yorida; fry — har go'sht, piyoz, sabzi bo'lagining pishgani. */
export const fresh = (left) => ({ step: 0, oil: 0, water: 0, salt: 0, cut: 1, fry: [], rice: 0, even: 1, steam: 0, burn: 0, mix: 0, left, full: left });
const band = (v, w = 0.18) => clamp(1 - (Math.abs(v - 1) - w) / 0.45);
/** Qozon sifati: har kim shu qozondan yeydi. */
export function quality(p) {
  const bad = p.fry.length ? p.fry.filter((c) => c < 0.5 || c > 1.55).length / p.fry.length : 1;
  return { gosht: clamp(1.02 - bad * 1.5 - p.burn * 0.5) * (0.85 + 0.15 * p.cut), guruch: clamp(band(p.water) * 0.5 + clamp(p.even * 1.25) * 0.25 + clamp(p.steam) * 0.25 - p.burn * 0.4), taste: clamp(band(p.salt, 0.3) * 0.6 + band(p.oil, 0.25) * 0.4), wet: p.water > 1, burn: p.burn };
}
export const LABEL = { gosht: "Zirvagi", guruch: "Guruchi", taste: "Tuzi", size: "Miqdori", top: "Ustidagisi" };
/** plate: { n — necha kapgir, top: [...] }, o: { n, top }, q — quality(qozon) */
export function judge(plate, o, q) {
  const left = [...o.top], hit = plate.top.reduce((a, k) => { const i = left.indexOf(k); return i < 0 ? a : (left.splice(i, 1), a + 1); }, 0), all = Math.max(o.top.length, plate.top.length);
  const j = grade({ gosht: q.gosht, guruch: q.guruch, taste: q.taste, size: plate.n === o.n ? 1 : Math.abs(plate.n - o.n) === 1 ? 0.45 : 0, top: all ? hit / all : undefined }, { gosht: 0.22, guruch: 0.24, taste: 0.14, size: 0.2, top: 0.2 });
  return { ...j, worst: j.worst === "guruch" ? (q.burn > 0.4 ? "burnt" : q.wet ? "wet" : "raw") : j.worst === "gosht" && q.burn > 0.4 ? "burnt" : j.worst };
}

export const PEOPLE = {
  bobo: ["Assalomu alaykum! Osh bormi, bolam?", "To'y oshidek bo'lsin-a!"], buvi: ["Sabzisi ko'p bo'lsin, qizim aytgan.", "Men ham o'n kishilik damlaganman."],
  talaba: ["Yotoqxonada makaron... osh sog'indim!", "Eng kattasidan, usta!"], bola: ["Mayizi menga, sabzisi sizga!", "Buvimnikidan zo'rmi?"],
  futbol: ["O'yindan oldin osh — kuch!", "Go'shti ko'proq tushsin!"], shifokor: ["Yog'i kamroq bo'lsin... mayli, bo'laveradi.", "Payshanba — osh kuni!"],
  militsiya: ["Hidi butun mahallaga ketibdi.", "Navbatsiz bo'lsa ham kutaman."], blogger: ["Do'stlar, haqiqiy qozon oshi!", "Lagani ham chiroyli ekan, kadrga!"],
  kosmos: ["Orbitada ham osh damlab bo'ladimi?", "Yerga faqat osh uchun tushdim."], biznes: ["Mehmonlarim keladi, uyaltirmang.", "Tezroq, lekin sifatli."],
  robot: ["GURUCH DONALARI: SANALMOQDA.", "ZIRA HIDI ANIQLANDI."], oshpaz: ["Zirvagingni ko'rsat-chi, hamkasb.", "Suvini qanday o'lchading?"], tanqid: ["Guruchi dona-dona bo'lsa — besh.", "Osh — milliy g'urur. Ko'ramiz."],
};
export const SAYS = {
  5: ["Mana buni osh desa bo'ladi! 🤩", "Guruchi dona-dona, og'izda eriydi!", "Oshpazga rahmat, to'yga chaqiraman!", "Bir laganini yuvib tushirdim!", "Buvamning oshidek!"],
  4: ["Juda mazali osh!", "Rahmat, to'yib oldim.", "Sabzisi ham, go'shti ham joyida!"], 3: ["Osh — osh-da, bo'laveradi.", "Yomon emas, choy ham bersangiz.", "Qorin to'ydi, rahmat."],
};
export const GRUMBLE = {
  gosht: "Zirvagi yaxshi qovurilmagan-ku...", raw: "Guruchi xom qolibdi! 🦷", wet: "Bu osh emas, shavla-ku!", burnt: "Tagi olib ketibdi! Kuyuk hidi bor 🔥", guruch: "Guruchi joyida emas...",
  taste: "Tuzi joyida emas-ku!", size: "Men boshqa miqdor so'ragandim!", top: "Ustiga qo'yadigani boshqa edi-ku!", late: "Osh sovuguncha qaridim, ketdim!",
};

const item = (k, icon, about) => ({ tab: "ing", icon, name: TOPS[k].name, about, price: [TOPS[k].price] });
const UPS = {
  sarimsoq: item("sarimsoq", "🧄", "Butun sarimsoq — osh ustidagi toj"), qazi: item("qazi", "🥓", "Eng ko'p so'raladigan qo'shimcha"), noxat: item("noxat", "🫘", "Samarqandcha osh ishqibozlariga"),
  mayiz: item("mayiz", "🍇", "Shirinroq osh sevadiganlarga"), bedana: item("bedana", "🥚", "Eng qimmat lagan shu bilan"),
  big: { tab: "osh", icon: "🫕", name: "Katta qozon", about: "Bir damlashda ko'proq osh chiqadi", price: [140, 420, 950] },
  wood: { tab: "osh", icon: "🪵", name: "Tut o'tini", about: "Olov sekinroq so'nadi", price: [80, 300] },
  spoon: { tab: "osh", icon: "🥄", name: "Katta kapgir", about: "Bir aylantirishda ko'proq aralashadi", price: [70, 280] },
  knife: { tab: "osh", icon: "🔪", name: "O'tkir pichoq", about: "Sabzi tezroq to'g'raladi", price: [90] },
  jug: { tab: "osh", icon: "🏺", name: "Belgili ko'za", about: "Suv va yog'ni aniq quyish osonroq", price: [110] },
};
const DAYS = [
  ["Ochilish kuni", "Qozon osildi, o'tin tayyor!"],
  ["Payshanba — osh kuni", "Butun mahalla oshga chiqadi"], ["Tanqidchi keldi!", "Guruch dona-dona bo'lsin!", { vip: true }], ["Nahorgi osh", "Boboylar saharlab keladi", { who: ["bobo", "buvi", "bobo", "oshpaz"] }],
  ["Talabalar kuni", "Hamma katta porsiya so'raydi", { who: ["talaba", "futbol", "talaba", "bola"], big: true }], ["To'y oshi 🎉", "Lagan to'la bo'lsin!", { rich: true }], ["Bozor kuni", "Navbat uzun, shoshiling", { rush: 0.65 }],
  ["Chet ellik mehmonlar", "Oshni birinchi marta tatib ko'rishadi", { who: ["kosmos", "robot", "blogger", "biznes"] }], ["Smena tanaffusi", "Shifokor va patrul birga keldi", { who: ["shifokor", "militsiya", "shifokor", "biznes"] }],
];
/** Bitta lagan buyurtmasi. o: { lvl, who, vip, g: { items }, big?, rich? } */
export function order(R, o) {
  const l = [...o.g.items], top = [], n = o.big ? (R() < 0.75 ? 2 : 1) : R() < 0.45 ? 2 : 1;
  for (let i = Math.min(l.length, (o.lvl < 0.9 ? 1 : o.lvl < 3 ? 1 + Math.floor(R() * 2) : 1 + Math.floor(R() * 3)) + (o.vip || o.rich ? 1 : 0)); i--; ) top.push(...l.splice(Math.floor(R() * l.length), 1));
  return { who: o.who, vip: !!o.vip, n, top, price: Math.round(6 + n * 9 + top.reduce((a, k) => a + TOPS[k].unit, 0)), line: pick(R, PEOPLE[o.who]) };
}
export const BIZ = biz({
  key: "osh", icon: "🍚", unit: "lagan", client: "mijoz", open: "O'choqni yoqish", gold: "Oltin qozon",
  tabs: [["ing", "🥚 Qo'shimcha"], ["osh", "🫕 O'choq"], ["zal", "🛋️ Choyxona"]], ups: UPS, days: DAYS, order, crowd: [4, 13], gap: 8, wait: [165, 110],
  ranks: [[0, "Shogird"], [350, "Oshpaz yordamchisi"], [1100, "Oshpaz"], [2800, "Usta oshpaz"], [6000, "To'y oshpazi"], [11000, "Osh qiroli 👑"]],
  fair: { qazi: 1, sarimsoq: 1, noxat: 1, big: 1, wood: 1, spoon: 1 },
  gear: (u) => ({ items: Object.keys(TOPS).filter((k) => !TOPS[k].price || u(k)), size: [8, 11, 14, 18][u("big")], cool: [34, 50, 75][u("wood")], blade: [0.34, 0.44, 0.56][u("spoon")], knife: u("knife") ? 2 : 1, mark: u("jug") ? 0.08 : 0 }),
});
export const wellFried = (l) => avg(l.map((c) => clamp(c, 0, 1)));
