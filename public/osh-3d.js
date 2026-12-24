// Oshxona sahnasi: o'choq, qozon, zirvak bo'laklari, guruch qatlami (barmoq qayerga sepsa — o'sha yer ko'tariladi), lagan va choyxona.
import { THREE, signboard, cozy, city, cat, snaps, pans, wood, brick, tiles, soft, lathe, tex, put, fuse, mat, box, cyl, ball, VC, FLAME } from "./craft-3d.js";
import { rng, clamp } from "./craft-sim.js";
import { TOPS } from "./osh-sim.js";

export const KZ = { x: -0.42, y: 0.74, z: -1.1, R: 1.12, D: 0.66 }, COUNTER = { y: 0.57, z: -3.05 }, SEATS = [-1.38, 0, 1.38], HALL = 0.52;
const PI = Math.PI, hy = Math.hypot, V = (x, y, z) => new THREE.Vector3(x, y, z), c1 = new THREE.Color(), c2 = new THREE.Color(), O = new THREE.Object3D();
const blend = (a, b, k) => c1.set(a).lerp(c2.set(b), clamp(k));
/** t — qozon to'lganligi (0 — tubi, 1 — cheti): shu balandlik va undagi ichki radius. */
export const lev = (t) => KZ.y - KZ.D * (1 - t), rim = (t) => KZ.R * Math.sqrt(Math.max(0, 1 - (1 - clamp(t)) ** 2));
const bowl = (r) => KZ.y - KZ.D * Math.sqrt(Math.max(0, 1 - (r / KZ.R) ** 2));
const ringed = (n, r, f, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 2 * PI; return f(Math.cos(a) * r, Math.sin(a) * r, a, i); }).flat();

// ───────────── teksturalar ─────────────
const grains = (base, cols, extra) => tex(384, 384, (g) => {
  const R = rng(31); g.fillStyle = base; g.fillRect(0, 0, 384, 384);
  for (let i = 0; i < 2600; i++) { const x = R() * 384, y = R() * 384, a = R() * PI; for (const [u, w] of [[0, 0], [x < 12 ? 384 : 0, y < 12 ? 384 : 0]]) { g.fillStyle = "rgba(90,60,20,.3)"; g.beginPath(); g.ellipse(x + u + 1.2, y + w + 1.6, 7.5, 2.9, a, 0, 7); g.fill(); g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(x + u, y + w, 7.2, 2.6, a, 0, 7); g.fill(); } }
  extra?.(g, R);
}, [1, 1]);
let riceMap = null, oshMap = null;
const rice = () => (riceMap ||= grains("#efe5cd", ["#fffdf5", "#f6eedb", "#fffaf0", "#ebe0c6"]));
const osh = () => (oshMap ||= grains("#c9841f", ["#ffd57e", "#f2bb4c", "#e6a534", "#fbc968", "#d99528"], (g, R) => {
  for (let i = 0; i < 170; i++) { g.save(); g.translate(R() * 384, R() * 384); g.rotate(R() * PI); g.fillStyle = "rgba(90,40,0,.3)"; g.fillRect(-13, -1, 27, 6.5); g.fillStyle = i % 3 ? "#e8620a" : "#f58220"; g.fillRect(-13, -2.5, 26, 5.5); g.restore(); }
  for (let i = 0; i < 150; i++) { g.fillStyle = "#5d3a17"; g.fillRect(R() * 384, R() * 384, 4, 1.8); }
}));
const lagan = () => tex(512, 512, (g) => { // Rishton lagani
  g.translate(256, 256); const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
  disc(256, "#1c4fa3"); disc(246, "#fdfaf0"); disc(232, "#1c7f9c"); disc(226, "#fdfaf0"); disc(168, "#1c4fa3"); disc(160, "#eef7f5");
  for (let i = 0; i < 24; i++) { g.save(); g.rotate((i / 24) * 2 * PI); g.fillStyle = i % 2 ? "#1c4fa3" : "#27a0ad"; g.beginPath(); g.moveTo(0, -178); g.quadraticCurveTo(24, -200, 0, -222); g.quadraticCurveTo(-24, -200, 0, -178); g.fill(); g.fillStyle = "#e8a41f"; g.beginPath(); g.arc(0, -200, 4, 0, 7); g.fill(); g.restore(); }
  for (let i = 0; i < 12; i++) { g.save(); g.rotate((i / 12) * 2 * PI); g.fillStyle = "#1c4fa3"; g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(34, -80, 0, -146); g.quadraticCurveTo(-34, -80, 0, -20); g.fill(); g.fillStyle = "#27a0ad"; g.beginPath(); g.ellipse(0, -84, 8, 34, 0, 0, 7); g.fill(); g.restore(); }
});

