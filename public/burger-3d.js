// Burgerxona sahnasi: amerikacha oshxona, plita, masalliqlar va qatlam-qatlam burger. Kotlet rangi sheyderda: pastdagi tomoni pishadi.
import { THREE, signboard, cozy, city, cat, snaps, pans, tiles, soft, lathe, tex, put, fuse, mat, box, cyl, ball, VC, NOISE } from "./craft-3d.js";
import { rng, clamp } from "./craft-sim.js";
import { ITEMS } from "./burger-sim.js";

export const GRID = { x: -0.36, y: 0.42, z: -1.42, w: 3.1, d: 1.86 }, COUNTER = { y: 0.57, z: -3.05 }, SEATS = [-1.38, 0, 1.38], HALL = 0.52, BUN = 0.165, TOP = 0.3;
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), c1 = new THREE.Color(), c2 = new THREE.Color();
const blend = (a, b, k) => c1.set(a).lerp(c2.set(b), clamp(k)), hy = Math.hypot;

// ───────────── qatlamlar (markazi — y o'qi, pasti y = 0) ─────────────
/** Barg yoki tuxum kabi egri-bugri yupqa qatlam: f(k 0..1, a) → [radius, y, rang]. */
function sheet(rings, seg, f) {
  const p = [], c = [], u = [], n = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const a = (j / seg) * 2 * PI, [r, y, q] = f(i / rings, a); p.push(Math.cos(a) * r, y, Math.sin(a) * r); c1.set(q).toArray(c, c.length); u.push(i / rings, j / seg); }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; n.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setIndex(n);
  for (const [k, l, s] of [["position", p, 3], ["color", c, 3], ["uv", u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, s));
  g.computeVertexNormals();
  return g;
}
const bend = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + f(p.getX(i), p.getZ(i))); g.computeVertexNormals(); return g; };
const domeR = (a) => 0.5 * Math.cos(a) ** 0.8, domeY = (a) => 0.04 + 0.265 * Math.sin(a) ** 0.85;
const crust = (x, y, z) => blend("#f0b765", "#ad5a18", (y / 0.3) * 1.15 + Math.sin(x * 9 + z * 7) * 0.06);
const ringed = (n, r, f) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI + n; return f(Math.cos(a) * r, Math.sin(a) * r, a, i); }).flat();
const slab = () => new THREE.BoxGeometry(0.86, 0.026, 0.86, 14, 1, 14);
const SHAPE = {
  bun: () => fuse([[lathe([[0.001, 0], [0.4, 0], [0.465, 0.035], [0.485, 0.09], [0.468, 0.15]], 40), (x, y, z) => blend("#b9651f", "#eeb25e", y / 0.12 + Math.sin(x * 9 + z * 7) * 0.06)], [lathe([[0.468, 0.15], [0.45, 0.16], ...Array.from({ length: 12 }, (_, i) => [Math.max(0.001, 0.43 - i * 0.039), 0.166])], 48), (x, y, z) => { const r = hy(x, z); return blend("#ffedc2", "#c98238", 0.12 + (r > 0.42 ? 0.1 : (Math.sin(x * 31 + z * 17) * Math.sin(z * 37 - x * 11) * 0.5 + 0.5) * 0.55 * (1 - Math.abs(r - 0.27) * 2.6))); }]]),
  lid: () => fuse([[lathe([[0.47, 0.012], [0.3, 0], [0.001, 0]], 40), "#fbe6b8"], [lathe([[0.44, 0], [0.485, 0.02], ...Array.from({ length: 15 }, (_, i) => [Math.max(0.001, domeR((i / 14) * PI / 2)), domeY((i / 14) * PI / 2)])], 40), crust],
    ...Array.from({ length: 38 }, (_, i) => { const k = Math.sqrt((i + 0.5) / 38) * 0.41, a = i * 2.39996, t = Math.acos((k / 0.5) ** 1.25), x = Math.cos(a) * k, z = Math.sin(a) * k; return [put(ball(0.03, 8, 6), x, domeY(t) + 0.004, z, z * 1.2, -a, -x * 1.2, 1, 0.5, 0.62), i % 4 ? "#fff1cc" : "#f3d79c"]; })]),
  pishloq: () => { const g = fuse([[bend(slab(), (x, z) => 0.016 - Math.max(0, hy(x, z) - 0.42) * 0.5), "#ffbe1c"]]), m = g.attributes.position.clone(); for (let i = 0; i < m.count; i++) { const x = m.getX(i), z = m.getZ(i), r = hy(x, z), d = Math.max(0, r - 0.4); m.setXYZ(i, x * (1 - d * 0.35), m.getY(i) - d * (0.55 + Math.sin(Math.atan2(z, x) * 6 + 1) * 0.35), z * (1 - d * 0.35)); } g.morphAttributes.position = [m]; return g; },
  salat: () => sheet(8, 72, (k, a) => [k * 0.56 * (1 + Math.sin(a * 5) * 0.045), 0.012 + k ** 2.6 * (Math.sin(a * 9) * 0.042 + Math.sin(a * 17 + 1) * 0.026), blend("#eaf6ae", Math.sin(a * 9) > 0 ? "#6cc13a" : "#4ba02a", k * 1.15).getHex()]),
  pomidor: () => fuse(ringed(3, 0.2, (x, z, a, i) => [[put(cyl(0.245, 0.245, 0.042, 26), x, 0.024 + i * 0.006, z), "#c41a10"], [put(cyl(0.222, 0.222, 0.046, 26), x, 0.024 + i * 0.006, z), "#ee4630"], [put(cyl(0.06, 0.06, 0.049, 12), x, 0.024 + i * 0.006, z), "#f98a6d"], ...ringed(5, 0.135, (u, w, b) => [[put(cyl(0.052, 0.052, 0.049, 10), x + u, 0.024 + i * 0.006, z + w, 0, -b, 0, 1, 1, 0.62), "#ffb45e"]])])),
  piyoz: () => fuse(ringed(4, 0.21, (x, z, a, i) => [0.19, 0.135, 0.08].map((r, j) => [put(new THREE.TorusGeometry(r, 0.019, 7, 26), x, 0.022 + i * 0.007, z, PI / 2, 0, 0, 1, 1, 1.25), j ? (i + j) % 2 ? "#f6eaf6" : "#ead0ea" : "#a653a8"]))),
  bodring: () => fuse(ringed(5, 0.255, (x, z, a, i) => [[put(cyl(0.142, 0.142, 0.034, 16), x, 0.02 + (i % 2) * 0.01, z), "#5d7d1f"], [put(cyl(0.122, 0.122, 0.039, 16), x, 0.02 + (i % 2) * 0.01, z), "#bccb5a"], ...ringed(4, 0.06, (u, w) => [[put(ball(0.016, 6, 5), x + u, 0.041 + (i % 2) * 0.01, z + w, 0, 0, 0, 1, 0.4, 1.4), "#e8edb0"]])])),
  tuxum: () => fuse([[sheet(7, 56, (k, a) => [k * (0.45 + Math.sin(a * 3) * 0.05 + Math.sin(a * 5 + 1) * 0.03), 0.032 * (1 - k ** 5) + 0.008, "#fff"]), (x, y, z) => blend("#fffdf6", "#e3b572", (hy(x, z) - 0.4) * 9)], [put(ball(0.15, 24, 12), 0.03, 0.035, -0.02, 0, 0, 0, 1, 0.5, 1), "#ffa713"], [put(ball(0.05, 10, 8), -0.01, 0.092, 0.03, 0, 0, 0, 1, 0.3, 0.7), "#ffd98a"]]),
  bekon: () => fuse([-0.21, 0, 0.21].map((z, i) => [put(bend(new THREE.BoxGeometry(1.02, 0.022, 0.18, 30, 1, 5), (x) => Math.sin(x * 15 + i * 2) * 0.02), 0, 0.03, z, 0, 0.12 * (i - 1)), (x, y, w) => { const q = Math.sin((w - z) * 34 + Math.sin(x * 7 + i) * 0.7); return q > 0.45 ? "#f1c3a4" : q > 0 ? "#c25a42" : "#8d2b20"; }])),
  qalampir: () => fuse(ringed(6, 0.25, (x, z, a, i) => [[put(new THREE.TorusGeometry(0.088, 0.026, 8, 20), x, 0.022 + (i % 2) * 0.01, z, PI / 2), "#2f9a2a"], [put(new THREE.TorusGeometry(0.066, 0.012, 6, 18), x, 0.022 + (i % 2) * 0.01, z, PI / 2), "#c9e8a0"], ...ringed(3, 0.035, (u, w) => [[put(ball(0.015, 6, 5), x + u, 0.026, z + w), "#fff3c9"]])])),
  avokado: () => fuse([-2, -1, 0, 1, 2].map((i) => [put(new THREE.TorusGeometry(0.27, 0.062, 8, 22, PI * 0.95), i * 0.085, 0.03 + (i + 2) * 0.006, 0.12, PI / 2 + 0.12, 0, 0.15, 1, 1, 0.55), (x, y, z) => blend("#e6ea86", "#3f7d1c", (hy(x - i * 0.085, z - 0.12) - 0.235) * 13)])),
};
const made = {}, shape = (k) => (made[k] ||= SHAPE[k]());
const still = (k) => { const g = shape(k); return g.morphAttributes.position ? Object.assign(g.clone(), { morphAttributes: {} }) : g; }; // to'p-to'p chizilganda erish harakati kerak emas
const DRY = VC({ roughness: 0.62, side: THREE.DoubleSide }), WET = VC({ roughness: 0.24, side: THREE.DoubleSide }), GLAZE = VC({ roughness: 0.38 });
const skin = (k) => (k === "pishloq" ? GLAZE : ["pomidor", "piyoz", "bodring", "qalampir", "tuxum"].includes(k) ? WET : DRY);
export const layerMesh = (k) => { const m = new THREE.Mesh(shape(k), skin(k)); m.castShadow = m.receiveShadow = true; return m; };

