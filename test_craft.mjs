// Hunarmandlik o'yinlarining sof mantiqi sinovi: node test_craft.mjs
import assert from "node:assert/strict";
import { rng, grade, pay } from "./public/craft-sim.js";
import * as moyka from "./public/moyka-sim.js";
import * as kabob from "./public/kabob-sim.js";
import * as kulol from "./public/kulol-sim.js";
import * as burger from "./public/burger-sim.js";
import * as osh from "./public/osh-sim.js";
import * as magazin from "./public/magazin-sim.js";
import * as hotel from "./public/hotel-sim.js";

const near = (a, b, e = 0.02) => assert.ok(Math.abs(a - b) <= e, `${a} ≈ ${b}`);

// ───── umumiy baho ─────
{
  const w = { a: 0.5, b: 0.3, c: 0.2 };
  assert.equal(grade({ a: 1, b: 1, c: 1 }, w).stars, 5);
  near(grade({ a: 1, b: 1 }, w).total, 1); // so'ralmagan qism hisobga kirmaydi
  const bad = grade({ a: 1, b: 1, c: 0 }, w);
  assert.ok(bad.stars < 5 && bad.worst === "c"); // bitta qismi chatoq ish a'lo bo'lmaydi
  assert.equal(grade({ a: 0, b: 0, c: 0 }, w).stars, 1);
}

// ───── har bir biznes: saqlash, do'kon, kun rejasi ─────
for (const { BIZ } of [moyka, kabob, kulol, burger, osh, magazin, hotel]) {
  const f = BIZ.fresh();
  assert.deepEqual(BIZ.clean(null), f);
  assert.deepEqual(BIZ.clean({ money: "ko'p", day: -4, up: { yolgon: 9 }, n: NaN }), f); // buzilgan yozuv o'yinni to'xtatmaydi
  const rich = BIZ.clean({ money: 50, total: 900, day: 7, n: 12, five: 3, stars: 50, up: { sofa: 99 } });
  assert.equal(rich.up.sofa, BIZ.ups.sofa.price.length); // chegaradan oshmaydi
  assert.equal(BIZ.newer(f, rich).total, 900); assert.equal(BIZ.newer(rich, f).total, 900);
  assert.equal(BIZ.newer({ ...rich, money: 50 }, { ...rich, money: 10 }).money, 10); // ko'proq sarflagani yangiroq
  assert.equal(BIZ.rank(0).i, 0); assert.equal(BIZ.rank(1e6).next, undefined);
  for (const [t] of BIZ.tabs) for (const g of BIZ.goods(rich, t)) assert.ok(g.name && g.about && g.price.length && g.lv <= g.price.length, g.k);
  assert.equal(BIZ.tabs.reduce((a, [t]) => a + BIZ.goods(f, t).length, 0), Object.keys(BIZ.ups).length); // hamma narsa biror bo'limda ko'rinadi
  // eng yuqori daraja: kuchlar aniq son yoki rost/yolg'on bo'lib qoladi
  const max = { ...f, up: Object.fromEntries(Object.entries(BIZ.ups).map(([k, u]) => [k, u.price.length])) };
  for (const g of [BIZ.gear(f), BIZ.gear(max), BIZ.FAIR]) for (const k in g) assert.ok(g[k] !== undefined && !Number.isNaN(g[k]), k);
  assert.ok(BIZ.gear(max).wait > BIZ.gear(f).wait && BIZ.gear(max).tip > 1);
  for (let day = 1; day <= 40; day++) {
    const p = BIZ.plan({ ...f, day });
    assert.ok(p.list.length >= BIZ.crowd[0] && p.list.length <= BIZ.crowd[1], `${BIZ.key} ${day}`);
    assert.ok(p.goal > 0 && p.wait > 0 && p.title && p.note);
    for (const o of p.list) { assert.ok(Number.isInteger(o.price) && o.price > 0 && o.who && o.line, `${BIZ.key} ${day}`); if (o.vip) assert.equal(o.who, "tanqid"); }
    assert.deepEqual(BIZ.plan({ ...f, day }), p); // sahifa yangilansa ham kun o'zgarmaydi
  }
  assert.deepEqual(BIZ.queue(rng(5)), BIZ.queue(rng(5))); // duelda ikkalasiga bir xil mijozlar
  assert.ok(pay(BIZ.queue(rng(5))[0], { total: 1, stars: 5 }, 1).sum > pay(BIZ.queue(rng(5))[0], { total: 0.3, stars: 1 }, 1).sum * 2);
}

