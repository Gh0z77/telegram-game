// 🍕 Pitsa simulyatori: sof mantiq (rasmsiz) — xamir, sous, pishloq, pishish, baho, buyurtmalar va do'kon.
// Sinovi: node test_pizza.mjs
export const SEG = 72;           // xamir cheti nechta nuqtadan iborat
export const N = 128;            // sous/pishloq to'ri N×N katak
export const HALF = 1.9;         // to'r yarim eni (dunyo birligida)
export const BALL = 0.78, FULL = 1.5; // xamir zuvalasi va tayyor pitsa radiusi
export const INNER = 0.84;       // sous surtiladigan qism (qolgani — chet, "bort")
export const SECT = 16;          // pishish shuncha bo'lakda alohida hisoblanadi

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const G = N / (2 * HALF);
export const rng = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const pick = (R, list) => list[Math.floor(R() * list.length)];

// ───────────── masalliqlar ─────────────
export const SAUCES = {
  red: { name: "Tomat sous", rgb: [184, 34, 16], price: 0 },
  white: { name: "Qaymoqli sous", rgb: [250, 240, 214], price: 150 },
  bbq: { name: "Barbekyu sous", rgb: [104, 40, 18], price: 320 },
};
export const TOPS = { // unit — bitta bo'lak narxi, price — do'konda ochish narxi (ming so'm)
  pep: { name: "Kolbasa", unit: 2.2, price: 0, col: "#c23a22" },
  mush: { name: "Qo'ziqorin", unit: 1.8, price: 0, col: "#d9c3a0" },
  olive: { name: "Zaytun", unit: 1.6, price: 50, col: "#2b2230" },
  tomato: { name: "Pomidor", unit: 1.8, price: 70, col: "#e8432e" },
  onion: { name: "Piyoz", unit: 1.5, price: 90, col: "#b06ac0" },
  pepper: { name: "Bulg'or qalampiri", unit: 2, price: 130, col: "#4fae3a" },
  corn: { name: "Makkajo'xori", unit: 1.6, price: 180, col: "#ffcf33" },
  basil: { name: "Rayhon", unit: 1.7, price: 240, col: "#2f8f3c" },
  pine: { name: "Ananas", unit: 2.3, price: 320, col: "#ffe06a" },
  qazi: { name: "Qazi", unit: 4, price: 600, col: "#7c2a26" },
};
export const BAKES = { light: { name: "Yengil", at: 0.82 }, mid: { name: "O'rtacha", at: 1 }, crisp: { name: "Qarsildoq", at: 1.2 } };

// ───────────── xamir ─────────────
export class Dough {
  constructor(r0 = BALL) { this.r = new Float32Array(SEG).fill(r0); }
  get mean() { return this.r.reduce((s, v) => s + v, 0) / SEG; }
  /** 1 — ideal doira. */
  get round() { const m = this.mean; return clamp(1.04 - (this.r.reduce((s, v) => s + Math.abs(v - m), 0) / SEG / m) * 7); }
  at(a) { const f = ((a / (2 * Math.PI) + 2) % 1) * SEG, i = Math.floor(f); return this.r[i % SEG] + (this.r[(i + 1) % SEG] - this.r[i % SEG]) * (f - i); }
  /** Barmoq (x, z) nuqtada (dx, dz) ga surildi: o'sha tomondagi chet cho'ziladi. */
  pull(x, z, dx, dz) {
    const L = Math.hypot(dx, dz);
    if (L < 1e-4) return;
    const a = Math.atan2(z + (dz / L) * 1.3, x + (dx / L) * 1.3), k = Math.min(L, 0.8) * 0.5;
    for (let i = 0; i < SEG; i++) {
      const d = Math.atan2(Math.sin((i / SEG) * 2 * Math.PI - a), Math.cos((i / SEG) * 2 * Math.PI - a));
      this.r[i] = Math.min(FULL, this.r[i] + k * Math.exp(-((d / 0.6) ** 2)));
    }
  }
  /** Havoga irg'itish: aylanib kattalashadi va tekislanadi. */
  toss() { const m = this.mean; for (let i = 0; i < SEG; i++) this.r[i] = Math.min(FULL, this.r[i] + (m - this.r[i]) * 0.6 + 0.2); }
  relax(dt) { const p = this.r.slice(), k = Math.min(0.5, dt * 5); for (let i = 0; i < SEG; i++) this.r[i] += ((p[(i + 1) % SEG] + p[(i + SEG - 1) % SEG]) / 2 - p[i]) * k; }
  /** Har katak uchun markazdan masofa: 0 — markaz, 1 — xamir cheti. */
  rho() {
    const m = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / G - HALF, z = (j + 0.5) / G - HALF;
      m[j * N + i] = Math.hypot(x, z) / this.at(Math.atan2(z, x));
    }
    return m;
  }
}

