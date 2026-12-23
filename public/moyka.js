// 🚿 3D Avtomoyka: loyni suv bilan yuvasiz, dog'ga ko'pik sepib gubka bilan ishqalaysiz, latta bilan yaltiratasiz va kalitni egasiga uzatasiz.
import { run, clamp, rng } from "./kit.js";
import { sfx, stream } from "./sfx.js";
import { THREE, studio, signboard, cozy, tiles, soft, lathe, tex, put, fuse, mat, box, cyl, VC, rad } from "./craft-3d.js";
import { craft, ease } from "./craft.js";
import { Car, PARTS } from "./moyka-car.js";
import { BIZ, judge, step, SAYS, GRUMBLE, LABEL } from "./moyka-sim.js";
import { bankOf } from "./shop.js";
export const wallet = (api) => bankOf(BIZ, api);

const LEN = 150, TOP = 0.13, WALL = -4.2;
const TOOLS = [["suv", "💦", "Suv"], ["kopik", "🫧", "Ko'pik"], ["gubka", "🧽", "Gubka"], ["latta", "🧻", "Latta"]];
const TIPS = { suv: "💦 Suvni tanlang va loyni yuving", kopik: "🫧 Dog'lar ustiga ko'pik seping", gubka: "🧽 Ko'pikli dog'ni gubka bilan ishqalang", chay: "💦 Ko'pikni suv bilan chayib tashlang", latta: "🧻 Latta bilan ishqalab yaltirating", kalit: "🔑 Tayyor! Kalitni oxirigacha suring", turn: "👉 Bo'sh joydan surib, mashinani aylantiring" };
const HAND = { chay: "suv" }; // chayish ham suv bilan

