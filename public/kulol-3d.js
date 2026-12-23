// Kulolchilik sahnasi: charx, xumdon, sir bochkasi va qo'lda yasaladigan idish. Bo'yoq idishning o'z rasmiga (kanvaga) surtiladi.
import { THREE, signboard, cozy, wood, brick, tiles, lathe, tex, put, fuse, mat, box, cyl, ball, VC, FLAME, NOISE } from "./craft-3d.js";
import { rng, clamp } from "./craft-sim.js";
import { ROWS, ANG, KEYS, PAINT, SHAPES, BIZ, radius, lump, at, order } from "./kulol-sim.js";

export const COUNTER = { y: 1.0, z: -2.75 }, KILN = { z: -2.2, y: -0.32, h: 1.06 }, SEATS = [-1.4, 0, 1.4], HALL = 0.52;
const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), CLAY = "#b8673c";

// ───────────── chizmalar ─────────────
/** Bitta naqsh: markazi (x, y), o'lchami w × h. */
export function motif(g, t, x, y, w, h, c) {
  const dot = (a, b, r) => { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); }, petals = (n, r0, r1, k) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * TAU); g.beginPath(); g.moveTo(0, -r0); g.quadraticCurveTo(k, -(r0 + r1) / 2, 0, -r1); g.quadraticCurveTo(-k, -(r0 + r1) / 2, 0, -r0); g.fill(); g.restore(); } };
  g.save(); g.translate(x, y); g.scale(w / 2, h / 2); g.fillStyle = g.strokeStyle = c;
  if (t === "nuqta") { dot(0, 0, 0.52); g.lineWidth = 0.17; g.beginPath(); g.arc(0, 0, 0.82, 0, TAU); g.stroke(); }
  if (t === "gul") { petals(6, 0.24, 1, 0.52); dot(0, 0, 0.19); }
  if (t === "bodom") { g.beginPath(); g.moveTo(0.42, -1); g.bezierCurveTo(0.25, -0.45, 0.95, -0.2, 0.72, 0.45); g.bezierCurveTo(0.5, 1.12, -0.62, 1.1, -0.74, 0.38); g.bezierCurveTo(-0.85, -0.35, 0.1, -0.35, 0.42, -1); g.fill(); g.fillStyle = "#ffffff66"; dot(-0.02, 0.36, 0.3); g.fillStyle = c; dot(-0.02, 0.36, 0.13); }
  if (t === "yulduz") { g.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 0.56 : 1, a = (i / 16) * TAU; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.fill(); g.fillStyle = "#ffffff66"; dot(0, 0, 0.24); }
  if (t === "paxta") { for (const [a, b] of [[-0.4, -0.2], [0.4, -0.2], [0, -0.52], [0, 0.02]]) dot(a, b, 0.42); g.lineWidth = 0.15; g.beginPath(); g.moveTo(0, 0.4); g.lineTo(0, 1); g.stroke(); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(0, 0.86); g.quadraticCurveTo(q * 0.8, 0.8, q * 0.85, 0.28); g.quadraticCurveTo(q * 0.15, 0.36, 0, 0.86); g.fill(); } }
  g.restore();
}
/** Buyurtma rasmi (chek, raqib oynasi, devordagi tokchalar): markazi (cx, cy), eni ham bo'yi ham s dan oshmaydi. k — bo'yalgan ulushi. */
export function sketch(g, o, cx, cy, s, k = 1) {
  const S = SHAPES[o.shape], M = k >= 1 && o.motif, col = (i) => (i < o.zones.length * k ? PAINT[o.zones[i].c].c : CLAY);
  g.save(); g.translate(cx, cy);
  if (S.flat) {
    const R = s / 2, e = 0.66;
    g.fillStyle = "#0003"; g.beginPath(); g.ellipse(0, R * 0.09, R, R * e, 0, 0, TAU); g.fill();
    for (let i = o.zones.length - 1; i >= 0; i--) { g.fillStyle = col(i); g.beginPath(); g.ellipse(0, 0, R * o.zones[i].b, R * o.zones[i].b * e, 0, 0, TAU); g.fill(); }
    if (M) { const z = o.zones[M.z], r = ((z.a + z.b) / 2) * R, q = Math.min((z.b - z.a) * R * 0.86, (TAU * r) / M.n * 0.9); for (let i = 0; i < M.n; i++) { const a = (i / M.n) * TAU; motif(g, M.t, Math.sin(a) * r, -Math.cos(a) * r * e, q, q * e, PAINT[M.c].c); } }
    const l = g.createLinearGradient(-R, -R * e, R, R * e); l.addColorStop(0, "#ffffff55"); l.addColorStop(0.4, "#ffffff00"); l.addColorStop(1, "#00000030"); g.fillStyle = l; g.beginPath(); g.ellipse(0, 0, R, R * e, 0, 0, TAU); g.fill();
  } else {
    const w = Math.max(...S.p.map((p) => p[1])) * 2, q = s / Math.max(w, S.H * 1.08), y0 = (S.H * q) / 2, path = new Path2D(), n = 24, r = (i) => radius(o.shape, (i / n) * S.H) * q, y = (i) => y0 - (i / n) * S.H * q;
    for (let i = 0; i <= n; i++) path.lineTo(r(i), y(i)); for (let i = n; i >= 0; i--) path.lineTo(-r(i), y(i));
    g.save(); g.clip(path);
    o.zones.forEach((z, i) => { g.fillStyle = col(i); g.fillRect(-s, y0 - z.b * S.H * q - 0.5, 2 * s, (z.b - z.a) * S.H * q + 1); });
    if (M) { const z = o.zones[M.z], m = (z.a + z.b) / 2, R = radius(o.shape, m * S.H) * q, d = Math.min((z.b - z.a) * S.H * q * 0.84, (TAU * R) / M.n * 0.86); for (let i = -1; i <= 1; i++) { const a = (i * TAU) / M.n; motif(g, M.t, Math.sin(a) * R, y0 - m * S.H * q, d * Math.cos(a), d, PAINT[M.c].c); } }
    const l = g.createLinearGradient(-w * q * 0.5, 0, w * q * 0.5, 0); l.addColorStop(0, "#00000050"); l.addColorStop(0.28, "#ffffff48"); l.addColorStop(0.45, "#ffffff00"); l.addColorStop(1, "#00000058"); g.fillStyle = l; g.fillRect(-s, -s, 2 * s, 2 * s);
    g.restore();
    g.fillStyle = "#2b140a99"; g.beginPath(); g.ellipse(0, y(n), r(n) * 0.96, r(n) * 0.17, 0, 0, TAU); g.fill();
  }
  g.restore();
}
export const icon = (o) => { const c = document.createElement("canvas"); c.width = 132; c.height = 104; sketch(c.getContext("2d"), o, 66, 53, 96); return c.toDataURL(); };

