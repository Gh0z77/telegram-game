// Shashlikxona sahnasi: hovli, mangal, masalliqlar va six. Go'sht rangi sheyderda: qaysi tomoni cho'g'ga qaragan bo'lsa, o'sha tomoni pishadi.
import { THREE, signboard, cozy, city, wood, brick, tiles, soft, lathe, tex, put, fuse, mat, box, cyl, ball, VC, FLAME, NOISE } from "./craft-3d.js";
import { rng, avg } from "./craft-sim.js";
import { ITEMS, SECT, MAX } from "./kabob-sim.js";

export const GRILL = { y: 0.55, z: -1.3, d: 1.8, w: 3.9 }, COUNTER = { y: 0.57, z: -3.05 }, SEATS = [-1.38, 0, 1.38], HALL = 0.52;
const FOOD = 1.9, PI = Math.PI, WIDE = { lula: 0.4, piyoz: 0.29, bulgor: 0.28 }, wide = (k) => WIDE[k] || 0.35;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ───────────── masalliq bo'laklari (six o'qi — x) ─────────────
/** Yuzasini g'adir-budur qiladi va ikki xil rang beradi: xomi (color) va pishgani (aDone). */
function flesh(parts, [raw, done], seed, amp = 0, marb = 0) {
  const g = fuse(parts), p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), c = g.attributes.color, d = new THREE.Color(done), q = new THREE.Color(), base = new THREE.Color(raw), wave = (x, y, z) => Math.sin(x * 17 + seed * 3) * Math.sin(y * 13 + seed) * Math.cos(z * 15 - seed) + 0.5 * Math.sin(x * 31 + y * 27 - seed + z * 23);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = wave(x, y, z), L = Math.hypot(y, z) || 1;
    if (amp) p.setXYZ(i, x * (1 + w * amp * 0.5), y * (1 + (w * amp) / L * 0.3), z * (1 + (w * amp) / L * 0.3));
    q.fromBufferAttribute(c, i).multiplyScalar(1 + w * 0.1);
    if (marb) q.lerp(new THREE.Color("#ffd9cf"), Math.max(0, Math.sin(y * 40 + x * 25 + Math.sin(z * 30 + seed) * 2) - 0.72) * 2.6 * marb); // yog' tomirlari
    q.toArray(c.array, i * 3);
    q.fromBufferAttribute(c, i).sub(base).multiplyScalar(0.35).add(d); q.r = Math.max(0, q.r); q.g = Math.max(0, q.g); q.b = Math.max(0, q.b); q.toArray(a, i * 3);
  }
  g.setAttribute("aDone", new THREE.BufferAttribute(a, 3));
  g.computeVertexNormals();
  return g;
}
const SHAPE = {
  gosht: (c) => [[put(box(0.33, 0.4, 0.38, 0.09), 0, 0, 0, 0.3), c]],
  dumba: (c) => [[put(box(0.3, 0.33, 0.33, 0.1), 0, 0, 0, 0.8), c]],
  tovuq: (c) => [[put(ball(0.2, 16, 12), 0, 0.01, 0, 0, 0, 0, 0.88, 1.02, 0.94), c], [put(ball(0.13, 12, 9), 0.03, -0.1, 0.09), c]],
  piyoz: (c) => [[put(cyl(0.2, 0.19, 0.055, 22), -0.085, 0, 0, 0, 0, PI / 2), "#f7eef6"], [put(cyl(0.21, 0.205, 0.05, 22), -0.025, 0.006, 0, 0, 0, PI / 2), c], [put(cyl(0.195, 0.2, 0.05, 22), 0.035, -0.006, 0.005, 0, 0, PI / 2), "#f2e2ef"], [put(cyl(0.16, 0.185, 0.045, 22), 0.09, 0, 0, 0, 0, PI / 2), "#a4508f"]],
  pomidor: (c) => [[put(ball(0.205, 20, 14), 0, 0, 0, 0, 0, 0, 0.84, 1, 1), c], [put(cyl(0.05, 0.03, 0.03, 8), 0.165, 0, 0, 0, 0, PI / 2), "#5f8f2a"]],
  bulgor: (c) => [[put(box(0.075, 0.4, 0.36, 0.035), -0.055, 0.01, 0, 0.35, 0.12), c], [put(box(0.075, 0.36, 0.38, 0.035), 0.055, -0.01, 0, -0.3, -0.1), "#4fbf3f"]],
  qoziqorin: (c) => [[put(new THREE.SphereGeometry(0.21, 20, 10, 0, 6.2832, 0, PI / 2), 0, 0, 0, 0, 0, PI / 2, 1, 0.85, 1), c], [put(cyl(0.21, 0.19, 0.03, 20), 0.01, 0, 0, 0, 0, PI / 2), "#cdb091"], [put(cyl(0.085, 0.1, 0.17, 14), 0.09, 0, 0, 0, 0, PI / 2), "#f6ecdc"]],
  lula: (c) => [[lathe(Array.from({ length: 19 }, (_, i) => { const k = i / 18; return [Math.max(0.001, 0.165 * Math.sqrt(Math.max(0, 1 - (Math.abs(k * 2 - 1) ** 6))) * (1 + Math.cos(k * 19) * 0.07)), (k - 0.5) * 0.4]; }), 20).rotateZ(-PI / 2), c]],
};
const made = {};
const piece = (k, i) => { const it = ITEMS[k], v = i % 2; return (made[k + v] ||= flesh(SHAPE[k](it.raw).map(([g, c]) => [v ? g.rotateX(1.3) : g, c]), [it.raw, it.done], v * 7 + k.length, k === "lula" ? 0.02 : it.meat ? 0.05 : 0.008, it.marb || 0)); };

