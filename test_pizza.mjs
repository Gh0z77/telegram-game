// Pitsa simulyatori mantiqi: node test_pizza.mjs
import assert from "node:assert";
import { readFileSync } from "node:fs";
const S = await import("data:text/javascript," + encodeURIComponent(readFileSync(new URL("./public/pizza-sim.js", import.meta.url), "utf8")));
const { Dough, Sauce, N, FULL, BALL, SECT, FAIR } = S;

// xamir: har tomonga 6–14 marta tortilsa yoyiladi, bir tomonga tortilsa — dumaloq bo'lmaydi
const d = new Dough();
let pulls = 0;
for (; d.mean < 1.44 && pulls < 40; pulls++) for (let i = 0; i < 8; i++) { const a = pulls * 2.4; d.pull(Math.cos(a) * i * 0.12, Math.sin(a) * i * 0.12, Math.cos(a) * 0.15, Math.sin(a) * 0.15); d.relax(1 / 60); }
assert(pulls >= 6 && pulls <= 16, `xamir ${pulls} tortishda yoyildi`);
assert(d.round > 0.85, `dumaloqlik ${d.round}`);
const bad = new Dough();
for (let i = 0; i < 60; i++) bad.pull(0.3, 0, 0.15, 0);
assert(bad.round < 0.5 && Math.max(...bad.r) <= FULL + 1e-6);
const t = new Dough(1.1); t.toss(); assert(t.mean > 1.25 && t.round > 0.95);

// sous: markazdan spiral surtilsa pitsa qoplanadi, sous yo'qolib ham, ko'payib ham ketmaydi
const rho = d.rho();
function spiral(turns, load, R = 0.36) {
  const s = new Sauce(), per = load / 9.5;
  let left = load, px = 0, pz = 0, spill = 0;
  for (let i = 1; i <= 240; i++) { const k = i / 240, a = k * turns * 6.283, r = 1.12 * k, x = Math.cos(a) * r, z = Math.sin(a) * r, q = Math.min(left, Math.hypot(x - px, z - pz) * per); left -= q; spill += s.smear(px, pz, x, z, R, q, "red", rho); px = x; pz = z; }
  return { s, left, spill };
}
const good = spiral(3, 5.6), c = S.cover(good.s.a, rho), area = (N / 3.8) ** 2, kept = good.s.a.reduce((a, v) => a + v, 0) / area;
assert(c.cover > 0.84, `spiral qoplash ${c.cover}`);
assert(Math.abs(kept / (5.6 - good.left - good.spill) - 1) < 0.2, `sous miqdori: ${kept}`);
assert(S.cover(spiral(0.6, 5.6).s.a, rho).cover < 0.6, "ozgina surtish to'liq hisoblanmasin");
const px = new Uint8Array(N * N * 4); good.s.pixels(px);
const mid = (N / 2) * N + N / 2; assert(px[mid * 4] > 150 && px[mid * 4 + 1] < 70 && px[mid * 4 + 3] > 40, "markaz qizil");
good.s.smear(-1, 0, 1, 0, 0.36, 2, "white", rho); assert(good.s.kinds.white > 1.5 && px[mid * 4 + 1] < 70); good.s.pixels(px); assert(px[mid * 4 + 1] > 90, "ranglar aralashadi");
assert(spiral(3, 5.6).s.smear(3, 3, 3.2, 3, 0.36, 1, "red", rho) > 0.9, "chetga to'kilgan sous pitsaga yozilmaydi");
let ms = performance.now(); for (let i = 0; i < 20; i++) spiral(3, 5.6); ms = (performance.now() - ms) / 20 / 240; assert(ms < 2, `bir kadr sous ${ms} ms`);

// pishloq
const ch = new Float32Array(N * N), R = S.rng(5);
for (let i = 0; i < 170; i++) { const a = R() * 6.283, r = 1.22 * Math.sqrt(R()); S.sprinkle(ch, Math.cos(a) * r, Math.sin(a) * r); }
const c1 = S.cover(ch, rho).cover; for (let i = 0; i < 6; i++) S.soften(ch, rho);
assert(c1 > 0.6 && S.cover(ch, rho).cover >= c1, `pishloq ${c1}`);

// pech: aylantirmasa bir tomoni kuyadi, yarmida 180° burilsa — bir tekis
const run = (turn) => { const k = new Float32Array(SECT); for (let i = 0; i < 1000; i++) S.bake(k, 0.013, 13, turn && i >= 500 ? Math.PI : 0, Math.PI); return k; };
const flat = run(false), even = run(true);
assert(Math.max(...flat) > 1.5 && Math.min(...flat) < 0.45 && Math.max(...even) - Math.min(...even) < 0.05);