// ───────────── idish ─────────────
const SEG = 44, IN = 12, L = ROWS + IN + 5, W = 384, FACE = 288, EDGE = 16, TH = 0.075, SIN = Array.from({ length: SEG + 1 }, (_, j) => Math.sin((j / SEG) * TAU)), COS = SIN.map((_, j) => Math.cos((j / SEG) * TAU));
const INDEX = (() => { const l = []; for (let k = 0; k < L - 1; k++) for (let j = 0; j < SEG; j++) { const a = k * (SEG + 1) + j, c = a + SEG + 1; l.push(a, a + 1, c + 1, a, c + 1, c); } return l; })();

/** Loy → bo'yalgan → sirlangan → pishgan: hammasi bitta materialda silliq o'tadi. */
function skin(map, u) {
  const m = mat({ map, roughness: 0.6 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vP; uniform float uH, uLevel, uFire, uHot, uCrack, uWet; float gV; ${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        { gV = uLevel <= 0. ? 0. : 1. - smoothstep(uLevel * 1.12 - .05, uLevel * 1.12, vP.y / uH + .02 * sin(atan(vP.x, vP.z) * 7.)); vec3 c = diffuseColor.rgb;
          c *= mix(1., .74, uWet); c = mix(c, vec3(.8, .86, .89), gV * .62 * (1. - uFire)); c = mix(c, c * c * 1.12 + c * .06, uFire * gV * .55);
          float k = fb(vP * 3.4 + 2.), l = smoothstep(.028, 0., abs(k - .47)) + smoothstep(.02, 0., abs(fb(vP * 6.) - .55)) * .6; diffuseColor.rgb = mix(c, vec3(.03, .02, .016), uCrack * clamp(l + smoothstep(.5, .75, k) * .7, 0., 1.)); }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(.86, .3, uWet), .09, uFire * gV * (1. - uCrack));")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .2, .02) * uHot * (.6 + .6 * n3(vP * 5.));");
  };
  m.customProgramCacheKey = () => "kulol";
  return m;
}

