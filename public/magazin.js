// 🛒 3D Magazin: tovarni skaner ustida dumalatib o'qitasiz, mevani tarozida tortasiz, xaltaga to'g'ri joylaysiz, qaytim yoki karta bilan hisob-kitob qilasiz.
import { run } from "./kit.js";
import { clamp } from "./craft-sim.js";
import { sfx, stream } from "./sfx.js";
import { THREE, studio } from "./craft-3d.js";
import { craft, ease } from "./craft.js";
import { Good, store, pictures, note, COUNTER, SEATS, HALL, TOP, SCAN, BAG, SCALE, DISH, POS } from "./magazin-3d.js";
import { BIZ, GOODS, pack, change, judge, SAYS, GRUMBLE, LABEL } from "./magazin-sim.js";
import { bankOf } from "./shop.js";
export const wallet = (api) => bankOf(BIZ, api);

const LEN = 150, PI = Math.PI, hy = Math.hypot;
const TIPS = { scan: "🔦 Tovarni skaner ustida suring — kod tepaga qarasin", pack: "🛍️ Endi xaltaga soling: og'iri pastga", weigh: "⚖️ Kodi yo'q — tarozi ustiga qo'ying", key: "👇 Tarozidagi nima? Rasmini tanlang", note: "💵 Qaytimni laganchaga torting", back: "↩️ Ko'p bo'ldi — bittasini qaytarib oling", card: "💳 Kartani terminal chizig'idan pastga o'tkazing", give: "🛍️ Xaltani xaridorga bering" };