/** Moyka zali: aylanadigan stol, mijoz turadigan oyna, cho'tkalar. */
function bay(S, up, sign) {
  const { scene, add } = S, gold = !!up.gold, blue = gold ? "#e0a92e" : "#2a7fd6", live = [];
  S.light.position.set(-3.5, 9, 6.5);
  add(new THREE.PlaneGeometry(40, 26), mat({ map: tiles(2, "#465768", "#3c4b5a", "#222c35", [20, 13]), roughness: 0.26, metalness: 0.2 }), scene, false).rotation.x = -Math.PI / 2;
  const sh = new THREE.Shape(), hole = new THREE.Path();
  sh.moveTo(-18, 0); sh.lineTo(18, 0); sh.lineTo(18, 10); sh.lineTo(-18, 10);
  hole.moveTo(-1.75, 1.42); hole.lineTo(-1.75, 3.3); hole.lineTo(1.75, 3.3); hole.lineTo(1.75, 1.42); sh.holes.push(hole);
  add(new THREE.ShapeGeometry(sh), mat({ map: tiles(4, "#e3f1f8", "#cfe5f0", "#9fbccb", [0.5, 0.5]), roughness: 0.3 }), scene, false).position.z = WALL;
  // idora: javonda shampunlar
  const office = add(new THREE.PlaneGeometry(9, 4.6), new THREE.MeshBasicMaterial({ map: tex(512, 256, (g) => {
    const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, "#ffd9a0"); l.addColorStop(1, "#b5713c"); g.fillStyle = l; g.fillRect(0, 0, 512, 256);
    for (const y of [84, 150]) { g.fillStyle = "#6b3f22"; g.fillRect(40, y, 432, 8); for (let x = 52; x < 460; x += 21) { const h = 24 + ((x * 7) % 19); g.fillStyle = ["#2a7fd6", "#ff5f8f", "#2ec27e", "#ffc233", "#8a5cf0"][(x + y) % 5]; g.beginPath(); g.roundRect(x, y - h, 14, h, 4); g.fill(); g.fillStyle = "#ffffffb0"; g.fillRect(x + 2, y - h * 0.6, 10, 7); g.fillStyle = "#2b211a"; g.fillRect(x + 4, y - h - 5, 6, 6); } }
  }), toneMapped: false }), scene, false);
  office.position.set(0, 2.5, -7);
  add(fuse([
    [put(box(3.95, 0.13, 0.62, 0.05), 0, 1.36, WALL + 0.1), "#f6fbff"], [put(box(0.16, 1.95, 0.24, 0.04), -1.83, 2.36, WALL + 0.06), blue], [put(box(0.16, 1.95, 0.24, 0.04), 1.83, 2.36, WALL + 0.06), blue], [put(box(3.82, 0.16, 0.24, 0.04), 0, 3.36, WALL + 0.06), blue],
    ...Array.from({ length: 10 }, (_, i) => [put(box(0.41, 0.05, 0.75, 0.02), -1.85 + i * 0.41, 3.62, WALL + 0.38, 0.5), i % 2 ? "#ffffff" : blue]),
    [put(box(36, 0.34, 0.05, 0.02), 0, 0.17, WALL + 0.03), "#2c4a63"],
    // nasos va bochkalar
    [put(box(0.7, 1.05, 0.55, 0.08), 3.05, 0.52, WALL + 0.45), blue], [put(cyl(0.2, 0.2, 0.06), 3.05, 0.78, WALL + 0.74, Math.PI / 2), "#f6fbff"], [put(box(0.02, 0.14, 0.02, 0.005), 3.09, 0.82, WALL + 0.78, 0, 0, -0.7), "#e5263f"], [put(new THREE.TorusGeometry(0.33, 0.06, 8, 26), 3.05, 1.55, WALL + 0.12), "#1c2a36"], [put(new THREE.TorusGeometry(0.25, 0.06, 8, 26), 3.05, 1.55, WALL + 0.18), "#24364a"],
    [put(cyl(0.34, 0.34, 0.95), -3.05, 0.48, WALL + 0.5), "#ff6fae"], [put(cyl(0.35, 0.35, 0.09), -3.05, 0.72, WALL + 0.5), "#ffffff"], [put(cyl(0.35, 0.35, 0.09), -3.05, 0.26, WALL + 0.5), "#ffffff"], [put(cyl(0.29, 0.29, 0.75), -3.72, 0.38, WALL + 0.42), "#3fc3e6"],
  ]), VC({ roughness: 0.35, metalness: gold ? 0.35 : 0 }));
  for (const x of [-4.6, 4.6]) { // aylanma cho'tkalar
    const c = x < 0 ? "#1f6fd6" : "#e5405f", b = add(lathe(Array.from({ length: 74 }, (_, i) => [(i % 2 ? 0.5 : 0.68) + Math.sin(i * 0.9) * 0.02, 0.2 + i * 0.045]), 22), mat({ roughness: 1, map: tex(128, 128, (g) => { g.fillStyle = "#f4f8fb"; g.fillRect(0, 0, 128, 128); g.strokeStyle = c; g.lineWidth = 34; for (const q of [-128, 0, 128]) { g.beginPath(); g.moveTo(q - 20, 148); g.lineTo(q + 148, -20); g.stroke(); } }, [2, 3]) }));
    b.position.set(x, 0, WALL + 0.95);
    live.push((dt) => (b.rotation.y += dt * (0.4 + room.rush * 9) * Math.sign(x)));
  }
  const s = signboard(sign, { w: 4.7, neon: !!up.neon, gold, tint: ["#1764b8", "#ffffff"], glow: "#2fb4ff" });
  s.position.set(0, 4.42, WALL + 0.06); scene.add(s);
  add(fuse([[put(box(5, 0.07, 0.07, 0.03), 0, 5.35, WALL + 0.1), "#ffffff"]]), new THREE.MeshBasicMaterial({ color: "#e8f8ff" }), scene, false);
  // aylanma stol
  const ring = add(new THREE.PlaneGeometry(5.6, 5.6), mat({ transparent: true, roughness: 0.5, map: tex(512, 512, (g) => { g.lineWidth = 22; for (let i = 0; i < 48; i++) { g.strokeStyle = i % 2 ? "#ffc61a" : "#1a1d22"; g.beginPath(); g.arc(256, 256, 232, i * 0.1309, i * 0.1309 + 0.132); g.stroke(); } }) }), scene, false);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012;
  const table = new THREE.Group(); scene.add(table);
  add(fuse([[put(cyl(2.24, 2.3, 0.12, 72), 0, 0.06, 0), gold ? "#d9a520" : "#8794a3"], ...Array.from({ length: 24 }, (_, i) => [put(box(1.35, 0.02, 0.05, 0.008), Math.cos(i * 0.2618) * 1.45, 0.125, Math.sin(i * 0.2618) * 1.45, 0, -i * 0.2618), "#5d6a78"]), [put(cyl(0.5, 0.5, 0.02, 32), 0, 0.125, 0), "#5d6a78"]]), VC({ roughness: 0.35, metalness: 0.6 }), table);
  const puddle = add(new THREE.CircleGeometry(2.1, 40), new THREE.MeshStandardMaterial({ map: soft(), color: "#4a2d14", roughness: 0.1, transparent: true, opacity: 0, depthWrite: false }), scene, false);
  puddle.rotation.x = -Math.PI / 2; puddle.position.y = 0.142;
  const hall = new THREE.Group(); hall.position.set(0, 1.42, WALL + 0.52); hall.scale.setScalar(0.55); scene.add(hall);
  live.push(cozy(S, up, { sofa: [0, 0, WALL + 0.75, 0, 0.8], tea: [2.15, 0, WALL + 0.6, -0.2, 0.85], music: [-2.15, 0, WALL + 0.55, 0.2, 0.75] }));
  const room = { hall, table, puddle, rush: 0, update(dt, t) { room.rush = Math.max(0, room.rush - dt); live.forEach((f) => f(dt, t)); } };
  return room;
}

