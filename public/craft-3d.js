// Hunarmandlik o'yinlari uchun sahna: yorug'lik aksi, silliq kamera, bug' va zaldagi umumiy jihozlar.
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { stage, THREE } from "./kit3.js";
import { tex, put, fuse, mat, box } from "./pizza-people.js";
import { rng } from "./pizza-sim.js";

export { THREE, tex, put, fuse, mat, box };
export const rad = Math.PI / 180, cyl = (a, b, h, s = 24, open) => new THREE.CylinderGeometry(a, b, h, s, 1, !!open), ball = (r, w = 18, h = 12) => new THREE.SphereGeometry(r, w, h);
export const VC = (o) => mat({ vertexColors: true, ...o });
export const lathe = (pts, s = 28) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), s);
const R = rng(77), rnd = (a, b) => a + R() * (b - a);

// ───────────── chizilgan teksturalar ─────────────
export const wood = (base, dark, planks, rep) => tex(512, 512, (g) => {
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
export const brick = (rep, a = "#a8482f", mortar = "#6d5548") => tex(256, 256, (g) => {
  g.fillStyle = mortar; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
    const x = c * 64 + (r % 2) * 32, y = r * 32;
    for (const q of [0, 256]) { if (x + q > 256) continue; g.fillStyle = a; g.fillRect(x + q + 2, y + 2, 60, 28); }
    const s = rnd(-0.22, 0.16); g.fillStyle = s < 0 ? `rgba(0,0,0,${-s})` : `rgba(255,190,140,${s})`; g.fillRect(x + 2, y + 2, 60, 28);
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "255,210,170"},.12)`; g.fillRect(x + 2 + R() * 54, y + 2 + R() * 24, rnd(2, 7), rnd(1, 4)); }
  }
}, rep);
export const tiles = (n, a, b, line, rep) => tex(256, 256, (g) => { const s = 256 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); const l = g.createLinearGradient(i * s, j * s, i * s + s, j * s + s); l.addColorStop(0, "#ffffff24"); l.addColorStop(1, "#00000018"); g.fillStyle = l; g.fillRect(i * s, j * s, s, s); g.strokeStyle = line; g.lineWidth = 3; g.strokeRect(i * s, j * s, s, s); } }, rep);
export const soft = () => tex(64, 64, (g) => { const l = g.createRadialGradient(32, 32, 2, 32, 32, 31); l.addColorStop(0, "#ffffffcc"); l.addColorStop(0.5, "#ffffff44"); l.addColorStop(1, "#ffffff00"); g.fillStyle = l; g.fillRect(0, 0, 64, 64); });

/** Deraza ortidagi shahar: gumbazli Samarqand manzarasi. */
export const city = () => tex(512, 384, (g) => {
  const l = g.createLinearGradient(0, 0, 0, 384); l.addColorStop(0, "#3f6fc4"); l.addColorStop(0.55, "#ffb27a"); l.addColorStop(1, "#ffd9a0"); g.fillStyle = l; g.fillRect(0, 0, 512, 384);
  g.fillStyle = "#fff3cf"; g.beginPath(); g.arc(380, 150, 34, 0, 7); g.fill();
  const tower = (x, w, h, c) => { g.fillStyle = c; g.fillRect(x, 384 - h, w, h); g.fillStyle = "#2f9fb0"; g.fillRect(x - 3, 384 - h, w + 6, 9); g.beginPath(); g.arc(x + w / 2, 384 - h, w * 0.55, Math.PI, 0); g.fill(); };
  tower(30, 22, 190, "#b7774c"); tower(214, 22, 200, "#b7774c"); tower(440, 24, 170, "#a96c45");
  g.fillStyle = "#c98a58"; g.fillRect(60, 220, 150, 164); g.fillStyle = "#2a7f95"; g.fillRect(68, 228, 134, 10);
  g.fillStyle = "#1f5d78"; g.beginPath(); g.moveTo(90, 384); g.lineTo(90, 290); g.quadraticCurveTo(100, 250, 135, 244); g.quadraticCurveTo(170, 250, 180, 290); g.lineTo(180, 384); g.fill();
  g.fillStyle = "#2fb0bf"; g.beginPath(); g.moveTo(268, 262); g.bezierCurveTo(262, 180, 320, 176, 330, 140); g.bezierCurveTo(340, 176, 398, 180, 392, 262); g.fill(); g.fillStyle = "#c98a58"; g.fillRect(262, 262, 136, 122); g.fillStyle = "#2a7f95"; g.fillRect(262, 270, 136, 12);
  g.fillStyle = "#3d6b3f"; for (let x = -10; x < 520; x += 36) { g.beginPath(); g.arc(x, 380, 24 + (x % 3) * 6, 0, 7); g.fill(); }
});

export const FLAME = { // olov: shovqin tepaga oqadi
  vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: `uniform float t, s, k; varying vec2 v;
    float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { vec2 p = vec2((v.x - .5) * 2., v.y); float q = n(vec2(p.x * 2.4 + s, p.y * 2.6 - t * 2.1)) * .6 + n(vec2(p.x * 5. - s, p.y * 5. - t * 3.4)) * .4;
      float a = (1. - abs(p.x) * (1. + p.y * .7) - p.y * 1.02 + (q - .5) * (.5 + p.y * 1.5)) * k; vec3 c = mix(vec3(1., .16, .02), vec3(1., .52, .06), smoothstep(.1, .45, a)); c = mix(c, vec3(1., .92, .55), smoothstep(.42, .85, a));
      gl_FragColor = vec4(c * smoothstep(0., .3, a), 1.); }`,
};

export const NOISE = `
float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
  return mix(mix(mix(h31(i), h31(i + e.yxx), f.x), mix(h31(i + e.xyx), h31(i + e.yyx), f.x), f.y), mix(mix(h31(i + e.xxy), h31(i + e.yxy), f.x), mix(h31(i + e.xyy), h31(i + e.yyy), f.x), f.y), f.z); }
float fb(vec3 p) { return n3(p) * .6 + n3(p * 2.13 + 7.1) * .28 + n3(p * 4.4 + 3.3) * .12; }
`;

/** Sahna: kamera har kadr `goal` tomon siljiydi va `ins` (yozuvlar egallagan chetlar) orasiga w × h maydonni sig'diradi. */
export function studio(K, o = {}) {
  const S = stage(K, { fov: 30, area: 6, sun: 2.2, hemi: 0.8, ...o }), { scene, camera, renderer, light } = S, pm = new THREE.PMREMGenerator(renderer), destroy = S.destroy;
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = o.env ?? 0.45;
  Object.assign(light.shadow, { radius: 5, bias: -0.0004, normalBias: 0.02 });
  light.shadow.camera.far = 30;
  const add = (geo, m, p = scene, cast = true) => { const x = new THREE.Mesh(geo, m); x.castShadow = cast; x.receiveShadow = true; p.add(x); return x; };
  const cam = { x: 0, y: 0, z: 0, el: 30, az: 0, w: 5, h: 5, ...o.cam }, goal = { ...cam }, ins = { top: 0, bottom: 0, left: 0, right: 0 }, v = new THREE.Vector3(), ray = new THREE.Raycaster(), nd = new THREE.Vector2();
  const size = () => [K.el.clientWidth || 1, K.el.clientHeight || 1];

  // bug' va tutun
  const map = soft(), puffs = Array.from({ length: o.puffs || 30 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return { s, t: 1, life: 1 }; });
  let next = 0;
  return Object.assign(S, {
    add, cam, goal, ins, rush: 6, size,
    puff(x, y, z, { color = "#ffffff", size: k = 0.5, life = 1.2, up = 0.7, a = 0.35, spread = 0.3, grow = 1.6 } = {}) { const p = puffs[next++ % puffs.length]; Object.assign(p, { t: 0, life, up, a, size: k, grow }); p.s.material.color.set(color); p.s.position.set(x + (Math.random() - 0.5) * spread, y, z + (Math.random() - 0.5) * spread); p.s.visible = true; },
    /** Dunyodagi nuqta → ekran pikseli. */
    screen(x, y, z) { const [w, h] = size(); v.set(x, y, z).project(camera); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]; },
    /** Ekran pikseli → nur. */
    ray(px, py) { const [w, h] = size(); ray.setFromCamera(nd.set((px / w) * 2 - 1, 1 - (py / h) * 2), camera); return ray; },
    aim(dt) {
      const [w, h] = size(), e = dt ? 1 - Math.exp(-dt * S.rush) : 1, t = Math.tan(15 * rad);
      for (const k in cam) cam[k] += (goal[k] - cam[k]) * e;
      const D = (Math.max(cam.h / Math.max(80, h - ins.top - ins.bottom), cam.w / Math.max(80, w - ins.left - ins.right)) * h) / 2 / t, c = Math.cos(cam.el * rad) * D;
      camera.fov = 30; camera.aspect = w / h;
      camera.position.set(cam.x + Math.sin(cam.az * rad) * c, cam.y + Math.sin(cam.el * rad) * D, cam.z + Math.cos(cam.az * rad) * c);
      camera.lookAt(cam.x, cam.y, cam.z);
      camera.setViewOffset(w, h, (ins.right - ins.left) / 2, (ins.bottom - ins.top) / 2, w, h);
      camera.updateMatrixWorld();
    },
    show(dt) {
      for (const p of puffs) { if (p.t >= p.life) { p.s.visible = false; continue; } p.t += dt; const k = p.t / p.life; p.s.position.y += p.up * dt; p.s.scale.setScalar(p.size * (0.6 + k * p.grow)); p.s.material.opacity = p.a * Math.sin(Math.min(1, k * 1.05) * Math.PI); }
      S.render(dt);
    },
    destroy() { pm.dispose(); scene.environment?.dispose(); destroy(); },
  });
}

/** Peshlavha: neon sotib olinsa — yonib turadi. */
export function signboard(text, { w = 5.4, neon = false, gold = false, tint = ["#1f5a8a", "#dff1ff"], glow = "#ff3f7a" } = {}) {
  const map = tex(1024, 170, (g) => {
    if (!neon) { g.fillStyle = gold ? "#b98718" : tint[0]; g.beginPath(); g.roundRect(8, 10, 1008, 150, 30); g.fill(); g.strokeStyle = gold ? "#ffe9a8" : tint[1]; g.lineWidth = 7; g.stroke(); }
    g.font = "800 92px Manrope,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    if (neon) { g.shadowColor = glow; g.shadowBlur = 34; g.strokeStyle = glow; g.lineWidth = 10; g.strokeText(text, 512, 90, 940); g.shadowBlur = 0; }
    g.fillStyle = neon ? "#fff4f8" : tint[1]; g.fillText(text, 512, 90, 940);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.166), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
}

/** Do'kondan olingan zal jihozlari: divan, samovar, musiqa apparati. at: { sofa: [x, y, z, burilish], tea: [...], music: [...] } */
export function cozy(S, up, at, parent = S.scene) {
  const live = [], set = (m, [x, y, z, r = 0, s = 1]) => { m.position.set(x, y, z); m.rotation.y = r; m.scale.setScalar(s); return m; };
  if (up.sofa) set(S.add(fuse([[put(box(2.6, 0.5, 1, 0.18), 0, 0.35, 0), "#2f6f9f"], [put(box(2.6, 0.95, 0.4, 0.18), 0, 0.72, -0.42), "#3b82b5"], [put(box(0.42, 0.85, 1.05, 0.18), -1.3, 0.5, 0), "#3b82b5"], [put(box(0.42, 0.85, 1.05, 0.18), 1.3, 0.5, 0), "#3b82b5"], ...(up.sofa > 1 ? [-0.6, 0.6].map((x) => [put(box(0.6, 0.55, 0.24, 0.1), x, 0.85, -0.12, -0.25, 0, 0.25), "#ffd23f"]) : [])]), VC(), parent), at.sofa);
  if (up.tea) {
    const g = new THREE.Group(); parent.add(g);
    S.add(fuse([[put(box(0.9, 0.7, 0.6, 0.06), 0, 0.35, 0), "#7a4a28"]]), VC(), g);
    S.add(fuse([[put(lathe([[0.001, 0], [0.2, 0], [0.14, 0.08], [0.28, 0.3], [0.3, 0.5], [0.2, 0.66], [0.1, 0.7], [0.12, 0.78], [0.001, 0.8]]), 0, 0.7, 0), "#ffc94a"], [put(cyl(0.03, 0.03, 0.2, 8), 0, 1.0, 0.32, 1.2), "#ffe08a"], [put(ball(0.13), 0, 1.58, 0), "#e94f64"], [put(new THREE.TorusGeometry(0.1, 0.022, 6, 14), 0.31, 1.15, 0), "#5a3419"], [put(new THREE.TorusGeometry(0.1, 0.022, 6, 14), -0.31, 1.15, 0), "#5a3419"]]), VC({ metalness: 0.75, roughness: 0.25 }), g);
    set(g, at.tea);
    live.push((dt) => { if (Math.random() < dt * 1.6) S.puff(at.tea[0], at.tea[1] + 1.75 * (at.tea[4] || 1), at.tea[2], { size: 0.22, a: 0.3, up: 0.5, spread: 0.06 }); });
  }
  if (up.music) {
    const j = new THREE.Group(); parent.add(j);
    S.add(fuse([[put(box(1.1, 1.7, 0.6, 0.2), 0, 0.85, 0), "#7a2f8f"], [put(box(0.85, 0.5, 0.08, 0.04), 0, 0.45, 0.3), "#2a1230"], [put(new THREE.TorusGeometry(0.4, 0.06, 8, 24, Math.PI), 0, 1.2, 0.3), "#ffd23f"], [put(cyl(0.27, 0.27, 0.05), 0, 1.08, 0.3, Math.PI / 2), "#17171c"], [put(cyl(0.09, 0.09, 0.06), 0, 1.08, 0.31, Math.PI / 2), "#e5333f"]]), VC({ roughness: 0.3 }), j);
    set(j, at.music);
    live.push((dt, t) => (j.scale.y = (at.music[4] || 1) * (1 + Math.max(0, Math.sin(t * 9)) * 0.025)));
  }
  return (dt, t) => live.forEach((f) => f(dt, t));
}

/** Buyumlar rasmi (chek va do'kon uchun): list = [[kalit, mesh], ...] → { kalit: rasm manzili }. r — yarim eni, from — qayerdan qaraladi. */
export function snaps(S, list, { w = 72, h = 72, r = 0.5, from = [0.7, 1.1, 2], y = 0 } = {}) {
  const { renderer } = S, cv = document.createElement("canvas"), g = cv.getContext("2d"), sc = new THREE.Scene(), cm = new THREE.OrthographicCamera(-r, r, (r * h) / w, (-r * h) / w, 0.1, 20), l = new THREE.DirectionalLight("#fff", 2.6), out = {}, pr = renderer.getPixelRatio(), [W, H] = S.size();
  cv.width = w; cv.height = h; l.position.set(-1, 4, 3); sc.add(l, new THREE.HemisphereLight("#fff", "#a87", 1.8)); cm.position.set(from[0], from[1] + y, from[2]); cm.lookAt(0, y, 0);
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  for (const [k, x] of list) { sc.add(x); renderer.render(sc, cm); g.clearRect(0, 0, w, h); g.drawImage(renderer.domElement, 0, 0, w, h); out[k] = cv.toDataURL(); sc.remove(x); }
  renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
  return out;
}

/** Mushuk: yaroqsiz ovqatni jon deb yeydi. want = 1 — peshtaxta chetidan bosh ko'taradi, hop = 1 — sakraydi. */
export function cat(S, fur, dark) {
  const g = Object.assign(new THREE.Group(), { up: 0, want: 0, hop: 0 });
  S.scene.add(g);
  S.add(fuse([[put(ball(0.34, 22, 16), 0, 0, 0, 0, 0, 0, 1.08, 0.92, 0.9), fur], [put(ball(0.36, 20, 14), 0, -0.42, 0.1, 0, 0, 0, 1.1, 1, 0.9), fur], ...[-1, 1].flatMap((q) => [[put(new THREE.ConeGeometry(0.13, 0.22, 4), q * 0.21, 0.32, -0.02, 0, 0.785, q * -0.2), fur], [put(new THREE.ConeGeometry(0.07, 0.13, 4), q * 0.205, 0.31, 0.045, 0, 0.785, q * -0.2), "#ff9fae"], [put(ball(0.075, 12, 9), q * 0.13, 0.05, 0.27, 0, 0, 0, 0.9, 1.1, 0.5), "#f6ffb8"], [put(ball(0.04, 10, 8), q * 0.13, 0.05, 0.305, 0, 0, 0, 0.6, 1.3, 0.5), "#17130f"], [put(ball(0.09, 12, 8), q * 0.06, -0.09, 0.28, 0, 0, 0, 1, 0.8, 0.7), "#fff3e2"], [put(ball(0.1, 12, 9), q * 0.26, -0.3, -0.3, 0, 0, 0, 0.9, 0.7, 1.3), "#fff3e2"], [put(box(0.05, 0.03, 0.16, 0.01), q * 0.3, 0.06, 0.02, 0, 0, q * 0.3), dark]]), [put(ball(0.035, 10, 8), 0, -0.04, 0.345), "#e5566a"], [put(box(0.045, 0.03, 0.2, 0.01), 0, 0.29, 0.06, 0.4), dark], [put(box(0.045, 0.03, 0.2, 0.01), 0.09, 0.27, 0.06, 0.4), dark], [put(box(0.045, 0.03, 0.2, 0.01), -0.09, 0.27, 0.06, 0.4), dark]]), VC({ roughness: 0.85 }), g);
  g.update = (dt, t) => { g.hop = Math.max(0, g.hop - dt * 1.4); g.up += (g.want - g.up) * Math.min(1, dt * 9); g.visible = g.up > 0.02; g.rotation.set(-0.45, 0.15, Math.sin(t * 2.1) * 0.05); };
  return g;
}

/** Masalliq idishlari, 5 tadan ko'p bo'lsa — ikki qator. list: [{ k, tint?: [cheti, tubi], fill(eni) → { geo, mat, s, at: [[x, y, z], ...], turn? } }] → [{ k, x, z, w, d, up, pile }] */
export function pans(S, parent, list, { z = 1.2, w = 3.98, d = 0.8, R = Math.random } = {}) {
  const n = list.length, c = n > 5 ? Math.ceil(n / 2) : n, tw = w / c, parts = [], h = new THREE.Object3D();
  const out = list.map((q, i) => ({ ...q, x: ((i % c) - (c - 1) / 2) * tw + (i >= c ? ((c - (n - c)) * tw) / 2 : 0), z: z + d / 2 + Math.floor(i / c) * d, w: tw, d, up: 0 }));
  for (const q of out) {
    const a = tw - 0.08, b = d - 0.07, [edge, floor] = q.tint || ["#cbd3dc", "#7d8794"];
    parts.push([put(box(a, 0.03, b, 0.01), q.x, 0.03, q.z), floor], ...[-1, 1].flatMap((e) => [[put(box(a, 0.17, 0.045, 0.02), q.x, 0.085, q.z + e * (b / 2 - 0.02)), edge], [put(box(0.045, 0.17, b, 0.02), q.x + e * (a / 2 - 0.02), 0.085, q.z), edge]]));
    const { geo, mat: m, s, at, turn = 6.28 } = q.fill(tw);
    q.pile = new THREE.InstancedMesh(geo, m, at.length); q.pile.castShadow = q.pile.receiveShadow = true; q.pile.position.set(q.x, 0, q.z);
    at.forEach(([x, y, zz], i) => { h.position.set(x, y, zz); h.rotation.set(0, (R() - 0.5) * turn, 0); h.scale.setScalar(s); h.updateMatrix(); q.pile.setMatrixAt(i, h.matrix); });
    parent.add(q.pile);
  }
  S.add(fuse(parts), VC({ metalness: 0.45, roughness: 0.4 }), parent);
  return out;
}