export const mount = (el, ctx) => run(el, ctx, { dim: 3, hud: false, len: ctx.career ? Infinity : LEN, icon: "🛒", hint: "" }, (K) => {
  const own = !!ctx.career, bank = wallet(ctx.api), up = own ? bank.d.up : {}, gear = own ? BIZ.gear(bank.d) : BIZ.FAIR, sign = !own ? "MAGAZIN" : ctx.names[0] ? `${ctx.names[0]} magazini` : "Mening magazinim";
  const LOBBY = { x: 0, y: 1.75, z: -3, el: 12, w: 6.2, h: 5.4 }, VIEW = () => (C.flat ? { x: 2.5, y: 0.35, z: -0.95, el: 48, w: 9.5, h: 4.6 } : cart?.stage === "pay" ? { x: 0, y: 0.3, z: -0.2, el: 48, w: 4.24, h: 6 } : { x: 0, y: 0.3, z: -0.72, el: 47, w: 4.24, h: 5.4 });
  const S = studio(K, { sky: ["#bfe6d2", "#eef7f2"], env: 0.6, sun: 2, hemi: 1.15, area: 7, cam: LOBBY }), pics = pictures(S, gear.items), Y = store(S, { up, sign });
  const v = new THREE.Vector3(), V = (x, y, z) => new THREE.Vector3(x, y, z), P = Y.prep.position, LIFT = matchMedia("(pointer: coarse)").matches ? 44 : 0, HAND = 0.95, px = (x, y, z) => S.screen(x, y, z), all = new Set();
  let cart = null, press = null, idle = 0, open = 0, beeps = 0, beepT = 0, slide = 0, near = 0;

  const C = craft(K, ctx, {
    S, biz: BIZ, hall: Y.hall, seats: SEATS.map((x) => x / HALL), door: [7.5, -7.5], wait: 170, botTime: [16, 25], parts: LABEL, says: SAYS, grumble: GRUMBLE, say: [undefined, 26],
    card: (o) => `<span class="mg-l">${o.want.map((k) => `<img src="${pics[k]}" alt="${GOODS[k].name}">`).join("")}</span><small>${o.vip ? "⭐ " : ""}${o.card ? "💳" : "💵"} ${o.price * (o.vip ? 2 : 1)} ming</small>`,
    head: (g) => { g.man.head.getWorldPosition(v); return S.screen(v.x, v.y + 0.3, v.z); },
    open: () => Object.assign(S.goal, VIEW()), close: () => { press = null; clear(); Object.assign(S.goal, LOBBY); }, lost: (g) => { if (cart?.g === g) clear(); },
    snap: () => (cart ? [cart.goods.length, cart.goods.filter((q) => q.place === "bag").length, cart.stage === "pay" ? 1 : 0] : [0, 0, 0]),
    botPic: (f, o) => [o.want.length, Math.min(o.want.length, Math.floor((f / 0.75) * (o.want.length + 0.6))), +(f > 0.75)], mini,
  });
  if (!own) { Object.assign(S.goal, VIEW()); Object.assign(S.cam, S.goal); }
  const hum = stream({ f: 260, q: 0.8, vol: 0.12 });

  // ───────────── xarid ─────────────
  const kg = (k) => !!GOODS[k].kg, sum = () => cart.goods.reduce((a, q) => a + (q.done ? GOODS[q.k].unit : 0), 0), scalePos = () => [P.x + SCALE.x, SCALE.y, P.z + SCALE.z - 0.04], dish = () => [P.x + DISH.x, P.z + DISH.z];
  function begin(g) { // xaridor kassaga yetib keldi: tovarlari lentada suriladi
    cart = { g, goods: [], stage: "scan", miss: 0, tries: 0, got: 0, notes: [], paid: false, bag: Y.newBag(), last: null }; cart.bag.position.set(BAG.x, 0.05, BAG.z); slide = 2.7;
    g.o.want.forEach((k, i) => { const q = new Good(S.scene, k), n = Math.ceil(g.o.want.length / 2), c = i % n, r = Math.floor(i / n); all.add(q); q.home.set(0.54 + c * Math.min(0.62, 1.55 / Math.max(1, n - 1)), TOP + q.r * 0.92, SCAN.z + (r ? 0.48 : -0.45)); q.phi = q.spin.rotation.z = kg(k) ? 0 : [1.5, PI, -1.5, 2.4][(i * 7 + k.length) % 4]; q.root.position.copy(q.home).x += slide; q.i = i; cart.goods.push(q); });
    sfx("bell", { vol: 0.35 });
  }
  function clear() { if (!cart) return; for (const q of cart.goods) { all.delete(q); q.dispose(); } S.scene.remove(cart.bag); for (const n of cart.notes) Y.prep.remove(n); if (cart.given) Y.prep.remove(cart.given); Y.card.visible = false; cart = null; press = null; keys(); }
  function scanned(q) {
    q.done = true; beeps = C.clock - beepT < 4 ? beeps + 1 : 0; beepT = C.clock; cart.last = q.k; Y.blink(true);
    sfx("beep", { pitch: 1.5 + Math.min(beeps, 7) * 0.07 }); navigator.vibrate?.(14); const [x, y] = px(SCAN.x, 0.6, SCAN.z - 0.3); C.float(`${GOODS[q.k].name} <b>${GOODS[q.k].unit}</b>`, x, y, "ok");
    if (beeps && beeps % 4 === 3) K.say(`⚡ Bip ×${beeps + 1}!`, "#2ee59d");
  }
  function error(text) { cart.miss++; Y.blink(false); sfx("alarm", { vol: 0.5 }); K.shake = 0.15; C.tip(text); }
  function bagIt(q) {
    if (!q.done) { error(kg(q.k) ? "Avval tarozida torting ⚖️" : "Bu hali skanerdan o'tmadi! 🔦"); q.place = "belt"; return; }
    const n = cart.bag.goods.length, hit = pack(cart.bag.list, q.k, gear.sturdy); q.place = "bag"; cart.bag.goods.push(q); cart.bag.attach(q.root); q.to = V(((n % 2) - 0.5) * 0.42, 0.18 + Math.floor(n / 2) * 0.2, ((n >> 1) % 2 ? 0.16 : -0.16)); q.t = 0; q.ry = (Math.random() - 0.5) * 0.8;
    sfx(GOODS[q.k].w > 2 ? "land" : "plop", { vol: 0.8 }); navigator.vibrate?.(10);
    if (hit.length) { cart.goods.filter((g) => g.place === "bag" && g !== q && GOODS[g.k].soft && !g.bad).forEach((g) => { g.bad = true; }); sfx(hit.some((h) => h.k === "tuxum") ? "crash" : "squish", { vol: 0.8 }); K.shake = 0.2; const [x, y] = px(BAG.x, 0.9, BAG.z); C.float(`💥 ${GOODS[hit[0].k].name} ezildi!`, x, y, "bad"); C.tip("Og'irini pastga, mo'rtini ustiga soling"); }
    if (cart.goods.every((g) => g.place === "bag")) pay();
  }
  function pay() {
    const o = cart.g.o; cart.stage = "pay"; cart.need = o.give - o.price; sfx("cash"); idle = 0;
    const [x, y] = px(P.x + DISH.x, 0.9, P.z - 0.3); C.float(`Jami <b>${o.price}</b> ming`, x, y, "gold");
    const from = V(SEATS[0] - P.x, 0.9, COUNTER.z - P.z);
    if (o.card) { Y.card.visible = true; Y.card.position.copy(from); Y.card.rotation.set(0, 0, PI / 2); } else { cart.given = note(o.give); cart.given.position.copy(from); Y.prep.add(cart.given); }
  }
  function keys() { // tarozi tugmalari
    const q = cart?.goods.find((g) => g.place === "scale" && !g.done);
    if (!q) return C.setHtml(C.bar, "");
    if (!q.keys) { const l = [...gear.items.filter((k) => kg(k) && k !== q.k), ...gear.items.filter((k) => !kg(k))].slice(0, gear.keys - 1); l.splice(Math.floor(Math.random() * (l.length + 1)), 0, q.k); q.keys = l; }
    C.setHtml(C.bar, `<div class="mg-keys">${q.keys.map((k) => `<button data-a="key" data-i="${k}"><img src="${pics[k]}" alt=""><small>${GOODS[k].name}</small></button>`).join("")}</div>`);
  }
  C.acts.key = (k, b) => { const q = cart?.goods.find((g) => g.place === "scale" && !g.done); if (!q) return; if (k !== q.k) { b.disabled = true; return error(`Bu ${GOODS[k].name.toLowerCase()} emas-ku 🤔`); } q.label.visible = true; scanned(q); sfx("pop"); keys(); C.tip(TIPS.pack); };

  /** Hozir eng foydali ish: maslahat beruvchi qo'l va sinov roboti shundan foydalanadi. */
  function task() {
    if (!C.live() || C.panelOn || !cart || slide > 0.3) return { do: "wait" };
    if (cart.stage === "scan") {
      const l = cart.goods.filter((q) => q.place !== "bag"), on = l.find((q) => q.place === "scale"); if (on) return on.done ? { do: "pack", q: on } : { do: "key", k: on.k };
      const q = l.sort((a, b) => !!GOODS[a.k].soft - !!GOODS[b.k].soft || GOODS[b.k].w - GOODS[a.k].w)[0]; return !q ? { do: "wait" } : q.done ? { do: "pack", q } : { do: kg(q.k) ? "weigh" : "scan", q };
    }
    if (cart.g.o.card) return cart.paid ? { do: "give", g: cart.g } : { do: "card" };
    return cart.got === cart.need ? { do: "give", g: cart.g } : cart.got > cart.need ? { do: "back" } : { do: "note", n: change(cart.need - cart.got)[0] };
  }

  // ───────────── qo'l harakati ─────────────
  const prep = (p, y = 0.08, d = 0) => { const q = S.pick(p.px, p.py - d, y); return q && [q[0] - P.x, q[1] - P.z]; };
  function down(p) {
    idle = 0;
    if (!C.live() || C.panelOn || press || !cart) return;
    const g = S.pick(p.px, p.py, TOP + 0.2), t = prep(p), b = S.pick(p.px, p.py, 0.45); if (!g || !t || !b) return;
    if (cart.stage === "scan") {
      const q = cart.goods.filter((x) => x.place !== "bag").map((x) => { const o = x.root.position, w = x.place === "scale" ? S.pick(p.px, p.py, SCALE.y + 0.15) : g; return [hy((w[0] - o.x) * 1.25, w[1] - o.z), x]; }).sort((a, c) => a[0] - c[0])[0];
      if (q && q[0] < 0.46) { press = { mode: "item", q: q[1], t: 0 }; q[1].was = q[1].place; q[1].place = "hand"; keys(); sfx("plop", { vol: 0.6, pitch: 1.15 }); }
      else if (hy(b[0] - BAG.x, b[1] - BAG.z) < 0.6 && cart.bag.goods.length) C.tip("Avval hamma tovarni skanerlang 🔦");
    } else if (cart.g.o.card && !cart.paid && hy(t[0] - DISH.x, t[1] - DISH.z) < 0.6) { press = { mode: "card", t0: 0, z: null }; sfx("pop", { vol: 0.5 }); }
    else if (hy(b[0] - BAG.x, b[1] - BAG.z) < 0.72) {
      if (cart.g.o.card ? !cart.paid : !cart.got && cart.need) C.tip(cart.g.o.card ? TIPS.card : TIPS.note); else { press = { mode: "bag" }; sfx("pop", { vol: 0.5, pitch: 0.8 }); }
    } else if (!cart.g.o.card) {
      const i = cart.notes.map((n, j) => [hy(t[0] - n.position.x, (t[1] - n.position.z) * 0.6), j]).sort((a, c) => a[0] - c[0] || c[1] - a[1])[0], s = Y.drawer.slots.find((q) => Math.abs(t[0] - q.x) < q.w / 2 && Math.abs(t[1] - q.z) < q.d / 2);
      if (s && open > 0.7) { const m = note(s.n); m.position.set(s.x, 0.3, s.z); Y.prep.add(m); s.up = 1; press = { mode: "note", m, n: s.n }; sfx("roll", { vol: 0.5, pitch: 1.5 }); }
      else if (i && i[0] < 0.36) { const [m] = cart.notes.splice(i[1], 1); cart.got -= m.n; press = { mode: "note", m, n: m.n, back: true }; sfx("roll", { vol: 0.5, pitch: 1.3 }); }
    }
    if (press) { C.touched = C.clock; navigator.vibrate?.(8); }
  }
  const move = () => {};
  function drop(p) {
    const { mode, q, m, n, back } = press; press = null;
    if (!cart) { if (m) Y.prep.remove(m); return; }
    if (mode === "item") {
      const o = q.root.position, [sx, , sz] = scalePos(); q.place = "belt";
      if (Math.abs(o.x - BAG.x) < 0.66 && Math.abs(o.z - BAG.z) < 0.72) return bagIt(q);
      if (hy(o.x - sx, o.z - sz) < 0.66) { if (!kg(q.k)) return C.tip("Buning kodi bor — skanerdan o'tkazing 🔦"); q.place = "scale"; q.t = 0; sfx("land", { vol: 0.6 }); keys(); if (!q.done) C.tip(TIPS.key); }
      return;
    }
    if (mode === "note") {
      const o = m.position; if (hy(o.x - DISH.x, (o.z - DISH.z) * 1.2) < 0.86) {
        cart.notes.push(m); cart.got += n; sfx("coin", { vol: 0.7, pitch: 0.9 + cart.notes.length * 0.06 }); navigator.vibrate?.(8);
        if (cart.got === cart.need) { sfx("star", { pitch: 1.3 }); C.float("✓ Qaytim aniq!", ...px(P.x + DISH.x, 0.6, P.z + DISH.z), "ok"); } else if (cart.got > cart.need) { C.tip(TIPS.back); sfx("lose", { vol: 0.3 }); }
      } else { Y.prep.remove(m); if (back) sfx("plop", { vol: 0.4 }); }
      return;
    }
    if (mode === "card") { if (press === null && Y.card.wait) C.tip("Kartani oxirigacha tortib o'tkazing 💳"); Y.card.wait = false; return; }
    if (mode === "bag") { const y = p.py - LIFT; if (y < px(0, COUNTER.y, COUNTER.z + 0.5)[1] && Math.abs(p.px - px(SEATS[0], COUNTER.y, COUNTER.z)[0]) < Math.abs(px(SEATS[1], 0, COUNTER.z)[0] - px(SEATS[0], 0, COUNTER.z)[0]) * 0.8) serve(); }
  }
  async function serve() {
    const c = cart, g = c.g, o = g.o; cart = null; keys(); g.done = true;
    const j = judge({ miss: c.miss, bag: c.bag.list, need: c.need, got: c.got, card: o.card, tries: c.tries }), b = c.bag, a = b.position.clone(), to = V(SEATS[0] + 0.05, COUNTER.y + 0.02, COUNTER.z - 0.02);
    sfx("whoosh", { vol: 0.35 });
    for (const m of [...c.notes, c.given].filter(Boolean)) { const s = m.position.clone(), e = m === c.given ? V(1.65, 0, 2.2) : V(SEATS[0] - P.x, 0.9, COUNTER.z - P.z); C.tween(0.35, (k) => { m.position.lerpVectors(s, e, ease(k)); m.position.y += Math.sin(k * PI) * 0.3; }).then(() => Y.prep.remove(m)); }
    Y.card.visible = false;
    await C.tween(0.28, (k) => { b.position.lerpVectors(a, to, ease(k)); b.position.y += Math.sin(k * PI) * 0.2; b.scale.setScalar(1 - 0.3 * k); });
    sfx("place"); g.man.mood = "wow";
    const p = C.settle(g, j), [x, y] = C.G.head(g);
    C.float(`<b class="kb-st">${"★".repeat(j.stars)}<s>${"★".repeat(5 - j.stars)}</s></b> +${p.sum}`, x + 40, y + 6, p.good ? "ok" : p.bad ? "bad" : "");
    sfx(p.good ? "perfect" : p.bad ? "lose" : "star", { vol: p.bad ? 0.5 : 0.8, pitch: 0.95 + Math.min(C.combo, 6) * 0.06 });
    if (j.stars === 5) for (const c2 of ["#ffd23f", "#2ee59d", "#ffffff"]) S.burst(to.x, to.y + 0.6, to.z, { n: 9, colors: [c2], speed: 2.2, up: 2.6, size: 0.08, life: 0.9 });
    await C.tween(1.1); C.leave(g, p.good ? "wow" : p.bad ? "mad" : "calm"); queue(); // yangi kelgan navbatdan oldinga o'tib ketmasin
    await C.tween(0.35, (k) => b.scale.setScalar(0.7 * (1 - k * 0.999))); S.scene.remove(b); for (const q of c.goods) { all.delete(q); q.dispose(); }
  }

  // ───────────── har kadr ─────────────
  function work(dt) {
    const p = press && K.ptr, e = 1 - Math.exp(-dt * 26), k = 1 - Math.exp(-dt * 13); if (p) C.touched = C.clock;
    if (cart) { const on = C.live() && slide > 0; Y.belt.v = on ? -1.7 * gear.speed : 0; if (on) slide = Math.max(0, slide - dt * 1.7 * gear.speed); hum.set(on ? 1 : 0); } else { Y.belt.v = 0; hum.set(0); }
    if (p && cart) {
      const y = p.py - LIFT, m = press.mode;
      if (m === "item") {
        const q = press.q, o = q.root.position, g = S.pick(p.px, y, TOP + q.r), h = S.pick(p.px, y, HAND); if (g && h) {
          const low = g[0] > SCAN.x - SCAN.w * 0.62 && Math.abs(g[1] - SCAN.z) < 0.95, t = low ? g : h, x0 = o.x; o.lerp(v.set(t[0], low ? TOP + q.r * 0.96 + 0.02 : HAND, t[1]), e);
          if (!kg(q.k) && !q.done) { const dx = o.x - x0; q.phi -= (dx < 0 ? dx : dx * 0.25) / q.r; // chapga surilganda dumalaydi, o'ngga — ozgina: takror surganda kod albatta chiqadi
          const zone = Math.abs(o.x - SCAN.x) < SCAN.w * 0.5 && Math.abs(o.z - SCAN.z) < SCAN.d * 0.55 && low; near = zone ? near + dt : 0; if (zone && Math.abs(q.up) < gear.laser) { scanned(q); q.phi -= q.up; near = 0; C.tip(TIPS.pack); } else if (near > 1.1) { near = -2; C.tip("Yon tomonga dumalating — shtrix-kod tepaga chiqsin"); } }
          else if (kg(q.k) && !q.done && Math.abs(o.x - SCAN.x) < 0.4 && low && !press.told) { press.told = true; C.tip(TIPS.weigh); }
        }
      }
      if (m === "note") { const h = S.pick(p.px, y, 0.6); if (h) press.m.position.lerp(v.set(h[0] - P.x, 0.6, h[1] - P.z), e); }
      if (m === "bag") { const h = S.pick(p.px, y, HAND); if (h) cart.bag.position.lerp(v.set(h[0], HAND * 0.8, h[1]), e); }
      if (m === "card") {
        const h = S.pick(p.px, y, 0.45), c = Y.card, sx = POS.x + 0.245; if (h) {
          const x = h[0] - P.x, z = h[1] - P.z, on = Math.abs(x - sx) < 0.5 && Math.abs(z - POS.z) < 1; c.position.lerp(v.set(on ? sx : x, on ? 0.4 : 0.6, z), on ? Math.min(1, e * 1.5) : e); c.rotation.z += ((on ? 0 : PI / 2) - c.rotation.z) * Math.min(1, dt * 18);
          if (on && c.position.z < POS.z - 0.28) { press.t0 = C.clock; c.wait = true; } // tepadan boshlandi
          if (on && c.wait && press.t0 && c.position.z > POS.z + 0.32) { const t = C.clock - press.t0; c.wait = false; press.t0 = 0; if (t < 1.3) { cart.paid = true; cart.got = cart.need = 0; press = null; Y.blink(true); sfx("beep", { pitch: 1.6 }); sfx("cash"); navigator.vibrate?.(20); C.float("✓ To'landi!", ...px(P.x + POS.x, 0.7, P.z + POS.z), "ok"); C.tween(0.4).then(() => (Y.card.visible = false)); } else { cart.tries++; sfx("lose", { vol: 0.4 }); C.tip("Sekin bo'ldi — bir tekis, tezroq o'tkazing 💳"); } }
        }
      }
    }
    // hamma narsa o'z joyiga qaytadi
    const [sx, sy, sz] = scalePos(), [dx, dz] = [DISH.x, DISH.z];
    for (const q of all) {
      q.update(dt); if (q.bad && q.spin.scale.y > 0.55) q.spin.scale.y = Math.max(0.55, q.spin.scale.y - dt * 4);
      const o = q.root.position;
      if (q.place === "belt") { o.lerp(v.copy(q.home).setX(q.home.x + slide), slide > 0 ? 1 : k); q.root.visible = o.x < 2.5 || !slide; } else if (q.place === "scale") o.lerp(v.set(sx, sy + 0.14, sz), k); else if (q.place === "bag") { q.t = Math.min(1, q.t + dt * 3.6); const s = ease(q.t); o.lerp(q.to, Math.min(1, dt * 14)); o.y += Math.sin(q.t * PI) * 0.06; q.root.scale.setScalar(1 - 0.2 * s); q.root.rotation.y = q.ry * s; }
    }
    if (cart) {
      if (press?.mode !== "bag") cart.bag.position.lerp(v.set(BAG.x, 0.05, BAG.z), k);
      cart.notes.forEach((m, i) => { m.position.lerp(v.set(dx + 0.06 + (i - (cart.notes.length - 1) / 2) * Math.min(0.2, 0.8 / cart.notes.length) + 0.12, 0.09 + i * 0.012, dz + 0.02), k); m.rotation.y = (i - (cart.notes.length - 1) / 2) * -0.1; });
      if (cart.given) { cart.given.position.lerp(v.set(cart.notes.length ? dx - 0.52 : dx, 0.08, dz), k); cart.given.rotation.y += ((cart.notes.length ? 0.25 : 0) - cart.given.rotation.y) * k; }
      if (Y.card.visible && press?.mode !== "card" && !cart.paid) { Y.card.position.lerp(v.set(dx, 0.12, dz), k); Y.card.rotation.z += (PI / 2 - Y.card.rotation.z) * k; }
    }
    open += ((cart?.stage === "pay" && !cart.g.o.card ? 1 : 0) - open) * Math.min(1, dt * 8); Y.drawer.position.set(0, C.flat ? 0.08 : -0.1, (1 - open) * (C.flat ? 2.9 : -1.36)); Y.drawer.visible = open > 0.02; // stol tagidan chiqadi
    const want = cart?.stage === "pay" && !cart.g.o.card && gear.hintPay && cart.got < cart.need ? change(cart.need - cart.got)[0] : 0;
    for (const s of Y.drawer.slots) { s.up = Math.max(0, s.up - dt * 4); s.pile.position.y = 0.05 + Math.sin(s.up * PI) * 0.05 + (s.n === want ? 0.06 + Math.sin(C.clock * 7) * 0.05 : 0); }
    const q = cart?.goods.find((g) => g.place === "scale"), w = q ? (GOODS[q.k].w * 0.62 + (q.i % 3) * 0.24).toFixed(2) : "0.00"; Y.kg.draw(w, (g, W, H) => { g.fillStyle = "#0d1a14"; g.fillRect(0, 0, W, H); g.font = "800 28px monospace"; g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = "#5dff9b"; g.fillText(`${w} kg`, W - 8, H / 2 + 2); });
  }
  function display() { // kassa ekrani
    const o = cart?.g.o, s = cart ? sum() : 0, k = !cart ? "yo'q" : `${cart.stage}${s}${cart.last}${cart.got}${cart.paid}${cart.miss}`;
    Y.screen.draw(k, (g, W, H) => {
      const T = (t, x, y, z, c, a = "left") => { g.font = `800 ${z}px Manrope,sans-serif`; g.textAlign = a; g.textBaseline = "middle"; g.fillStyle = c; g.fillText(t, x, y); };
      g.fillStyle = "#0e1c18"; g.fillRect(0, 0, W, H); g.fillStyle = "#1f9d62"; g.fillRect(0, 0, W, 34); T("KASSA №1", 14, 19, 19, "#fff");
      if (!cart) return T("Xush kelibsiz!", W / 2, 128, 40, "#8affc1", "center");
      T(`${cart.goods.filter((q) => q.done).length}/${cart.goods.length}`, W - 14, 19, 19, "#fff", "right");
      if (cart.stage === "scan") { if (cart.last) { T(GOODS[cart.last].name, 16, 68, 27, "#cfeee0"); T(String(GOODS[cart.last].unit), W - 16, 68, 27, "#cfeee0", "right"); } else T("Skanerlang...", 16, 68, 27, "#6fa88f"); g.fillStyle = "#ffffff22"; g.fillRect(14, 94, W - 28, 3); T("JAMI", 16, 150, 34, "#fff"); T(`${s} ming`, W - 16, 150, 54, "#5dff9b", "right"); if (cart.miss) T(`Xato: ${cart.miss}`, 16, 202, 20, "#ff7b8c"); return; }
      T("JAMI", 16, 62, 26, "#cfeee0"); T(`${o.price}`, W - 16, 62, 30, "#fff", "right");
      if (o.card) { T(cart.paid ? "✓ TO'LANDI" : "💳 KARTA", W / 2, 142, cart.paid ? 50 : 46, cart.paid ? "#5dff9b" : "#ffd23f", "center"); return; }
      T("BERDI", 16, 98, 26, "#cfeee0"); T(`${o.give}`, W - 16, 98, 30, "#fff", "right"); g.fillStyle = "#ffffff22"; g.fillRect(14, 120, W - 28, 3); const d = cart.need - cart.got;
      T("QAYTIM", 16, 160, 32, "#ffd23f"); T(`${cart.need} ming`, W - 16, 160, 44, "#ffd23f", "right"); T(d ? (d > 0 ? `yana ${d} ming` : `${-d} ming ortiq!`) : "✓ aniq", W - 16, 202, 25, d ? (d > 0 ? "#8fd0ff" : "#ff7b8c") : "#5dff9b", "right");
    });
  }

  function marks() {
    for (const g of C.guests) {
      if (!g || g.done) continue;
      const mine = cart?.g === g, s = mine ? cart.goods.map((q) => (q.place === "bag" ? 2 : q.done ? 1 : 0)).join("") : "-"; g.tag.classList.toggle("on", mine);
      if (g.sig !== s) { g.sig = s; g.tag.querySelectorAll(".mg-l img").forEach((im, i) => (im.className = s[i] === "2" ? "ok" : s[i] === "1" ? "nx" : "")); }
    }
  }
  /** Navbat: kassa bo'shasa, keyingi xaridor oldinga suriladi. */
  function queue() {
    for (let i = 0; i < 2; i++) { const g = C.guests[i + 1]; if (C.guests[i] || !g || g.done) continue; C.guests[i] = g; C.guests[i + 1] = null; g.i = i; g.man.tx = SEATS[i] / HALL; g.tag.dataset.i = i; g.tag.style.gridColumn = i + 1; }
    const g = C.guests[0]; if (!cart && g && !g.done && C.live() && Math.abs(g.man.tx - g.man.x) < 0.5) begin(g);
  }

  /** Yangi o'yinchiga (yoki o'ylanib qolganga) keyingi harakatni ko'rsatadi. */
  function coach(dt) {
    idle += dt;
    const k = task(), fresh = C.hints > 0;
    if (press || k.do === "wait" || idle < (fresh ? 0.8 : 6)) return C.point(null);
    const w = (C.clock * 0.7) % 1, o = k.q?.root.position, it = o && px(o.x, o.y, o.z), sc = px(SCAN.x, TOP + 0.2, SCAN.z), bag = px(BAG.x, 0.7, BAG.z), plate = px(P.x + DISH.x, 0.1, P.z + DISH.z), [sx, sy, sz] = scalePos(), slot = (n) => { const s = Y.drawer.slots.find((q) => q.n === n); return px(P.x + s.x, 0.1, P.z + s.z); };
    const go = (a, b, f = 0) => { const e = ease(Math.min(1, w * 1.5)); return [a[0] + (b[0] - a[0]) * e + (w > 0.55 ? Math.sin(C.clock * 11) * f : 0), a[1] + (b[1] - a[1]) * e]; };
    const pt = { scan: () => go(it, sc, 34), pack: () => go(it, bag), weigh: () => go(it, px(sx, sy, sz)), key: () => { const b = C.bar.querySelector(`[data-i=${k.k}]`), r = b?.getBoundingClientRect(), u = C.ui.getBoundingClientRect(); return r ? [r.left - u.left + r.width / 2, r.top - u.top + 14] : null; }, note: () => go(slot(k.n), plate), back: () => go(plate, slot(cart.notes.at(-1)?.n || 1)), card: () => { const e = Math.min(1, w * 1.6), a = px(P.x + POS.x + 0.245, 0.3, P.z + POS.z - 0.6), b = px(P.x + POS.x + 0.245, 0.3, P.z + POS.z + 0.6); return e < 0.5 ? [plate[0] + (a[0] - plate[0]) * e * 2, plate[1] + (a[1] - plate[1]) * e * 2] : [a[0] + (b[0] - a[0]) * (e - 0.5) * 2, a[1] + (b[1] - a[1]) * (e - 0.5) * 2]; }, give: () => go(bag, px(SEATS[0], COUNTER.y + 0.5, COUNTER.z)) }[k.do]();
    C.point(pt); C.tip(k.do === "key" && !fresh ? "" : TIPS[k.do]);
  }

  /** Raqibning ishi: xaltasi va qolgan tovarlari. */
  function mini(g, [n, done, stage]) {
    g.fillStyle = "#12261d"; g.fillRect(0, 0, 88, 88); g.fillStyle = "#2b3138"; g.fillRect(0, 34, 88, 16); const cols = ["#2a7fd6", "#ffc233", "#e5405f", "#8fc63a", "#ff8a3d", "#8a5cf0", "#59c3d6", "#f4f7fa"];
    for (let i = done; i < n; i++) { g.fillStyle = cols[i % 8]; g.beginPath(); g.roundRect(40 + (i - done) * 12, 26, 10, 14, 3); g.fill(); }
    g.fillStyle = "#fffaf0"; g.beginPath(); g.moveTo(4, 44); g.lineTo(34, 44); g.lineTo(31, 80); g.lineTo(7, 80); g.fill(); g.fillStyle = "#1f9d62"; g.fillRect(6, 72, 26, 5); for (let i = 0; i < Math.min(done, 6); i++) { g.fillStyle = cols[i % 8]; g.beginPath(); g.roundRect(7 + (i % 3) * 9, 36 - Math.floor(i / 3) * 8, 8, 12, 2); g.fill(); }
    g.font = "22px sans-serif"; g.textAlign = "center"; g.fillText(stage ? "💵" : "🔦", 62, 74);
  }

  const game = {
    ...C.game, C, S, Y, task, LIFT, px, scalePos, dish, at: { SCAN, BAG, DISH, POS, SEATS }, get open() { return open; }, get cart() { return cart; }, get press() { return press; }, get slide() { return slide; },
    step() {}, down, move, up(p) { if (press) drop(p); },
    draw(dt) {
      queue(); C.tick(dt);
      const live = C.live() || (!own && K.t < 0);
      P.set(C.flat ? 4.78 : 0, 0, C.flat ? -1.5 : 0);
      Object.assign(S.ins, live ? { top: C.flat ? 46 : 150, bottom: 4, left: C.flat ? 150 : 0 } : C.rest);
      if (live && !(own && !C.day.on)) Object.assign(S.goal, VIEW());
      if (press && (!live || (!own && K.done))) { if (press.q) press.q.place = "belt"; if (press.m) Y.prep.remove(press.m); press = null; }
      S.aim(dt); work(dt); display();
      Y.update(dt, C.clock); marks(); coach(dt);
      K.box.style.setProperty("--pad", `${(C.h - px(0, COUNTER.y, COUNTER.z + 0.42)[1] - 32).toFixed(0)}px`);
      C.paint(dt); S.show(dt);
    },
    destroy() { hum.stop(); [...all].forEach((q) => q.dispose()); C.game.destroy(); },
  };
  return game;
});