export class Pot {
  constructor(parent) {
    Object.assign(this, lump(), { cells: new Uint8Array(ROWS * ANG), stamps: [], done: [], glaze: 0, bake: 0, rot: 0, open: 0, o: null, place: "wheel", flat: false, shaped: false, hot: 0, crack: 0, wet: 1, X: new Float32Array(L), Y: new Float32Array(L), T: new Float32Array(L) });
    this.root = new THREE.Group(); this.spin = new THREE.Group(); this.root.add(this.spin); parent.add(this.root);
    const c = document.createElement("canvas"); c.width = W; c.height = FACE + EDGE; this.g = c.getContext("2d");
    const m = (this.map = new THREE.CanvasTexture(c)); m.colorSpace = THREE.SRGBColorSpace; m.wrapS = THREE.RepeatWrapping; m.generateMipmaps = false; m.minFilter = THREE.LinearFilter;
    this.u = Object.fromEntries(["uH", "uLevel", "uFire", "uHot", "uCrack", "uWet"].map((k) => [k, { value: 0 }]));
    const g = (this.geo = new THREE.BufferGeometry()), n = L * (SEG + 1);
    for (const [k, s] of [["position", 3], ["normal", 3], ["uv", 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s));
    g.setIndex(INDEX); g.boundingSphere = new THREE.Sphere(V(0, 0.9, 0), 2.3);
    this.mesh = new THREE.Mesh(g, skin(m, this.u)); this.mesh.castShadow = this.mesh.receiveShadow = true; this.spin.add(this.mesh);
    this.blank(); this.build();
  }
  blank() { // ho'l loy: aylanganini bildirib turadigan chiziq va donachalar
    const { g } = this; this.cells.fill(0); this.stamps = []; this.done = [];
    g.fillStyle = CLAY; g.fillRect(0, 0, W, FACE + EDGE);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${i % 2 ? "70,28,10" : "255,205,165"},${0.04 + Math.random() * 0.09})`; g.fillRect(0, Math.random() * FACE, W, 1 + Math.random() * 3); }
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${i % 3 ? "80,32,14" : "255,215,180"},${0.14 + Math.random() * 0.2})`; g.beginPath(); g.ellipse(Math.random() * W, Math.random() * FACE, 2 + Math.random() * 9, 1 + Math.random() * 2, 0, 0, TAU); g.fill(); }
    this.map.needsUpdate = true;
  }
  /** Profil → uch o'lchamli idish: tashqi devor, lab, ichki devor, tub. */
  build() {
    const { r, H, X, Y, T, geo } = this, yf = H - 0.012 - this.open * (H - 0.1), s = (v) => (EDGE + clamp(v) * FACE) / (EDGE + FACE), edge = 7 / (EDGE + FACE), top = r[ROWS - 1], d = (1 - this.open) * 0.13;
    let k = 0; const set = (x, y, t) => { X[k] = x; Y[k] = y; T[k++] = t; }, inn = (x) => (this.flat ? s(x / top) : edge);
    set(0.001, 0, edge);
    for (let i = 0; i < ROWS; i++) set(r[i], (i / (ROWS - 1)) * H, this.flat ? edge : s(i / (ROWS - 1)));
    if (this.flat) set(top, H, s(1)); // labi eng yuqori hoshiya rangida
    for (let j = 0; j < IN; j++) { const q = j / (IN - 1), y = H - (H - yf) * q, x = Math.max(0.05, at(this, y) - TH * Math.min(1, 0.45 + q * 5)); if (!j && !this.flat) set(x, y + 0.004, s(1)); set(x, y + (j ? 0 : 0.004), inn(x)); }
    const x = X[k - 1]; for (const [a, b] of [[0.66, 0.56], [0.33, 0.9], [0.001, 1]]) set(x * a, yf + d * b, inn(x * a));
    const P = geo.attributes.position.array, N = geo.attributes.normal.array, U = geo.attributes.uv.array;
    for (let a = 0, i = 0; a < L; a++) {
      const p = Math.max(0, a - 1), q = Math.min(L - 1, a + 1), tx = X[q] - X[p], ty = Y[q] - Y[p], len = Math.hypot(tx, ty) || 1, nx = a === 0 || a === L - 1 ? 0 : ty / len, ny = a === 0 ? -1 : a === L - 1 ? 1 : -tx / len;
      for (let j = 0; j <= SEG; j++, i++) { P[i * 3] = X[a] * SIN[j]; P[i * 3 + 1] = Y[a]; P[i * 3 + 2] = X[a] * COS[j]; N[i * 3] = nx * SIN[j]; N[i * 3 + 1] = ny; N[i * 3 + 2] = nx * COS[j]; U[i * 2] = j / SEG; U[i * 2 + 1] = T[a]; }
    }
    for (const n of ["position", "normal", "uv"]) geo.attributes[n].needsUpdate = true;
    this.u.uH.value = H;
  }
  /** s0..s1 oralig'ini a0 → a1 burchakkacha bo'yaydi (idish aylangani uchun halqa bo'lib chiqadi). */
  dab(s0, s1, a0, a1, key) {
    const { g, cells } = this, c = KEYS.indexOf(key) + 1, y0 = FACE * (1 - s1), h = FACE * (s1 - s0), w = Math.min(TAU, Math.abs(a1 - a0) + 0.12), lo = ((((Math.min(a0, a1) - 0.06) / TAU) % 1) + 1) % 1, x = lo * W, pw = (w / TAU) * W;
    const bar = (yy, hh) => { for (const q of [0, -W]) g.fillRect(x + q, yy, pw, hh); };
    g.fillStyle = PAINT[key].c; bar(y0, h);
    if (w < 6) { g.fillStyle = "#0000000d"; bar(y0 + Math.random() * h, 1.6); g.fillStyle = "#ffffff12"; bar(y0 + Math.random() * h, 1.6); } // mo'yqalam izi
    const n = Math.min(ANG, Math.round((w / TAU) * ANG)), j0 = Math.floor(lo * ANG);
    for (let i = 0; i < ROWS; i++) { const s = (i + 0.5) / ROWS; if (s >= s0 && s <= s1) for (let j = 0; j < n; j++) cells[i * ANG + ((j0 + j) % ANG)] = c; }
    this.stamps = this.stamps.filter((q) => q.s < s0 || q.s > s1);
    this.map.needsUpdate = true;
  }
  /** M naqshini a burchakka bosadi. */
  print(a, M, s, high) {
    const top = this.r[ROWS - 1], span = this.flat ? top : this.H, R = this.flat ? s * top : at(this, s * this.H), size = Math.min(high * span * 0.84, ((TAU * R) / M.n) * 0.86), x = ((((a / TAU) % 1) + 1) % 1) * W;
    for (const q of [-W, 0, W]) motif(this.g, M.t, x + q, FACE * (1 - s), (size / (TAU * R)) * W, (size / span) * FACE, PAINT[M.c].c);
    this.map.needsUpdate = true;
  }
  seal() { const { g } = this; g.fillStyle = "#efe4cf"; g.fillRect(0, FACE, W, EDGE); this.map.needsUpdate = true; } // sirlangan idishning orqa tomoni oqaradi
  inner(p) { const { X, Y } = this; for (let k = ROWS + 2; k < L - 1; k++) if (X[k] >= p && X[k + 1] <= p) return Y[k] + (Y[k + 1] - Y[k]) * ((X[k] - p) / (X[k] - X[k + 1] || 1)); return 0; }
  /** Nur (idish o'lchovida) yuzaning qayeriga tegadi: s — balandligi (laganda — o'rtadan uzoqligi), a — burchagi. */
  hit(o, d) {
    const { H } = this, top = this.r[ROWS - 1], t0 = (H + 0.05 - o.y) / d.y, t1 = (-0.02 - o.y) / d.y;
    for (let i = 0; i <= 64; i++) {
      const t = t0 + ((t1 - t0) * i) / 64, x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, p = Math.hypot(x, z);
      if (this.flat ? p < top && y <= this.inner(p) + 0.02 : y <= H && p < at(this, y)) return { s: clamp(this.flat ? p / top : y / H), a: Math.atan2(x, z) };
    }
    return null;
  }
  update(dt) {
    const k = 1 - Math.exp(-dt * 5), u = this.u, to = (n, v) => (u[n].value += (v - u[n].value) * k);
    this.spin.rotation.y = this.rot;
    u.uLevel.value = this.glaze; to("uFire", clamp((this.bake - 0.5) / 0.4)); to("uHot", this.hot); to("uCrack", this.crack); to("uWet", this.wet);
  }
  dispose() { this.root.removeFromParent(); this.map.dispose(); this.geo.dispose(); this.mesh.material.dispose(); }
}