// ───── burgerxona ─────
{
  const { fry, match, judge, order, ITEMS, MAX, BIZ } = burger, want = ["kotlet", "pishloq", "salat", "ketchup"];
  assert.equal(match(want, want), 1); near(match(want.slice(0, 3), want), 0.75); assert.ok(match(["salat", "ketchup", "pishloq", "kotlet"], want) < 0.8); assert.equal(match([], want), 0);
  const p = { flat: 1, cook: [0, 0], down: 0 }; let t = 0;
  for (const s of [0, 1]) for (p.down = s; p.cook[s] < 1; t += 0.05) fry(p, 0.05); // ikki tomonini navbat bilan
  assert.ok(t > 12 && t < 18 && p.cook[0] < 1.2, `${t}`);
  const ok = { items: want, patties: [p], off: [0.02, 0.04], sauces: [{ cov: 0.6, over: 0 }] }, o = { want };
  assert.equal(judge(ok, o).stars, 5);
  assert.equal(judge({ ...ok, patties: [{ flat: 1, cook: [1, 0.2] }] }, o).worst, "raw"); assert.equal(judge({ ...ok, patties: [{ flat: 1, cook: [2, 2] }] }, o).worst, "burnt");
  assert.equal(judge({ ...ok, off: [0.4, 0.4] }, o).worst, "neat"); assert.equal(judge({ ...ok, sauces: [{ cov: 0.05, over: 0 }] }, o).worst, "sauce");
  assert.equal(judge({ ...ok, items: ["salat"], patties: [], sauces: [] }, o).worst, "order");
  const R = rng(9), g = BIZ.gear(BIZ.fresh());
  for (let i = 0; i < 400; i++) { const q = order(R, { lvl: i / 20, who: "bobo", g: i % 2 ? g : BIZ.FAIR, big: i % 5 === 0, veg: i % 7 === 0, vip: i % 11 === 0 }); assert.ok(q.want.length >= 2 && q.want.length <= MAX && q.want.every((k, j) => ITEMS[k] && k !== q.want[j - 1] && (i % 2 ? g : BIZ.FAIR).items.includes(k)), q.want.join()); }
}
// ───── oshxona ─────
{
  const { fresh, quality, judge, order, step, STEPS, TOPS, BIZ } = osh, pot = { ...fresh(8), oil: 1, water: 1, salt: 1, fry: [1, 1.1, 0.9], rice: 1, even: 0.9, steam: 1 }, o = { n: 2, top: ["tuxum", "salat"] }, ok = { n: 2, top: ["salat", "tuxum"] };
  assert.equal(new Set(STEPS.map((s) => s[0])).size, STEPS.length); assert.ok(step("yog") < step("gosht") && step("suv") < step("guruch") && step("damla") < step("suz"));
  assert.equal(judge(ok, o, quality(pot)).stars, 5);
  for (const [bad, w] of [[{ water: 1.7 }, "wet"], [{ water: 0.4, even: 0.3 }, "raw"], [{ burn: 1 }, "burnt"], [{ fry: [0.1, 0.2, 2] }, "gosht"], [{ salt: 1.9 }, "taste"]]) { const j = judge(ok, o, quality({ ...pot, ...bad })); assert.ok(j.stars < 5 && j.worst === w, `${w} ${JSON.stringify(j)}`); }
  assert.equal(judge({ n: 1, top: o.top }, o, quality(pot)).worst, "size"); assert.equal(judge({ n: 2, top: ["qazi"] }, o, quality(pot)).worst, "top"); assert.equal(judge({ n: 2, top: [] }, { n: 2, top: [] }, quality(pot)).stars, 5);
  const R = rng(9), g = BIZ.gear(BIZ.fresh());
  for (let i = 0; i < 400; i++) { const G = i % 2 ? g : BIZ.FAIR, q = order(R, { lvl: i / 20, who: "bobo", g: G, big: i % 5 === 0, rich: i % 7 === 0, vip: i % 11 === 0 }); assert.ok([1, 2].includes(q.n) && q.top.length >= 1 && new Set(q.top).size === q.top.length && q.top.every((k) => TOPS[k] && G.items.includes(k)), q.top.join()); }
}
// ───── magazin ─────
{
  const { GOODS, NOTES, MAX, pack, gives, change, judge, order, BIZ } = magazin, put = (...l) => { const b = []; for (const k of l) pack(b, k); return b; };
  assert.deepEqual(put("sut", "suv", "non", "tuxum").filter((x) => x.bad), []); assert.deepEqual(put("tuxum", "non", "sut").filter((x) => x.bad).map((x) => x.k), ["tuxum", "non"]); // og'iri ustiga tushsa — mo'rti eziladi
  { const b = []; pack(b, "tuxum", true); assert.equal(pack(b, "makaron", true).length, 0); assert.equal(pack(b, "sut", true).length, 1); }
  for (let s = 1; s < 260; s++) { const g = gives(s, s % 3 === 0), c = change(g - s); assert.ok(g > s && c.every((n) => NOTES.includes(n)) && c.reduce((a, n) => a + n, 0) === g - s, `${s}`); }
  const ok = { miss: 0, bag: put("sut", "non"), need: 7, got: 7, tries: 0 };
  assert.equal(judge(ok).stars, 5); assert.equal(judge({ ...ok, card: true }).stars, 5);
  for (const [bad, w] of [[{ got: 2 }, "less"], [{ got: 20 }, "more"], [{ miss: 3 }, "scan"], [{ bag: put("tuxum", "non", "sut") }, "pack"], [{ card: true, tries: 4 }, "card"]]) { const j = judge({ ...ok, ...bad }); assert.ok(j.stars < 5 && j.worst === w, `${w} ${JSON.stringify(j)}`); }
  assert.ok(judge({ ...ok, got: 4 }).stars <= 3);
  const R = rng(9), g = BIZ.gear(BIZ.fresh());
  for (let i = 0; i < 400; i++) { const G = i % 2 ? g : BIZ.FAIR, q = order(R, { lvl: i / 20, who: "bobo", g: G, big: i % 5 === 0, fresh: i % 7 === 0, vip: i % 11 === 0 }); assert.ok(q.want.length >= 3 && q.want.length < MAX && q.want.every((k) => GOODS[k] && G.items.includes(k)) && q.price === q.want.reduce((a, k) => a + GOODS[k].unit, 0) && (q.card ? q.give === q.price : q.give > q.price), q.want.join()); }
}
// ───── mehmonxona ─────
{
  const { dirty, clean, ready, judge, order, EXTRA, DUST, BIZ } = hotel, o = { want: ["meva", "gul"] }, ok = { ...dirty(4), trash: 0, dust: DUST, sheet: "new", fold: 0, pillows: 2, extra: ["gul", "meva"] };
  assert.equal(ready(dirty(4)), 0); near(ready(ok), 1); assert.equal(judge(ok, o).stars, 5); assert.equal(judge(dirty(4), o).stars, 1); assert.equal(judge({ ...ok, extra: [] }, { want: [] }).stars, 5);
  for (const [bad, w] of [[{ trash: 3 }, "trash"], [{ dust: 8 }, "dust"], [{ sheet: "old", fold: 1 }, "sheet"], [{ fold: 0.9, pillows: 0 }, "bed"], [{ extra: ["kitob"] }, "wish"]]) { const j = judge({ ...ok, ...bad }, o); assert.ok(j.stars < 5 && j.worst === w, `${w} ${JSON.stringify(j)}`); }
  assert.equal(clean({ ...ok, dust: DUST - 2 }).dust, 1); // oxirgi zarrani qidirib yurish shart emas
  const R = rng(9), g = BIZ.gear(BIZ.fresh());
  for (let i = 0; i < 400; i++) { const G = i % 2 ? g : BIZ.FAIR, q = order(R, { lvl: i / 20, who: "bobo", g: G, rich: i % 5 === 0, vip: i % 11 === 0 }); assert.ok(q.want.length >= 1 && new Set(q.want).size === q.want.length && q.want.every((k) => EXTRA[k] && G.items.includes(k)), q.want.join()); }
}
// ───── avtomoyka ─────
{
  const { judge, step, order, CARS, PEOPLE } = moyka, o = { spots: 3, shine: true };
  assert.deepEqual(Object.keys(CARS).sort(), Object.keys(PEOPLE).sort());
  assert.equal(judge({ clean: 1, spotless: 1, soap: 0, bright: 1 }, o).stars, 5);
  assert.equal(judge({ clean: 1, spotless: 1, soap: 0, bright: 0 }, { spots: 0, shine: false }).stars, 5); // so'ralmagan ish kamchilik emas
  assert.equal(judge({ clean: 1, spotless: 0, soap: 0, bright: 1 }, o).worst, "spot");
  assert.equal(judge({ clean: 1, spotless: 1, soap: 0.4, bright: 1 }, o).worst, "dry");
  assert.ok(judge({ clean: 0.5, spotless: 0, soap: 0, bright: 0 }, o).stars <= 2);
  const car = { clean: 0.4, spotless: 0, soap: 0, soapy: false, bright: 0 };
  assert.equal(step(car, o), "suv"); car.clean = 1; assert.equal(step(car, o), "kopik"); car.soapy = true; assert.equal(step(car, o), "gubka");
  car.spotless = 1; car.soap = 0.1; assert.equal(step(car, o), "chay"); car.soap = 0; assert.equal(step(car, o), "latta"); car.bright = 1; assert.equal(step(car, o), "kalit");
  assert.equal(step({ ...car, bright: 0 }, { spots: 0, shine: false }), "kalit");
  const R = rng(1); assert.equal(order(R, { lvl: 0, who: "bobo" }).spots, 0); assert.ok(order(R, { lvl: 5, who: "bobo" }).spots >= 2);
}
// ───── shashlikxona ─────
{
  const { bake, match, judge, order, ITEMS, SECT, MAX } = kabob, want = ["gosht", "piyoz", "gosht", "pomidor"];
  assert.equal(match(want, want), 1); assert.equal(match([...want].reverse(), want), 1); // qaysi uchidan terilgani muhim emas
  assert.ok(match(["piyoz", "gosht", "pomidor", "gosht"], want) < 1 && match(["tovuq"], want) === 0 && match([...want, "gosht"], want) < 1);
  const roast = (turn, T = 11) => { const c = new Float32Array(SECT); let t = 0; for (let rot = 0; c.reduce((a, v) => a + v, 0) / SECT < 1 && t < 99; t += 0.05) { if (turn) rot = Math.floor(t / 1.6) * (Math.PI / 2); bake(c, 0.05, T, rot, 1); } return { c, t }; };
  const good = roast(true), lazy = roast(false);
  assert.ok(good.t > 7 && good.t < 16, `pishish ${good.t}`);
  assert.equal(judge({ items: want, cook: good.c, salt: 0.6 }, { want }).stars, 5);
  assert.ok(judge({ items: want, cook: lazy.c, salt: 0.6 }, { want }).stars <= 3); // aylantirmasa bir tomoni kuyadi
  assert.equal(judge({ items: want, cook: new Float32Array(SECT), salt: 0.6 }, { want }).worst, "raw");
  assert.equal(judge({ items: want, cook: new Float32Array(SECT).fill(2), salt: 0.6 }, { want }).worst, "burnt");
  assert.equal(judge({ items: want, cook: good.c, salt: 1.5 }, { want }).worst, "salty");
  const R = rng(9), g = kabob.BIZ.gear(kabob.BIZ.fresh());
  for (let i = 0; i < 400; i++) { const o = order(R, { lvl: i / 20, who: "bobo", g: i % 2 ? g : kabob.BIZ.FAIR, long: i % 5 === 0, veg: i % 7 === 0 }); assert.ok(o.want.length >= 3 && o.want.length <= MAX && o.want.every((k) => ITEMS[k] && (i % 2 ? g : kabob.BIZ.FAIR).items.includes(k)), JSON.stringify(o)); } // faqat bor masalliqdan
}
// ───── kulolchilik ─────
{
  const { SHAPES, ROWS, ANG, KEYS, PAINT, MOTIF, radius, lump, mould, fit, coat, zoneAt, judge, order, BIZ } = kulol;
  for (const k in SHAPES) {
    const { p, H } = SHAPES[k];
    for (const [a, r] of p) near(radius(k, a * H), r, 1e-6); // egri chiziq berilgan nuqtalardan o'tadi
    for (let y = 0; y <= H; y += 0.02) assert.ok(radius(k, y) > 0.28 && radius(k, y) < 1.5, `${k} ${y}`);
    // chizma bo'ylab ikki marta surilsa, har qanday shakl chiqadi
    const c = lump(); assert.ok(fit(c, k).share < 0.9, k);
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i <= 80; i++) { const y = (i / 80) * H; mould(c, radius(k, y) + 0.05 * Math.sin(i), y, 0.14, k, BIZ.FAIR.mag); }
    assert.ok(fit(c, k).share > 0.97, `${k} ${fit(c, k).share} H=${c.H}`);
    assert.ok([...c.r].every(Number.isFinite) && c.H > 0.2);
  }
  const wild = lump(); for (let i = 0; i < 600; i++) mould(wild, (i * 7919) % 3, (i * 104729) % 4, 0.5, "kuza", 0.1); // tartibsiz harakat ham buzmaydi
  assert.ok([...wild.r].every((r) => r > 0.05 && r < 2) && wild.H >= 0.3 && wild.H <= 2);
  const R = rng(4), f = BIZ.gear(BIZ.fresh());
  for (let i = 0; i < 500; i++) {
    const g = i % 2 ? f : BIZ.FAIR, o = order(R, { lvl: i / 40, who: "bobo", g, vip: i % 9 === 0, flower: i % 4 === 0 });
    assert.ok(g.shapes.includes(o.shape) && o.zones.every((z, j) => g.colors.includes(z.c) && z.b > z.a && z.c !== o.zones[j - 1]?.c) && o.zones.at(-1).b === 1, JSON.stringify(o));
    if (o.motif) assert.ok(g.motifs.includes(o.motif.t) && !!PAINT[o.motif.c].light !== !!PAINT[o.zones[o.motif.z].c].light && o.motif.n === MOTIF[o.motif.t].n);
  }
  const o = order(rng(2), { lvl: 3, who: "bobo", g: BIZ.FAIR, flower: true }), M = o.motif, best = lump();
  best.H = SHAPES[o.shape].H; best.r = Float32Array.from({ length: ROWS }, (_, i) => radius(o.shape, (i / (ROWS - 1)) * best.H));
  const cells = Uint8Array.from({ length: ROWS * ANG }, (_, i) => KEYS.indexOf(o.zones[zoneAt(o, (Math.floor(i / ANG) + 0.5) / ROWS)].c) + 1), stamps = Array.from({ length: M.n }, () => ({ t: M.t, c: M.c, q: 1 })), t = { ...best, cells, stamps, glaze: 1, bake: 1.1 };
  near(coat(cells, o, 0), 1); assert.equal(judge(t, o).stars, 5);
  assert.equal(judge({ ...t, ...lump() }, o).worst, "shape");
  assert.equal(judge({ ...t, cells: new Uint8Array(ROWS * ANG), stamps: [] }, o).worst, "paint");
  assert.ok(judge({ ...t, stamps: [] }, o).stars < 5); // guli solinmagan
  assert.equal(judge({ ...t, glaze: 0 }, o).worst, "glaze"); assert.equal(judge({ ...t, bake: 0.2 }, o).worst, "raw"); assert.equal(judge({ ...t, bake: 2 }, o).worst, "burnt");
}
console.log("ok: hunarmandlik mantiqi");
