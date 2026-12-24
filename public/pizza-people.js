// Pitseriya mijozlari: 13 xil odam, hammasi shu yerda oddiy shakllardan yasaladi. Yuzi — kanvada chiziladi (kayfiyatga qarab).
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { THREE } from "./kit3.js";

export const tex = (w, h, paint, repeat) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const put = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)));
/** [[geometriya, rang], ...] → bitta rangli geometriya: yuzta bo'lak ham bir martada chiziladi. Rang funksiya bo'lishi mumkin: (x, y, z) → rang. */
export const fuse = (parts) => mergeGeometries(parts.map(([src, color]) => {
  const g = src.index ? src.toNonIndexed() : src, n = g.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(), paint = typeof color === "function", p = g.attributes.position;
  if (!paint) c.set(color);
  for (let i = 0; i < n; i++) { if (paint) c.set(color(p.getX(i), p.getY(i), p.getZ(i))); c.toArray(a, i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) g.deleteAttribute(k);
  return g;
}));
export const mat = (o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.7, ...o });
export const box = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const ball = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
const cyl = (a, b, h, s = 24) => new THREE.CylinderGeometry(a, b, h, s);
const dome = (r, th) => new THREE.SphereGeometry(r, 24, 12, 0, 6.2832, 0, th);

const LOOK = {
  bobo: { skin: "#e8b088", cloth: ["stripe", "#28457c", "#d9b24c"], hat: "doppi", beard: "#f3f0ea", brow: "#f3f0ea" },
  buvi: { skin: "#efc09a", cloth: ["flower", "#7b3b8c", "#ffd23f"], hat: "scarf", hatc: "#d9405f", brow: "#d8d2cc", lash: 1 },
  talaba: { skin: "#f0c29c", cloth: ["hood", "#2f8f6b", "#eafff5"], hair: ["mop", "#3a2a20"], glasses: 1 },
  bola: { skin: "#f6cda8", cloth: ["band", "#ff8a3d", "#fff3d6"], hat: "cap", hatc: "#2d7dd2", s: 0.8, freck: 1 },
  futbol: { skin: "#c98a5e", cloth: ["number", "#1d6fd6", "#ffffff"], hair: ["short", "#1d1713"], hat: "band", hatc: "#ffffff" },
  shifokor: { skin: "#eab892", cloth: ["coat", "#f4f7fa", "#3fb6a8"], hair: ["bun", "#5a3520"], lash: 1 },
  militsiya: { skin: "#dca57c", cloth: ["uniform", "#24406e", "#ffd23f"], hat: "police", hatc: "#1b3157", tache: "#2a1d14" },
  blogger: { skin: "#f3c6a5", cloth: ["heart", "#ffd23f", "#ff5c8a"], hair: ["long", "#f0609f"], lash: 1 },
  kosmos: { skin: "#eec3a0", cloth: ["suit", "#eef1f6", "#ff7a2f"], hat: "helmet" },
  biznes: { skin: "#e6b08a", cloth: ["tie", "#3a3f4d", "#c8324a"], hair: ["short", "#2b2018"] },
  robot: { skin: "#9fb3c4", cloth: ["suit", "#8ea3b5", "#39e6c3"], robot: 1 },
  oshpaz: { skin: "#e9b38d", cloth: ["chef", "#fbfbfb", "#2b2b30"], hat: "chef", tache: "#3b2a1f" },
  tanqid: { skin: "#efc7a8", cloth: ["scarf", "#1f1f26", "#c8324a"], hat: "beret", hatc: "#8d1f33", tache: "thin", glasses: 2 },
};