// ───────────── ustaxona ─────────────
/** Devordagi tokchalar: Rishton idishlari terilgan ganch ravoqlar. */
const niches = (R, list) => tex(1024, 420, (g) => {
  const l = g.createLinearGradient(0, 0, 0, 420); l.addColorStop(0, "#f0dcb8"); l.addColorStop(1, "#d9b88a"); g.fillStyle = l; g.fillRect(0, 0, 1024, 420);
  g.fillStyle = "#1f6f9a"; g.fillRect(0, 0, 1024, 44); for (let x = 0; x < 1024; x += 44) motif(g, x % 88 ? "yulduz" : "gul", x + 22, 22, 34, 34, x % 88 ? "#ffe9a8" : "#bfeef2");
  for (let i = 0; i < 6; i++) {
    const x = 90 + i * 169, w = 66, ravoq = (q) => { g.beginPath(); g.moveTo(x - w - q, 400 + q); g.lineTo(x - w - q, 190); g.quadraticCurveTo(x - w - q, 110 - q, x, 74 - q); g.quadraticCurveTo(x + w + q, 110 - q, x + w + q, 190); g.lineTo(x + w + q, 400 + q); g.fill(); };
    g.fillStyle = "#fff6e2"; ravoq(12); g.fillStyle = "#b98a55"; ravoq(4); g.fillStyle = "#6d3f22"; ravoq(-2);
    for (const y of [220, 310, 396]) { g.fillStyle = "#c99a5e"; g.fillRect(x - w, y, w * 2, 7); }
    sketch(g, list[i * 4 % list.length], x, 172, 82); sketch(g, list[(i * 4 + 1) % list.length], x - 32, 272, 62); sketch(g, list[(i * 4 + 2) % list.length], x + 33, 272, 60); sketch(g, list[(i * 4 + 3) % list.length], x, 356, 72);
  }
});
const deco = (o, x, y, z, s) => { const S = SHAPES[o.shape]; return S.flat ? o.zones.map((q) => [put(new THREE.RingGeometry(q.a * 1.3 + 0.001, q.b * 1.3, 30), x, y + 0.55 * s, z, -0.35, 0, 0, s), PAINT[q.c].c]) : o.zones.map((q) => [put(lathe(Array.from({ length: 9 }, (_, i) => { const t = q.a + ((q.b - q.a) * i) / 8; return [radius(o.shape, t * S.H), t * S.H]; }), 22), x, y, z, 0, 0, 0, s), PAINT[q.c].c]); };

