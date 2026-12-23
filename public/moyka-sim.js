// 🚿 Avtomoyka: sof mantiq — kim qanday mashinada keladi, nima so'raydi, ish qanday baholanadi va do'konda nima bor.
import { biz, pick, grade, clamp } from "./craft-sim.js";

// har mijozning o'z mashinasi va gapi
export const CARS = {
  bobo: [{ model: "damas", name: "Damas", color: "#f4f6f8", accent: "#2a62ff", style: "duo" }, { model: "nexia", name: "Taksi", color: "#ffc61a", style: "taxi" }],
  buvi: [{ model: "matiz", name: "Gulli Matiz", color: "#fff1d6", accent: "#ff6fae", style: "dots" }],
  talaba: [{ model: "nexia", name: "Eski Nexia", color: "#c8202f" }, { model: "matiz", name: "Matiz", color: "#7fd04a" }],
  bola: [{ model: "damas", name: "Muzqaymoq furgoni", color: "#ff9ecb", accent: "#fff7ea", style: "ice", extra: "cone" }],
  futbol: [{ model: "jip", name: "Futbolchi jipi", color: "#1f8f4e", accent: "#ffffff", extra: "ball" }],
  shifokor: [{ model: "damas", name: "Tez yordam", color: "#ffffff", accent: "#e5263f", style: "duo", extra: "siren" }],
  militsiya: [{ model: "nexia", name: "Militsiya", color: "#f4f6f8", accent: "#1f4fc4", style: "duo", extra: "siren" }],
  blogger: [{ model: "sport", name: "Sport mashina", color: "#ff4f9a", accent: "#ffffff", style: "race", extra: "wing" }],
  kosmos: [{ model: "sport", name: "Kosmomobil", color: "#dfe5ee", accent: "#39c6e6", style: "race", extra: "rocket" }],
  biznes: [{ model: "jip", name: "Qora jip", color: "#23262e" }, { model: "sport", name: "Kupe", color: "#1d6fd6", accent: "#ffffff", style: "race" }],
  robot: [{ model: "matiz", name: "Robomobil", color: "#2fb8a6", accent: "#1c2a33", style: "duo", extra: "siren" }],
  oshpaz: [{ model: "damas", name: "Pitsa furgoni", color: "#e8452e", accent: "#fff1d6", style: "duo", extra: "pizza" }],
  tanqid: [{ model: "sport", name: "Tilla kupe", color: "#d9a520", accent: "#1c1408", style: "race", extra: "wing" }],
};
export const PEOPLE = {
  bobo: ["Bolam, shu qaqajonni bir cho'miltirib ber.", "O'ttiz yildan beri minaman, hali yangidek!"],
  buvi: ["Gullarini ishqalab yubormang-a, bolajonim!", "Bozorga bordim, loydan qaytdim."],
  talaba: ["Olganimdan beri yuvilmagan. Rangini ham eslolmayman!", "Bugun uchrashuvim bor, qutqaring!"],
  bola: ["Dadamning mashinasi! Loyga men tushirdim...", "Muzqaymoq bilan to'layman, bo'ladimi?"],
  futbol: ["Stadion yonida botib qoldik!", "Gol! Endi mashina ham yaltirasin!"],
  shifokor: ["Tez yordamga ham ba'zan yordam kerak.", "Tezroq iltimos, chaqiruv kutyapman!"],
  militsiya: ["Bu loyni qo'lga oling!", "Raqami ko'rinmayapti. O'zimga jarima yozay demoqchiman."],
  blogger: ["Do'stlar, hozir mo'jiza ko'rasiz!", "Oldin va keyin suratini olaman!"],
  kosmos: ["Marsda yomg'ir yog'di. Endi mana...", "Yulduz changini ham ketkazasizmi?"],
  biznes: ["Yarim soatda majlis. Bunday borolmayman.", "Yaltirasa, choychaqa mendan."],
  robot: ["KORPUS: LOY 97%. TOZALASH KERAK.", "DIQQAT: ZANG XAVFI. SUV — OZROQ."],
  oshpaz: ["Pitsa issiq, mashina iflos. Yordam ber!", "Xamir emas, loy bu. Yuvib tashla!"],
  tanqid: ["Hmm. Men avtomoykalarga baho beraman.", "Bitta dog' qolsa ham ko'raman."],
};
export const SAYS = {
  5: ["Voy! Bu rostdan mening mashinammi? 🤩", "Salondan chiqqandek!", "O'zimni ko'ryapman — oynadek!", "Qo'lingiz gul ekan, usta!", "Hamma qo'shnilarni yuboraman!"],
  4: ["Zo'r yuvibsiz, rahmat!", "Top-toza! Yana kelaman.", "Juda yaxshi!"],
  3: ["Ha, bo'ladi. Yo'lga chiqsa bo'ladi.", "Yomon emas."],
};
export const GRUMBLE = { wash: "Yarmi hali loy-ku!", spot: "Dog'lari turibdi-ku!", dry: "Ko'pigini chayib tashlash esingizdan chiqibdi!", shine: "Yaltirashi qani? Latta tegmabdi-ku!", late: "Qurib, qotib qoldi-ku loyi!" };
export const LABEL = { wash: "Yuvilishi", spot: "Dog'lari", dry: "Chayilishi", shine: "Yaltirashi" };
const WEIGHT = { wash: 0.5, spot: 0.24, dry: 0.1, shine: 0.22 };