// ───────────── kotlet ─────────────
function beef(u) {
  const m = mat({ color: "#b8434c", roughness: 0.5 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uA, uB, uSeed; varying vec3 vL; float gC; ${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      { float n = fb(vL * vec3(7., 3., 7.) + uSeed) - .5; gC = mix(uA, uB, smoothstep(-.5, .5, vL.y + n * .7));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .66, .62), smoothstep(.06, .34, n) * .55 * (1. - smoothstep(.1, .6, gC)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .044, .016), smoothstep(.06, .9, gC + n * .3));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .02, .015), clamp(smoothstep(.75, 1.2, gC + n * 1.3) * .5 + smoothstep(1.25, 1.75, gC), 0., .96)); }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .3, smoothstep(.4, .9, gC)), .95, smoothstep(1.3, 1.7, gC));");
  };
  m.customProgramCacheKey = () => "burger";
  return m;
}
let lump = null;
const meatball = () => {
  if (lump) return lump;
  const g = lathe(Array.from({ length: 19 }, (_, i) => { const a = -PI / 2 + (PI * i) / 18; return [Math.max(0.001, Math.cos(a) ** 0.62), Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.75]; }), 36), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + (Math.sin(x * 9 + 1) * Math.sin(z * 8 + 2) + Math.sin(x * 17 + z * 13) * 0.5) * 0.045; p.setXYZ(i, x * w, y * (w + (w - 1)), z * w); }
  g.computeVertexNormals();
  return (lump = g);
};
export class Patty {
  constructor(parent) {
    this.root = new THREE.Group(); this.u = { uA: { value: 0 }, uB: { value: 0 }, uSeed: { value: Math.random() * 40 } };
    this.m = new THREE.Mesh(meatball(), beef(this.u)); this.m.castShadow = this.m.receiveShadow = true; this.root.add(this.m); parent.add(this.root);
    Object.assign(this, { flat: 0, cook: [0, 0], down: 0, set: false, turn: 0, slot: -1 }); // set — bosib bo'lingan, turn — ag'darilish burchagi
  }
  get mean() { return (this.cook[0] + this.cook[1]) / 2; }
  get high() { return Math.max(...this.cook); }
  get ready() { return this.set && Math.min(...this.cook) > 0.82; }
  get thick() { return 0.235 - Math.min(1.3, this.flat) * 0.155; }
  update(dt) {
    const k = Math.min(1.3, this.flat), r = 0.25 + k * 0.2;
    this.m.scale.set(r, this.thick, r); this.turn += (this.down * PI - this.turn) * Math.min(1, dt * 11); this.m.rotation.x = this.turn;
    this.u.uA.value = this.cook[0]; this.u.uB.value = this.cook[1];
  }
  dispose() { this.root.removeFromParent(); this.m.material.dispose(); }
}