/** Suv va ko'pik oqimi: oxiri tegayotgan nuqtada, ichida to'lqin yuradi. */
const JET = {
  vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: `uniform float t, L; uniform vec3 c; varying vec2 v; float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { float s = n(vec2(v.x * 9., v.y * L * 1.6 - t * 17.)), q = n(vec2(v.x * 17. + 4., v.y * L * 4. - t * 26.)); gl_FragColor = vec4(mix(c, vec3(1.), s * .6 + q * .4), .28 + .5 * smoothstep(.3, .9, s * .6 + q * .5)); }`,
};

export const mount = (el, ctx) => run(el, ctx, { dim: 3, hud: false, len: ctx.career ? Infinity : LEN, icon: "🚿", hint: "", btns: [["l", "↺", "l", "Chapga aylantirish"], ["r", "↻", "r", "O'ngga aylantirish"]] }, (K) => {
  const own = !!ctx.career, bank = wallet(ctx.api), up = own ? bank.d.up : {}, sign = !own ? "MOYKA 24/7" : ctx.names[0] ? `${ctx.names[0]} moykasi` : "Mening avtomoykam";
  const S = studio(K, { sky: ["#29485e", "#101c26"], bit: new THREE.IcosahedronGeometry(0.5, 0), env: 0.6, sun: 2.4, hemi: 1, cam: { y: 1.9, el: 13, w: 6.4, h: 5.4 } }), B = bay(S, up, sign), v = new THREE.Vector3(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  let cur = null, tool = "", press = null, yaw = 0, spin = 0, elev = K.el.clientHeight < 430 ? 20 : 27, seed = ctx.seed || 1, checkT = 0, sweep = 9, streak = 0, last = null, idle = 0, muddy = 0;

  const C = craft(K, ctx, {
    S, biz: BIZ, len: LEN, hall: B.hall, seats: [0], door: [8, -8], wait: 100, botTime: [24, 34], parts: LABEL, says: SAYS, grumble: GRUMBLE, say: [44, 4],
    head: (g) => { g.man.head.getWorldPosition(v); return S.screen(v.x, v.y + 0.35, v.z); },
    card: (o) => `<b>${o.vip ? "⭐ " : ""}${o.car.name}</b><span class="cr-need"><q data-s="suv">💦</q>${o.spots ? `<q data-s="gubka">🧽<s>${o.spots}</s></q>` : ""}${o.shine ? `<q data-s="latta">✨</q>` : ""}</span><small>${o.price * (o.vip ? 2 : 1)} ming</small>`,
    come: arrive, lost: (g) => { if (cur?.g === g) { cur.ready = false; C.busy = true; away(cur.car); } },
    open: () => Object.assign(S.goal, VIEW()), close: () => Object.assign(S.goal, LOBBY),
    snap: () => (cur ? [cur.g.o.car.color, +cur.car.clean.toFixed(2), ["suv", "kopik", "gubka", "latta", "kalit"].indexOf(HAND[task()] || task())] : 0),
    botPic: (f, o) => [o.car.color, Math.min(1, f * 1.7), f < 0.6 ? 0 : f < 0.8 ? 2 : 3], mini,
  });
  const LOBBY = { y: C.w < C.h ? 0.8 : 1.9, el: 13, w: 6.4, h: 5.4 }, VIEW = () => ({ y: C.w > C.h ? 1.12 : 0.85, el: elev, w: 4.4, h: C.w > C.h ? 3.9 : 3.5 });
  if (!own) { Object.assign(S.goal, VIEW()); Object.assign(S.cam, S.goal); }

  // ───────────── asboblar ─────────────
  C.bar.innerHTML = `<div class="cr-tools">${TOOLS.map(([k, icon, name]) => `<button data-a="tool" data-i="${k}" aria-label="${name}"><b>${icon}</b><small>${name}</small></button>`).join("")}</div>`;
  const btn = Object.fromEntries(TOOLS.map(([k], i) => [k, C.bar.firstChild.children[i]])), slide = C.slider("🔑 Kalitni uzating", deliver);
  C.bar.append(slide);
  C.acts.tool = (k) => { tool = k; sfx("click"); idle = 0; C.tip(""); };
  const jetMat = new THREE.ShaderMaterial({ ...JET, uniforms: { t: { value: 0 }, L: { value: 1 }, c: { value: new THREE.Color("#8fd4ff") } }, transparent: true, depthWrite: false });
  const jet = S.add(cyl(0.085, 0.022, 1, 14, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), jetMat, S.scene, false), gun = new THREE.Group(), aim = V(0, 0.8, 1), nozzle = V(0, 0, 0);
  jet.receiveShadow = false; S.scene.add(gun);
  S.add(fuse([[put(cyl(0.035, 0.035, 1.2, 14), 0, 0, 0.75, Math.PI / 2), "#dbe3ec"], [put(cyl(0.05, 0.07, 0.2, 14), 0, 0, 1.36, Math.PI / 2), "#ffb020"], [put(box(0.15, 0.19, 0.5, 0.05), 0, 0, 0.05), "#1f6fd6"], [put(box(0.12, 0.42, 0.16, 0.05), 0, -0.26, -0.1, 0.3), "#1a1d22"], [put(box(0.05, 0.17, 0.05, 0.02), 0, -0.17, 0.12, 0.2), "#ffb020"], [put(box(0.02, 0.05, 0.3, 0.01), 0, 0.12, 0.05), "#ffffff"]]), VC({ roughness: 0.3, metalness: 0.2 }), gun, false);
  const tank = S.add(fuse([[put(cyl(0.16, 0.19, 0.42, 20), 0, -0.36, 0.42), "#ffffff"], [put(cyl(0.165, 0.18, 0.14, 20), 0, -0.36, 0.42), "#ff6fae"], [put(cyl(0.08, 0.1, 0.12, 14), 0, -0.1, 0.42), "#1a1d22"]]), VC({ roughness: 0.3 }), gun, false);
  const sponge = S.add(fuse([[put(box(0.5, 0.34, 0.13, 0.06), 0, 0, 0.12), "#ffd23f"], [put(box(0.5, 0.34, 0.07, 0.03), 0, 0, 0.035), "#2f9e56"], ...[[-0.14, 0.08], [0.1, -0.07], [0.17, 0.09], [-0.05, -0.1], [0.02, 0.06]].map(([x, y]) => [put(cyl(0.022, 0.022, 0.02, 8), x, y, 0.183, Math.PI / 2), "#d9a81f"])]), VC({ roughness: 0.9 }));
  const cloth = S.add(fuse([[put(box(0.62, 0.44, 0.07, 0.05), 0, 0, 0.05), "#39c6e6"], [put(box(0.46, 0.34, 0.08, 0.05), 0.02, 0.01, 0.11, 0.1, 0, 0.2), "#7fe0f2"], [put(box(0.3, 0.24, 0.07, 0.05), -0.04, 0, 0.16, -0.1, 0, -0.3), "#b8f0fa"]]), VC({ roughness: 1 }));
  const water = stream({ f: 2700, q: 0.4, vol: 0.4 }), foamy = stream({ f: 5200, q: 0.6, vol: 0.2 }), rub = stream({ f: 1500, q: 1.1, vol: 0.34 });
  const LIFT = matchMedia("(pointer: coarse)").matches ? 38 : 0; // barmoq ish joyini to'sib qo'ymasin

  // ───────────── mashina keladi va ketadi ─────────────
  const roll = (car, x) => { car.root.position.x = x; for (const w of car.wheels) w.rotation.z = -x / car.M.R; };
  async function arrive(g) {
    const R = rng((seed += 7919)), car = new Car({ ...g.o.car, dirt: g.o.dirt }, R);
    car.spill(R, g.o.spots);
    cur = { g, car, ready: false, n: 0, t: C.clock, marks: car.spots.map(() => C.marks.appendChild(document.createElement("span"))), loot: [] };
    for (let i = 0; cur.loot.length < g.o.loot && i < 300; i++) { const k = Math.floor(R() * car.n); if (car.part[k] < 6 && car.N[k * 3 + 1] > -0.1 && car.mud[k] > 0.5) cur.loot.push(k); }
    B.table.add(car.root); car.root.position.set(-9, TOP, 0); yaw = spin = 0;
    while (!car.paint()) await C.tween(0.001);
    B.rush = 1.6; sfx("rev");
    await C.tween(1.35, (k) => roll(car, -9 * (1 - k) ** 2.6));
    sfx("honk", { vol: 0.6 });
    await C.tween(0.55, (k) => { yaw = ease(k) * -0.62; car.body.rotation.z = Math.sin(k * 6.28) * -0.025 * (1 - k); });
    car.body.rotation.z = 0; car.check(); cur.ready = true; idle = 2; hidden = {};
  }
  async function away(car) {
    const a = yaw, b = Math.round(yaw / (2 * Math.PI)) * 2 * Math.PI;
    cur.marks.forEach((m) => m.remove());
    await C.tween(0.4, (k) => (yaw = a + (b - a) * ease(k)));
    sfx("honk"); sfx("rev"); B.rush = 1.4;
    await C.tween(1, (k) => roll(car, 10 * k * k));
    car.dispose(); cur = null; C.busy = false;
  }
  async function deliver() {
    if (!cur?.ready || C.panelOn || !C.live()) return;
    const { g, car } = cur;
    if (car.clean < 0.3) { C.tip("Avval mashinani yuving! 💦"); return sfx("lose", { vol: 0.4 }); }
    cur.ready = false; C.busy = true; press = null;
    car.check();
    const j = judge(car, g.o), p = C.settle(g, j);
    if (p.good) { sweep = -4; sfx("sparkle"); for (let i = 0; i < 5; i++) S.burst((Math.random() - 0.5) * 3, 1.6, (Math.random() - 0.5) * 1.4, { n: 7, colors: ["#ffd23f", "#ffffff", "#7fe3ff"], speed: 2, up: 2.6, size: 0.09, life: 0.9 }); }
    spin = 1.6;
    await C.panel(j, p);
    C.leave(g, p.good ? "wow" : p.bad ? "mad" : "calm");
    away(car);
  }

  // ───────────── nur mashinaning qayeriga tegadi ─────────────
  const inv = new THREE.Matrix4(), o = V(0, 0, 0), d = V(0, 0, 0);
  const local = () => inv.copy(cur.car.body.matrixWorld).invert();
  const spot = (px, py) => { const r = S.ray(px, py).ray; o.copy(r.origin).applyMatrix4(local()); d.copy(r.direction).transformDirection(inv); const h = cur.car.pick(o, d); return h && { ...h, d: d.clone() }; };
  const outside = (px, py) => { const r = S.ray(px, py).ray, a = r.direction.y < 0 ? -r.origin.y / r.direction.y : 99, b = r.direction.z < 0 ? (WALL - r.origin.z) / r.direction.z : 99; return r.at(Math.min(a, b), V(0, 0, 0)); };
  const world = (x, y, z) => v.set(x, y, z).applyMatrix4(cur.car.body.matrixWorld);

  /** Asbob h nuqtaga dt soniya tegdi, L — shu orada yurgan yo'li. Nima o'zgarganini qaytaradi. */
  function touch(h, dt, L) {
    const { car } = cur, { mud, stain, foam, wet, shine } = car, G = C.gear, r = { got: 0, dry: 0, dirty: 0, n: 0 };
    if (tool === "suv") car.brush(h, G.r, h.d, (i, k) => { const q = k * dt, m = Math.min(mud[i], q * 5.2 * G.pow * (1 + foam[i])); mud[i] -= m; r.got += m; foam[i] = Math.max(0, foam[i] - q * 6); stain[i] = Math.max(0, stain[i] - q * 0.08); wet[i] = Math.min(1, wet[i] + q * 6); r.n++; });
    if (tool === "kopik") car.brush(h, G.fr, h.d, (i, k) => { const q = k * dt; foam[i] = Math.min(1, foam[i] + q * 4.5); mud[i] = Math.max(0, mud[i] - q * 0.4); shine[i] *= 1 - q; r.n++; });
    if (tool === "gubka") car.brush(h, 0.36, h.d, (i, k) => { const q = k * L; if (mud[i] > 0.4) r.dirty++; if (foam[i] > 0.18) { const s = Math.min(stain[i], q * 1.9 * G.rub); stain[i] -= s; r.got += s; foam[i] = Math.max(0, foam[i] - q * 0.2); } else if (stain[i] > 0.2) r.dry++; r.n++; });
    if (tool === "latta") car.brush(h, G.cr, h.d, (i, k) => { const q = k * L; foam[i] = Math.max(0, foam[i] - q * 0.9); wet[i] = Math.max(0, wet[i] - q * 2.4); if (mud[i] > 0.25 || stain[i] > 0.25) r.dirty++; else { const s = Math.min(1 - shine[i], q * 1.7 * G.buff); shine[i] += s; r.got += s; } r.n++; });
    return r;
  }

  function work(dt, t) {
    const on = press?.mode === "tool" && cur?.ready && C.live() && !!tool, jetting = on && (tool === "suv" || tool === "kopik"), wipe = on && !jetting;
    let h = null, speed = 0;
    if (on) {
      const px = K.ptr.px, py = K.ptr.py - LIFT;
      h = spot(px, py);
      const to = h ? world(h.x, h.y, h.z).clone() : outside(px, py);
      aim.lerp(to, jetting ? 1 - Math.exp(-dt * 30) : 1);
      if (h) {
        // barmoq tez yursa ham oraliq joylar qolib ketmaydi
        const from = last && Math.hypot(h.x - last.x, h.y - last.y, h.z - last.z) < 1.4 ? last : h, L = Math.hypot(h.x - from.x, h.y - from.y, h.z - from.z), n = clamp(Math.ceil(L / 0.22), 1, 5), r = { got: 0, dry: 0, dirty: 0, n: 0 };
        for (let i = 1; i <= n; i++) { const q = i / n, s = touch({ x: from.x + (h.x - from.x) * q, y: from.y + (h.y - from.y) * q, z: from.z + (h.z - from.z) * q, d: h.d }, dt / n, L / n); for (const k in r) r[k] += s[k]; }
        speed = L / dt; last = h; C.touched = C.clock; idle = 0;
        if (tool === "suv") {
          muddy = Math.min(1, muddy + r.got * 0.0012);
          S.burst(to.x, to.y, to.z, { n: r.got > 2 ? 3 : 2, colors: r.got > 2 ? ["#7a4d24", "#5b3818", "#cfeaff"] : ["#dff4ff", "#9fd8ff"], speed: 2.4, up: 1.3, size: 0.07, life: 0.5, g: 11 });
        } else if (tool === "kopik") S.burst(to.x, to.y, to.z, { n: 2, colors: ["#ffffff", "#ffd6ea", "#d6efff"], speed: 0.9, up: 0.7, size: 0.11, life: 0.6, g: 3 });
        else if (r.got > 0.02) { S.burst(to.x, to.y, to.z, { n: 1, colors: tool === "gubka" ? ["#ffffff", "#e6f6ff"] : ["#fff7c9", "#ffffff"], speed: 1.2, up: 0.8, size: tool === "gubka" ? 0.09 : 0.05, life: 0.5, g: 2 }); }
        if (wipe && r.n && (r.dirty > r.n * 0.45 || r.dry > 4) && r.got < 0.02 && L > 0.01) { idle = 0; if (C.clock - (work.told || 0) > 2.5) { work.told = C.clock; C.tip(tool === "latta" ? "Avval loy va dog'ni ketkazing" : r.dry > 4 ? "🫧 Quruq gubka ketkazmaydi — ko'pik seping" : "💦 Avval loyini yuving"); } }
        if (wipe && L > 0.02) { const f = Math.sign((h.x - from.x) + (h.y - from.y) + (h.z - from.z)); if (f && f !== work.way) { work.way = f; sfx("squeak", { vol: 0.5, pitch: 0.7 + Math.random() * 0.5 }); } }
        for (const k of [...cur.loot]) if (cur.car.mud[k] < 0.12) { cur.loot.splice(cur.loot.indexOf(k), 1); const q = cur.car.P.subarray(k * 3, k * 3 + 3), p = world(...q), s = S.screen(p.x, p.y, p.z); C.gift(4, ...s); S.burst(p.x, p.y, p.z, { n: 10, colors: ["#ffd23f", "#fff3b0"], speed: 1.8, up: 2.4, size: 0.08 }); }
      } else last = null;
      if (jetting && Math.random() < dt * 20) S.puff(to.x, to.y, to.z, { size: 0.5, a: tool === "suv" ? 0.22 : 0.3, up: 0.35, spread: 0.35, life: 0.8 });
    } else last = null;
    // asboblarning o'zi
    const [w, hh] = S.size(), show = jetting || (cur?.ready && (tool === "suv" || tool === "kopik"));
    gun.visible = show; tank.visible = tool === "kopik"; jet.visible = jetting;
    if (show) {
      const r = S.ray(C.flat ? w * 0.62 : w * 0.8, hh - (C.flat ? 60 : S.ins.bottom + 52)).ray, D = S.camera.position.distanceTo(v.set(0, 0.8, 0));
      r.at(D * 0.62, gun.position);
      if (jetting) gun.position.addScaledVector(v.set(Math.random() - 0.5, Math.random() - 0.5, 0), 0.02);
      gun.lookAt(aim); gun.scale.setScalar(D / 15);
      gun.updateMatrixWorld(); nozzle.set(0, 0, 1.45).applyMatrix4(gun.matrixWorld);
      const L = nozzle.distanceTo(aim);
      jet.position.copy(nozzle); jet.lookAt(aim); jet.scale.set(tool === "kopik" ? 1.7 : C.gear.r * 2.4, tool === "kopik" ? 1.7 : C.gear.r * 2.4, L);
      Object.assign(jetMat.uniforms.t, { value: t * (tool === "kopik" ? 0.6 : 1) }); jetMat.uniforms.L.value = L; jetMat.uniforms.c.value.set(tool === "kopik" ? "#ffd9ec" : "#8fd4ff");
    }
    for (const [m, k] of [[sponge, "gubka"], [cloth, "latta"]]) {
      m.visible = wipe && tool === k && !!h;
      if (m.visible) { world(h.x, h.y, h.z); m.position.copy(v); const n = V(...h.n).transformDirection(cur.car.body.matrixWorld); m.lookAt(v.add(n)); m.rotateZ(Math.sin(t * 19) * Math.min(0.35, speed * 0.05)); m.scale.setScalar(k === "latta" ? C.gear.cr * 1.9 : 1); }
    }
    water.set(jetting && tool === "suv" ? 1 : 0, h ? 1.15 : 0.75); foamy.set(jetting && tool === "kopik" ? 1 : 0); rub.set(wipe && h ? Math.min(1, speed * 0.16) : 0, tool === "latta" ? 1.5 : 1);
  }

  // ───────────── natija: tugagan qismlar ─────────────
  function progress() {
    const { car, g } = cur, now = car.check(), at = (p) => { world(...car.mid[p]); return S.screen(v.x, v.y, v.z); };
    for (const p of now.mud) { cur.n++; C.float(`✓ ${PARTS[p]}`, ...at(p), "ok"); sfx("star", { pitch: 0.9 + cur.n * 0.09 }); sweep = -4; navigator.vibrate?.(14); }
    if (now.mud.length && car.clean > 0.999) { K.say(g.o.spots ? "🧽 Endi dog'lar!" : "✨ Top-toza!", "#7fe3ff"); sfx("sparkle"); }
    for (const q of now.spots) { const p = world(q.x, q.y, q.z), s = S.screen(p.x, p.y, p.z); C.float("✓ Dog' ketdi", ...s, "ok"); S.burst(p.x, p.y, p.z, { n: 12, colors: ["#ffffff", "#bdeaff", "#ffd23f"], speed: 1.8, up: 1.6, size: 0.08 }); sfx("place", { pitch: 1.2 }); navigator.vibrate?.(14); }
    if (g.o.shine) for (const p of now.shine) { C.float(`✨ ${PARTS[p]}`, ...at(p), "gold"); sfx("sparkle", { vol: 0.8, pitch: 0.9 + p * 0.05 }); sweep = -4; }
    const need = { suv: car.clean > 0.999, gubka: car.spotless > 0.999, latta: car.bright > 0.999 };
    g.tag.querySelectorAll("[data-s]").forEach((n) => n.classList.toggle("ok", need[n.dataset.s]));
    const soaped = car.spots.length ? car.spots.filter((q) => q.done || q.soap > 0.22).length / car.spots.length : 0, k = { suv: car.clean, kopik: soaped, gubka: g.o.spots ? car.spotless : 0, latta: g.o.shine ? car.bright : 0 }, use = { suv: true, kopik: g.o.spots, gubka: g.o.spots, latta: g.o.shine };
    for (const [n] of TOOLS) { btn[n].style.setProperty("--k", k[n].toFixed(3)); btn[n].classList.toggle("ok", k[n] > 0.999); btn[n].classList.toggle("off", !use[n]); }
  }
  const task = () => (!cur?.ready ? "wait" : step(cur.car, cur.g.o));

  /** Ishlash kerak bo'lgan joy ekranda qayerda? Ko'rinmasa — null: mashinani burish kerak. */
  let hidden = {};
  function look(what, tries = 0) {
    const { car } = cur, { mud, stain, foam, shine, part, P, N } = car, want = { suv: (i, p) => !car.done[p] && mud[i] > 0.3, chay: (i) => foam[i] > 0.12, kopik: (i) => stain[i] > 0.3 && foam[i] < 0.3, gubka: (i) => stain[i] > 0.25 && foam[i] > 0.2, latta: (i, p) => !car.gleam[p] && shine[i] < 0.6 }[what];
    if (!want) return null;
    const eye = o.copy(S.camera.position).applyMatrix4(local()), near = last || { x: 0, y: 1, z: 0 };
    let best = -9, at = -1;
    for (let i = 0; i < car.n; i += 3) {
      const p = part[i], k = i * 3;
      if (p > 6 || !want(i, p)) continue;
      const x = eye.x - P[k], y = eye.y - P[k + 1], z = eye.z - P[k + 2], face = (N[k] * x + N[k + 1] * y + N[k + 2] * z) / Math.hypot(x, y, z), s = face - Math.hypot(P[k] - near.x, P[k + 1] - near.y, P[k + 2] - near.z) * 0.3;
      if (face > 0.3 && s > best && !(hidden[i] > C.clock)) { best = s; at = k; }
    }
    if (at < 0) return null;
    const p = world(P[at], P[at + 1], P[at + 2]), q = S.screen(p.x, p.y, p.z), h = spot(...q);
    if (h && Math.hypot(h.x - P[at], h.y - P[at + 1], h.z - P[at + 2]) < 0.32) return q;
    hidden[at / 3] = C.clock + 4; // boshqa narsa to'sib turibdi: keyingisini qidiramiz
    return tries < 6 ? look(what, tries + 1) : null;
  }

  function coach(dt) {
    idle += dt;
    const k = task(), t = HAND[k] || k, busy = press || C.panelOn || !C.live() || k === "wait", fresh = C.hints > 0;
    for (const [n] of TOOLS) { btn[n].classList.toggle("on", n === tool); btn[n].classList.toggle("call", !busy && fresh && n === t && n !== tool); }
    slide.classList.toggle("off", !cur?.ready || !C.live()); slide.classList.toggle("go", k === "kalit");
    if (busy || idle < (fresh ? 1 : 7)) return C.point(null);
    const box = K.box.getBoundingClientRect(), mid = (n) => { const r = n.getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]; }, w = Math.sin(C.clock * 3.4);
    if (k === "kalit") { const [x, y] = mid(slide), L = slide.clientWidth * 0.36; C.point([x - L + ((C.clock * 0.7) % 1) * L * 2, y]); C.tip(TIPS.kalit); return; }
    if (tool !== t) { C.point(mid(btn[t])); C.tip(TIPS[k]); return; }
    const q = look(k);
    if (q) { C.point([q[0] + w * 26, q[1] + LIFT + Math.cos(C.clock * 2.6) * 10]); C.tip(TIPS[k].replace("Suvni tanlang va loyni yuving", "Bosib turib loyni yuving")); } else { C.point([C.w / 2 + w * 70, C.h - S.ins.bottom - 24]); C.tip(TIPS.turn); }
  }

  /** Raqib nima qilyapti: mashina rangi, tozaligi va qo'lidagi asbob. */
  function mini(g, [c, k, s]) {
    g.fillStyle = "#2b4a61"; g.fillRect(0, 0, 88, 88); g.fillStyle = "#8794a3"; g.beginPath(); g.ellipse(44, 70, 40, 9, 0, 0, 7); g.fill();
    const body = new Path2D("M6 64 L6 50 Q7 43 16 42 L24 41 L33 27 Q35 24 40 24 L58 24 Q62 24 64 27 L73 42 Q82 44 82 52 L82 64 Z");
    g.fillStyle = c; g.fill(body); g.fillStyle = "#17202b"; g.fill(new Path2D("M31 41 L38 30 L47 30 L47 41 Z M51 41 L51 30 L59 30 L67 41 Z"));
    g.save(); g.clip(body); g.fillStyle = "#6b4322"; g.fillRect(6 + 76 * k, 0, 82, 88); g.restore();
    for (const x of [24, 65]) { g.fillStyle = "#15181d"; g.beginPath(); g.arc(x, 64, 9, 0, 7); g.fill(); g.fillStyle = k > 0.95 ? "#e6edf4" : "#7a5a38"; g.beginPath(); g.arc(x, 64, 4.5, 0, 7); g.fill(); }
    g.font = "20px sans-serif"; g.textAlign = "center"; g.fillText(["💦", "🫧", "🧽", "🧻", "🔑"][s] || "", 70, 19);
  }

  const game = {
    ...C.game, C, S, look, task, get cur() { return cur; }, get tool() { return tool; }, get yaw() { return yaw; }, LIFT,
    step() {},
    down(p) {
      idle = 0;
      if (!cur?.ready || !C.live() || C.panelOn) return;
      const h = spot(p.px, p.py - LIFT) || spot(p.px, p.py);
      if (h && !tool) { C.tip("👇 Avval asbob tanlang"); return; }
      press = { mode: h ? "tool" : "turn", x: p.px, y: p.py, t: C.clock }; last = null; spin = 0;
    },
    move(p) {
      if (press?.mode !== "turn") return;
      const dx = p.px - press.x, dy = p.py - press.y, dt = Math.max(0.008, C.clock - press.t);
      yaw += dx * 0.0115; spin = spin * 0.6 + (dx * 0.0115 / dt) * 0.4; elev = clamp(elev + dy * 0.14, 8, 64); Object.assign(press, { x: p.px, y: p.py, t: C.clock }); idle = 0;
    },
    up() { if (press?.mode === "turn" && C.clock - press.t > 0.08) spin = 0; press = null; },
    draw(dt, t) {
      C.tick(dt);
      const turn = (K.keys.r ? 1 : 0) - (K.keys.l ? 1 : 0);
      if (turn && cur?.ready) { spin = turn * 2.3; idle = 0; }
      if (press?.mode !== "turn") { if (cur?.ready || C.panelOn) yaw += spin * dt; if (!turn) spin *= Math.exp(-dt * (C.panelOn ? 0.5 : 4)); }
      B.table.rotation.y = yaw; B.table.updateMatrixWorld(true);
      const live = C.live() || (!own && K.t < 0);
      S.ins.top = C.flat ? 46 : 92; S.ins.bottom = live ? (C.flat ? 14 : C.bar.offsetHeight + 34) : 14; S.ins.right = C.flat ? 190 : 0; S.ins.left = C.flat ? 150 : 0;
      if (live && !(own && !C.day.on)) Object.assign(S.goal, VIEW(), C.panelOn ? { el: 20 } : {});
      S.aim(dt);
      work(dt, C.clock);
      if (cur) {
        cur.car.u.uSweep.value = sweep; sweep = Math.min(9, sweep + dt * 9);
        if (cur.ready && (checkT -= dt) <= 0) { checkT = 0.12; progress(); }
        cur.car.update(dt);
        cur.car.spots.forEach((q, i) => { // dog' belgisi: loyi ketgan bo'lsa va ko'rinib tursa
          const m = cur.marks[i], p = world(q.x, q.y, q.z).clone(), n = V(...q.n).transformDirection(cur.car.body.matrixWorld), [x, y] = S.screen(p.x, p.y, p.z), on = cur.ready && !q.done && !press && n.dot(v.copy(S.camera.position).sub(p).normalize()) > 0.15 && q.ids.reduce((a, k) => a + cur.car.mud[k], 0) < q.ids.length * 0.35;
          m.classList.toggle("on", on); m.textContent = q.soap > 0.22 ? "🧽" : "🫧"; m.style.transform = `translate(${x.toFixed(0)}px,${(y - 26).toFixed(0)}px)`;
        });
      }
      muddy *= Math.exp(-dt * 0.35); B.puddle.material.opacity = muddy * 0.75; B.puddle.scale.setScalar(0.5 + muddy * 0.5);
      B.update(dt, C.clock);
      C.bar.style.visibility = live && !C.panelOn ? "" : "hidden";
      K.box.style.setProperty("--pad", `${C.flat ? 14 : C.bar.offsetHeight + 18}px`);
      coach(dt);
      C.paint(dt);
      S.show(dt);
    },
    destroy() { water.stop(); foamy.stop(); rub.stop(); C.game.destroy(); },
  };
  return game;
});
