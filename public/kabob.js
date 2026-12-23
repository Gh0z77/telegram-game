// 🔥 3D Shashlikxona: go'shtni sixga terasiz, tuz sepasiz, cho'g'ni yelpiysiz, sixni aylantirib pishirasiz va mijozning qo'liga berasiz.
import { run, clamp } from "./kit.js";
import { sfx, stream } from "./sfx.js";
import { THREE, studio } from "./craft-3d.js";
import { craft, ease, any } from "./craft.js";
import { Six, yard, pictures, GRILL, COUNTER, SEATS, HALL } from "./kabob-3d.js";
import { BIZ, ITEMS, SECT, MAX, bake, match, judge, SAYS, GRUMBLE, LABEL } from "./kabob-sim.js";
import { bankOf } from "./shop.js";
export const wallet = (api) => bankOf(BIZ, api);

const LEN = 150, COOK = 11, HAND = 1, PI = Math.PI, KEYS = Object.keys(ITEMS), HOT = 0.72; // HOT — cho'g' bundan pasaysa yelpish kerak
const TIPS = { add: "👆 Masalliqni ushlab, sixga torting", salt: "🧂 Tuzdonni sixning ustida silkiting", grill: "🍢 Sixni mangalga qo'ying", fan: "🪭 Yelpig'ichni cho'g' ustida tez-tez silkiting", turn: "👈👉 Sixni yonga surib aylantiring", serve: "😋 Tayyor! Sixni mijozga olib boring", douse: "💦 Olov chiqdi! Ustiga bosing", junk: "🐱 Bu sixni mushukka bering" };
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * clamp(k, 0, 1))), rgb = (c) => `rgb(${c})`;
/** Pishganlik rangi: pushti → sariq → yashil → qora. */
const tone = (c) => rgb(c < 0.55 ? mix([255, 128, 146], [255, 181, 46], c / 0.55) : c < 0.85 ? mix([255, 181, 46], [46, 229, 157], (c - 0.55) / 0.3) : c < 1.32 ? [46, 229, 157] : mix([232, 108, 30], [38, 22, 18], (c - 1.32) / 0.25));