// ───────────── sous qatlami: idish uchi yurgan joyga chiziladi ─────────────
const SZ = 160, CELL = 9;
class Sauce {
  constructor(k) {
    this.k = k; this.len = 0; this.hit = new Set(); this.at = null;
    const c = document.createElement("canvas"); c.width = c.height = SZ; this.g = c.getContext("2d"); this.map = new THREE.CanvasTexture(c); this.map.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(new THREE.CircleGeometry(0.46, 40).rotateX(-PI / 2), mat({ map: this.map, bumpMap: this.map, bumpScale: 4, transparent: true, alphaTest: 0.35, roughness: 0.16, polygonOffset: true, polygonOffsetFactor: -4 })); this.mesh.receiveShadow = true;
  }
  /** (x, z) — burger markazidan. */
  line(x, z, w = 1) {
    const g = this.g, u = ((x / 0.46 + 1) / 2) * SZ, v = ((z / 0.46 + 1) / 2) * SZ, [a, b] = this.at || [u, v];
    this.len += hy(u - a, v - b) / SZ; this.at = [u, v]; g.lineCap = g.lineJoin = "round";
    for (const [q, l, al] of [[ITEMS[this.k].sauce, 21, 1], ["#ffffff", 7, 0.22]]) { g.globalAlpha = al; g.strokeStyle = q; g.lineWidth = l * w; g.beginPath(); g.moveTo(a, b - (al < 1 ? 4 : 0)); g.lineTo(u + 0.01, v - (al < 1 ? 4 : 0)); g.stroke(); }
    g.globalAlpha = 1; this.map.needsUpdate = true;
    for (let i = 0; i < CELL; i++) for (let j = 0; j < CELL; j++) { const X = ((i + 0.5) / CELL) * SZ, Y = ((j + 0.5) / CELL) * SZ; if (hy(X - SZ / 2, Y - SZ / 2) < SZ * 0.42 && hy(X - u, Y - v) < 17 * w) this.hit.add(i * CELL + j); }
  }
  get cov() { return this.hit.size / 45; }
  get over() { return clamp((this.len - 6) / 8, 0, 0.6); }
}