/** o: { up, sign, slots, motor } → { hall, disc, slotX(i), aw, vat, pedal, logs, clay, hands, brush, ghost, grip(r, y, t), update(dt, t, heat, rot) } */
export function room(S, o) {
  const { scene, add } = S, { up, slots } = o, gold = !!up.gold, live = [], R = rng(21), rnd = (a, b) => a + R() * (b - a), shiny = VC({ metalness: 0.5, roughness: 0.35 }), plain = VC({ roughness: 0.8 });
  const list = Array.from({ length: 24 }, (_, i) => order(R, { lvl: 1.4 + (i % 4), who: "bobo", g: { shapes: Object.keys(SHAPES), colors: KEYS, motifs: BIZ.FAIR.motifs }, flower: i % 2 }));
  S.light.position.set(-3.4, 8, 6); S.light.color.set("#ffe6c4");
  const flat = (w, h, m, x, y, z, rx = 0) => { const p = add(new THREE.PlaneGeometry(w, h), m, scene, false); p.position.set(x, y, z); p.rotation.x = rx; return p; };
  flat(15.6, 6.4, mat({ map: niches(R, list), roughness: 0.85 }), 0, 2.4, -7.4);
  for (const x of [-15.6, 15.6]) flat(15.6, 6.4, mat({ map: niches(R, list), roughness: 0.85 }), x, 2.4, -7.4);
  flat(46, 8, mat({ map: tiles(4, "#c98d5c", "#b87a4a", "#7a4a2a", [12, 2]), roughness: 0.7 }), 0, -0.8, -5.6, -PI / 2);
  flat(46, 10, mat({ map: wood("#8b5a36", "38,17,6", 8, [6, 1.4]), roughness: 0.65 }), 0, KILN.y - 0.03, 2.4, -PI / 2);
  const s = signboard(o.sign, { w: 5, neon: !!up.neon, gold, tint: ["#155e86", "#fff0cf"], glow: "#2fd0e0" }); s.position.set(0, 3.95, -7.2); scene.add(s);
  live.push(cozy(S, up, { sofa: [-1.9, -0.8, -6.3, 0.3, 1], tea: [2.7, -0.8, -5.9, -0.2, 1.05], music: [0.6, -0.8, -6.8, 0, 1.05] }));

  // ───── xumdon: peshtaxta tagidagi ravoqlar ─────
  const span = 3.95, slotX = (i) => (i - (slots - 1) / 2) * (span / slots), aw = Math.min(0.6, span / slots / 2 - 0.1), wall = new THREE.Shape(), y1 = KILN.y + KILN.h - aw;
  wall.moveTo(-22, KILN.y - 0.03); wall.lineTo(22, KILN.y - 0.03); wall.lineTo(22, COUNTER.y - 0.05); wall.lineTo(-22, COUNTER.y - 0.05);
  const trim = [];
  for (let i = 0; i < slots; i++) {
    const x = slotX(i), h = new THREE.Path(); h.moveTo(x - aw, KILN.y); h.lineTo(x - aw, y1); h.absarc(x, y1, aw, PI, 0, true); h.lineTo(x + aw, KILN.y); wall.holes.push(h);
    const c = gold ? "#ffd86b" : "#e9cfa4"; for (let k = 0; k < 11; k++) { const a = ((k + 0.5) / 11) * PI; trim.push([put(box(0.14, (PI * aw) / 11 - 0.012, 0.16, 0.02), x + Math.cos(a) * (aw + 0.05), y1 + Math.sin(a) * (aw + 0.05), KILN.z, 0, 0, a), k % 2 ? c : "#c9713f"]); }
    for (const q of [-1, 1]) for (let k = 0; k < 3; k++) trim.push([put(box(0.14, (y1 - KILN.y) / 3 - 0.012, 0.16, 0.02), x + q * (aw + 0.05), KILN.y + ((k + 0.5) * (y1 - KILN.y)) / 3, KILN.z), k % 2 ? "#c9713f" : c]);
    if (i) trim.push([put(box(0.1, KILN.h, 1, 0.02), (slotX(i - 1) + x) / 2, KILN.y + KILN.h / 2, KILN.z - 0.55), "#5a2c1a"]);
  }
  add(new THREE.ShapeGeometry(wall), mat({ map: brick([1.1, 1.1], "#b2573a", "#7d6354"), roughness: 0.9 })).position.z = KILN.z;
  add(fuse(trim), plain);
  add(new THREE.BoxGeometry(44, 0.1, 1), mat({ map: wood(gold ? "#f0b93a" : "#7a4a2a", "30,14,4", 3, [8, 1]), roughness: gold ? 0.25 : 0.4, metalness: gold ? 0.3 : 0 })).position.set(0, COUNTER.y - 0.05, KILN.z - 0.4);
  const glow = new THREE.ShaderMaterial({ uniforms: { h: { value: 0.5 }, t: { value: 0 } }, vertexShader: "varying vec3 v; void main() { v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `uniform float h, t; varying vec3 v; ${NOISE} void main() { float n = fb(vec3(v.x * 2.2, v.y * 2.4 - t * .5, t * .2)), e = clamp(h * (.62 - v.y * .55) * (.55 + n * 1.1), 0., 1.3); gl_FragColor = vec4(mix(vec3(.13, .045, .03), vec3(1., .42, .1), e) + vec3(.25, .2, .05) * max(0., e - .8), 1.); }` });
  flat(span + 0.6, KILN.h + 0.2, glow, 0, KILN.y + KILN.h / 2, KILN.z - 0.98);
  flat(span + 0.6, 1.1, mat({ color: "#6b3320", emissive: "#ff5a14", emissiveIntensity: 0.12, roughness: 1 }), 0, KILN.y + 0.004, KILN.z - 0.5, -PI / 2);
  const fires = Array.from({ length: slots }, (_, i) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(aw * 2.3, 1.15), new THREE.ShaderMaterial({ ...FLAME, uniforms: { t: { value: 0 }, s: { value: i * 4.1 }, k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.position.set(slotX(i), KILN.y + 0.5, KILN.z - 0.86); scene.add(f); return f; });
  const lamp = new THREE.PointLight("#ff7a2a", 4, 5, 1.7); lamp.position.set(0, 0.3, KILN.z + 0.75); scene.add(lamp);
  const hint = Array.from({ length: slots }, (_, i) => { const p = flat(aw * 1.7, 0.7, new THREE.MeshBasicMaterial({ color: "#fff2c4", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), slotX(i), KILN.y + 0.02, KILN.z - 0.35, -PI / 2); return p; });

  // ───── ish joyi ─────
  const disc = new THREE.Group(), y0 = KILN.y - 0.03; scene.add(disc);
  add(lathe([[0.3, y0], [0.95, y0 + 0.02], [1, -0.2], [1.24, -0.2], [1.32, 0.03], [1.38, 0.03], [1.31, -0.26], [1.06, -0.28], [1.02, y0]], 56), mat({ color: gold ? "#d9a520" : "#2b7486", metalness: 0.35, roughness: 0.35, side: THREE.DoubleSide }));
  add(fuse([[put(cyl(1.02, 0.98, 0.09, 56), 0, -0.05, 0), "#9aa4b0"], ...[0.35, 0.6, 0.85].map((r) => [put(new THREE.TorusGeometry(r, 0.008, 6, 60), 0, -0.003, 0, PI / 2), "#5d6671"]), [put(box(0.3, 0.012, 0.05, 0.005), 0.8, -0.003, 0), "#ffb52e"], [put(box(0.3, 0.012, 0.05, 0.005), -0.8, -0.003, 0), "#ffb52e"]]), shiny, disc);
  // sir bochkasi
  const vat = Object.assign(new THREE.Group(), { x: 1.68, z: -0.86 }); vat.position.set(vat.x, 0, vat.z); scene.add(vat);
  add(fuse([...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU; return [put(box(0.185, 0.72, 0.06, 0.02), Math.sin(a) * 0.46, y0 + 0.36, Math.cos(a) * 0.46, 0, a), i % 2 ? "#9a6338" : "#8a5530"]; }), [put(new THREE.TorusGeometry(0.49, 0.022, 6, 36), 0, y0 + 0.16, 0, PI / 2), "#4a4f58"], [put(new THREE.TorusGeometry(0.49, 0.022, 6, 36), 0, y0 + 0.56, 0, PI / 2), "#4a4f58"]]), plain, vat);
  const milk = add(new THREE.CircleGeometry(0.45, 36), mat({ color: "#e3f3f4", roughness: 0.08, metalness: 0.1 }), vat, false); milk.rotation.x = -PI / 2; milk.position.y = y0 + 0.6;
  // loy uyumi, o'tin va pedal
  const clay = V(-1.66, 0, 0.72), logs = V(-1.68, 0, -0.95), pedal = Object.assign(new THREE.Group(), { x: 1.66, z: 0.78, down: 0 });
  add(fuse([[put(box(0.86, 0.06, 0.74, 0.02), clay.x, y0 + 0.03, clay.z), "#c99a5e"], ...[[-0.2, 0.2, 0.08], [0.2, 0.2, 0.1], [0, 0.2, -0.16], [0.02, 0.48, 0]].map(([x, y, z], i) => [put(ball(0.21, 18, 12), clay.x + x, y0 + y, clay.z + z, 0, i, 0, 1, 0.82, 1), i % 2 ? "#a85c34" : "#9c5430"])]), VC({ roughness: 0.42 }));
  add(fuse(Array.from({ length: 6 }, (_, i) => { const x = logs.x + [-0.22, 0, 0.22, -0.11, 0.11, 0][i], y = y0 + [0.11, 0.11, 0.11, 0.3, 0.3, 0.49][i]; return [[put(cyl(0.11, 0.11, 0.72, 10), x, y, logs.z, PI / 2, 0, rnd(-0.05, 0.05)), i % 2 ? "#6f4224" : "#835030"], [put(cyl(0.085, 0.085, 0.73, 10), x, y, logs.z, PI / 2), "#e0b277"]]; }).flat()), plain);
  pedal.position.set(pedal.x, y0, pedal.z); pedal.visible = !o.motor; scene.add(pedal);
  add(fuse([[put(box(0.56, 0.08, 0.86, 0.03), 0, 0.04, 0), "#3a3f48"], [put(cyl(0.05, 0.05, 0.62, 10), 0, 0.13, -0.3, 0, 0, PI / 2), "#9aa4b0"]]), shiny, pedal);
  const plate = new THREE.Group(); plate.position.set(0, 0.14, -0.3); pedal.add(plate);
  add(fuse([[put(box(0.46, 0.06, 0.74, 0.03), 0, 0.02, 0.34), gold ? "#ffd86b" : "#e8622c"], ...[0.12, 0.26, 0.4, 0.54].map((z) => [put(box(0.38, 0.03, 0.05, 0.01), 0, 0.06, z), "#2b2f36"])]), shiny, plate);
  const stick = fuse([[put(cyl(0.11, 0.11, 0.72, 10), 0, 0, 0, PI / 2), "#7a4a28"], [put(cyl(0.085, 0.085, 0.73, 10), 0, 0, 0, PI / 2), "#e0b277"]]), dough = fuse([[put(ball(0.34, 20, 14), 0, 0, 0, 0, 0, 0, 1, 0.8, 1), "#a85c34"]]);

  // keng ekranda ko'rinadigan javonlar
  const rack = []; let q = 0;
  for (const x of [-4.1, 4.1]) { for (const sx of [-0.95, 0.95]) rack.push([put(box(0.09, 2.5, 0.6, 0.02), x + sx, y0 + 1.25, -1.15), "#6f4224"]); for (let k = 0; k < 3; k++) { rack.push([put(box(2, 0.07, 0.66, 0.02), x, y0 + 0.12 + k * 0.82, -1.15), "#a0693c"]); for (const c of [-0.5, 0.5]) rack.push(...deco(list[q++], x + c, y0 + 0.16 + k * 0.82, -1.12, 0.36)); } }
  add(fuse(rack), VC({ roughness: 0.4, side: THREE.DoubleSide }));

  // ───── ustaning qo'llari, mo'yqalam va chizma (nuqtalar) ─────
  const hand = () => { const g = new THREE.Group(), fg = [[put(box(0.13, 0.34, 0.34, 0.06), 0.09, 0, 0.02), "#eab58c"], [put(cyl(0.12, 0.15, 0.44, 14), 0.2, -0.05, 0.38, PI / 2, 0, 0.35), "#2b7486"], [put(cyl(0.135, 0.135, 0.08, 14), 0.13, -0.02, 0.21, PI / 2, 0, 0.35), "#fff0cf"], [put(new THREE.CapsuleGeometry(0.05, 0.2, 4, 10), 0.03, 0.2, -0.02, 0.9, 0, 0.5), "#eab58c"]]; for (let i = 0; i < 4; i++) fg.push([put(new THREE.CapsuleGeometry(0.044, 0.22, 4, 10), 0.05, 0.12 - i * 0.082, -0.24, PI / 2, 0, 0.28), "#eab58c"]); add(fuse(fg), VC({ roughness: 0.6 }), g); return g; };
  const hands = new THREE.Group(), rh = hand(), lh = hand(); lh.scale.x = -1; hands.add(rh, lh); hands.visible = false; scene.add(hands);
  const brush = new THREE.Group(), tip = add(put(new THREE.ConeGeometry(0.075, 0.26, 14), 0, 0, 0.13, -PI / 2), mat({ roughness: 0.4 }), brush); brush.visible = false; scene.add(brush);
  add(fuse([[put(cyl(0.05, 0.07, 0.14, 12), 0, 0, 0.32, PI / 2), "#d9a13b"], [put(cyl(0.028, 0.045, 0.95, 12), 0, 0, 0.85, PI / 2), "#7a4523"]]), VC({ roughness: 0.4 }), brush);
  const n = 22, m = 26, ghost = new THREE.InstancedMesh(new THREE.SphereGeometry(0.027, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, toneMapped: false }), n * 2 + m), h = new THREE.Object3D(), yes = new THREE.Color("#2ee59d"), no = new THREE.Color("#fff3c4"); ghost.renderOrder = 5; ghost.frustumCulled = false; ghost.visible = false; scene.add(ghost);
  for (let i = 0; i < n * 2 + m; i++) ghost.setColorAt(i, no);
  /** Chizma: mos kelgan nuqtalar yashil. */
  ghost.draw = (k, ok, tall, t) => {
    const { H } = SHAPES[k], set = (i, x, y, z, c) => { h.position.set(x, y, z); h.scale.setScalar(c ? 0.8 : 1.15 + Math.sin(t * 6 + y * 5) * 0.22); h.updateMatrix(); ghost.setMatrixAt(i, h.matrix); ghost.setColorAt(i, c ? yes : no); };
    for (let i = 0; i < n; i++) { const y = (i / (n - 1)) * H, r = radius(k, y), c = ok[Math.round((i / (n - 1)) * (ROWS - 1))]; set(i, r, y, 0, c); set(n + i, -r, y, 0, c); }
    for (let i = 0; i < m; i++) { const a = (i / m) * TAU, r = radius(k, H); set(n * 2 + i, Math.sin(a) * r, H, Math.cos(a) * r, tall); }
    ghost.instanceMatrix.needsUpdate = ghost.instanceColor.needsUpdate = true;
  };

  const hall = new THREE.Group(); hall.position.set(0, COUNTER.y, -2.15); hall.scale.setScalar(HALL); scene.add(hall);
  return {
    hall, disc, vat, clay, logs, pedal, hands, brush, tip, ghost, hint, slotX, aw, stick, dough, plain, wetMat: VC({ roughness: 0.4 }), y0, milkY: y0 + 0.6,
    /** Qo'llar idishning ikki yonida: r — radius, y — balandlik. */
    grip(r, y, t) { hands.visible = true; rh.position.set(r + 0.015, y, 0.06); lh.position.set(-r - 0.015, y, 0.06); rh.rotation.z = Math.sin(t * 13) * 0.03; lh.rotation.z = -rh.rotation.z; },
    update(dt, t, heat, rot) {
      disc.rotation.y = rot; glow.uniforms.h.value = heat; glow.uniforms.t.value = t; lamp.intensity = heat * 5 * (1 + Math.sin(t * 11) * 0.05 + Math.sin(t * 17.3) * 0.04);
      for (const f of fires) { f.material.uniforms.t.value = t; f.material.uniforms.k.value = clamp(heat * 0.95 - 0.1, 0, 1.2); }
      pedal.down = Math.max(0, pedal.down - dt * 4); plate.rotation.x = -0.32 + Math.sin(Math.min(1, pedal.down) * PI) * 0.3; milk.scale.setScalar(1 + Math.sin(t * 3) * 0.004);
      live.forEach((f) => f(dt, t));
    },
  };
}