function cloth(g, [kind, a, b]) {
  g.fillStyle = a; g.fillRect(0, 0, 256, 256);
  const dot = (x, y, r, c = b) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
  if (kind === "stripe") { for (let x = 0; x < 256; x += 16) { g.fillStyle = b; g.fillRect(x, 0, 3, 256); g.fillStyle = "#c8324a"; g.fillRect(x + 8, 0, 2, 256); } poly("#f6efe2", [112, 0], [144, 0], [128, 110]); g.fillStyle = "#c8324a"; g.fillRect(0, 176, 256, 22); }
  if (kind === "flower") for (let i = 0; i < 60; i++) { const x = (i * 47) % 256, y = (i * 83) % 256; for (let k = 0; k < 5; k++) dot(x + Math.cos(k * 1.256) * 6, y + Math.sin(k * 1.256) * 6, 4.5, i % 2 ? b : "#ff9ecb"); dot(x, y, 3.5, "#fff"); }
  if (kind === "hood") { g.strokeStyle = "#0003"; g.lineWidth = 5; g.strokeRect(92, 150, 72, 44); g.strokeStyle = b; g.beginPath(); g.moveTo(116, 60); g.lineTo(113, 118); g.moveTo(140, 60); g.lineTo(143, 112); g.stroke(); g.fillStyle = b; g.font = "800 26px Manrope,sans-serif"; g.textAlign = "center"; g.fillText("UZB", 128, 142); }
  if (kind === "band") for (let y = 14; y < 256; y += 36) { g.fillStyle = b; g.fillRect(0, y, 256, 16); }
  if (kind === "number") { g.fillStyle = b; g.fillRect(0, 52, 256, 8); g.font = "800 84px Manrope,sans-serif"; g.textAlign = "center"; g.fillText("10", 128, 152); }
  if (kind === "coat") { poly(b, [104, 0], [152, 0], [128, 120]); g.strokeStyle = "#c9d2dc"; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 118); g.lineTo(128, 256); g.stroke(); g.strokeStyle = "#2b2b30"; g.lineWidth = 5; g.beginPath(); g.arc(128, 74, 36, 0.2, 2.94); g.stroke(); dot(150, 122, 8, "#8b96a5"); g.fillStyle = "#e5333f"; g.fillRect(84, 126, 5, 17); g.fillRect(78, 132, 17, 5); }
  if (kind === "uniform") { poly("#1a2e52", [120, 34], [136, 34], [140, 136], [128, 148], [116, 136]); for (const y of [160, 184, 208]) dot(128, y, 4); dot(92, 108, 10); g.fillStyle = b; g.fillRect(150, 100, 26, 8); }
  if (kind === "heart") { g.fillStyle = b; g.beginPath(); g.moveTo(128, 150); g.bezierCurveTo(70, 106, 98, 66, 128, 94); g.bezierCurveTo(158, 66, 186, 106, 128, 150); g.fill(); }
  if (kind === "suit") { g.fillStyle = "#5c6b7c"; g.fillRect(90, 90, 76, 56); for (let i = 0; i < 6; i++) dot(104 + (i % 3) * 24, 106 + (i > 2 ? 24 : 0), 7, [b, "#e5333f", "#ffd23f", "#2ee59d", "#4da3ff", b][i]); g.fillStyle = b; g.fillRect(0, 176, 256, 8); }
  if (kind === "tie") { poly("#fff", [100, 0], [156, 0], [128, 140]); poly(b, [120, 40], [136, 40], [142, 120], [128, 138], [114, 120]); g.strokeStyle = "#0004"; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 140); g.lineTo(128, 256); g.stroke(); }
  if (kind === "chef") { g.strokeStyle = "#d5d9e0"; g.lineWidth = 4; g.beginPath(); g.moveTo(148, 30); g.lineTo(148, 256); g.stroke(); for (const y of [80, 112, 144, 176]) { dot(112, y, 5); dot(142, y, 5); } poly("#e5333f", [104, 40], [152, 40], [128, 72]); }
  if (kind === "scarf") { g.fillStyle = b; g.fillRect(0, 30, 256, 34); g.fillRect(140, 50, 26, 90); g.fillStyle = "#fff3"; for (let y = 60; y < 140; y += 14) g.fillRect(140, y, 26, 4); }
}