/** Pishadigan material: uCook — 8 bo'lakning pishgani, uSalt — tuz donalari. */
function meat(u) {
  const m = VC({ roughness: 0.4 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aDone; varying vec3 vDone, vL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvDone = aDone; vL = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      uniform float uCook[${SECT}], uSalt, uSeed; varying vec3 vDone, vL; float gCook; ${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      { float a = mod(atan(vL.y, vL.z) / 6.2831853 * ${SECT}. + ${SECT}., ${SECT}.), i = floor(a); gCook = mix(uCook[int(i) % ${SECT}], uCook[(int(i) + 1) % ${SECT}], smoothstep(0., 1., a - i));
        float n = fb(vL * 11. + uSeed) - .5, k = gCook + n * .4 * smoothstep(0., .3, gCook);
        diffuseColor.rgb = mix(diffuseColor.rgb, vDone, smoothstep(.12, .9, k));
        float ch = smoothstep(.72, 1.25, k + n * 1.1) * .55 + smoothstep(1.2, 1.7, k);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.028, .02, .016), clamp(ch, 0., .97));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), step(1. - uSalt * .085, h31(floor(vL * 62.) + 3.)) * .92); }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .2, smoothstep(.45, .95, gCook)), .95, smoothstep(1.25, 1.65, gCook));");
  };
  m.customProgramCacheKey = () => "kabob";
  return m;
}
const RAW = () => ({ uCook: { value: new Float32Array(SECT) }, uSalt: { value: 0 }, uSeed: { value: 3 } });

