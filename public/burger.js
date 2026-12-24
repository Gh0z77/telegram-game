// 🍔 3D Burgerxona: qiymani plitaga qo'yib bosasiz, kotletni ag'darasiz, qatlamlarni birma-bir tashlab terasiz, sous chizasiz va burgerni mijozning qo'liga berasiz.
import { run } from "./kit.js";
import { clamp } from "./craft-sim.js";
import { sfx, stream } from "./sfx.js";
import { THREE, studio } from "./craft-3d.js";
import { craft, ease, any } from "./craft.js";
import { Burger, Patty, diner, pictures, layerMesh, GRID, COUNTER, SEATS, HALL } from "./burger-3d.js";
import { BIZ, ITEMS, MAX, WIDE, fry, match, judge, SAYS, GRUMBLE, LABEL } from "./burger-sim.js";
import { bankOf } from "./shop.js";
export const wallet = (api) => bankOf(BIZ, api);

const LEN = 150, KEYS = Object.keys(ITEMS), PI = Math.PI, hy = Math.hypot;
const TIPS = {
  ball: "🥩 Qiymani plitaga torting", smash: "👇 Bosib turing — kotlet yassilanadi", flip: "🍳 Kotletni ko'tarib, plitaga qaytaring — ag'dariladi", bun: "🍞 Pastki nonni taxtaga qo'ying", lid: "🍞 Ustki non bilan yoping",
  add: "👆 Masalliqni burger ustiga aniq tashlang", stack: "🍳 Pishgan kotletni burgerga qo'ying", sauce: "🧴 Sous idishini burger ustida yurgizing", serve: "🍔 Burgerni mijozning qo'liga bering", peel: "↩️ Ortiqcha qatlamni ushlab olib tashlang", junk: "🐱 Yaroqsizini mushukka bering",
};
const tone = (c) => (c < 0.8 ? `rgb(255,${Math.round(110 + c * 90)},${Math.round(140 - c * 110)})` : c < 1.32 ? "#2ee59d" : c < 1.5 ? "#e8862a" : "#3a2018");

