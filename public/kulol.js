// 🏺 3D Kulolchilik: loyni charxga qo'yasiz, pedalni tepib aylantirasiz, barmoq bilan shakl berasiz, gul solasiz, sirga botirasiz va xumdonda pishirasiz.
import { run, clamp } from "./kit.js";
import { sfx, stream } from "./sfx.js";
import { THREE, studio } from "./craft-3d.js";
import { craft, ease } from "./craft.js";
import { Pot, room, sketch, motif, icon, COUNTER, KILN, SEATS, HALL } from "./kulol-3d.js";
import { BIZ, SHAPES, PAINT, MOTIF, ROWS, mould, fit, coat, radius, at, judge, SAYS, GRUMBLE, LABEL } from "./kulol-sim.js";
import { bankOf } from "./shop.js";
export const wallet = (api) => bankOf(BIZ, api);

const LEN = 150, BAKE = 9, HOT = 0.55, CRACK = 1.62, PI = Math.PI, TAU = PI * 2, turn = (a) => a - Math.round(a / TAU) * TAU;
const TIPS = { clay: "🟤 Loyni ushlab, charxga qo'ying", kick: "🦶 Pedalni bosib, charxni aylantiring", mould: "🤲 Barmog'ingizni nuqtali chiziq bo'ylab suring", tool: "🎨 Kerakli bo'yoqni tanlang", paint: "🖌️ Aylanayotgan idishga barmoqni bosib turing", stamp: "🌸 Bir tekis oraliqda bosib, gul soling", glaze: "🪣 Idishni sirga botirib turing", fire: "🔥 Endi xumdonga qo'ying", log: "🪵 O'tinni xumdonga tashlang", serve: "😍 Tayyor! Idishni xaridorga bering", junk: "♻️ Bu idish kerak emas — loy uyumiga qaytaring" };
const badge = (o) => { const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = 64; g.fillStyle = PAINT[o.zones[o.motif.z].c].c; g.beginPath(); g.arc(32, 32, 32, 0, 7); g.fill(); motif(g, o.motif.t, 32, 32, 42, 42, PAINT[o.motif.c].c); return c.toDataURL(); };