// ───────────── sous: barmoq uni haqiqatan suradi (kataklar cho'mich ketidan siljiydi) ─────────────
export class Sauce {
  constructor() { this.a = new Float32Array(N * N); this.c = new Float32Array(N * N * 3); this.kinds = {}; this.tmp = new Float32Array(0); }
  /** Cho'mich (ax, az) → (bx, bz) yurdi: R — cho'mich radiusi, q — quyiladigan sous. Qancha chetga to'kilganini qaytaradi. */
  smear(ax, az, bx, bz, R, q, kind, rho) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / (R * 0.14))), rr = R * G, { a, c } = this;
    const mx = ((bx - ax) * G) / n, mz = ((bz - az) * G) / n, rgb = SAUCES[kind].rgb, per = (q / n) * G * G / ((Math.PI * rr * rr) / 3);
    let spill = 0;
    for (let k = 1; k <= n; k++) {
      const cx = (ax + ((bx - ax) * k) / n + HALF) * G - 0.5, cz = (az + ((bz - az) * k) / n + HALF) * G - 0.5;
      const x0 = Math.max(2, Math.floor(cx - rr)), x1 = Math.min(N - 3, Math.ceil(cx + rr)), z0 = Math.max(2, Math.floor(cz - rr)), z1 = Math.min(N - 3, Math.ceil(cz + rr));
      if (x1 < x0 || z1 < z0) { spill += q / n; continue; }
      const W = x1 - x0 + 5, H = z1 - z0 + 5;
      if (this.tmp.length < W * H * 4) this.tmp = new Float32Array(W * H * 4);
      const t = this.tmp;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const s = (z0 - 2 + j) * N + x0 - 2 + i, o = (j * W + i) * 4;
        t[o] = a[s]; for (let e = 0; e < 3; e++) t[o + 1 + e] = c[s * 3 + e] * a[s];
      }
      let was = 0, now = 0;
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const d2 = ((x - cx) ** 2 + (z - cz) ** 2) / (rr * rr), s = z * N + x;
        if (d2 >= 1) continue;
        const w = (1 - d2) ** 2;
        was += a[s];
        // sous qayerdan surilib keladi (cho'mich yo'nalishiga teskari)
        const sx = clamp(x - x0 + 2 - mx * w * 1.1, 0, W - 1.001), sz = clamp(z - z0 + 2 - mz * w * 1.1, 0, H - 1.001), ix = Math.floor(sx), iz = Math.floor(sz), fx = sx - ix, fz = sz - iz;
        const o = (iz * W + ix) * 4, w00 = (1 - fx) * (1 - fz), w10 = fx * (1 - fz), w01 = (1 - fx) * fz, w11 = fx * fz;
        const mixAt = (e) => t[o + e] * w00 + t[o + 4 + e] * w10 + t[o + W * 4 + e] * w01 + t[o + W * 4 + 4 + e] * w11;
        let v = mixAt(0), add = per * w;
        if (rho[s] > 1) { spill += add / (G * G); add = 0; v = 0; }
        now += v;
        const sum = v + add;
        if (sum > 1e-4) for (let e = 0; e < 3; e++) c[s * 3 + e] = (mixAt(1 + e) + rgb[e] * add) / sum;
        a[s] = Math.min(2.2, sum);
      }
      // surish sousni yo'qotmasin ham, ko'paytirmasin ham
      const fix = now > 1 ? clamp(was / now, 0.85, 1.12) : 1;
      if (fix !== 1) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if ((x - cx) ** 2 + (z - cz) ** 2 < rr * rr) a[z * N + x] = Math.min(2.2, a[z * N + x] * fix);
    }
    if (q > 0) this.kinds[kind] = (this.kinds[kind] || 0) + q - spill;
    return spill;
  }
  /** Teksturaga: rgb — rang, a — qalinlik. */
  pixels(out) { for (let i = 0, { a, c } = this; i < N * N; i++) { out[i * 4] = c[i * 3]; out[i * 4 + 1] = c[i * 3 + 1]; out[i * 4 + 2] = c[i * 3 + 2]; out[i * 4 + 3] = Math.min(255, a[i] * 127); } }
}