export const mount = (el, ctx) => run(el, ctx, { dim: 3, hud: false, len: ctx.career ? Infinity : LEN, icon: "🍔", hint: "" }, (K) => {
  const own = !!ctx.career, bank = wallet(ctx.api), up = own ? bank.d.up : {}, gear = own ? BIZ.gear(bank.d) : BIZ.FAIR, sign = !own ? "BURGER" : ctx.names[0] ? `${ctx.names[0]} burgeri` : "Mening burgerxonam";
  const LOBBY = { x: 0, y: 1.75, z: -3, el: 12, w: 6.2, h: 5.4 }, VIEW = () => (C.flat ? { x: 2.1, y: 0.4, z: -1.5, el: 47, w: 8.7, h: 4.5 } : { x: 0, y: 0.3, z: -0.42, el: 47, w: 4.22, h: 6 });
  const S = studio(K, { sky: ["#2f7f7a", "#f2dcb8"], env: 0.5, sun: 2.2, hemi: 1, area: 7, cam: LOBBY }), pics = pictures(S, gear.items), Y = diner(S, { up, sign, slots: gear.slots, items: gear.items });
  const v = new THREE.Vector3(), V = (x, y, z) => new THREE.Vector3(x, y, z), grill = Array(gear.slots).fill(null), all = new Set(), drops = new Set(), LIFT = matchMedia("(pointer: coarse)").matches ? 44 : 0, HAND = 1.05;
  let B = null, press = null, held = null, idle = 0, stroke = 0;

  const card = (o) => `<span class="bg-st" style="--g:${Math.min(9.5, 64 / (o.want.length + 1)).toFixed(1)}px"><img src="${pics.bun}" alt="">${o.want.map((k) => `<img src="${pics[k]}" alt="${ITEMS[k].name}">`).join("")}<img src="${pics.lid}" alt=""></span><small>${o.vip ? "⭐ " : ""}${o.price * (o.vip ? 2 : 1)} ming</small>`;
  const code = (l) => l.map((k) => KEYS.indexOf(k).toString(36)).join("");
  const C = craft(K, ctx, {
    S, biz: BIZ, hall: Y.hall, seats: SEATS.map((x) => x / HALL), door: [7.5, -7.5], wait: 120, botTime: [15, 23], parts: LABEL, says: SAYS, grumble: GRUMBLE, say: [undefined, 26], card,
    head: (g) => { g.man.head.getWorldPosition(v); return S.screen(v.x, v.y + 0.3, v.z); },
    open: () => Object.assign(S.goal, VIEW()), close: () => { drop0(); if (B) trash(B); grill.forEach((q, i) => { if (q) { grill[i] = null; q.dispose(); } }); Object.assign(S.goal, LOBBY); },
    snap: () => [B ? code(B.items) : "", B ? +B.closed : 2, grill.map((q) => (q ? +q.mean.toFixed(1) : -1))],
    botPic: (f, o) => { const n = Math.floor(f * 1.25 * (o.want.length + 1)); return [code(o.want.slice(0, n)), +(n > o.want.length), [+(f * 1.1).toFixed(1), +((f * 1.1 + 0.4) % 1.1).toFixed(1), -1]]; }, mini,
  });
  if (!own) { Object.assign(S.goal, VIEW()); Object.assign(S.cam, S.goal); }
  const jaz = stream({ f: 4600, q: 0.45, vol: 0.22 }), P = Y.prep.position, px = (x, y, z) => S.screen(x, y, z);
  const base = () => [P.x + Y.board.x, Y.board.y, P.z + Y.board.z];
  const mark = new THREE.Mesh(new THREE.RingGeometry(WIDE - 0.05, WIDE, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: "#2ee59d", transparent: true, opacity: 0.8, depthWrite: false, depthTest: false, toneMapped: false })); mark.visible = false; mark.renderOrder = 5; S.scene.add(mark);

  // ───────────── burger ─────────────
  function land(l) {
    const [x, y, z] = base(), wet = ["pomidor", "bodring", "tuxum", "kotlet"].includes(l.k);
    sfx(l.k === "bun" ? "land" : wet ? "squish" : "plop", { vol: 0.75, pitch: 0.9 + (B?.layers.length || 0) * 0.05 }); navigator.vibrate?.(10);
    S.burst(x + l.x, y + l.y + 0.05, z + l.z, { n: 6, colors: l.k === "bun" ? ["#f0b765", "#fff0cd"] : l.k === "kotlet" ? ["#6b3518", "#ffb84d"] : l.k === "salat" ? ["#6cc13a", "#eaf6ae"] : ["#ffffff", "#ffe0a0"], speed: 0.9, up: 0.8, size: 0.03, life: 0.4 });
  }
  function start() { B = new Burger(S.scene, land); all.add(B); B.root.position.set(...base()); }
  function trash(b) { all.delete(b); if (B === b) B = null; b.dispose(); }
  const hud = () => px(P.x + Y.board.x, 0.75, P.z + Y.board.z);
  /** Qo'ldagi qatlamni taxtaga tashlash: (x, z) — burger markazidan. true — burgerga tushdi. */
  function lay(k, x, z, o = {}) {
    if (!B) { if (k !== "bun") { C.tip(TIPS.bun); sfx("lose", { vol: 0.3 }); return false; } start(); B.add("bun", 0, 0, o); return true; }
    if (B.closed) { C.tip("Bu burger tayyor — mijozga bering 🍔"); sfx("lose", { vol: 0.3 }); return false; }
    if (k !== "bun" && B.items.length >= MAX) { C.tip("Bundan baland bo'lsa, og'izga sig'maydi! 😄"); return false; }
    if (k === "bun" && !B.items.length) { C.tip("Ichiga nimadir soling-da 😄"); return false; }
    if (hy(x, z) > 0.66) return false;
    const e = 1 - gear.pull, l = B.add(k, x * e, z * e, o), off = hy(l.x, l.z);
    if (off < 0.05) C.float("🎯 Aniq!", ...hud(), "ok"); else if (off > 0.24) C.float("Qiyshayib ketdi...", ...hud(), "bad");
    const q = goal();
    if (B.closed) { if (q.g) { sfx("star", { pitch: 1.2 }); C.float("✓ Tayyor!", ...hud(), "ok"); } } else if (!q.g && C.waiting().length) C.tip("Bunaqa burger so'ralmagan 🤔 Ustki qatlamni olib tashlang");
    return true;
  }
  /** Burgerdan tashqariga tushgan masalliq: stolga urilib yo'qoladi. */
  function spill(m) {
    const o = { m, t: 0, v: 0, y: 0.12 }; drops.add(o); S.scene.attach(m); sfx("plop", { vol: 0.5, pitch: 0.7 });
  }

  // ───────────── kimga nima kerak ─────────────
  const starts = (h, w) => h.length <= w.length && h.every((k, i) => k === w[i]), same = (h, w) => h.length === w.length && starts(h, w);
  function goal() { // taxtadagi burger kimga va keyingi qatlam nima
    const l = C.waiting(), h = B?.items || [];
    if (!B) return { g: l[0], next: l[0] ? "bun" : null };
    const full = l.find((g) => same(h, g.o.want));
    if (full) return { g: full, next: B.closed ? null : "bun" };
    const g = B.closed ? null : l.find((q) => starts(h, q.o.want));
    return { g, next: g ? g.o.want[h.length] : null };
  }
  const best = () => C.waiting().map((g) => [match(B.items, g.o.want), g]).sort((a, b) => b[0] - a[0])[0];
  const count = (l) => l.reduce((a, k) => a + (k === "kotlet"), 0), burnt = (q) => q.high > 1.55;
  /** Hozir eng foydali ish: maslahat beruvchi qo'l va sinov roboti shundan foydalanadi. */
  function task() {
    if (!C.live() || C.panelOn) return { do: "wait" };
    const l = C.waiting(), order = grill.map((q, i) => i).filter((i) => grill[i]).sort((a, b) => grill[b].mean - grill[a].mean), q = goal();
    const raw = order.find((i) => !grill[i].set); if (raw !== undefined) return { do: "smash", i: raw };
    for (const i of order) { const p = grill[i]; if (p.cook[p.down] > 0.93 && p.cook[1 - p.down] < 0.8 && !burnt(p)) return { do: "flip", i }; }
    if (B?.closed) { const b = best(); return b && (q.g || b[0] > 0.7) ? { do: "serve", g: q.g || b[1] } : l.length ? { do: "junk" } : { do: "wait" }; }
    const need = l.reduce((a, g) => a + count(g.o.want), 0) - (q.g && B ? count(B.items) : 0), free = grill.indexOf(null), good = order.filter((i) => !burnt(grill[i]));
    if (good.length < Math.min(need, grill.length) && free >= 0) return { do: "ball", i: free };
    if (B && !q.g && l.length) return { do: "peel" };
    if (q.next === "kotlet") { const i = good.find((i) => grill[i].ready); if (i !== undefined) return { do: "stack", i }; } else if (q.next) return ITEMS[q.next]?.sauce ? { do: "sauce", k: q.next } : { do: "add", k: q.next };
    const bad = order.find((i) => burnt(grill[i])); if (bad !== undefined) return { do: "junk", i: bad };
    return { do: "wait" };
  }

  // ───────────── qo'l harakati ─────────────
  const prep = (p, y = 0.12, d = 0) => { const q = S.pick(p.px, p.py - d, y); return q && [q[0] - P.x, q[1] - P.z]; };
  const near = (x, z, r = 0.5) => grill.findIndex((q, i) => q && hy(x - Y.slot(i)[0], z - Y.slot(i)[1]) < r), inGrid = (x, z, e = 0.25) => Math.abs(x - GRID.x) < GRID.w / 2 + e && Math.abs(z - GRID.z) < GRID.d / 2 + e;
  function down(p) {
    idle = 0;
    if (!C.live() || C.panelOn || press) return;
    const g = S.pick(p.px, p.py, GRID.y + 0.08), t = prep(p);
    if (!g || !t) return;
    const i = near(g[0], g[1]), bot = Y.bottles.find((b) => Math.abs(t[0] - b.home.x) < 0.26 && Math.abs(t[1] - b.home.z + 0.2) < 0.44), onB = hy(t[0] - Y.board.x, t[1] - Y.board.z + (B ? B.h * 0.45 : 0)) < 0.78;
    if (i >= 0) { const q = grill[i]; press = q.set ? { mode: "patty", q, i, x: p.px, y: p.py, far: 0 } : { mode: "smash", q, i, t: 0 }; sfx("clank", { vol: 0.4, pitch: q.set ? 1.3 : 0.8 }); }
    else if (bot) { press = { mode: "sauce", b: bot, k: bot.k }; sfx("squeak", { vol: 0.25 }); }
    else if (B && onB) {
      if (B.closed) press = { mode: "burger", b: B, x: null };
      else { const l = B.pop(); if (!B.layers.length) { all.delete(B); B.dispose(); B = null; } S.scene.add(l.g); l.g.position.set(base()[0] + l.x, base()[1] + l.y, base()[2] + l.z); press = { mode: "peel", l }; }
      sfx("pop", { vol: 0.5, pitch: 0.8 });
    } else {
      const q = Y.trays.find((b) => Math.abs(t[0] - b.x) < b.w / 2 && Math.abs(t[1] - b.z) < b.d / 2);
      if (!q) return;
      q.up = 1; sfx("plop", { vol: 0.7, pitch: 1.15 });
      if (q.k === "kotlet") { const m = new Patty(S.scene); m.root.position.set(P.x + q.x, 0.5, P.z + q.z); press = { mode: "ball", q: m }; } else { press = { mode: "item", k: q.k }; held = new THREE.Group(); held.add(layerMesh(q.k === "bun" && B ? "lid" : q.k)); held.position.set(P.x + q.x, 0.5, P.z + q.z); S.scene.add(held); }
    }
    C.touched = C.clock; navigator.vibrate?.(8);
  }
  function move(p) { if (press?.mode === "patty") press.far = Math.max(press.far, hy(p.px - press.x, p.py - press.y)); }
  const guestAt = (x, y) => { // barmoq qaysi mijoz ustida
    const g = C.waiting().map((q) => [Math.abs(px(SEATS[q.i], COUNTER.y, COUNTER.z)[0] - x), q]).sort((a, b) => a[0] - b[0])[0], w = Math.abs(px(SEATS[1], COUNTER.y, COUNTER.z)[0] - px(SEATS[0], COUNTER.y, COUNTER.z)[0]) * 0.75;
    return y < px(0, COUNTER.y, COUNTER.z + 0.5)[1] && g && g[0] < w ? g[1] : null;
  };
  const onCat = (p) => { const [x, y] = px(Y.cat.position.x, 0.5, Y.cat.position.z); return hy(p.px - x, p.py - y) < 105; };
  function drop0() { if (held) { S.scene.remove(held); held = null; } if (press?.mode === "peel") S.scene.remove(press.l.g); if (press?.mode === "ball") press.q.dispose(); press = null; Y.cat.want = 0; }
  function drop(p) {
    const { mode, q, i, k, l, far } = press, x = p.px, y = p.py - LIFT, [bx, , bz] = base();
    if (mode === "smash") { press = null; if (q.flat > 0.4) seal(q, i); else C.tip("Bosib turing — kotlet yassilanguncha 👇"); return; }
    if (mode === "sauce") { press = null; const s = B?.last?.sauce; if (s && s.k === k) { s.at = null; if (s.cov > 0.4 && !s.said) { s.said = true; sfx("star", { pitch: 1.3 }); C.float("✓ Sous yetarli", ...hud(), "ok"); } } return; }
    if (mode === "ball") {
      press = null; const [gx, , gz] = q.root.position.toArray(), n = grill.map((s, j) => j).filter((j) => !grill[j]).sort((a, b) => hy(gx - Y.slot(a)[0], gz - Y.slot(a)[1]) - hy(gx - Y.slot(b)[0], gz - Y.slot(b)[1]))[0];
      if (!inGrid(gx, gz)) return q.dispose();
      if (n === undefined) { C.tip("Plitada joy yo'q — pishganini oling"); return q.dispose(); }
      grill[n] = q; sfx("sizzle"); navigator.vibrate?.(12); smoke(n, 3); return;
    }
    if (mode === "item") {
      const h = held.position; press = null;
      if (hy(h.x - bx, h.z - bz) < 0.95 && lay(k, h.x - bx, h.z - bz, { air: Math.max(0.1, h.y - Y.board.y - (B?.h || 0)) })) S.scene.remove(held); else if (hy(h.x - bx, h.z - bz) < 1.15 && B && !B.closed) spill(held); else S.scene.remove(held);
      held = null; return;
    }
    if (mode === "peel") {
      const h = l.g.position; press = null; Y.cat.want = 0;
      if (B && hy(h.x - bx, h.z - bz) < 0.66) { const e = 1 - gear.pull; B.push(l, (h.x - bx) * e, (h.z - bz) * e); } else if (!B && l.k === "bun" && hy(h.x - bx, h.z - bz) < 0.95) { start(); l.g.removeFromParent(); B.add("bun", 0, 0, { air: 0.3 }); } else if (onCat(p) && l.k !== "bun") feed(l.g, l.p); else { l.p?.dispose(); spill(l.g); }
      return;
    }
    Y.cat.want = 0;
    if (mode === "patty") {
      const h = q.root.position; press = null;
      if (onCat(p) && (burnt(q) || q.mean > 0.2)) { grill[i] = null; return feed(q.root, q); }
      if (hy(h.x - bx, h.z - bz) < 0.75) { if (q.mean < 0.45) { C.tip("Kotlet hali xom! Avval qovuring 🔥"); return sfx("lose", { vol: 0.4 }); } if (lay("kotlet", h.x - bx, h.z - bz, { p: q, air: Math.max(0.1, h.y - Y.board.y - (B?.h || 0)) })) grill[i] = null; return; }
      const w = S.pick(x, y, GRID.y);
      if (far < 24) C.tip(TIPS.flip); else if (w && inGrid(w[0], w[1], 1.2)) flip(q, i, w); // tepaga siltab yuborsa ham plitaga qaytib tushadi
      return;
    }
    if (mode === "burger") {
      const b = press.b, g = guestAt(x, y); press = null;
      if (g) return void serve(b, g);
      if (onCat(p) && !(goal().g)) { all.delete(b); B = null; feed(b.root, b); }
    }
  }
  function seal(q, i) { // bosish tugadi: kotlet shu qalinlikda qoladi
    q.set = true; const d = Math.abs(q.flat - 1), [x, z] = Y.slot(i);
    sfx("sizzle"); smoke(i, 6);
    if (d < 0.14 + gear.soft) { sfx("perfect", { vol: 0.5 }); C.float("👌 Zo'r bosildi!", ...px(x, 0.9, z), "ok"); } else C.float(q.flat < 1 ? "Qalin — sekin pishadi" : "Yupqa — tez kuyadi", ...px(x, 0.9, z), "");
  }
  function flip(q, i, w) {
    const to = grill.map((s, j) => j).filter((j) => !grill[j] || j === i).sort((a, b) => hy(w[0] - Y.slot(a)[0], w[1] - Y.slot(a)[1]) - hy(w[0] - Y.slot(b)[0], w[1] - Y.slot(b)[1]))[0];
    grill[i] = null; grill[to] = q; q.down = 1 - q.down; q.rang = false; q.air = 0.55; q.av = 1.6;
    sfx("whoosh", { vol: 0.4, pitch: 1.2 });
  }
  function smoke(i, n) { const [x, z] = Y.slot(i); for (let k = 0; k < n; k++) S.puff(x, GRID.y + 0.15, z, { size: 0.45, a: 0.3, up: 1, spread: 0.6 }); S.burst(x, GRID.y + 0.05, z, { n: 8, colors: ["#ffe9a8", "#ffc45c"], speed: 1.1, up: 1.3, size: 0.025, life: 0.45 }); }

  const fly = (o, to, size, t) => { const a = o.position.clone(), k0 = o.scale.x; return C.tween(t, (k) => { const e = ease(k); o.position.lerpVectors(a, to, e); o.position.y += Math.sin(k * PI) * 0.25; o.scale.setScalar(k0 + (size - k0) * e); }); };
  /** Tishlab-tishlab yeyiladi. */
  async function eat(o, n, gap, size) { for (let i = 1; i <= n; i++) { await C.tween(gap, (k) => { const s = Math.max(0.001, 1 - (i - 1 + ease(k)) / n); o.scale.set(size * s, size * (0.75 + s * 0.25), size * (0.4 + s * 0.6)); }); sfx("munch", { vol: 0.7 }); S.burst(o.position.x, o.position.y + 0.15, o.position.z + 0.1, { n: 8, colors: ["#f0b765", "#6cc13a", "#ee4630", "#6b3518"], speed: 1.2, up: 1.2, size: 0.045, life: 0.6 }); } }
  async function serve(b, g) {
    if (B === b) B = null;
    g.done = true;
    const j = judge(b.facts, g.o), at = V(SEATS[g.i], COUNTER.y + 1.18 * HALL, COUNTER.z - 0.02);
    sfx("whoosh", { vol: 0.35 });
    await fly(b.root, at, 0.62, 0.24);
    Object.assign(g.man, { act: "eat", mood: "chew", look: 0 });
    await eat(b.root, 4, 0.2, 0.62);
    const p = C.settle(g, j), [x, y] = C.G.head(g);
    C.float(`<b class="kb-st">${"★".repeat(j.stars)}<s>${"★".repeat(5 - j.stars)}</s></b> +${p.sum}`, x, y + 6, p.good ? "ok" : p.bad ? "bad" : "");
    sfx(p.good ? "perfect" : p.bad ? "lose" : "star", { vol: p.bad ? 0.5 : 0.8, pitch: 0.95 + Math.min(C.combo, 6) * 0.06 });
    if (j.stars === 5) for (const c of ["#ffd23f", "#ff5470", "#ffffff"]) S.burst(at.x, at.y + 0.3, at.z, { n: 9, colors: [c], speed: 2.2, up: 2.6, size: 0.08, life: 0.9 });
    trash(b);
    await C.tween(1.5);
    C.leave(g, p.good ? "wow" : p.bad ? "mad" : "calm");
  }
  async function feed(o, thing) {
    Y.cat.want = 1; S.scene.attach(o); const c = Y.cat.position;
    await fly(o, V(c.x + 0.1, 0.6, c.z + 0.42), 0.55, 0.22);
    sfx("meow"); Y.cat.hop = 1;
    await eat(o, 3, 0.13, 0.55);
    C.float(any(["🐱 Miyov! Rahmat!", "🐱 Mazali ekan!", "🐱 Yana bormi?"]), ...px(c.x, 1.2, c.z), "");
    S.scene.remove(o); thing?.dispose?.();
    await C.tween(0.8);
    if (!press) Y.cat.want = 0;
  }

  /** Qo'ldagi narsa barmoq ostida; burger ustida — qayerga tushishi halqada ko'rinadi. */
  function hold(o, p, dt, top) {
    const [bx, by, bz] = base(), e = 1 - Math.exp(-dt * 26), a = S.pick(p.px, p.py - LIFT, HAND), h = by + (B?.h || 0) + 0.26, b = S.pick(p.px, p.py - LIFT, h);
    if (!a || !b) return;
    const over = top && hy(b[0] - bx, b[1] - bz) < 1, t = over ? b : a;
    o.position.lerp(v.set(t[0], over ? h : HAND, t[1]), e);
    if (!over || B?.closed || (!B && press.k !== "bun" && press.l?.k !== "bun")) return;
    const d = hy(o.position.x - bx, o.position.z - bz);
    mark.visible = true; mark.position.set(o.position.x, by + (B?.h || 0) + 0.02, o.position.z); mark.material.color.set(d < 0.12 ? "#2ee59d" : d < 0.4 ? "#ffd23f" : "#ff5470");
  }
  function work(dt) {
    const p = press && K.ptr, [bx, by, bz] = base();
    mark.visible = false; let tool = null, blade = null;
    if (p) {
      C.touched = C.clock;
      const m = press.mode, y = p.py - LIFT;
      if (m === "item") hold(held, p, dt, true);
      else if (m === "peel") { hold(press.l.g, p, dt, true); Y.cat.want = 1; }
      else if (m === "ball") { const q = S.pick(p.px, y, 0.75); if (q) press.q.root.position.lerp(v.set(q[0], 0.75, q[1]), 1 - Math.exp(-dt * 26)); press.q.update(dt); }
      else if (m === "patty") { if (press.far > 8) { hold(press.q.root, p, dt, !!B && press.q.mean > 0.4); blade = press.q.root.position; } Y.cat.want = burnt(press.q) ? 1 : 0; }
      else if (m === "smash") {
        const q = press.q, [x, z] = Y.slot(press.i); press.t += dt; tool = v.set(x, GRID.y + q.thick * 2 + Math.max(0, 0.5 - press.t * 4), z).clone();
        if (press.t > 0.12) { const was = q.flat; q.flat = Math.min(1.3, q.flat + dt * 1.15); if (was < 0.02) { sfx("slap"); sfx("sizzle"); K.shake = 0.12; smoke(press.i, 3); } stroke += dt; if (stroke > 0.12) { stroke = 0; navigator.vibrate?.(8); S.burst(x, GRID.y + 0.05, z, { n: 4, colors: ["#ffe9a8", "#ffc45c"], speed: 1.6, up: 0.7, size: 0.025, life: 0.35 }); } }
      } else if (m === "sauce") {
        const top = by + (B?.h || 0), q = S.pick(p.px, y, top + 0.05), g = press.b; g.busy = true;
        if (q) {
          g.position.lerp(v.set(q[0] - P.x, top + 0.75, q[1] - P.z), 1 - Math.exp(-dt * 30)); g.rotation.x += (PI - 0.25 - g.rotation.x) * Math.min(1, dt * 16);
          const dx = q[0] - bx, dz = q[1] - bz, l = B?.last;
          if (B && !B.closed && hy(dx, dz) < WIDE - 0.02) {
            if (l?.sauce?.k !== press.k) { if (B.items.length >= MAX) return; B.add(press.k); }
            const s = B.last.sauce, was = s.len; s.line(dx - B.last.x, dz - B.last.z, gear.jet > 1 ? 1.35 : 1); stroke += s.len - was;
            if (stroke > 0.25) { stroke = 0; sfx("squish", { vol: 0.35, pitch: 1.2 }); S.burst(q[0], top + 0.1, q[1], { n: 2, colors: [ITEMS[press.k].sauce], speed: 0.3, up: 0.2, size: 0.035, life: 0.3 }); }
          } else if (B?.last?.sauce) B.last.sauce.at = null;
          if (!B && !press.told) { press.told = true; C.tip(TIPS.bun); }
        }
      } else if (m === "burger") {
        const b = press.b, q = S.pick(p.px, y, HAND);
        if (q) { const o = b.root.position, x0 = o.x, z0 = o.z; o.lerp(v.set(q[0], HAND, q[1]), 1 - Math.exp(-dt * 22)); const ax = (o.x - x0) / Math.max(dt, 0.004), az = (o.z - z0) / Math.max(dt, 0.004); if (press.x !== null) { b.vx -= (ax - press.x) * 0.16; b.vz -= (az - press.z) * 0.16; } press.x = ax; press.z = az; if (Math.abs(b.sx) + Math.abs(b.sz) > 0.42) for (const l of b.layers.slice(1)) { l.x += b.sx * dt * l.y * 0.8; l.z += b.sz * dt * l.y * 0.8; } } // tez silkitilsa, minora siljiydi
        Y.cat.want = goal().g ? 0 : 1;
      }
    }
    // asboblar joyiga qaytadi
    Y.press.position.lerp(tool || Y.press.home, 1 - Math.exp(-dt * (tool ? 40 : 12)));
    Y.blade.visible = !!blade; if (blade) Y.blade.position.set(blade.x, blade.y - press.q.thick - 0.02, blade.z);
    for (const g of Y.bottles) if (press?.b !== g) { g.position.lerp(g.home, 1 - Math.exp(-dt * 12)); g.rotation.x *= Math.max(0, 1 - dt * 14); }
    grill.forEach((q, i) => {
      if (!q) return;
      q.air = q.air || 0;
      if (press?.q === q && press.mode === "patty" && press.far > 8) return void q.update(dt);
      const [x, z] = Y.slot(i), k = 1 - Math.exp(-dt * 16), o = q.root.position;
      if (q.av || q.air > 0) { q.av -= 9 * dt; q.air += q.av * dt; if (q.air <= 0) { q.air = 0; q.av = 0; sfx("sizzle"); sfx("slap", { vol: 0.4 }); navigator.vibrate?.(12); smoke(i, 4); } }
      o.x += (x - o.x) * k; o.z += (z - o.z) * k; o.y += (GRID.y + q.thick + q.air - o.y) * (q.air > 0 ? 1 : k); q.update(dt);
    });
    for (const b of all) { b.update(dt); if (b === B && !(press?.mode === "burger")) { b.root.position.lerp(v.set(bx, by, bz), 1 - Math.exp(-dt * 14)); } }
    for (const o of drops) { o.v += 12 * dt; o.t += dt; const q = o.m.position; q.y = Math.max(o.y, q.y - o.v * dt); q.z += dt * 0.5; o.m.scale.setScalar(Math.max(0.001, Math.min(1, (0.75 - o.t) * 4))); if (o.t > 0.75) { S.scene.remove(o.m); drops.delete(o); } }
  }
  function cook(dt) {
    if (!C.live()) return jaz.set(0);
    let n = 0;
    grill.forEach((q, i) => {
      if (!q || q.air > 0 || (press?.q === q && press.mode === "patty" && press.far > 8)) return;
      n++; fry(q, dt, gear.hot);
      const [x, z] = Y.slot(i);
      if (q.set && q.cook[q.down] > 0.9 && !q.rang) { q.rang = true; const ok = q.ready; sfx("bell", { vol: 0.5, pitch: ok ? 1.25 : 1 }); C.float(ok ? "✓ Pishdi" : "🔄 Ag'daring!", ...px(x, 0.9, z), "ok"); }
      if (q.high > 1.45 && !q.warned) { q.warned = true; sfx("alarm", { vol: 0.5 }); C.float("Kuyyapti!", ...px(x, 0.9, z), "bad"); }
      if (Math.random() < dt * (0.8 + q.mean * 1.3)) S.puff(x, GRID.y + 0.25, z, { color: q.high > 1.4 ? "#4a403c" : "#ffffff", size: 0.42, a: q.high > 1.4 ? 0.45 : 0.18, up: 1, spread: 0.5 });
      if (Math.random() < dt * 3) S.burst(x, GRID.y + 0.03, z, { n: 1, colors: ["#ffe9a8"], speed: 1.3, up: 1.1, size: 0.02, life: 0.35 });
    });
    jaz.set(Math.min(1, n * 0.32 + (press?.mode === "smash" ? 0.4 : 0)), 1);
  }

  // ───────────── belgilar: har kotlet yonida pishganlik halqasi, chekda keyingi qatlam ─────────────
  const ring = grill.map(() => { const n = C.marks.appendChild(document.createElement("span")); n.className = "kb-ring"; const c = n.appendChild(document.createElement("canvas")); c.width = c.height = 84; return n; });
  const at = (n, [x, y]) => (n.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`);
  function marks() {
    const live = C.live() && !C.panelOn;
    ring.forEach((n, i) => {
      const q = grill[i]; n.classList.toggle("on", !!q && live);
      if (!q) return;
      const o = q.root.position, sm = !q.set; at(n, px(o.x + 0.42, o.y + 0.1, o.z + 0.3));
      n.classList.toggle("rdy", q.ready && q.high < 1.45); n.classList.toggle("hot", q.high >= 1.45);
      const sig = sm ? `s${(q.flat * 40) | 0}` : `${(q.cook[0] * 30) | 0},${(q.cook[1] * 30) | 0},${q.down}`;
      if (n.sig === sig) return;
      n.sig = sig;
      const g = n.firstChild.getContext("2d"), arc = (c, a, b, w = 13) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(42, 42, 30, a, b); g.stroke(); }, text = (t, s = 26) => { g.font = `800 ${s}px Manrope,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(t, 42, 44); };
      g.clearRect(0, 0, 84, 84);
      if (sm) { const z = 0.14 + gear.soft, A = (f) => -PI / 2 + (f / 1.3) * 2 * PI; arc("#ffffff22", 0, 7); arc("#2ee59d66", A(1 - z), A(1 + z)); arc(Math.abs(q.flat - 1) < z ? "#2ee59d" : q.flat > 1 ? "#ff5470" : "#ffd23f", A(0), A(q.flat), 7); text("👇", 30); return; }
      const a = q.cook[1 - q.down], b = q.cook[q.down]; // tepasi va pasti
      arc("#ffffff1c", 0, 7); arc(tone(a), 1.5 * PI - 1.45 * Math.min(1, a + 0.02), 1.5 * PI + 1.45 * Math.min(1, a + 0.02)); arc(tone(b), 0.5 * PI - 1.45 * Math.min(1, b + 0.02), 0.5 * PI + 1.45 * Math.min(1, b + 0.02));
      text(q.high > 1.45 ? "!" : q.ready ? "✓" : b > 0.9 ? "🔄" : Math.min(99, Math.round(b * 100)));
    });
    const q = goal(), n = B ? B.items.length : -1, sent = press?.mode === "burger" ? best()?.[1] : null;
    for (const g of C.guests) {
      if (!g || g.done) continue;
      const mine = g === q.g, s = mine ? `${n}${B?.closed ? "c" : ""}` : "";
      g.tag.classList.toggle("on", mine || g === sent);
      if (g.sig === s) continue;
      g.sig = s; g.tag.querySelectorAll(".bg-st img").forEach((e, i) => { e.className = !mine ? "" : i <= n || B?.closed ? "ok" : i === n + 1 ? "nx" : ""; });
    }
    const m = press?.mode === "ball" || (press?.mode === "patty" && press.far > 8);
    Y.hint.forEach((h, i) => (h.material.opacity += ((m && (!grill[i] || grill[i] === press.q) ? 0.55 + Math.sin(C.clock * 6) * 0.2 : 0) - h.material.opacity) * 0.2));
  }

  /** Yangi o'yinchiga (yoki o'ylanib qolganga) keyingi harakatni ko'rsatadi. */
  function coach(dt) {
    idle += dt;
    const k = task(), fresh = C.hints > 0;
    if (press || k.do === "wait" || idle < (fresh ? 0.9 : 7)) return C.point(null);
    const w = (C.clock * 0.75) % 1, [bx, by, bz] = base(), top = px(bx, by + (B?.h || 0), bz), slot = (i) => px(Y.slot(i)[0], GRID.y + 0.1, Y.slot(i)[1]), tray = (q) => { const b = Y.trays.find((x) => x.k === q); return px(P.x + b.x, 0.2, P.z + b.z); }, pet = px(Y.cat.position.x, 0.6, Y.cat.position.z);
    const go = (a, b, f = 0) => { const e = ease(Math.min(1, w * 1.5)); return [a[0] + (b[0] - a[0]) * e + (w > 0.55 ? Math.sin(C.clock * 13) * f : 0), a[1] + (b[1] - a[1]) * e]; };
    const pt = { ball: () => go(tray("kotlet"), slot(k.i)), smash: () => { const [x, y] = slot(k.i); return [x, y + (w < 0.2 ? -14 : 0)]; }, flip: () => { const [x, y] = slot(k.i); return [x, y - Math.sin(w * PI) * 58]; }, add: () => go(tray(k.k), top), sauce: () => { const b = Y.bottles.find((q) => q.k === k.k); return go(px(P.x + b.home.x, 0.3, P.z + b.home.z), top, 26); }, stack: () => go(slot(k.i), top), serve: () => go(top, px(SEATS[k.g?.i ?? 1], COUNTER.y + 0.4, COUNTER.z)), peel: () => go(top, pet), junk: () => go(k.i === undefined ? top : slot(k.i), pet) }[k.do]();
    C.point(pt); C.tip(k.do === "add" && k.k === "bun" ? (B ? TIPS.lid : TIPS.bun) : k.do === "add" ? `👆 Keyingisi: ${ITEMS[k.k].name.toLowerCase()}` : TIPS[k.do]);
  }

  /** Raqibning ishi: burgeri va plitasi. */
  function mini(g, [items, closed, list]) {
    g.fillStyle = "#2a1c18"; g.fillRect(0, 0, 88, 88); g.fillStyle = "#3b4047"; g.fillRect(4, 4, 80, 24);
    list.forEach((c, i) => { if (c < 0) return; g.fillStyle = c > 1.45 ? "#1c1512" : c > 0.6 ? "#6b3518" : "#c4525a"; g.beginPath(); g.arc(4 + (80 / list.length) * (i + 0.5), 16, 8.5, 0, 7); g.fill(); });
    const col = { kotlet: "#6b3518", pishloq: "#ffbe1c", salat: "#6cc13a", pomidor: "#ee4630", piyoz: "#ead0ea", bodring: "#9fb544", tuxum: "#fffdf6", bekon: "#c25a42", qalampir: "#2f9a2a", avokado: "#b9d468" }, bar = (y, h, c, w = 52, r = 3) => { g.fillStyle = c; g.beginPath(); g.roundRect(44 - w / 2, y - h, w, h, r); g.fill(); };
    if (closed === 2) return;
    let y = 82; bar(y, 8, "#d98a35", 54, 4); y -= 8;
    for (const c of items) { const k = KEYS[parseInt(c, 36)], h = k === "kotlet" ? 7 : ITEMS[k]?.sauce ? 2.5 : 4; if (!k) continue; bar(y, h, col[k] || ITEMS[k].sauce, k === "salat" ? 60 : 54); y -= h; }
    if (closed) { g.fillStyle = "#d98a35"; g.beginPath(); g.ellipse(44, y, 27, 14, 0, PI, 0); g.fill(); }
  }

  const game = {
    ...C.game, C, S, Y, task, grill, LIFT, px, base, get burger() { return B; }, get press() { return press; },
    step() {}, down, move, up(p) { if (press) drop(p); },
    draw(dt) {
      C.tick(dt);
      const live = C.live() || (!own && K.t < 0);
      P.set(C.flat ? 4.25 : 0, 0, C.flat ? -2.35 : 0);
      Y.cat.position.set(C.flat ? 2.1 : -1.5, -0.6 + Y.cat.up * 1.15 + Math.abs(Math.sin(Y.cat.hop * PI * 3)) * 0.16, C.flat ? 0.35 : 2.35);
      Object.assign(S.ins, live ? { top: C.flat ? 46 : 166, bottom: 4, left: C.flat ? 150 : 0 } : C.rest);
      if (live && !(own && !C.day.on)) Object.assign(S.goal, VIEW());
      if (press && (!live || (!own && K.done))) drop0();
      S.aim(dt); work(dt); cook(dt);
      for (const q of Y.trays) { q.up = Math.max(0, q.up - dt * 4); q.pile.scale.setScalar(1 + Math.sin(q.up * PI) * 0.07); }
      Y.update(dt, C.clock);
      marks(); coach(dt);
      K.box.style.setProperty("--pad", `${(C.h - px(0, COUNTER.y, COUNTER.z + 0.42)[1] - 32).toFixed(0)}px`);
      C.paint(dt); S.show(dt);
    },
    destroy() { jaz.stop(); [...all].forEach((b) => b.dispose()); grill.forEach((q) => q?.dispose()); C.game.destroy(); },
  };
  return game;
});