// ───────────── six ─────────────
const steel = () => fuse([[put(box(2.35, 0.022, 0.07, 0.01), 0.02, 0, 0), "#cfd6de"], [put(new THREE.ConeGeometry(0.04, 0.2, 6), 1.28, 0, 0, 0, 0, -PI / 2, 1, 1, 0.5), "#e6ebf1"], [put(cyl(0.055, 0.055, 0.42, 14), -1.36, 0, 0, 0, 0, PI / 2), "#7a4523"], [put(cyl(0.062, 0.062, 0.05, 14), -1.14, 0, 0, 0, 0, PI / 2), "#d9a13b"], [put(cyl(0.062, 0.062, 0.05, 14), -1.58, 0, 0, 0, 0, PI / 2), "#d9a13b"], [put(new THREE.TorusGeometry(0.06, 0.016, 6, 14), -1.67, 0, 0, PI / 2), "#cfd6de"]]);
let rod = null;
const tip = V(1.42, 0, 0);
export class Six {
  constructor(parent) {
    this.root = new THREE.Group(); this.spin = new THREE.Group(); this.root.add(this.spin); parent.add(this.root);
    this.items = []; this.parts = []; this.cook = new Float32Array(SECT); this.salt = 0; this.rot = 0; this.place = "board";
    this.u = { ...RAW(), uCook: { value: this.cook }, uSeed: { value: Math.random() * 40 } }; this.mat = meat(this.u);
    this.rod = new THREE.Mesh((rod ||= steel()), (Six.metal ||= VC({ metalness: 0.7, roughness: 0.28 }))); this.rod.castShadow = true; this.spin.add(this.rod);
  }
  get mean() { return avg([...this.cook]); }
  get low() { return Math.min(...this.cook); }
  get high() { return Math.max(...this.cook); }
  /** Cho'g'ga qarab turgan bo'lak. */
  get down() { return ((Math.round(((this.rot - PI / 2) / (2 * PI)) * SECT) % SECT) + SECT) % SECT; }
  get ready() { return this.items.length > 0 && this.mean > 0.9 && this.low > 0.66; }
  /** from — bo'lak qo'ldan qo'yib yuborilgan joy (six o'lchovida): u yerdan six uchiga borib, ichkariga suriladi. */
  add(k, from) {
    if (this.items.length >= MAX) return false;
    const m = new THREE.Mesh(piece(k, this.items.length), this.mat);
    m.castShadow = m.receiveShadow = true;
    m.x = this.parts.reduce((a, p) => a + wide(p.k), -FOOD / 2) + wide(k) / 2; m.k = k; m.t = 0; m.from = from || V(1.5, 0, 0); m.position.copy(m.from);
    this.items.push(k); this.parts.push(m); this.spin.add(m);
    return true;
  }
  update(dt) {
    this.spin.rotation.x += (this.rot - this.spin.rotation.x) * Math.min(1, dt * 22);
    this.u.uSalt.value = this.salt;
    for (const p of this.parts) if (p.t < 1) { p.t = Math.min(1, p.t + dt * 4.4); const a = Math.min(1, p.t / 0.4), b = Math.max(0, (p.t - 0.4) / 0.6), q = Math.max(0, Math.sin((b - 0.55) * 7)) * 0.2 * (b > 0.55 ? 1 : 0); p.position.copy(p.from).lerp(tip, a * (2 - a)); p.position.x += (p.x - tip.x) * b * b; p.scale.set(1 - q, 1 + q * 0.6, 1 + q * 0.6); }
  }
  dispose() { this.root.removeFromParent(); this.mat.dispose(); }
}

/** Masalliq rasmi: mijoz chekida ko'rinadi. */
export function pictures(S, list) {
  const { renderer } = S, cv = document.createElement("canvas"), g = cv.getContext("2d"), sc = new THREE.Scene(), cm = new THREE.OrthographicCamera(-0.27, 0.27, 0.27, -0.27, 0.1, 9), l = new THREE.DirectionalLight("#fff", 2.6), out = {}, pr = renderer.getPixelRatio(), [w, h] = S.size(), m = meat(RAW());
  cv.width = cv.height = 72; l.position.set(-1, 4, 3); sc.add(l, new THREE.HemisphereLight("#fff", "#a87", 1.8)); cm.position.set(0.7, 1.1, 2); cm.lookAt(0, 0, 0);
  renderer.setPixelRatio(1); renderer.setSize(72, 72, false);
  for (const k of list) { const x = new THREE.Mesh(piece(k, 0), m); sc.add(x); renderer.render(sc, cm); g.clearRect(0, 0, 72, 72); g.drawImage(renderer.domElement, 0, 0, 72, 72); out[k] = cv.toDataURL(); sc.remove(x); }
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false); m.dispose();
  return out;
}