/** Pishloq: har tushgan bo'lakcha atrofini qoplaydi. */
export function sprinkle(grid, x, z, amp = 0.55) {
  const cx = (x + HALF) * G, cz = (z + HALF) * G, r = 6;
  for (let j = Math.max(0, Math.floor(cz - r)); j <= Math.min(N - 1, cz + r); j++) for (let i = Math.max(0, Math.floor(cx - r)); i <= Math.min(N - 1, cx + r); i++) {
    const d2 = ((i - cx) ** 2 + (j - cz) ** 2) / 14;
    if (d2 < 4) grid[j * N + i] = Math.min(1.5, grid[j * N + i] + amp * Math.exp(-d2));
  }
}
/** Erigan pishloq atrofga oqadi: bir qadam yumshatish. */
export function soften(grid, rho, k = 0.22) {
  const p = grid.slice();
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const s = j * N + i; if (rho[s] < 0.93) grid[s] = p[s] + ((p[s - 1] + p[s + 1] + p[s - N] + p[s + N]) / 4 - p[s]) * k * 4 * 0.5; }
}
/** Qoplangan qism (0..1) va bir tekislik (0..1). */
export function cover(grid, rho, min = 0.22) {
  let all = 0, on = 0, sum = 0;
  for (let s = 0; s < N * N; s++) if (rho[s] < INNER) { all++; sum += grid[s]; if (grid[s] > min) on++; }
  const mean = sum / all || 1;
  let dev = 0;
  for (let s = 0; s < N * N; s++) if (rho[s] < INNER) dev += Math.abs(grid[s] - mean);
  return { cover: on / all, even: clamp(1.25 - dev / all / mean), mean };
}

// ───────────── pech ─────────────
/** Har bo'lak o'z tezligida pishadi: olov tomoni tezroq. rot — pitsa burilishi, fire — olov burchagi, T — to'liq pishish vaqti. */
export function bake(cook, dt, T, rot, fire, even = false) {
  for (let i = 0; i < SECT; i++) cook[i] += (dt / T) * (even ? 1 : 1 + 0.6 * Math.cos((i / SECT) * 2 * Math.PI + rot - fire));
}
export const avg = (list) => list.reduce((s, v) => s + v, 0) / list.length;

// ───────────── baho ─────────────
const PART = { dough: 0.1, sauce: 0.2, cheese: 0.14, top: 0.26, bake: 0.2, cut: 0.1 };
export const PARTS = { dough: "Xamir", sauce: "Sous", cheese: "Pishloq", top: "Masalliq", bake: "Pishishi", cut: "Kesilishi" };

