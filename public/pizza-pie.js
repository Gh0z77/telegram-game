// Pitsaning o'zi: xamir (shakli har kadr hisoblanadi), sous va erigan pishloq (shader), sepilgan pishloq, masalliqlar.
import { THREE } from "./kit3.js";
import { tex, put, fuse, mat } from "./pizza-people.js";
import { SEG, N, HALF, BALL, SECT, Dough, Sauce, sprinkle, soften, avg } from "./pizza-sim.js";

export const CAKE = 0.1; // tayyor xamir qalinligi: masalliqlar shu balandlikka tushadi
const TAU = Math.PI * 2, F = [0, 0.15, 0.3, 0.45, 0.6, 0.72, 0.8, 0.84, 0.87, 0.895, 0.92, 0.945, 0.967, 0.985, 1];
export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ───────────── masalliq modellari ─────────────
const top = (g, s) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / s + 0.5, 0.5 - p.getZ(i) / s); return g; }; // rasm tepadan tushadi
const lay = (g) => g.rotateX(-Math.PI / 2);
const paint = (f) => tex(128, 128, (g) => { const dot = (x, y, r, c, ry = r, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, a, 0, 7); g.fill(); }; f(g, dot); });
const MODELS = {
  pep: { r: 0.215, h: 0.03, geo: () => top(new THREE.LatheGeometry([[0.001, -0.02], [0.17, -0.02], [0.21, 0], [0.216, 0.03], [0.2, 0.04], [0.17, 0.024], [0.001, 0.018]].map((p) => new THREE.Vector2(...p)), 28), 0.44),
    map: () => paint((g, dot) => { dot(64, 64, 64, "#8f1d10"); dot(64, 64, 57, "#c1341d"); for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt(i / 34) * 52; dot(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 2 + (i % 3), i % 2 ? "#eda287" : "#8f1d10"); } }) },
  mush: { r: 0.2, h: 0.03, geo: () => { const s = new THREE.Shape(); s.moveTo(-0.055, -0.2); s.lineTo(0.055, -0.2); s.quadraticCurveTo(0.03, -0.1, 0.06, -0.02); s.quadraticCurveTo(0.2, -0.07, 0.215, 0.02); s.quadraticCurveTo(0.19, 0.2, 0, 0.2); s.quadraticCurveTo(-0.19, 0.2, -0.215, 0.02); s.quadraticCurveTo(-0.2, -0.07, -0.06, -0.02); s.quadraticCurveTo(-0.03, -0.1, -0.055, -0.2); return top(put(lay(new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 8 })), 0, -0.018), 0.45); },
    map: () => paint((g, dot) => { g.fillStyle = "#b98d5d"; g.fillRect(0, 0, 128, 128); dot(64, 40, 52, "#f4e8d0", 30); g.fillStyle = "#f7eedb"; g.fillRect(50, 60, 28, 70); g.strokeStyle = "#8a6238"; g.lineWidth = 4; g.beginPath(); g.moveTo(20, 60); g.quadraticCurveTo(64, 76, 108, 60); g.stroke(); }) },
  olive: { r: 0.13, h: 0.04, rough: 0.25, geo: () => fuse([[lay(new THREE.TorusGeometry(0.095, 0.045, 8, 20)), "#2a2230"], [put(lay(new THREE.TorusGeometry(0.07, 0.03, 6, 18)), 0, 0.004), "#5a4a4a"]]) },
  tomato: { r: 0.23, h: 0.03, rough: 0.3, geo: () => top(new THREE.CylinderGeometry(0.225, 0.23, 0.05, 26), 0.47),
    map: () => paint((g, dot) => { dot(64, 64, 64, "#c4210f"); dot(64, 64, 55, "#ee5238"); for (let i = 0; i < 5; i++) { const a = i * 1.257; dot(64 + Math.cos(a) * 31, 64 + Math.sin(a) * 31, 17, "#f9a06f", 11, a + 1.57); for (let k = -1; k < 2; k++) dot(64 + Math.cos(a + k * 0.24) * 32, 64 + Math.sin(a + k * 0.24) * 32, 3.4, "#fff0b0", 2.2, a); } dot(64, 64, 9, "#f7b49a"); }) },
  onion: { r: 0.2, h: 0.02, geo: () => fuse([[0.2, 0.017, "#9a3fae"], [0.17, 0.014, "#f1dcf3"], [0.12, 0.013, "#c98ad6"], [0.09, 0.011, "#f7ecf8"]].map(([r, w, c]) => [lay(new THREE.TorusGeometry(r, w, 6, 26)), c])) },
  pepper: { r: 0.2, h: 0.035, rough: 0.35, geo: () => { const line = (k) => new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * TAU, r = (0.17 + Math.cos(a * 4) * 0.03) * k; return new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r); }), true); return fuse([[put(new THREE.TubeGeometry(line(1), 48, 0.021, 6, true), 0, 0, 0, 0, 0, 0, 1, 1.7, 1), "#2f9a2b"], [put(new THREE.TubeGeometry(line(0.88), 48, 0.014, 5, true), 0, 0.004, 0, 0, 0, 0, 1, 2, 1), "#b9e08a"]]); } },
  corn: { r: 0.13, h: 0.045, rough: 0.35, geo: () => fuse([[0, 0], [0.09, 0.03], [-0.06, 0.08], [-0.07, -0.06], [0.05, -0.09]].map(([x, z], i) => [put(new THREE.SphereGeometry(0.058, 10, 8), x, 0, z, 0, i, 0.3, 1.1, 0.8, 0.85), i % 2 ? "#ffc61a" : "#ffd84a"])) },
  basil: { r: 0.18, h: 0.02, flat: 1, geo: () => { const s = new THREE.Shape(); s.moveTo(0, -0.24); s.bezierCurveTo(0.2, -0.12, 0.17, 0.12, 0, 0.24); s.bezierCurveTo(-0.17, 0.12, -0.2, -0.12, 0, -0.24); const g = lay(new THREE.ShapeGeometry(s, 10)), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.abs(p.getX(i)) * 0.45 - p.getZ(i) ** 2 * 0.9 + 0.02); g.computeVertexNormals(); return top(g, 0.5); },
    map: () => paint((g) => { g.fillStyle = "#2c8a34"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#9fd98a"; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 128); for (let y = 24; y < 116; y += 16) { g.moveTo(64, y); g.lineTo(98, y - 16); g.moveTo(64, y); g.lineTo(30, y - 16); } g.stroke(); }) },
  pine: { r: 0.19, h: 0.04, rough: 0.4, geo: () => { const s = new THREE.Shape(); s.absarc(0, 0, 0.3, 0.95, 2.19, false); s.absarc(0, 0, 0.1, 2.19, 0.95, true); return top(put(lay(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 8 })), 0, -0.025, 0.2), 0.45); },
    map: () => paint((g) => { g.fillStyle = "#ffdf4f"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#e9a91c"; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 13; i++) { const a = 0.9 + i * 0.112; g.moveTo(64 + Math.cos(a) * 20, 120 - Math.sin(a) * 20); g.lineTo(64 + Math.cos(a) * 130, 120 - Math.sin(a) * 130); } g.stroke(); }) },
  qazi: { r: 0.22, h: 0.03, geo: () => top(put(new THREE.CylinderGeometry(0.23, 0.235, 0.045, 26), 0, 0, 0, 0, 0, 0, 1, 1, 0.8), 0.48),
    map: () => paint((g, dot) => { dot(64, 64, 64, "#4d1412"); dot(64, 64, 58, "#f2dfcb", 46); dot(64, 64, 50, "#7a231f", 38); g.strokeStyle = "#f2dfcb"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(34, 58); g.quadraticCurveTo(64, 40, 92, 62); g.moveTo(42, 78); g.quadraticCurveTo(66, 90, 88, 76); g.stroke(); }) },
};
const cache = {};
export const model = (k) => (cache[k] ||= (() => { const m = MODELS[k], map = m.map?.(); return { r: m.r, h: m.h, geo: m.geo(), make: () => mat({ map: map || null, vertexColors: !map, roughness: m.rough ?? 0.6, side: m.flat ? THREE.DoubleSide : THREE.FrontSide }) }; })());

// ───────────── shader: xamir → sous → pishloq → pishish ─────────────
const HEAD = `
uniform sampler2D tS, tC; uniform float uCook[${SECT}], uMelt, uGap, uHot; uniform vec4 uCut[4]; uniform vec2 uBite; uniform float uSeed;
varying vec3 vL, vTx, vTz; varying float vF;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21) + uSeed); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return vn(p) * .55 + vn(p * 2.1 + 3.7) * .3 + vn(p * 4.3 + 9.1) * .15; }
float lift(vec2 q) { float m = texture2D(tC, q).r * uMelt; return texture2D(tS, q).a * (1. - .75 * min(1., m * 2.)) + m * .75; }
`;
const COLOR = `
vec2 P = vL.xz, q = P / ${(HALF * 2).toFixed(1)} + .5;
float dark = 1.;
for (int i = 0; i < 4; i++) { vec4 c = uCut[i]; if (c.x == 0. && c.y == 0.) continue; if (dot(P, vec2(-c.y, c.x)) > c.w) continue; float d = abs(dot(P, c.xy) - c.z); if (uGap > 0. && d < .012 + uGap * .16) discard; dark = min(dark, smoothstep(.008, .05, d)); }
if (uBite.y > 0.) { float d = atan(P.y, P.x) - uBite.x; d = abs(atan(sin(d), cos(d))); if (d < uBite.y) discard; dark = min(dark, smoothstep(0., .05, (d - uBite.y) * length(P))); }
float an = mod(atan(P.y, P.x) / 6.2831853 * ${SECT}. + ${SECT}., ${SECT}.); int i0 = int(floor(an)) % ${SECT};
float cook = mix(uCook[i0], uCook[(i0 + 1) % ${SECT}], fract(an));
float n1 = fbm(P * 2.3), n2 = vn(P * 9.), n3 = vn(P * 31.), rim = smoothstep(.84, .92, vF), c0 = cook + (n1 - .5) * .32 + rim * .1;
vec3 coal = vec3(.012, .009, .008);
vec3 col = mix(vec3(.80, .60, .37), vec3(.66, .29, .065), smoothstep(.2, .92, c0));
col = mix(col, vec3(.26, .08, .016), smoothstep(.98, 1.42, c0));
col *= .93 + .14 * n3 * (1. - rim * .7);
col = mix(col, vec3(.95, .88, .76), smoothstep(.55, .8, vn(P * 5. + 8.)) * .4 * (1. - smoothstep(.1, .5, cook))); // un
col = mix(col, vec3(.10, .035, .012), rim * smoothstep(.58, .8, vn(P * 6.5 + 20.)) * smoothstep(.55, 1.05, cook) * .85); // chetdagi kuygan dog'lar
col = mix(col, coal, smoothstep(1.42, 1.9, c0));
float rough = mix(.92, .7, smoothstep(.3, 1., cook));
vec4 s = texture2D(tS, q);
float amt = s.a * 2., sa = smoothstep(.05, .2, amt + (n2 - .5) * .07);
vec3 sc = s.rgb * (.82 + .3 * n2) * mix(1., .72, smoothstep(.2, 1., cook));
sc = mix(sc, coal, smoothstep(1.4, 1.9, c0));
col = mix(col, sc, sa); rough = mix(rough, mix(.2, .42, smoothstep(0., .8, cook)), sa);
float ch = texture2D(tC, q).r * 1.5, ca = smoothstep(.16, .44, ch - .06 + (n1 - .5) * .5 + (n2 - .5) * .14) * smoothstep(.0, .35, uMelt);
vec3 cc = mix(vec3(.90, .58, .17), vec3(.84, .40, .07), smoothstep(.3, .75, n1));
cc = mix(cc, vec3(.50, .16, .025), smoothstep(.56, .8, vn(P * 5.6 + 2.) * .62 + n2 * .38 + (c0 - 1.) * .5) * smoothstep(.55, 1.05, cook) * .9);
cc = mix(cc, vec3(.2, .06, .015), smoothstep(1.15, 1.5, c0)); cc = mix(cc, coal, smoothstep(1.5, 1.95, c0));
col = mix(col, cc, ca); rough = mix(rough, .3, ca * (1. - smoothstep(1.2, 1.6, c0)));
diffuseColor.rgb = col * mix(.3, 1., dark);
`;
const NORMAL = `
{ float e = 1.4 / ${N}.; vec2 g = vec2(lift(q + vec2(e, 0.)) - lift(q - vec2(e, 0.)), lift(q + vec2(0., e)) - lift(q - vec2(0., e)));
  float w = .06, k = mix(.05, .16, ca) * uMelt + .05 * (1. - sa); g += k * vec2(fbm((P + vec2(w, 0.)) * 4.) - fbm((P - vec2(w, 0.)) * 4.), fbm((P + vec2(0., w)) * 4.) - fbm((P - vec2(0., w)) * 4.));
  normal = normalize(normal - (vTx * g.x + vTz * g.y) * 2.1); }
`;

const index = (() => { const a = []; for (let i = 0; i < F.length - 1; i++) for (let j = 0; j < SEG; j++) { const k = (j + 1) % SEG, p = i * SEG, n = p + SEG; a.push(p + j, p + k, n + j, p + k, n + k, n + j); } return a; })();
const shredGeo = new THREE.BoxGeometry(0.17, 0.02, 0.026), SHREDS = 460, CAP = 40;
const m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), one = new THREE.Vector3(), eul = new THREE.Euler(), tint = new THREE.Color();

export class Pie {
  constructor(r0 = BALL, seed = Math.random()) {
    this.dough = new Dough(r0); this.sauce = new Sauce(); this.cheese = new Float32Array(N * N);
    this.rho = this.dough.rho(); this.pieces = []; this.cook = new Float32Array(SECT); this.cuts = []; this.hot = 0; this.gap = 0; this.fall = []; this.n = 0; this.inst = {};
    this.lump = Array.from({ length: SEG }, (_, j) => Math.sin(j * 0.61 + seed * 40) * 0.5 + Math.sin(j * 1.37 + seed * 90) * 0.35 + Math.sin(j * 0.26 + seed * 17) * 0.4);
    const g = (this.geo = new THREE.BufferGeometry()), n = F.length * SEG;
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("f", new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => F[Math.floor(i / SEG)]), 1));
    g.setIndex(index);
    const dt = (fmt, k) => { const t = new THREE.DataTexture(new Uint8Array(N * N * k), N, N, fmt); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
    this.tS = dt(THREE.RGBAFormat, 4); this.tS.colorSpace = THREE.SRGBColorSpace;
    this.tC = dt(THREE.RedFormat, 1);
    const u = (this.u = { tS: { value: this.tS }, tC: { value: this.tC }, uCook: { value: this.cook }, uMelt: { value: 0 }, uGap: { value: 0 }, uHot: { value: 0 }, uCut: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uBite: { value: new THREE.Vector2() }, uSeed: { value: seed } });
    const m = (this.mat = mat());
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = `attribute float f; uniform vec4 uCut[4]; uniform float uGap; varying vec3 vL, vTx, vTz; varying float vF;\n${s.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>
        vL = position; vF = f; vTx = normalMatrix * vec3(1., 0., 0.); vTz = normalMatrix * vec3(0., 0., 1.);
        for (int i = 0; i < 4; i++) transformed.xz += sign(dot(position.xz, uCut[i].xy) - uCut[i].z) * uCut[i].xy * uGap;`);
      s.fragmentShader = (HEAD + s.fragmentShader).replace("#include <color_fragment>", COLOR).replace("#include <roughnessmap_fragment>", "float roughnessFactor = rough;").replace("#include <normal_fragment_maps>", NORMAL);
    };
    this.root = new THREE.Group();
    this.body = new THREE.Group(); // aylanadigan qismi
    this.root.add(this.body);
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.uS = { value: 1 };
    const sm = mat({ roughness: 0.55 });
    sm.onBeforeCompile = (s) => { s.uniforms.uS = this.uS; s.vertexShader = `uniform float uS;\n${s.vertexShader}`.replace("#include <begin_vertex>", "vec3 transformed = position * uS;"); };
    this.shreds = new THREE.InstancedMesh(shredGeo, sm, SHREDS);
    this.shreds.count = 0; this.shreds.frustumCulled = false; this.shreds.castShadow = true; this.shreds.receiveShadow = true;
    this.body.add(this.mesh, this.shreds);
    this.shape();
  }
  get r() { return this.dough.mean; }
  get done() { return avg(this.cook); }
  heat(a) { const f = ((a / TAU + 2) % 1) * SECT, i = Math.floor(f); return this.cook[i % SECT] + (this.cook[(i + 1) % SECT] - this.cook[i % SECT]) * (f - i); }

  /** Xamir shakli: zuvala → yupqa non, pishganda chetlari ko'pchiydi. flap — havoda hilpirashi. */
  shape(flap = 0, squash = 1) {
    const p = this.geo.attributes.position, k = smooth(BALL, 1.34, this.dough.mean);
    for (let j = 0; j < SEG; j++) {
      const a = (j / SEG) * TAU, R = this.dough.r[j], c = Math.cos(a) * R, s = Math.sin(a) * R, puff = 1 + 0.65 * smooth(0.2, 0.95, this.heat(a)), l = 1 + this.lump[j] * 0.2;
      for (let i = 0; i < F.length; i++) {
        const f = F[i], edge = f > 0.93 ? Math.sqrt(Math.max(0, 1 - ((f - 0.93) / 0.07) ** 2)) : 1;
        const thin = (CAKE * 0.9 + 0.125 * puff * l * Math.exp(-(((f - 0.925) / 0.05) ** 2))) * edge, thick = 0.66 * Math.sqrt(1 - f * f) * squash;
        p.setXYZ(i * SEG + j, c * f, thick + (thin - thick) * k + flap * f * f * Math.sin(a * 2 + flap * 9), s * f);
      }
    }
    p.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
  /** Xamir tayyor: endi sous va pishloq shu shakl ustiga tushadi. */
  set() { this.rho = this.dough.rho(); this.ready = true; }

  smear(ax, az, bx, bz, R, q, kind) { this.wetS = true; return this.sauce.smear(ax, az, bx, bz, R, q, kind, this.rho); }

  /** Pishloq bo'lakchasi yuqoridan tushadi. */
  shred(x, z, y = 1.1) {
    if (this.n >= SHREDS) return false;
    const i = this.n++;
    this.shreds.count = this.n;
    this.shreds.setColorAt(i, tint.set(["#fff2c4", "#ffe39a", "#ffd97a", "#fff7dc"][i % 4]));
    this.shreds.instanceColor.needsUpdate = true;
    this.fall.push({ i, x, y: y + Math.random() * 0.35, z, vx: (Math.random() - 0.5) * 0.5, vy: -1, vz: (Math.random() - 0.5) * 0.5, ry: Math.random() * TAU, rz: Math.random() * TAU, w: 6 + Math.random() * 8 });
    return true;
  }
  add(k, x, y, z, q, body) {
    const g = (this.inst[k] ||= (() => { const m = model(k), i = new THREE.InstancedMesh(m.geo, m.make(), CAP); i.count = 0; i.castShadow = i.receiveShadow = true; i.frustumCulled = false; this.body.add(i); return i; })());
    if (g.count >= CAP) return null;
    const p = { k, i: g.count++, x, y, z, q: q || new THREE.Quaternion(), s: 1, body, t: 0 };
    this.pieces.push(p);
    this.sync(p);
    return p;
  }
  sync(p) {
    let x = p.x, z = p.z;
    if (this.gap) for (const c of this.cuts) { const s = Math.sign(p.x * c[0] + p.z * c[1] - c[2]) * this.gap; x += c[0] * s; z += c[1] * s; }
    this.inst[p.k].setMatrixAt(p.i, m4.compose(pos.set(x, p.y, z), p.q, one.setScalar(p.s)));
    this.inst[p.k].instanceMatrix.needsUpdate = true;
  }
  drop(p) { p.s = 0; this.sync(p); this.pieces.splice(this.pieces.indexOf(p), 1); }

  update(dt) {
    let landed = 0;
    for (let n = this.fall.length - 1; n >= 0; n--) {
      const f = this.fall[n];
      f.vy -= 14 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.rz += f.w * dt;
      const on = Math.hypot(f.x, f.z) < this.dough.at(Math.atan2(f.z, f.x)) * 0.97, floor = on ? CAKE + 0.012 + Math.random() * 0.03 : 0.012, end = f.y <= floor;
      if (end) { f.y = floor; f.rz = (Math.random() - 0.5) * 0.35; this.fall.splice(n, 1); if (on) { sprinkle(this.cheese, f.x, f.z); this.wetC = true; } landed++; }
      this.shreds.setMatrixAt(f.i, m4.compose(pos.set(f.x, f.y, f.z), quat.setFromEuler(eul.set(0, f.ry, f.rz)), one.setScalar(1)));
      this.shreds.instanceMatrix.needsUpdate = true;
    }
    if (this.wetS) { this.sauce.pixels(this.tS.image.data); this.tS.needsUpdate = true; this.wetS = false; }
    if (this.wetC) { const o = this.tC.image.data; for (let i = 0; i < N * N; i++) o[i] = Math.min(255, this.cheese[i] * 170); this.tC.needsUpdate = true; this.wetC = false; }
    const d = this.done;
    if (Math.abs(d - (this.seen ?? 0)) > 0.02) { // pishgani sezilarli o'zgardi: chetlari ko'pchidi, pishloq eridi, masalliq qoraydi
      if (this.seen < 0.62 && d > 0.2) { soften(this.cheese, this.rho); this.wetC = true; }
      this.seen = d;
      this.shape();
      const melt = smooth(0.16, 0.6, d);
      this.u.uMelt.value = melt;
      this.uS.value = 1 - smooth(0.12, 0.5, d);
      this.shreds.visible = melt < 1;
      for (const k in this.inst) this.inst[k].material.color.set("#ffffff").lerp(tint.set("#b9855a"), smooth(0.4, 1.25, d) * 0.6).lerp(tint.set("#17100c"), smooth(1.35, 1.9, d));
    }
    return landed;
  }
  /** Kesiklar: [nx, nz, d, qayergacha]. */
  slice() { this.u.uCut.value.forEach((v, i) => (this.cuts[i] ? v.fromArray(this.cuts[i]) : v.set(0, 0, 0, 0))); }
  part(g) { this.gap = this.u.uGap.value = g; this.pieces.forEach((p) => this.sync(p)); }
  /** Bir bo'lagi olindi (mijoz yedi). */
  bite(a, half) { this.u.uBite.value.set(a, half); for (const p of this.pieces) { const d = Math.atan2(p.z, p.x) - a; if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < half) { p.s = 0; this.sync(p); } } }
  dispose() { this.root.removeFromParent(); this.geo.dispose(); this.mat.dispose(); this.tS.dispose(); this.tC.dispose(); this.shreds.material.dispose(); this.shreds.dispose(); for (const k in this.inst) { this.inst[k].material.dispose(); this.inst[k].dispose(); } }
}
