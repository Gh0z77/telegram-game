// Pitseriya sahnasi: stol, g'isht pech, kesish taxtasi va mijozlar zali. Ekran ikkiga bo'linadi: tepada zal, pastda ish joyi.
// Fizika — cannon-es: tashlangan masalliq va tangalar haqiqiydek tushib, urilib, dumalab to'xtaydi.
import * as CANNON from "cannon-es";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { stage, THREE } from "./kit3.js";
import { tex, put, fuse, mat, box } from "./pizza-people.js";
import { Pie, CAKE, model } from "./pizza-pie.js";
import { SAUCES, rng } from "./pizza-sim.js";

export { THREE, Pie, CAKE };
export const OVEN = 18, CUT = -16, HALL = -60; // stansiyalar: pech va taxta x bo'yicha, zal z bo'yicha uzoqda
export const FIRE = -Math.PI / 2; // olov pechning orqasida
const R = rng(77), rnd = (a, b) => a + R() * (b - a), rad = Math.PI / 180;
const cyl = (a, b, h, s = 24, open) => new THREE.CylinderGeometry(a, b, h, s, 1, !!open), ball = (r, w = 18, h = 12) => new THREE.SphereGeometry(r, w, h);
const VC = (o) => mat({ vertexColors: true, ...o });