/** car: { clean, spotless, soap, bright } — hammasi 0..1; o — buyurtma. */
export const judge = (car, o) => grade({ wash: clamp((car.clean - 0.35) / 0.6), dry: clamp(1.05 - car.soap * 5), ...(o.spots ? { spot: car.spotless } : {}), ...(o.shine ? { shine: clamp(car.bright / 0.95) } : {}) }, WEIGHT);

/** Keyin nima qilish kerak: suv → ko'pik → gubka → chayish → latta → kalit. */
export function step(car, o) {
  if (car.clean < 0.999) return "suv";
  if (o.spots && car.spotless < 0.999) return car.soapy ? "gubka" : "kopik";
  if (car.soap > 0.004) return "chay";
  return o.shine && car.bright < 0.999 ? "latta" : "kalit";
}

const UPS = {
  pump: { tab: "ish", icon: "💦", name: "Kuchli nasos", about: "Suv loyni tezroq yuvadi", price: [90, 380, 1100] },
  nozzle: { tab: "ish", icon: "🚿", name: "Keng uchlik", about: "Suv kengroq sepiladi", price: [70, 320] },
  foam: { tab: "ish", icon: "🫧", name: "Ko'pik pushkasi", about: "Ko'pik keng sepiladi, loy ham yumshaydi", price: [110, 460] },
  sponge: { tab: "ish", icon: "🧽", name: "Yumshoq gubka", about: "Dog'lar tezroq ketadi", price: [80, 340] },
  cloth: { tab: "ish", icon: "🧻", name: "Mikrofibra latta", about: "Kattaroq va tezroq yaltiratadi", price: [100, 420] },
  luck: { tab: "ish", icon: "🧲", name: "Magnit", about: "Loy tagidan ko'proq tanga chiqadi", price: [150, 520] },
};
const DAYS = [
  ["Ochilish kuni", "Birinchi mashina — eng loyi!"],
  ["Yomg'irdan keyin 🌧️", "Hamma loyga botib qaytdi", { dirt: 1.25 }], ["Taksistlar kuni 🚕", "Mashinasi toza taksichi ko'p topadi", { taxi: true }],
  ["Tanqidchi keldi!", "Bitta dog' ham qolmasin!", { vip: true }], ["Futbol kechasi ⚽", "Stadiondan to'g'ri sizga", { who: ["futbol", "bola", "futbol", "talaba"] }],
  ["Qushlar hujumi 🐦", "Dog'lar ikki barobar ko'p", { more: 3 }], ["Ko'rgazma kuni ✨", "Hammasi oynadek yaltirasin!", { shine: true }],
  ["Uchar likopcha tushdi", "Bugun mashinalar g'alati...", { who: ["kosmos", "robot", "kosmos", "robot"] }], ["Navbatchilar kuni 🚨", "Tez yordam va militsiya kutib turolmaydi", { who: ["shifokor", "militsiya", "shifokor", "militsiya"] }],
];

/** Bitta mijozning buyurtmasi. o: { lvl, who, vip, g, dirt?, more?, shine?, taxi? } */
export function order(R, o) {
  const taxi = o.taxi && R() < 0.7, car = taxi ? CARS.bobo[1] : pick(R, CARS[o.who]), hard = o.lvl < 0.9 ? 0 : o.lvl < 1.9 ? 1 : 2;
  const spots = hard || o.more ? Math.min(7, 2 + Math.floor(R() * Math.min(3, 1 + o.lvl / 3)) + (o.more || 0)) : 0, shine = !!(o.shine || o.vip || (hard === 2 && R() < 0.75));
  return { who: o.who, vip: !!o.vip, car, spots, shine, dirt: (o.dirt || 1) * (0.85 + Math.min(0.3, o.lvl * 0.03) + R() * 0.15), loot: Math.floor(R() * 2.2) + (o.g?.luck || 0), price: Math.round(30 + { matiz: 0, nexia: 3, sport: 5, damas: 6, jip: 8 }[car.model] + spots * 6 + (shine ? 20 : 0)), line: pick(R, PEOPLE[o.who]) };
}

export const BIZ = biz({
  key: "moyka", icon: "🚗", unit: "mashina", client: "mashina", open: "Darvozani ochish", gold: "Oltin avtomoyka",
  tabs: [["ish", "🚿 Uskuna"], ["zal", "🛋️ Zal"]], ups: UPS, days: DAYS, order, crowd: [2, 6], gap: 2, wait: [190, 130],
  ranks: [[0, "Shogird"], [350, "Yuvuvchi"], [1100, "Usta"], [2800, "Bosh usta"], [6000, "Moyka boshlig'i"], [11000, "Moyka qiroli 👑"]],
  fair: { pump: 1, nozzle: 1, foam: 1, sponge: 1, cloth: 1 },
  gear: (u) => ({ pow: [1, 1.35, 1.8, 2.5][u("pump")], r: [0.4, 0.5, 0.62][u("nozzle")], fr: [0.42, 0.55, 0.72][u("foam")], rub: [1, 1.45, 2][u("sponge")], buff: [1, 1.4, 1.9][u("cloth")], cr: [0.46, 0.58, 0.72][u("cloth")], luck: u("luck") }),
});