// ───────────── burger ─────────────
export class Burger {
  /** land(l) — qatlam tushganda. */
  constructor(parent, land = () => {}) { this.root = new THREE.Group(); parent.add(this.root); Object.assign(this, { layers: [], h: 0, closed: false, land, q: 0, qv: 0, sx: 0, sz: 0, vx: 0, vz: 0, soft: 0 }); }
  get items() { return this.layers.filter((l) => l.k !== "bun").map((l) => l.k); }
  get last() { return this.layers.at(-1); }
  /** Baholash uchun ko'rinishi. */
  get facts() { return { items: this.items, patties: this.layers.filter((l) => l.p).map((l) => ({ cook: l.p.cook, flat: l.p.was })), off: this.layers.slice(1).map((l) => hy(l.x, l.z)), sauces: this.layers.filter((l) => l.sauce).map((l) => l.sauce) }; }
  /** k — "bun" yoki masalliq; (x, z) — markazdan siljishi; o: { air — qancha balanddan tushadi, p — kotlet, sauce } */
  add(k, x = 0, z = 0, o = {}) {
    const lid = k === "bun" && this.layers.length > 0, g = new THREE.Group(), sauce = ITEMS[k]?.sauce ? new Sauce(k) : null, h = k === "bun" ? (lid ? TOP : BUN) : ITEMS[k].h, m = sauce ? sauce.mesh : o.p ? o.p.root : layerMesh(lid ? "lid" : k);
    const l = { k, g, m, x, z, y: this.h, air: o.air ?? 0.5, v: 0, p: o.p, sauce, ry: Math.random() * 6 };
    if (o.p) { o.p.was = o.p.flat; o.p.flat = Math.min(1, o.p.flat); m.position.set(0, h / 2, 0); m.rotation.set(0, l.ry, 0); m.scale.setScalar(1.04); } else if (!sauce) m.rotation.y = l.ry;
    if (m.morphTargetInfluences) m.morphTargetInfluences[0] = 0;
    g.add(m); this.root.add(g); this.layers.push(l); this.h += h; if (lid) this.closed = true;
    if (sauce) l.air = 0;
    return l;
  }
  pop() { const l = this.layers.pop(); this.h = l.y; this.closed = false; l.g.removeFromParent(); return l; }
  push(l, x, z) { Object.assign(l, { x, z, y: this.h, air: 0.35, v: 0, down: false }); this.root.add(l.g); this.layers.push(l); this.h += l.k === "bun" ? TOP : ITEMS[l.k].h; if (l.k === "bun") this.closed = true; }
  update(dt) {
    dt = Math.min(dt, 0.04);
    this.qv += (-190 * this.q - 13 * this.qv) * dt; this.q += this.qv * dt;
    for (const a of ["x", "z"]) { this[`v${a}`] += (-120 * this[`s${a}`] - 8 * this[`v${a}`]) * dt; this[`s${a}`] = clamp(this[`s${a}`] + this[`v${a}`] * dt, -0.5, 0.5); }
    this.layers.forEach((l, i) => {
      if (l.air > 0) { l.v += 13 * dt; l.air = Math.max(0, l.air - l.v * dt); }
      if (l.air <= 0 && !l.down) { l.down = true; this.qv -= Math.min(1.5, 0.35 + l.v * 0.3); this.land(l); }
      const y = l.y * (1 + this.q), w = y * y * 0.9;
      l.g.position.set(l.x + this.sx * w, y + l.air, l.z + this.sz * w); l.g.rotation.set(this.sz * y * 0.8, 0, -this.sx * y * 0.8);
      if (l.k === "pishloq" && this.layers[i - 1]?.p && l.down) l.m.morphTargetInfluences[0] = Math.min(1, l.m.morphTargetInfluences[0] + dt * 0.45); // issiq kotlet ustida eriydi
      if (l.p) l.p.update(dt);
    });
  }
  dispose() { this.root.removeFromParent(); for (const l of this.layers) { l.p?.dispose(); if (l.sauce) { l.sauce.map.dispose(); l.m.material.dispose(); l.m.geometry.dispose(); } } }
}