/** p: { round, sauce:{cover,even,kinds}, cheese, pieces:[{k,x,z}], cook:[], cuts:[[nx,nz,d]] }, o — buyurtma. Har qism 0..1. */
export function judge(p, o) {
  const s = { dough: p.round };
  const total = Object.values(p.sauce.kinds).reduce((a, v) => a + v, 0), right = total ? (p.sauce.kinds[o.sauce] || 0) / total : 0;
  s.sauce = clamp((p.sauce.cover - 0.3) / 0.55) * (0.78 + 0.22 * p.sauce.even) * clamp(right * 1.15 - 0.1);
  s.cheese = clamp((p.cheese - 0.25) / 0.5);
  const have = {};
  for (const q of p.pieces) (have[q.k] ||= []).push(q);
  if (o.free) s.top = clamp(Object.keys(have).length / 3) * clamp(p.pieces.length / 9); // "o'zingiz bilganingizni qiling"
  else {
    const want = Object.entries(o.top), extra = Object.keys(have).filter((k) => !o.top[k]).length;
    s.top = want.length ? want.reduce((a, [k, n]) => a + clamp(1 - Math.abs((have[k]?.length || 0) - n) / n), 0) / want.length : 1;
    s.top = clamp(s.top - extra * 0.2);
    if (o.half && want.length === 2 && want.every(([k]) => have[k])) { // yarmi u, yarmi bu
      const c = want.map(([k]) => [avg(have[k].map((q) => q.x)), avg(have[k].map((q) => q.z))]), dx = c[1][0] - c[0][0], dz = c[1][1] - c[0][1], mx = (c[0][0] + c[1][0]) / 2, mz = (c[0][1] + c[1][1]) / 2;
      const good = want.reduce((a, [k], i) => a + have[k].filter((q) => ((q.x - mx) * dx + (q.z - mz) * dz) * (i ? 1 : -1) > 0).length, 0) / want.reduce((a, [k]) => a + have[k].length, 0);
      s.top *= Math.hypot(dx, dz) < 0.5 ? 0.45 : clamp((good - 0.4) / 0.55);
    }
  }
  if (p.pieces.length > 2) { const far = Math.hypot(avg(p.pieces.map((q) => q.x)), avg(p.pieces.map((q) => q.z))); s.top *= 1 - clamp((far - 0.35) / 0.9) * 0.4; } // hammasi bir joyga uyulmasin
  const at = BAKES[o.bake].at;
  s.bake = avg([...p.cook].map((c) => clamp(1 - (Math.abs(c - at) - 0.13) / 0.42)));
  const lines = o.slices / 2, ang = p.cuts.map(([x, z]) => (Math.atan2(z, x) + Math.PI * 2) % Math.PI).sort((a, b) => a - b);
  s.cut = p.cuts.length !== lines ? 0.25 : clamp(1.12 - avg(ang.map((v, i) => Math.abs((ang[i + 1] ?? ang[0] + Math.PI) - v - Math.PI / lines))) * 1.7 - avg(p.cuts.map((c) => Math.abs(c[2]))) * 0.9);
  const sum = Object.entries(PART).reduce((a, [k, w]) => a + s[k] * w, 0);
  const all = Math.min(sum, 0.55 + 0.45 * Math.min(1, ...Object.values(s).map((v) => v * 1.6)), s.bake < 0.3 ? 0.5 : 1); // bitta qism butunlay chatoq bo'lsa, a'lo baho yo'q; xom yoki kuygan pitsani esa yeb bo'lmaydi
  return { ...s, total: all, stars: all >= 0.88 ? 5 : all >= 0.74 ? 4 : all >= 0.58 ? 3 : all >= 0.38 ? 2 : 1, worst: Object.keys(PART).reduce((a, k) => (s[k] < s[a] ? k : a), "dough") };
}

/** To'lov (ming so'm). left — sabr qoldig'i 0..1. */
export function pay(o, j, left, { tip = 1, combo = 0 } = {}) {
  const base = Math.round(o.price * (j.stars === 1 ? 0.4 : 0.7 + 0.3 * j.total));
  const extra = Math.round(o.price * 0.5 * clamp((j.total - 0.55) / 0.4) * (0.35 + 0.65 * left) * tip * (1 + Math.min(4, combo) * 0.15) * (o.vip ? 2 : 1));
  return { base: base * (o.vip ? 2 : 1), tip: extra, sum: base * (o.vip ? 2 : 1) + extra };
}