export const mount = (el, ctx) => run(el, ctx, { dim: 3, hud: false, len: ctx.career ? Infinity : LEN, icon: "🍢", hint: "" }, (K) => {
  const own = !!ctx.career, bank = wallet(ctx.api), up = own ? bank.d.up : {}, gear = own ? BIZ.gear(bank.d) : BIZ.FAIR, sign = !own ? "SHASHLIK" : ctx.names[0] ? `${ctx.names[0]} kabobi` : "Mening kabobxonam";
  const LOBBY = { x: 0, y: 1.9, z: -3, el: 13, w: 6.2, h: 5.6 }, VIEW = () => (C.flat ? { x: 2.02, y: 0.45, z: -1.55, el: 47, w: 8.6, h: 4.5 } : { x: 0, y: 0.35, z: -0.68, el: 49, w: 4.25, h: 5.5 });
  const S = studio(K, { sky: ["#31508f", "#f0a066"], env: 0.42, sun: 2.4, hemi: 0.95, area: 7, cam: LOBBY }), pics = pictures(S, gear.items), Y = yard(S, { up, sign, slots: gear.slots, items: gear.items });
  const v = new THREE.Vector3(), V = (x, y, z) => new THREE.Vector3(x, y, z), slots = gear.slots, grill = Array(slots).fill(null), flare = Array(slots).fill(0), all = new Set(), LIFT = matchMedia("(pointer: coarse)").matches ? 46 : 0;
  let board = null, heat = 0.55, press = null, held = null, idle = 0, waves = 0, stroke = 0;

  const card = (o) => `<span class="kb-six">${o.want.map((k) => `<img src="${pics[k]}" alt="${ITEMS[k].name}">`).join("")}</span><small>${o.vip ? "⭐ " : ""}${o.price * (o.vip ? 2 : 1)} ming</small>`;
  const C = craft(K, ctx, {
    S, biz: BIZ, len: LEN, hall: Y.hall, seats: SEATS.map((x) => x / HALL), door: [7.5, -7.5], wait: 78, botTime: [14, 21], parts: LABEL, says: SAYS, grumble: GRUMBLE, say: [undefined, 26], card,
    head: (g) => { g.man.head.getWorldPosition(v); return S.screen(v.x, v.y + 0.3, v.z); },
    open: () => { heat = 0.55; fresh(); Object.assign(S.goal, VIEW()); }, close: () => { press = null; [...all].forEach(toss); Object.assign(S.goal, LOBBY); },
    snap: () => [+heat.toFixed(1), grill.map((s) => (s ? [s.items.map((k) => KEYS.indexOf(k)).join(""), +s.mean.toFixed(1)] : 0))],
    botPic: (f, o) => [0.9, [[o.want.map((k) => KEYS.indexOf(k)).join(""), +(f * 1.1).toFixed(1)], ["010", +((f * 1.1 + 0.5) % 1.1).toFixed(1)], 0]], mini,
  });
  if (!own) { Object.assign(S.goal, VIEW()); Object.assign(S.cam, S.goal); }
  const jaz = stream({ f: 4300, q: 0.5, vol: 0.2 }), blaze = stream({ f: 620, q: 0.5, vol: 0.35 });

  // ───────────── six: taxtadan mangalga, mangaldan mijozga ─────────────
  function fresh() { if (board) return; board = new Six(S.scene); all.add(board); board.root.position.set(Y.prep.position.x + Y.board.x - 4, 0.3, Y.prep.position.z + Y.board.z); }
  function toss(s) { all.delete(s); if (board === s) board = null; const i = grill.indexOf(s); if (i >= 0) grill[i] = null; s.dispose(); }
  const lift = (s) => { const i = grill.indexOf(s); if (i >= 0) grill[i] = null; if (board === s) board = null; };
  const free = (x) => grill.map((s, i) => [s, i]).filter(([s]) => !s).sort((a, b) => Math.abs(Y.slotX(a[1]) - x) - Math.abs(Y.slotX(b[1]) - x))[0]?.[1] ?? -1;
  function lay(s, i) {
    lift(s); grill[i] = s; s.place = "grill"; fresh();
    const x = Y.slotX(i);
    sfx("clank", { vol: 0.7, pitch: 0.9 + Math.random() * 0.3 }); sfx("sizzle"); navigator.vibrate?.(12);
    S.burst(x, GRILL.y, GRILL.z, { n: 14, colors: ["#ffb84d", "#ff6a1f", "#ffe08a"], speed: 1.1, up: 2.2, size: 0.05, life: 0.9, g: 3 });
    for (let k = 0; k < 4; k++) S.puff(x, GRILL.y + 0.2, GRILL.z + (k - 1.5) * 0.4, { size: 0.5, a: 0.3, up: 1 });
  }
  const back = (s, from) => { if (from === "board") { lift(s); board = s; s.place = "board"; } }; // mangaldagi six joyida turibdi: qo'ldan qo'yilsa o'zi qaytadi
  /** Sixni yeb bo'lish: bo'laklar bittadan yo'qoladi. */
  async function eat(s, x, y, z, gap = 0.15) {
    for (let i = s.parts.length - 1; i >= 0; i--) { const p = s.parts[i]; await C.tween(gap, (k) => p.scale.setScalar(1 - k * 0.999)); p.visible = false; sfx("munch", { vol: 0.6 }); S.burst(x, y, z, { n: 5, colors: [ITEMS[p.k].done, ITEMS[p.k].raw, "#ffe2b0"], speed: 1.3, up: 1.4, size: 0.06, life: 0.5 }); }
  }
  const fly = (s, to, ry, rz, size, t) => { const a = s.root.position.clone(), r = s.root.rotation, y0 = r.y, z0 = r.z, k0 = s.root.scale.x; return C.tween(t, (k) => { const e = ease(k); s.root.position.lerpVectors(a, to, e); s.root.position.y += Math.sin(k * PI) * 0.35; r.y = y0 + (ry - y0) * e; r.z = z0 + (rz - z0) * e; s.root.scale.setScalar(k0 + (size - k0) * e); }); };
  async function serve(s, g) {
    lift(s); fresh(); s.place = "gone"; g.done = true;
    const j = judge(s, g.o), h = 1.6 * HALL, at = V(SEATS[g.i], COUNTER.y + h, COUNTER.z - 0.08);
    sfx("whoosh", { vol: 0.35 });
    await fly(s, at, 0, 0.12, 0.62, 0.24);
    Object.assign(g.man, { act: "eat", mood: "chew", look: 0 });
    await eat(s, at.x, at.y, at.z + 0.2);
    const p = C.settle(g, j), [x, y] = C.G.head(g);
    C.float(`<b class="kb-st">${"★".repeat(j.stars)}<s>${"★".repeat(5 - j.stars)}</s></b> +${p.sum}`, x, y + 6, p.good ? "ok" : p.bad ? "bad" : "");
    sfx(p.good ? "perfect" : p.bad ? "lose" : "star", { vol: p.bad ? 0.5 : 0.8, pitch: 0.95 + Math.min(C.combo, 6) * 0.06 });
    if (j.stars === 5) for (const c of ["#ffd23f", "#ff7a2f", "#ffffff"]) S.burst(at.x, at.y + 0.3, at.z, { n: 9, colors: [c], speed: 2.2, up: 2.6, size: 0.08, life: 0.9 });
    all.delete(s); s.dispose();
    await C.tween(1.5);
    C.leave(g, p.good ? "wow" : p.bad ? "mad" : "calm");
  }
  async function feed(s) {
    lift(s); s.place = "gone"; Y.cat.want = 1; fresh();
    const c = Y.cat.position;
    await fly(s, V(c.x + 0.1, 0.62, c.z + 0.42), 0, 0.1, 0.6, 0.22);
    sfx("meow"); Y.cat.hop = 1;
    await eat(s, c.x, 0.65, c.z + 0.5, 0.09);
    C.float(any(["🐱 Miyov! Rahmat!", "🐱 Mazali ekan!", "🐱 Yana bormi?"]), ...S.screen(c.x, 1.2, c.z), "");
    all.delete(s); s.dispose();
    await C.tween(0.9);
    if (!press?.six) Y.cat.want = 0;
  }
  async function douse(i) {
    const x = Y.slotX(i), b = Y.bottle;
    flare[i] = 0; heat = Math.max(0.4, heat - 0.05); sfx("splash"); sfx("sizzle"); navigator.vibrate?.(16);
    S.burst(x, 1, GRILL.z + 0.4, { n: 22, colors: ["#bfe8ff", "#6fc4ff", "#ffffff"], speed: 1.6, up: 0.6, size: 0.07, life: 0.5, g: 12 });
    for (let k = 0; k < 7; k++) S.puff(x, GRILL.y + 0.25, GRILL.z + (k - 3) * 0.25, { size: 0.75, a: 0.5, up: 1.5, spread: 0.4, life: 1.1 });
    b.visible = true;
    await C.tween(0.38, (k) => { b.position.set(x + 0.4, 1.25, GRILL.z + 0.6); b.rotation.set(-0.5, 0, 0.7 + ease(Math.min(1, k * 3)) * 1.3); b.scale.setScalar(k < 0.8 ? 1 : (1 - k) * 5); });
    b.visible = false;
  }

  // ───────────── kimga nima kerak ─────────────
  const starts = (have, want) => have.length <= want.length && have.every((k, i) => k === want[i]), rev = (l) => [...l].reverse();
  const like = (s, g) => (s && g ? match(s.items, g.o.want) : 0);
  /** Mangaldagi sixlar egalaridan tashqari kutayotganlar: taxtadagi six shulardan biriga terilyapti. */
  function open() { const l = C.waiting(); for (const s of grill) { const i = s ? l.findIndex((g) => like(s, g) === 1) : -1; if (i >= 0) l.splice(i, 1); } return l; }
  /** Taxtadagi six uchun mijoz va keyingi bo'lak. */
  function goal() {
    const l = open(), have = board?.items || [], full = l.find((g) => like(board, g) === 1);
    if (full) return { g: full, next: null };
    for (const g of l) { const w = starts(have, g.o.want) ? g.o.want : starts(have, rev(g.o.want)) ? rev(g.o.want) : null; if (w) return { g, next: w[have.length] }; }
    return { g: null, next: null };
  }
  const guestFor = (s) => C.waiting().map((g) => [like(s, g), g]).sort((a, b) => b[0] - a[0])[0];
  const lost = (s) => s.items.length > 0 && (s.mean > 1.42 || (guestFor(s)?.[0] || 0) < 0.99); // egasi yo'q yoki kuygan
  const needTurn = (s) => s.cook[s.down] > 0.42 && s.cook[s.down] > s.cook[(s.down + SECT / 2) % SECT] + 0.28 && s.low < 0.92;
  /** Hozir eng foydali ish: maslahat beruvchi qo'l va sinov roboti shundan foydalanadi. */
  function task() {
    if (!C.live() || C.panelOn) return { do: "wait" };
    const f = flare.findIndex((q) => q > 0), hot = (q) => (q ? q.mean : -1);
    if (f >= 0) return { do: "douse", i: f };
    const order = grill.map((s, i) => i).filter((i) => grill[i]).sort((a, b) => hot(grill[b]) - hot(grill[a]));
    for (const i of order) { const s = grill[i], [m, g] = guestFor(s) || [0]; if (s.ready && m === 1) return { do: "serve", i, g }; }
    for (const i of order) if (needTurn(grill[i])) return { do: "turn", i };
    if (heat < HOT && (order.length || (board?.items.length && board.salt > 0.4))) return { do: "fan" };
    const q = goal(), i = free(0);
    if (board?.items.length && !q.next && q.g) return board.salt < 0.42 ? { do: "salt" } : i >= 0 ? { do: "grill", i } : { do: "wait" };
    if (q.next) return { do: "add", k: q.next };
    if (board?.items.length && !q.g && C.waiting().length) return { do: "junk", s: board };
    const j = order.find((x) => lost(grill[x]) && grill[x].mean > 1.42);
    return j !== undefined ? { do: "junk", s: grill[j], i: j } : heat < 0.9 && order.length ? { do: "fan" } : { do: "wait" };
  }

  // ───────────── qo'l harakati ─────────────
  const px = (x, y, z) => S.screen(x, y, z), slotW = Math.abs(Y.slotX(1) - Y.slotX(0));
  const prep = (p, y = 0.15, d = 0) => { const q = S.pick(p.px, p.py - d, y); return q && [q[0] - Y.prep.position.x, q[1] - Y.prep.position.z]; };
  function down(p) {
    idle = 0;
    if (!C.live() || C.panelOn || press) return;
    const g = S.pick(p.px, p.py, GRILL.y), t = prep(p);
    if (!g || !t) return;
    const i = grill.reduce((b, s, k) => (Math.abs(Y.slotX(k) - g[0]) < Math.abs(Y.slotX(b) - g[0]) ? k : b), 0), on = Math.abs(Y.slotX(i) - g[0]) < slotW * 0.55 && Math.abs(g[1] - GRILL.z - 0.25) < 1.3;
    if (on && flare[i] > 0) { idle = 0; C.touched = C.clock; return douse(i); }
    if (on && grill[i]) { press = { mode: "roll", six: grill[i], i, x: p.px, x0: p.px, y0: p.py }; return; }
    const near = (o, r) => Math.hypot(t[0] - o.home.x, t[1] - o.home.z) < r;
    if (near(Y.shaker, 0.32)) press = { mode: "salt", x: p.px, y: p.py };
    else if (near(Y.fan, 0.44)) press = { mode: "fan" };
    else {
      const q = Y.trays.find((b) => Math.abs(t[0] - b.x) < b.w / 2 && Math.abs(t[1] - b.z) < b.d / 2);
      if (q) {
        if (board?.items.length >= MAX) { C.tip("Six to'ldi — mangalga qo'ying 🔥"); return sfx("lose", { vol: 0.3 }); }
        press = { mode: "piece", k: q.k }; q.up = 1; sfx("plop", { vol: 0.8, pitch: 1.1 });
        held = new THREE.Mesh(q.pile.geometry, q.pile.material); held.castShadow = true; held.position.set(q.x + Y.prep.position.x, 0.5, q.z + Y.prep.position.z); S.scene.add(held);
      } else if (board && Math.abs(t[1] - Y.board.z) < 0.5 && Math.abs(t[0] - Y.board.x) < 1.8) press = { mode: "six", six: board, from: "board" };
    }
    if (press) { C.touched = C.clock; navigator.vibrate?.(8); }
  }
  function move(p) {
    if (press?.mode !== "roll") return;
    const s = press.six, dx = p.px - press.x0, dy = p.py - press.y0;
    if (Math.abs(dy) > 26 && Math.abs(dy) > Math.abs(dx) * 0.5) { // yuqoriga (qiya bo'lsa ham) tortsa — qo'lga oladi, yonga sursa — aylantiradi
      press = { mode: "six", six: s, from: press.i }; sfx("clank", { vol: 0.4, pitch: 1.3 }); return; }
    const d = p.px - press.x; press.x = p.px; s.rot += d * 0.0262; idle = 0;
    stroke += Math.abs(d); if (stroke > 46) { stroke = 0; sfx("roll", { vol: 0.5 }); }
  }
  function drop(p) {
    const { mode, six: s, from } = press; press = null;
    if (held) { S.scene.remove(held); held = null; }
    if (mode !== "six") return;
    Y.cat.want = 0;
    const y = p.py - LIFT, x = p.px, [cx, cy] = px(Y.cat.position.x, 0.5, Y.cat.position.z), edge = px(0, COUNTER.y, COUNTER.z + 0.5)[1];
    if (s.items.length && lost(s) && Math.hypot(x - cx, p.py - cy) < 100) return feed(s);
    if (y < edge && s.items.length) {
      const g = C.waiting().map((q) => [Math.abs(px(SEATS[q.i], COUNTER.y, COUNTER.z)[0] - x), q]).sort((a, b) => a[0] - b[0])[0];
      if (g && g[0] < Math.abs(px(SEATS[1], COUNTER.y, COUNTER.z)[0] - px(SEATS[0], COUNTER.y, COUNTER.z)[0]) * 0.75) { if (s.mean < 0.3) { C.tip("Bu hali xom! Avval cho'g'da pishiring 🔥"); sfx("lose", { vol: 0.4 }); return back(s, from); } return serve(s, g[1]); }
    }
    const q = S.pick(x, y, GRILL.y);
    if (q && q[1] < GRILL.z + GRILL.d / 2 + 0.55 && y > edge - 30) {
      const i = from !== "board" && Math.abs(Y.slotX(from) - q[0]) < slotW * 0.6 ? from : free(q[0]);
      if (!s.items.length) C.tip(TIPS.add); else if (i < 0) C.tip("Mangalda joy yo'q — bittasini bering"); else return lay(s, i);
    }
    back(s, from);
  }

  function work(dt) {
    const p = press && K.ptr, e = 1 - Math.exp(-dt * 26);
    let fanning = false, salting = false;
    if (p) {
      C.touched = C.clock;
      const y = p.py - LIFT;
      if (press.mode === "piece") {
        const q = S.pick(p.px, y, 0.55), t = prep(p, 0.12, LIFT);
        if (q) held.position.lerp(v.set(q[0], 0.55, q[1]), e); held.rotation.set(C.clock * 2, 0, Math.sin(C.clock * 9) * 0.2);
        if (board && t && t[1] < Y.board.z + 0.36 && t[1] > Y.board.z - 1.1) {
          held.updateMatrixWorld();
          if (board.add(press.k, board.spin.worldToLocal(held.position.clone()))) { sfx("pop", { vol: 0.8 }); const n = board.items.length; setTimeout(() => sfx("place", { pitch: 0.95 + n * 0.12 }), 190); navigator.vibrate?.(12); }
          S.scene.remove(held); held = null; press = null; idle = 0;
          const o = goal(); if (!o.g && C.waiting().length) C.tip("Bunaqa six so'ralmagan 🤔"); else if (o.g && !o.next) { sfx("star", { pitch: 1.25 }); C.float("✓ Terildi", ...px(Y.prep.position.x + Y.board.x, 0.4, Y.prep.position.z + Y.board.z), "ok"); }
        }
      } else if (press.mode === "six") {
        const s = press.six, q = S.pick(p.px, y, HAND);
        if (q) { const over = q[1] < GRILL.z + 1.5 && q[1] > COUNTER.z + 0.9; s.root.position.lerp(v.set(q[0], HAND, q[1]), e); s.root.rotation.y += ((over ? PI / 2 : 0) - s.root.rotation.y) * Math.min(1, dt * 12); s.root.rotation.z = Math.sin(C.clock * 7) * 0.04; }
        Y.cat.want = s.items.length && lost(s) ? 1 : 0;
      } else if (press.mode === "salt") {
        const q = S.pick(p.px, y, 0.8), g = Y.shaker, d = Math.hypot(p.px - press.x, p.py - press.y) * (4.25 / Math.min(C.w, 620)); press.x = p.px; press.y = p.py; salting = true;
        if (q) {
          g.position.lerp(v.set(q[0] - Y.prep.position.x, 0.8, q[1] - Y.prep.position.z), e); g.rotation.set(0, 0, 2.6 + Math.sin(C.clock * 30) * Math.min(0.3, d * 2));
          const i = grill.findIndex((s, k) => s && Math.abs(Y.slotX(k) - q[0]) < slotW * 0.5 && Math.abs(q[1] - GRILL.z) < 1.1), t = i >= 0 ? grill[i] : board && Math.abs(q[1] - Y.prep.position.z - Y.board.z) < 0.6 ? board : null;
          if (d > 0.004) {
            S.burst(q[0], 0.72, q[1], { n: 2, colors: ["#ffffff", "#f2f6fb"], speed: 0.35, up: -0.9, size: 0.035, life: 0.5, g: 7 });
            stroke += d; if (stroke > 0.7) { stroke = 0; sfx("sprinkle", { vol: 0.9 }); }
            if (t?.items.length) { const was = t.salt; t.salt = Math.min(1.6, t.salt + d * 0.1 * C.gear.salt); if (was < 0.5 && t.salt >= 0.5) { sfx("star", { pitch: 1.35 }); C.float("✓ Tuzi joyida", p.px, y - 40, "ok"); navigator.vibrate?.(12); } if (was < 0.92 && t.salt >= 0.92) { C.float("Sho'r bo'ldi!", p.px, y - 40, "bad"); sfx("lose", { vol: 0.4 }); } }
          }
          press.on = t;
        }
      } else if (press.mode === "fan") {
        const q = S.pick(p.px, y, 1.15), g = Y.fan; fanning = true;
        if (q) {
          const x0 = g.position.x; g.position.lerp(v.set(q[0] - Y.prep.position.x, 1.15, q[1] - Y.prep.position.z), 1 - Math.exp(-dt * 40));
          const vx = (g.position.x - x0) / Math.max(dt, 0.004), gz = g.position.z + Y.prep.position.z, over = Math.abs(gz - GRILL.z) < 1.5 && Math.abs(g.position.x + Y.prep.position.x) < 2.6;
          g.rotation.set(0.5, 0, clamp(-vx * 0.09, -0.8, 0.8));
          if (over && Math.abs(vx) > 1.2) {
            const was = heat; heat = Math.min(1.75, heat + Math.min(14, Math.abs(vx)) * dt * 0.085 * C.gear.blow);
            if (Math.sign(vx) !== waves) { waves = Math.sign(vx); sfx("whoosh", { vol: 0.35 }); S.burst(q[0], GRILL.y, GRILL.z + (Math.random() - 0.5), { n: 5, colors: ["#ffb84d", "#ff6a1f", "#ffe08a"], speed: 0.9, up: 2.6, size: 0.045, life: 1, g: 1 }); }
            if (was < 1 && heat >= 1) { C.float("🔥 Cho'g' qizidi!", ...px(0, GRILL.y, GRILL.z), "ok"); sfx("fire"); }
            if (was < 1.45 && heat >= 1.45) C.float("Juda qizib ketdi!", ...px(0, GRILL.y, GRILL.z), "bad");
          }
        }
      }
    }
    // tuzdon va yelpig'ich joyiga qaytadi
    for (const [g, on] of [[Y.shaker, salting], [Y.fan, fanning]]) if (!on) { g.position.lerp(g.home, 1 - Math.exp(-dt * 12)); const r = g.rotation, k = Math.min(1, dt * 12); r.x += (0 - r.x) * k; r.y += ((g === Y.fan ? -0.5 : 0) - r.y) * k; r.z += (0 - r.z) * k; }
    for (const s of all) {
      s.update(dt);
      if (s.place === "gone" || (press?.mode === "six" && press.six === s)) continue;
      const i = grill.indexOf(s), k = 1 - Math.exp(-dt * 15);
      s.root.position.lerp(i >= 0 ? v.set(Y.slotX(i), GRILL.y + 0.04, GRILL.z - 0.02) : v.set(Y.prep.position.x + Y.board.x + 0.12, 0.31, Y.prep.position.z + Y.board.z), k);
      s.root.rotation.y += ((i >= 0 ? PI / 2 : 0) - s.root.rotation.y) * k; s.root.rotation.z *= 1 - k;
    }
  }

  // ───────────── cho'g' va pishish ─────────────
  function cook(dt) {
    if (!C.live()) return jaz.set(0), blaze.set(0);
    heat += (0.3 - heat) * dt / C.gear.cool;
    let n = 0, f = 0;
    grill.forEach((s, i) => {
      if (flare[i] > 0) flare[i] = Math.max(0, flare[i] - dt);
      if (!s) return void (flare[i] = 0);
      n++;
      bake(s.cook, dt, COOK, s.rot, heat, C.gear.even);
      if (flare[i] > 0) { f++; bake(s.cook, dt, 4.6, s.rot, 1, 0.42); }
      const fat = s.items.reduce((a, k) => a + ({ dumba: 2.2, lula: 1.3, gosht: 1, tovuq: 0.6 }[k] || 0), 0) / s.items.length;
      if (!flare[i] && C.served > 0 && s.mean > 0.25 && Math.random() < dt * 0.075 * Math.max(0, heat - 0.62) * fat) { flare[i] = 5.5; sfx("fire"); C.float("🔥 Olov chiqdi!", ...px(Y.slotX(i), 1.2, GRILL.z), "bad"); navigator.vibrate?.([20, 40, 20]); }
      if (s.ready && !s.rang) { s.rang = true; sfx("bell", { vol: 0.6 }); C.float("✓ Pishdi", ...px(Y.slotX(i), 0.9, GRILL.z + 0.4), "ok"); }
      if (s.high > 1.46 && !s.warned) { s.warned = true; sfx("alarm", { vol: 0.5 }); C.float("Kuyyapti!", ...px(Y.slotX(i), 0.9, GRILL.z + 0.4), "bad"); }
      if (Math.random() < dt * (0.7 + s.mean * 1.4)) S.puff(Y.slotX(i), GRILL.y + 0.2, GRILL.z + (Math.random() - 0.5) * 1.2, { color: s.high > 1.4 ? "#4a403c" : "#ffffff", size: 0.4, a: s.high > 1.4 ? 0.45 : 0.17, up: 1.1, spread: 0.2, life: 1.5 });
      if (Math.random() < dt * 1.3 * heat) S.burst(Y.slotX(i), GRILL.y - 0.05, GRILL.z + (Math.random() - 0.5) * 1.4, { n: 2, colors: ["#ffb84d", "#ff6a1f"], speed: 0.5, up: 1.6, size: 0.035, life: 0.7, g: 2 });
    });
    jaz.set(Math.min(1, n * 0.3 * (0.4 + heat * 0.6)), 0.9 + heat * 0.2); blaze.set(Math.min(1, f * 0.7));
    Y.flames.forEach((m, i) => { const k = m.material.uniforms.k, to = flare[i] > 0 ? Math.min(1.25, 0.6 + (5.5 - flare[i]) * 0.5) : 0; k.value += (to - k.value) * Math.min(1, dt * 7); m.visible = k.value > 0.03; m.scale.set(1, 0.6 + k.value * 0.5, 1); });
  }

  // ───────────── belgilar: har six ustida pishganlik halqasi, cho'g' kuchi, tuz ─────────────
  const ring = grill.map(() => { const n = C.marks.appendChild(document.createElement("span")); n.className = "kb-ring"; const c = n.appendChild(document.createElement("canvas")); c.width = c.height = 84; return n; });
  const gauge = C.marks.appendChild(Object.assign(document.createElement("span"), { className: "kb-dial", textContent: "🔥" })), pinch = C.marks.appendChild(Object.assign(document.createElement("span"), { className: "kb-dial", textContent: "🧂" }));
  const at = (n, [x, y]) => (n.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`); // transform emas: belgi silkinganda joyidan ketib qolmasin
  function marks() {
    const live = C.live() && !C.panelOn;
    ring.forEach((n, i) => {
      const s = grill[i];
      n.classList.toggle("on", !!s && live);
      if (!s) return;
      at(n, px(Y.slotX(i), GRILL.y, GRILL.z + GRILL.d / 2 + 0.36));
      n.classList.toggle("rdy", s.ready && s.high < 1.4); n.classList.toggle("hot", s.high >= 1.4 || flare[i] > 0);
      const sig = `${[...s.cook].map((c) => (c * 16) | 0)}${(s.spin.rotation.x * 12) | 0}${s.ready}${s.high > 1.42}`;
      if (n.sig === sig) return;
      n.sig = sig;
      const g = n.firstChild.getContext("2d");
      g.clearRect(0, 0, 84, 84); g.lineWidth = 13; g.lineCap = "butt";
      for (let k = 0; k < SECT; k++) { const a = -((k / SECT) * 2 * PI - s.spin.rotation.x); g.strokeStyle = tone(s.cook[k]); g.beginPath(); g.arc(42, 42, 30, a - 0.36, a + 0.36); g.stroke(); }
      g.font = "800 26px Manrope,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(s.high > 1.42 ? "!" : s.ready ? "✓" : `${Math.min(99, Math.round(s.mean * 100))}`, 42, 44);
    });
    gauge.classList.toggle("on", live); at(gauge, px(-GRILL.w / 2 + 0.1, GRILL.y, GRILL.z + GRILL.d / 2 + 0.36));
    gauge.style.setProperty("--k", (heat / 1.75).toFixed(3)); gauge.style.setProperty("--c", heat < HOT ? "#5fb8ff" : heat < 1.4 ? "#2ee59d" : "#ff5470"); gauge.classList.toggle("low", heat < HOT && grill.some(Boolean));
    const t = press?.mode === "salt" ? press.on || board : board?.items.length && (board.salt > 0 || !goal().next) ? board : null;
    pinch.classList.toggle("on", live && !!t?.items.length && t.place !== "gone");
    if (t?.items.length) { at(pinch, t.place === "grill" ? px(t.root.position.x, 0.9, GRILL.z - 0.7) : px(Y.prep.position.x + Y.board.x + 1.55, 0.3, Y.prep.position.z + Y.board.z)); pinch.style.setProperty("--k", Math.min(1, t.salt).toFixed(3)); pinch.style.setProperty("--c", t.salt < 0.42 ? "#ffb52e" : t.salt < 0.84 ? "#2ee59d" : "#ff5470"); }
    // qaysi mijozga: chek yonadi
    const s = press?.mode === "six" ? press.six : null, mine = s ? null : goal().g;
    for (const g of C.guests) if (g) g.tag.classList.toggle("on", !g.done && (s ? s.mean > 0.3 && like(s, g) === 1 : g === mine && !!board?.items.length));
    const carry = s && s.items.length && s.mean < 0.9;
    Y.hint.forEach((m, i) => (m.material.opacity += ((carry && !grill[i] ? 0.2 + Math.sin(C.clock * 6) * 0.07 : 0) - m.material.opacity) * 0.2));
  }

  /** Yangi o'yinchiga (yoki o'ylanib qolganga) keyingi harakatni ko'rsatadi. */
  function coach(dt) {
    idle += dt;
    const k = task(), fresh = C.hints > 0;
    if (press || k.do === "wait" || idle < (fresh ? 0.9 : 7)) return C.point(null);
    const P = Y.prep.position, w = (C.clock * 0.75) % 1, home = (o) => px(P.x + o.home.x, 0.2, P.z + o.home.z), bd = px(P.x + Y.board.x, 0.2, P.z + Y.board.z), slot = (i) => px(Y.slotX(i), GRILL.y, GRILL.z + 0.2), tray = (q) => { const b = Y.trays.find((x) => x.k === q); return px(P.x + b.x, 0.3, P.z + b.z); };
    const go = (a, b, f = [0, 0]) => { const e = ease(Math.min(1, w * 1.5)); return [a[0] + (b[0] - a[0]) * e + (w > 0.55 ? Math.sin(C.clock * 13) * f[0] : 0), a[1] + (b[1] - a[1]) * e + (w > 0.55 ? Math.sin(C.clock * 13) * f[1] : 0)]; }, sin = Math.sin(C.clock * 4);
    const q = { add: () => go(tray(k.k), bd), salt: () => go(home(Y.shaker), bd, [26, 8]), grill: () => go(bd, slot(k.i)), fan: () => go(home(Y.fan), slot(Math.floor(slots / 2)), [58, 0]), turn: () => { const [x, y] = slot(k.i); return [x + sin * 42, y]; }, serve: () => go(slot(k.i), px(SEATS[k.g.i], COUNTER.y + 0.4, COUNTER.z)), douse: () => { const [x, y] = slot(k.i); return [x, y + Math.abs(sin) * 12]; }, junk: () => go(k.s === board ? bd : slot(k.i), px(Y.cat.position.x, 0.6, Y.cat.position.z)) }[k.do]();
    C.point(q); C.tip(TIPS[k.do]);
  }

  /** Raqibning mangali: cho'g'i va sixlari. */
  function mini(g, [h, list]) {
    g.fillStyle = "#3a231a"; g.fillRect(0, 0, 88, 88); g.fillStyle = "#1d1614"; g.fillRect(4, 14, 80, 58); g.fillStyle = `rgba(255,${90 + h * 50},30,${0.25 + h * 0.4})`; g.fillRect(7, 17, 74, 52);
    const n = Math.max(3, list.length);
    list.forEach((s, i) => {
      if (!s) return;
      const x = 7 + (74 / n) * (i + 0.5); g.fillStyle = "#cfd6de"; g.fillRect(x - 1, 8, 2, 72);
      [...s[0]].forEach((c, k) => { const it = ITEMS[KEYS[c]]; if (!it) return; g.fillStyle = s[1] > 1.4 ? "#1c1512" : s[1] > 0.6 ? it.done : it.raw; g.beginPath(); g.ellipse(x, 64 - k * 11, Math.min(9, 30 / n + 1), 5.5, 0, 0, 7); g.fill(); });
    });
  }

  const game = {
    ...C.game, C, S, Y, task, lay, grill, flare, LIFT, get board() { return board; }, get heat() { return heat; }, set heat(q) { heat = q; }, get press() { return press; }, slotW, px,
    step() {}, down, move, up(p) { if (press) drop(p); },
    draw(dt) {
      C.tick(dt);
      const live = C.live() || (!own && K.t < 0), P = Y.prep.position;
      P.set(C.flat ? 4.1 : 0, 0, C.flat ? -2.3 : 0);
      Y.cat.position.set(C.flat ? 1.95 : -1.4, -0.6 + Y.cat.up * 1.15 + Math.abs(Math.sin(Y.cat.hop * PI * 3)) * 0.16, C.flat ? 0.3 : 2.3);
      Object.assign(S.ins, live ? { top: C.flat ? 46 : 148, bottom: 4, left: C.flat ? 150 : 0 } : { top: 60, bottom: 14, left: 0 });
      Y.melon.visible = !C.flat;
      if (live && !(own && !C.day.on)) { Object.assign(S.goal, VIEW()); if (!own) fresh(); }
      if (press && (!live || (!own && K.done))) { if (press.mode === "six") back(press.six, press.from); if (held) S.scene.remove(held); held = null; press = null; Y.cat.want = 0; }
      S.aim(dt); work(dt); cook(dt);
      for (const q of Y.trays) { q.up = Math.max(0, q.up - dt * 4); q.pile.scale.setScalar(1 + Math.sin(q.up * PI) * 0.07); }
      Y.update(dt, C.clock, heat);
      marks(); coach(dt);
      K.box.style.setProperty("--pad", `${(C.h - px(0, COUNTER.y, COUNTER.z + 0.42)[1] - 32).toFixed(0)}px`);
      C.paint(dt); S.show(dt);
    },
    destroy() { jaz.stop(); blaze.stop(); [...all].forEach((s) => s.mat.dispose()); C.game.destroy(); },
  };
  return game;
});