// baho va to'lov
const o = { sauce: "red", top: { pep: 6, mush: 4 }, bake: "mid", slices: 6, price: 50 };
const ring = (k, n, r = 0.8, a0 = 0) => Array.from({ length: n }, (_, i) => ({ k, x: Math.cos(a0 + (i / n) * 6.283) * r, z: Math.sin(a0 + (i / n) * 6.283) * r }));
const cuts = (n) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI), Math.sin((i / n) * Math.PI), 0]);
const p = (x = {}) => ({ round: 0.95, sauce: { cover: 0.93, even: 0.8, kinds: { red: 5 } }, cheese: 0.8, pieces: [...ring("pep", 6), ...ring("mush", 4, 0.5, 0.4)], cook: even, cuts: cuts(3), ...x });
const J = (x, y = {}) => S.judge(p(x), { ...o, ...y });
assert.equal(J().stars, 5);
assert(J({ cook: flat }).stars <= 4 && J({ cook: flat }).worst === "bake");
for (const c of [0.4, 1.6]) assert(J({ cook: new Float32Array(SECT).fill(c) }).stars <= 2, "xom yoki ko'mir bo'lgan pitsa ko'pi bilan 2 yulduz");
assert(J({ sauce: { cover: 0, even: 0, kinds: {} } }).stars <= 3 && J({ sauce: { cover: 0.93, even: 0.8, kinds: { bbq: 5 } } }).sauce < 0.1);
assert(J({ pieces: ring("pep", 6) }).top < J().top && J({ pieces: [...p().pieces, ...ring("olive", 3)] }).top < J().top);
assert(J({ pieces: p().pieces.map((q) => ({ ...q, x: 0.9, z: 0.6 })) }).top < 0.75, "bir joyga uyib tashlash");
assert(J({ cuts: cuts(2) }).cut < 0.3 && J({ cuts: cuts(4) }, { slices: 8 }).cut > 0.95);
const half = [...ring("pep", 6).map((q) => ({ ...q, x: -Math.abs(q.x) - 0.1 })), ...ring("mush", 4).map((q) => ({ ...q, x: Math.abs(q.x) + 0.1 }))];
assert(J({ pieces: half }, { half: true }).top > 0.8 && J({}, { half: true }).top < 0.6);
assert(J({ pieces: [...ring("pep", 4), ...ring("mush", 3), ...ring("olive", 3)] }, { free: true, top: {} }).top > 0.95);
assert(S.pay(o, J(), 1).sum > S.pay(o, J(), 0).sum && S.pay(o, J(), 0).sum > S.pay(o, J({ cook: flat }), 0).sum);
assert.equal(S.judge(p({ pieces: [], cuts: [], cook: new Float32Array(SECT), sauce: { cover: 0, even: 0, kinds: {} }, cheese: 0, round: 0 }), o).stars, 1);

// buyurtmalar: bir xil urug' — ikkala o'yinchida bir xil; faqat ochiq masalliqlar
for (let i = 0; i < 400; i++) {
  const mk = () => S.makeOrder(S.rng(99 + i * 977), { lvl: i % 12, sauces: FAIR.sauces, tops: FAIR.tops }), a = mk();
  assert.deepEqual(a, mk());
  assert(FAIR.sauces.includes(a.sauce) && Object.keys(a.top).every((k) => FAIR.tops.includes(k)) && a.price >= 24 && a.price < 100 && S.PEOPLE[a.who].includes(a.line) && [4, 6, 8].includes(a.slices), JSON.stringify(a));
  assert(a.free ? !Object.keys(a.top).length : Object.keys(a.top).length && (!a.half || Object.keys(a.top).length === 2));
}

// do'kon: saqlangan narsa buzilsa ham ochiladi; hammasini sotib olish 15–60 kun orasida
assert.deepEqual(S.clean(null), S.fresh()); assert.deepEqual(S.clean({ money: "x", up: { oven: 99, hack: 5 }, ing: ["pep", "zzz"], day: -4 }), { ...S.fresh(), up: { oven: 3 } });
assert.equal(S.newer({ total: 5, money: 5 }, { total: 9, money: 1 }).total, 9);
assert.equal(S.newer({ total: 9, money: 9 }, { total: 9, money: 2, up: { oven: 1 } }).up.oven, 1, "boshqa qurilmada sotib olingani yo'qolmasin");
const sv = S.fresh();
let days = 0;
const buy = () => { const items = [...Object.entries(S.UPS).filter(([k, u]) => (sv.up[k] || 0) < u.price.length).map(([k, u]) => [u.price[sv.up[k] || 0], () => (sv.up[k] = (sv.up[k] || 0) + 1)]), ...Object.entries({ ...S.SAUCES, ...S.TOPS }).filter(([k]) => !sv.ing.includes(k)).map(([k, v]) => [v.price, () => sv.ing.push(k)])].sort((a, b) => a[0] - b[0]); if (!items.length) return "all"; if (items[0][0] <= sv.money) { sv.money -= items[0][0]; items[0][1](); return true; } };
for (; days < 200; days++) {
  const plan = S.dayPlan(sv), earn = plan.list.reduce((a, x) => a + S.pay(x, { stars: 4, total: 0.8 }, 0.5, { tip: S.gear(sv).tip }).sum, 0);
  assert(earn > plan.goal * 0.95 && plan.goal > 0 && plan.list.length >= 3 && plan.list.length <= 11, `${sv.day}-kun: ${earn} / ${plan.goal}`);
  sv.money += earn; sv.total += earn; sv.day++;
  let b; while ((b = buy()) === true);
  if (b === "all") break;
}
// kunlar: ochilish kuni bir marta, maxsus kun talabi hamma buyurtmada, tanqidchi eng oxirida
const plan = (day, more) => S.dayPlan({ ...S.fresh(), day, ...more });
assert.equal(plan(1).title, "Ochilish kuni"); for (let d = 2; d < 40; d++) assert.notEqual(plan(d).title, "Ochilish kuni");
assert(plan(4).list.at(-1).vip && plan(4).list.filter((o) => o.vip).length === 1);
assert(plan(6).list.every((o) => o.bake === "crisp") && plan(11).list.every((o) => o.slices === 8));
assert(plan(8, { ing: ["red", "pep", "mush", "olive"] }).list.every((o) => o.free) && plan(8).list.every((o) => !o.free), "uchta masalliq bo'lmasa, erkin buyurtma yo'q");
assert(days >= 10 && days <= 40, `hammasi ${days} kunda ochildi`);
assert.equal(S.rank(0).name, "Shogird"); assert.equal(S.rank(1e6).next, undefined);
console.log(`Pitsa: hammasi joyida! (xamir ${pulls} tortish, sous ${(c.cover * 100).toFixed(0)}%, kadr ${ms.toFixed(2)} ms, do'kon ${days} kun)`);