// ───────────── mijozlar va buyurtmalar ─────────────
export const PEOPLE = {
  bobo: ["Assalomu alaykum, bolam! Bir issiqqina pitsa bergin.", "Tishim kam, yumshoqroq bo'lsin-a!", "Choy damlab qo'yganman, tezroq bo'l, bolam."],
  buvi: ["Nevaralarim kutib o'tiribdi, bolajonim.", "Men yopgan nondan zo'r chiqarmikan-a?"],
  talaba: ["Stipendiya tushdi! Eng zo'ridan bering!", "Ertaga imtihon. Miyaga ovqat kerak!"],
  bola: ["Amaki, menga KATTAAA pitsa!", "Oyim ruxsat berdi! Rostdan!"],
  futbol: ["Yutdik! Endi pitsa vaqti!", "90 daqiqa yugurdim, ochdan o'lyapman."],
  shifokor: ["Navbatchilikdan chiqdim, tezroq iltimos.", "Kasallarga aytmang, pitsa yeyapman."],
  militsiya: ["Hujjatlar joyida... endi pitsani ko'raylik.", "Hidi butun ko'chani tutibdi. Tekshirgani keldim."],
  blogger: ["Salom do'stlar! Bugun pitsa obzori!", "Chiroyli bo'lsin, videoga olaman!"],
  kosmos: ["Kosmosda pitsa yo'q, bilasizmi?", "Yerga atay shu pitsa uchun tushdim."],
  biznes: ["Vaqt — pul. Pitsa — undan ham qimmat.", "Majlisim bor. Besh daqiqada ulgurasizmi?"],
  robot: ["BIP-BUP. YOQILG'I KERAK: PITSA.", "TIZIM OCHLIKNI ANIQLADI."],
  oshpaz: ["Palovdan charchadim. Pitsa ber, hamkasb!", "Qani, shogird, bir ko'rsat-chi!"],
  tanqid: ["Hmm. Qani, ko'raylik, nimalarga qodirsiz...", "Men gazetaga yozaman. Adashmang."],
};
const FACES = Object.keys(PEOPLE).filter((k) => k !== "tanqid");
/** Mijozlar navbati: hamma bir martadan kelmaguncha takrorlanmaydi. */
export const crowd = (R) => { let l = []; return () => { if (!l.length) l = FACES.map((k) => [R(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); return l.pop(); }; };
export const SAYS = {
  5: ["Voy-bo'y! Og'zimda erib ketdi! 🤩", "Umrimda bunaqa pitsa yemaganman!", "Qo'lingiz dard ko'rmasin, usta!", "Ertaga butun mahallani olib kelaman!", "Mana buni pitsa desa bo'ladi!"],
  4: ["Juda mazali, rahmat!", "Zo'r! Ozgina qolibdi mukammalga.", "Yana kelaman!"],
  3: ["Bo'ladi, yomon emas.", "Och qoringa yeb bo'ladi."],
};
export const GRUMBLE = {
  dough: "Bu doirami yoki xaritami?", sauce: "Sousi qani? Quruq-ku!", cheese: "Pishloqni qizg'anibsiz-da!", top: "Men boshqacha masalliq so'ragandim!",
  raw: "Xamiri xom qolibdi!", burnt: "Bu pitsami yoki ko'mirmi?! 🔥", cut: "Buni ko'zini yumib kesganmi?", late: "Qarib ketdim-ku kutaverib!",
};

/** Bitta buyurtma. lvl 0.. — qiyinlik; sauces/tops — ochiq masalliqlar. */
export function makeOrder(R, { lvl, sauces, tops, who, vip, bake, slices, free }) {
  const kinds = Math.min(tops.length, lvl < 1 ? 1 : lvl < 3 ? 1 + Math.round(R()) : lvl < 7 ? 2 : 2 + Math.round(R()));
  const left = [...tops], top = {};
  for (let i = 0; i < kinds; i++) top[left.splice(Math.floor(R() * left.length), 1)[0]] = lvl < 1 ? 5 : pick(R, [4, 5, 6, 6, 8]);
  const o = {
    who: who || pick(R, FACES), sauce: lvl < 1 ? "red" : pick(R, sauces), top,
    bake: bake || (lvl < 3 || R() < 0.55 ? "mid" : pick(R, ["light", "crisp"])), slices: slices || (lvl < 2 ? 4 : pick(R, lvl < 5 ? [4, 6, 6] : [4, 6, 6, 8])), line: 0, vip: !!vip,
  };
  const x = R();
  if ((free || (lvl >= 4 && x < 0.16)) && tops.length >= 3) { o.free = true; o.top = {}; }
  else if (lvl >= 3 && x < 0.34 && kinds >= 2) { o.half = true; o.top = Object.fromEntries(Object.entries(top).slice(0, 2)); }
  o.line = pick(R, PEOPLE[o.who]);
  o.price = Math.round(24 + (o.sauce === "red" ? 0 : 4) + (o.free ? 24 : Object.entries(o.top).reduce((s, [k, n]) => s + TOPS[k].unit * n, 0)) + (o.half ? 6 : 0) + (o.slices - 4));
  return o;
}

// ───────────── doimiy do'kon ─────────────
export const UPS = { // narxlar — ming so'm, uzunligi — necha marta oshirsa bo'ladi
  oven: { tab: "osh", icon: "🔥", name: "Kuchli pech", about: "Pitsa tezroq pishadi", price: [120, 450, 1200] },
  slots: { tab: "osh", icon: "🧱", name: "Yana bitta pech", about: "Bir vaqtda ikkita pitsa pishadi", price: [300] },
  spin: { tab: "osh", icon: "🌀", name: "Aylanma tosh", about: "Pitsa pechda o'zi aylanadi — bir tekis pishadi", price: [650] },
  ladle: { tab: "osh", icon: "🥄", name: "Katta cho'mich", about: "Sous tezroq va kengroq surtiladi", price: [70, 320] },
  roller: { tab: "osh", icon: "🫓", name: "Xamir mashinasi", about: "Xamir yarim yoyilgan holda keladi", price: [110, 520] },
  shaker: { tab: "osh", icon: "🧀", name: "Pishloq sepgich", about: "Pishloq ikki barobar tez sepiladi", price: [140] },
  guide: { tab: "osh", icon: "📐", name: "Lazerli chizg'ich", about: "Kesish chizig'ini ko'rsatib, to'g'rilab turadi", price: [180] },
  sofa: { tab: "zal", icon: "🛋️", name: "Yumshoq divan", about: "Mijozlar 25% uzoqroq kutadi", price: [130, 600] },
  plant: { tab: "zal", icon: "🪴", name: "Gullar", about: "Choychaqa +5%", price: [60] },
  paint: { tab: "zal", icon: "🖼️", name: "Rasmlar", about: "Choychaqa +5%", price: [120] },
  music: { tab: "zal", icon: "🎷", name: "Musiqa apparati", about: "Choychaqa +10%", price: [350] },
  neon: { tab: "zal", icon: "💡", name: "Neon yozuv", about: "Har kuni yana bitta mijoz keladi", price: [240, 900] },
  fish: { tab: "zal", icon: "🐠", name: "Akvarium", about: "Mijozlar 20% uzoqroq kutadi, choychaqa +5%", price: [800] },
  gold: { tab: "zal", icon: "👑", name: "Oltin pitseriya", about: "Pech va stol oltin bilan bezaladi, choychaqa +20%", price: [4000] },
};
export const RANKS = [[0, "Shogird"], [400, "Yordamchi oshpaz"], [1200, "Oshpaz"], [3000, "Usta oshpaz"], [6500, "Bosh oshpaz"], [12000, "Pitsa qiroli 👑"]];
export const rank = (total) => { const i = RANKS.findLastIndex(([v]) => total >= v); return { i, name: RANKS[i][1], from: RANKS[i][0], next: RANKS[i + 1]?.[0] }; };

export const fresh = () => ({ v: 1, money: 0, total: 0, day: 1, pizzas: 0, five: 0, stars: 0, up: {}, ing: ["red", "pep", "mush"] });
/** Saqlangan narsa buzilgan yoki eski bo'lsa ham o'yin ochilishi kerak. */
export function clean(d) {
  const s = fresh(), num = (v, max) => (Number.isFinite(v) ? clamp(Math.floor(v), 0, max) : 0);
  if (!d || typeof d !== "object") return s;
  for (const k of ["money", "total", "pizzas", "five", "stars"]) s[k] = num(d[k], 1e7);
  s.day = Math.max(1, num(d.day, 1e5));
  for (const k in UPS) { const n = num(d.up?.[k], UPS[k].price.length); if (n) s.up[k] = n; }
  if (Array.isArray(d.ing)) s.ing = [...new Set([...s.ing, ...d.ing.filter((k) => SAUCES[k] || TOPS[k])])];
  s.total = Math.max(s.total, s.money);
  return s;
}
/** Ikki nusxadan (telefon va server) keyingisi: ko'proq topgan, teng bo'lsa — ko'proq sarflagan, keyin — kuni kattasi. api/room.py da ham shu qoida. */
export const newer = (a, b) => { a = clean(a); b = clean(b); return (b.total - a.total || a.money - b.money || b.day - a.day) > 0 ? b : a; };

/** Uskunalarning o'yindagi kuchi. */
export function gear(s) {
  const u = (k) => s.up[k] || 0;
  return {
    T: [16, 13, 10.5, 8.5][u("oven")], slots: 1 + u("slots"), spin: !!u("spin"), brush: [0.36, 0.46, 0.58][u("ladle")], load: [6.2, 7.2, 8.6][u("ladle")],
    r0: [BALL, 1.04, 1.24][u("roller")], shake: u("shaker") ? 2 : 1, guide: !!u("guide"),
    wait: 1 + 0.25 * u("sofa") + 0.2 * u("fish"), tip: 1 + 0.05 * u("plant") + 0.05 * u("paint") + 0.1 * u("music") + 0.05 * u("fish") + 0.2 * u("gold"),
    sauces: s.ing.filter((k) => SAUCES[k]), tops: s.ing.filter((k) => TOPS[k]),
  };
}
/** Do'st bilan duelda ikkalasida ham bir xil uskuna. */
export const FAIR = { T: 13, slots: 2, spin: false, brush: 0.44, load: 6.4, r0: 0.95, shake: 1.5, guide: false, wait: 1, tip: 1, sauces: ["red", "white", "bbq"], tops: ["pep", "mush", "olive", "tomato", "pepper", "corn"] };

const DAYS = [ // [nomi, izohi, kimlar keladi, orasi necha baravar qisqa, buyurtmaga talab]
  ["Ochilish kuni", "Birinchi mijoz — eng aziz mijoz!"], // faqat birinchi kun, qolganlari aylanib keladi
  ["Mahalla xabar topdi", "Gap tez tarqaydi"], ["Talabalar kuni", "Och qorin — quloq kar", ["talaba", "blogger", "talaba", "bola"]],
  ["Tanqidchi keldi!", "U gazetaga yozadi. 4 yulduzdan kam bo'lmasin!", null, 1, { vip: true }], ["Futbol kechasi ⚽", "Hamma birdan keladi", ["futbol", "bola", "futbol", "militsiya"], 0.6],
  ["Qarsildoq kuni", "Bugun hamma qarsillaydiganini so'raydi", null, 1, { bake: "crisp" }], ["Bozor kuni", "Buvi va bobolar navbatda", ["buvi", "bobo", "oshpaz", "buvi"]],
  ["Fantaziya kuni ✨", "Nima solishni o'zingiz hal qilasiz", null, 1, { free: true }], ["Uchar likopcha tushdi", "Bugun mijozlar g'alati...", ["kosmos", "robot", "kosmos", "robot"]],
  ["Yomg'irli kun", "Hamma issiq pitsa istaydi"], ["To'y zakazi 🎉", "Hammasi 8 bo'lakka kesilsin!", null, 0.75, { slices: 8 }],
];
/** Kun rejasi: kimlar keladi, orasi necha soniya, sabri qancha. */
export function dayPlan(s) {
  const d = s.day, R = rng(d * 7919 + 13), e = DAYS[d === 1 ? 0 : 1 + ((d - 2) % (DAYS.length - 1))], g = gear(s), n = Math.min(9, 2 + d) + (s.up.neon || 0), critic = e[4]?.vip || (d > 6 && R() < 0.3);
  const next = crowd(R), list = Array.from({ length: n }, (_, i) => {
    const vip = critic && i === n - 1;
    return makeOrder(R, { ...e[4], lvl: d === 1 && i ? 0.5 : d - 1, sauces: g.sauces, tops: g.tops, who: vip ? "tanqid" : e[2]?.[i % 4] || next(), vip });
  });
  return { title: e[0], note: e[1], list, gap: Math.max(9, 24 - d) * (e[3] || 1), wait: (d === 1 ? 999 : Math.max(85, 135 - d * 3)) * g.wait, goal: Math.round(list.reduce((a, o) => a + o.price * (o.vip ? 2 : 1), 0) * 0.95 / 5) * 5 };
}

/** Do'kon oynalari (shop.js) uchun pitseriya tavsifi. */
export const BIZ = {
  key: "pizza", count: "pizzas", icon: "🍕", unit: "pitsa", client: "mijoz", open: "Eshikni ochish", clean, newer, rank, plan: dayPlan,
  tabs: [["ing", "🍅 Masalliq"], ["osh", "🔥 Oshxona"], ["zal", "🛋️ Zal"]],
  goods: (d, tab) => (tab === "ing"
    ? Object.entries({ ...SAUCES, ...TOPS }).filter(([, v]) => v.price).map(([k, v]) => ({ k, img: true, name: v.name, about: SAUCES[k] ? "Yangi sous — buyurtmalar qimmatroq" : `Yangi masalliq — bo'lagi ${v.unit} ming`, lv: d.ing.includes(k) ? 1 : 0, price: [v.price] }))
    : Object.entries(UPS).filter(([, u]) => u.tab === tab).map(([k, u]) => ({ k, icon: u.icon, name: u.name, about: u.about, lv: d.up[k] || 0, price: u.price }))),
};