// ───────────── chizilgan teksturalar ─────────────
const wood = (base, dark, planks, rep) => tex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  const h = 512 / planks;
  for (let p = 0; p < planks; p++) {
    g.fillStyle = `rgba(0,0,0,${rnd(0, 0.16)})`; g.fillRect(0, p * h, 512, h);
    for (let i = 0; i < 30; i++) {
      const y = p * h + R() * h, k = 1 + Math.floor(R() * 3), f = R() * 6, a = rnd(0.5, 3);
      g.strokeStyle = `rgba(${dark},${rnd(0.05, 0.2)})`; g.lineWidth = rnd(0.6, 2.2); g.beginPath();
      for (let x = 0; x <= 512; x += 16) g.lineTo(x, Math.max(p * h + 1, Math.min(p * h + h - 1, y + Math.sin((x / 512) * 6.283 * k + f) * a)));
      g.stroke();
    }
    g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(0, p * h, 512, 2.5); g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(0, p * h + 2.5, 512, 1.5);
  }
}, rep);
const brick = (rep, a = "#a8482f", mortar = "#6d5548") => tex(256, 256, (g) => {
  g.fillStyle = mortar; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
    const x = c * 64 + (r % 2) * 32, y = r * 32;
    for (const q of [0, 256]) { if (x + q > 256) continue; g.fillStyle = a; g.fillRect(x + q + 2, y + 2, 60, 28); }
    const s = rnd(-0.22, 0.16); g.fillStyle = s < 0 ? `rgba(0,0,0,${-s})` : `rgba(255,190,140,${s})`; g.fillRect(x + 2, y + 2, 60, 28);
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "255,210,170"},.12)`; g.fillRect(x + 2 + R() * 54, y + 2 + R() * 24, rnd(2, 7), rnd(1, 4)); }
  }
}, rep);
const tiles = (n, a, b, line, rep) => tex(256, 256, (g) => { const s = 256 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); const l = g.createLinearGradient(i * s, j * s, i * s + s, j * s + s); l.addColorStop(0, "#ffffff24"); l.addColorStop(1, "#00000018"); g.fillStyle = l; g.fillRect(i * s, j * s, s, s); g.strokeStyle = line; g.lineWidth = 3; g.strokeRect(i * s, j * s, s, s); } }, rep);
const soft = () => tex(64, 64, (g) => { const l = g.createRadialGradient(32, 32, 2, 32, 32, 31); l.addColorStop(0, "#ffffffcc"); l.addColorStop(0.5, "#ffffff44"); l.addColorStop(1, "#ffffff00"); g.fillStyle = l; g.fillRect(0, 0, 64, 64); });

/** Deraza ortidagi shahar: gumbazli Samarqand manzarasi. */
const city = () => tex(512, 384, (g) => {
  const l = g.createLinearGradient(0, 0, 0, 384); l.addColorStop(0, "#3f6fc4"); l.addColorStop(0.55, "#ffb27a"); l.addColorStop(1, "#ffd9a0"); g.fillStyle = l; g.fillRect(0, 0, 512, 384);
  g.fillStyle = "#fff3cf"; g.beginPath(); g.arc(380, 150, 34, 0, 7); g.fill();
  const tower = (x, w, h, c) => { g.fillStyle = c; g.fillRect(x, 384 - h, w, h); g.fillStyle = "#2f9fb0"; g.fillRect(x - 3, 384 - h, w + 6, 9); g.beginPath(); g.arc(x + w / 2, 384 - h, w * 0.55, Math.PI, 0); g.fill(); };
  tower(30, 22, 190, "#b7774c"); tower(214, 22, 200, "#b7774c"); tower(440, 24, 170, "#a96c45");
  g.fillStyle = "#c98a58"; g.fillRect(60, 220, 150, 164); g.fillStyle = "#2a7f95"; g.fillRect(68, 228, 134, 10);
  g.fillStyle = "#1f5d78"; g.beginPath(); g.moveTo(90, 384); g.lineTo(90, 290); g.quadraticCurveTo(100, 250, 135, 244); g.quadraticCurveTo(170, 250, 180, 290); g.lineTo(180, 384); g.fill();
  g.fillStyle = "#2fb0bf"; g.beginPath(); g.moveTo(268, 262); g.bezierCurveTo(262, 180, 320, 176, 330, 140); g.bezierCurveTo(340, 176, 398, 180, 392, 262); g.fill(); g.fillStyle = "#c98a58"; g.fillRect(262, 262, 136, 122); g.fillStyle = "#2a7f95"; g.fillRect(262, 270, 136, 12);
  g.fillStyle = "#3d6b3f"; for (let x = -10; x < 520; x += 36) { g.beginPath(); g.arc(x, 380, 24 + (x % 3) * 6, 0, 7); g.fill(); }
});
const menu = () => tex(512, 320, (g) => {
  g.fillStyle = "#1d2a26"; g.fillRect(0, 0, 512, 320); g.fillStyle = "#ffffff0a"; for (let i = 0; i < 40; i++) g.fillRect(R() * 512, R() * 320, rnd(30, 160), rnd(2, 8));
  g.fillStyle = "#ffe9b8"; g.font = "800 46px Manrope,sans-serif"; g.textAlign = "center"; g.fillText("M E N Y U", 256, 62);
  g.font = "700 27px Manrope,sans-serif"; [["Margarita", 28], ["Kolbasali", 41], ["Qo'ziqorinli", 38], ["To'rt fasl", 56], ["Qazili", 62]].forEach(([n, p], i) => { g.textAlign = "left"; g.fillStyle = "#f4f1e8"; g.fillText(n, 54, 118 + i * 42); g.textAlign = "right"; g.fillStyle = "#ffcf5c"; g.fillText(`${p} ming`, 458, 118 + i * 42); g.fillStyle = "#ffffff30"; g.fillRect(230, 114 + i * 42, 100, 2); });
});
const art = (n) => tex(256, 200, (g) => {
  g.fillStyle = ["#f4d9a8", "#bfe0e6", "#f2b9a0"][n]; g.fillRect(0, 0, 256, 200); const c = (x, y, r, k) => { g.fillStyle = k; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  if (n === 0) { c(128, 104, 74, "#c98a3a"); c(128, 104, 62, "#e8452e"); c(128, 104, 58, "#ffd36b"); for (let i = 0; i < 7; i++) c(128 + Math.cos(i * 0.9) * 36, 104 + Math.sin(i * 0.9) * 36, 11, "#b8321c"); }
  if (n === 1) { c(196, 50, 22, "#ffd23f"); g.fillStyle = "#4f7fa8"; g.beginPath(); g.moveTo(0, 200); g.lineTo(80, 70); g.lineTo(140, 150); g.lineTo(186, 90); g.lineTo(256, 200); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(80, 70); g.lineTo(62, 100); g.lineTo(98, 98); g.fill(); }
  if (n === 2) { c(100, 120, 40, "#d8321f"); c(156, 124, 38, "#e8452e"); g.fillStyle = "#2f8f3c"; g.beginPath(); g.ellipse(112, 74, 34, 14, 0.5, 0, 7); g.ellipse(160, 76, 30, 12, -0.5, 0, 7); g.fill(); }
});

const FLAME = { // olov: shovqin tepaga oqadi
  vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: `uniform float t, s, k; varying vec2 v;
    float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { vec2 p = vec2((v.x - .5) * 2., v.y); float q = n(vec2(p.x * 2.4 + s, p.y * 2.6 - t * 2.1)) * .6 + n(vec2(p.x * 5. - s, p.y * 5. - t * 3.4)) * .4;
      float a = (1. - abs(p.x) * (1. + p.y * .7) - p.y * 1.02 + (q - .5) * (.5 + p.y * 1.5)) * k; vec3 c = mix(vec3(1., .16, .02), vec3(1., .52, .06), smoothstep(.1, .45, a)); c = mix(c, vec3(1., .92, .55), smoothstep(.42, .85, a));
      gl_FragColor = vec4(c * smoothstep(0., .3, a), 1.); }`,
};

/** o: { items: [masalliq kalitlari], up: yaxshilanishlar, sign: pitseriya nomi } */
export function kitchen(K, o) {
  const S = stage(K, { sky: ["#2b1a14", "#1b100c"], fov: 30, sun: 2.1, hemi: 0.75, area: 5.4 }), { scene, camera, renderer, light } = S, up = o.up || {}, gold = !!up.gold;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  renderer.shadowMap.autoUpdate = false;
  const sky = scene.children.find((x) => x.isHemisphereLight); // iliq oshxona yorug'i
  sky.color.set("#ffeeda"); sky.groundColor.set("#8a5238"); light.color.set("#ffe6c4");
  light.shadow.radius = 5; light.shadow.bias = -0.0004; light.shadow.normalBias = 0.02;
  light.shadow.camera.far = 24;
  const add = (geo, m, p = scene, cast = true) => { const x = new THREE.Mesh(geo, m); x.castShadow = cast; x.receiveShadow = true; p.add(x); return x; };
  const steel = VC({ metalness: 0.85, roughness: 0.32 }), matte = VC({ roughness: 0.75 }), shiny = VC({ roughness: 0.3 });

  // ───── ish stoli (hamma stansiyalar bitta uzun stolda) ─────
  const deskMap = wood("#5d3822", "28,12,4", 6, [7, 1.6]);
  const desk = add(new THREE.PlaneGeometry(60, 14), mat({ map: deskMap, roughness: 0.62 }), scene, false);
  desk.rotation.x = -Math.PI / 2; desk.position.z = 0.5;
  // to'kilgan un
  const flour = add(new THREE.PlaneGeometry(5.6, 5.6), mat({ transparent: true, depthWrite: false, map: tex(512, 512, (g) => { for (let i = 0; i < 5200; i++) { const a = R() * 7, r = 120 + (R() + R() + R() - 1.5) * 90; g.fillStyle = `rgba(255,248,235,${rnd(0.05, 0.4) * Math.min(1, Math.abs(Math.sin(a * 2.3)) + 0.25)})`; g.beginPath(); g.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, rnd(0.4, 1.7), 0, 7); g.fill(); } }) }), scene, false);
  flour.rotation.x = -Math.PI / 2; flour.position.y = 0.004;
  const wall = add(new THREE.PlaneGeometry(60, 9), mat({ map: tiles(4, "#e9e2d2", "#dcd3bf", "#b9ad95", [15, 2.2]), roughness: 0.35 }), scene, false);
  wall.position.set(0, 4.4, -7.4);
  // stol ustidagi narsalar: keng ekranda ko'rinadi
  add(fuse([
    [put(cyl(0.3, 0.34, 1.5), -4.3, 0.75, -2.3), "#5f7f2e"], [put(cyl(0.1, 0.26, 0.5), -4.3, 1.7, -2.3), "#5f7f2e"], [put(cyl(0.12, 0.12, 0.2), -4.3, 2, -2.3), "#c98a3a"],
    [put(ball(0.42), 4.1, 0.36, -2.4, 0, 0, 0, 1, 0.86, 1), "#d8321f"], [put(ball(0.4), 4.9, 0.34, -2.1, 0, 0, 0, 1, 0.86, 1), "#e8452e"], [put(ball(0.36), 4.6, 0.3, -1.6, 0, 0, 0, 1, 0.86, 1), "#c92a18"],
    [put(cyl(0.26, 0.26, 0.6), -5.2, 0.3, -1.6), "#f4efe4"], [put(cyl(0.24, 0.27, 0.16), -5.2, 0.66, -1.6), "#b9bfc8"],
    [put(ball(0.3), 5.4, 0.24, 0.6, 0, 0, 0, 1, 0.8, 1), "#f3ead8"], [put(ball(0.26), 5.9, 0.2, 0.2, 0, 0, 0, 1, 0.8, 1), "#efe3cc"],
  ]), shiny);

  // ───── idishlar: har masalliq o'z idishida uyulib turadi ─────
  const bins = o.items.map((k) => {
    const g = new THREE.Group(), sauce = SAUCES[k];
    scene.add(g);
    if (sauce) {
      add(fuse([[cyl(0.33, 0.27, 0.42, 28, true), "#e8ddc8"], [put(new THREE.TorusGeometry(0.33, 0.035, 8, 28), 0, 0.21, 0, Math.PI / 2), k === "red" ? "#c0392b" : k === "white" ? "#e8b44a" : "#5a2c17"], [put(cyl(0.27, 0.27, 0.03), 0, -0.2, 0), "#c9bca4"]]), VC({ roughness: 0.4, side: THREE.DoubleSide }), g).position.y = 0.21;
      const top = add(new THREE.CircleGeometry(0.31, 28), mat({ color: `rgb(${sauce.rgb})`, roughness: 0.12 }), g, false);
      top.rotation.x = -Math.PI / 2; top.position.y = 0.34;
    } else {
      const w = 0.66, h = 0.26;
      add(fuse([[put(box(w, 0.04, w, 0.02), 0, 0.03, 0), "#8f98a3"], ...[[0, 1], [0, -1], [1, 0], [-1, 0]].map(([x, z]) => [put(box(x ? 0.045 : w, h, z ? 0.045 : w, 0.02), x * (w / 2 - 0.02), h / 2, z * (w / 2 - 0.02)), "#c9d1da"])]), steel, g);
      const cheese = k === "cheese", m = cheese ? null : model(k), n = cheese ? 90 : 26;
      const pile = new THREE.InstancedMesh(cheese ? new THREE.BoxGeometry(0.17, 0.022, 0.028) : m.geo, cheese ? mat({ color: "#ffe6a6", roughness: 0.55 }) : m.make(), n), q = new THREE.Object3D();
      pile.castShadow = pile.receiveShadow = true;
      for (let i = 0; i < n; i++) {
        const u = i / n, s = 0.21 * (1 - u * 0.45);
        q.position.set(rnd(-s, s), 0.1 + u * (cheese ? 0.24 : 0.2), rnd(-s, s)); q.rotation.set(rnd(-0.5, 0.5), rnd(0, 6), rnd(-0.5, 0.5)); q.scale.setScalar(cheese ? 1 : 0.86); q.updateMatrix(); pile.setMatrixAt(i, q.matrix);
      }
      g.add(pile);
    }
    return { k, g, x: 0, z: 0, up: 0 };
  });

  // ───── asboblar ─────
  const lathe = (...p) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), 28);
  const tools = {};
  const tool = (name, ...parts) => { const g = new THREE.Group(); parts.forEach(([geo, m]) => add(geo, m, g)); g.visible = false; scene.add(g); return (tools[name] = { g, x: 0, z: 0, y: 1, on: 0, rot: 0 }); };
  tool("pin", [fuse([[put(cyl(0.15, 0.15, 1.7, 22), 0, 0, 0, 0, 0, Math.PI / 2), "#d9a765"], ...[-1, 1].flatMap((s) => [[put(cyl(0.055, 0.055, 0.3, 12), s * 1, 0, 0, 0, 0, Math.PI / 2), "#a9713a"], [put(ball(0.085), s * 1.17, 0, 0), "#c8324a"]])]), VC({ roughness: 0.55 })]);
  tool("ladle", [fuse([[lathe([0.001, 0], [0.12, 0.012], [0.2, 0.06], [0.245, 0.15], [0.25, 0.2], [0.232, 0.2], [0.225, 0.15], [0.18, 0.08], [0.1, 0.035], [0.001, 0.025]), "#dfe5ec"], [put(cyl(0.03, 0.036, 1.7, 10), 0.72, 0.72, 0.52, 0.55, 0, -0.78), "#c6ced8"], [put(cyl(0.055, 0.045, 0.6, 12), 1.24, 1.12, 0.9, 0.55, 0, -0.78), "#2b2b33"]]), VC({ metalness: 0.75, roughness: 0.28 })]);
  const load = add(new THREE.CircleGeometry(0.2, 24), mat({ color: "#c0261a", roughness: 0.12 }), tools.ladle.g, false);
  load.rotation.x = -Math.PI / 2; load.position.y = 0.13;
  tool("scoop", [fuse([[put(new THREE.CylinderGeometry(0.3, 0.24, 0.5, 20, 1, true, 0, Math.PI), 0, 0.1, 0, 0, 0, Math.PI / 2), "#dfe5ec"], [put(cyl(0.05, 0.05, 0.7, 10), 0.58, 0.1, 0.1, 0, 0, Math.PI / 2), "#2b2b33"]]), VC({ metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide })]);
  tool("wheel", [fuse([[put(cyl(0.42, 0.42, 0.025, 40), 0, 0.42, 0, 0, 0, Math.PI / 2), "#e6ebf1"], [put(cyl(0.1, 0.1, 0.12, 16), 0, 0.42, 0, 0, 0, Math.PI / 2), "#8f98a3"], [put(box(0.06, 0.7, 0.14, 0.02), 0, 0.76, 0.16, 0.5), "#8f98a3"], [put(new THREE.CapsuleGeometry(0.1, 0.8, 5, 14), 0, 1.36, 0.5, 0.55), "#d8321f"]]), VC({ metalness: 0.5, roughness: 0.3 })]);
  tool("peel", [fuse([[put(cyl(1.62, 1.62, 0.05, 40), 0, 0, 0), "#d2a062"], [put(box(0.7, 0.06, 1.2, 0.03), 0, 0, 1.9), "#d2a062"], [put(cyl(0.09, 0.09, 5, 12), 0, 0.02, 4.6, Math.PI / 2), "#a9713a"]]), VC({ roughness: 0.6 })]);

  // ───── g'isht pech ─────
  const slots = 1 + (o.slots ? o.slots - 1 : 0), oven = new THREE.Group(), half = slots > 1 ? 3.45 : 2.05, high = 2.75;
  oven.position.set(OVEN, 0, -1.4);
  scene.add(oven);
  {
    const sh = new THREE.Shape([[-9, -0.4], [9, -0.4], [9, 8], [-9, 8]].map((p) => new THREE.Vector2(...p))), hole = new THREE.Path();
    hole.moveTo(-half, -0.01); hole.lineTo(-half, 0.7); hole.absellipse(0, 0.7, half, high - 0.7, Math.PI, 0, true); hole.lineTo(half, -0.01); hole.closePath();
    sh.holes.push(hole);
    const face = new THREE.ShapeGeometry(sh, 40);
    add(face, mat({ map: brick([0.33, 0.33]), roughness: 0.9 }), oven, false);
    const arch = [];
    for (let i = 0; i <= 26; i++) { const a = Math.PI * (i / 26), x = Math.cos(a) * (half + 0.24), y = 0.7 + Math.sin(a) * (high - 0.46); arch.push([put(box(0.5, slots > 1 ? 0.44 : 0.3, 0.5, 0.05), x, y, 0.1, 0, 0, Math.atan2(Math.sin(a) * half, Math.cos(a) * (high - 0.7))), gold ? ["#ffc93d", "#f0b02a", "#ffdd75"][i % 3] : ["#8c3622", "#a5472d", "#7a2e1d"][i % 3]]); }
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) arch.push([put(box(0.5, 0.36, 0.5, 0.05), s * (half + 0.24), 0.16 + i * 0.38, 0.1), i ? "#8c3622" : "#a5472d"]);
    add(fuse(arch), VC({ roughness: gold ? 0.28 : 0.85, metalness: gold ? 0.35 : 0 }), oven);
    const inside = add(new THREE.SphereGeometry(1, 32, 16, 0, 6.2832, 0, Math.PI / 2), mat({ map: brick([8, 3], "#5a2a1c", "#241510"), roughness: 1, side: THREE.BackSide }), oven, false);
    inside.scale.set(half + 0.75, 3.1, 5); inside.position.z = -0.05;
    const floor = add(new THREE.PlaneGeometry(half * 2 + 1.2, 5.2), mat({ map: tiles(3, "#8d7a68", "#806d5b", "#5a4a3d", [2, 1.6]), roughness: 0.85 }), oven, false);
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.012, -2.5);
    const logs = []; for (let i = 0; i < (slots > 1 ? 9 : 6); i++) logs.push([put(cyl(0.16, 0.18, 1.7, 10), rnd(-half + 0.6, half - 0.6), 0.18 + (i % 2) * 0.24, -4.15 + rnd(-0.15, 0.15), 0, rnd(-0.4, 0.4), Math.PI / 2 + rnd(-0.12, 0.12)), i % 2 ? "#3a2013" : "#2a160d"]);
    add(fuse(logs), matte, oven);
  }
  const nf = slots > 1 ? 9 : 6, flames = Array.from({ length: nf }, (_, i) => {
    const m = new THREE.ShaderMaterial({ ...FLAME, uniforms: { t: { value: 0 }, s: { value: i * 3.7 }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.1), m);
    f.position.set(((i + 0.5) / nf - 0.5) * half * 1.8, 1.05 + (i % 2) * 0.12, -4.05 + (i % 3) * 0.12); f.rotation.x = -0.12;
    oven.add(f);
    return f;
  });
  const glow = new THREE.PointLight("#ff8436", 26, 9, 1.7);
  glow.position.set(0, 1.5, -3.1);
  oven.add(glow);
  const slotAt = (i) => new THREE.Vector3(OVEN + (slots > 1 ? (i - 0.5) * 3.35 : 0), 0.05, -3.35);

  // ───── kesish taxtasi ─────
  const board = add(fuse([[put(cyl(1.95, 1.95, 0.14, 48), 0, 0.07, 0), "#c99a5e"], [put(cyl(1.8, 1.8, 0.02, 48), 0, 0.14, 0), "#d8ad72"], [put(box(0.6, 0.14, 1.1, 0.05), 1.55, 0.07, 1.55, 0, 0.785), "#c99a5e"]]), VC({ roughness: 0.65 }));
  board.position.x = CUT;
  add(fuse(Array.from({ length: 6 }, (_, i) => [put(box(2.6, 0.16, 2.6, 0.02), CUT - 4 + rnd(-0.05, 0.05), 0.1 + i * 0.17, -1.6, 0, rnd(-0.08, 0.08)), i % 2 ? "#e9dcc3" : "#d94a34"])), matte);
  const bell = new THREE.Group(); // mijozni chaqiradigan qo'ng'iroq
  add(fuse([[cyl(0.42, 0.46, 0.08, 28), "#3a2a20"], [put(new THREE.SphereGeometry(0.38, 24, 12, 0, 6.2832, 0, Math.PI / 2), 0, 0.06, 0), "#ffcf4a"], [put(cyl(0.05, 0.05, 0.14, 10), 0, 0.48, 0), "#ffe9a8"]]), VC({ metalness: 0.8, roughness: 0.25 }), bell);
  bell.position.set(CUT + 2.4, 0.04, 0.4);
  scene.add(bell);

  // ───── zal: mijozlar shu yerda kutadi ─────
  const hall = new THREE.Group();
  hall.position.z = HALL;
  scene.add(hall);
  const flat = (w, h, m, x, y, z, ry = 0) => { const p = add(new THREE.PlaneGeometry(w, h), m, hall, false); p.position.set(x, y, z); p.rotation.y = ry; return p; };
  const wallMap = tex(512, 512, (g) => { const l = g.createLinearGradient(0, 0, 0, 512); l.addColorStop(0, "#b8482f"); l.addColorStop(1, "#d86a48"); g.fillStyle = l; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "255,220,180" : "90,20,10"},.05)`; g.beginPath(); g.ellipse(R() * 512, R() * 512, rnd(10, 60), rnd(5, 24), R() * 3, 0, 7); g.fill(); } }, [3, 1]);
  flat(40, 13, mat({ map: wallMap, roughness: 0.95 }), 0, 3.4, -9.5);
  flat(40, 3.1, mat({ map: tiles(4, "#1f6b58", "#1a5e4d", "#d9c79a", [13, 1]), roughness: 0.4 }), 0, -1.5, -9.4);
  flat(40, 0.22, mat({ color: "#6b3f22" }), 0, 0.12, -9.35);
  const ground = flat(40, 14, mat({ map: tiles(2, "#f1e6d2", "#b5402c", "#00000000", [10, 3.5]), roughness: 0.35 }), 0, -3, -3); ground.rotation.x = -Math.PI / 2;
  const glass = new THREE.MeshBasicMaterial({ map: city(), toneMapped: false });
  for (const x of [-6.4, 11.4]) { flat(5, 3.9, glass, x, 2.7, -9.3); add(fuse([[put(box(5.3, 0.22, 0.2), 0, 1.95, 0), "#f0e2c6"], [put(box(5.6, 0.26, 0.4), 0, -2, 0), "#f0e2c6"], [put(box(0.22, 4, 0.2), -2.6, 0, 0), "#f0e2c6"], [put(box(0.22, 4, 0.2), 2.6, 0, 0), "#f0e2c6"], [put(box(0.12, 4, 0.16), 0, 0, 0), "#f0e2c6"], [put(box(5.2, 0.12, 0.16), 0, 0.3, 0), "#f0e2c6"]]), matte, hall, false).position.set(x, 2.7, -9.2); }
  flat(4.6, 2.9, mat({ map: menu(), roughness: 0.9 }), 4.6, 2.5, -9.25);
  add(fuse([[put(box(4.9, 0.18, 0.14), 0, 1.5, 0), "#7a4a28"], [put(box(4.9, 0.18, 0.14), 0, -1.5, 0), "#7a4a28"], [put(box(0.18, 3.1, 0.14), -2.38, 0, 0), "#7a4a28"], [put(box(0.18, 3.1, 0.14), 2.38, 0, 0), "#7a4a28"]]), matte, hall, false).position.set(4.6, 2.5, -9.2);
  // peshtaxta
  add(new THREE.BoxGeometry(40, 0.22, 7), mat({ map: wood(gold ? "#f0b93a" : "#8a5530", "40,18,6", 6, [8, 1.5]), roughness: gold ? 0.25 : 0.45, metalness: gold ? 0.3 : 0 }), hall, false).position.set(0, -0.11, 2.7);
  // stollar va osma chiroqlar
  const cloth = tiles(6, "#f7f2e8", "#d8402c", "#00000000", [1, 1]), tops = [];
  for (const [x, z] of [[-9.4, -5.6], [-3.4, -6.6], [8.6, -5.8], [14, -5.4]]) {
    const t = add(cyl(1.15, 1.15, 0.08, 30), mat({ map: cloth, roughness: 0.85 }), hall, false); t.position.set(x, -0.95, z);
    tops.push([put(cyl(0.1, 0.1, 2), x, -2, z), "#3a2418"], [put(cyl(0.6, 0.7, 0.08), x, -2.95, z), "#3a2418"], [put(cyl(0.12, 0.16, 0.4), x, -0.7, z), "#2f7d4f"], [put(ball(0.09), x, -0.4, z), "#ffd23f"]);
    for (const s of [-1, 1]) tops.push([put(box(0.9, 0.12, 0.9), x + s * 1.75, -1.75, z), "#7a4a28"], [put(box(0.12, 1.5, 0.9), x + s * 2.15, -1.1, z), "#7a4a28"], [put(box(0.7, 1.2, 0.7), x + s * 1.75, -2.4, z), "#5a3419"]);
  }
  add(fuse(tops), matte, hall, false);
  const lamps = [], bulbs = []; for (const x of [-7.8, -2.6, 2.6, 7.8]) { const y = Math.abs(x) < 5 ? 6.6 : 4; lamps.push([put(cyl(0.02, 0.02, 4, 6), x, y + 2.1, -2.6), "#1b1b1f"], [put(cyl(0.14, 0.62, 0.5, 26, true), x, y, -2.6), gold ? "#f0c24b" : "#1f6b58"]); bulbs.push([put(ball(0.2), x, y - 0.18, -2.6), "#fff1c4"]); }
  add(fuse(lamps), VC({ side: THREE.DoubleSide, roughness: 0.5 }), hall, false);
  add(fuse(bulbs), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), hall, false);
  // sotib olingan bezaklar
  const live = [];
  if (up.sofa) add(fuse([[put(box(4.4, 0.7, 1.4, 0.25), -11, -2.2, -7.4), "#2f6f9f"], [put(box(4.4, 1.5, 0.6, 0.25), -11, -1.5, -8.2), "#3b82b5"], [put(box(0.6, 1.2, 1.5, 0.25), -13.2, -1.9, -7.4), "#3b82b5"], [put(box(0.6, 1.2, 1.5, 0.25), -8.8, -1.9, -7.4), "#3b82b5"], ...(up.sofa > 1 ? [-12, -10].map((x) => [put(box(0.9, 0.8, 0.35, 0.16), x, -1.5, -7.7, -0.3, 0, 0.3), "#ffd23f"]) : [])]), matte, hall, false);
  if (up.plant) { const p = []; for (const x of [-3.1, 7.6]) { p.push([put(cyl(0.45, 0.34, 0.8), x, -0.4, -8.4), "#d9772f"]); for (let i = 0; i < 11; i++) p.push([put(ball(0.5, 10, 8), x + Math.sin(i * 2.4) * 0.6, 0.5 + i * 0.13, -8.4 + Math.cos(i * 2.4) * 0.35, 0, i * 2.4, 0.9, 0.35, 1.2, 0.12), i % 2 ? "#2f8f3c" : "#46ab4c"]); } add(fuse(p), matte, hall, false); }
  if (up.paint) [[-2.4, 3.4], [-0.6, 2.5], [8.4, 3]].forEach(([x, y], i) => { add(box(1.75, 1.4, 0.1), mat({ color: "#d9a52e", roughness: 0.35, metalness: 0.5 }), hall, false).position.set(x, y, -9.3); flat(1.55, 1.2, mat({ map: art(i), roughness: 0.9 }), x, y, -9.22); });
  if (up.music) { const j = new THREE.Group(); add(fuse([[put(box(1.7, 2.6, 0.9, 0.3), 0, 0, 0), "#7a2f8f"], [put(box(1.3, 0.8, 0.1, 0.05), 0, -0.6, 0.45), "#2a1230"], [put(new THREE.TorusGeometry(0.62, 0.09, 8, 24, Math.PI), 0, 0.55, 0.45), "#ffd23f"], [put(cyl(0.42, 0.42, 0.06), 0, 0.35, 0.45, Math.PI / 2), "#17171c"], [put(cyl(0.14, 0.14, 0.08), 0, 0.35, 0.46, Math.PI / 2), "#e5333f"]]), shiny, j, false); j.position.set(1.1, -1.6, -8.4); hall.add(j); live.push((t) => (j.scale.y = 1 + Math.abs(Math.sin(t * 5)) * 0.03)); }
  if (up.fish) { const a = new THREE.Group(); add(fuse([[put(box(3, 0.9, 1), 0, -1.35, 0), "#5a3419"], [put(box(3.1, 0.12, 1.1), 0, 0.95, 0), "#2b2b33"]]), matte, a, false); add(new THREE.BoxGeometry(3, 1.8, 0.95), new THREE.MeshStandardMaterial({ color: "#3fb8ff", transparent: true, opacity: 0.45, roughness: 0.05, emissive: "#1b7fd0", emissiveIntensity: 0.6 }), a, false); a.position.set(-1.9, -0.6, -7.6); hall.add(a); const f = ["#ff8a3d", "#ffd23f", "#ff5c8a", "#ff8a3d"].map((c, i) => { const m = add(fuse([[put(ball(0.17, 12, 8), 0, 0, 0, 0, 0, 0, 1.4, 0.9, 0.5), c], [put(new THREE.ConeGeometry(0.14, 0.2, 4), -0.28, 0, 0, 0, 0, -1.571), c]]), matte, a, false); m.position.y = -0.5 + i * 0.34; return m; }); live.push((t) => f.forEach((m, i) => { const w = t * (0.5 + i * 0.13) + i * 2; m.position.x = Math.sin(w) * 1.15; m.rotation.y = Math.cos(w) > 0 ? 0 : Math.PI; })); }
  // peshlavha: neon sotib olinsa — yonib turadi
  const neon = !!up.neon, sign = flat(9.6, 1.5, new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: tex(1024, 160, (g) => {
    if (!neon) { g.fillStyle = "#5a3419"; g.beginPath(); g.roundRect(8, 14, 1008, 132, 24); g.fill(); g.strokeStyle = "#e8c98a"; g.lineWidth = 6; g.stroke(); }
    g.font = "800 84px Manrope,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    if (neon) { g.shadowColor = "#ff3f7a"; g.shadowBlur = 34; g.strokeStyle = "#ff5c94"; g.lineWidth = 9; g.strokeText(o.sign, 512, 84, 960); g.shadowBlur = 0; }
    g.fillStyle = neon ? "#fff0f5" : "#ffe9b8"; g.fillText(o.sign, 512, 84, 960);
  }) }), 0.2, 5.35, -9.2);
  if (neon) live.push((t) => (sign.material.opacity = Math.sin(t * 31) > 0.985 ? 0.55 : 1));

  // ───────────── fizika ─────────────
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -15, 0), allowSleep: true });
  world.defaultContactMaterial.friction = 0.45; world.defaultContactMaterial.restitution = 0.22;
  const plane = (y) => { const b = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() }); b.quaternion.setFromEuler(-Math.PI / 2, 0, 0); b.position.y = y; world.addBody(b); return b; };
  plane(0);
  let crust = null; // pitsaning "poli" va cheti
  const setCrust = (pie) => {
    if (crust) world.removeBody(crust);
    crust = null;
    if (!pie) return;
    crust = new CANNON.Body({ type: CANNON.Body.STATIC });
    crust.addShape(new CANNON.Cylinder(pie.r * 0.97, pie.r * 0.97, CAKE * 2, 20), new CANNON.Vec3(0, 0, 0));
    for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, r = pie.dough.at(a) * 0.93; crust.addShape(new CANNON.Sphere(0.12), new CANNON.Vec3(Math.cos(a) * r, 0.1, Math.sin(a) * r)); }
    world.addBody(crust);
  };
  const disc = (r, h, mass, opt) => { // yassi narsa — halqa bo'lib terilgan sharchalar: arzon va barqaror
    const b = new CANNON.Body({ mass, linearDamping: 0.08, angularDamping: 0.3, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.2, ...opt }), s = new CANNON.Sphere(h);
    for (let i = 0; i < 7; i++) b.addShape(s, new CANNON.Vec3(Math.cos(i * 0.8976) * (r - h), 0, Math.sin(i * 0.8976) * (r - h)));
    b.addShape(s);
    world.addBody(b);
    return b;
  };
  /** Masalliq tashlash: (x, z) ustidan tushadi. */
  function drop(pie, k, x, z) {
    const m = model(k), y = 0.95 + Math.random() * 0.15, b = disc(m.r * 0.92, m.h, 0.1);
    b.position.set(x, y, z);
    b.quaternion.setFromEuler((Math.random() - 0.5) * 0.7, Math.random() * 6.28, (Math.random() - 0.5) * 0.7);
    b.velocity.set((Math.random() - 0.5) * 0.4, -1.5, (Math.random() - 0.5) * 0.4);
    b.angularVelocity.set((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
    const p = pie.add(k, x, y, z, new THREE.Quaternion().copy(b.quaternion), b);
    if (!p) world.removeBody(b);
    return p;
  }
  /** To'xtagan bo'lak yumshoq narsadek yotib oladi: tekis, ustma-ust tushgan bo'lsa — biroz qiyshayib. */
  function rest(pie, p) {
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(p.q), to = new THREE.Vector3(0, up.y < 0 ? -1 : 1, 0), m = model(p.k);
    let on = 0;
    for (const q of pie.pieces) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (q !== p && q.low !== undefined && d < (m.r + model(q.k).r) * 0.75) { on = Math.max(on, q.low + 1); to.x += (dx / (d || 1)) * 0.12; to.z += (dz / (d || 1)) * 0.12; } }
    p.low = Math.min(on, 3);
    p.flat = new THREE.Quaternion().setFromUnitVectors(up, to.normalize()).multiply(p.q);
    p.ty = CAKE + m.h + p.low * 0.036;
  }
  /** Tashlangan bo'laklarni kuzatadi; to'xtaganini "yopishtiradi". cb(p, hodisa): hit — tegdi, ok — pitsada, miss — stolga tushdi. */
  function pieces(pie, dt, cb) {
    for (const p of [...pie.pieces]) {
      if (!p.body) {
        if (p.flat) { const e = 1 - Math.exp(-dt * 13); p.q.slerp(p.flat, e); p.y += (p.ty - p.y) * e; if (p.q.angleTo(p.flat) < 0.01) p.flat = null; pie.sync(p); }
        continue;
      }
      const b = p.body, v = b.velocity.y;
      p.t += dt;
      p.x = b.interpolatedPosition.x; p.y = b.interpolatedPosition.y; p.z = b.interpolatedPosition.z; p.q.copy(b.interpolatedQuaternion);
      if (!p.hit && p.y < CAKE + 0.2 && v > -1.2) { p.hit = true; cb(p, "hit"); }
      if (p.out === undefined && p.t > 0.25 && (b.sleepState === CANNON.Body.SLEEPING || p.t > 1.5)) {
        const r = Math.hypot(p.x, p.z), edge = pie.dough.at(Math.atan2(p.z, p.x));
        if (r < edge * 0.96) { b.type = CANNON.Body.STATIC; b.mass = 0; b.updateMassProperties(); b.velocity.setZero(); b.angularVelocity.setZero(); p.fixed = b; p.body = null; rest(pie, p); cb(p, "ok"); } else { p.out = 0; cb(p, "miss"); }
      }
      if (p.out !== undefined) { p.out += dt; p.s = Math.max(0, 1 - p.out * 2.5); if (!p.s) { world.removeBody(b); pie.drop(p); continue; } }
      pie.sync(p);
    }
  }
  const clearPieces = (pie) => { for (const p of [...pie.pieces]) { const b = p.body || p.fixed; if (b) world.removeBody(b); if (p.body) { if (p.out !== undefined || Math.hypot(p.x, p.z) > pie.r) { pie.drop(p); continue; } rest(pie, p); } if (p.flat) { p.q.copy(p.flat); p.y = p.ty; p.flat = null; pie.sync(p); } p.body = p.fixed = null; } };
  const removePiece = (pie, p) => { const b = p.body || p.fixed; if (b) world.removeBody(b); pie.drop(p); };

  // tangalar
  const coinGeo = fuse([[cyl(0.17, 0.17, 0.05, 22), "#ffc933"], [put(cyl(0.11, 0.11, 0.06, 18), 0, 0, 0), "#ffe28a"]]), coinMat = VC({ metalness: 0.75, roughness: 0.25 }), coins = [];
  function money(n, x, onLand) {
    for (let i = 0; i < n; i++) {
      const m = add(coinGeo, coinMat), b = disc(0.17, 0.03, 0.2, { angularDamping: 0.1 });
      b.position.set(x + (Math.random() - 0.5) * 0.5, 1.7 + i * 0.16, HALL - 0.2 + Math.random() * 0.4);
      b.velocity.set((Math.random() - 0.5) * 2.4, 1.5, 1 + Math.random() * 1.6); b.angularVelocity.set(Math.random() * 14 - 7, Math.random() * 6, Math.random() * 14 - 7);
      coins.push({ m, b, t: -i * 0.03, onLand });
    }
  }

  // ───────────── bug', tutun ─────────────
  const puffMap = soft(), puffs = Array.from({ length: 26 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffMap, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return { s, t: 1, life: 1 }; });
  let nextPuff = 0;
  const puff = (x, y, z, { color = "#ffffff", size = 0.5, life = 1.2, up = 0.7, a = 0.35, spread = 0.3 } = {}) => { const p = puffs[nextPuff++ % puffs.length]; Object.assign(p, { t: 0, life, up, a, size }); p.s.material.color.set(color); p.s.position.set(x + (Math.random() - 0.5) * spread, y, z + (Math.random() - 0.5) * spread); p.s.visible = true; };

  // ───────────── kameralar ─────────────
  const eye = new THREE.PerspectiveCamera(24, 1, 0.5, 60), ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), v3 = new THREE.Vector3(), floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -CAKE);
  const VIEW = { make: { x: 0, z: 0, el: 63, w: 3.75, h: 3 }, oven: { x: OVEN, z: -2.75, y: 0.75, el: 25, w: slots > 1 ? 7.1 : 4.4, h: 2.9 }, cut: { x: CUT, z: 0.1, el: 68, w: 3.9, h: 3.7 } };
  const cam = { x: 0, y: 0, z: 0, el: 63, w: 3.75, h: 3 }, hc = { x: 0, y: 1.25, z: -1.6, w: 7.7, h: 3.15, el: 5 };
  let laid = "";
  const kit = {
    S, scene, world, bins, tools, slots, slotAt, bell, hall, drop, pieces, clearPieces, removePiece, setCrust, money, puff, load, oven,
    view: "make", only: -1, split: 0.3, want: 0.3, ins: { top: 60, bottom: 60, side: 0 }, focus: null, w: 1, h: 1, top: 0, fire: 1, rush: 5.5,
    /** Idishlarni ekran eniga qarab teradi. */
    lay() {
      const free = kit.w / Math.max(60, kit.h * (1 - kit.want) - kit.ins.top - kit.ins.bottom), n = bins.length, gap = 0.76;
      const fit = (rows) => { const per = Math.ceil(n / rows); const F = 2.46 + (rows - 1) * gap, B = -1.62, s = Math.sin(63 * rad), T = 0.97 * Math.tan(15 * rad), co = T * Math.cos(63 * rad), D = ((F - B) * (s * s - co * co)) / (2 * s * T); // pitsaning orqa cheti ham, oldingi idishlar ham ko'rinadigan masofa
        return { rows, per, w: (Math.max(3.6, per * gap * 1.17 + 0.1) * kit.w) / (kit.w - kit.ins.side * 2), h: 2 * D * Math.tan(15 * rad), z: F - (T * D) / (s + co) }; };
      const { rows, per, w, h, z } = [1, 2, 3].map(fit).sort((a, b) => Math.max(a.h, a.w / free) - Math.max(b.h, b.w / free))[0]; // pitsa eng katta ko'rinadigan terish
      bins.forEach((b, i) => { const r = Math.floor(i / per), c = r === rows - 1 ? n - r * per : per; b.x = ((i % per) - (c - 1) / 2) * gap; b.z = 2.08 + r * gap; });
      Object.assign(VIEW.make, { w, h, z });
    },
    aim: (px, py) => { ray.setFromCamera(v2.set((px / kit.w) * 2 - 1, 1 - ((py - kit.top) / (kit.h - kit.top)) * 2), camera); return ray; },
    /** Ekrandagi nuqta → stol ustidagi [x, z] (shu stansiyaga nisbatan). */
    at(px, py) { const p = kit.aim(px, py).ray.intersectPlane(floorPlane, v3); return p ? [p.x - VIEW[kit.view].x, p.z] : [99, 99]; },
    binAt(px, py) { if (kit.view !== "make") return null; const [x, z] = kit.at(px, py); return bins.find((b) => Math.abs(b.x - x) < 0.38 && Math.abs(b.z - 0.08 - z) < 0.4) || null; },
    /** Dunyodagi nuqta → ekrandagi [px, py]. */
    screen(x, y, z, hallView) { v3.set(x, y, z).project(hallView ? eye : camera); return [((v3.x + 1) / 2) * kit.w, hallView ? ((1 - v3.y) / 2) * kit.top : kit.top + ((1 - v3.y) / 2) * (kit.h - kit.top)]; },
    /** Asbob barmoq ortidan yuradi. */
    hold(name, x, z, { down = true, ang, spin = 0 } = {}) { const t = tools[name]; if (!t.on) { t.x = x; t.z = z; } t.on = 1; t.tx = x; t.tz = z; t.down = down; if (ang !== undefined) t.ang = ang; t.spin = spin; },
    /** Masalliqlarning kichik rasmlari (chek va do'kon uchun). */
    icons(list) {
      const w = kit.w, h = kit.h, pr = renderer.getPixelRatio(), sc = new THREE.Scene(), cm = new THREE.PerspectiveCamera(26, 1, 0.1, 20), out = {}, cv = document.createElement("canvas"), g = cv.getContext("2d");
      cv.width = cv.height = 80;
      sc.environment = scene.environment; sc.environmentIntensity = 0.6;
      const l = new THREE.DirectionalLight("#fff", 2.4); l.position.set(-2, 5, 2); sc.add(l, new THREE.HemisphereLight("#fff", "#886", 1.1));
      renderer.setPixelRatio(1); renderer.setSize(80, 80, false); renderer.setViewport(0, 0, 80, 80); renderer.setScissorTest(false);
      for (const k of list) {
        const gr = new THREE.Group(), own = [];
        if (SAUCES[k]) { const c = mat({ color: `rgb(${SAUCES[k].rgb})`, roughness: 0.15 }), e = VC({ roughness: 0.4, side: THREE.DoubleSide }); own.push(c, e); const d = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 12, 0, 6.3, 0, 1.2), c); d.scale.y = 0.3; d.position.y = 0.1; gr.add(d, new THREE.Mesh(fuse([[cyl(0.4, 0.28, 0.3, 28, true), { red: "#b5301c", white: "#d99a2b", bbq: "#5a2c17" }[k]]]), e)); }
        else if (k === "cheese") { const c = mat({ color: "#ffc23d", roughness: 0.5 }); own.push(c); for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.06), c); b.position.set(Math.sin(i * 2.4) * 0.26 * (1 - i / 40), i * 0.012, Math.cos(i * 2.4) * 0.26 * (1 - i / 40)); b.rotation.y = i * 1.7; gr.add(b); } }
        else { const m = model(k), c = m.make(); own.push(c); for (const [x, y, z, r, s] of [[-0.12, 0, -0.08, 0.3, 1.5], [0.14, 0.07, 0.12, 1.4, 1.5]]) { const b = new THREE.Mesh(m.geo, c); b.position.set(x, y, z); b.rotation.set(0.15, r, 0); b.scale.setScalar(s); gr.add(b); } }
        sc.add(gr);
        const sz = new THREE.Box3().setFromObject(gr).getBoundingSphere(new THREE.Sphere());
        cm.position.set(0, sz.radius * 2.9, sz.radius * 1.9).add(sz.center); cm.lookAt(sz.center);
        renderer.render(sc, cm);
        g.clearRect(0, 0, 80, 80); g.drawImage(renderer.domElement, 0, 0, 80, 80);
        out[k] = cv.toDataURL();
        sc.remove(gr); own.forEach((x) => x.dispose());
      }
      renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
      return out;
    },
    frame(dt, t) {
      kit.w = K.el.clientWidth || 1; kit.h = K.el.clientHeight || 1;
      const size = `${kit.w} ${kit.h} ${kit.ins.top} ${kit.ins.bottom} ${kit.ins.side}`;
      if (size !== laid && kit.want < 0.9 && kit.view === "make") { laid = size; kit.lay(); }
      kit.split += (kit.want - kit.split) * (1 - Math.exp(-dt * 9));
      if (Math.abs(kit.want - kit.split) < 0.002) kit.split = kit.want;
      kit.top = Math.round(kit.h * kit.split);
      const bh = kit.h - kit.top, free = Math.max(70, bh - kit.ins.top - kit.ins.bottom), e = 1 - Math.exp(-dt * kit.rush), goal = kit.view === "oven" && slots > 1 && kit.only >= 0 ? { ...VIEW.oven, x: slotAt(kit.only).x, w: 4.5 } : VIEW[kit.view];
      for (const k in cam) cam[k] += ((goal[k] || 0) - cam[k]) * e;
      const f = 30 * rad, D = Math.max(cam.h / 2 / Math.tan(f / 2), cam.w / 2 / (Math.tan(f / 2) * (kit.w / free)));
      camera.fov = 30;
      camera.position.set(cam.x, cam.y + Math.sin(cam.el * rad) * D, cam.z + Math.cos(cam.el * rad) * D);
      camera.lookAt(cam.x, cam.y, cam.z);
      camera.setViewOffset(kit.w, free, 0, -kit.ins.top, kit.w, Math.max(1, bh));
      light.position.set(cam.x - 3.2, 8.5, cam.z + 3.4); light.target.position.set(cam.x, 0, cam.z);
      // zal kamerasi: odatda uchala mijoz, kerak bo'lsa bittasiga yaqinlashadi
      const g = kit.focus ? { x: kit.focus.x, y: kit.focus.y ?? 0.85, z: -0.9, w: kit.focus.w ?? 4.2, h: kit.focus.h ?? 5.2, el: kit.focus.el ?? 19 } : { x: 0, y: 1.45, z: -1.6, w: 7.6, h: 3.4, el: 5 }; // boshlar tepadagi yozuvlardan pastda tursin
      for (const k in hc) hc[k] += (g[k] - hc[k]) * (1 - Math.exp(-dt * 7));
      const hf = 24 * rad, HD = Math.max(hc.h / 2 / Math.tan(hf / 2), hc.w / 2 / (Math.tan(hf / 2) * (kit.w / Math.max(1, kit.top))));
      eye.aspect = kit.w / Math.max(1, kit.top); eye.fov = 24; eye.updateProjectionMatrix();
      eye.position.set(hc.x, hc.y + Math.sin(hc.el * rad) * HD, HALL + hc.z + Math.cos(hc.el * rad) * HD); eye.lookAt(hc.x, hc.y, HALL + hc.z);

      world.step(1 / 60, dt, 4);
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        c.t += dt;
        c.m.position.copy(c.b.interpolatedPosition); c.m.quaternion.copy(c.b.interpolatedQuaternion);
        if (!c.hit && c.m.position.y < 0.12) { c.hit = true; c.onLand?.(); }
        if (c.t > 1.9) { const k = Math.min(1, (c.t - 1.9) * 2.6); c.m.position.y += k * k * 5; c.m.scale.setScalar(1 - k); if (k >= 1) { world.removeBody(c.b); c.m.removeFromParent(); coins.splice(i, 1); } }
      }
      for (const b of bins) { b.up += ((b.on ? 0.2 : 0) - b.up) * Math.min(1, dt * 14); b.g.position.set(b.x, b.up + (b.bump = Math.max(0, (b.bump || 0) - dt * 4)) * 0.12, b.z); }
      for (const n in tools) {
        const q = tools[n], g0 = q.g;
        if (n === "peel") continue;
        q.a = (q.a || 0) + ((q.on ? 1 : 0) - (q.a || 0)) * Math.min(1, dt * 12);
        g0.visible = q.a > 0.03;
        if (!g0.visible) continue;
        const e2 = 1 - Math.exp(-dt * 38);
        q.x += ((q.tx ?? 0) - q.x) * e2; q.z += ((q.tz ?? 0) - q.z) * e2;
        q.y += ((q.down ? 0 : 0.45) - q.y) * Math.min(1, dt * 16);
        const lift = (1 - q.a) * 1.6;
        g0.position.set(VIEW[kit.view].x + q.x, q.y + lift + (n === "pin" ? 0.34 : n === "scoop" ? 1.05 : n === "wheel" ? 0.05 : CAKE + 0.03), q.z);
        if (q.ang !== undefined) q.rot += Math.atan2(Math.sin(q.ang - q.rot), Math.cos(q.ang - q.rot)) * Math.min(1, dt * 16);
        g0.rotation.set(0, n === "pin" || n === "wheel" ? q.rot : 0, n === "scoop" ? Math.sin(t * 26) * 0.12 * (q.down ? 1 : 0) - 0.2 : 0);
        if (n === "pin") g0.children[0].rotation.x += q.spin;
        if (n === "wheel") g0.children[0].rotation.x = 0;
      }
      flames.forEach((f, i) => { f.material.uniforms.t.value = t + i; f.material.uniforms.k.value = 0.9 + kit.fire * 0.25; f.scale.y = 0.85 + kit.fire * 0.25 + Math.sin(t * 9 + i * 2) * 0.05; });
      glow.intensity = 24 + Math.sin(t * 13) * 3 + Math.sin(t * 29) * 2;
      if (kit.view === "oven" && Math.random() < dt * 7) S.burst(OVEN + (Math.random() - 0.5) * half * 1.4, 0.5, -5.2, { n: 1, colors: ["#ffb347", "#ff7a2f"], speed: 0.5, up: 2.4, size: 0.05, life: 1.1, g: -0.6 });
      if (kit.top > 4) live.forEach((f) => f(t));
      for (const p of puffs) { if (p.t >= p.life) { p.s.visible = false; continue; } p.t += dt; const k = p.t / p.life; p.s.position.y += p.up * dt; p.s.scale.setScalar(p.size * (0.6 + k * 1.6)); p.s.material.opacity = p.a * Math.sin(Math.min(1, k * 1.05) * Math.PI); }

      S.render(dt, () => {
        renderer.setScissorTest(true);
        renderer.shadowMap.needsUpdate = true;
        if (bh > 2) { renderer.setViewport(0, 0, kit.w, bh); renderer.setScissor(0, 0, kit.w, bh); renderer.render(scene, camera); }
        if (kit.top > 2) { renderer.setViewport(0, bh, kit.w, kit.top); renderer.setScissor(0, bh, kit.w, kit.top); renderer.render(scene, eye); }
      });
    },
    destroy() { pm.dispose(); scene.environment?.dispose(); S.destroy(); },
  };
  kit.w = K.el.clientWidth || 1; kit.h = K.el.clientHeight || 1;
  return kit;
}