// ───────────── zirvak: go'sht, piyoz va sabzi bo'laklari ─────────────
const BIT = { // n — nechta bo'lak, h — yarim qalinligi
  gosht: { n: 24, h: 0.075, raw: "#b8343f", done: "#6b3214", geo: () => fuse([[put(box(0.2, 0.15, 0.17, 0.05), 0, 0, 0, 0.1), "#ffffff"], [put(box(0.06, 0.152, 0.172, 0.02), 0.06, 0, 0, 0.1), "#ffe3d6"]]) },
  piyoz: { n: 40, h: 0.025, raw: "#f2dfee", done: "#c47a1e", geo: () => fuse([[put(new THREE.TorusGeometry(0.11, 0.02, 6, 12, PI * 1.1), 0, 0, 0, PI / 2), "#ffffff"]]) },
  sabzi: { n: 130, h: 0.022, raw: "#f2660a", done: "#c74a06", geo: () => fuse([[box(0.27, 0.038, 0.042, 0.01), "#ffffff"]]) },
};
export class Stew {
  constructor(parent) {
    this.root = new THREE.Group(); this.root.position.set(KZ.x, 0, KZ.z); parent.add(this.root); this.p = {}; this.m = {}; this.sink = 0;
    for (const k in BIT) { const m = (this.m[k] = new THREE.InstancedMesh(BIT[k].geo(), VC({ roughness: k === "gosht" ? 0.5 : 0.35 }), BIT[k].n)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; this.p[k] = []; for (let i = 0; i < BIT[k].n; i++) m.setColorAt(i, c1.set(BIT[k].raw)); this.root.add(m); }
  }
  /** Bo'laklar tepadan to'kiladi: (x, z) — qozon markazidan. */
  pour(k, x = 0, z = 0) { this.p[k] = Array.from({ length: BIT[k].n }, () => { const a = Math.random() * 2 * PI, r = Math.sqrt(Math.random()) * 0.42; return { x: x * 0.6 + Math.cos(a) * r, z: z * 0.6 + Math.sin(a) * r, a: Math.random() * 6.3, tilt: (Math.random() - 0.5) * 0.5, up: 0.45 + Math.random() * 0.5, v: 0, c: 0, age: 0, lay: Math.random() }; }); }
  clear() { for (const k in this.p) this.p[k] = []; this.sink = 0; }
  get all() { return Object.values(this.p).flat(); }
  /** t — sathi; tool: { x, z, vx, vz, r } — kapgir; show — ko'rinadigan ulushi (guruch tagida qolganda 0). */
  update(dt, t, tool, show = 1, boil = 0, top = null) { // top — tayyor osh ustida yotganda shu balandlik
    const max = rim(Math.max(0.24, t)) * 0.93;
    for (const k in this.p) {
      const B = BIT[k], l = this.p[k], m = this.m[k]; m.count = Math.round(l.length * show);
      l.forEach((p, i) => {
        p.age += dt;
        if (p.up > 0) { p.v += 9 * dt; p.up = Math.max(0, p.up - p.v * dt); }
        if (tool) { const dx = p.x - tool.x, dz = p.z - tool.z, d = hy(dx, dz) || 0.01; if (d < tool.r && p.up <= 0) { const f = 1 - d / tool.r; p.x += tool.vx * dt * (0.55 + f * 0.5) + (dx / d) * f * 1.5 * dt; p.z += tool.vz * dt * (0.55 + f * 0.5) + (dz / d) * f * 1.5 * dt; p.a += (tool.vx * dz - tool.vz * dx) * dt * 2.2; if (hy(tool.vx, tool.vz) > 0.25) { p.age = 0; p.lay = Math.random(); } } }
        if (boil && p.up <= 0) { const s = boil * dt * 0.9; p.vx = (p.vx || 0) * 0.94 + (Math.random() - 0.5) * s * 6; p.vz = (p.vz || 0) * 0.94 + (Math.random() - 0.5) * s * 6; p.x += p.vx * dt * 4; p.z += p.vz * dt * 4; p.a += (Math.random() - 0.5) * s * 3; } // qaynoq suvda bo'laklar o'zi tarqaladi
        if (top !== null) { p.hx ??= Math.cos(p.a) * Math.sqrt(Math.random()) * 0.88; p.hz ??= Math.sin(p.a) * Math.sqrt(Math.random()) * 0.88; const s = Math.min(1, dt * 1.6); p.x += (p.hx * max - p.x) * s; p.z += (p.hz * max - p.z) * s; } // tayyor oshda bo'laklar bir tekis yotadi
        const r = hy(p.x, p.z); if (r > max) { p.x *= max / r; p.z *= max / r; } else { const s = 1 - dt * 0.1 * r; p.x *= s; p.z *= s; }
        const y = top !== null ? top - 0.012 + B.h * (k === "gosht" ? 0.6 : 0.4) + p.lay * 0.015 : Math.max(lev(t) - this.sink, bowl(Math.min(r, max)) + 0.02) + B.h + p.lay * (k === "sabzi" ? 0.07 : k === "piyoz" ? 0.05 : 0.02);
        O.position.set(p.x, y + p.up, p.z); O.rotation.set(p.tilt * 0.6, p.a, p.tilt); O.scale.setScalar(1); O.updateMatrix(); m.setMatrixAt(i, O.matrix);
        if (i % 4 === (this.f | 0) % 4) m.setColorAt(i, p.c < 1 ? blend(B.raw, B.done, p.c) : blend(B.done, "#1c110b", (p.c - 1.05) / 0.8));
      });
      m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
    }
    this.f = ((this.f || 0) + 1) % 4;
  }
}

// ───────────── guruch qatlami ─────────────
const RN = 15, SN = 54;
export class Bed {
  constructor(parent) {
    const n = (RN + 1) * (SN + 1), idx = [], uv = new Float32Array(n * 2); this.h = new Float32Array(n); this.mx = new Float32Array(n); this.t = 0.6;
    this.X = new Float32Array(n); this.Z = new Float32Array(n); this.W = new Float32Array(n); this.floor = 0;
    for (let i = 0; i <= RN; i++) for (let j = 0; j <= SN; j++) { const q = i * (SN + 1) + j, a = (j / SN) * 2 * PI, k = i / RN; this.X[q] = Math.cos(a) * k; this.Z[q] = Math.sin(a) * k; this.W[q] = j < SN ? k + 0.02 : 0; uv[q * 2] = 0.5 + this.X[q] * 0.72; uv[q * 2 + 1] = 0.5 - this.Z[q] * 0.72; if (i < RN && j < SN) idx.push(q, q + 1, q + SN + 1, q + SN + 1, q + 1, q + SN + 2); }
    const g = (this.g = new THREE.BufferGeometry()); g.setIndex(idx);
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("aM", new THREE.BufferAttribute(this.mx, 1)); g.setAttribute("aH", new THREE.BufferAttribute(this.h, 1)); g.computeVertexNormals();
    const m = mat({ map: rice(), roughness: 0.55 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uO = { value: osh() };
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aM, aH; varying float vM, vH;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvM = aM; vH = aH;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uO; varying float vM, vH;")
        .replace("#include <map_fragment>", `vec4 rc = texture2D(map, vMapUv * 1.2), os = texture2D(uO, vMapUv * 1.1); float gr = rc.g; if (vH < .012 + gr * .03) discard;
          float k = smoothstep(.25, .75, vM + (os.r - .7) * .5); diffuseColor.rgb *= mix(rc.rgb, os.rgb, k);`);
    };
    this.m = new THREE.Mesh(g, m); this.m.position.set(KZ.x, 0, KZ.z); this.m.receiveShadow = true; this.m.frustumCulled = false; parent.add(this.m); this.clear();
  }
  clear() { this.h.fill(0); this.mx.fill(0); this.floor = 0; this.dirty = true; this.m.visible = false; }
  /** (x, z) joyga guruch sepiladi. */
  add(x, z, amt, w = 0.3) { this.m.visible = this.dirty = true; const r = rim(this.t); for (let q = 0; q < this.h.length; q++) { const d = ((this.X[q] * r - x) ** 2 + (this.Z[q] * r - z) ** 2) / (w * w); if (d < 4) this.h[q] = Math.max(this.floor, this.h[q] + amt * Math.exp(-d * 1.4)); } }
  /** Kapgir: tekislaydi (flat) va aralashtiradi (mix). */
  stir(x, z, w, flat, mix) { this.dirty = true; const r = rim(this.t), avg = this.mean; for (let q = 0; q < this.h.length; q++) { const d = ((this.X[q] * r - x) ** 2 + (this.Z[q] * r - z) ** 2) / (w * w); if (d < 3) { const f = Math.exp(-d * 1.5); this.h[q] += (avg - this.h[q]) * f * flat; this.mx[q] = Math.min(1, this.mx[q] + f * mix); } } }
  get mean() { let s = 0, w = 0; for (let q = 0; q < this.h.length; q++) { s += this.h[q] * this.W[q]; w += this.W[q]; } return s / w; }
  /** Tekisligi 0..1: hamma joyda bir xil bo'lsa — 1. */
  get even() { const m = this.mean || 1; let s = 0, w = 0; for (let q = 0; q < this.h.length; q++) { s += Math.abs(this.h[q] - m) * this.W[q]; w += this.W[q]; } return clamp(1.12 - s / w / m); }
  get mixed() { let s = 0, w = 0; for (let q = 0; q < this.mx.length; q++) { s += this.mx[q] * this.W[q]; w += this.W[q]; } return s / w; }
  update(t) {
    if (Math.abs(t - this.t) > 0.002) { this.t = t; this.dirty = true; }
    if (!this.dirty || !this.m.visible) return;
    this.dirty = false; const p = this.g.attributes.position.array, r = rim(this.t) * 0.995, y = lev(this.t);
    for (let q = 0; q < this.h.length; q++) { p[q * 3] = this.X[q] * r; p[q * 3 + 1] = y + this.h[q] - (this.X[q] ** 2 + this.Z[q] ** 2) ** 3 * 0.03; p[q * 3 + 2] = this.Z[q] * r; }
    for (const k of ["position", "aM", "aH"]) this.g.attributes[k].needsUpdate = true;
    this.g.computeVertexNormals();
  }
}

// ───────────── lagan ustidagilar ─────────────
const egg = (x, z, a, s = 1) => [[put(ball(0.13 * s, 20, 12), x, 0.04 * s, z, 0, a, 0, 1.25, 0.55, 0.95), "#fffdf6"], [put(ball(0.068 * s, 14, 9), x, 0.085 * s, z, 0, a, 0, 1.1, 0.5, 1.05), "#ffb01e"]];
const dots = (n, r, col, sz, sq = 0.8) => Array.from({ length: n }, (_, i) => { const a = i * 2.4, d = Math.sqrt((i + 0.5) / n) * r; return [put(ball(sz, 10, 8), Math.cos(a) * d, sz * 0.6 + (i % 3) * sz * 0.4, Math.sin(a) * d, i, i * 2, 0, 1, sq, 1.1), Array.isArray(col) ? col[i % col.length] : col]; });
const TOPG = { // markazi (0, 0), pasti y = 0
  salat: () => fuse([...ringed(5, 0.13, (x, z, a, i) => [[put(cyl(0.12, 0.12, 0.03, 18), x, 0.05 + (i % 2) * 0.03, z, 0.35 * Math.cos(a), 0, 0.35 * Math.sin(a)), "#e2301f"], [put(cyl(0.095, 0.095, 0.034, 16), x, 0.05 + (i % 2) * 0.03, z, 0.35 * Math.cos(a), 0, 0.35 * Math.sin(a)), "#ff7a5c"]]), ...ringed(4, 0.1, (x, z, a, i) => [[put(new THREE.TorusGeometry(0.085, 0.013, 6, 20), x, 0.11, z, PI / 2 + 0.3, 0, a), i % 2 ? "#fbeef6" : "#c06ab8"]], 0.5), ...dots(8, 0.2, ["#2f8f2f", "#4db04a"], 0.025, 0.4).map(([g, c]) => [put(g, 0, 0.12, 0), c])]),
  tuxum: () => fuse([...egg(-0.13, 0, 0.4), ...egg(0.14, 0.03, -0.3)]),
  qazi: () => fuse(ringed(5, 0.15, (x, z, a, i) => [[put(cyl(0.125, 0.125, 0.04, 22), x, 0.04 + i * 0.012, z, 0.22 * Math.cos(a), 0, 0.22 * Math.sin(a)), "#6b2a1e"], [put(cyl(0.108, 0.108, 0.044, 20), x, 0.04 + i * 0.012, z, 0.22 * Math.cos(a), 0, 0.22 * Math.sin(a)), "#a8483a"], ...ringed(4, 0.05, (u, w) => [[put(ball(0.022, 7, 5), x + u, 0.064 + i * 0.012, z + w, 0, 0, 0, 1, 0.4, 1), "#f6dcc4"]])])),
  sarimsoq: () => fuse([...ringed(8, 0.075, (x, z, a) => [[put(ball(0.075, 12, 9), x, 0.085, z, 0, -a, 0, 0.9, 1.35, 0.75), "#f1e0bd"]]), [put(cyl(0.025, 0.05, 0.12, 9), 0, 0.2, 0), "#d9bd8a"], [put(ball(0.09, 12, 8), 0, 0.12, 0), "#ead3a5"]]),
  noxat: () => fuse(dots(20, 0.21, ["#f0c56e", "#e6b455", "#f7d78c"], 0.043, 0.95)),
  mayiz: () => fuse(dots(20, 0.21, ["#3d1a22", "#5a2a2c", "#2c1118"], 0.036, 0.65)),
  bedana: () => fuse(ringed(3, 0.105, (x, z, a, i) => [[put(ball(0.082, 16, 12), x, 0.07, z, 0, a, 0, 1.2, 1, 1), "#f3ead6"], ...ringed(7, 0.06, (u, w, b, j) => [[put(ball(0.018, 6, 5), x + u, 0.09 + (j % 3) * 0.022, z + w), "#5b3a24"]])])),
};
const made = {}, topGeo = (k) => (made[k] ||= TOPG[k]());
let SKIN = null;
const skin = () => (SKIN ||= VC({ roughness: 0.42 }));
export const topMesh = (k) => { const m = new THREE.Mesh(topGeo(k), skin()); m.castShadow = m.receiveShadow = true; return m; };

let heapGeo = null, platter = null;
const heap = () => { if (heapGeo) return heapGeo; const g = lathe(Array.from({ length: 13 }, (_, i) => { const k = i / 12; return [Math.max(0.001, 1 - k), 1 - (1 - k) ** 2.1]; }), 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); p.setXYZ(i, x * (1 + Math.sin(z * 7 + 1) * 0.05), y * (1 + Math.sin(x * 9) * Math.sin(z * 8) * 0.09), z * (1 + Math.sin(x * 6) * 0.05)); g.attributes.uv.setXY(i, 0.5 + x * 0.42, 0.5 + z * 0.42); } g.computeVertexNormals(); return (heapGeo = g); };
const AT = [[0, 0.02, -0.02], [-0.33, 0.27, 0.35], [0.34, 0.25, -0.4], [0.02, 0.42, 0], [-0.3, -0.24, 0.6]]; // ustiga qo'yiladigan joylar
export class Plate {
  constructor(parent) {
    this.root = new THREE.Group(); parent.add(this.root); this.n = 0; this.top = []; this.k = 0; this.toks = [];
    if (!platter) { platter = lathe([[0.001, 0.045], [0.42, 0.045], [0.56, 0.075], [0.72, 0.135], [0.735, 0.13], [0.56, 0.045], [0.36, 0], [0.001, 0]], 48); const p = platter.attributes.position; for (let i = 0; i < p.count; i++) platter.attributes.uv.setXY(i, 0.5 + p.getX(i) / 1.48, 0.5 - p.getZ(i) / 1.48); }
    this.dish = new THREE.Mesh(platter, (Plate.glaze ||= mat({ map: lagan(), roughness: 0.18, side: THREE.DoubleSide }))); this.dish.castShadow = this.dish.receiveShadow = true;
    this.mound = new THREE.Mesh(heap(), (Plate.osh ||= mat({ map: osh(), roughness: 0.55 }))); this.mound.castShadow = this.mound.receiveShadow = true; this.mound.visible = false;
    this.meat = new THREE.Mesh((Plate.cubes ||= fuse(ringed(5, 0.2, (x, z, a, i) => [[put(box(0.15, 0.12, 0.13, 0.04), x * (0.5 + (i % 2) * 0.5), 0, z * (0.5 + (i % 2) * 0.5), 0.2, a, 0.15), i % 2 ? "#7b3f1d" : "#8d4c25"]]))), skin()); this.meat.castShadow = true; this.meat.visible = false;
    this.root.add(this.dish, this.mound, this.meat);
  }
  scoop() { this.n++; this.k = 0; this.mound.visible = this.meat.visible = true; }
  put(k) { const m = topMesh(k), i = this.top.length, [x, z, a] = AT[i % AT.length], g = new THREE.Group(); g.add(m); m.rotation.y = a; m.scale.setScalar(0.92); this.top.push(k); this.toks.push({ g, x, z, t: 0 }); this.root.add(g); }
  update(dt) {
    this.k = Math.min(1, this.k + dt * 3.4); const e = 1 - (1 - this.k) ** 3 * Math.cos(this.k * 7), a = [0, 0.46, 0.57, 0.62][Math.min(3, this.n)], h = [0, 0.17, 0.27, 0.35][Math.min(3, this.n)], a0 = [0, 0.2, 0.46, 0.57][Math.min(3, this.n)], h0 = [0, 0.05, 0.17, 0.27][Math.min(3, this.n)];
    const r = a0 + (a - a0) * e, y = h0 + (h - h0) * e; this.mound.scale.set(r || 0.01, y || 0.01, r || 0.01); this.mound.position.y = 0.045; this.meat.position.set(0, 0.06 + y * 0.93, 0);
    for (const q of this.toks) { q.t = Math.min(1, q.t + dt * 5); const d = hy(q.x, q.z), s = d / (r || 1), base = d < 0.1 ? y + 0.06 : s < 1 ? 0.05 + y * (1 - s ** 2.1) : 0.06; q.g.position.set(q.x, base + (1 - q.t) ** 2 * 0.5, q.z); q.g.rotation.set(d > 0.1 && s < 1 ? (q.z / d) * 0.45 : 0, 0, d > 0.1 && s < 1 ? (-q.x / d) * 0.45 : 0); q.g.scale.setScalar(1 + Math.sin(q.t * PI) * 0.12); }
  }
  dispose() { this.root.removeFromParent(); }
}

/** Chekdagi rasmlar: 1 va 2 kapgirli lagan, qo'shimchalar. */
export function pictures(S, list) {
  const pl = [1, 2].map((n) => { const p = new Plate(S.scene); for (let i = 0; i < n; i++) p.scoop(); p.k = 1; p.update(0); p.root.removeFromParent(); return [`osh${n}`, p.root]; });
  return { ...snaps(S, pl, { w: 128, h: 80, r: 0.78, from: [0, 1.3, 1.7], y: 0.1 }), ...snaps(S, list.map((k) => [k, topMesh(k)]), { w: 72, h: 72, r: 0.3, from: [0.2, 1.4, 1.6], y: 0.06 }) };
}

// ───────────── choyxona ─────────────
const logGeo = () => fuse([[put(cyl(0.12, 0.13, 1, 11), 0, 0, 0, 0, 0, PI / 2), "#7a4d2b"], [put(cyl(0.1, 0.1, 1.012, 11), 0, 0, 0, 0, 0, PI / 2), "#e2b57a"], [put(cyl(0.055, 0.055, 1.018, 10), 0, 0, 0, 0, 0, PI / 2), "#c98f52"]]);
/** o: { up, sign, items } → { hall, prep, trays, board, logs, oil, jug, salt, lid, ladle, liquid, stream, flames, cat, update(dt, t, heat) } */
export function choyxona(S, o) {
  const { scene, add } = S, { up } = o, gold = !!up.gold, live = [], R = rng(12), rnd = (a, b) => a + R() * (b - a), iron = gold ? "#d9a13b" : "#2b2e34";
  S.light.position.set(-3.6, 9, 5); S.light.color.set("#ffedcf");
  const sky = scene.children.find((x) => x.isHemisphereLight); sky.color.set("#eaf4ff"); sky.groundColor.set("#6a4a34");
  const flat = (w, h, m, x, y, z, rx = 0, p = scene) => { const q = add(new THREE.PlaneGeometry(w, h), m, p, false); q.position.set(x, y, z); q.rotation.x = rx; return q; };
  flat(30, 15, new THREE.MeshBasicMaterial({ map: city(), toneMapped: false }), 0, 4, -15);
  flat(40, 13, mat({ map: tiles(4, "#d9c6a0", "#cdb68c", "#a58c62", [7, 2.4]), roughness: 0.8 }), 0, -0.9, -9.4, -PI / 2);
  flat(40, 9, mat({ map: wood("#8a5a35", "40,18,6", 8, [5, 1]), roughness: 0.6 }), 0, 0, 1.75, -PI / 2);
  // so'rilar (tapchan): gilam, ko'rpacha, xontaxta, choynak
  const props = [], rug = tex(256, 160, (g) => { g.fillStyle = "#9c1f2b"; g.fillRect(0, 0, 256, 160); g.strokeStyle = "#f1d9a0"; g.lineWidth = 6; g.strokeRect(9, 9, 238, 142); g.strokeStyle = "#1c3f74"; g.lineWidth = 8; g.strokeRect(20, 20, 216, 120); for (let i = 0; i < 4; i++) { g.save(); g.translate(52 + i * 51, 80); g.rotate(PI / 4); g.fillStyle = "#1c3f74"; g.fillRect(-20, -20, 40, 40); g.fillStyle = "#f1d9a0"; g.fillRect(-13, -13, 26, 26); g.fillStyle = "#9c1f2b"; g.fillRect(-7, -7, 14, 14); g.restore(); } });
  for (const x of [-3.5, 3.5]) {
    props.push([put(box(4, 0.18, 2.6, 0.05), x, -0.42, -7), "#7a4a24"], ...[-1, 1].flatMap((q) => [[put(box(4, 0.1, 0.08, 0.03), x, 0.12, -8.26), "#8f5a2e"], [put(cyl(0.09, 0.09, 1.1, 10), x + q * 1.9, -0.2, -8.2), "#5f3819"], [put(cyl(0.09, 0.1, 0.5, 10), x + q * 1.9, -0.66, -5.8), "#5f3819"], [put(box(1.1, 0.13, 2.2, 0.06), x + q * 1.3, -0.24, -7), q > 0 ? "#2b78b8" : "#d2662a"], [put(box(0.5, 0.34, 0.5, 0.14), x + q * 1.45, -0.02, -7.9), "#e8b23a"]]), [put(box(1.1, 0.08, 1, 0.03), x, 0.02, -7), "#a06a38"], [put(box(0.9, 0.24, 0.8, 0.03), x, -0.14, -7), "#8f5a2e"], [put(ball(0.17, 16, 12), x - 0.2, 0.2, -7.05), "#1f6fb8"], [put(cyl(0.03, 0.05, 0.2, 8), x + 0.02, 0.24, -7.05, 0, 0, -0.8), "#1f6fb8"], [put(ball(0.05, 9, 7), x - 0.2, 0.38, -7.05), "#fff"], ...[0.15, 0.32].map((q) => [put(cyl(0.09, 0.05, 0.08, 14), x + q, 0.1, -6.8), "#f4f7fa"]), [put(cyl(0.22, 0.22, 0.07, 20), x + 0.25, 0.09, -7.25), "#d99a45"]);
    flat(3.7, 2.3, mat({ map: rug, roughness: 0.95 }), x, -0.32, -7, -PI / 2);
  }
  // chinor, ustunlar va peshayvon
  for (const [x, z, s] of [[-7.2, -9.5, 1.4], [7.4, -9, 1.35], [0.2, -11.5, 1.5]]) { props.push([put(cyl(0.22 * s, 0.4 * s, 4.4 * s, 9), x, s * 1.1, z), "#8b6d4a"]); for (let i = 0; i < 11; i++) props.push([put(new THREE.IcosahedronGeometry(rnd(0.75, 1.25) * s, 1), x + rnd(-1.5, 1.5) * s, 3.7 * s + rnd(-0.8, 0.9) * s, z + rnd(-0.6, 0.6)), ["#4f8f3a", "#5fa544", "#447d33"][i % 3]]); }
  for (const x of [-3.6, 3.6]) props.push([put(cyl(0.15, 0.19, 5.2, 14), x, 1.8, -5.6), "#6b3f1d"], [put(ball(0.27, 14, 10), x, -0.4, -5.6), "#7d4c24"], [put(box(0.52, 0.22, 0.52, 0.05), x, 4.35, -5.6), "#1f7f95"], [put(cyl(0.2, 0.2, 0.22, 14), x, 3.6, -5.6), "#e8b23a"]);
  props.push([put(box(8, 0.3, 0.34, 0.05), 0, 4.6, -5.6), "#6b3f1d"]);
  for (let i = 0; i < 17; i++) props.push([put(new THREE.ConeGeometry(0.15, 0.3, 4), (i - 8) * 0.46, 4.3, -5.45, PI, PI / 4), i % 2 ? "#1f7f95" : "#e8b23a"]);
  add(fuse(props), VC({ roughness: 0.72 }));
  add(new THREE.BoxGeometry(40, 1.4, 0.6), mat({ map: tex(256, 128, (g) => { g.fillStyle = "#1d6f8c"; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 4; i++) { const x = 32 + i * 64; g.save(); g.translate(x, 64); for (let k = 0; k < 8; k++) { g.rotate(PI / 4); g.fillStyle = k % 2 ? "#f4e3b0" : "#29a5b4"; g.beginPath(); g.moveTo(0, -6); g.lineTo(9, -26); g.lineTo(0, -46); g.lineTo(-9, -26); g.fill(); } g.fillStyle = "#e8a41f"; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); g.restore(); } }, [18, 1]), roughness: 0.35 })).position.set(0, -0.2, COUNTER.z);
  add(new THREE.BoxGeometry(40, 0.09, 0.84), mat({ map: wood(gold ? "#f0b93a" : "#7a4a24", "30,14,4", 3, [8, 1]), roughness: gold ? 0.25 : 0.45, metalness: gold ? 0.3 : 0 })).position.set(0, COUNTER.y - 0.045, COUNTER.z);
  const lamps = [-2.6, -0.9, 0.9, 2.6]; add(fuse(lamps.map((x, i) => [put(ball(0.2, 14, 10), x, 3.95, -5.2, 0, 0, 0, 1, 1.25, 1), ["#ff9a4a", "#ffd36b", "#ff7f6b", "#ffc04a"][i]])), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), scene, false);
  const halo = new THREE.Points(new THREE.BufferGeometry().setFromPoints(lamps.map((x) => V(x, 3.95, -5.15))), new THREE.PointsMaterial({ map: soft(), size: 1.5, color: "#ffa04a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(halo);
  live.push((dt, t) => (halo.material.opacity = 0.55 + Math.sin(t * 2) * 0.08));
  const s = signboard(o.sign, { w: 5, neon: !!up.neon, gold, tint: ["#125a70", "#ffe7ae"], glow: "#29c5d4" }); s.position.set(0, 3.05, -5.75); scene.add(s);
  live.push(cozy(S, up, { sofa: [-1.6, -0.9, -5.9, 0.3, 0.95], tea: [2.3, -0.9, -5.9, -0.2, 1.05], music: [0.5, -0.9, -6.6, 0, 1] }));

  // ───── o'choq va qozon ─────
  const { x: kx, y: ky, z: kz, R: kr, D } = KZ, clay = mat({ map: brick([7, 1.2], "#b0633c", "#8a7460"), roughness: 0.9 });
  const wall = add(new THREE.CylinderGeometry(kr + 0.3, kr + 0.4, ky - 0.05, 48, 1, true, 0.62, 2 * PI - 1.24), clay); wall.position.set(kx, (ky - 0.05) / 2, kz); clay.side = THREE.DoubleSide;
  add(fuse([[put(new THREE.RingGeometry(kr - 0.05, kr + 0.32, 48), kx, ky - 0.05, kz, -PI / 2), "#a8603c"], [put(new THREE.CylinderGeometry(kr + 0.18, kr + 0.24, ky - 0.1, 24, 1, true, -0.6, 1.2), kx, ky / 2 - 0.05, kz), "#1a0f0b"], [put(box(1.7, 0.12, 0.2, 0.05), kx, ky - 0.11, kz + kr + 0.17), "#8a4a2c"], ...[-1, 1].map((q) => [put(box(0.24, ky - 0.06, 0.24, 0.05), kx + q * 0.84, ky / 2 - 0.03, kz + kr + 0.02, 0, q * 0.6), "#9a5534"])]), VC({ roughness: 0.92, side: THREE.DoubleSide }));
  const prof = Array.from({ length: 16 }, (_, i) => { const a = (i / 15) * (PI / 2); return [Math.max(0.001, Math.sin(a) * kr), ky - Math.cos(a) * D]; });
  const pot = add(fuse([[lathe(prof, 56), iron], [lathe([[kr, ky], [kr + 0.06, ky + 0.035], [kr + 0.12, ky + 0.02], [kr + 0.12, ky - 0.03]], 56), gold ? "#ffdf8a" : "#4a4f58"], ...ringed(4, kr + 0.2, (x, z, a) => [[put(new THREE.TorusGeometry(0.1, 0.03, 8, 18), x, ky + 0.02, z, PI / 2, 0, a), gold ? "#ffdf8a" : "#4a4f58"]], PI / 4)]), VC({ metalness: 0.55, roughness: 0.42, side: THREE.DoubleSide })); pot.position.set(kx, 0, kz);
  const flames = Array.from({ length: 5 }, (_, i) => { const m = new THREE.ShaderMaterial({ ...FLAME, uniforms: { t: { value: 0 }, s: { value: i * 4.1 }, k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), f = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.72), m); f.position.set(kx + (i - 2) * 0.27, 0.34, kz + kr + 0.12 - Math.abs(i - 2) * 0.06); f.renderOrder = 3; scene.add(f); return f; });
  const glow = new THREE.PointLight("#ff7a2a", 0, 4.5, 1.5); glow.position.set(kx, 0.35, kz + kr + 0.55); scene.add(glow);
  const fire = new THREE.Group(); scene.add(fire); const wl = logGeo(), wm = VC({ roughness: 0.85 }); for (let i = 0; i < 4; i++) { const l = add(wl, wm, fire); l.scale.set(0.8, 0.8, 0.8); l.position.set(kx + (i - 1.5) * 0.1, 0.1 + (i > 1 ? 0.14 : 0), kz + kr + 0.05 + (i % 2) * 0.16); l.rotation.set(0, 0.35 - i * 0.24, 0); l.visible = false; }
  const liquid = add(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), mat({ color: "#e0a21e", emissive: "#8a3c00", emissiveIntensity: 0.45, transparent: true, opacity: 0.55, roughness: 0.12, metalness: 0.1, bumpMap: tex(128, 128, (g) => { for (let i = 0; i < 90; i++) { const x = R() * 128, y = R() * 128, r = rnd(5, 20), l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, "rgba(255,255,255,.5)"); l.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = l; g.fillRect(0, 0, 128, 128); } }, [2, 2]), bumpScale: 3 }), scene, false); liquid.visible = false;
  const stream = add(cyl(0.035, 0.045, 1, 12), mat({ color: "#ffc93d", transparent: true, opacity: 0.8, roughness: 0.1 }), scene, false); stream.visible = false;

  // ───── asboblar: o'tin, yog', ko'za, tuz, qopqoq, kapgir ─────
  const tool = (parts, m, home, k = 1) => { const g = new THREE.Group(); add(fuse(parts), m, g); scene.add(g); g.home = V(...home); g.size = k; g.position.copy(g.home); g.scale.setScalar(k); return g; };
  const logs = tool(Array.from({ length: 6 }, (_, i) => { const l = logGeo(); return [put(l, 0, 0.13 + (i > 2 ? 0.23 : 0), (i % 3) * 0.25 + (i > 2 ? 0.12 : 0) - 0.25), (x) => (Math.abs(x) > 0.5 ? "#e2b57a" : i % 2 ? "#7a4d2b" : "#8d5b34")]; }), VC({ roughness: 0.85 }), [1.66, 0, -2.02], 0.86); logs.rotation.y = PI / 2 + 0.28;
  const oil = tool([[lathe([[0.001, 0], [0.15, 0], [0.17, 0.04], [0.17, 0.34], [0.13, 0.44], [0.055, 0.52], [0.055, 0.64]], 22), "#f0b622"], [put(cyl(0.065, 0.065, 0.07, 14), 0, 0.67, 0), "#c8322b"], [put(cyl(0.173, 0.173, 0.16, 22), 0, 0.2, 0), "#fff3cf"], [put(ball(0.05, 10, 8), 0, 0.2, 0.165, 0, 0, 0, 1, 1, 0.3), "#e8871f"]], VC({ roughness: 0.2 }), [1.12, 0, -1.18]);
  const jug = tool([[lathe([[0.001, 0], [0.13, 0], [0.24, 0.12], [0.26, 0.26], [0.19, 0.42], [0.1, 0.5], [0.12, 0.62]], 26), "#2f86a8"], [lathe([[0.257, 0.2], [0.266, 0.26], [0.255, 0.3]], 26), "#f3e4b8"], [put(new THREE.TorusGeometry(0.15, 0.03, 8, 18, PI * 1.1), 0.24, 0.36, 0, 0, 0, -PI / 2 - 0.1), "#256f8d"], [put(new THREE.ConeGeometry(0.06, 0.16, 12), -0.13, 0.6, 0, 0, 0, 1), "#2f86a8"]], VC({ roughness: 0.3, side: THREE.DoubleSide }), [1.76, 0, -1.1]);
  const salt = tool([[lathe([[0.001, 0], [0.13, 0], [0.22, 0.1], [0.24, 0.19], [0.22, 0.19], [0.2, 0.13], [0.001, 0.12]], 26), "#a8683a"], [put(ball(0.19, 18, 8), 0, 0.12, 0, 0, 0, 0, 1, 0.3, 1), "#fbfbf6"], ...Array.from({ length: 16 }, (_, i) => [put(ball(0.012, 5, 4), Math.cos(i * 2.4) * 0.03 * Math.sqrt(i), 0.175, Math.sin(i * 2.4) * 0.03 * Math.sqrt(i)), "#6b4a24"]), [put(cyl(0.02, 0.02, 0.3, 8), 0.12, 0.24, -0.06, 0.4, 0, -0.7), "#c98f52"], [put(ball(0.045, 9, 7), 0.03, 0.15, -0.1, 0, 0, 0, 1, 0.6, 1.3), "#c98f52"]], VC({ roughness: 0.6 }), [1.14, 0, -0.34]);
  const lid = tool([[lathe([[1.2, 0], [1.19, 0.05], [1, 0.2], [0.6, 0.34], [0.2, 0.39], [0.001, 0.4]], 48), gold ? "#ffd76a" : "#c9ced6"], [lathe([[1.21, -0.015], [1.225, 0.02], [1.18, 0.05]], 48), gold ? "#d9a13b" : "#8d949e"], [put(cyl(0.05, 0.05, 0.12, 12), 0, 0.44, 0), "#5a5f68"], [put(box(0.42, 0.11, 0.14, 0.05), 0, 0.53, 0), "#7a4523"]], VC({ metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }), [1.72, 0.02, -0.3], 0.36);
  const ladle = tool([[put(cyl(0.27, 0.25, 0.022, 28), 0, 0, 0), "#d5dbe2"], ...ringed(8, 0.17, (x, z) => [[put(cyl(0.022, 0.022, 0.026, 8), x, 0, z), "#5b626c"]]), ...ringed(4, 0.08, (x, z) => [[put(cyl(0.022, 0.022, 0.026, 8), x, 0, z), "#5b626c"]]), [put(cyl(0.025, 0.03, 1.5, 10), 0, 0.42, 0.82, PI / 2 - 0.55), "#b9c2cc"], [put(cyl(0.045, 0.045, 0.45, 12), 0, 0.92, 1.58, PI / 2 - 0.55), "#7a4523"]], VC({ metalness: 0.55, roughness: 0.32 }), [0, 0, 0]); ladle.visible = false;
  ladle.load = add(heap(), mat({ map: osh(), roughness: 0.55 }), ladle); ladle.load.scale.set(0.27, 0.16, 0.27); ladle.load.visible = false;

  // ───── ish joyi: taxta, sabzi, laganlar, masalliqlar ─────
  const prep = new THREE.Group(), board = { x: -1.02, z: 0.72, w: 1.86, d: 0.82, y: 0.09 }, dish = { x: 1.12, z: 0.68 }; scene.add(prep);
  add(fuse([[put(box(board.w, 0.08, board.d, 0.04), board.x, 0.04, board.z), "#c9975a"], [put(box(board.w - 0.14, 0.02, board.d - 0.14, 0.01), board.x, 0.082, board.z), "#dfb67d"], [put(cyl(0.05, 0.05, 0.025, 14), board.x - 0.8, 0.086, board.z), "#8a5a30"], ...[0, 1, 2].map((i) => [put(cyl(0.7, 0.42, 0.05, 40), dish.x, 0.026 + i * 0.02, dish.z), i % 2 ? "#dfe9f2" : "#2a63ad"])]), VC({ roughness: 0.6 }), prep);
  const kitchenKnife = new THREE.Group(); add(fuse([[put(box(0.02, 0.2, 0.62, 0.006), 0, 0.1, 0), "#aab4bf"], [put(box(0.05, 0.09, 0.36, 0.03), 0, 0.16, 0.48), "#5a2f1a"]]), VC({ metalness: 0.35, roughness: 0.45 }), kitchenKnife); prep.add(kitchenKnife); kitchenKnife.home = V(board.x + 0.76, board.y + 0.02, board.z + 0.02);
  // sabzi: 2 dona, har biri 13 bo'lak; kesilgani somonchaga aylanadi
  const carrots = { cells: [], seg: new THREE.InstancedMesh(cyl(0.5, 0.5, 1, 14), VC({ roughness: 0.5 }), 26), sticks: new THREE.InstancedMesh(BIT.sabzi.geo(), VC({ roughness: 0.4 }), 26 * 5), root: new THREE.Group() };
  carrots.seg.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(carrots.seg.geometry.attributes.position.count * 3).fill(1), 3)); for (const m of [carrots.seg, carrots.sticks]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; carrots.root.add(m); } prep.add(carrots.root); carrots.root.position.set(board.x, board.y, board.z);
  carrots.draw = () => { let n = 0; carrots.cells.forEach((q, i) => { const r = 0.115 - (q.i / 12) * 0.055; O.position.set(q.x, r, q.z); O.rotation.set(0, 0, PI / 2); O.scale.set(q.cut ? 0.0001 : r * 2, q.cut ? 0.0001 : 0.108, q.cut ? 0.0001 : r * 2); O.updateMatrix(); carrots.seg.setMatrixAt(i, O.matrix); carrots.seg.setColorAt(i, c1.set(q.i ? "#f2660a" : "#4f8f22")); if (q.cut) for (let k = 0; k < 5; k++) { const a = i * 7 + k * 2.4; O.position.set(q.x + Math.sin(a) * 0.05, 0.03 + (k % 3) * 0.03, q.z + Math.cos(a * 1.7) * 0.12); O.rotation.set(0, Math.sin(a * 3) * 0.7, 0); O.scale.set(q.rough ? 0.75 : 1, q.rough ? 1.9 : 1, q.rough ? 1.9 : 1); O.updateMatrix(); carrots.sticks.setMatrixAt(n, O.matrix); carrots.sticks.setColorAt(n++, c1.set(k % 2 ? "#ee5f06" : "#ff7d1c")); } }); carrots.seg.count = carrots.cells.length; carrots.sticks.count = n; for (const m of [carrots.seg, carrots.sticks]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } };
  carrots.set = (on) => { carrots.cells = on ? [-0.17, 0.17].flatMap((z) => Array.from({ length: 13 }, (_, i) => ({ i, x: -0.68 + i * 0.1, z, cut: false, rough: false }))) : []; carrots.draw(); }; carrots.set(false);
  const raw = { gosht: () => ({ geo: BIT.gosht.geo(), mat: mat({ vertexColors: true, color: BIT.gosht.raw, roughness: 0.45 }), s: 1, at: Array.from({ length: 13 }, (_, i) => [rnd(-0.2, 0.2), 0.12 + Math.floor(i / 6) * 0.11, rnd(-0.18, 0.18)]) }), piyoz: () => ({ geo: BIT.piyoz.geo(), mat: mat({ vertexColors: true, color: "#f0d5ea", roughness: 0.35 }), s: 1, at: Array.from({ length: 26 }, (_, i) => [rnd(-0.19, 0.19), 0.07 + Math.floor(i / 7) * 0.045, rnd(-0.2, 0.2)]) }) };
  const list = ["gosht", "piyoz", "sabzi", "guruch"].map((k) => ({ k, tint: ["#c79a5c", "#7d4a22"], fill: raw[k] || ((w) => (k === "sabzi" ? { geo: fuse([[put(lathe([[0.001, -0.42], [0.05, -0.4], [0.1, 0.1], [0.125, 0.36], [0.08, 0.42], [0.001, 0.43]], 14), 0, 0, 0, PI / 2), "#f2660a"], ...[0, 1, 2].map((i) => [put(new THREE.ConeGeometry(0.03, 0.24, 6), (i - 1) * 0.04, 0.03, 0.5, PI / 2, 0, (i - 1) * 0.3), "#5fa83a"])]), mat: VC({ roughness: 0.5 }), s: 0.62, turn: 0.4, at: [[-0.18, 0.13, -0.03], [0, 0.13, 0], [0.18, 0.13, -0.02], [-0.09, 0.25, 0], [0.09, 0.25, -0.01]] } : { geo: heap(), mat: mat({ map: rice(), roughness: 0.6 }), s: Math.min(0.36, w / 2 - 0.1), at: [[0, 0.06, 0]] })) }));
  const trays = pans(S, prep, [...list, ...o.items.map((k) => ({ k, fill: () => ({ geo: topGeo(k), mat: skin(), s: 0.86, at: [[-0.1, 0.05, -0.1], [0.11, 0.06, 0.08], [-0.06, 0.14, 0.1], [0.08, 0.15, -0.08]] }) }))], { z: 1.24, d: 0.78, R });
  const pet = cat(S, "#f3efe6", "#b9ab95"), hall = new THREE.Group(); hall.position.set(0, COUNTER.y, -2.55); hall.scale.setScalar(HALL); scene.add(hall);
  return {
    hall, prep, trays, board, dish, logs, oil, jug, salt, lid, ladle, liquid, stream, flames, fire, carrots, knife: kitchenKnife, cat: pet,
    update(dt, t, heat) {
      glow.intensity = heat * 2.4 * (1 + Math.sin(t * 11) * 0.07 + Math.sin(t * 17.3) * 0.05); fire.children.forEach((l, i) => (l.visible = heat > 0.12 + i * 0.28));
      flames.forEach((f, i) => { const u = f.material.uniforms, k = clamp(heat * 1.05 - Math.abs(i - 2) * 0.16, 0, 1.3); u.t.value = t; u.k.value += (k - u.k.value) * Math.min(1, dt * 5); f.visible = u.k.value > 0.04; f.scale.y = 0.55 + u.k.value * 0.55; f.quaternion.copy(S.camera.quaternion); });
      liquid.material.bumpMap.offset.set(t * 0.05, Math.sin(t * 0.7) * 0.05); pet.update(dt, t); live.forEach((f) => f(dt, t));
    },
  };
}
