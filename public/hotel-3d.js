// Mehmonxona sahnasi: qabulxona, xonalar (chang, axlat, g'ijim choyshab), jihozlar aravasi va uxlayotgan mehmon.
import { THREE, signboard, cozy, snaps, pans, wood, tiles, soft, lathe, tex, put, fuse, mat, box, cyl, ball, VC } from "./craft-3d.js";
import { person } from "./pizza-people.js";
import { rng, clamp } from "./craft-sim.js";
import { DUST, dirty } from "./hotel-sim.js";

export const COUNTER = { y: 0.57, z: -3.05 }, SEATS = [-1.38, 0, 1.38], HALL = 0.52, W = 4.7;
export const BED = { x: -0.62, z: -1.14, y: 0.5, w: 1.68, l: 2.12 }, BIN = { x: 1.7, z: 0.5 }, KEY = { x: 0.69, y: 0.6, z: -2.86 }, VAC = { x: -1.5, z: 0.6 }, FLOOR = { x: 0, z: -0.78, w: 4.64, d: 3.84 };
const PI = Math.PI, hy = Math.hypot, V = (x, y, z) => new THREE.Vector3(x, y, z), C = (n, f) => Array.from({ length: n }, (_, i) => f(i)), plain = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const text = (g, t, x, y, s, c) => { g.font = `800 ${s}px Manrope,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = c; g.fillText(t, x, y); };
const LOOK = [{ wall: "#4a78b0", rug: "#2f5f9c", soft: "#5f93cc" }, { wall: "#549a72", rug: "#2f7a55", soft: "#6fb88c" }, { wall: "#b5607f", rug: "#8f3f60", soft: "#d283a0" }, { wall: "#b8923f", rug: "#8a6420", soft: "#d9b25a" }];
/** Bo'sh pol: yotoq, tumbochka, stol va chelak ostiga chang tushmaydi. */
const open = (x, z) => Math.abs(x) < 2.05 && z < 1 && z > -1.7 && !(x < 0.36 && z < 0.06) && !(x < 1.05 && z < -1.7) && hy(x - 1.55, z + 1.72) > 0.6 && hy(x - BIN.x, z - BIN.z) > 0.34 && !(Math.abs(x - VAC.x) < 0.45 && z > VAC.z - 0.35);

// ───────────── xonaga qo'yiladiganlar (pasti y = 0) ─────────────
const petal = (x, y, z, c) => [...C(6, (i) => [put(ball(0.045, 8, 6), x + Math.cos(i * 1.047) * 0.05, y, z + Math.sin(i * 1.047) * 0.05, 0, 0, 0, 1, 0.55, 1), c]), [put(ball(0.032, 8, 6), x, y + 0.02, z), "#ffd23f"]];
const SHAPE = {
  gul: () => [[lathe([[0.001, 0], [0.08, 0], [0.12, 0.1], [0.07, 0.24], [0.095, 0.3]], 20), "#4db6e2"], ...[[0, 0.52, 0, "#ff5f8f"], [0.12, 0.45, 0.05, "#ffb02e"], [-0.12, 0.46, 0.03, "#ff7f5c"], [0.03, 0.44, 0.13, "#e58cf0"], [0.02, 0.45, -0.12, "#ff5f8f"]].flatMap(([x, y, z, c]) => [...petal(x, y, z, c), [put(cyl(0.01, 0.01, y - 0.24, 6), x * 0.55, (y + 0.24) / 2, z * 0.55, z * 0.8, 0, -x * 0.8), "#3f8f2a"]]), [put(ball(0.09, 10, 6), 0.08, 0.36, 0.08, 0.5, 0, 0.6, 1.2, 0.2, 0.6), "#4fa83a"], [put(ball(0.09, 10, 6), -0.09, 0.36, 0.05, 0.5, 0, -0.6, 1.2, 0.2, 0.6), "#4fa83a"]],
  meva: () => [[lathe([[0.001, 0], [0.12, 0], [0.13, 0.03], [0.27, 0.13], [0.29, 0.13], [0.15, 0.01]], 28), "#f4f7fa"], ...[[-0.1, 0.17, 0.05, "#d8241c"], [0.09, 0.17, 0.09, "#8fc63a"], [0.02, 0.17, -0.11, "#ff9a1f"], [0.0, 0.27, 0.01, "#d8241c"]].map(([x, y, z, c]) => [put(ball(0.09, 14, 10), x, y, z), c]), ...C(9, (i) => [put(ball(0.035, 8, 6), 0.17 + (i % 3) * 0.035, 0.17 + Math.floor(i / 3) * 0.035, -0.05 + (i % 2) * 0.05), "#6b2a7f"])],
  sochiq: () => [[put(box(0.46, 0.09, 0.3, 0.04), 0, 0.045, 0), "#f7fbff"], [put(new THREE.ConeGeometry(0.15, 0.3, 14), 0.04, 0.17, 0, 0, 0, PI / 2, 0.75, 1, 0.9), "#ffffff"], [put(new THREE.TorusGeometry(0.12, 0.034, 9, 18, PI * 1.05), -0.13, 0.27, 0, 0, 0, PI * 0.42), "#ffffff"], [put(ball(0.05, 10, 8), -0.09, 0.4, 0, 0, 0, 0, 1.3, 0.9, 0.9), "#ffffff"], [put(new THREE.ConeGeometry(0.018, 0.06, 7), -0.02, 0.39, 0, 0, 0, -PI / 2 - 0.2), "#ff9a3f"], [put(ball(0.009, 6, 5), -0.08, 0.415, 0.04), "#1c1c22"], [put(new THREE.ConeGeometry(0.07, 0.14, 8), 0.2, 0.22, 0, 0, 0, -0.9, 1, 1, 0.5), "#f0f6fb"]],
  shippak: () => [-1, 1].flatMap((q) => [[put(box(0.15, 0.045, 0.36, 0.022), q * 0.11, 0.022, 0, 0, q * -0.06), "#fff6e8"], [put(new THREE.TorusGeometry(0.075, 0.035, 8, 16, PI), q * 0.11, 0.035, -0.07, 0, 0, 0, 1, 1, 2.6), "#ff8fb0"], [put(ball(0.035, 8, 6), q * 0.11, 0.115, -0.06), "#ffffff"]]),
  choy: () => [[put(cyl(0.27, 0.27, 0.02, 28), 0.04, 0.01, 0), "#c98f52"], [put(ball(0.115, 18, 12), -0.05, 0.125, -0.02, 0, 0, 0, 1.1, 0.95, 1.1), "#1f6fb8"], [put(cyl(0.02, 0.035, 0.15, 9), 0.09, 0.15, -0.02, 0, 0, -0.9), "#1f6fb8"], [put(new THREE.TorusGeometry(0.06, 0.016, 7, 14, PI), -0.17, 0.13, -0.02, 0, 0, PI / 2), "#1f6fb8"], [put(ball(0.024, 8, 6), -0.05, 0.245, -0.02), "#ffd23f"], [lathe([[0.001, 0], [0.04, 0], [0.075, 0.07], [0.068, 0.07], [0.001, 0.02]], 16).translate(0.17, 0.02, 0.09), "#ffffff"], [put(cyl(0.062, 0.062, 0.005, 14), 0.17, 0.078, 0.09), "#c98a2f"]],
  shokolad: () => [[put(box(0.26, 0.05, 0.2, 0.012), 0, 0.025, 0), "#c8322b"], ...C(6, (i) => [put(ball(0.036, 10, 8), (i % 3 - 1) * 0.075, 0.07, (Math.floor(i / 2) % 2 - 0.5) * 0.09, 0, 0, 0, 1, 0.8, 1), i % 2 ? "#e8b23a" : "#5a2f1a"]), [put(box(0.27, 0.052, 0.022, 0.005), 0, 0.027, 0), "#ffd76a"]],
  kitob: () => [[put(box(0.26, 0.05, 0.36, 0.01), 0, 0.03, 0, 0, 0.1), "#7c5cff"], [put(box(0.245, 0.036, 0.35, 0.004), 0.008, 0.03, 0, 0, 0.1), "#fff8e6"], [put(box(0.24, 0.05, 0.33, 0.01), 0.01, 0.085, 0.01, 0, -0.25), "#ff7a4d"], [put(box(0.225, 0.036, 0.32, 0.004), 0.018, 0.085, 0.01, 0, -0.25), "#fff8e6"], [put(box(0.1, 0.004, 0.03, 0.001), 0, 0.112, -0.05, 0, -0.25), "#ffe9b8"]],
  ayiq: () => [[put(ball(0.15, 18, 14), 0, 0.15, 0, 0, 0, 0, 1, 1.05, 0.9), "#b5733a"], [put(ball(0.09, 14, 10), 0, 0.14, 0.075, 0, 0, 0, 1, 1.1, 0.7), "#e8c08a"], [put(ball(0.125, 18, 14), 0, 0.36, 0.01), "#c0803f"], [put(ball(0.055, 12, 8), 0, 0.335, 0.11, 0, 0, 0, 1.1, 0.8, 0.8), "#f0d2a0"], [put(ball(0.02, 8, 6), 0, 0.355, 0.155), "#2b1a12"], ...[-1, 1].flatMap((q) => [[put(ball(0.05, 12, 8), q * 0.095, 0.46, 0), "#c0803f"], [put(ball(0.028, 9, 7), q * 0.095, 0.462, 0.03), "#f0d2a0"], [put(ball(0.014, 7, 6), q * 0.045, 0.385, 0.115), "#17100c"], [put(ball(0.062, 12, 9), q * 0.155, 0.2, 0.06, 0.6, 0, q * -0.5, 0.8, 1.5, 0.8), "#b5733a"], [put(ball(0.07, 12, 9), q * 0.1, 0.055, 0.14, 0, 0, 0, 0.95, 0.8, 1.5), "#b5733a"], [put(ball(0.04, 10, 7), q * 0.1, 0.055, 0.235, 0, 0, 0, 1, 1, 0.4), "#e8c08a"]]), [put(ball(0.045, 9, 7), 0, 0.255, 0.12, 0, 0, 0, 1.6, 0.7, 0.5), "#e5405f"]],
  yostiq: () => [[put(box(0.7, 0.24, 0.46, 0.115), 0, 0.12, 0), "#eef2f7"], [put(new THREE.TorusGeometry(0.3, 0.012, 6, 30), 0, 0.12, 0, PI / 2, 0, 0, 1.13, 0.72, 1), "#9fc3e6"]],
  choyshab: () => C(4, (i) => [put(box(0.52 - i * 0.012, 0.06, 0.4 - i * 0.01, 0.025), 0, 0.035 + i * 0.062, 0), i % 2 ? "#eaf3fb" : "#ffffff"]).concat([[put(box(0.54, 0.27, 0.06, 0.01), 0, 0.13, 0), "#7cb6e6"]]),
};
/** Qaysi narsa xonada qayerda turadi: [x, y, z, burilish]. */
export const SPOT = { gul: [0.62, 0.52, -2.14, 0], meva: [1.42, 0.6, -1.82, 0.4], sochiq: [-0.62, 0.5, -0.5, -0.4], shippak: [0.55, 0.02, -0.95, 0.15], choy: [1.72, 0.6, -1.5, -0.3], shokolad: [-0.62, 0.52, -1.42, 0.2], kitob: [0.86, 0.52, -1.9, 0.3], ayiq: [-1.14, 0.5, -1.35, 0.3] };
const made = {}, geo = (k) => (made[k] ||= fuse(SHAPE[k]()));
let SKIN = null;
const skin = () => (SKIN ||= VC({ roughness: 0.45, side: THREE.DoubleSide }));
export const thing = (k) => { const m = new THREE.Mesh(geo(k), skin()); m.castShadow = m.receiveShadow = true; return m; };
export const pictures = (S, list) => snaps(S, list.map((k) => [k, thing(k)]), { w: 72, h: 72, r: 0.34, from: [0.5, 1.1, 2], y: 0.2 });

const TRASH = [
  () => [[put(new THREE.IcosahedronGeometry(0.13, 1), 0, 0.12, 0, 0.4, 0.3), "#f4f1e8"], [put(new THREE.IcosahedronGeometry(0.09, 0), 0.05, 0.16, 0.04), "#ffffff"]],
  () => [[put(cyl(0.085, 0.085, 0.24, 18), 0, 0.085, 0, 0, 0, PI / 2), "#d3202b"], [put(cyl(0.08, 0.08, 0.244, 18), 0, 0.085, 0, 0, 0, PI / 2), "#d5dbe2"], [put(cyl(0.0865, 0.0865, 0.06, 18), 0, 0.085, 0, 0, 0, PI / 2), "#ffffff"]],
  () => [[put(box(0.44, 0.06, 0.44, 0.01), 0, 0.03, 0), "#d9a86a"], [put(new THREE.CircleGeometry(0.16, 20), 0, 0.062, 0, -PI / 2), "#c8322b"], [put(new THREE.CircleGeometry(0.1, 20), 0, 0.064, 0, -PI / 2), "#ffd23f"]],
  () => [[put(new THREE.CapsuleGeometry(0.06, 0.22, 5, 12), 0, 0.06, 0, PI / 2), "#8a5cf0"], [put(new THREE.CapsuleGeometry(0.058, 0.09, 5, 12), 0.07, 0.06, 0.15, PI / 2, 0, 1.2), "#8a5cf0"], ...C(3, (i) => [put(cyl(0.063, 0.063, 0.025, 14), 0, 0.06, -0.12 + i * 0.07, PI / 2), "#ffd23f"])],
  () => [[put(cyl(0.095, 0.07, 0.24, 18, true), 0, 0.09, 0, 0, 0, PI / 2 - 0.1), "#f4f7fa"], [put(cyl(0.094, 0.082, 0.1, 18, true), 0, 0.09, 0, 0, 0, PI / 2 - 0.1), "#2f7a55"]],
  () => [...C(4, (i) => [put(new THREE.TorusGeometry(0.12, 0.03, 6, 10, 1.6), 0, 0.05, 0, 0.35, i * 1.571, 0, 1, 1, 0.5), "#ffd21f"]), [put(ball(0.035, 8, 6), 0, 0.13, 0), "#8a7a24"]],
];
const rubbish = []; const junk = (i) => (rubbish[i % 6] ||= fuse(TRASH[i % 6]()));

// ───────────── choyshab: barmoq silagan joyi tekislanadi ─────────────
const NX = 26, NZ = 32;
class Sheet {
  constructor(parent) {
    const g = (this.g = new THREE.PlaneGeometry(BED.w + 0.1, BED.l + 0.08, NX, NZ).rotateX(-PI / 2)), n = g.attributes.position.count; this.w = new Float32Array(n).fill(1); this.n = new Float32Array(n);
    const p = g.attributes.position; this.X = new Float32Array(n); this.Z = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (this.X[i] = p.getX(i)), z = (this.Z[i] = p.getZ(i)); this.n[i] = (1 - Math.abs(Math.sin(x * 4.7 + Math.sin(z * 3.6 + 1) * 1.7))) ** 2.6 * 0.6 + (1 - Math.abs(Math.sin(z * 5.4 + Math.sin(x * 4.2) * 1.4 + 0.6))) ** 2.6 * 0.55 + Math.sin(x * 9 + z * 8) * 0.06; }
    this.m = new THREE.Mesh(g, mat({ color: "#ffffff", roughness: 0.75, side: THREE.DoubleSide })); this.m.castShadow = this.m.receiveShadow = true; this.m.position.set(BED.x, BED.y, BED.z); parent.add(this.m); this.amp = 0.1; this.kind = null; this.set("old");
  }
  /** kind: "old" — ishlatilgan, "new" — toza (k — g'ijimligi), null — yo'q */
  set(kind, k = 1) { this.kind = kind; this.m.visible = !!kind; if (!kind) return; this.w.fill(kind === "old" ? 1 : k); this.amp = kind === "old" ? 0.19 : 0.13; this.m.material.color.set(kind === "old" ? "#c9b48a" : "#e3e9f1"); this.dirty = true; }
  /** (x, z) — yotoq markazidan. */
  smooth(x, z, r, k) { for (let i = 0; i < this.w.length; i++) { const d = hy(this.X[i] - x, this.Z[i] - z); if (d < r) this.w[i] = Math.max(0, this.w[i] - k * (1 - (d / r) ** 2)); } this.dirty = true; }
  get fold() { let s = 0; for (const v of this.w) s += v; return s / this.w.length; }
  update() { if (!this.dirty || !this.kind) return; this.dirty = false; const p = this.g.attributes.position; for (let i = 0; i < this.w.length; i++) { const e = Math.max(0, Math.abs(this.X[i]) - BED.w / 2 + 0.05) * 1.4 + Math.max(0, Math.abs(this.Z[i]) - BED.l / 2 + 0.05) * 1.4; p.setY(i, 0.012 + this.n[i] * this.amp * this.w[i] - e); } p.needsUpdate = true; this.g.computeVertexNormals(); }
}

// ───────────── xona ─────────────
const PXU = 60;
export class Room {
  constructor(parent, i, gold) {
    const L = (this.look = LOOK[i % 4]), add = (g, m, cast = true) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; this.root.add(x); return x; }; this.i = i; this.no = 101 + i; this.root = new THREE.Group(); this.root.position.x = i * W; parent.add(this.root); this.cycle = 0; this.R = rng(17 + i * 31);
    const fl = add(new THREE.PlaneGeometry(FLOOR.w, FLOOR.d), mat({ map: wood(["#b98a58", "#a87c50", "#c29766", "#b08452"][i % 4], "60,32,12", 9, [1, 1]), roughness: 0.5 }), false); fl.rotation.x = -PI / 2; fl.position.set(0, 0.002, FLOOR.z);
    const rug = add(new THREE.PlaneGeometry(1.9, 1.5), mat({ roughness: 0.95, map: tex(256, 200, (g) => { g.fillStyle = L.rug; g.fillRect(0, 0, 256, 200); g.strokeStyle = "#fff3d6"; g.lineWidth = 7; g.strokeRect(12, 12, 232, 176); g.lineWidth = 3; g.strokeRect(24, 24, 208, 152); g.fillStyle = "#fff3d6"; for (let k = 0; k < 3; k++) { g.save(); g.translate(64 + k * 64, 100); g.rotate(PI / 4); g.fillRect(-15, -15, 30, 30); g.fillStyle = L.rug; g.fillRect(-7, -7, 14, 14); g.restore(); g.fillStyle = "#fff3d6"; } }) }), false); rug.rotation.x = -PI / 2; rug.position.set(1.12, 0.008, -0.42);
    const f = [[put(plain(W, 0.6, 0.06), 0, 0.27, -2.72), L.wall], [put(plain(W, 0.1, 0.08), 0, 0.05, -2.7), "#f7f1e6"], ...[-1, 1].map((q) => [put(box(0.09, 0.5, 3.95, 0.03), q * (W / 2), 0.25, FLOOR.z), "#f7f1e6"]), [put(box(W, 0.12, 0.09, 0.03), 0, 0.04, 1.16), "#e6d9c4"]];
    // yotoq, tumbochka, stol, chelak
    f.push([put(box(BED.w + 0.12, 0.3, BED.l + 0.1, 0.05), BED.x, 0.17, BED.z), gold ? "#d9a13b" : "#7a4a28"], [put(box(BED.w, 0.2, BED.l, 0.08), BED.x, 0.4, BED.z), "#f3ead6"], [put(box(BED.w + 0.2, 1.02, 0.16, 0.07), BED.x, 0.52, BED.z - BED.l / 2 - 0.12), gold ? "#e8b23a" : "#8f5a31"], ...[-1, 0, 1].map((q) => [put(box(0.5, 0.62, 0.05, 0.03), BED.x + q * 0.56, 0.6, BED.z - BED.l / 2 - 0.03), L.soft]),
      [put(box(0.84, 0.46, 0.56, 0.05), 0.74, 0.25, -2.06), gold ? "#d9a13b" : "#7a4a28"], [put(box(0.88, 0.05, 0.6, 0.02), 0.74, 0.5, -2.06), "#f7f1e6"], ...[-1, 1].map((q) => [put(ball(0.03, 8, 6), 0.74 + q * 0.18, 0.28, -1.77), "#ffd76a"]),
      [put(cyl(0.45, 0.45, 0.045, 36), 1.57, 0.58, -1.68), "#c98f52"], [put(cyl(0.38, 0.38, 0.048, 36), 1.57, 0.58, -1.68), "#e2b57a"], [put(cyl(0.05, 0.05, 0.56, 12), 1.57, 0.29, -1.68), gold ? "#d9a13b" : "#7a4a28"], [put(cyl(0.26, 0.3, 0.04, 24), 1.57, 0.03, -1.68), gold ? "#d9a13b" : "#7a4a28"],
      [lathe([[0.17, 0.02], [0.21, 0.46], [0.235, 0.47], [0.235, 0.49], [0.2, 0.48], [0.165, 0.03]], 26).translate(BIN.x, 0, BIN.z), "#8d98a3"], [put(cyl(0.165, 0.165, 0.02, 22), BIN.x, 0.03, BIN.z), "#4a525a"], [put(new THREE.TorusGeometry(0.225, 0.02, 7, 28), BIN.x, 0.485, BIN.z, PI / 2), gold ? "#ffd76a" : "#2ec27e"]);
    add(fuse(f), VC({ roughness: 0.55 }));
    const plate = add(new THREE.PlaneGeometry(0.6, 0.27), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, map: tex(128, 58, (g) => { g.fillStyle = "#ffd76a"; g.beginPath(); g.roundRect(0, 0, 128, 58, 14); g.fill(); text(g, String(this.no), 64, 31, 42, "#3a2410"); }) }), false); plate.position.set(1.62, 0.33, -2.68);
    // pol changi: chizma va hisob nuqtalari
    this.cv = document.createElement("canvas"); this.cv.width = Math.round(FLOOR.w * PXU); this.cv.height = Math.round(FLOOR.d * PXU); this.map = new THREE.CanvasTexture(this.cv); this.map.colorSpace = THREE.SRGBColorSpace;
    this.film = add(new THREE.PlaneGeometry(FLOOR.w, FLOOR.d), mat({ map: this.map, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3 }), false); this.film.rotation.x = -PI / 2; this.film.position.set(0, 0.012, FLOOR.z);
    this.sheet = new Sheet(this.root); this.things = []; this.pads = []; this.junk = []; this.guest = null;
    this.cover = add(fuse([[put(box(BED.w + 0.08, 0.36, 1.36, 0.16), 0, 0, 0), L.soft], [put(box(BED.w + 0.1, 0.3, 0.26, 0.12), 0, 0.045, -0.58), "#ffffff"]]), VC({ roughness: 0.85 })); this.cover.position.set(BED.x, BED.y + 0.17, BED.z + 0.36); this.cover.visible = false;
    this.mess();
  }
  /** Mehmon ketgach xona yana iflos bo'ladi. */
  mess() {
    const n = 3 + ((this.cycle + this.i) % 3), g = this.cv.getContext("2d"), R = this.R; this.state = dirty(n); this.cycle++; this.sheet.set("old");
    for (const q of [...this.things.map((t) => t.m), ...this.pads, ...this.junk]) q.removeFromParent(); this.things = []; this.pads = []; this.junk = []; this.dots = [];
    g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, this.cv.width, this.cv.height);
    for (let t = 0; this.dots.length < DUST && t < 4000; t++) { const x = (R() - 0.5) * 4.2, z = -1.7 + R() * 2.7; if (!open(x, z) || this.dots.some((d) => hy(d.x - x, d.z - z) < 0.17 - t * 0.00004)) continue; this.dots.push({ x, z, on: true }); const [u, v] = this.uv(x, z), step = this.dots.length % 5 === 0; for (let k = 0; k < 2; k++) { const r = 17 + R() * 13, a = u + (R() - 0.5) * 16, b = v + (R() - 0.5) * 16, l = g.createRadialGradient(a, b, 0, a, b, r); l.addColorStop(0, "rgba(112,100,86,.42)"); l.addColorStop(0.55, "rgba(112,100,86,.24)"); l.addColorStop(1, "rgba(112,100,86,0)"); g.fillStyle = l; g.fillRect(a - r, b - r, r * 2, r * 2); }
      if (step) { g.save(); g.translate(u, v); g.rotate(R() * 6.3); for (const q of [-7, 7]) { g.fillStyle = "rgba(74,52,34,.6)"; g.beginPath(); g.ellipse(q, q * 0.9 - 4, 4.2, 7.5, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(q, q * 0.9 + 7, 3.4, 3.4, 0, 0, 7); g.fill(); } g.restore(); } // poyabzal izi
      for (let k = 0; k < 9; k++) { g.fillStyle = ["#6b5d4b", "#4f4335", "#8a7a62"][k % 3]; const s = 1 + R() * 1.6; g.fillRect(u + (R() - 0.5) * 24, v + (R() - 0.5) * 24, s, s); } }
    this.map.needsUpdate = true;
    for (let i = 0; i < n; i++) { let x = 0, z = 0, t = 0; do { x = (R() - 0.5) * 3.8; z = -1.5 + R() * 2.4; } while ((!open(x, z) || this.junk.some((q) => hy(q.home.x - x, q.home.z - z) < 0.5)) && t++ < 200); const m = new THREE.Mesh(junk(i + this.cycle * 2 + this.i), skin()); m.castShadow = m.receiveShadow = true; m.home = V(x, 0.02, z); m.position.copy(m.home); m.rotation.y = R() * 6; this.junk.push(m); this.root.add(m); }
  }
  uv(x, z) { return [((x - FLOOR.x) / FLOOR.w + 0.5) * this.cv.width, ((z - FLOOR.z) / FLOOR.d + 0.5) * this.cv.height]; }
  /** Changyutgich (x0, z0) dan (x, z) ga yurdi: nechta nuqta tozalandi. */
  vacuum(x0, z0, x, z, r) {
    const g = this.cv.getContext("2d"), [a, b] = this.uv(x0, z0), [u, v] = this.uv(x, z); g.globalCompositeOperation = "destination-out"; g.lineCap = "round"; g.strokeStyle = "rgba(0,0,0,.9)"; g.lineWidth = r * 2 * PXU; g.beginPath(); g.moveTo(a, b); g.lineTo(u + 0.01, v); g.stroke(); this.map.needsUpdate = true;
    let n = 0; const L = hy(x - x0, z - z0) || 1; for (const d of this.dots) { if (!d.on) continue; const k = clamp(((d.x - x0) * (x - x0) + (d.z - z0) * (z - z0)) / (L * L)), e = hy(d.x - x0 - (x - x0) * k, d.z - z0 - (z - z0) * k); if (e < r) { d.on = false; n++; } } this.state.dust += n; return n;
  }
  addPad() { const m = thing("yostiq"), n = this.pads.length; m.home = V(BED.x + (n ? 0.4 : -0.4), BED.y + 0.02, BED.z - 0.76); m.position.copy(m.home).y += 0.6; m.rotation.set(-0.22, (n ? -1 : 1) * 0.06, 0); this.root.add(m); this.pads.push(m); this.state.pillows = this.pads.length; }
  addThing(k) { const m = thing(k), [x, y, z, r] = SPOT[k]; m.home = V(x, y, z); m.position.copy(m.home).y += 0.6; m.rotation.y = r; this.root.add(m); this.things.push({ k, m }); this.state.extra.push(k); }
  /** Mehmon yotoqqa yotadi. */
  sleep(who, T) {
    const s = 0.44, box = new THREE.Group(), man = person(who); box.rotation.x = -PI / 2; box.scale.setScalar(s); box.position.set(BED.x, BED.y + 1.9 * s + 0.24, BED.z + 0.02); man.root.position.z = -1.9; man.mood = "sleep"; box.add(man.root); this.root.add(box); this.cover.visible = true; this.guest = { who, man, box, t: 0, T };
    for (const t of this.things) if (["sochiq", "shokolad", "ayiq"].includes(t.k)) t.m.position.y += 0.0;
  }
  wake() { this.guest.man.dispose(); this.guest.box.removeFromParent(); this.guest = null; this.cover.visible = false; }
  update(dt, t) {
    this.sheet.update(); const k = 1 - Math.exp(-dt * 13); for (const m of [...this.pads, ...this.things.map((q) => q.m), ...this.junk]) if (!m.held && m.home) m.position.lerp(m.home, k);
    if (this.guest) { this.guest.man.update(dt, t); this.guest.man.arms.forEach((a) => a.rotation.set(-0.35, 0, 0)); this.cover.scale.y = 1 + Math.sin(t * 2.2) * 0.05; }
  }
}

// ───────────── qabulxona ─────────────
/** o: { up, sign, rooms, items } → { hall, prep, rooms, slide, trays, vac, key, update(dt, t) } */
export function hotel(S, o) {
  const { scene, add } = S, { up } = o, gold = !!up.gold, live = [], brass = gold ? "#ffd76a" : "#d9a94a";
  S.light.position.set(-3, 9, 5); S.light.color.set("#fff0d8");
  const sky = scene.children.find((x) => x.isHemisphereLight); sky.color.set("#fff3e4"); sky.groundColor.set("#5c4636");
  const flat = (w, h, m, x, y, z, rx = 0, p = scene) => { const q = add(new THREE.PlaneGeometry(w, h), m, p, false); q.position.set(x, y, z); q.rotation.x = rx; return q; };
  flat(40, 13, mat({ map: tiles(4, "#efe6d6", "#d8c7ac", "#b59f80", [7, 2.4]), roughness: 0.2 }), 0, -0.9, -9.4, -PI / 2);
  flat(3.1, 9, mat({ roughness: 0.95, map: tex(128, 256, (g) => { g.fillStyle = "#a81f2e"; g.fillRect(0, 0, 128, 256); g.fillStyle = "#e8b23a"; for (const x of [6, 116]) g.fillRect(x, 0, 6, 256); g.fillStyle = "#c23344"; for (let y = 16; y < 256; y += 32) { g.save(); g.translate(64, y); g.rotate(PI / 4); g.fillRect(-9, -9, 18, 18); g.restore(); } }, [1, 2]) }), 0, -0.88, -7.6, -PI / 2);
  flat(40, 9, mat({ map: tex(256, 256, (g) => { g.fillStyle = "#7a3b34"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#8a463e"; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 16, 256); g.fillStyle = "#4a2a1f"; g.fillRect(0, 176, 256, 80); g.fillStyle = "#d9a94a"; g.fillRect(0, 170, 256, 7); }, [12, 1]), roughness: 0.8 }), 0, 3.4, -13);
  const p = []; // ustunlar, liftlar, o'simliklar, chamadonlar
  for (const x of [-4.2, 4.2]) p.push([put(cyl(0.34, 0.36, 5.6, 22), x, 1.9, -7.4), "#f4ead8"], [put(cyl(0.46, 0.5, 0.3, 22), x, -0.75, -7.4), brass], [put(cyl(0.5, 0.42, 0.3, 22), x, 4.55, -7.4), brass]);
  for (const x of [-2.1, 2.1]) p.push([put(box(1.9, 3.2, 0.12, 0.04), x, 0.7, -12.8), brass], [put(plain(0.8, 2.9, 0.1), x - 0.43, 0.6, -12.72), "#c9b48a"], [put(plain(0.8, 2.9, 0.1), x + 0.43, 0.6, -12.72), "#c9b48a"]);
  for (const [x, z] of [[-2.75, -5.9], [2.75, -5.9]]) { p.push([lathe([[0.001, 0], [0.26, 0], [0.36, 0.5], [0.4, 0.52]], 20).translate(x, -0.9, z), "#f4f7fa"]); for (let i = 0; i < 11; i++) p.push([put(ball(0.3, 9, 6), x + Math.cos(i * 2.4) * 0.3, 0.05 + (i % 4) * 0.2, z + Math.sin(i * 2.4) * 0.3, 0.6 * Math.sin(i), i, 0.7, 0.45, 0.12, 1.3), i % 2 ? "#3f8f3a" : "#5fae4a"]); }
  p.push([put(box(0.7, 0.9, 0.34, 0.08), -1.75, -0.42, -5.4, 0, 0.3), "#c8642a"], [put(box(0.72, 0.06, 0.36, 0.02), -1.75, -0.25, -5.4, 0, 0.3), "#7a3a18"], [put(box(0.55, 0.66, 0.3, 0.08), -1.2, -0.55, -5.6, 0, -0.2), "#2f7fb8"]);
  add(fuse(p), VC({ roughness: 0.5 }));
  const lamp = []; for (const x of [-1.8, 0, 1.8]) for (let i = 0; i < 6; i++) lamp.push([put(ball(0.075, 8, 6), x + Math.cos(i * 1.047) * 0.36, 4.1, -5.6 + Math.sin(i * 1.047) * 0.36), "#fff2c4"]); add(fuse(lamp), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), scene, false);
  const halo = new THREE.Points(new THREE.BufferGeometry().setFromPoints([-1.8, 0, 1.8].map((x) => V(x, 4.05, -5.5))), new THREE.PointsMaterial({ map: soft(), size: 2.4, color: "#ffc36a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(halo);
  const s = signboard(o.sign, { w: 5, neon: !!up.neon, gold, tint: ["#5a2b26", "#ffe2a0"], glow: "#ff9a3f" }); s.position.set(0, 3.3, -5.75); scene.add(s);
  live.push(cozy(S, up, { sofa: [-0.2, -0.9, -6.9, 0.1, 1], tea: [2, -0.9, -5.7, -0.3, 0.95], music: [1.4, -0.9, -7.3, -0.1, 1] }));
  add(fuse([[put(box(40, 1.5, 0.34, 0.03), 0, -0.22, COUNTER.z - 0.02), "#6b3a22"], [put(box(40, 0.05, 0.38, 0.01), 0, 0.42, COUNTER.z), brass], [put(box(40, 0.09, 0.86, 0.04), 0, COUNTER.y - 0.045, COUNTER.z + 0.06), gold ? "#ffe08a" : "#f4ead8"], [put(cyl(0.12, 0.13, 0.03, 20), -0.7, COUNTER.y + 0.015, -2.86), "#3a2418"], [put(new THREE.SphereGeometry(0.1, 18, 8, 0, 6.3, 0, PI / 2), -0.7, COUNTER.y + 0.03, -2.86), brass], [put(ball(0.022, 8, 6), -0.7, COUNTER.y + 0.14, -2.86), brass]]), VC({ roughness: 0.32 }));
  flat(40, 9, mat({ map: wood("#5a3d2c", "24,12,6", 8, [5, 1]), roughness: 0.6 }), 0, -0.03, 1.75, -PI / 2);

  // ───── xonalar qatori, kalit, changyutgich, arava ─────
  const slide = new THREE.Group(); scene.add(slide); const rooms = C(o.rooms, (i) => new Room(slide, i, gold));
  const key = new THREE.Group(), tagC = document.createElement("canvas"); tagC.width = 96; tagC.height = 64; const tagT = new THREE.CanvasTexture(tagC); tagT.colorSpace = THREE.SRGBColorSpace;
  add(fuse([[put(new THREE.TorusGeometry(0.085, 0.024, 8, 20), -0.17, 0.02, 0, PI / 2), "#ffd23f"], [put(box(0.26, 0.036, 0.042, 0.012), 0.03, 0.02, 0), "#ffd23f"], [put(box(0.032, 0.036, 0.09, 0.006), 0.13, 0.02, 0.05), "#ffd23f"], [put(box(0.032, 0.036, 0.07, 0.006), 0.075, 0.02, 0.045), "#ffd23f"]]), VC({ metalness: 0.6, roughness: 0.25 }), key);
  const tag = add(box(0.3, 0.03, 0.2, 0.012), [mat({ color: "#b5202f" }), mat({ color: "#b5202f" }), mat({ map: tagT, roughness: 0.5 }), mat({ color: "#b5202f" }), mat({ color: "#b5202f" }), mat({ color: "#b5202f" })], key); tag.position.set(-0.17, 0.02, 0.17); key.position.set(KEY.x, KEY.y, KEY.z); scene.add(key);
  key.label = (n) => { if (key.n === n) return; key.n = n; const g = tagC.getContext("2d"); g.fillStyle = "#c8283a"; g.fillRect(0, 0, 96, 64); text(g, String(n), 48, 34, 40, "#fff"); tagT.needsUpdate = true; };
  const vac = new THREE.Group(); add(fuse([[put(box(0.54, 0.1, 0.24, 0.05), 0, 0.06, 0), "#e5405f"], [put(box(0.5, 0.03, 0.05, 0.01), 0, 0.02, -0.11), "#23262b"], [put(cyl(0.032, 0.032, 0.95, 12), 0, 0.45, 0.32, 0.72), "#c3cad3"], [put(cyl(0.095, 0.095, 0.38, 18), 0, 0.62, 0.5, 0.72), "#e5405f"], [put(cyl(0.097, 0.097, 0.1, 18), 0, 0.68, 0.55, 0.72), "#3a1420"], [put(new THREE.TorusGeometry(0.09, 0.026, 8, 18, PI * 1.3), 0, 0.87, 0.72, 0, PI / 2, 0.4), "#23262b"]]), VC({ roughness: 0.35, metalness: 0.15 }), vac); vac.home = V(VAC.x, 0.02, VAC.z); vac.position.copy(vac.home); scene.add(vac);
  const prep = new THREE.Group(); scene.add(prep);
  const trays = pans(S, prep, ["choyshab", "yostiq", ...o.items].map((k) => ({ k, tint: k.startsWith("cho") && k !== "choy" || k === "yostiq" ? ["#c79a5c", "#7d4a22"] : ["#e6d9c4", "#a88a62"], fill: (w) => ({ geo: geo(k), mat: skin(), turn: 0.5, s: Math.min(k === "yostiq" ? 0.82 : 1.05, (w - 0.12) / (k === "yostiq" ? 0.72 : k === "choyshab" ? 0.56 : 0.6)), at: k === "yostiq" ? [[0, 0.03, 0.02], [0.01, 0.2, -0.03]] : [[0, 0.04, 0]] }) })), { z: 1.36, d: 0.74, R: rng(4) });
  const hall = new THREE.Group(); hall.position.set(0, COUNTER.y, -2.55); hall.scale.setScalar(HALL); scene.add(hall);
  return { hall, prep, rooms, slide, trays, vac, key, update(dt, t) { for (const r of rooms) if (r.root.visible) r.update(dt, t); live.forEach((f) => f(dt, t)); } };
}