const blob = (k) => fuse([[put(ball(1, 26, 12), 0, 0.02, 0, 0, 0, 0, 0.45, 0.045, 0.45), ITEMS[k].sauce], ...[[0.4, 0.2], [-0.34, 0.28], [0.05, 0.44], [-0.44, 0.02]].map(([x, z]) => [put(ball(0.06, 10, 8), x, -0.03, z, 0, 0, 0, 1, 1.5, 1), ITEMS[k].sauce])]);
/** Chekdagi rasmlar: har qatlam yonidan ko'rinadi. */
export function pictures(S, list) {
  const m = beef({ uA: { value: 1 }, uB: { value: 1 }, uSeed: { value: 3 } }), p = new THREE.Mesh(meatball(), m), g = new THREE.Group(); p.scale.set(0.5, 0.085, 0.5); p.position.y = 0.075; g.add(p);
  return snaps(S, [["bun", layerMesh("bun")], ["lid", layerMesh("lid")], ...list.map((k) => [k, k === "kotlet" ? g : ITEMS[k].sauce ? new THREE.Mesh(blob(k), WET) : layerMesh(k)])], { w: 116, h: 56, r: 0.58, from: [0, 0.95, 2.4], y: 0.08 });
}

// ───────────── oshxona ─────────────
/** o: { up, sign, slots, items } → { hall, prep, trays, bottles, board, slot(i), hint, press, blade, cat, update(dt, t) } */
export function diner(S, o) {
  const { scene, add } = S, { up, slots } = o, gold = !!up.gold, live = [], R = rng(9), rnd = (a, b) => a + R() * (b - a), steel = gold ? "#f0c04a" : "#c3cad3";
  S.light.position.set(-3.2, 9, 5); S.light.color.set("#fff0da");
  const sky = scene.children.find((x) => x.isHemisphereLight); sky.color.set("#fff4e6"); sky.groundColor.set("#5b3b46");
  const flat = (w, h, m, x, y, z, rx = 0, p = scene) => { const q = add(new THREE.PlaneGeometry(w, h), m, p, false); q.position.set(x, y, z); q.rotation.x = rx; return q; };
  // zal: katak pol, devor, derazalar, qizil divanlar
  flat(40, 13, mat({ map: tiles(4, "#f4ead9", "#c8352e", "#5a2a26", [8, 2.6]), roughness: 0.45 }), 0, -0.9, -9.4, -PI / 2);
  flat(40, 8, mat({ map: tex(64, 256, (g) => { g.fillStyle = "#f6e9cf"; g.fillRect(0, 0, 64, 256); g.fillStyle = "#2f9c95"; g.fillRect(0, 150, 64, 106); g.fillStyle = "#1f7a75"; for (let x = 0; x < 64; x += 16) g.fillRect(x, 158, 2, 98); g.fillStyle = "#d8dee4"; g.fillRect(0, 142, 64, 10); }, [18, 1]), roughness: 0.8 }), 0, 3.1, -13);
  const view = new THREE.MeshBasicMaterial({ map: city(), toneMapped: false }), props = [], shine = [];
  for (const x of [-5, 5]) { flat(5.4, 3.7, view, x, 3.4, -12.9); for (const [w, h, a, b] of [[5.8, 0.2, 0, 1.95], [5.8, 0.2, 0, -1.95], [0.2, 4, -2.8, 0], [0.2, 4, 2.8, 0], [0.12, 3.8, 0, 0]]) props.push([put(box(w, h, 0.2, 0.05), x + a, 3.4 + b, -12.8), "#e9eef2"]); }
  for (const x of [-4.2, 4.2]) props.push([put(box(3, 0.55, 1.1, 0.16), x, -0.45, -8.6), "#c62f35"], [put(box(3, 1.5, 0.42, 0.18), x, 0.25, -9.1), "#d93b40"], ...[-0.9, 0, 0.9].map((q) => [put(box(0.05, 1.3, 0.06, 0.02), x + q, 0.28, -8.87), "#fff1e2"]), [put(box(2.2, 0.1, 1, 0.05), x, 0.1, -7.3), "#f7f1e6"], [put(cyl(0.09, 0.09, 1, 10), x, -0.4, -7.3), steel], [put(cyl(0.45, 0.5, 0.06, 20), x, -0.87, -7.3), steel], [put(cyl(0.07, 0.08, 0.3, 12), x - 0.3, 0.3, -7.3), "#cf2212"], [put(cyl(0.07, 0.08, 0.3, 12), x - 0.08, 0.3, -7.4), "#eaa914"]);
  // peshtaxta
  props.push([put(box(40, 1.4, 0.6, 0.03), 0, -0.2, COUNTER.z), "#c62f35"], [put(box(40, 0.08, 0.64, 0.02), 0, 0.1, COUNTER.z), steel], [put(box(40, 0.08, 0.64, 0.02), 0, -0.1, COUNTER.z), steel], [put(box(40, 0.09, 0.86, 0.04), 0, COUNTER.y - 0.045, COUNTER.z), gold ? "#ffd76a" : "#f3f5f7"]);
  // shiftdagi chiroqlar va chiziqli soyabon
  for (const x of [-2.4, 0, 2.4]) { props.push([put(cyl(0.02, 0.02, 1.6, 6), x, 5.1, -5.4), "#3a3a40"], [put(cyl(0.12, 0.42, 0.34, 24, true), x, 4.25, -5.4), "#d93b40"]); shine.push([put(ball(0.17, 14, 10), x, 4.12, -5.4), "#fff0b8"]); }
  for (let i = 0; i < 16; i++) props.push([put(box(0.5, 0.05, 1, 0.02), (i - 7.5) * 0.5, 4.75, -4.5, 0.5), i % 2 ? "#fff6ea" : "#d93b40"], [put(cyl(0.25, 0.25, 0.05, 18), (i - 7.5) * 0.5, 4.5, -4.05, PI / 2), i % 2 ? "#fff6ea" : "#d93b40"]);
  add(fuse(props), VC({ roughness: 0.55, side: THREE.DoubleSide })); add(fuse(shine), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), scene, false);
  const glow = new THREE.Points(new THREE.BufferGeometry().setFromPoints([-2.4, 0, 2.4].map((x) => V(x, 4.05, -5.35))), new THREE.PointsMaterial({ map: soft(), size: 2.2, color: "#ffb65c", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(glow);
  const s = signboard(o.sign, { w: 5, neon: !!up.neon, gold, tint: ["#1f7a75", "#fff3d2"], glow: "#ff3f7a" }); s.position.set(0, 3.35, -5.9); scene.add(s);
  live.push(cozy(S, up, { sofa: [-1.9, -0.9, -6.8, 0.35, 1.05], tea: [2.5, -0.9, -6.5, -0.2, 1.1], music: [0.4, -0.9, -7.4, 0, 1.1] }));

  // stol va plita
  flat(40, 9, mat({ map: tex(256, 256, (g) => { g.fillStyle = "#aeb6bf"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "255,255,255" : "40,50,60"},${rnd(0.02, 0.09)})`; g.fillRect(0, R() * 256, 256, rnd(0.5, 2)); } }, [6, 2]), metalness: 0.55, roughness: 0.42 }), 0, 0, 1.75, -PI / 2);
  const { x: gx, y: gy, z: gz, w, d } = GRID, iron = [];
  iron.push([put(box(w + 0.34, gy - 0.02, d + 0.3, 0.05), gx, (gy - 0.02) / 2, gz), gold ? "#d9a13b" : "#8a929c"], [put(box(w + 0.34, 0.24, 0.07, 0.02), gx, gy + 0.1, gz - d / 2 - 0.12), steel], [put(box(0.07, 0.17, d + 0.3, 0.02), gx - w / 2 - 0.14, gy + 0.06, gz), steel], [put(box(0.07, 0.17, d + 0.3, 0.02), gx + w / 2 + 0.14, gy + 0.06, gz), steel], [put(box(w + 0.2, 0.05, 0.12, 0.02), gx, gy - 0.01, gz + d / 2 + 0.09), "#3a3f47"]);
  for (let i = 0; i < 4; i++) iron.push([put(cyl(0.085, 0.095, 0.07, 18), gx - 1.05 + i * 0.7, 0.2, gz + d / 2 + 0.18, PI / 2), "#23262c"], [put(box(0.024, 0.1, 0.03, 0.008), gx - 1.05 + i * 0.7, 0.21, gz + d / 2 + 0.225, 0, 0, 0.5 - i * 0.3), "#ff5a3a"]);
  add(fuse(iron), VC({ metalness: 0.6, roughness: 0.36 }));
  const plate = mat({ map: tex(512, 320, (g) => { g.fillStyle = "#33373d"; g.fillRect(0, 0, 512, 320); for (let i = 0; i < 420; i++) { g.strokeStyle = `rgba(${R() < 0.5 ? "190,200,210" : "0,0,0"},${rnd(0.03, 0.13)})`; g.lineWidth = rnd(0.5, 1.6); const x = R() * 512, y = R() * 320, a = rnd(-0.35, 0.35), l = rnd(20, 150); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }), metalness: 0.65, roughness: 0.34, emissive: "#ff5a1f", emissiveIntensity: 0.05 }); flat(w, d, plate, gx, gy, gz, -PI / 2);
  const cols = slots > 4 ? 3 : slots > 3 ? 2 : slots, rows = Math.ceil(slots / cols), slot = (i) => { const r = Math.floor(i / cols), n = Math.min(cols, slots - r * cols); return [gx + ((i % cols) - (n - 1) / 2) * (w / cols), gz + (r - (rows - 1) / 2) * 0.92]; };
  const hint = Array.from({ length: slots }, (_, i) => { const [x, z] = slot(i), p = add(new THREE.RingGeometry(0.4, 0.45, 36), new THREE.MeshBasicMaterial({ color: "#fff2c4", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), scene, false); p.rotation.x = -PI / 2; p.position.set(x, gy + 0.006, z); return p; });

  // ish joyi: taxta, souslar, masalliqlar (yotiq ekranda plita yoniga suriladi)
  const prep = new THREE.Group(), board = { x: -0.72, z: 0.3, y: 0.085 }; scene.add(prep);
  add(fuse([[put(cyl(0.86, 0.88, 0.07, 48), board.x, 0.035, board.z), "#b98247"], [put(cyl(0.79, 0.79, 0.074, 48), board.x, 0.037, board.z), "#d3a062"]]), VC({ roughness: 0.6 }), prep);
  flat(1.12, 1.12, mat({ map: tex(128, 128, (g) => { g.fillStyle = "#fffdf6"; g.fillRect(0, 0, 128, 128); g.fillStyle = "rgba(214,50,45,.4)"; for (let i = 0; i < 8; i += 2) { g.fillRect(i * 16, 0, 16, 128); g.fillRect(0, i * 16, 128, 16); } }), roughness: 0.9 }), board.x, 0.079, board.z, -PI / 2, prep).rotation.z = 0.5;
  const raw = beef({ uA: { value: 0 }, uB: { value: 0 }, uSeed: { value: 3 } }), trays = pans(S, prep, ["bun", ...o.items.filter((k) => !ITEMS[k].sauce)].map((k) => ({
    k, tint: k === "bun" && ["#a86a35", "#7d4a22"], fill: (w) => (k === "kotlet" ? { geo: meatball(), mat: raw, s: 0.17, at: [[-1, -1, 0], [1, -1, 0], [-1, 1, 0], [1, 1, 0], [0, 0, 1]].map(([x, z, y]) => [x * Math.min(0.16, w / 2 - 0.22), 0.18 + y * 0.2, z * 0.14]) }
      : { geo: still(k === "bun" ? "lid" : k), mat: skin(k), s: Math.min(0.62, (w - 0.1) / 1.02), turn: k === "pishloq" ? 0.3 : 6.28, at: [0, 1, 2, 3].map((i) => [rnd(-0.03, 0.03), 0.05 + i * (k === "bun" ? 0.075 : k === "salat" ? 0.05 : 0.045), rnd(-0.03, 0.03)]) }),
  })), { R });
  const wet = o.items.filter((k) => ITEMS[k].sauce), bottles = wet.map((k, i) => {
    const g = new THREE.Group(), col = ITEMS[k].sauce; g.k = k;
    add(fuse([[lathe([[0.001, 0], [0.13, 0], [0.145, 0.03], [0.145, 0.34], [0.12, 0.4], [0.06, 0.43]], 24), col], [put(cyl(0.075, 0.085, 0.05, 18), 0, 0.44, 0), "#ffffff"], [put(new THREE.ConeGeometry(0.055, 0.2, 16), 0, 0.56, 0), "#ffffff"], [put(cyl(0.148, 0.148, 0.12, 24), 0, 0.19, 0), k === "mayonez" ? "#3b82c4" : "#fff7e6"]]), VC({ roughness: 0.3 }), g);
    g.home = V(0.62 + i * 0.52, 0, 0.42); g.position.copy(g.home); prep.add(g);
    return g;
  });
  // kotlet pressi va kurakcha
  const tool = (parts, m) => { const g = new THREE.Group(); add(fuse(parts), m, g); scene.add(g); return g; }, press = tool([[put(cyl(0.47, 0.47, 0.07, 36), 0, 0.035, 0), "#3a3f47"], [put(cyl(0.4, 0.43, 0.03, 36), 0, 0.08, 0), "#575e68"], [put(cyl(0.035, 0.035, 0.2, 10), 0, 0.18, 0), steel], [put(cyl(0.07, 0.07, 0.42, 16), 0, 0.3, 0, 0, 0, PI / 2), "#8a4a22"]], VC({ metalness: 0.5, roughness: 0.4 }));
  press.home = V(1.68, 0.02, -1.5); press.position.copy(press.home);
  const blade = tool([[put(box(0.62, 0.018, 0.6, 0.008), 0, 0, 0), "#dfe5eb"], [put(box(0.09, 0.02, 0.7, 0.008), 0, 0.05, 0.6, -0.16), "#b9c2cc"], [put(cyl(0.045, 0.045, 0.6, 12), 0, 0.17, 1.15, PI / 2 - 0.16), "#7a2a1c"]], VC({ metalness: 0.6, roughness: 0.3 })); blade.visible = false;
  const pet = cat(S, "#8d949e", "#5c636d"), hall = new THREE.Group(); hall.position.set(0, COUNTER.y, -2.55); hall.scale.setScalar(HALL); scene.add(hall);
  return { hall, prep, trays, bottles, board, slot, hint, press, blade, cat: pet, update(dt, t) { plate.emissiveIntensity = 0.05 + Math.sin(t * 2.1) * 0.012; pet.update(dt, t); live.forEach((f) => f(dt, t)); } };
}
