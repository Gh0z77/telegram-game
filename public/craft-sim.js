// Hunarmandlik o'yinlari (avtomoyka, shashlikxona, kulolchilik): umumiy hisob-kitob — sof mantiq, sinovi test_craft.mjs da.
import { rng, crowd, pay } from "./pizza-sim.js";

export { rng, crowd, pay };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const pick = (R, l) => l[Math.floor(R() * l.length)];
export const avg = (l) => l.reduce((s, v) => s + v, 0) / (l.length || 1);
export const starsOf = (t) => (t >= 0.88 ? 5 : t >= 0.74 ? 4 : t >= 0.58 ? 3 : t >= 0.38 ? 2 : 1);

/** Qismlar bahosi (0..1) va og'irligidan umumiy baho. Bitta qism butunlay chatoq bo'lsa, a'lo baho yo'q. */
export function grade(parts, weight) {
  const keys = Object.keys(weight).filter((k) => parts[k] !== undefined), all = keys.reduce((a, k) => a + weight[k], 0);
  const mean = keys.reduce((a, k) => a + parts[k] * weight[k], 0) / all, total = Math.min(mean, 0.55 + 0.45 * Math.min(1, ...keys.map((k) => parts[k] * 1.6)));
  return { ...parts, total, stars: starsOf(total), worst: keys.reduce((a, k) => (parts[k] < parts[a] ? k : a)) };
}

// zaldagi narsalar hamma biznesda bir xil ishlaydi
const cozy = (gold) => ({
  sofa: { tab: "zal", icon: "🛋️", name: "Yumshoq divan", about: "Mijozlar 25% uzoqroq kutadi", price: [130, 600] },
  tea: { tab: "zal", icon: "🫖", name: "Samovar", about: "Issiq choy: mijozlar 20% uzoqroq kutadi", price: [90] },
  music: { tab: "zal", icon: "🎷", name: "Musiqa apparati", about: "Choychaqa +10%", price: [350] },
  neon: { tab: "zal", icon: "💡", name: "Neon yozuv", about: "Har kuni yana bitta mijoz keladi", price: [240, 900] },
  gold: { tab: "zal", icon: "👑", name: gold, about: "Hammasi oltin bilan bezaladi, choychaqa +20%", price: [4000] },
});

/** Biznes tavsifi. G: { key, icon, unit, client, open, tabs, ups, gold, ranks, fair, gear(u), days, crowd: [eng kam, eng ko'p], gap, wait: [boshida, eng kam], order(R, o) } */
export function biz(G) {
  const UPS = { ...G.ups, ...cozy(G.gold) }, num = (v, max) => (Number.isFinite(v) ? clamp(Math.floor(v), 0, max) : 0);
  const fresh = () => ({ v: 1, money: 0, total: 0, day: 1, n: 0, five: 0, stars: 0, up: {} });
  /** Saqlangan narsa buzilgan yoki eski bo'lsa ham o'yin ochilishi kerak. */
  const clean = (d) => {
    const s = fresh();
    if (!d || typeof d !== "object") return s;
    for (const k of ["money", "total", "n", "five", "stars"]) s[k] = num(d[k], 1e7);
    s.day = Math.max(1, num(d.day, 1e5));
    for (const k in UPS) { const n = num(d.up?.[k], UPS[k].price.length); if (n) s.up[k] = n; }
    s.total = Math.max(s.total, s.money);
    return s;
  };
  /** Ikki nusxadan keyingisi (api/room.py da ham shu qoida). */
  const newer = (a, b) => { a = clean(a); b = clean(b); return (b.total - a.total || a.money - b.money || b.day - a.day) > 0 ? b : a; };
  const rank = (total) => { const i = G.ranks.findLastIndex(([v]) => total >= v); return { i, name: G.ranks[i][1], from: G.ranks[i][0], next: G.ranks[i + 1]?.[0] }; };
  const goods = (d, tab) => Object.entries(UPS).filter(([, u]) => u.tab === tab).map(([k, u]) => ({ k, icon: u.icon, name: u.name, about: u.about, lv: d.up[k] || 0, price: u.price }));
  const gear = (d) => { const u = (k) => d.up[k] || 0; return { ...G.gear(u), wait: 1 + 0.25 * u("sofa") + 0.2 * u("tea"), tip: 1 + 0.1 * u("music") + 0.2 * u("gold") }; };
  /** Kun rejasi: kimlar keladi, orasi necha soniya, sabri qancha. */
  const plan = (d) => {
    const R = rng(d.day * 7919 + 13), e = G.days[d.day === 1 ? 0 : 1 + ((d.day - 2) % (G.days.length - 1))], opt = e[2] || {}, g = gear(d), next = crowd(R);
    const n = Math.min(G.crowd[1], G.crowd[0] + d.day - 1) + (d.up.neon || 0), critic = opt.vip || (d.day > 6 && R() < 0.3);
    const list = Array.from({ length: n }, (_, i) => { const vip = critic && i === n - 1; return G.order(R, { lvl: d.day - 1 + i * 0.2, ...opt, g, vip, who: vip ? "tanqid" : opt.who?.[i % opt.who.length] || next() }); });
    return { title: e[0], note: e[1], list, gap: G.gap * (opt.rush || 1), wait: (d.day === 1 ? 999 : Math.max(G.wait[1], G.wait[0] - d.day * 3)) * g.wait, goal: Math.round((list.reduce((a, o) => a + o.price * (o.vip ? 2 : 1), 0) * 0.95) / 5) * 5 };
  };
  /** Do'st bilan duel navbati: ikkalasida bir xil mijozlar va bir xil uskuna. */
  const queue = (R, n = 40) => { const next = crowd(R); return Array.from({ length: n }, (_, i) => G.order(R, { lvl: 0.6 + i * 0.8, g: FAIR, who: next() })); };
  const FAIR = gear({ up: G.fair });
  return { ...G, count: "n", ups: UPS, fresh, clean, newer, rank, goods, gear, plan, queue, FAIR };
}