/** Yuz. mood: calm | wait | mad | wow | chew | yuck */
function face(g, L, mood, blink, look) {
  g.clearRect(0, 0, 256, 256);
  const el = (x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
  const line = (w, c, f) => { g.lineWidth = w; g.strokeStyle = c; g.lineCap = "round"; g.beginPath(); f(); g.stroke(); };
  if (L.robot) {
    g.fillStyle = "#10202b"; g.beginPath(); g.roundRect(34, 62, 188, 132, 26); g.fill();
    const c = mood === "mad" || mood === "yuck" ? "#ff5470" : mood === "wow" ? "#ffd23f" : "#39e6c3", h = blink ? 5 : mood === "mad" ? 14 : 30;
    g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 14;
    if (mood === "wow") for (const x of [88, 168]) line(10, c, () => g.arc(x, 122, 18, 3.4, 6.0)); else for (const x of [88, 168]) g.fillRect(x - 15 + look * 6, 112 - h / 2, 30, h);
    line(8, c, () => { if (mood === "wow") g.arc(128, 146, 26, 0.2, 2.94); else if (mood === "mad" || mood === "yuck") g.arc(128, 182, 24, 3.4, 6.0); else { g.moveTo(104, 164); g.lineTo(152, 164); } });
    g.shadowBlur = 0;
    return;
  }
  const brow = L.brow || L.hair?.[1] || "#4a3326", mad = mood === "mad" || mood === "yuck";
  el(62, 158, 22, 14, mad ? "#e5333f66" : "#ff7a7a55"); el(194, 158, 22, 14, mad ? "#e5333f66" : "#ff7a7a55");
  if (L.freck) for (const [x, y] of [[56, 148], [68, 142], [76, 152], [180, 152], [190, 142], [202, 148]]) el(x, y, 2.6, 2.6, "#b06a3a99");
  for (const s of [-1, 1]) {
    const x = 128 + s * 42, y = 114;
    if (mood === "wow" || mood === "chew") line(9, "#2a1d18", () => g.arc(x, y + 10, 18, 3.5, 5.92)); // kulib yumilgan ko'z
    else if (mood === "yuck") line(8, "#2a1d18", () => { g.moveTo(x - 14, y - 10); g.lineTo(x + 12, y + 2); g.moveTo(x + s * 14, y + 12); g.lineTo(x - s * 12, y + 2); });
    else if (blink) line(7, "#2a1d18", () => { g.moveTo(x - 17, y + 4); g.lineTo(x + 17, y + 4); });
    else {
      el(x, y, 19, mad ? 17 : 24, "#fff");
      el(x + look * 7, y + 3, 11, mad ? 12 : 15, "#2a1d18"); el(x + look * 7 - 4, y - 4, 4.5, 5, "#fff");
      if (mood === "wait") { g.fillStyle = L.skin; g.fillRect(x - 22, y - 27, 44, 22); line(5, "#2a1d18", () => { g.moveTo(x - 18, y - 5); g.lineTo(x + 18, y - 5); }); }
    }
    if (L.lash && !mad) line(5, "#2a1d18", () => { g.moveTo(x + s * 14, y - 18); g.lineTo(x + s * 26, y - 27); g.moveTo(x + s * 18, y - 10); g.lineTo(x + s * 30, y - 15); });
    const lift = mood === "wow" ? -14 : mood === "wait" ? 2 : 0;
    line(L.brow ? 13 : 9, brow, () => { g.moveTo(x - s * 20, y - 32 + lift + (mad ? 16 : 0)); g.quadraticCurveTo(x, y - 42 + lift, x + s * 22, y - 32 + lift - (mad ? 8 : 0)); });
  }
  if (L.glasses) line(6, L.glasses === 2 ? "#c9a227" : "#22252e", () => { g.arc(86, 114, 30, 0, 7); if (L.glasses === 1) { g.moveTo(200, 114); g.arc(170, 114, 30, 0, 7); g.moveTo(116, 108); g.lineTo(140, 108); } else { g.moveTo(62, 134); g.lineTo(50, 200); } });
  // og'iz
  if (mood === "wow") { g.fillStyle = "#7a1f2b"; g.beginPath(); g.moveTo(92, 168); g.quadraticCurveTo(128, 160, 164, 168); g.quadraticCurveTo(158, 218, 128, 218); g.quadraticCurveTo(98, 218, 92, 168); g.fill(); el(128, 204, 18, 11, "#ff7a8a"); g.fillStyle = "#fff"; g.fillRect(104, 167, 48, 9); }
  else if (mood === "chew") { el(66, 172, 26, 22, "#ffffff30"); el(190, 172, 26, 22, "#ffffff30"); line(8, "#7a2a2a", () => { g.moveTo(108, 184); g.quadraticCurveTo(118, 176, 128, 184); g.quadraticCurveTo(138, 192, 148, 184); }); }
  else if (mood === "yuck") { line(8, "#7a2a2a", () => g.arc(128, 206, 24, 3.5, 5.92)); el(138, 200, 11, 17, "#ff7a8a"); }
  else if (mood === "mad") line(9, "#7a2a2a", () => g.arc(128, 208, 28, 3.6, 5.8));
  else if (mood === "wait") line(8, "#7a2a2a", () => { g.moveTo(110, 184); g.lineTo(148, 180); });
  else line(8, "#7a2a2a", () => g.arc(128, 160, 27, 0.55, 2.6));
  if (L.tache === "thin") line(5, "#2a1d14", () => { g.moveTo(84, 158); g.quadraticCurveTo(108, 176, 128, 164); g.quadraticCurveTo(148, 176, 172, 158); });
}

function hat(L, trim) {
  const c = L.hatc, p = [];
  if (L.hat === "doppi") { p.push([put(cyl(0.6, 0.68, 0.42, 4), 0, 0.64, 0, 0, 0.785), "#1b1c22"], [put(new THREE.ConeGeometry(0.6, 0.12, 4), 0, 0.9, 0, 0, 0.785), "#24252d"]); for (let i = 0; i < 4; i++) for (const [x, y, r] of [[-0.2, 0.62, 0.09], [0.2, 0.62, 0.09], [0, 0.74, 0.07]]) p.push([put(ball(r, 10, 6), Math.sin(i * 1.571) * 0.45 + Math.cos(i * 1.571) * x, y, Math.cos(i * 1.571) * 0.45 - Math.sin(i * 1.571) * x, 0, i * 1.571, 0, 1, 1.25, 0.25), "#f5f3ee"]); }
  if (L.hat === "scarf") p.push([put(dome(0.86, 1.75), 0, 0.02, -0.06, -0.42), c], [put(ball(0.2, 12, 8), 0, -0.72, 0.42, 0, 0, 0, 1.4, 0.8, 0.8), c], [put(new THREE.TorusGeometry(0.8, 0.05, 8, 30), 0, 0.02, 0.0, -0.42 + 1.75 - 1.571 + 1.571), "#ffd9a0"]);
  if (L.hat === "cap") p.push([put(dome(0.83, 1.35), 0, 0.08, 0, -0.12), c], [put(cyl(0.6, 0.6, 0.06), 0, 0.3, 0.62, 0.12, 0, 0, 0.9, 1, 0.85), c], [put(ball(0.07, 8, 6), 0, 0.92, 0.08), "#fff"]);
  if (L.hat === "band") p.push([put(new THREE.TorusGeometry(0.79, 0.07, 8, 32), 0, 0.27, 0, 1.45), c]);
  if (L.hat === "police") p.push([put(cyl(0.98, 0.76, 0.28), 0, 0.62, 0, 0.1), c], [put(cyl(0.78, 0.78, 0.2), 0, 0.42, 0, 0.1), "#111a2b"], [put(cyl(0.55, 0.55, 0.05), 0, 0.33, 0.56, 0.35, 0, 0, 1, 1, 0.7), "#0d1118"], [put(ball(0.12, 10, 8), 0, 0.62, 0.86, 0, 0, 0, 1, 1.2, 0.5), "#ffd23f"]);
  if (L.hat === "chef") { p.push([put(cyl(0.7, 0.66, 0.5), 0, 0.68, -0.05), "#ffffff"]); for (let i = 0; i < 7; i++) p.push([put(ball(0.34, 14, 10), Math.sin(i * 0.9) * 0.44, 1.08, Math.cos(i * 0.9) * 0.44 - 0.05), "#ffffff"]); p.push([put(ball(0.5, 14, 10), 0, 1.16, -0.05), "#ffffff"]); }
  if (L.hat === "beret") p.push([put(ball(0.86), 0.12, 0.56, -0.06, 0, 0, -0.2, 1, 0.4, 1), c], [put(cyl(0.04, 0.05, 0.16, 8), 0.2, 0.94, -0.06), c]);
  if (L.hat === "helmet") p.push([put(new THREE.TorusGeometry(0.8, 0.14, 12, 32), 0, -0.6, 0, 1.571), "#dfe4ec"], [put(cyl(0.16, 0.16, 0.3), 0.98, 0, 0, 0, 0, 1.571), "#ff7a2f"], [put(cyl(0.16, 0.16, 0.3), -0.98, 0, 0, 0, 0, 1.571), "#ff7a2f"]);
  const [h, hc] = L.hair || [];
  if (h) p.push([put(dome(0.84, 1.42), 0, 0.03, -0.05, -0.36), hc]);
  if (h === "mop") for (let i = 0; i < 11; i++) p.push([put(ball(0.24, 10, 8), Math.sin(i * 0.571) * 0.52, 0.58 + (i % 3) * 0.08, Math.cos(i * 0.571) * 0.46), hc]);
  if (h === "bun") p.push([put(ball(0.34, 14, 10), 0, 0.92, -0.32), hc]);
  if (h === "long") for (const s of [-1, 1]) p.push([put(new THREE.CapsuleGeometry(0.26, 0.9, 5, 12), s * 0.72, -0.3, -0.12, 0, 0, s * 0.08), hc]);
  if (h === "long") p.push([put(ball(0.86), 0, -0.06, -0.24, 0, 0, 0, 1, 1.1, 0.8), hc]);
  if (L.beard) for (let i = 0; i < 9; i++) p.push([put(ball(0.25, 12, 8), Math.sin((i - 4) * 0.33) * 0.66, -0.44 - Math.cos((i - 4) * 0.36) * 0.26, Math.cos((i - 4) * 0.33) * 0.62), L.beard]);
  if (L.beard || (L.tache && L.tache !== "thin")) for (const s of [-1, 1]) p.push([put(ball(0.15, 12, 8), s * 0.17, -0.2, 0.76, 0, 0, s * -0.35, 1.5, 0.7, 0.7), L.beard || L.tache]);
  if (L.robot) p.push([put(cyl(0.035, 0.035, 0.36, 8), 0, 0.92, 0), "#5c6b7c"], [put(ball(0.11, 10, 8), 0, 1.13, 0), "#ff5470"], [put(cyl(0.2, 0.2, 0.18), 0.84, 0, 0, 0, 0, 1.571), "#5c6b7c"], [put(cyl(0.2, 0.2, 0.18), -0.84, 0, 0, 0, 0, 1.571), "#5c6b7c"]);
  else p.push([put(ball(0.15, 12, 8), 0.77, -0.05, 0, 0, 0, 0, 0.6, 1, 0.8), L.skin], [put(ball(0.15, 12, 8), -0.77, -0.05, 0, 0, 0, 0, 0.6, 1, 0.8), L.skin], [put(ball(0.11, 12, 8), 0, -0.07, 0.78, 0, 0, 0, 1.1, 0.95, 1), trim]);
  return fuse(p);
}

/** Mijoz: y = 0 — peshtaxta sathi, yuzi +z tomonga qaragan. */
export function person(type) {
  const L = LOOK[type], root = new THREE.Group(), g = new THREE.Group(), head = new THREE.Group(), own = [];
  const mesh = (geo, m, parent) => { const x = new THREE.Mesh(geo, m); own.push(geo, m, m.map); parent.add(x); return x; };
  root.add(g);
  const body = L.robot ? box(1.3, 1.7, 0.95, 0.2) : put(new THREE.CapsuleGeometry(0.66, 0.95, 6, 24), 0, 0, 0, 0, Math.PI, 0, 1, 1, 0.82);
  if (!L.robot) for (let i = 0, q = body.attributes; i < q.uv.count; i++) q.uv.setY(i, (q.position.getY(i) + 1.14) / 2.28); // kiyim rasmi cho'zilmasin
  mesh(body, mat({ map: tex(256, 256, (c) => cloth(c, L.cloth)), metalness: L.robot ? 0.5 : 0, roughness: L.robot ? 0.4 : 0.85 }), g).position.y = 0;
  const skin = new THREE.Color(L.skin).offsetHSL(0, L.robot ? 0 : 0.16, -0.03), trim = `#${skin.clone().multiplyScalar(0.86).getHexString()}`;
  head.position.y = 1.66;
  g.add(head);
  mesh(L.robot ? box(1.42, 1.2, 1.2, 0.22) : put(ball(0.78, 32, 24), 0, 0, 0, 0, 0, 0, 1, 0.96, 0.96), mat({ color: skin, roughness: L.robot ? 0.35 : 0.65, metalness: L.robot ? 0.6 : 0 }), head);
  mesh(hat(L, trim), mat({ vertexColors: true, roughness: 0.8 }), head);
  if (L.hat === "helmet") mesh(ball(1.02, 32, 20), mat({ color: "#bfe3ff", transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.4, depthWrite: false }), head);
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const cg = cv.getContext("2d"), map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const f = mesh(L.robot ? new THREE.PlaneGeometry(1.36, 1.36) : put(new THREE.SphereGeometry(0.786, 28, 20, Math.PI / 2 - 0.98, 1.96, Math.PI / 2 - 0.95, 1.96), 0, 0, 0, 0, 0, 0, 1, 0.96, 0.96), mat({ map, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), head);
  if (L.robot) f.position.z = 0.61;
  const sleeve = L.cloth[1], arms = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.68, 0.62, 0.1);
    mesh(fuse([[put(new THREE.CapsuleGeometry(0.17, 0.62, 5, 12), 0, -0.4, 0), sleeve], [put(ball(0.2, 14, 10), 0, -0.88, 0), L.hat === "helmet" ? "#ff7a2f" : `#${skin.getHexString()}`]]), mat({ vertexColors: true, roughness: 0.8 }), a);
    g.add(a);
    return a;
  });
  g.scale.setScalar(L.s || 1);
  g.position.y = L.s ? -0.1 : 0;

  let mood = "", next = 1 + Math.random() * 3, shown = "", seed = Math.random() * 9, jump = 0;
  const me = {
    type, root, head, arms, mood: "calm", act: "idle", look: 0, x: 0, tx: 0,
    hop() { jump = 1; },
    update(dt, t) {
      // yurish
      const dx = me.tx - me.x, walking = Math.abs(dx) > 0.02;
      me.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 5.2);
      root.position.x = me.x;
      root.position.z += ((Math.abs(dx) > 0.35 ? -3.9 : -1.9) - root.position.z) * Math.min(1, dt * 6); // boshqalarning orqasidan o'tadi
      const wk = walking ? 1 : 0, w = t * 11 + seed;
      jump = Math.max(0, jump - dt * 1.6);
      const hopY = Math.abs(Math.sin(jump * Math.PI * 2)) * 0.55 * (jump > 0 ? 1 : 0);
      g.position.y = (L.s ? -0.1 : 0) + Math.abs(Math.sin(w)) * 0.14 * wk + hopY + Math.sin(t * 2.2 + seed) * 0.015;
      g.rotation.z = Math.sin(w) * 0.06 * wk;
      g.rotation.y += ((walking ? Math.sign(dx) * 0.9 : 0) - g.rotation.y) * Math.min(1, dt * 9);
      if (me.act === "mad") g.rotation.z += Math.sin(t * 34) * 0.03;
      head.rotation.y += (me.look * 0.45 - head.rotation.y) * Math.min(1, dt * 6);
      head.rotation.x += ((me.act === "eat" ? 0.12 + Math.sin(t * 12) * 0.05 : me.act === "down" ? 0.3 : 0) - head.rotation.x) * Math.min(1, dt * 10);
      head.rotation.z = Math.sin(t * 1.3 + seed) * 0.04 + (me.act === "cheer" ? Math.sin(t * 9) * 0.1 : 0);
      arms.forEach((a, i) => {
        const s = i ? 1 : -1;
        let rx = -1.12, rz = s * 0.12;
        if (walking) { rx = Math.sin(w + i * Math.PI) * 0.7; rz = s * 0.15; }
        else if (me.act === "cheer") { rx = -2.9; rz = s * (0.35 + Math.sin(t * 13) * 0.2); }
        else if (me.act === "mad") { rx = -1.9 + Math.sin(t * 20 + i * 3) * 0.35; }
        else if (me.act === "eat" && i) { rx = -2.25; rz = -0.5; }
        else if (me.act === "tap" && i) rx = -1.12 + Math.max(0, Math.sin(t * 15)) * -0.16; // sabrsizlanib barmoq uradi
        a.rotation.x += (rx - a.rotation.x) * Math.min(1, dt * 14);
        a.rotation.z += (rz - a.rotation.z) * Math.min(1, dt * 14);
      });
      next -= dt;
      const blink = next < 0 || me.mood === "sleep"; // uxlayotganda ko'zi yumuq
      if (next < -0.12) next = 1.5 + Math.random() * 3.5;
      const m = me.mood === "chew" && Math.sin(t * 12) > 0 ? "chew" : me.mood, sig = `${m}${blink}${me.look.toFixed(1)}`;
      if (sig !== shown || mood !== m) { shown = sig; mood = m; face(cg, L, m, blink, me.look); map.needsUpdate = true; }
    },
    dispose() { root.removeFromParent(); own.forEach((x) => x?.dispose?.()); map.dispose(); },
  };
  return me;
}
export const KINDS = Object.keys(LOOK);