export const mount = (el, ctx) => run(el, ctx, { dim: 3, hud: false, len: ctx.career ? Infinity : LEN, icon: "🏺", hint: "" }, (K) => {
  const own = !!ctx.career, bank = wallet(ctx.api), up = own ? bank.d.up : {}, gear = own ? BIZ.gear(bank.d) : BIZ.FAIR, sign = !own ? "KULOLCHILIK" : ctx.names[0] ? `${ctx.names[0]} ustaxonasi` : "Mening ustaxonam";
  const LOBBY = { x: 0, y: 1.75, z: -3.6, el: 12, w: 6.2, h: 5.4 }, 
    // umumiy ko'rinish; shakl berish va bezashda kamera pastga tushadi, laganning ichini bezashda — tepaga chiqadi
    VIEW = () => { const k = !pot || press?.pot === pot || stage(pot) === "ok" ? 0 : !pot.flat ? 1 : pot.shaped ? 2 : 0; return { x: 0, w: 4.5 - (C.flat ? 0 : [0.2, 0.25, 0.4][k]), ...[{ y: 0.5, z: -0.85, el: 35, h: C.flat ? 4.7 : 5.2 }, { y: 0.72, z: -0.45, el: 18, h: C.flat ? 3.7 : 4.5 }, { y: 0.2, z: -0.45, el: 52, h: C.flat ? 4.2 : 4.7 }][k] }; };
  const S = studio(K, { sky: ["#cfa877", "#8a5a38"], env: 0.5, sun: 2.3, hemi: 0.95, area: 7, cam: LOBBY }), slots = gear.slots, Y = room(S, { up, sign, slots, motor: gear.motor });
  const v = new THREE.Vector3(), V = (x, y, z) => new THREE.Vector3(x, y, z), kiln = Array(slots).fill(null), all = new Set(), LIFT = matchMedia("(pointer: coarse)").matches ? 46 : 0, pics = new Map();
  let pot = null, vat = null, tool = "qol", btn = {}, spin = gear.motor ? 0.9 : 0, omega = 0, rot = 0, heat = 0.5, press = null, held = null, idle = 0, wish = null, share = 0, beat = 0, checkT = 0, drip = 0;

  const pic = (o) => { if (!pics.has(o)) pics.set(o, icon(o)); return pics.get(o); };
  const C = craft(K, ctx, {
    S, biz: BIZ, len: LEN, hall: Y.hall, seats: SEATS.map((x) => x / HALL), door: [7.5, -7.5], wait: 115, botTime: [24, 34], parts: LABEL, says: SAYS, grumble: GRUMBLE, say: [undefined, 26],
    card: (o) => `<img src="${pic(o)}" alt="${SHAPES[o.shape].name}"><small>${o.vip ? "⭐ " : ""}${o.price * (o.vip ? 2 : 1)} ming</small>`,
    head: (g) => { g.man.head.getWorldPosition(v); return S.screen(v.x, v.y + 0.3, v.z); },
    open: () => { heat = 0.5; Object.assign(S.goal, VIEW()); }, close: () => { press = null; [...all].forEach(toss); Object.assign(S.goal, LOBBY); },
    snap: () => { const p = pot || kiln.find(Boolean); return p ? [C.queue.indexOf(p.o), p.place !== "wheel" ? 3 : p.shaped ? 2 : 1, +(p.done.filter(Boolean).length / p.o.zones.length).toFixed(1)] : 0; },
    botPic: (f, o) => [C.queue.indexOf(o), f < 0.35 ? 1 : f < 0.7 ? 2 : 3, +clamp((f - 0.35) / 0.35, 0, 1).toFixed(1)], mini,
  });
  if (!own) { Object.assign(S.goal, VIEW()); Object.assign(S.cam, S.goal); }
  const hum = stream({ f: 210, q: 0.8, vol: 0.2 }), rub = stream({ f: 820, q: 0.8, vol: 0.3 }), swish = stream({ f: 3100, q: 0.5, vol: 0.16 }), blaze = stream({ f: 430, q: 0.5, vol: 0.26 });
  const px = (x, y, z) => S.screen(x, y, z), wall = (x, y, z) => { const r = S.ray(x, y).ray, t = (z - r.origin.z) / r.direction.z; return [r.origin.x + r.direction.x * t, r.origin.y + r.direction.y * t]; };

  // ───────────── idish: loy uyumidan charxga, sirga, xumdonga va xaridorga ─────────────
  const owner = (p) => C.waiting().find((g) => g.o === p.o), open = () => C.waiting().filter((g) => ![...all].some((p) => p.o === g.o && p.place !== "gone"));
  const stage = (p) => (!p.shaped ? "mould" : p.o.zones.some((z, i) => !p.done[i]) ? "paint" : p.o.motif && p.stamps.length < p.o.motif.n ? "stamp" : "ok");
  function lift(p) { const i = kiln.indexOf(p); if (i >= 0) kiln[i] = null; if (pot === p) { pot = null; tools(); } if (vat === p) vat = null; }
  function toss(p) { lift(p); all.delete(p); p.dispose(); }
  const small = (p) => Math.min(0.5, (Y.aw - 0.02) / Math.max(...p.r));
  function aimAt(g) { pot.o = g.o; pot.flat = !!SHAPES[g.o.shape].flat; pot.shaped = false; pot.blank(); pot.build(); share = 0; tool = "qol"; tools(); }
  function start(g) {
    pot = new Pot(S.scene); all.add(pot); pot.pop = 1; pot.rot = rot; aimAt(g);
    sfx("slap"); navigator.vibrate?.(18);
    S.burst(0, 0.2, 0, { n: 16, colors: ["#b8673c", "#8f4a28", "#d08a5c"], speed: 1.8, up: 1.4, size: 0.07, life: 0.6 });
  }
  const fly = (p, to, size, t) => { const a = p.root.position.clone(), k0 = p.root.scale.x, x0 = p.root.rotation.x, x1 = p.flat ? 1 : 0; return C.tween(t, (k) => { const e = ease(k); p.root.position.lerpVectors(a, to, e); p.root.position.y += Math.sin(k * PI) * 0.4; p.root.scale.setScalar(k0 + (size - k0) * e); p.root.rotation.x = x0 + (x1 - x0) * e; }); };
  function smash(p, x, y, z) { sfx("crash", { vol: 0.7 }); S.burst(x, y + 0.2, z, { n: 26, colors: ["#b8673c", "#f7f2e6", PAINT[p.o.zones[0].c].c], speed: 2.4, up: 2, size: 0.1, life: 0.9 }); }
  async function serve(p, g) {
    lift(p); p.place = "gone"; p.hot = 0; g.done = true;
    const j = judge(p, g.o), to = V(SEATS[g.i], COUNTER.y + (p.flat ? 0.24 : 0), KILN.z - 0.12), k = small(p) * 1.05;
    sfx("whoosh", { vol: 0.35 });
    await fly(p, to, k, 0.28);
    sfx("place", { pitch: 1.3 }); g.man.mood = "wow";
    if (p.crack) { await C.tween(0.35, (q) => (p.root.rotation.z = Math.sin(q * 40) * 0.08)); smash(p, to.x, to.y, to.z); p.root.visible = false; } else await C.tween(0.6, (q) => { p.rot += 0.12; p.root.position.y = to.y + Math.sin(q * PI) * 0.12; });
    const r = C.settle(g, j), [x, y] = C.G.head(g);
    C.float(`<b class="kb-st">${"★".repeat(j.stars)}<s>${"★".repeat(5 - j.stars)}</s></b> +${r.sum}`, x, y + 6, r.good ? "ok" : r.bad ? "bad" : "");
    sfx(r.good ? "perfect" : r.bad ? "lose" : "star", { vol: r.bad ? 0.5 : 0.8, pitch: 0.95 + Math.min(C.combo, 6) * 0.06 });
    if (r.good) { sfx("sparkle"); for (const c of ["#ffd23f", "#7fe3ff", "#ffffff"]) S.burst(to.x, to.y + 0.4, to.z, { n: j.stars === 5 ? 9 : 4, colors: [c], speed: 2, up: 2.4, size: 0.07, life: 0.9 }); }
    await C.tween(1.3);
    if (!p.crack) await fly(p, V(to.x, to.y + 0.3, COUNTER.z - 0.5), k * 0.55, 0.25);
    all.delete(p); p.dispose();
    C.leave(g, r.good ? "wow" : r.bad ? "mad" : "calm");
  }
  function recycle(p) {
    const { x, z } = Y.clay; lift(p); p.place = "gone";
    fly(p, V(x, Y.y0 + 0.4, z), 0.4, 0.2).then(() => { if (p.bake > 0.6) smash(p, x, 0, z); else { sfx("squish"); sfx("slap", { vol: 0.6 }); } all.delete(p); p.dispose(); });
  }
  function kick() {
    if (gear.motor) return;
    spin = Math.min(1, spin + 0.4); Y.pedal.down = 1; sfx("roll"); sfx("whoosh", { vol: 0.18 + spin * 0.14 }); navigator.vibrate?.(14);
    if (spin === 1 && !kick.told) { kick.told = true; C.float("Zo'r tezlik!", ...px(Y.pedal.x, 0.3, Y.pedal.z), "ok"); }
  }

  // ───────────── asboblar: qo'l, shu idishga kerakli bo'yoqlar va naqsh qolipi ─────────────
  function tools() {
    const o = pot?.o, l = o ? [["qol", "🤲", "Shakl"], ...[...new Set(o.zones.map((z) => z.c))].map((k) => [k, `<i style="--c:${PAINT[k].c}"></i>`, PAINT[k].name]), ...(o.motif ? [["naqsh", `<img src="${badge(o)}" alt="">`, MOTIF[o.motif.t].name]] : [])] : [];
    C.bar.innerHTML = o ? `<div class="cr-tools">${l.map(([k, i, n]) => `<button data-a="tool" data-i="${k}" aria-label="${n}"><b>${i}</b><small>${n}</small></button>`).join("")}</div>` : "";
    btn = Object.fromEntries(l.map(([k], i) => [k, C.bar.firstChild.children[i]]));
  }
  C.acts.tool = (k) => {
    idle = 0;
    if (!pot) return;
    if (k === "qol") { if (pot.painted) return C.tip("Bo'yalgan loyning shakli o'zgarmaydi"); pot.shaped = share > 0.97; }
    else if (!pot.shaped) { if (share < 0.55) { sfx("lose", { vol: 0.3 }); return C.tip("Avval idishga shakl bering 🤲"); } formed(false); }
    tool = k; sfx("click"); C.tip("");
  };
  C.acts.guest = (i) => { const g = C.guests[i]; if (!g || g.done || !open().includes(g)) return; sfx("click"); if (pot && !pot.painted) aimAt(g); else wish = g; };
  function formed(full = true) {
    pot.shaped = true; pot.wet = 0.35;
    if (!full) return;
    C.float("✓ Shakli tayyor!", ...px(0, pot.H * 0.6, 0), "ok"); sfx("perfect"); navigator.vibrate?.([15, 30, 15]);
    S.burst(0, pot.H, 0, { n: 14, colors: ["#2ee59d", "#ffffff", "#ffd23f"], speed: 1.6, up: 1.8, size: 0.06, life: 0.8 });
  }

  /** Idishning yuzasidagi nuqta (dunyo o'lchovida): s — balandligi, a — burchagi. */
  const onSkin = (s, a) => { const r = pot.flat ? s * pot.r[ROWS - 1] : at(pot, s * pot.H); return [Math.sin(a) * r, pot.flat ? pot.inner(r) : s * pot.H, Math.cos(a) * r]; };
  const touch = (x, y) => { const r = S.ray(x, y).ray; return pot.hit(r.origin, r.direction); };

  function shape(p, dt) {
    const [x, fy] = wall(p.px, p.py, 0), fx = Math.abs(x), want = pot.o.shape;
    if (!press.grab && fy > -0.2 && ((fy < pot.H + 0.1 && Math.abs(fx - at(pot, fy)) < 0.28) || (fy > pot.H - 0.3 && fy < pot.H + 0.6 && fx < pot.r[ROWS - 1] + 0.3))) press.grab = true;
    if (!press.grab) return;
    if (spin < 0.08) { if (C.clock - (shape.told || -9) > 3) { shape.told = C.clock; C.tip(TIPS.kick); sfx("squeak", { vol: 0.5, pitch: 0.7 }); } return; }
    const y = Math.max(0, fy), was = share, r0 = at(pot, y);
    mould(pot, fx, y, 1 - Math.exp(-dt * (0.8 + spin * 9.5)), want, gear.mag);
    const f = fit(pot, want), d = Math.abs(at(pot, y) - r0); share = f.share; pot.fit = f;
    pot.open = Math.max(pot.open, clamp((share - 0.12) / 0.5, 0, 1)); pot.build();
    { const h = pot.flat ? pot.H * 0.7 : Math.min(y, pot.H * 0.94); Y.grip(at(pot, h), h, C.clock); } press.force = d / Math.max(dt, 0.004);
    drip += dt * (2 + d * 400); if (drip > 1) { drip = 0; for (const q of [-1, 1]) S.burst(q * at(pot, y), y, 0.1, { n: 1, colors: ["#c98256", "#8f4a28"], speed: 1.3, up: 0.8, size: 0.045, life: 0.45, g: 10 }); }
    if (Math.floor(share * 9) > Math.floor(was * 9)) { sfx("plop", { vol: 0.7, pitch: 0.8 + share * 0.7 }); navigator.vibrate?.(8); }
    if (share > 0.97) { press = null; formed(); }
  }
  function paint(p) {
    const h = touch(p.px, p.py), o = pot.o;
    if (!h) { press.a = null; return; }
    const half = gear.brush / (pot.flat ? pot.r[ROWS - 1] : pot.H), a = h.a - pot.rot, a0 = press.a ?? a, d = turn(a - a0), s0 = press.s ?? h.s, n = clamp(Math.ceil(Math.abs(h.s - s0) / half), 1, 8);
    // o'z hoshiyasidan chiqib ketmaydi, begona hoshiyani esa bo'yab qo'yadi
    const away = (z) => Math.max(z.a - h.s, h.s - z.b, 0), Z = o.zones.filter((z) => z.c === tool).sort((x, y) => away(x) - away(y))[0], mine = Z && away(Z) < half * 0.9;
    for (let i = 1; i <= n; i++) { const s = s0 + ((h.s - s0) * i) / n, lo = mine ? Math.max(Z.a, Math.min(s, Z.b) - half) : s - half, hi = mine ? Math.min(Z.b, Math.max(s, Z.a) + half) : s + half; pot.dab(clamp(lo, 0, 1), clamp(hi, 0, 1), a0 + (d * (i - 1)) / n, a0 + (d * i) / n, tool); }
    press.a = a0 + d; press.s = h.s; pot.painted = true; pot.wet = 0;
    const [x, y, z] = onSkin(h.s, h.a), out = pot.flat ? V(x * 0.1, 1, z * 0.1 + 0.4) : V(Math.sin(h.a), 0.35, Math.cos(h.a));
    Y.brush.visible = true; Y.tip.material.color.set(PAINT[tool].c); Y.brush.position.set(x, y, z); Y.brush.lookAt(v.set(x, y, z).add(out)); Y.brush.rotateZ(Math.sin(C.clock * 14) * 0.1);
    if (Math.random() < 0.12) S.burst(x, y, z, { n: 1, colors: [PAINT[tool].c], speed: 0.9, up: 0.5, size: 0.04, life: 0.4, g: 9 });
    if (spin < 0.08 && C.clock - (paint.told || -9) > 3) { paint.told = C.clock; C.tip(TIPS.kick); }
  }
  /** Qaysi hoshiya to'ldi? Oxirgi ozgina joyi o'zi to'ladi. */
  function check() {
    const o = pot.o;
    o.zones.forEach((z, i) => {
      const k = coat(pot.cells, o, i); (pot.cover ||= [])[i] = k;
      if (pot.done[i] && k < 0.86) pot.done[i] = false;
      if (pot.done[i] || k < 0.92) return;
      pot.done[i] = true; if (!pot.stamps.length) pot.dab(z.a, z.b, 0, TAU, z.c);
      const [x, y, q] = onSkin((z.a + z.b) / 2, 0.4); C.float(`✓ ${PAINT[z.c].name}`, ...px(x, y, q), "ok"); sfx("star", { pitch: 1 + pot.done.filter(Boolean).length * 0.12 }); navigator.vibrate?.(14);
      if (stage(pot) !== "paint") { press = null; if (stage(pot) === "ok") finished(); }
    });
  }
  function stamp(p) {
    const h = touch(p.px, p.py), M = pot.o.motif, Z = pot.o.zones[M.z], gap = TAU / M.n;
    if (!h) return;
    if (!pot.done[M.z]) return C.tip("Avval tagini bo'yang 🎨");
    if (omega < 0.3) { C.tip(TIPS.kick); return sfx("squeak", { vol: 0.5, pitch: 0.7 }); }
    const a = h.a - pot.rot; if (!pot.stamps.length) pot.phase = a;
    const q = turn(a - pot.phase) / gap, k = Math.round(q), off = Math.abs(q - k) * 2, id = ((k % M.n) + M.n) % M.n, s = (Z.a + Z.b) / 2;
    if (pot.stamps.some((x) => x.id === id)) { sfx("squeak", { vol: 0.5 }); return C.tip("Bu yerda gul bor — sal kutib bosing"); }
    pot.print(pot.phase + (k + (q - k) * 0.35) * gap, M, s, Z.b - Z.a); pot.stamps.push({ id, s, t: M.t, c: M.c, q: clamp(1.12 - off * 0.5, 0, 1) });
    const [x, y, z] = onSkin(s, h.a), n = pot.stamps.length, nice = off < 0.45;
    sfx("place", { pitch: 1.1 + n * 0.09 }); if (nice) sfx("star", { pitch: 0.95 + n * 0.09, vol: 0.6 }); navigator.vibrate?.(12);
    S.burst(x, y, z, { n: nice ? 7 : 3, colors: [PAINT[M.c].c, "#ffffff"], speed: 1.2, up: 1, size: 0.05, life: 0.5 }); pot.tap = 1;
    if (n === M.n) finished();
  }
  function finished() { press = null; tool = "ol"; C.float("✨ Go'zal! Endi sirga", ...px(0, pot.H * 0.7, 0), "gold"); sfx("sparkle"); }

  // ───────────── barmoq ─────────────
  const near = (p, [x, y], r) => Math.hypot(p.px - x, p.py - y) < r, slotAt = (i) => px(Y.slotX(i), KILN.y + 0.35, KILN.z - 0.2), unit = () => Math.abs(px(1, 0, 0)[0] - px(0, 0, 0)[0]);
  const inKiln = (x, y) => { const [a, b] = wall(x, y, KILN.z); return b > KILN.y - 0.12 && b < COUNTER.y - 0.08 && Math.abs(a) < 2.3 ? a : null; };
  const vacant = (x) => kiln.map((p, i) => [p, i]).filter(([p]) => !p).sort((a, b) => Math.abs(Y.slotX(a[1]) - x) - Math.abs(Y.slotX(b[1]) - x))[0]?.[1] ?? -1;
  function down(p) {
    idle = 0;
    if (!C.live() || C.panelOn || press) return;
    const u = unit(), i = kiln.findIndex((q, k) => q && near(p, slotAt(k), u * 0.55));
    const spotV = px(Y.vat.x, Y.milkY, Y.vat.z), grab = (q, from) => { press = { mode: "pot", pot: q, from }; sfx("clank", { vol: 0.3, pitch: 1.5 }); };
    if (i >= 0) grab(kiln[i], i);
    else if (vat && near(p, spotV, u * 0.7)) grab(vat, "vat");
    else if (!gear.motor && near(p, px(Y.pedal.x, 0, Y.pedal.z), Math.max(40, u * 0.52))) { kick(); press = { mode: "kick" }; }
    else if (near(p, px(Y.logs.x, 0, Y.logs.z), Math.max(38, u * 0.5))) { press = { mode: "log" }; held = new THREE.Mesh(Y.stick, Y.plain); held.position.set(Y.logs.x, 0.3, Y.logs.z); sfx("clank", { vol: 0.35, pitch: 0.5 }); }
    else if (near(p, px(Y.clay.x, 0, Y.clay.z), Math.max(42, u * 0.55))) {
      if (pot) return C.tip("Charx band — avval shu idishni tugating");
      if (!open().length) return C.tip("Hozircha yangi buyurtma yo'q");
      press = { mode: "clay" }; held = new THREE.Mesh(Y.dough, Y.wetMat); held.position.set(Y.clay.x, 0.4, Y.clay.z); sfx("squish");
    } else if (pot) {
      const [x, y] = wall(p.px, p.py, 0);
      if (!touch(p.px, p.py) && (Math.abs(x) > 1.75 || y < -0.6 || y > 2.5)) return;
      const s = stage(pot);
      if (s === "ok" || tool === "ol") { if (Math.abs(x) < 1.5) grab(pot, "wheel"); }
      else if (tool === "qol") { if (pot.shaped) C.tip("🎨 Endi bo'yoq tanlang"); else press = { mode: "mould" }; }
      else if (tool === "naqsh") { stamp(p); press ||= { mode: "tap" }; }
      else press = { mode: "paint" };
    }
    if (held) { held.castShadow = true; S.scene.add(held); }
    if (press) { C.touched = C.clock; navigator.vibrate?.(8); }
  }
  function drop(p) {
    const { mode, pot: q, from } = press; press = null;
    if (held) { S.scene.remove(held); held = null; }
    if (mode !== "pot") return;
    const x = p.px, y = p.py - LIFT, edge = px(0, COUNTER.y, KILN.z)[1], back = () => { if (from === "wheel" && q.glaze > 0 && !vat) { lift(q); vat = q; q.place = "vat"; } };
    if (y < edge) {
      const g = C.waiting().map((c) => [Math.abs(px(SEATS[c.i], COUNTER.y, COUNTER.z)[0] - x), c]).sort((a, b) => a[0] - b[0])[0];
      if (g && g[0] < unit() * 0.75) { if (q.bake < 0.5) { C.tip(q.glaze < 0.9 ? "Bu hali loy! Avval sirlab, pishiring" : "Hali pishmagan! Xumdonga qo'ying 🔥"); sfx("lose", { vol: 0.4 }); return back(); } return serve(q, g[1]); }
    }
    if (near({ px: x, py: p.py }, px(Y.clay.x, 0, Y.clay.z), unit() * 0.75) && (!owner(q) || q.crack || q.bake < 0.5)) return recycle(q);
    const a = inKiln(x, y);
    if (a !== null && typeof from !== "number") {
      const i = vacant(a);
      if (q.glaze < 0.3) { C.tip("Avval sirga botiring 🪣"); sfx("lose", { vol: 0.4 }); } else if (i < 0) C.tip("Xumdonda joy yo'q — pishganini oling"); else {
        lift(q); kiln[i] = q; q.place = "kiln"; sfx("place", { pitch: 0.8 }); sfx("fire", { vol: 0.6 }); navigator.vibrate?.(12);
        S.burst(Y.slotX(i), KILN.y + 0.2, KILN.z, { n: 12, colors: ["#ffb84d", "#ff6a1f", "#ffe08a"], speed: 1.2, up: 1.8, size: 0.05, life: 0.8, g: 3 }); return;
      }
    }
    back();
  }

  function work(dt) {
    const p = press && K.ptr, e = 1 - Math.exp(-dt * 24);
    Y.hands.visible = Y.brush.visible = false;
    const m = press?.mode; let dipping = false;
    if (p) {
      C.touched = C.clock;
      const y = p.py - LIFT;
      if (m === "mould" && pot) shape(p, dt);
      else if (m === "paint" && pot) paint(p);
      else if (m === "clay") {
        const q = S.pick(p.px, y, 0.55); if (q) held.position.lerp(v.set(q[0], 0.6, q[1]), e); held.scale.setScalar(1 + Math.sin(C.clock * 14) * 0.04);
        if (Math.hypot(held.position.x, held.position.z) < 0.6) { S.scene.remove(held); held = null; press = null; const l = open(), g = l.includes(wish) ? wish : l[0]; wish = null; if (g) start(g); }
      } else if (m === "log") {
        const q = S.pick(p.px, y, 0.35); if (q) held.position.lerp(v.set(q[0], 0.4, Math.max(q[1], KILN.z + 0.4)), e); held.rotation.y = Math.sin(C.clock * 5) * 0.2;
        const a = inKiln(p.px, y);
        if (a !== null) { const h = held, i = kiln.map((k, j) => j).sort((c, d) => Math.abs(Y.slotX(c) - a) - Math.abs(Y.slotX(d) - a))[0], from = h.position.clone(), to = V(Y.slotX(i), KILN.y + 0.1, KILN.z - 0.7); held = null; press = null; idle = 0; sfx("whoosh", { vol: 0.3 }); C.tween(0.22, (k) => { h.position.lerpVectors(from, to, k); h.rotation.x = k * 2; }).then(() => { S.scene.remove(h); feed(i); }); }
      } else if (m === "pot") {
        const q = press.pot, r = q.root, k = small(q), [vx, vy] = px(Y.vat.x, Y.milkY, Y.vat.z);
        if (q.bake < 0.3 && typeof press.from !== "number" && Math.hypot(p.px - vx, y - vy) < unit() * 0.62) {
          dipping = true; const was = q.glaze; q.glaze = Math.min(1, q.glaze + dt / 0.8); const full = q.glaze === 1, high = q.flat ? 1.1 : q.H * k;
          r.position.lerp(v.set(Y.vat.x, Y.milkY + (full ? 0.18 : 0.12 - high * q.glaze), Y.vat.z), e * 0.7); if (q.flat) r.rotation.z += (1.35 - r.rotation.z) * e;
          if ((beat += dt) > 0.12 && !full) { beat = 0; sfx("bubble", { pitch: 0.7 + q.glaze * 0.8 }); S.burst(Y.vat.x, Y.milkY, Y.vat.z, { n: 3, colors: ["#ffffff", "#d6f1f2"], speed: 1, up: 1.2, size: 0.06, life: 0.4 }); }
          if (was < 1 && full) { q.seal(); C.float("✓ Sir bosildi", vx, vy - 50, "ok"); sfx("splash"); sfx("star", { pitch: 1.3 }); navigator.vibrate?.(16); }
        } else { const t = S.pick(p.px, y, 0.75); if (t) r.position.lerp(v.set(t[0], 0.75, t[1]), e); }
        r.scale.setScalar(r.scale.x + (k - r.scale.x) * Math.min(1, dt * 14)); r.rotation.x += ((q.flat && !dipping ? 0.9 : 0) - r.rotation.x) * Math.min(1, dt * 10); if (!dipping) r.rotation.z += (Math.sin(C.clock * 7) * 0.05 - r.rotation.z) * e;
      }
    }
    if (pot && m === "paint" && (checkT += dt) > 0.1) { checkT = 0; check(); }
    // charx
    if (gear.motor) spin += (0.9 - spin) * dt; else spin *= Math.exp(-dt / (m === "mould" && press?.grab ? gear.hold * 0.7 : gear.hold));
    if (spin < 0.03) spin = 0;
    omega += ((tool === "naqsh" ? Math.min(spin * 13, 1.75) : spin * 13) - omega) * Math.min(1, dt * 6); rot += omega * dt;
    if (pot && press?.pot !== pot) pot.rot = rot;
    for (const q of all) {
      q.update(dt);
      if (q.place === "gone" || press?.pot === q) continue;
      const k = 1 - Math.exp(-dt * 14), i = kiln.indexOf(q), sm = small(q), r = q.root, lean = q.flat && q !== pot;
      if (q.pop > 0) q.pop = Math.max(0, q.pop - dt * 2.6); if (q.tap > 0) q.tap = Math.max(0, q.tap - dt * 6);
      const s = r.scale.y / (q.sy || 1), t = s + ((q === pot ? 1 : sm) - s) * k; q.sy = 1 - Math.sin((q.pop || 0) * PI * 2.5) * 0.24 * (q.pop || 0) - (q.tap || 0) * 0.02; r.scale.set(t * (2 - q.sy), t * q.sy, t * (2 - q.sy));
      r.position.lerp(i >= 0 ? v.set(Y.slotX(i), KILN.y + (lean ? 0.36 : 0.03), KILN.z - 0.42) : q === vat ? v.set(Y.vat.x, Y.milkY - 0.08, Y.vat.z) : v.set(press?.grab ? Math.sin(rot) * 0.012 : 0, 0, 0), k);
      r.rotation.x += ((lean ? 1 : 0) - r.rotation.x) * k; r.rotation.z *= 1 - k;
    }
    hum.set(clamp(omega / 13, 0, 1) * (pot ? 1 : 0.5), 0.6 + spin * 0.6); rub.set(m === "mould" && press?.grab ? clamp(0.25 + (press.force || 0) * 0.5, 0, 1) : 0, 0.8 + spin * 0.4); swish.set(m === "paint" && Y.brush.visible ? 0.5 + spin * 0.4 : 0);
  }
  function feed(i) {
    const was = heat; heat = Math.min(1.6, heat + 0.42); sfx("fire"); navigator.vibrate?.(14);
    S.burst(Y.slotX(i), KILN.y + 0.25, KILN.z + 0.05, { n: 18, colors: ["#ffb84d", "#ff6a1f", "#ffe08a"], speed: 1.5, up: 2.2, size: 0.05, life: 0.9, g: 3 });
    if (was < HOT && heat >= HOT) C.float("🔥 Olov yondi!", ...slotAt(i), "ok"); if (was < 1.3 && heat >= 1.3) C.float("Juda qizib ketdi!", ...slotAt(i), "bad");
  }
  function cook(dt) {
    if (!C.live()) return blaze.set(0);
    heat += (0.22 - heat) * dt / gear.cool;
    blaze.set(clamp(heat * 0.7, 0, 1), 0.8 + heat * 0.3);
    kiln.forEach((p, i) => {
      if (!p) return;
      const was = p.bake; p.bake += (dt * heat * (heat > 1.3 ? 1.3 : 1) * (p.bake > 1 ? 0.55 : 1)) / BAKE; p.hot = clamp(heat * 0.55, 0, 0.8) * clamp(p.bake * 2.5, 0, 1);
      if (press?.pot === p) return;
      if (was < 0.95 && p.bake >= 0.95) { sfx("bell", { vol: 0.6 }); C.float("✓ Pishdi", ...slotAt(i), "ok"); navigator.vibrate?.(14); }
      if (was < 1.42 && p.bake >= 1.42) { sfx("alarm", { vol: 0.5 }); C.float("Yorilyapti!", ...slotAt(i), "bad"); }
      if (!p.crack && p.bake >= CRACK) { p.crack = 1; sfx("crash", { vol: 0.4 }); navigator.vibrate?.(30); }
      if (Math.random() < dt * 0.8) S.puff(Y.slotX(i), KILN.y + KILN.h - 0.1, KILN.z + 0.12, { size: 0.35, a: 0.16, up: 0.8, color: p.bake > 1.4 ? "#4a403c" : "#ffffff" });
    });
  }

  // ───────────── hozir nima qilish kerak: ko'rsatuvchi qo'l va sinov roboti shundan foydalanadi ─────────────
  function task() {
    if (!C.live() || C.panelOn) return { do: "wait" };
    const i = kiln.findIndex((p) => p && !p.crack && p.bake >= 0.95 && owner(p)), full = !kiln.includes(null), bad = kiln.findIndex((p) => p && (p.crack || (full && !owner(p))));
    if (i >= 0) return { do: "serve", i, g: owner(kiln[i]) };
    if (bad >= 0) return { do: "junk", i: bad };
    if (heat < HOT && (kiln.some(Boolean) || vat)) return { do: "log" };
    if (vat) return vat.glaze < 1 ? { do: "glaze", p: vat } : full ? { do: "wait" } : { do: "fire", i: vacant(0) };
    if (pot) {
      const s = stage(pot), o = pot.o, z = o.zones.findIndex((q, k) => !pot.done[k]), k = s === "mould" ? "qol" : s === "paint" ? o.zones[z].c : "naqsh";
      if (pot.painted && !owner(pot)) return { do: "junk", p: pot };
      if (s === "ok") return { do: "glaze", p: pot, i: vacant(0) };
      if (tool !== k) return { do: "tool", k };
      if (spin < (s === "stamp" ? 0.14 : 0.3)) return { do: "kick" };
      return s === "paint" ? { do: "paint", z } : { do: s };
    }
    return open().length ? { do: "clay" } : { do: "wait" };
  }

  // ───────────── belgilar ─────────────
  const span = (cls, text = "") => C.marks.appendChild(Object.assign(document.createElement("span"), { className: cls, textContent: text })), dial = kiln.map(() => span("kb-dial kl-pot")), gauge = span("kb-dial", "🔥"), speed = span("kb-dial", "🦶"), chips = Array.from({ length: 4 }, () => span("kl-chip"));
  const put = (n, [x, y]) => (n.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`), ring = (n, k, c) => { n.style.setProperty("--k", clamp(k, 0, 1).toFixed(3)); n.style.setProperty("--c", c); };
  function marks() {
    const live = C.live() && !C.panelOn, s = pot && stage(pot);
    dial.forEach((n, i) => {
      const p = kiln[i]; n.classList.toggle("on", !!p && live); if (!p) return;
      put(n, px(Y.slotX(i), KILN.y + KILN.h + 0.08, KILN.z + 0.12)); ring(n, p.bake / 0.95, p.bake < 0.95 ? "#ffb52e" : p.bake < 1.42 ? "#2ee59d" : "#ff5470");
      const t = p.bake >= 1.42 ? "!" : p.bake >= 0.95 ? "✓" : `${Math.round((p.bake / 0.95) * 100)}`; if (n.textContent !== t) n.textContent = t;
      n.classList.toggle("rdy", p.bake >= 0.95 && p.bake < 1.42); n.classList.toggle("hot", p.bake >= 1.42);
    });
    gauge.classList.toggle("on", live); put(gauge, px(-2.02, KILN.y + KILN.h - 0.12, KILN.z + 0.1)); ring(gauge, heat / 1.6, heat < HOT ? "#5fb8ff" : heat < 1.3 ? "#2ee59d" : "#ff5470"); gauge.classList.toggle("low", heat < HOT && kiln.some(Boolean));
    speed.classList.toggle("on", live && !gear.motor); put(speed, px(Y.pedal.x + 0.02, 0.42, Y.pedal.z - 0.35)); ring(speed, spin, spin < 0.3 ? "#ff5470" : "#2ee59d"); speed.classList.toggle("low", !!pot && s !== "ok" && spin < 0.3);
    chips.forEach((n, i) => {
      const z = pot?.o.zones[i], on = live && !!z && s === "paint" && tool !== "qol"; n.classList.toggle("on", on); if (!on) return;
      const m = (z.a + z.b) / 2, [x, y, q] = onSkin(m, PI / 2); put(n, px(x + (pot.flat ? 0 : 0.2), y, q)); n.style.background = PAINT[z.c].c; n.style.color = PAINT[z.c].light ? "#12131a" : "#fff"; n.textContent = pot.done[i] ? "✓" : ""; n.classList.toggle("need", !pot.done[i] && z.c === tool);
    });
    for (const k in btn) { const o = pot.o, l = o.zones.map((z, i) => [z, i]).filter(([z]) => z.c === k), v1 = k === "qol" ? (pot.shaped ? 1 : share) : k === "naqsh" ? pot.stamps.length / o.motif.n : l.reduce((a, [, i]) => a + (pot.done[i] ? 1 : pot.cover?.[i] || 0), 0) / l.length; btn[k].style.setProperty("--k", v1.toFixed(3)); btn[k].classList.toggle("ok", v1 > 0.999); btn[k].classList.toggle("on", tool === k); }
    const mine = press?.pot ? press.pot.o : pot?.o; for (const g of C.guests) if (g) g.tag.classList.toggle("on", !g.done && (mine ? g.o === mine : g === wish));
    const carry = press?.pot && press.pot.glaze > 0.3 && press.pot.bake < 0.3; Y.hint.forEach((n, i) => (n.material.opacity += ((carry && !kiln[i] ? 0.35 + Math.sin(C.clock * 6) * 0.15 : 0) - n.material.opacity) * 0.2));
    Y.ghost.visible = !!pot && !pot.shaped && live; if (Y.ghost.visible) Y.ghost.draw(pot.o.shape, (pot.fit?.shape === pot.o.shape && pot.fit.ok) || fit(pot, pot.o.shape).ok, Math.abs(pot.H - SHAPES[pot.o.shape].H) < 0.09, C.clock);
  }
  function coach(dt) {
    idle += dt;
    const k = task(), fresh = C.hints > 0;
    for (const n in btn) btn[n].classList.toggle("call", !press && k.do === "tool" && k.k === n);
    if (press || k.do === "wait" || idle < (fresh ? 0.8 : 7)) return C.point(null);
    const w = (C.clock * 0.7) % 1, go = (...l) => { const q = Math.min(0.999, w * 1.25) * (l.length - 1), i = Math.floor(q), e = ease(q - i); return [l[i][0] + (l[i + 1][0] - l[i][0]) * e, l[i][1] + (l[i + 1][1] - l[i][1]) * e]; }, tap = ([x, y]) => [x, y + Math.abs(Math.sin(C.clock * 5)) * 12];
    const clay = px(Y.clay.x, 0, Y.clay.z), hub = px(0, 0.35, 0), dip = px(Y.vat.x, Y.milkY, Y.vat.z), wheel = () => px(0, pot.H * 0.5, 0);
    const at1 = { clay: () => go(clay, hub), kick: () => tap(px(Y.pedal.x, 0, Y.pedal.z)), mould: () => { const y = Math.min(1, w * 1.3) * SHAPES[pot.o.shape].H; return px(radius(pot.o.shape, y), y, 0); }, tool: () => { const r = btn[k.k].getBoundingClientRect(), b = K.box.getBoundingClientRect(); return tap([r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]); },
      paint: () => { const z = pot.o.zones[k.z], [x, y] = px(...onSkin((z.a + z.b) / 2, 0.35)); return [x + Math.sin(C.clock * 4) * 6, y]; }, stamp: () => { const z = pot.o.zones[pot.o.motif.z]; return tap(px(...onSkin((z.a + z.b) / 2, 0))); }, glaze: () => (k.p === vat ? tap(dip) : go(wheel(), dip, dip)), fire: () => go(dip, slotAt(k.i)), log: () => go(px(Y.logs.x, 0, Y.logs.z), slotAt(0)), serve: () => go(slotAt(k.i), px(SEATS[k.g.i], COUNTER.y + 0.5, COUNTER.z)), junk: () => go(k.p ? wheel() : slotAt(k.i), clay) }[k.do]();
    C.point(at1); C.tip(k.do === "tool" && k.k === "naqsh" ? "🌸 Gul qolipini tanlang" : k.do === "tool" && k.k === "qol" ? "🤲 Qo'lni tanlang" : TIPS[k.do]);
  }

  /** Raqibning charxidagi idish. */
  function mini(g, [i, s, k]) {
    const o = C.queue[i]; g.fillStyle = "#4a2d1c"; g.fillRect(0, 0, 88, 88); g.fillStyle = "#8f98a3"; g.beginPath(); g.ellipse(44, 74, 36, 9, 0, 0, 7); g.fill();
    if (o) sketch(g, o, 44, 42, 62, s === 1 ? 0 : s === 2 ? Math.min(0.99, k) : 1);
    if (s === 3) { g.font = "20px sans-serif"; g.textAlign = "center"; g.fillText("🔥", 74, 20); }
  }

  const game = {
    ...C.game, C, S, Y, task, onSkin, px, trace: (e) => { const { H } = SHAPES[pot.o.shape]; return px(radius(pot.o.shape, e * H), e * H, 0); }, LIFT, kiln, wall, slotAt, get pot() { return pot; }, get vat() { return vat; }, get tool() { return tool; }, get spin() { return spin; }, set spin(q) { spin = q; }, get omega() { return omega; }, get heat() { return heat; }, set heat(q) { heat = q; }, get share() { return share; }, get press() { return press; }, get rot() { return rot; }, start,
    step() {}, down, move() {}, up(p) { if (press) drop(p); },
    draw(dt) {
      C.tick(dt);
      const live = C.live() || (!own && K.t < 0);
      Object.assign(S.ins, live ? { top: C.flat ? 46 : 150, bottom: C.flat ? 4 : 88, left: C.flat ? 150 : 0, right: C.flat ? 190 : 0 } : { top: 60, bottom: 14, left: 0, right: 0 });
      if (live && !(own && !C.day.on)) Object.assign(S.goal, VIEW());
      if (press && (!live || (!own && K.done))) { if (held) S.scene.remove(held); held = null; press = null; }
      if (pot && !pot.painted && !owner(pot) && !press && open().length) aimAt(open()[0]); // egasi ketgan bo'lsa — navbatdagisi uchun
      S.aim(dt); work(dt); cook(dt); Y.update(dt, C.clock, heat, rot); marks(); coach(dt);
      C.bar.style.visibility = live && !C.panelOn ? "" : "hidden"; K.box.style.setProperty("--pad", `${(C.h - px(0, COUNTER.y, KILN.z)[1] - 4).toFixed(0)}px`);
      C.paint(dt); S.show(dt);
    },
    destroy() { for (const q of [hum, rub, swish, blaze]) q.stop(); [...all].forEach((p) => p.dispose()); C.game.destroy(); },
  };
  return game;
});