// ───────────── hovli ─────────────
/** o: { up, sign, slots, items } → { hall, prep, trays, board, coals(heat), flames, shaker, fan, bottle, cat, slotX(i), update(dt, t, heat) } */
export function yard(S, o) {
  const { scene, add } = S, { up, slots } = o, gold = !!up.gold, live = [], R = rng(5), rnd = (a, b) => a + R() * (b - a), iron = gold ? "#e0a92e" : "#34373e";
  S.light.position.set(-3.6, 9, 5.5); S.light.color.set("#ffdfb8");
  const sky = scene.children.find((x) => x.isHemisphereLight); sky.color.set("#ffe6cc"); sky.groundColor.set("#6a4030");
  const flat = (w, h, m, x, y, z, rx = 0) => { const p = add(new THREE.PlaneGeometry(w, h), m, scene, false); p.position.set(x, y, z); p.rotation.x = rx; return p; };
  flat(27, 14, new THREE.MeshBasicMaterial({ map: city(), toneMapped: false }), 0, 3.6, -14);
  flat(40, 12, mat({ map: tiles(4, "#a5694c", "#93593f", "#5a3626", [7, 2]), roughness: 0.8 }), 0, -0.9, -9.4, -PI / 2);
  flat(40, 9, mat({ map: wood("#94603a", "40,18,6", 8, [5, 1]), roughness: 0.6 }), 0, 0, 1.75, -PI / 2);
  // peshtaxta: g'isht va yog'och
  add(new THREE.BoxGeometry(40, 1.4, 0.6), mat({ map: brick([26, 1]), roughness: 0.9 })).position.set(0, -0.2, COUNTER.z);
  add(new THREE.BoxGeometry(40, 0.09, 0.84), mat({ map: wood(gold ? "#f0b93a" : "#6f4224", "30,14,4", 3, [8, 1]), roughness: gold ? 0.25 : 0.45, metalness: gold ? 0.3 : 0 })).position.set(0, COUNTER.y - 0.045, COUNTER.z);

  // ayvon ustunlari, daraxtlar va chiroqlar
  const beam = gold ? "#d9a13b" : "#5a3419", props = [];
  for (const x of [-3.5, 3.5]) props.push([put(box(0.24, 5.4, 0.24, 0.04), x, 1.8, -6), beam], [put(box(0.46, 0.2, 0.46, 0.05), x, 4.45, -6), "#d9a13b"], [put(box(0.46, 0.5, 0.46, 0.06), x, -0.6, -6), "#d9a13b"]);
  props.push([put(box(7.8, 0.26, 0.3, 0.05), 0, 4.65, -6), beam]);
  for (const [x, z, s] of [[-6.6, -9, 1.2], [6.8, -8.6, 1.3], [-9.6, -7, 1], [10, -7.2, 1.05]]) { props.push([put(cyl(0.2 * s, 0.34 * s, 4 * s, 9), x, s, z), "#4a2f1e"]); for (let i = 0; i < 9; i++) props.push([put(new THREE.IcosahedronGeometry(rnd(0.7, 1.15) * s, 1), x + rnd(-1.2, 1.2) * s, 3.3 * s + rnd(-0.5, 1.2) * s, z + rnd(-0.7, 0.7), rnd(0, 3)), ["#3f7a3a", "#4f8f3e", "#2f6636"][i % 3]]); }
  // keng ekranda ko'rinadigan stol ustidagi narsalar: o'tin, tarvuz, choynak va non
  for (let i = 0; i < 9; i++) props.push([put(cyl(0.13, 0.13, 1, 10), -3.9 + (i % 3) * 0.28 + (Math.floor(i / 3) % 2) * 0.13, 0.14 + Math.floor(i / 3) * 0.24, -1.5, PI / 2, 0, rnd(-0.06, 0.06)), i % 2 ? "#7a4a28" : "#8f5a33"], [put(cyl(0.1, 0.1, 1.01, 10), -3.9 + (i % 3) * 0.28 + (Math.floor(i / 3) % 2) * 0.13, 0.14 + Math.floor(i / 3) * 0.24, -1.5, PI / 2), "#d9a765"]);
  const right = [];
  right.push([put(ball(0.55), 3.7, 0.5, -1.5, 0, 0, 0.3, 1, 0.92, 1), "#2f7d3a"], [put(new THREE.SphereGeometry(0.42, 22, 10, 0, PI), 3.2, 0.06, -0.35, -PI / 2, 0, 0, 1, 1, 0.5), "#e8364a"], [put(new THREE.TorusGeometry(0.42, 0.05, 8, 24, PI), 3.2, 0.08, -0.35, -PI / 2), "#2f7d3a"]);
  for (let i = 0; i < 3; i++) props.push([put(cyl(0.52, 0.52, 0.13, 26), -3.5, 0.07 + i * 0.14, 0.6, 0, i), "#d99a45"], [put(new THREE.TorusGeometry(0.42, 0.1, 8, 26), -3.5, 0.13 + i * 0.14, 0.6, PI / 2), "#e8b463"]);
  right.push([put(ball(0.3, 20, 14), 3.6, 0.28, 0.9, 0, 0, 0, 1.1, 0.9, 1.1), "#1f6fb8"], [put(cyl(0.05, 0.09, 0.34, 10), 3.98, 0.4, 0.9, 0, 0, -0.8), "#1f6fb8"], [put(ball(0.09, 12, 8), 3.6, 0.6, 0.9), "#f4f7fa"], [put(new THREE.TorusGeometry(0.15, 0.03, 8, 16), 3.24, 0.32, 0.9), "#f4f7fa"], [put(lathe([[0.001, 0.01], [0.09, 0], [0.12, 0.06], [0.19, 0.17]], 18), 3.1, 0, 1.4), "#f4f7fa"], [put(lathe([[0.001, 0.01], [0.09, 0], [0.12, 0.06], [0.19, 0.17]], 18), 3.6, 0, 1.6), "#f4f7fa"]);
  const stuff = VC({ roughness: 0.75, side: THREE.DoubleSide }), melon = add(fuse(right), stuff); add(fuse(props), stuff);
  const dots = []; for (const [y, z, sag] of [[4.5, -5.8, 0.75], [4.4, -5.2, 1]]) for (let i = 0; i <= 12; i++) { const k = i / 12; dots.push([(k - 0.5) * 7.4, y - Math.sin(k * PI) * sag, z]); }
  add(fuse(dots.map(([x, y, z], i) => [put(ball(0.055, 8, 6), x, y, z), ["#ffd98a", "#ffb35c", "#fff0c4"][i % 3]])), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), scene, false);
  const halo = new THREE.Points(new THREE.BufferGeometry().setFromPoints(dots.map((p) => V(...p))), new THREE.PointsMaterial({ map: soft(), size: 0.75, color: "#ff9a3f", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(halo);
  live.push((dt, t) => (halo.material.opacity = 0.75 + Math.sin(t * 2.3) * 0.12));
  const s = signboard(o.sign, { w: 5.2, neon: !!up.neon, gold, tint: ["#7a2a16", "#ffe2b0"], glow: "#ff6a2f" }); s.position.set(0, 3.62, -5.75); scene.add(s);
  live.push(cozy(S, up, { sofa: [-1.9, -0.9, -6.6, 0.35, 1.05], tea: [2.6, -0.9, -6.4, -0.2, 1.1], music: [0.5, -0.9, -7.2, 0, 1.1] }));

  // ───── mangal ─────
  const { y, z, d, w } = GRILL, top = y - 0.05, x2 = w / 2 + 0.08, z2 = d / 2 + 0.06, wall = [];
  for (const q of [-1, 1]) wall.push([put(box(w + 0.3, top, 0.08, 0.02), 0, top / 2, z + q * z2), iron], [put(box(0.08, top, d + 0.1, 0.02), q * x2, top / 2, z), iron], [put(box(w + 0.36, 0.05, 0.14, 0.02), 0, top, z + q * z2), gold ? "#ffe08a" : "#5b606b"], [put(box(0.14, 0.05, d + 0.2, 0.02), q * x2, top, z), gold ? "#ffe08a" : "#5b606b"], [put(new THREE.TorusGeometry(0.16, 0.035, 8, 18, PI), q * (x2 + 0.05), top - 0.14, z, 0, PI / 2, q * -PI / 2), "#c98a3a"]);
  add(fuse(wall), VC({ metalness: 0.55, roughness: 0.42 }));
  const holes = add(fuse(Array.from({ length: 11 }, (_, i) => [put(new THREE.CircleGeometry(0.045, 12), (i - 5) * 0.33, 0.17, z + z2 + 0.045), "#ffffff"])), new THREE.MeshBasicMaterial({ color: "#ff6a1f", toneMapped: false }), scene, false);
  const u = { uHeat: { value: 0.5 }, uT: { value: 0 } }, glowing = VC({ roughness: 1 });
  glowing.onBeforeCompile = (q) => {
    Object.assign(q.uniforms, u);
    q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = position;");
    q.fragmentShader = q.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform float uHeat, uT; ${NOISE}`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      { float g = fb(vW * vec3(3.4, 5., 3.4) + vec3(0., uT * .22, uT * .05)), c = fb(vW * 15.), e = clamp(uHeat * (.1 + g * 1.45) - .3 - smoothstep(.45, .62, c) * .5, 0., 1.05) * (.86 + .14 * sin(uT * 8. + vW.x * 11. + vW.z * 7.));
        totalEmissiveRadiance += mix(vec3(.7, .02, .0), vec3(1., .2, .008), smoothstep(.12, .9, e)) * e * 1.35; }`);
  };
  add(fuse(Array.from({ length: 230 }, (_, i) => [put(new THREE.IcosahedronGeometry(rnd(0.08, 0.15), 0), rnd(-w / 2, w / 2), rnd(0.1, 0.24), z + rnd(-d / 2, d / 2), rnd(0, 6), rnd(0, 6), 0, 1, 0.8, 1), i % 3 ? "#1b1614" : "#2b2421"])), glowing, scene, false);
  flat(w, d, mat({ color: "#1c1715", roughness: 1 }), 0, 0.1, z, -PI / 2);
  const lamp = new THREE.PointLight("#ff6a24", 6, 6, 1.6); lamp.position.set(0, 0.95, z); scene.add(lamp);
  const slotX = (i) => (i - (slots - 1) / 2) * ((w - 0.35) / slots);
  const hint = Array.from({ length: slots }, (_, i) => { const p = flat(Math.min(0.6, (w - 0.4) / slots - 0.08), d + 0.2, new THREE.MeshBasicMaterial({ color: "#fff2c4", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), slotX(i), y + 0.02, z, -PI / 2); return p; });
  const flames = Array.from({ length: slots }, (_, i) => { const m = new THREE.ShaderMaterial({ ...FLAME, uniforms: { t: { value: 0 }, s: { value: i * 3.7 }, k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), f = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.9), m); f.position.set(slotX(i), 0.95, z + 0.15); f.visible = false; scene.add(f); return f; });

  // ───── ish joyi: taxta, tuzdon, yelpig'ich, masalliqlar (yotiq ekranda mangal yoniga suriladi) ─────
  const prep = new THREE.Group(); scene.add(prep);
  const board = { x: -0.42, z: 0.58 };
  add(fuse([[put(box(3.25, 0.09, 0.78, 0.04), board.x, 0.045, board.z), "#c99a5e"], [put(box(3.05, 0.02, 0.62, 0.01), board.x, 0.092, board.z), "#dcb27a"], [put(cyl(0.05, 0.05, 0.03, 12), board.x + 1.5, 0.095, board.z), "#8a5a30"]]), VC({ roughness: 0.65 }), prep);
  const n = o.items.length, cols = n <= 4 ? n : Math.ceil(n / 2), tw = 4.05 / cols, td = n <= 4 ? 0.98 : 0.68, pan = [];
  const trays = o.items.map((k, i) => ({ k, x: ((i % cols) - (cols - 1) / 2) * tw + (n > 4 && i >= cols ? ((cols - (n - cols)) * tw) / 2 : 0), z: 1.12 + td / 2 + Math.floor(i / cols) * td, w: tw, d: td, up: 0 }));
  for (const q of trays) { const a = q.w - 0.1, b = q.d - 0.08; pan.push([put(box(a, 0.03, b, 0.01), q.x, 0.03, q.z), "#7d8794"], ...[-1, 1].flatMap((c) => [[put(box(a, 0.17, 0.045, 0.02), q.x, 0.085, q.z + c * (b / 2 - 0.02)), "#cbd3dc"], [put(box(0.045, 0.17, b, 0.02), q.x + c * (a / 2 - 0.02), 0.085, q.z), "#cbd3dc"]])); }
  add(fuse(pan), VC({ metalness: 0.7, roughness: 0.32 }), prep);
  const rawMat = meat(RAW()), h = new THREE.Object3D();
  for (const q of trays) {
    const nx = Math.max(2, Math.floor((q.w - 0.2) / 0.36)), nz = Math.max(1, Math.floor((q.d - 0.16) / 0.33)), list = [];
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) list.push([(a - (nx - 1) / 2) * 0.36, 0.2, (b - (nz - 1) / 2) * 0.34]);
    for (let a = 0; a < nx - 1; a++) for (let b = 0; b < Math.max(1, nz - 1); b++) list.push([(a - (nx - 2) / 2) * 0.36, 0.4, (b - (Math.max(1, nz - 1) - 1) / 2) * 0.34]);
    q.pile = new THREE.InstancedMesh(piece(q.k, 0), rawMat, list.length); q.pile.castShadow = q.pile.receiveShadow = true; q.pile.position.set(q.x, 0, q.z);
    list.forEach(([x, yy, zz], i) => { h.position.set(x + rnd(-0.03, 0.03), yy, zz + rnd(-0.03, 0.03)); h.rotation.set(rnd(-0.4, 0.4), rnd(0, 6.28), rnd(-0.4, 0.4)); h.scale.setScalar(0.94); h.updateMatrix(); q.pile.setMatrixAt(i, h.matrix); });
    prep.add(q.pile);
  }
  const thing = (parts, m, x, zz) => { const g = new THREE.Group(); add(fuse(parts), m, g); prep.add(g); return Object.assign(g, { home: V(x, 0, zz) }); };
  const shaker = thing([[put(cyl(0.13, 0.17, 0.36, 20), 0, 0.18, 0), "#f4f7fa"], [put(cyl(0.135, 0.155, 0.1, 20), 0, 0.16, 0), "#2a7fd6"], [put(new THREE.SphereGeometry(0.135, 20, 10, 0, 6.2832, 0, PI / 2), 0, 0.36, 0), "#c3ccd6"], ...[[0, 0], [0.05, 0.03], [-0.05, 0.03], [0, -0.055]].map(([a, b]) => [put(cyl(0.012, 0.012, 0.02, 6), a, 0.485, b), "#2b2f36"])], VC({ roughness: 0.3, metalness: 0.25 }), 1.5, 0.34);
  const weave = tex(128, 128, (g) => { g.fillStyle = "#e3bd76"; g.fillRect(0, 0, 128, 128); for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { g.fillStyle = (a + b) % 2 ? "#c9964a" : "#f0d39a"; g.fillRect(a * 16 + 1, b * 16 + 1, 14, 14); } g.strokeStyle = "#b5341c"; g.lineWidth = 9; g.strokeRect(4, 4, 120, 120); });
  const fan = new THREE.Group(); prep.add(fan); fan.home = V(1.6, 0.06, 0.86);
  add(box(0.62, 0.035, 0.52, 0.015), mat({ map: weave, roughness: 0.9 }), fan).position.set(-0.05, 0, 0);
  add(fuse([[put(cyl(0.035, 0.045, 0.5, 10), 0.47, 0, 0, 0, 0, PI / 2), "#7a4523"], [put(box(0.06, 0.05, 0.56, 0.02), 0.25, 0, 0), "#7a4523"]]), VC(), fan);
  const bottle = thing([[put(cyl(0.12, 0.13, 0.42, 18), 0, 0.21, 0), "#4db4ff"], [put(cyl(0.05, 0.12, 0.12, 14), 0, 0.48, 0), "#4db4ff"], [put(cyl(0.05, 0.05, 0.08, 12), 0, 0.57, 0), "#ffffff"], [put(cyl(0.126, 0.13, 0.15, 18), 0, 0.2, 0), "#ffffff"]], VC({ roughness: 0.15 }), 0, 0);
  bottle.visible = false; scene.add(bottle);
  // mushuk: adashib pishirilgan yoki kuygan sixni jon deb yeydi
  const cat = new THREE.Group(), fur = "#f09a3e", dark = "#c96f1f"; scene.add(cat);
  add(fuse([[put(ball(0.34, 22, 16), 0, 0, 0, 0, 0, 0, 1.08, 0.92, 0.9), fur], [put(ball(0.36, 20, 14), 0, -0.42, 0.1, 0, 0, 0, 1.1, 1, 0.9), fur], ...[-1, 1].flatMap((q) => [[put(new THREE.ConeGeometry(0.13, 0.22, 4), q * 0.21, 0.32, -0.02, 0, 0.785, q * -0.2), fur], [put(new THREE.ConeGeometry(0.07, 0.13, 4), q * 0.205, 0.31, 0.045, 0, 0.785, q * -0.2), "#ff9fae"], [put(ball(0.075, 12, 9), q * 0.13, 0.05, 0.27, 0, 0, 0, 0.9, 1.1, 0.5), "#f6ffb8"], [put(ball(0.04, 10, 8), q * 0.13, 0.05, 0.305, 0, 0, 0, 0.6, 1.3, 0.5), "#17130f"], [put(ball(0.09, 12, 8), q * 0.06, -0.09, 0.28, 0, 0, 0, 1, 0.8, 0.7), "#fff3e2"], [put(ball(0.1, 12, 9), q * 0.26, -0.3, -0.3, 0, 0, 0, 0.9, 0.7, 1.3), "#fff3e2"], [put(box(0.05, 0.03, 0.16, 0.01), q * 0.3, 0.06, 0.02, 0, 0, q * 0.3), dark]]), [put(ball(0.035, 10, 8), 0, -0.04, 0.345), "#e5566a"], [put(box(0.045, 0.03, 0.2, 0.01), 0, 0.29, 0.06, 0.4), dark], [put(box(0.045, 0.03, 0.2, 0.01), 0.09, 0.27, 0.06, 0.4), dark], [put(box(0.045, 0.03, 0.2, 0.01), -0.09, 0.27, 0.06, 0.4), dark]]), VC({ roughness: 0.85 }), cat);
  cat.up = 0; cat.want = 0; cat.hop = 0;

  const hall = new THREE.Group(); hall.position.set(0, COUNTER.y, -2.55); hall.scale.setScalar(HALL); scene.add(hall);
  return {
    hall, prep, trays, melon, board, flames, hint, shaker, fan, bottle, cat, slotX,
    update(dt, t, heat) {
      u.uHeat.value = heat; u.uT.value = t; lamp.intensity = (1 + heat * 4.5) * (1 + Math.sin(t * 11) * 0.05 + Math.sin(t * 17.3) * 0.04); holes.material.color.setRGB(0.35 + heat * 0.65, 0.08 + heat * 0.36, 0.02 + heat * 0.08);
      for (const f of flames) if (f.visible) { f.material.uniforms.t.value = t; f.quaternion.copy(S.camera.quaternion); }
      cat.hop = Math.max(0, cat.hop - dt * 1.4); cat.up += (cat.want - cat.up) * Math.min(1, dt * 9); cat.visible = cat.up > 0.02; cat.rotation.set(-0.45, 0.15, Math.sin(t * 2.1) * 0.05);
      live.forEach((f) => f(dt, t));
    },
  };
}
