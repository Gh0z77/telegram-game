// 🍚 3D Oshxona: o'choqqa o'tin tashlaysiz, zirvak qovurasiz, sabzi to'g'raysiz, suv quyasiz, guruch yoyib damlaysiz va laganga suzib mijozga berasiz.
import { run } from "./kit.js";
import { clamp } from "./craft-sim.js";
import { sfx, stream } from "./sfx.js";
import { THREE, studio, cyl, VC, fuse } from "./craft-3d.js";
import { craft, ease, any } from "./craft.js";
import { Stew, Bed, Plate, choyxona, pictures, topMesh, lev, rim, KZ, COUNTER, SEATS, HALL } from "./osh-3d.js";
import { BIZ, TOPS, STEPS, FRY, STEAM, HOT, step, fresh, quality, judge, SAYS, GRUMBLE, LABEL } from "./osh-sim.js";
import { bankOf } from "./shop.js";
export const wallet = (api) => bankOf(BIZ, api);

const LEN = 180, PI = Math.PI, hy = Math.hypot, KEYS = Object.keys(TOPS), NAME = { gosht: "Go'sht", piyoz: "Piyoz", sabzi: "Sabzi" };
const TIPS = { carrot: "🥕 Sabzini taxtaga qo'ying", cut: "🔪 Pichoqni sabzi bo'ylab yurgizing", stir: "🥄 Kapgir bilan aylantirib turing — kuymasin", level: "🥄 Guruchni kapgir bilan tekislang", lid: "🫕 Qopqoqni yoping", unlid: "🫕 Osh damlandi! Qopqoqni oling", serve: "🍽️ Laganni mijozga bering", junk: "🐱 Yaroqsizini mushukka bering", scoop: "🥄 Qozondan laganga suzing" };

