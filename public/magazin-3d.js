// Magazin sahnasi: lenta, skaner, tarozi, kassa ekrani, pul tortmasi, xalta, tovarlar va orqadagi peshtaxtalar.
import { THREE, signboard, cozy, snaps, tiles, soft, lathe, tex, put, fuse, mat, box, cyl, ball, VC } from "./craft-3d.js";
import { rng, clamp } from "./craft-sim.js";
import { GOODS, NOTES } from "./magazin-sim.js";

export const COUNTER = { y: 0.57, z: -3.05 }, SEATS = [-1.05, 0.55, 1.62], HALL = 0.52, TOP = 0.16; // TOP — lenta va skaner balandligi
export const SCAN = { x: -0.46, z: -1.62, w: 1.04, d: 1.62 }, BAG = { x: -1.55, z: -1.56 }, SCALE = { x: -1.42, z: 0.36, y: 0.24 }, DISH = { x: 0.02, z: 0.76, y: 0.05 }, POS = { x: 1.5, z: 0.42 };
const EDGE = 1.4, BIG = 1.2; // EDGE — stolning old cheti, BIG — tovarlar masshtabi
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), C = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const text = (g, t, x, y, s, c, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.font = `800 ${s}px Manrope,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = c; g.fillText(t, 0, 0); g.restore(); };
const face = (f, o = {}) => mat({ map: tex(128, 192, f), roughness: 0.42, ...o });
const band = (g, c, y, h) => { g.fillStyle = c; g.fillRect(0, y, 128, h); };

// ───────────── tovarlar: uzun tomoni z bo'ylab, shtrix-kod — tepasida (y+) ─────────────
const long = (g) => g.rotateX(PI / 2); // tik jism yotqiziladi
const SHAPE = { // → { r — dumalash radiusi, h — tepasigacha, parts: [[geometriya, material], ...] }
  sut: () => ({ r: 0.25, h: 0.19, parts: [[put(box(0.37, 0.37, 0.6, 0.02), 0, 0, 0.07), face((g) => { band(g, "#ffffff", 0, 192); band(g, "#2a7fd6", 128, 64); g.fillStyle = "#2a7fd6"; g.beginPath(); g.arc(30, 128, 30, PI, 0); g.arc(92, 128, 34, PI, 0); g.fill(); text(g, "SUT", 64, 62, 46, "#1c4fa3"); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(64, 156, 14, 0, 7); g.fill(); })], [fuse([[put(new THREE.CylinderGeometry(0.05, 0.255, 0.16, 4), 0, 0, -0.31, -PI / 2, 0, 0).rotateZ(PI / 4), "#2a7fd6"], [put(box(0.35, 0.03, 0.1, 0.01), 0, 0, -0.41), "#ffffff"]]), VC({ roughness: 0.42 })]] }),
  suv: () => ({ r: 0.18, h: 0.18, parts: [[long(lathe([[0.001, 0.4], [0.15, 0.4], [0.17, 0.35], [0.165, 0.2], [0.172, 0.1], [0.17, -0.16], [0.07, -0.31], [0.065, -0.36]], 24)), mat({ color: "#7cc6f2", transparent: true, opacity: 0.78, roughness: 0.08, metalness: 0.05 })], [long(cyl(0.176, 0.176, 0.24, 24, true)).translate(0, 0, 0.06), face((g) => { band(g, "#1c6fd6", 0, 192); band(g, "#ffffff", 60, 72); text(g, "SUV", 64, 98, 44, "#1c6fd6"); })], [long(cyl(0.075, 0.075, 0.08, 16)).translate(0, 0, -0.39), VC({ color: "#1c6fd6", vertexColors: false })]] }),
  konserva: () => ({ r: 0.21, h: 0.215, parts: [[long(cyl(0.212, 0.212, 0.32, 28, true)), face((g) => { band(g, "#d3342b", 0, 192); band(g, "#ffd23f", 18, 10); band(g, "#ffd23f", 164, 10); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(64, 80, 36, 20, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(94, 80); g.lineTo(116, 62); g.lineTo(116, 98); g.fill(); g.fillStyle = "#1c2a3a"; g.beginPath(); g.arc(44, 76, 4, 0, 7); g.fill(); text(g, "BALIQ", 64, 132, 30, "#fff"); })], [fuse([-1, 1].flatMap((q) => [[long(cyl(0.205, 0.205, 0.02, 28)).translate(0, 0, q * 0.165), "#d5dbe2"], [long(new THREE.TorusGeometry(0.205, 0.014, 8, 28).rotateX(PI / 2)).translate(0, 0, q * 0.165), "#f4f7fa"]])), VC({ metalness: 0.7, roughness: 0.25 })]] }),
  makaron: () => ({ r: 0.24, h: 0.1, parts: [[box(0.44, 0.19, 0.6, 0.09), face((g) => { band(g, "#f6c12e", 0, 192); band(g, "#1c4fa3", 0, 58); text(g, "MAKARON", 64, 32, 23, "#fff"); g.strokeStyle = "#e09a1a"; g.lineWidth = 7; for (let i = 0; i < 26; i++) { const x = 14 + (i * 37) % 102, y = 72 + (i * 53) % 108; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 13, y + (i % 2 ? 9 : -9)); g.stroke(); } })], [fuse([-1, 1].map((q) => [put(box(0.43, 0.02, 0.09, 0.008), 0, 0, q * 0.32), "#f6c12e"])), VC()]] }),
  shokolad: () => ({ r: 0.16, h: 0.045, parts: [[box(0.3, 0.085, 0.62, 0.015), face((g) => { band(g, "#4a1f5e", 0, 192); band(g, "#e8b23a", 150, 42); text(g, "SHOKO", 64, 84, 34, "#ffd97a", -PI / 2 + PI / 2); g.fillStyle = "#6b3417"; for (let i = 0; i < 3; i++) g.fillRect(24 + i * 28, 104, 24, 24); })]] }),
  non: () => ({ r: 0.3, h: 0.075, parts: [[fuse([[lathe([[0.001, -0.055], [0.3, -0.055], [0.345, 0], [0.32, 0.06], [0.24, 0.05], [0.17, 0.012], [0.001, 0.01]], 36), (x, y, z) => (Math.hypot(x, z) < 0.18 ? "#e9b96a" : y > 0.03 ? "#c47a26" : "#d99542")], ...C(18, (i) => [put(ball(0.012, 6, 5), Math.cos(i * 2.4) * 0.036 * Math.sqrt(i), 0.018, Math.sin(i * 2.4) * 0.036 * Math.sqrt(i), 0, i, 0, 1, 0.5, 1.7), "#fff3d6"])]), VC({ roughness: 0.7 })]], flip: true }),
  tuxum: () => ({ r: 0.27, h: 0.12, parts: [[fuse([[put(box(0.5, 0.16, 0.72, 0.04), 0, 0.03, 0), "#9aa79c"], ...C(6, (i) => [put(cyl(0.115, 0.09, 0.08, 14), (i % 2 - 0.5) * 0.23, -0.07, (Math.floor(i / 2) - 1) * 0.225), "#8a978c"]), ...C(6, (i) => [put(ball(0.095, 16, 12), (i % 2 - 0.5) * 0.23, -0.12, (Math.floor(i / 2) - 1) * 0.225, 0, 0, 0, 1, 1.25, 1), i % 3 ? "#f3dcc0" : "#fffaf0"])]), VC({ roughness: 0.6 })]] }),
  olma: () => ({ r: 0.26, h: 0.2, parts: [[fuse(C(5, (i) => { const a = i * 1.571, x = i < 4 ? Math.cos(a) * 0.17 : 0, z = i < 4 ? Math.sin(a) * 0.17 : 0, y = i < 4 ? 0 : 0.19; return [[put(ball(0.155, 18, 14), x, y, z, 0, 0, 0, 1, 0.92, 1), i % 2 ? "#d8241c" : "#8fc63a"], [put(cyl(0.01, 0.01, 0.09, 6), x, y + 0.17, z, 0.2), "#5a3a1c"], [put(ball(0.045, 8, 6), x + 0.05, y + 0.18, z, 0, 0, 0.4, 1, 0.25, 0.55), "#3f9a2f"]]; }).flat()), VC({ roughness: 0.3 })]] }),
  kartoshka: () => ({ r: 0.26, h: 0.2, parts: [[fuse(C(6, (i) => { const a = i * 1.257; return [put(ball(0.155, 14, 10), i < 5 ? Math.cos(a) * 0.19 : 0, i < 5 ? 0 : 0.17, i < 5 ? Math.sin(a) * 0.19 : 0, i, a, 0, 1.25, 0.82, 0.92), ["#b98a4e", "#a87a42", "#c4965a"][i % 3]]; })), VC({ roughness: 0.9 })]] }),
  pomidor: () => ({ r: 0.26, h: 0.2, parts: [[fuse(C(5, (i) => { const a = i * 1.571, x = i < 4 ? Math.cos(a) * 0.17 : 0, z = i < 4 ? Math.sin(a) * 0.17 : 0, y = i < 4 ? 0 : 0.17; return [[put(ball(0.155, 18, 14), x, y, z, 0, 0, 0, 1, 0.85, 1), "#e2230f"], ...C(5, (j) => [put(ball(0.035, 6, 4), x + Math.cos(j * 1.257) * 0.045, y + 0.128, z + Math.sin(j * 1.257) * 0.045, 0, -j * 1.257, 0, 1.7, 0.3, 0.55), "#3f8f2a"])]; }).flat()), VC({ roughness: 0.22 })]] }),
  sharbat: () => ({ r: 0.22, h: 0.16, parts: [[box(0.31, 0.31, 0.56, 0.02), face((g) => { band(g, "#ff8a1f", 0, 192); g.fillStyle = "#ffb347"; g.beginPath(); g.arc(64, 118, 44, 0, 7); g.fill(); g.strokeStyle = "#fff3d6"; g.lineWidth = 4; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(64, 118); g.lineTo(64 + Math.cos(i * 0.785) * 38, 118 + Math.sin(i * 0.785) * 38); g.stroke(); } text(g, "SHARBAT", 64, 38, 24, "#fff"); })], [fuse([[put(cyl(0.022, 0.022, 0.3, 8), 0.08, 0.02, -0.38, PI / 2), "#ffffff"], [put(cyl(0.05, 0.05, 0.05, 12), -0.05, 0, -0.3, PI / 2), "#2f9a3a"]]), VC()]] }),
  chips: () => ({ r: 0.27, h: 0.1, parts: [[box(0.5, 0.19, 0.6, 0.09), face((g) => { band(g, "#d3202b", 0, 192); g.fillStyle = "#ffd23f"; g.beginPath(); g.ellipse(64, 112, 48, 30, -0.2, 0, 7); g.fill(); g.fillStyle = "#e8a01f"; for (const [x, y] of [[44, 104], [70, 118], [86, 100]]) { g.beginPath(); g.ellipse(x, y, 17, 10, 0.4, 0, 7); g.fill(); } text(g, "CHIPS", 64, 44, 37, "#fff", -0.08); })], [fuse([-1, 1].map((q) => [put(box(0.49, 0.02, 0.09, 0.008), 0, 0, q * 0.32), "#f4f7fa"])), VC({ metalness: 0.5, roughness: 0.3 })]] }),
  banan: () => ({ r: 0.26, h: 0.16, parts: [[fuse([...C(4, (i) => [put(new THREE.TorusGeometry(0.3, 0.06, 9, 18, 1.9), (i - 1.5) * 0.115, -0.1 + Math.abs(i - 1.5) * -0.02, 0, 0, PI / 2 + (i - 1.5) * 0.12, 0.62), (x, y, z) => (Math.abs(z) > 0.27 ? "#6b5a1c" : "#ffd21f")]), [put(cyl(0.05, 0.07, 0.12, 8), 0, 0.02, 0.27, 0.9), "#8a7a24"]]), VC({ roughness: 0.45 })]] }),
  choy: () => ({ r: 0.24, h: 0.16, parts: [[box(0.36, 0.31, 0.46, 0.02), face((g) => { band(g, "#1f7a4a", 0, 192); band(g, "#e8c65a", 22, 6); band(g, "#e8c65a", 164, 6); text(g, "KO'K", 64, 62, 34, "#ffe9a8"); text(g, "CHOY", 64, 98, 34, "#ffe9a8"); g.fillStyle = "#8fd06a"; g.beginPath(); g.ellipse(52, 138, 22, 9, -0.5, 0, 7); g.ellipse(80, 136, 22, 9, 0.5, 0, 7); g.fill(); })]] }),
  kolbasa: () => ({ r: 0.14, h: 0.14, parts: [[fuse([[long(new THREE.CapsuleGeometry(0.135, 0.5, 6, 20)), "#8a2f25"], ...[-1, 1].flatMap((q) => [[put(cyl(0.03, 0.03, 0.06, 8), 0, 0, q * 0.41, PI / 2), "#d5dbe2"], [put(ball(0.05, 8, 6), 0, 0, q * 0.46), "#8a2f25"]])]), VC({ roughness: 0.4 })], [long(cyl(0.139, 0.139, 0.22, 20, true)), face((g) => { band(g, "#fff3d6", 0, 192); band(g, "#c8322b", 0, 40); band(g, "#c8322b", 152, 40); text(g, "KOLBASA", 64, 98, 25, "#8a2f25"); })]] }),
  uzum: () => ({ r: 0.26, h: 0.18, parts: [[fuse([...C(34, (i) => { const k = i / 34, r = 0.22 * (1 - k * 0.75), a = i * 2.4; return [put(ball(0.068, 10, 8), Math.cos(a) * r, Math.abs(Math.sin(a * 1.7)) * 0.1 * (1 - k * 0.5), -0.26 + k * 0.58 + Math.sin(a) * 0.03), ["#6b2a7f", "#7d3695", "#5a2070"][i % 3]]; }), [put(cyl(0.02, 0.03, 0.18, 7), 0, 0.06, -0.36, PI / 2 + 0.3), "#6b8a2f"], [put(ball(0.1, 9, 6), 0.09, 0.12, -0.3, 0, 0, 0.3, 1, 0.2, 0.9), "#5fa83a"]]), VC({ roughness: 0.28 })]] }),
  tort: () => ({ r: 0.32, h: 0.2, parts: [[box(0.58, 0.39, 0.58, 0.02), face((g) => { band(g, "#ff9ec4", 0, 192); g.fillStyle = "#fff"; for (let i = 0; i < 22; i++) { g.beginPath(); g.arc((i * 41) % 128, (i * 67) % 192, 5, 0, 7); g.fill(); } g.beginPath(); g.ellipse(64, 96, 50, 30, 0, 0, 7); g.fill(); text(g, "TORT", 64, 98, 32, "#d3386f"); })], [fuse([[put(box(0.08, 0.4, 0.595, 0.01), 0, 0, 0), "#d3386f"], [put(box(0.595, 0.4, 0.08, 0.01), 0, 0, 0), "#d3386f"]]), VC({ roughness: 0.4 })]] }),
};
const made = {}, model = (k) => (made[k] ||= SHAPE[k]());
let CODE = null, TAG = null;
const code = () => (CODE ||= mat({ map: tex(96, 64, (g) => { const R = rng(5); g.fillStyle = "#fff"; g.fillRect(0, 0, 96, 64); g.fillStyle = "#0b0b0d"; for (let y = 5; y < 91; ) { const w = 1 + Math.floor(R() * 4); g.fillRect(y, 6, w, 42); y += w + 1 + Math.floor(R() * 4); } g.font = "700 10px monospace"; g.fillText("4 780012 34", 12, 59); }), roughness: 0.6 }));
const tag = () => (TAG ||= mat({ map: tex(64, 64, (g) => { g.fillStyle = "#ffb020"; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(32, 32, 24, 0, 7); g.fill(); text(g, "✓", 32, 34, 34, "#0f9a56"); }), transparent: true, roughness: 0.6 }));
/** Bitta tovar. spin.rotation.z — dumalash; 0 bo'lsa shtrix-kod tepaga qaragan. */
export class Good {
  constructor(parent, k) {
    const m = model(k); this.k = k; this.r = m.r * BIG; this.root = new THREE.Group(); this.spin = new THREE.Group(); this.spin.scale.setScalar(BIG); this.root.add(this.spin); parent.add(this.root);
    for (const [g, q] of m.parts) { const x = new THREE.Mesh(g, q); x.castShadow = x.receiveShadow = true; this.spin.add(x); }
    this.label = new THREE.Mesh(GOODS[k].kg ? new THREE.CircleGeometry(0.085, 20) : new THREE.PlaneGeometry(0.25, 0.165).rotateZ(PI / 2), GOODS[k].kg ? tag() : code()); this.label.rotation.x = -PI / 2; this.label.position.y = m.h + (m.flip ? 0.004 : 0.006); this.label.visible = !GOODS[k].kg; this.spin.add(this.label);
    Object.assign(this, { place: "belt", done: false, phi: 0, home: V(0, 0, 0), t: 0 });
  }
  get up() { return Math.atan2(Math.sin(this.phi), Math.cos(this.phi)); } // 0 — kod tepada
  update(dt) { this.spin.rotation.z += (this.phi - this.spin.rotation.z) * Math.min(1, dt * 20); }
  dispose() { this.root.removeFromParent(); }
}
/** Chekdagi rasmlar. */
export const pictures = (S, list) => snaps(S, list.map((k) => { const g = new THREE.Group(), w = new THREE.Group(); for (const [a, b] of model(k).parts) g.add(new THREE.Mesh(a, b)); g.rotation.y = GOODS[k].kg ? 0 : 0.5; if (k === "tuxum") g.rotation.z = PI; w.add(g); return [k, w]; }), { w: 72, h: 72, r: 0.43, from: [0.2, 1.5, 1.5], y: 0.02 });

// ───────────── pullar ─────────────
const CASH = { 1: ["#8fa07c", "#5d6f4c"], 2: ["#7fb0d6", "#356a96"], 5: ["#86c08a", "#2f7a3c"], 10: ["#8d9be0", "#3c4aa8"], 20: ["#eeb06a", "#b0651c"], 50: ["#d596c9", "#8f3c86"], 100: ["#7cc9c2", "#1f7f7a"], 200: ["#e8a0a0", "#a83c3c"], 500: ["#d9c27a", "#8a6a1c"] };
const bills = {};
const bill = (n) => (bills[n] ||= mat({ roughness: 0.85, side: THREE.DoubleSide, map: tex(112, 200, (g) => {
  const [a, b] = CASH[n]; g.fillStyle = "#f7f3e6"; g.fillRect(0, 0, 112, 200); g.fillStyle = a; g.fillRect(5, 5, 102, 190); g.strokeStyle = b; g.lineWidth = 3; g.strokeRect(10, 10, 92, 180);
  g.globalAlpha = 0.35; g.strokeStyle = "#fff"; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(56, 100, 12 + i * 9, 0, 7); g.stroke(); } g.globalAlpha = 1;
  g.fillStyle = "#f7f3e6"; g.beginPath(); g.arc(56, 88, 36, 0, 7); g.fill(); text(g, String(n), 56, 86, n > 99 ? 36 : 46, b); text(g, "MING", 56, 112, 13, b); text(g, "SO'M", 56, 158, 22, "#fff"); text(g, String(n), 24, 26, 18, "#fff"); text(g, String(n), 88, 26, 18, "#fff");
}) }));
const NOTE = new THREE.PlaneGeometry(0.54, 0.96, 1, 6).rotateX(-PI / 2);
export const note = (n) => { const m = new THREE.Mesh(NOTE, bill(n)); m.castShadow = m.receiveShadow = true; m.n = n; return m; };

// ───────────── do'kon ─────────────
/** o: { up, sign } → { hall, prep, belt, laser, led, screen(f), scale, bag, drawer, dish, card, pos, update(dt, t) } */
export function store(S, o) {
  const { scene, add } = S, { up } = o, gold = !!up.gold, live = [], R = rng(21), rnd = (a, b) => a + R() * (b - a), steel = gold ? "#f0c04a" : "#c3cad3", main = gold ? "#d9a13b" : "#1f9d62";
  S.light.position.set(-3, 9, 5); S.light.color.set("#fffaf0");
  const sky = scene.children.find((x) => x.isHemisphereLight); sky.color.set("#ffffff"); sky.groundColor.set("#7a8a94");
  const flat = (w, h, m, x, y, z, rx = 0, p = scene) => { const q = add(new THREE.PlaneGeometry(w, h), m, p, false); q.position.set(x, y, z); q.rotation.x = rx; return q; };
  flat(40, 14, mat({ map: tiles(4, "#eef2f4", "#dfe6ea", "#b9c4ca", [7, 2.4]), roughness: 0.25 }), 0, -0.9, -9.9, -PI / 2);
  flat(40, 9, mat({ color: "#d9f0e3", roughness: 0.9 }), 0, 3, -13.5);
  // peshtaxtalar: har xil rangli qutilar, idishlar
  const parts = [], cols = ["#e5405f", "#ffc233", "#2a7fd6", "#2ec27e", "#ff8a3d", "#8a5cf0", "#ffffff", "#d3202b", "#59c3d6"], plain = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  for (const [x, z, r] of [[-4.1, -7.2, 0.18], [0, -8.6, 0], [4.1, -7.2, -0.18], [-8.4, -8.8, 0.3], [8.4, -8.8, -0.3]]) {
    const q = [[plain(3.5, 0.24, 1).translate(0, 0.12, 0), main], [plain(3.5, 2.7, 0.1).translate(0, 1.45, -0.42), "#f4f7f9"]];
    for (let s = 0; s < 4; s++) { q.push([plain(3.5, 0.06, 0.9).translate(0, 0.26 + s * 0.66, 0), "#cfd8de"], [plain(3.5, 0.1, 0.03).translate(0, 0.25 + s * 0.66, 0.46), s % 2 ? "#ffc233" : main]); for (let i = 0; i < 9; i++) { const c = cols[Math.floor(R() * cols.length)], h = rnd(0.28, 0.5), w = rnd(0.24, 0.33); for (const dz of [0.22, -0.12]) q.push([(i + s) % 3 ? plain(w, h, 0.28).translate((i - 4) * 0.38, 0.29 + s * 0.66 + h / 2, dz) : cyl(w * 0.42, w * 0.42, h, 9).translate((i - 4) * 0.38, 0.29 + s * 0.66 + h / 2, dz), c]); } }
    for (const [g, c] of q) parts.push([put(g, x, -0.9, z, 0, r), c]);
  }
  // meva rastasi
  for (const x of [-2.2, 2.2]) { parts.push([put(plain(1.7, 0.7, 1), x, -0.55, -5.6), "#8f5a2e"]); for (let i = 0; i < 26; i++) parts.push([put(ball(0.14, 9, 7), x + rnd(-0.7, 0.7), -0.1 + rnd(0, 0.1), -5.6 + rnd(-0.36, 0.36)), x < 0 ? ["#e2230f", "#8fc63a", "#d8241c"][i % 3] : ["#ff9a1f", "#ffd21f", "#ff8a1f"][i % 3]]); }
  add(fuse(parts), VC({ roughness: 0.6 }));
  const tube = []; for (const x of [-4, 0, 4]) tube.push([put(plain(3, 0.08, 0.22), x, 4.9, -6.5), "#ffffff"]); add(fuse(tube), new THREE.MeshBasicMaterial({ color: "#f4fbff", toneMapped: false }), scene, false);
  const boards = [["🍞 NON", -3.4], ["🥛 SUT", 0], ["🍎 MEVA", 3.4]]; for (const [t, x] of boards) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.55), new THREE.MeshBasicMaterial({ toneMapped: false, map: tex(256, 84, (g) => { g.fillStyle = main; g.beginPath(); g.roundRect(0, 0, 256, 84, 18); g.fill(); text(g, t, 128, 44, 42, "#fff"); }), transparent: true })); m.position.set(x, 2.75, -7.4); scene.add(m); }
  const s = signboard(o.sign, { w: 4.8, neon: !!up.neon, gold, tint: ["#1f9d62", "#ffffff"], glow: "#2ee59d" }); s.position.set(0, 3.6, -5.75); scene.add(s);
  live.push(cozy(S, up, { sofa: [-1.5, -0.9, -6.4, 0.3, 0.9], tea: [1.6, -0.9, -6.3, -0.2, 1], music: [0.2, -0.9, -7, 0, 1] }));
  // xaridorlar tomoni
  add(fuse([[put(box(40, 1.4, 0.5, 0.03), 0, -0.2, COUNTER.z), main], [put(box(40, 0.1, 0.54, 0.02), 0, 0.02, COUNTER.z), "#ffffff"], [put(box(40, 0.09, 0.7, 0.04), 0, COUNTER.y - 0.045, COUNTER.z), gold ? "#ffd76a" : "#e9eef2"]]), VC({ roughness: 0.4 }));

  // ───── kassa stoli ─────
  flat(40, EDGE + 3, mat({ map: tex(256, 256, (g) => { g.fillStyle = gold ? "#ecd9a4" : "#c3d3cd"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "255,255,255" : "40,80,70"},${rnd(0.05, 0.16)})`; g.fillRect(R() * 256, R() * 256, rnd(1, 4), rnd(1, 4)); } }, [14, 1.6]), roughness: 0.42 }), 0, 0, (EDGE - 3) / 2, -PI / 2);
  const front = [[put(box(40, 0.1, 0.1, 0.04), 0, -0.04, EDGE), steel], [put(plain(40, 3, 0.04), 0, -1.55, EDGE - 0.03), main], [put(box(4.1, 0.3, 0.08, 0.03), 0, -0.26, EDGE + 0.02), "#e9eef2"], [put(box(0.9, 0.05, 0.08, 0.02), 0, -0.26, EDGE + 0.09), "#8a929c"], [put(plain(4.1, 0.05, 0.42), 0, -1.02, EDGE + 0.2), steel], [put(plain(4.1, 0.12, 0.03), 0, -0.98, EDGE + 0.42), steel]];
  for (let i = 0; i < 13; i++) for (const q of [0, 1]) front.push([put(plain(0.24, rnd(0.2, 0.3), 0.14), (i - 6) * 0.31, -0.86, EDGE + 0.1 + q * 0.19), cols[Math.floor(R() * cols.length)]]); // kassa oldidagi shirinliklar
  add(fuse(front), VC({ roughness: 0.4 }));
  const desk = [[put(box(2.5, TOP - 0.01, 1.98, 0.03), 1.41, (TOP - 0.01) / 2, SCAN.z), steel], [put(box(SCAN.w + 0.1, TOP, SCAN.d + 0.24, 0.04), SCAN.x, TOP / 2 - 0.002, SCAN.z), steel], ...[-1, 1].map((q) => [put(box(2.5, 0.1, 0.07, 0.03), 1.41, TOP + 0.02, SCAN.z + q * 0.97), gold ? "#d9a13b" : "#8a929c"]), [put(box(0.34, 0.78, 2.04, 0.08), 2.72, 0.39, SCAN.z), main], [put(box(0.02, 0.5, 1.6, 0.005), 2.545, 0.4, SCAN.z), "#15181c"], ...C(7, (i) => [put(box(0.015, 0.46, 0.19, 0.005), 2.53, 0.42, SCAN.z + (i - 3) * 0.22), i % 2 ? "#3a424a" : "#59636d"]), [put(box(0.1, 0.1, 1.94, 0.03), 0.16, TOP + 0.01, SCAN.z), "#8a929c"], [put(box(1.1, 0.05, 1.3, 0.03), BAG.x, 0.025, BAG.z), "#b9c4ca"]];
  add(fuse(desk), VC({ metalness: 0.55, roughness: 0.32 }));
  const rubber = tex(128, 64, (g) => { g.fillStyle = "#23262b"; g.fillRect(0, 0, 128, 64); g.fillStyle = "#2f333a"; for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 5, 64); g.fillStyle = "#ffffff10"; g.fillRect(0, 0, 128, 3); }, [5, 1]);
  const belt = flat(2.36, 1.82, mat({ map: rubber, roughness: 0.85 }), 1.38, TOP + 0.004, SCAN.z, -PI / 2); belt.v = 0;
  const glass = flat(SCAN.w, SCAN.d, mat({ color: "#1a1417", roughness: 0.12, metalness: 0.4 }), SCAN.x, TOP + 0.004, SCAN.z, -PI / 2);
  const laser = flat(SCAN.w * 0.96, SCAN.d * 0.96, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, map: tex(256, 256, (g) => { g.lineCap = "round"; for (const [w, c] of [[16, "rgba(255,30,30,.16)"], [7, "rgba(255,40,40,.5)"], [2.5, "#ff9a9a"]]) { g.strokeStyle = c; g.lineWidth = w; for (const [a, b, x, y] of [[20, 128, 236, 128], [128, 20, 128, 236], [52, 52, 204, 204], [204, 52, 52, 204]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); } } }) }), SCAN.x, TOP + 0.009, SCAN.z, -PI / 2);
  const led = new THREE.Mesh(new THREE.BoxGeometry(SCAN.w + 0.08, 0.05, 0.06), new THREE.MeshBasicMaterial({ color: "#ff3b3b", toneMapped: false })); led.position.set(SCAN.x, TOP + 0.03, SCAN.z - SCAN.d / 2 - 0.09); scene.add(led);

  // ───── tarozi, ekran, terminal, pul laganchasi, tortma: yotiq ekranda yonga suriladi ─────
  const prep = new THREE.Group(); scene.add(prep);
  add(fuse([[put(box(0.86, 0.17, 0.9, 0.06), SCALE.x, 0.085, SCALE.z), "#f4f7fa"], [put(cyl(0.41, 0.41, 0.03, 40), SCALE.x, 0.2, SCALE.z - 0.04), "#c3cad3"], [put(cyl(0.08, 0.08, 0.06, 14), SCALE.x, 0.18, SCALE.z - 0.04), "#8a929c"], [put(box(0.62, 0.1, 0.17, 0.03), SCALE.x, 0.13, SCALE.z + 0.4, 0.6), "#1d2b26"]]), VC({ metalness: 0.3, roughness: 0.35 }), prep);
  const panel = (w, h, cw, ch, x, y, z, rx) => { const c = document.createElement("canvas"); c.width = cw; c.height = ch; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = flat(w, h, new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), x, y, z, rx, prep); m.draw = (k, f) => { if (m.sig === k) return; m.sig = k; const g = c.getContext("2d"); g.clearRect(0, 0, cw, ch); f(g, cw, ch); t.needsUpdate = true; }; return m; };
  const kg = panel(0.52, 0.12, 156, 36, SCALE.x, 0.195, SCALE.z + 0.43, -1.0);
  add(fuse([[put(box(1.34, 0.82, 0.09, 0.04), DISH.x, 0.5, -0.12, -0.62), "#20262c"], [put(box(0.16, 0.4, 0.14, 0.03), DISH.x, 0.14, -0.26), "#3a424a"], [put(box(0.6, 0.05, 0.4, 0.03), DISH.x, 0.03, -0.18), "#3a424a"], [lathe([[0.001, 0.03], [0.6, 0.03], [0.72, 0.075], [0.73, 0.06], [0.6, 0], [0.001, 0]], 40).scale(1, 1, 0.72).translate(DISH.x, 0, DISH.z), gold ? "#ffd76a" : "#2a7fd6"]]), VC({ roughness: 0.35, side: THREE.DoubleSide }), prep);
  const screen = panel(1.24, 0.72, 384, 224, DISH.x, 0.527, -0.077, -0.62);
  add(fuse([[put(box(0.62, 0.2, 0.92, 0.07), POS.x, 0.1, POS.z), "#2b3138"], [put(box(0.44, 0.02, 0.26, 0.01), POS.x - 0.04, 0.205, POS.z - 0.26), "#7fe0b0"], ...C(9, (i) => [put(box(0.1, 0.03, 0.075, 0.015), POS.x - 0.17 + (i % 3) * 0.13, 0.205, POS.z - 0.02 + Math.floor(i / 3) * 0.105), i === 8 ? "#2ec27e" : i === 6 ? "#e5405f" : "#e9eef2"]), [put(box(0.045, 0.06, 0.94, 0.01), POS.x + 0.245, 0.19, POS.z), "#0d1013"], ...C(3, (i) => [put(new THREE.ConeGeometry(0.04, 0.07, 3), POS.x + 0.15, 0.208, POS.z - 0.05 + i * 0.13, PI / 2, 0, 0), "#ffc233"])]), VC({ roughness: 0.4 }), prep);
  const card = new THREE.Group(), cm = add(box(0.05, 0.5, 0.78, 0.01), mat({ color: "#7c5cff", roughness: 0.25 }), card); cm.position.y = 0; add(fuse([[put(box(0.054, 0.09, 0.78, 0.005), 0, 0.12, 0), "#17131f"], [put(box(0.056, 0.12, 0.14, 0.01), 0, -0.05, -0.22), "#ffd76a"]]), VC({ metalness: 0.5, roughness: 0.3 }), card); card.visible = false; prep.add(card);
  const drawer = new THREE.Group(), W = 3.96 / 6, dz = EDGE + 0.68; prep.add(drawer); drawer.slots = NOTES.map((n, i) => ({ n, x: (i - 2.5) * W, z: dz, w: W, d: 1.2, up: 0 }));
  add(fuse([[put(box(4.06, 0.03, 1.28, 0.01), 0, 0.02, dz), "#2f363d"], ...[-1, 1].map((q) => [put(box(4.08, 0.16, 0.06, 0.02), 0, 0.08, dz + q * 0.63), gold ? "#d9a13b" : "#5b6670"]), ...C(7, (i) => [put(box(0.05, 0.15, 1.28, 0.02), (i - 3) * W, 0.08, dz), gold ? "#d9a13b" : "#5b6670"])]), VC({ metalness: 0.4, roughness: 0.4 }), drawer);
  for (const q of drawer.slots) { q.pile = new THREE.Group(); q.pile.position.set(q.x, 0.05, q.z); for (let i = 0; i < 4; i++) { const m = note(q.n); m.position.set(rnd(-0.015, 0.015), i * 0.014, rnd(-0.03, 0.03)); m.rotation.y = rnd(-0.05, 0.05); q.pile.add(m); } drawer.add(q.pile); }
  // xalta
  const paper = face((g) => { band(g, "#fffaf0", 0, 192); g.fillStyle = main; g.beginPath(); g.arc(64, 92, 38, 0, 7); g.fill(); text(g, "🛒", 64, 96, 42, "#fff"); band(g, main, 172, 20); }, { side: THREE.DoubleSide, roughness: 0.7 }), bagGeo = () => { const g = new THREE.CylinderGeometry(0.72, 0.64, 0.74, 4, 1, true, PI / 4).toNonIndexed(), u = g.attributes.uv; g.computeVertexNormals(); for (let i = 0; i < u.count; i++) u.setX(i, [2, 4, 5].includes(i % 6) ? 1 : 0); return g; }; // rasm har yoniga to'liq tushadi
  /** Yangi bo'sh xalta. */
  const newBag = () => { const g = new THREE.Group(), m = add(bagGeo(), paper, g); m.position.y = 0.39; m.scale.z = 0.95; add(fuse([[put(box(0.88, 0.02, 0.84, 0.01), 0, 0.03, 0), "#e8dcc4"], ...[-1, 1].map((q) => [put(new THREE.TorusGeometry(0.19, 0.022, 6, 18, PI), 0, 0.76, q * 0.47, q * 0.25), main])]), VC({ side: THREE.DoubleSide }), g); scene.add(g); g.list = []; g.goods = []; return g; };
  const hall = new THREE.Group(); hall.position.set(0, COUNTER.y, -2.55); hall.scale.setScalar(HALL); scene.add(hall);
  let flash = 0;
  return {
    hall, prep, belt, laser, led, screen, kg, card, drawer, newBag, glass, blink(ok) { flash = ok ? 1 : -1; },
    update(dt, t) {
      flash -= Math.sign(flash) * Math.min(Math.abs(flash), dt * 2.2); led.material.color.set(flash > 0.02 ? "#2ee59d" : flash < -0.02 ? "#ff2020" : "#7a1c1c"); laser.material.opacity = 0.65 + Math.sin(t * 9) * 0.2 + Math.max(0, flash) * 0.6; laser.material.color.set(flash > 0.02 ? "#4dff9a" : "#ffffff");
      if (belt.v) rubber.offset.x += belt.v * dt * 2; live.forEach((f) => f(dt, t));
    },
  };
}