export const mount = (el, ctx) => run(el, ctx, { dim: 3, hud: false, len: ctx.career ? Infinity : LEN, icon: "🍚", hint: "" }, (K) => {
  const own = !!ctx.career, bank = wallet(ctx.api), up = own ? bank.d.up : {}, gear = own ? BIZ.gear(bank.d) : BIZ.FAIR, sign = !own ? "OSHXONA" : ctx.names[0] ? `${ctx.names[0]} oshxonasi` : "Mening oshxonam";
  const LOBBY = { x: 0, y: 1.85, z: -3, el: 12, w: 6.2, h: 5.6 }, VIEW = () => (C.flat ? { x: 2.1, y: 0.4, z: -1.35, el: 47, w: 8.7, h: 4.7 } : { x: 0, y: 0.3, z: -0.36, el: 47, w: 4.24, h: 6.1 });
  const S = studio(K, { sky: ["#4f8fd6", "#f3dcae"], env: 0.5, sun: 2.3, hemi: 1, area: 7, cam: LOBBY, puffs: 44 }), pics = pictures(S, gear.items), Y = choyxona(S, { up, sign, items: gear.items });
  const v = new THREE.Vector3(), V = (x, y, z) => new THREE.Vector3(x, y, z), LIFT = matchMedia("(pointer: coarse)").matches ? 44 : 0, HAND = 1.25, P = Y.prep.position, px = (x, y, z) => S.screen(x, y, z);
  const stew = new Stew(S.scene), bed = new Bed(S.scene), all = new Set();
  let pot = fresh(gear.size), plate = null, heat = 0.25, T = 0.1, lidOn = false, press = null, held = null, idle = 0, stroke = 0, beat = 0, tool = null;

  const card = (o) => `<img class="os-l" src="${pics[`osh${o.n}`]}" alt="${o.n} kapgir osh"><b class="os-n">×${o.n}</b><span>${o.top.map((k) => `<img src="${pics[k]}" alt="${TOPS[k].name}">`).join("")}</span><small>${o.vip ? "⭐ " : ""}${o.price * (o.vip ? 2 : 1)} ming</small>`;
  const C = craft(K, ctx, {
    S, biz: BIZ, hall: Y.hall, seats: SEATS.map((x) => x / HALL), door: [7.5, -7.5], wait: 230, botTime: [12, 20], botFirst: 60, parts: LABEL, says: SAYS, grumble: GRUMBLE, say: [undefined, 26], card,
    head: (g) => { g.man.head.getWorldPosition(v); return S.screen(v.x, v.y + 0.3, v.z); },
    open: () => { renew(); heat = 0.25; Object.assign(S.goal, VIEW()); }, close: () => { drop0(); renew(); Object.assign(S.goal, LOBBY); },
    snap: () => [pot.step, +heat.toFixed(1), plate?.n || 0, (plate?.top || []).map((k) => KEYS.indexOf(k)).join("")],
    botPic: (f, o, i) => (i ? [10, 0.7, f > 0.35 ? o.n : 0, f > 0.6 ? o.top.map((k) => KEYS.indexOf(k)).join("") : ""] : [Math.floor(f * 10.4), 1, 0, ""]), mini,
  });
  if (!own) { Object.assign(S.goal, VIEW()); Object.assign(S.cam, S.goal); }
  const jaz = stream({ f: 4200, q: 0.45, vol: 0.2 }), boil = stream({ f: 520, q: 0.9, vol: 0.3 }), blaze = stream({ f: 700, q: 0.5, vol: 0.16 }), pour = stream({ f: 1500, q: 0.7, vol: 0.24 });
  const at = () => STEPS[pot.step][0], going = (k) => pot.step === step(k), past = (k) => pot.step > step(k);
  const hud = () => px(KZ.x, KZ.y + 0.35, KZ.z);
  function next(text) { // bosqich tugadi
    pot.step = Math.min(pot.step + 1, STEPS.length - 1); C.float(`✓ ${text}`, ...hud(), "ok"); sfx("star", { pitch: 1 + pot.step * 0.04 }); idle = 0;
    if (going("yog") && pot.oil) next(text);
  }
  function renew() { pot = fresh(gear.size); stew.clear(); bed.clear(); lidOn = false; Y.carrots.set(false); if (plate) trash(plate); set(); }
  function trash(p) { all.delete(p); if (plate === p) plate = null; p.dispose(); }
  function set() { plate = new Plate(S.scene); all.add(plate); plate.root.position.set(P.x + Y.dish.x, 0.9, P.z + Y.dish.z); }

  // ───────────── kimga nima kerak ─────────────
  const has = (l, w) => { const q = [...w]; return l.every((k) => { const i = q.indexOf(k); return i >= 0 && q.splice(i, 1); }); };
  function goal() { // lagan kimga va yana nima yetishmaydi
    const g = C.waiting().find((q) => plate && plate.n <= q.o.n && has(plate.top, q.o.top));
    if (!g) return { g: null };
    const left = [...g.o.top]; for (const k of plate.top) left.splice(left.indexOf(k), 1);
    return { g, next: plate.n < g.o.n ? "scoop" : left[0] || null };
  }
  const whole = () => Y.carrots.cells.length > 0, sliced = () => whole() && Y.carrots.cells.every((q) => q.cut);
  const kind = () => (["gosht", "piyoz", "sabzi"].includes(at()) ? at() : null), avg = (l) => l.reduce((a, p) => a + p.c, 0) / (l.length || 1);
  /** Hozir eng foydali ish: maslahat beruvchi qo'l va sinov roboti shundan foydalanadi. */
  function task() {
    if (!C.live() || C.panelOn) return { do: "wait" };
    const s = at(), k = kind();
    if (s === "olov" || (k && heat < 0.5) || (s === "damla" && heat < 0.24)) return { do: "log" };
    if (s === "yog") return { do: "pour", k: "oil" };
    if (k) {
      const l = stew.p[k];
      if (l.length || (k !== "gosht" && stew.all.length)) { if (stew.all.some((p) => p.age > 2.6) && stew.all.length) return { do: "stir" }; }
      if (!l.length && k !== "sabzi") return { do: "bowl", k };
      if (!stew.p.sabzi.length) { if (!whole()) return { do: "carrot" }; if (!sliced()) return { do: "cut" }; if (k === "sabzi") return { do: "heap" }; }
      return { do: "stir" };
    }
    if (s === "suv") return { do: "pour", k: "jug" };
    if (s === "tuz") return { do: "salt" };
    if (s === "guruch") return { do: "rice" };
    if (s === "damla") return !lidOn ? { do: bed.even < 0.62 ? "level" : "lid" } : pot.steam >= 1 ? { do: "unlid" } : { do: "wait" };
    if (s === "aralash") return { do: "mix" };
    const q = goal(); if (!q.g) return plate?.n && C.waiting().length ? { do: "junk" } : { do: "wait" };
    return !q.next ? { do: "serve", g: q.g } : q.next === "scoop" ? { do: "scoop" } : { do: "top", k: q.next };
  }

  // ───────────── qo'l harakati ─────────────
  const prep = (p, y = 0.12, d = 0) => { const q = S.pick(p.px, p.py - d, y); return q && [q[0] - P.x, q[1] - P.z]; };
  const surf = () => (bed.m.visible ? lev(bed.t) + bed.mean : lev(T)), inPot = (p, d = 0, y = KZ.y) => { const q = S.pick(p.px, p.py - d, y); return q && [q[0] - KZ.x, q[1] - KZ.z]; }, over = (q, e = 0) => !!q && hy(q[0], q[1]) < KZ.R + e;
  const wrong = () => { C.tip(`Avval: ${STEPS[pot.step][2]}`); sfx("lose", { vol: 0.3 }); };
  function grab(o) { o.position.y += 0.05; S.scene.add(o); held = o; }
  function down(p) {
    idle = 0;
    if (!C.live() || C.panelOn || press) return;
    const t = prep(p), g = S.pick(p.px, p.py, 0.3), k = inPot(p, 0, KZ.y);
    if (!t || !g || !k) return;
    const near = (o, r, dz = 0) => hy(g[0] - o.home.x, g[1] - o.home.z - dz) < r, onDish = hy(t[0] - Y.dish.x, t[1] - Y.dish.z) < 0.74, onBoard = Math.abs(t[0] - Y.board.x) < Y.board.w / 2 && Math.abs(t[1] - Y.board.z) < Y.board.d / 2;
    if (over(k, 0.06)) {
      if (lidOn) press = { mode: "lid" };
      else if (going("suz")) { if (pot.left > 0) { press = { mode: "scoop", x: k[0], z: k[1] }; bed.add(k[0], k[1], -0.12, 0.28); sfx("slap", { vol: 0.4, pitch: 1.4 }); } }
      else if (stew.all.length || bed.m.visible) press = { mode: "stir", x: null };
      else return wrong();
    } else if (near(Y.logs, 0.58)) { press = { mode: "log" }; const m = new THREE.Mesh((Y.stick ||= Y.fire.children[0].geometry), Y.fire.children[0].material); m.castShadow = true; m.scale.setScalar(0.85); m.position.copy(Y.logs.home); grab(m); sfx("clank", { vol: 0.3, pitch: 0.6 }); }
    else if (near(Y.oil, 0.3, 0.12)) press = { mode: "pour", o: Y.oil, k: "oil", tilt: 0 };
    else if (near(Y.jug, 0.36, 0.12)) press = { mode: "pour", o: Y.jug, k: "jug", tilt: 0 };
    else if (near(Y.salt, 0.32)) press = { mode: "salt", x: p.px, y: p.py };
    else if (!lidOn && near(Y.lid, 0.46)) press = { mode: "lid" };
    else if (onDish && plate) { if (!plate.n) { C.tip(going("suz") ? TIPS.scoop : "Osh tayyor bo'lgach, shu laganga suzasiz 🍽️"); return; } press = { mode: "plate", q: plate }; }
    else if (onBoard && whole()) press = sliced() ? { mode: "heap" } : { mode: "cut", x: null };
    else {
      const q = Y.trays.find((b) => Math.abs(t[0] - b.x) < b.w / 2 && Math.abs(t[1] - b.z) < b.d / 2);
      if (!q) return;
      q.up = 1; sfx("plop", { vol: 0.7, pitch: 1.1 });
      let m; if (TOPS[q.k]) { press = { mode: "top", k: q.k }; m = topMesh(q.k); } else { press = { mode: q.k === "guruch" ? "rice" : q.k === "sabzi" ? "carrot" : "bowl", k: q.k, used: 0 }; m = new THREE.Group(); const b = new THREE.Mesh((Y.bowl ||= fuse([[cyl(0.36, 0.22, 0.17, 26, true), "#2a63ad"], [cyl(0.355, 0.215, 0.165, 26, true), "#eef4f8"], [cyl(0.23, 0.23, 0.02, 22).translate(0, -0.08, 0), "#eef4f8"]])), (Y.bowlM ||= VC({ roughness: 0.25, side: THREE.DoubleSide }))); if (q.k !== "sabzi") m.add(b); const f = q.pile.clone(); f.position.set(0, q.k === "sabzi" ? -0.1 : -0.1, 0); f.scale.setScalar(q.k === "sabzi" ? 1.15 : q.k === "guruch" ? 0.82 : 0.95); m.add(f); m.food = f; }
      m.position.set(P.x + q.x, 0.5, P.z + q.z); grab(m);
    }
    if (press) { C.touched = C.clock; navigator.vibrate?.(8); }
  }
  const move = () => {};
  const guestAt = (x, y) => { const g = C.waiting().map((q) => [Math.abs(px(SEATS[q.i], COUNTER.y, COUNTER.z)[0] - x), q]).sort((a, b) => a[0] - b[0])[0], w = Math.abs(px(SEATS[1], COUNTER.y, COUNTER.z)[0] - px(SEATS[0], COUNTER.y, COUNTER.z)[0]) * 0.75; return y < px(0, COUNTER.y, COUNTER.z + 0.5)[1] && g && g[0] < w ? g[1] : null; };
  const onCat = (p) => { const [x, y] = px(Y.cat.position.x, 0.5, Y.cat.position.z); return hy(p.px - x, p.py - y) < 105; };
  function drop0() { if (held) { S.scene.remove(held); held = null; } press = null; tool = null; Y.cat.want = 0; }
  function drop(p) {
    const { mode, k, q, x, z, t0 } = press, h = held, on = inPot(p, LIFT, KZ.y + 0.2); press = null; held = null; tool = null; Y.cat.want = 0; if (h) S.scene.remove(h);
    if (mode === "log") {
      const g = S.pick(p.px, p.py - LIFT, 0.3); if (!g || Math.abs(g[0] - KZ.x) > 1.6 || g[1] < KZ.z - 1.6 || g[1] > KZ.z + 2) return;
      heat = Math.min(1.7, heat + 0.52); sfx("fire"); sfx("land", { vol: 0.6 }); navigator.vibrate?.(14);
      S.burst(KZ.x, 0.35, KZ.z + KZ.R + 0.35, { n: 24, colors: ["#ffb84d", "#ff6a1f", "#ffe08a"], speed: 1.5, up: 2.4, size: 0.045, life: 0.9, g: 3 });
      if (heat > 1.4) C.float("Olov juda kuchli!", ...px(KZ.x, 0.3, KZ.z + 1.4), "bad");
      if (going("olov") && heat >= 0.8) next("Olov yondi"); return;
    }
    if (mode === "pour") { pour.set(0); const n = k === "oil" ? "oil" : "water", s = k === "oil" ? "yog" : "suv"; if (going(s) && pot[n] >= 0.72) { const d = Math.abs(pot[n] - 1); next(d < 0.16 + gear.mark ? (k === "oil" ? "Yog'i me'yorida" : "Suvi me'yorida") : pot[n] > 1 ? "Ko'proq ketdi..." : "Biroz kamroq"); if (s === "suv") pot.fry = stew.all.map((q) => q.c); } else if (going(s) && pot[n] > 0) C.tip("Belgigacha yana quying"); return; }
    if (mode === "salt") { if (going("tuz") && pot.salt >= 0.72) next(Math.abs(pot.salt - 1) < 0.28 ? "Tuzi joyida" : pot.salt > 1 ? "Sho'rroq bo'ldi..." : "Tuz solindi"); return; }
    if (mode === "bowl") {
      if (!over(on, 0.15)) return;
      if (!going(k) || stew.p[k].length) return stew.p[k].length ? C.tip(`${NAME[k]} solingan — aralashtiring`) : wrong();
      stew.pour(k, on[0], on[1]); sfx("sizzle"); sfx("splash", { vol: 0.4 }); navigator.vibrate?.(16); for (let i = 0; i < 5; i++) S.puff(KZ.x + on[0] * 0.5, KZ.y, KZ.z + on[1] * 0.5, { size: 0.7, a: 0.35, up: 1.1, spread: 0.7 });
      C.tip(TIPS.stir); return;
    }
    if (mode === "rice") { if (going("guruch") && pot.rice >= 0.99) next(bed.even > 0.62 ? "Tekis yoyildi" : "Guruch solindi"); return; }
    if (mode === "carrot") { const t = prep(p, 0.12, LIFT); if (t && Math.abs(t[0] - Y.board.x) < 1.1 && Math.abs(t[1] - Y.board.z) < 0.75) { if (whole()) C.tip("Taxtada sabzi bor — avval shuni to'g'rang"); else if (stew.p.sabzi.length) C.tip("Sabzi qozonda, yetadi 🥕"); else { Y.carrots.set(true); sfx("place"); C.tip(TIPS.cut); } } else if (over(on)) C.tip("Butunligicha emas — avval to'g'rang 🔪"); return; }
    if (mode === "heap") {
      const c = Y.carrots.root.position; const wx = c.x + P.x - KZ.x, wz = c.z + P.z - KZ.z;
      if (hy(wx, wz) < KZ.R + 0.2) { if (going("sabzi") && !stew.p.sabzi.length) { pot.cut = 1 - Y.carrots.cells.filter((q) => q.rough).length / Y.carrots.cells.length; Y.carrots.set(false); c.set(Y.board.x, Y.board.y, Y.board.z); stew.pour("sabzi", wx, wz); sfx("sizzle"); sfx("splash", { vol: 0.4 }); C.tip(TIPS.stir); } else wrong(); } return;
    }
    if (mode === "lid") {
      const d = hy(Y.lid.position.x - KZ.x, Y.lid.position.z - KZ.z), on2 = d < 0.75;
      if (on2 && !lidOn) { if (!going("damla")) return wrong(); lidOn = true; pot.even = bed.even; sfx("clank", { pitch: 0.6 }); navigator.vibrate?.(20); C.float("🫕 Damlanmoqda...", ...hud(), "ok"); if (heat > 1) C.tip("Olov kuchli — tagi kuymasin, o'tin tashlamang"); }
      else if (!on2 && lidOn) { if (pot.steam < 0.97) { C.tip("Hali damlanmadi — biroz sabr qiling ⏳"); return sfx("lose", { vol: 0.3 }); } lidOn = false; sfx("clank", { pitch: 0.8 }); sfx("star", { pitch: 1.3 }); for (let i = 0; i < 16; i++) S.puff(KZ.x, KZ.y + 0.1, KZ.z, { size: 1.1, a: 0.42, up: 1.7, spread: 1.6, life: 1.8 }); K.flash("#fff7e0", 0.2); next("Osh damlandi!"); }
      return;
    }
    if (mode === "scoop") { const t = prep(p, 0.2, LIFT); if (t && hy(t[0] - Y.dish.x, t[1] - Y.dish.z) < 0.85 && plate && plate.n < 3) { plate.q ||= quality(pot); plate.scoop(); pot.left--; sfx("plop", { pitch: 0.8 }); navigator.vibrate?.(12); S.burst(P.x + Y.dish.x, 0.3, P.z + Y.dish.z, { n: 10, colors: ["#ffe19a", "#f07f1a", "#fff"], speed: 1.1, up: 1.3, size: 0.035, life: 0.5 }); told(); if (!pot.left) empty(); } else bed.add(x, z, 0.12, 0.28); return; }
    if (mode === "top") { const t = prep(p, 0.3, LIFT); if (!t || hy(t[0] - Y.dish.x, t[1] - Y.dish.z) > 0.85 || !plate) return; if (!plate.n) { C.tip("Avval osh suzing 🥄"); return sfx("lose", { vol: 0.3 }); } if (plate.top.length >= 5) return C.tip("Laganda joy qolmadi 😄"); plate.put(k); sfx("pop", { vol: 0.8, pitch: 0.9 + plate.top.length * 0.1 }); navigator.vibrate?.(10); told(); return; }
    if (mode === "plate") { const g = guestAt(p.px, p.py - LIFT); if (g) return void serve(q, g); if (onCat(p) && !goal().g) { plate = null; feed(q); } }
  }
  function told() { const q = goal(); if (q.g && !q.next) { sfx("star", { pitch: 1.25 }); C.float("✓ Tayyor!", ...px(P.x + Y.dish.x, 0.6, P.z + Y.dish.z), "ok"); } else if (!q.g && C.waiting().length) C.tip("Bunaqa lagan so'ralmagan 🤔"); }
  function empty() { C.float("Qozon bo'shadi — yangisini damlaymiz!", ...hud(), "gold"); const keep = plate; plate = null; renew(); trash(plate); plate = keep; if (heat >= 0.8) pot.step = 1; }

  const fly = (o, to, size, t) => { const a = o.position.clone(), k0 = o.scale.x; return C.tween(t, (k) => { const e = ease(k); o.position.lerpVectors(a, to, e); o.position.y += Math.sin(k * PI) * 0.25; o.scale.setScalar(k0 + (size - k0) * e); }); };
  async function eat(pl, n, gap) { const o = pl.root.position; for (let i = 1; i <= n; i++) { await C.tween(gap, (k) => { const s = 1 - (i - 1 + ease(k)) / n; for (const m of [pl.mound, pl.meat]) m.scale.multiplyScalar(1), (m.visible = s > 0.04); pl.eat = s; }); sfx("munch", { vol: 0.65 }); S.burst(o.x, o.y + 0.15, o.z + 0.1, { n: 6, colors: ["#ffe19a", "#f07f1a", "#7b3f1d"], speed: 1.1, up: 1.2, size: 0.035, life: 0.5 }); pl.toks.splice(0, Math.ceil(pl.toks.length / (n - i + 1))).forEach((t) => t.g.removeFromParent()); } }
  async function serve(pl, g) {
    plate = null; g.done = true; set();
    const j = judge(pl, g.o, pl.q), at = V(SEATS[g.i], COUNTER.y + 0.02, COUNTER.z - 0.02);
    sfx("whoosh", { vol: 0.35 }); await fly(pl.root, at, 0.6, 0.26); sfx("place");
    Object.assign(g.man, { act: "eat", mood: "chew", look: 0 });
    await eat(pl, 4, 0.24);
    const p = C.settle(g, j), [x, y] = C.G.head(g);
    C.float(`<b class="kb-st">${"★".repeat(j.stars)}<s>${"★".repeat(5 - j.stars)}</s></b> +${p.sum}`, x, y + 6, p.good ? "ok" : p.bad ? "bad" : "");
    sfx(p.good ? "perfect" : p.bad ? "lose" : "star", { vol: p.bad ? 0.5 : 0.8, pitch: 0.95 + Math.min(C.combo, 6) * 0.06 });
    if (j.stars === 5) for (const c of ["#ffd23f", "#29c5d4", "#ffffff"]) S.burst(at.x, at.y + 0.5, at.z, { n: 9, colors: [c], speed: 2.2, up: 2.6, size: 0.08, life: 0.9 });
    await C.tween(1.3, (k) => pl.root.scale.setScalar(0.6 * (k > 0.7 ? Math.max(0.001, (1 - k) / 0.3) : 1))); trash(pl);
    C.leave(g, p.good ? "wow" : p.bad ? "mad" : "calm");
  }
  async function feed(pl) {
    set(); Y.cat.want = 1; const c = Y.cat.position;
    await fly(pl.root, V(c.x + 0.1, 0.4, c.z + 0.42), 0.5, 0.22); sfx("meow"); Y.cat.hop = 1; await eat(pl, 3, 0.14);
    C.float(any(["🐱 Miyov! Oshgayam to'ydim!", "🐱 Mazali ekan!", "🐱 Yana bormi?"]), ...px(c.x, 1.2, c.z), ""); trash(pl); await C.tween(0.8); if (!press) Y.cat.want = 0;
  }

  // ───────────── har kadr: qo'l va asboblar ─────────────
  function work(dt) {
    const p = press && K.ptr, e = 1 - Math.exp(-dt * 26), m = p ? press.mode : "";
    let pouring = 0, lad = null, shake = false; tool = null; Y.stream.visible = false;
    if (p) {
      C.touched = C.clock;
      const y = p.py - LIFT, q = S.pick(p.px, y, HAND);
      if (held && q) held.position.lerp(v.set(q[0], HAND, q[1]), e);
      if (m === "bowl" || m === "carrot") { const o = over(inPot(p, LIFT, KZ.y + 0.2), 0.1); held.rotation.z += ((o && m === "bowl" ? 0.55 : 0) - held.rotation.z) * Math.min(1, dt * 10); }
      if (m === "rice") {
        const o = inPot(p, LIFT, KZ.y + 0.2), ok = over(o, -0.05); held.rotation.z += ((ok ? 0.9 : 0) - held.rotation.z) * Math.min(1, dt * 12);
        if (ok && !going("guruch") && !press.told) { press.told = true; wrong(); }
        if (ok && going("guruch") && pot.rice < 1 && held.rotation.z > 0.5) { const a = Math.min(1 - pot.rice, dt / 3.1); pot.rice += a; bed.t = 0.6; bed.add(o[0], o[1], a * 2.3, 0.34); stroke += dt; if (stroke > 0.1) { stroke = 0; sfx("sprinkle", { vol: 0.5, pitch: 1.4 }); } S.burst(held.position.x - 0.3, HAND - 0.1, held.position.z, { n: 3, colors: ["#fffdf5", "#f6eedb"], speed: 0.4, up: -1, size: 0.03, life: 0.45, g: 9 }); held.food.scale.setScalar(Math.max(0.05, 0.82 * (1 - pot.rice * 0.9))); if (pot.rice >= 1) { pot.rice = 1; const q2 = bed.even; C.tip(q2 > 0.62 ? TIPS.lid : TIPS.level); } }
      }
      if (m === "pour") {
        const o = press.o, on = inPot(p, LIFT, KZ.y + 0.3), ok = over(on, -0.08), oil = press.k === "oil"; press.tilt += ((ok ? 1 : 0) - press.tilt) * Math.min(1, dt * 11);
        const a = press.tilt * (oil ? 2.05 : 1.05), [sx, sy] = oil ? [-0.68 * Math.sin(a), 0.68 * Math.cos(a)] : [-0.2 * Math.cos(a) - 0.65 * Math.sin(a), -0.2 * Math.sin(a) + 0.65 * Math.cos(a)], w = S.pick(p.px, y, HAND);
        if (w) { o.position.lerp(v.set(w[0] - sx * press.tilt, HAND - sy * press.tilt, w[1]), e); o.rotation.z = a; }
        const s = oil ? "yog" : "suv", n = oil ? "oil" : "water";
        if (ok && !going(s) && !press.told) { press.told = true; if (pot[n]) C.tip("Bu quyilgan — yetadi 👌"); else wrong(); }
        if (ok && going(s) && press.tilt > 0.8 && pot[n] < 1.9) {
          const was = pot[n]; pot[n] += dt * (oil ? 0.55 : 0.46) * (gear.mark && was > 0.8 ? 0.45 : 1); pouring = 1; const X = o.position.x + sx, Z = o.position.z, Y1 = o.position.y + sy, Y0 = lev(T); Y.stream.visible = true; Y.stream.material.color.set(oil ? "#ffc93d" : "#a9dcf5"); Y.stream.position.set(X, (Y1 + Y0) / 2, Z); Y.stream.scale.set(1, Math.max(0.1, Y1 - Y0), 1);
          if (Math.random() < dt * 24) S.burst(X, Y0 + 0.03, Z, { n: 2, colors: oil ? ["#ffd769"] : ["#dff3ff", "#ffffff"], speed: 0.7, up: 0.9, size: 0.025, life: 0.3 }); if (!oil && Math.random() < dt * 8) S.puff(X, Y0 + 0.1, Z, { size: 0.6, a: 0.3, up: 1 });
          if (was < 1 && pot[n] >= 1) { sfx("star", { pitch: 1.4 }); navigator.vibrate?.(15); } if (was < 1.3 && pot[n] >= 1.3) C.float("Ko'p bo'ldi!", ...hud(), "bad");
        }
      }
      if (m === "salt") {
        const w = S.pick(p.px, y, HAND), o = Y.salt, d = hy(p.px - press.x, p.py - press.y) * (4.25 / Math.min(C.w, 620)); press.x = p.px; press.y = p.py; shake = true;
        if (w) { o.position.lerp(v.set(w[0], HAND - 0.1, w[1]), e); o.rotation.z = 0.7 + Math.sin(C.clock * 30) * Math.min(0.25, d * 2); }
        const ok = over(inPot(p, LIFT, KZ.y + 0.2), -0.05); if (ok && !going("tuz") && !press.told) { press.told = true; if (pot.salt) C.tip("Tuzi yetarli 👌"); else wrong(); }
        if (ok && going("tuz") && d > 0.004) { const was = pot.salt; pot.salt = Math.min(1.9, was + d * 0.105); S.burst(o.position.x - 0.2, HAND - 0.15, o.position.z, { n: 3, colors: ["#ffffff", "#f3f3ec", "#6b4a24"], speed: 0.35, up: -0.8, size: 0.028, life: 0.5, g: 8 }); stroke += d; if (stroke > 0.6) { stroke = 0; sfx("sprinkle", { vol: 0.9 }); } if (was < 1 && pot.salt >= 1) { sfx("star", { pitch: 1.35 }); C.float("✓ Yetarli", p.px, y - 40, "ok"); } if (was < 1.4 && pot.salt >= 1.4) C.float("Sho'r bo'lib ketadi!", p.px, y - 40, "bad"); }
      }
      if (m === "stir") {
        const w = inPot(p, LIFT * 0.6, surf()); if (w) {
          const max = rim(Math.max(0.3, bed.m.visible ? bed.t : T)) - 0.22, d = hy(w[0], w[1]), s = d > max ? max / d : 1, X = w[0] * s, Z = w[1] * s; if (press.x === null) Object.assign(press, { x: X, z: Z });
          const x0 = press.x, z0 = press.z; press.x += (X - press.x) * e; press.z += (Z - press.z) * e; const vx = (press.x - x0) / Math.max(dt, 0.004), vz = (press.z - z0) / Math.max(dt, 0.004), sp = hy(vx, vz);
          tool = { x: press.x, z: press.z, vx: clamp(vx, -4, 4), vz: clamp(vz, -4, 4), r: gear.blade }; lad = [KZ.x + press.x, surf() + 0.04, KZ.z + press.z]; stroke += sp * dt;
          if (stroke > 0.55) { stroke = 0; sfx("roll", { vol: 0.35, pitch: 1.2 }); }
          if (bed.m.visible && sp > 0.2) { const mix = going("aralash"); bed.stir(press.x, press.z, gear.blade * 1.05, Math.min(0.5, dt * 5), mix ? dt * Math.min(3, sp) * 1.25 : 0); if (mix) { pot.mix = bed.mixed; if (Math.random() < dt * 9) S.puff(lad[0], lad[1], lad[2], { size: 0.8, a: 0.3, up: 1.1 }); if (pot.mix > 0.78) { next("Osh tayyor!"); sfx("win", { vol: 0.5 }); C.float(`🍚 ${pot.left} kapgir chiqdi`, ...px(KZ.x, KZ.y + 0.7, KZ.z), "gold"); } } }
        }
      }
      if (m === "scoop") { const w = S.pick(p.px, y, HAND * 0.8); if (w) { press.px ??= KZ.x + press.x; lad = [w[0], HAND * 0.8, w[1]]; } }
      if (m === "cut") {
        const t = prep(p, 0.15, LIFT * 0.4); if (t) {
          const X = t[0] - Y.board.x, Z = t[1] - Y.board.z; if (press.x === null) press.x = X; const vx = Math.abs(X - press.x) / Math.max(dt, 0.004); press.x = X; Y.knife.position.lerp(v.set(t[0], Y.board.y + 0.04 + Math.abs(Math.sin(C.clock * 34)) * 0.07, t[1] + 0.02), e * 1.2 > 1 ? 1 : e * 1.2); Y.knife.rotation.set(0, 0, 0); let n = 0;
          const k0 = Math.min(X, press.lx ?? X) - 0.055 * gear.knife, k1 = Math.max(X, press.lx ?? X) + 0.055 * gear.knife; press.lx = X; for (const c of Y.carrots.cells) if (!c.cut && c.x > k0 && c.x < k1 && Math.abs(c.z - Z) < (gear.knife > 1 ? 0.36 : 0.21)) { c.cut = true; c.rough = vx > 3.6; n++; S.burst(P.x + Y.board.x + c.x, 0.2, P.z + Y.board.z + c.z, { n: 3, colors: ["#ff8a1f", "#ffb35c"], speed: 0.8, up: 1, size: 0.025, life: 0.35 }); }
          if (n) { Y.carrots.draw(); sfx("cut", { vol: 0.55, pitch: 0.9 + Math.random() * 0.3 }); navigator.vibrate?.(7); if (sliced()) { const r = Y.carrots.cells.filter((c) => c.rough).length / 26; sfx("star", { pitch: 1.2 }); C.float(r < 0.25 ? "✓ Bir tekis to'g'raldi" : "To'g'raldi, lekin yirik", ...px(P.x + Y.board.x, 0.5, P.z + Y.board.z), r < 0.25 ? "ok" : ""); } }
        }
      }
      if (m === "heap") { const w = S.pick(p.px, y, HAND * 0.85); if (w) Y.carrots.root.position.lerp(v.set(w[0] - P.x, HAND * 0.85, w[1] - P.z), e); }
      if (m === "lid") { const w = S.pick(p.px, y, HAND * 0.95); if (w) Y.lid.position.lerp(v.set(w[0], HAND * 0.95, w[1]), e); Y.lid.scale.setScalar(Y.lid.scale.x + (0.98 - Y.lid.scale.x) * Math.min(1, dt * 14)); }
      if (m === "plate") { const w = S.pick(p.px, y, HAND * 0.9); if (w) press.q.root.position.lerp(v.set(w[0], HAND * 0.9, w[1]), e); Y.cat.want = goal().g ? 0 : 1; }
    }
    pour.set(pouring); Y.ladle.visible = !!lad; Y.ladle.load.visible = m === "scoop";
    if (lad) { if (!Y.ladle.was) Y.ladle.position.set(...lad); Y.ladle.position.lerp(v.set(...lad), m === "stir" ? 1 : e); Y.ladle.rotation.set(0, C.clock ? Math.sin(C.clock * 3) * 0.06 : 0, 0); } Y.ladle.was = !!lad;
    // asboblar joyiga qaytadi
    const k = 1 - Math.exp(-dt * 12);
    for (const o of [Y.oil, Y.jug]) if (press?.o !== o) { o.position.lerp(o.home, k); o.rotation.z *= 1 - k; }
    if (!shake) { Y.salt.position.lerp(Y.salt.home, k); Y.salt.rotation.z *= 1 - k; }
    if (m !== "cut") { Y.knife.position.lerp(Y.knife.home, k); Y.knife.rotation.z += (PI / 2 - Y.knife.rotation.z) * k; }
    if (m !== "heap") Y.carrots.root.position.lerp(v.set(Y.board.x, Y.board.y, Y.board.z), k);
    if (m !== "lid") { Y.lid.position.lerp(lidOn ? v.set(KZ.x, KZ.y + 0.01 + (pot.steam < 1 ? Math.abs(Math.sin(C.clock * 21)) * 0.012 * heat : Math.abs(Math.sin(C.clock * 26)) * 0.03), KZ.z) : Y.lid.home, k * 1.3 > 1 ? 1 : k * 1.3); const s = lidOn ? 0.98 : Y.lid.size; Y.lid.scale.setScalar(Y.lid.scale.x + (s - Y.lid.scale.x) * k); }
    for (const q of all) { q.update(dt); if (q.eat !== undefined) { q.mound.scale.multiplyScalar(Math.max(0.01, q.eat ** 0.5)); q.meat.position.y *= q.eat; } if (q === plate && m !== "plate") { q.root.position.lerp(v.set(P.x + Y.dish.x, 0.09, P.z + Y.dish.z), 1 - Math.exp(-dt * 14)); q.root.scale.setScalar(q.root.scale.x + (1 - q.root.scale.x) * k); } }
  }

  // ───────────── olov va pishish ─────────────
  function cook(dt) {
    const live = C.live(), k = live && kind();
    if (live) heat += (0.12 - heat) * dt / gear.cool;
    const fryT = 0.14 + Math.min(1.6, pot.oil) * 0.08 + (stew.all.length ? 0.05 : 0), want = past("suv") || going("suv") ? fryT + Math.min(1.7, pot.water) * 0.3 : fryT; T += (want - T) * Math.min(1, dt * 5);
    const L = Y.liquid, soup = pot.water > 0.02, bedOn = bed.m.visible; L.visible = pot.oil > 0.02 && !going("suz") && !going("aralash"); const r = rim(T) * 0.99; L.scale.set(r, 1, r); L.position.set(KZ.x, lev(T), KZ.z); L.material.color.set(soup ? "#c9601a" : "#ffa012"); L.material.opacity = soup ? 0.82 : 0.8;
    stew.sink += ((soup ? 0.05 : 0.02) - stew.sink) * Math.min(1, dt * 3);
    if (bedOn) { const t = going("suz") ? 0.24 + 0.4 * (pot.left / pot.full) : 0.62; bed.update(bed.t + (t - bed.t) * Math.min(1, dt * 4)); if (going("suz")) { bed.floor = 0.05; bed.stir(0, 0, 2, dt * 0.6, dt * 0.7); } }
    const ready = past("damla"), show = bedOn ? (ready ? pot.mix * (0.35 + 0.5 * (pot.left / pot.full)) : clamp(1 - bed.mean * 11, 0, 1)) : 1; // aralashtirilganda go'sht va sabzi yuzaga chiqadi
    if (stew.all.length) stew.update(dt, ready ? bed.t : T, tool, show, soup && !ready ? Math.min(1, heat) : 0, ready ? lev(bed.t) + bed.mean : null); else for (const q in stew.m) stew.m[q].count = 0;
    if (!live) { jaz.set(0); boil.set(0); blaze.set(0); return; }
    if (k) { // zirvak qovuriladi: aralashtirilmasa — tagi kuyadi
      const h = clamp((heat - 0.12) / 0.7, 0, 1.45);
      for (const q in stew.p) for (const b of stew.p[q]) if (b.up <= 0) b.c += (dt / FRY[q]) * h * (q === k ? 1 : 0.1) * (b.lay < 0.5 ? 1.65 : 0.35); // tagidagisi tez, ustidagisi sekin pishadi: aralashtirilmasa yarmi kuyib, yarmi xom qoladi
      const l = stew.p[k]; if (l.length) { if (l.some((b) => b.age > 5) && !press && (beat -= dt) <= 0) { beat = 4; C.float("Aralashtiring — kuyyapti!", ...hud(), "bad"); sfx("alarm", { vol: 0.35 }); } if (avg(l) > 0.88) next(`${NAME[k]} qovurildi`); }
      if (stew.all.length) { if (Math.random() < dt * 4 * h) S.puff(KZ.x, KZ.y - 0.2, KZ.z, { size: 0.6, a: 0.2, up: 1.1, spread: 1.1 }); if (Math.random() < dt * 7 * h) S.burst(KZ.x + (Math.random() - 0.5) * 1.1, lev(T) + 0.06, KZ.z + (Math.random() - 0.5) * 1.1, { n: 1, colors: ["#ffe08a"], speed: 1.1, up: 1.6, size: 0.022, life: 0.4 }); }
    }
    if (soup && !lidOn && L.visible && !bedOn && heat > 0.3) { if (Math.random() < dt * 14 * heat) { const a = Math.random() * 6.3, d = Math.sqrt(Math.random()) * r * 0.85; S.burst(KZ.x + Math.cos(a) * d, lev(T) + 0.02, KZ.z + Math.sin(a) * d, { n: 2, colors: ["#f0c080", "#ffffff"], speed: 0.3, up: 0.6, size: 0.035, life: 0.25 }); } if (Math.random() < dt * 5) S.puff(KZ.x, KZ.y, KZ.z, { size: 0.8, a: 0.22, up: 1, spread: 1.4 }); }
    if (lidOn) { const was = pot.steam; pot.steam += (dt / STEAM) * (heat < 0.2 ? 0.25 : 1); if (heat > 1.12) { pot.burn = Math.min(1, pot.burn + dt * 0.09 * (heat - 0.9)); if ((beat -= dt) <= 0) { beat = 3; C.float("Olov kuchli — tagi kuyyapti!", ...hud(), "bad"); } } if (Math.random() < dt * (pot.steam > 1 ? 9 : 3.5)) { const a = Math.random() * 6.3; S.puff(KZ.x + Math.cos(a) * 1.1, KZ.y + 0.08, KZ.z + Math.sin(a) * 1.1, { size: 0.5, a: 0.3, up: 0.9, spread: 0.1 }); } if (was < 1 && pot.steam >= 1) { sfx("bell"); sfx("star", { pitch: 1.2 }); C.float("🫕 Osh damlandi!", ...hud(), "ok"); idle = 5; } if (was < 0.02) beat = 1; if (heat < 0.2 && (beat -= dt) <= 0) { beat = 4; C.tip("Olov so'nyapti — bitta o'tin tashlang 🪵"); } }
    if ((going("suz") || going("aralash")) && Math.random() < dt * 2.4) S.puff(KZ.x, KZ.y, KZ.z, { size: 0.7, a: 0.2, up: 0.9, spread: 1.4 });
    jaz.set(k && stew.all.length ? Math.min(1, 0.25 + heat * 0.5) : 0, 0.9 + heat * 0.2); boil.set(soup && !past("damla") ? (lidOn ? 0.5 : 0.8) * Math.min(1, heat) : 0); blaze.set(Math.min(1, heat * 0.8));
  }

  // ───────────── belgilar: olov, o'lchagich, jarayon halqasi, bosqichlar ─────────────
  const dial = C.marks.appendChild(Object.assign(document.createElement("span"), { className: "kb-dial", textContent: "🔥" })), ring = C.marks.appendChild(Object.assign(document.createElement("span"), { className: "kb-ring" })), gauge = C.marks.appendChild(Object.assign(document.createElement("span"), { className: "os-gauge", innerHTML: "<i></i><u></u>" })), cnt = C.marks.appendChild(Object.assign(document.createElement("span"), { className: "os-left" }));
  const cv = ring.appendChild(document.createElement("canvas")); cv.width = cv.height = 84;
  const put = (n, [x, y]) => (n.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`);
  C.bar.classList.add("os-steps");
  function marks() {
    const live = C.live() && !C.panelOn, k = kind(), s = at();
    dial.classList.toggle("on", live); put(dial, px(KZ.x - 1.32, 0.42, KZ.z + 0.98)); const cold = heat < (lidOn ? 0.24 : 0.5) && !going("suz"), hot = heat > (lidOn ? 1.12 : HOT[1]);
    dial.style.setProperty("--k", clamp(heat / 1.7).toFixed(3)); dial.style.setProperty("--c", cold ? "#5fb8ff" : hot ? "#ff5470" : "#2ee59d"); dial.classList.toggle("low", live && cold);
    const val = k && stew.p[k].length ? avg(stew.p[k]) / 0.88 : lidOn ? pot.steam : s === "aralash" ? pot.mix / 0.78 : s === "guruch" && pot.rice ? pot.rice : null;
    ring.classList.toggle("on", live && val !== null); ring.classList.toggle("rdy", lidOn && pot.steam >= 1);
    if (val !== null) { put(ring, px(KZ.x + 1.0, KZ.y + 0.05, KZ.z + 0.78)); const n = Math.min(100, Math.round(val * 100)), sig = `${n}${s}`; if (ring.sig !== sig) { ring.sig = sig; const g = cv.getContext("2d"); g.clearRect(0, 0, 84, 84); g.lineWidth = 12; g.strokeStyle = "#ffffff22"; g.beginPath(); g.arc(42, 42, 31, 0, 7); g.stroke(); g.strokeStyle = n >= 100 ? "#2ee59d" : "#ffb020"; g.beginPath(); g.arc(42, 42, 31, -PI / 2, -PI / 2 + (n / 100) * 2 * PI); g.stroke(); g.font = "800 25px Manrope,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(n >= 100 ? "✓" : n, 42, 44); } }
    const w = s === "yog" ? pot.oil : s === "suv" ? pot.water : s === "tuz" ? pot.salt : null; gauge.classList.toggle("on", live && w !== null);
    if (w !== null) { put(gauge, px(KZ.x - 1.18, KZ.y + 0.3, KZ.z - 0.1)); const tol = s === "tuz" ? 0.28 : 0.16 + gear.mark; gauge.style.setProperty("--v", clamp(w / 1.6).toFixed(3)); gauge.style.setProperty("--a", ((1 - tol) / 1.6).toFixed(3)); gauge.style.setProperty("--b", ((1 + tol) / 1.6).toFixed(3)); gauge.style.setProperty("--c", s === "yog" ? "#ffc93d" : s === "suv" ? "#6fc4ff" : "#ffffff"); }
    cnt.classList.toggle("on", live && going("suz")); if (going("suz")) { put(cnt, px(KZ.x, KZ.y + 0.1, KZ.z - 1.05)); C.setHtml(cnt, `🍚 ${pot.left}`); }
    C.setHtml(C.bar, live ? STEPS.map(([q, i], n) => `<i class="${n < pot.step ? "ok" : n === pot.step ? "on" : ""}">${i}</i>`).join("") : "");
    const q = goal(), sent = press?.mode === "plate"; for (const g of C.guests) if (g) g.tag.classList.toggle("on", !g.done && g === q.g && (sent || (plate?.n || 0) > 0));
  }

  /** Yangi o'yinchiga (yoki o'ylanib qolganga) keyingi harakatni ko'rsatadi. */
  function coach(dt) {
    idle += dt;
    const k = task(), fresh = C.hints > 0;
    if (press || k.do === "wait" || idle < (fresh ? 0.8 : 6)) return C.point(null);
    const w = (C.clock * 0.7) % 1, a = C.clock * 4, kz = px(KZ.x, KZ.y, KZ.z), home = (o) => px(o.home.x, 0.3, o.home.z), bd = (dx = 0) => px(P.x + Y.board.x + dx, 0.15, P.z + Y.board.z), dish = px(P.x + Y.dish.x, 0.2, P.z + Y.dish.z), tray = (q) => { const b = Y.trays.find((x) => x.k === q); return px(P.x + b.x, 0.2, P.z + b.z); }, pet = px(Y.cat.position.x, 0.6, Y.cat.position.z);
    const go = (A, B, f = 0) => { const e = ease(Math.min(1, w * 1.5)); return [A[0] + (B[0] - A[0]) * e + (w > 0.55 ? Math.sin(C.clock * 13) * f : 0), A[1] + (B[1] - A[1]) * e]; }, circ = () => px(KZ.x + Math.cos(a) * 0.55, surf(), KZ.z + Math.sin(a) * 0.55);
    const pt = { log: () => go(home(Y.logs), px(KZ.x, 0.3, KZ.z + 1.3)), pour: () => go(home(k.k === "oil" ? Y.oil : Y.jug), kz), bowl: () => go(tray(k.k), kz), stir: circ, mix: circ, level: circ, carrot: () => go(tray("sabzi"), bd()), cut: () => px(P.x + Y.board.x - 0.7 + w * 1.4, 0.2, P.z + Y.board.z + (Math.floor(C.clock * 0.7) % 2 ? 0.17 : -0.17)), heap: () => go(bd(), kz), salt: () => go(home(Y.salt), kz, 24), rice: () => (w < 0.35 ? go(tray("guruch"), kz) : circ()), lid: () => go(home(Y.lid), kz), unlid: () => go(kz, home(Y.lid)), scoop: () => go(kz, dish), top: () => go(tray(k.k), dish), serve: () => go(dish, px(SEATS[k.g?.i ?? 1], COUNTER.y + 0.4, COUNTER.z)), junk: () => go(dish, pet) }[k.do]();
    C.point(pt); C.tip(k.do === "top" ? `👆 Ustiga: ${TOPS[k.k].name.toLowerCase()}` : k.do === "log" && pot.step ? "🪵 Olov so'nyapti — o'tin tashlang" : TIPS[k.do] || STEPS[pot.step][2]);
  }

  /** Raqibning ishi: qozoni qaysi bosqichda, lagani tayyormi. */
  function mini(g, [s, h, n, top]) {
    g.fillStyle = "#23160f"; g.fillRect(0, 0, 88, 88); g.fillStyle = `rgba(255,${100 + h * 40},30,${0.35 + h * 0.35})`; g.beginPath(); g.moveTo(22, 86); g.quadraticCurveTo(30, 52, 44, 62); g.quadraticCurveTo(58, 52, 66, 86); g.fill();
    g.fillStyle = "#3b4047"; g.beginPath(); g.arc(44, 30, 36, 0, PI); g.fill(); g.fillStyle = ["#1c1e22", "#e6a81f", "#a8483a", "#d08f35", "#ff8416", "#c4782e", "#c4782e", "#f6eedb", "#c9ced6", "#f7cb6a", "#f7cb6a"][s] || "#f7cb6a"; g.beginPath(); g.ellipse(44, 30, 32, 11, 0, 0, 7); g.fill();
    g.font = "24px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(STEPS[s]?.[1] || "🍚", 44, 27);
    if (n) { g.fillStyle = "#eef7f5"; g.beginPath(); g.ellipse(44, 76, 34, 11, 0, 0, 7); g.fill(); g.fillStyle = "#e5a540"; g.beginPath(); g.ellipse(44, 72, 14 + n * 6, 6 + n * 2, 0, 0, 7); g.fill(); for (let i = 0; i < top.length; i++) { g.fillStyle = "#c8322b"; g.beginPath(); g.arc(34 + i * 10, 69, 3.5, 0, 7); g.fill(); } }
  }

  set();
  const game = {
    ...C.game, C, S, Y, task, LIFT, px, stew, bed, surf, get pot() { return pot; }, get plate() { return plate; }, get heat() { return heat; }, set heat(q) { heat = q; }, get press() { return press; }, get lidOn() { return lidOn; },
    step() {}, down, move, up(p) { if (press) drop(p); },
    draw(dt) {
      C.tick(dt);
      const live = C.live() || (!own && K.t < 0);
      P.set(C.flat ? 4.25 : 0, 0, C.flat ? -2.3 : 0);
      Y.cat.position.set(C.flat ? 2.15 : -1.5, -0.6 + Y.cat.up * 1.15 + Math.abs(Math.sin(Y.cat.hop * PI * 3)) * 0.16, C.flat ? 0.5 : 2.45);
      Object.assign(S.ins, live ? { top: C.flat ? 46 : 160, bottom: C.flat ? 4 : 34, left: C.flat ? 150 : 0 } : C.rest);
      if (live && !(own && !C.day.on)) Object.assign(S.goal, VIEW());
      if (press && (!live || (!own && K.done))) drop0();
      S.aim(dt); work(dt); cook(dt);
      for (const q of Y.trays) { q.up = Math.max(0, q.up - dt * 4); q.pile.scale.setScalar(1 + Math.sin(q.up * PI) * 0.07); }
      Y.update(dt, C.clock, live ? heat : 0.4);
      marks(); coach(dt);
      K.box.style.setProperty("--pad", `${(C.h - px(0, COUNTER.y, COUNTER.z + 0.42)[1] - 32).toFixed(0)}px`);
      C.paint(dt); S.show(dt);
    },
    destroy() { for (const s of [jaz, boil, blaze, pour]) s.stop(); [...all].forEach((q) => q.dispose()); C.game.destroy(); },
  };
  return game;
});
