// Avtomoyka mashinasi: silliq kuzov (kesimlar bo'yicha hisoblanadi), chizilgan oyna/eshik/chiroqlar va kirlanish.
// Har bir nuqtaning (vertex) loyi, dog'i, ko'pigi, namligi va yaltirashi bor — shader shundan rasm yasaydi.
import { THREE, tex, put, fuse, mat, box, cyl, ball, lathe, NOISE } from "./craft-3d.js";

const mix = (a, b, k) => a + (b - a) * k, cl = (v) => Math.max(0, Math.min(1, v)), smooth = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const line = (pts) => { const at = (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return mix(pts[i - 1][1], pts[i][1], (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts.at(-1)[1]; }; return (x) => (at(x - 0.09) + at(x - 0.045) + at(x) + at(x + 0.045) + at(x + 0.09)) / 5; }; // burchaklari yumaloqlangan siniq chiziq

// old tomoni +x. top — ustki chiziq, belt — oyna osti chizig'i, shield — old oyna [tepasi, pasti], back — orqa oyna, glass — yon oynalar [orqa-past, orqa-tepa, old-past, old-tepa]
export const MODELS = {
  matiz: { L: 3, W: 0.8, bot: 0.25, R: 0.34, ax: [-0.93, 0.96], roof: 0.61, top: [[-1.5, 1.3], [-1.28, 1.52], [-0.9, 1.62], [0, 1.62], [0.3, 1.53], [0.9, 1], [1.5, 0.84]], belt: [[-1.5, 0.94], [0.9, 0.92], [1.5, 0.8]], shield: [0.24, 0.94], glass: [[-1.2, -1.08, -0.36, -0.36], [-0.27, -0.27, 0.66, 0.2]], doors: [-0.315, 0.74], hatch: 1 },
  damas: { L: 3.1, W: 0.76, bot: 0.25, R: 0.31, ax: [-0.98, 0.95], roof: 0.67, top: [[-1.55, 1.78], [-1.4, 1.86], [0.7, 1.86], [0.92, 1.76], [1.38, 1.02], [1.55, 0.9]], belt: [[-1.55, 1.04], [1.2, 1], [1.55, 0.86]], shield: [0.84, 1.36], glass: [[-1.38, -1.34, -0.72, -0.72], [-0.62, -0.62, 0.1, 0.1], [0.19, 0.19, 1.04, 0.72]], doors: [-0.67, 0.145, 1.08], hatch: 1 },
  nexia: { L: 3.5, W: 0.82, bot: 0.24, R: 0.34, ax: [-1.06, 1.12], roof: 0.6, top: [[-1.75, 0.96], [-1.2, 1.03], [-0.72, 1.42], [-0.45, 1.47], [0.12, 1.47], [0.38, 1.39], [0.92, 0.98], [1.75, 0.8]], belt: [[-1.75, 0.92], [-1.2, 0.94], [0.92, 0.9], [1.75, 0.76]], shield: [0.32, 0.96], back: [-1.22, -0.66], glass: [[-1.02, -0.62, -0.2, -0.2], [-0.11, -0.11, 0.7, 0.26]], doors: [-0.155, 0.78, -0.82] },
  jip: { L: 3.3, W: 0.88, bot: 0.36, R: 0.43, ax: [-0.98, 1.04], roof: 0.7, top: [[-1.65, 1.72], [-1.5, 1.84], [0.1, 1.84], [0.34, 1.76], [0.78, 1.22], [1.65, 1.1]], belt: [[-1.65, 1.14], [0.8, 1.12], [1.65, 1.04]], shield: [0.3, 0.82], glass: [[-1.44, -1.4, -0.82, -0.82], [-0.73, -0.73, -0.14, -0.14], [-0.05, -0.05, 0.56, 0.22]], doors: [-0.775, -0.095, 0.62], hatch: 1, clad: 1 },
  sport: { L: 3.5, W: 0.88, bot: 0.2, R: 0.36, ax: [-1.08, 1.12], roof: 0.56, top: [[-1.75, 0.92], [-1.3, 1.0], [-0.72, 1.2], [-0.3, 1.27], [0.02, 1.24], [0.74, 0.86], [1.75, 0.62]], belt: [[-1.75, 0.84], [-1, 0.86], [0.74, 0.79], [1.75, 0.58]], shield: [-0.04, 0.78], back: [-1.36, -0.58], glass: [[-0.86, -0.5, 0.46, -0.1]], doors: [0.56, -0.46] },
};
const SUB = [1, 2, 2, 3, 4, 3, 3, 4, 4, 3, 3, 3], HALF = SUB.reduce((a, b) => a + b, 0), NY = HALF * 2 + 1, BODY = 84, CAP = 13, NX = BODY + CAP * 2, ROW = [];
SUB.forEach((n, i) => { for (let k = 0; k < n; k++) ROW.push(i + k / n); }); ROW.push(12);

/** Kuzovning yarmi: har ustun (x bo'yicha) va qator (pastdan tepaga) uchun [x, y, z]. */
export function shell(M) {
  const top = line(M.top), belt = line(M.belt), r = 0.2, end = M.L / 2 - r, P = new Float32Array(NX * (HALF + 1) * 3), col = [];
  for (let c = 0; c < NX; c++) {
    const cap = c < CAP ? -1 : c >= NX - CAP ? 1 : 0, k = cap ? Math.sin(((cap < 0 ? c : NX - 1 - c) / CAP) * (Math.PI / 2)) : 1, x0 = cap ? cap * end : mix(-end, end, (c - CAP) / (BODY - 1));
    const b = M.bot + 0.07 * smooth(end - 0.5, end, Math.abs(x0)), s = belt(x0), t = Math.max(top(x0), s + 0.015), h = t - s, w = M.W * (1 - 0.09 * smooth(end - 0.7, end + 0.1, Math.abs(x0))), g = smooth(0.02, 0.36, h), rw = M.roof * (1 - 0.05 * smooth(0.6, 1.5, Math.abs(x0)));
    const U = [[b, 0], [b, w * 0.55], [b, w * 0.88], [b + 0.15, w * 0.985], [mix(b, s, 0.55), w * 1.02], [s - 0.09, w], [s, w * 0.955], [s + h * 0.12, mix(w * 0.86, Math.min(w * 0.93, rw * 1.18), g)], [s + h * 0.55, mix(w * 0.7, rw * 1.08, g)], [s + h * 0.93, mix(w * 0.55, rw * 0.985, g)], [t, mix(w * 0.4, rw * 0.78, g)], [t + 0.018, mix(w * 0.2, rw * 0.4, g)], [t + 0.022, 0]];
    const yc = mix(b, t, 0.47), x = x0 + (cap ? cap * r * (1 - k ** 2.5) ** 0.4 : 0);
    for (let j = 0; j <= HALF; j++) {
      const u = ROW[j], i = Math.floor(u + 0.5), q = u + 0.5 - i, a = U[i - 1] || [U[1][0], -U[1][1]], m = U[i], n = U[i + 1] || [U[11][0], -U[11][1]], A = 0.5 * (1 - q) ** 2, C = 0.5 * q * q, o = (c * (HALF + 1) + j) * 3;
      let y = a[0] * A + m[0] * (1 - A - C) + n[0] * C, z = a[1] * A + m[1] * (1 - A - C) + n[1] * C;
      if (!cap && u > 1.4 && u < 6) z *= 1 - 0.45 * smooth(M.R + 0.085, M.R + 0.02, Math.min(...M.ax.map((p) => Math.hypot(x - p, y - M.R)))); // g'ildirak o'yig'i
      P[o] = x; P[o + 1] = yc + (y - yc) * k; P[o + 2] = z * k;
    }
    col.push({ cap, k, x, b, s, t, h });
  }
  return { P, col };
}

/** Bo'yoq: oyna, eshik chizig'i, chiroq, panjara... A kanali — material: 0 oyna, 128 plastik, 255 bo'yoq. Bo'lak-bo'lak hisoblanadi: telefon qotib qolmasin. */
function* livery(M, sh, o, D, W, H) {
  const rgb = (h) => { const c = parseInt(h.slice(1), 16); return [c >> 16, (c >> 8) & 255, c & 255]; }, base = rgb(o.color), acc = rgb(o.accent || "#ffffff"), px = 0.008;
  const on = (d) => cl(d / px + 0.5), least = (...l) => Math.min(...l), round = (dx, dy, r) => (dx < r && dy < r ? r - Math.hypot(r - dx, r - dy) : Math.min(dx, dy)); // round — burchagi yumaloq to'rtburchakkacha masofa
  const [w0, w1] = M.shield, bk = M.back, n = HALF + 1, dark = [22, 24, 30], glass = [18, 26, 38], front = M.L / 2 - 0.2;
  for (let i = 0; i < W; i++) {
    if (i % 8 === 7) yield;
    const cf = (i / (W - 1)) * (NX - 1), c0 = Math.min(NX - 2, Math.floor(cf)), cx = cf - c0, A = sh.col[c0], B = sh.col[c0 + 1], cap = A.cap || B.cap, s = mix(A.s, B.s, cx), h = mix(A.h, B.h, cx), b = mix(A.b, B.b, cx);
    for (let j = 0; j < H; j++) {
      const rf = (j / (H - 1)) * HALF, r0 = Math.min(HALF - 1, Math.floor(rf)), ry = rf - r0, q = mix(ROW[r0], ROW[r0 + 1], ry), a = (c0 * n + r0) * 3, e = a + n * 3, P = sh.P;
      const at = (k) => mix(mix(P[a + k], P[a + 3 + k], ry), mix(P[e + k], P[e + 3 + k], ry), cx), x = at(0), y = at(1), z = at(2);
      let R = base[0], G = base[1], L = base[2], K = 255;
      const lay = (c, k, code = K) => { if (k <= 0) return; R = mix(R, c[0], k); G = mix(G, c[1], k); L = mix(L, c[2], k); K = mix(K, code, k); };
      // rang va naqsh
      if (o.style === "race") lay(acc, on(least(z - 0.07, 0.24 - z)) * (q > 7 || cap ? 1 : 0));
      if (o.style === "taxi") lay(Math.floor(x / 0.085 + 99) % 2 ^ Math.floor((y - s) / 0.07 + 99) % 2 ? [20, 20, 22] : [250, 250, 245], on(least(y - s + 0.24, s - 0.1 - y)) * (cap ? 0 : 1));
      if (o.style === "duo") lay(acc, on(s - 0.2 - y + Math.sin(x * 1.7) * 0.05));
      if (o.style === "ice") lay(acc, on(y - (M.top[2][1] - 0.2 + 0.07 * Math.sin(x * 11) + 0.05 * Math.sin(x * 5 + 1))));
      if (o.style === "dots") { const gx = Math.floor(x / 0.3), gy = Math.floor((q > 8 ? z + 2 : y) / 0.3), ox = x - (gx + 0.5) * 0.3, oy = (q > 8 ? z + 2 : y) - (gy + 0.5) * 0.3, rr = Math.hypot(ox, oy), pet = 0.062 + 0.03 * Math.cos(Math.atan2(oy, ox) * 5); if ((gx + gy) & 1) { lay(acc, on(pet - rr)); lay([255, 200, 40], on(0.026 - rr)); } }
      // yon tomoni
      if (!cap) {
        for (const d of M.doors) if (q > 2.6 && q < 6.4) lay([0, 0, 0], on(0.006 - Math.abs(x - d)) * 0.7 * cl((y - b - 0.1) * 40));
        if (q > 4 && q < 6.3) for (const d of M.doors.slice(0, 2)) lay(o.style === "race" ? acc : [225, 230, 236], on(round(0.075 - Math.abs(x - d + 0.16), 0.018 - Math.abs(y - s + 0.13), 0.015)) * 0.9, 128);
        lay([0, 0, 0], on(0.005 - Math.abs(x - w1 - 0.05)) * 0.6 * (q > 7.2 ? 1 : 0)); // kapot chizig'i
        if (h < 0.3 && x > w1) lay([0, 0, 0], on(0.005 - Math.abs(z - M.W * 0.72)) * 0.6);
        if (h > 0.2 && q > 6.3 && q < 9.35) { const f = cl((y - s) / h); for (const [a0, a1, b0, b1] of M.glass) lay(glass, on(round(least(x - mix(a0, a1, f), mix(b0, b1, f) - x), least(y - s - 0.055, s + h * 0.88 - y), 0.07)), 0); }
        if (q > 9) lay(glass, on(round(least(x - w0 - 0.03, w1 - 0.05 - x), (q - 9.65) * 0.17, 0.08)), 0);
        if (bk && q > 9) lay(glass, on(round(least(x - bk[0] - 0.05, bk[1] - 0.03 - x), (q - 9.65) * 0.17, 0.08)), 0);
        for (const p of M.ax) { const d = Math.hypot(x - p, y - M.R); if (q < 6.2) { if (M.clad) lay([34, 36, 42], on(M.R + 0.16 - d), 128); lay([7, 7, 9], on(M.R + 0.085 - d), 128); } }
        lay(dark, on(b + (M.clad ? 0.13 : 0.06) - y) * (q < 6 ? 1 : 0), 128);
      }
      // old va orqa yuzi
      const fx = Math.abs(x) - front + 0.1;
      if (fx > 0) {
        const f = on(fx - 0.02), m = mix(b, s, 0.5), lz = M.W * 0.66;
        if (x > 0) {
          lay(dark, f * on(round(0.34 - z, 0.075 - Math.abs(y - m - 0.13), 0.05)), 128); // panjara
          if (Math.abs(y - m - 0.13) < 0.06 && z < 0.32) lay([150, 158, 170], f * on(0.007 - Math.abs(((y * 24) % 1) - 0.5) / 24), 128);
          const d = Math.hypot((z - lz) / 1.25, y - m - 0.16); lay(dark, f * on(0.135 - d), 128); lay([236, 244, 255], f * on(0.11 - d), 0); lay([255, 226, 150], f * on(0.05 - d), 0);
        } else {
          lay([196, 14, 34], f * on(round(0.09 - Math.abs(z - lz - 0.02), 0.13 - Math.abs(y - m - 0.16), 0.04)), 0); lay([255, 176, 60], f * on(round(0.07 - Math.abs(z - lz - 0.02), 0.028 - Math.abs(y - m - 0.2), 0.02)), 0);
          if (M.hatch) lay(glass, f * on(round(M.roof * 0.8 - z, least(y - s - 0.07, s + h * 0.84 - y), 0.08)), 0);
        }
        lay(dark, f * on(b + 0.12 - y), 128);
        lay([246, 247, 250], f * on(round(0.2 - z, 0.052 - Math.abs(y - b - 0.22), 0.015)), 128);
      }
      const p = (j * W + i) * 4;
      D[p] = R; D[p + 1] = G; D[p + 2] = L; D[p + 3] = K;
    }
  }
}

/** Istalgan materialga loy, dog', ko'pik, suv va yaltirashni qo'shadi. */
function dirty(m, u, body) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = `attribute vec4 aD; attribute vec2 aE; varying vec4 vD; varying vec2 vE; varying vec3 vP;\n${s.vertexShader}`.replace("#include <begin_vertex>", "vec3 transformed = position + objectNormal * (aD.z * .05 + aD.x * .012); vD = aD; vE = aE; vP = position;");
    s.fragmentShader = `varying vec4 vD; varying vec2 vE; varying vec3 vP; uniform float uSweep, uSeed;${NOISE}
vec3 bumpy(vec3 p, vec3 n, float h) { vec3 dx = dFdx(p), dy = dFdy(p), a = cross(dy, n), b = cross(n, dx); float d = dot(dx, a); return normalize(abs(d) * n - sign(d) * (dFdx(h) * a + dFdy(h) * b)); }
${s.fragmentShader}`.replace("#include <color_fragment>", `#include <color_fragment>
float code = ${body ? "sampledDiffuseColor.a" : ".5"}; ${body ? "diffuseColor.a = 1.;" : ""}
float gl = 1. - smoothstep(.12, .4, code), pt = smoothstep(.6, .9, code), pl = 1. - gl - pt;
vec3 col = diffuseColor.rgb; float rough = gl * .06 + pl * ${body ? ".62" : "roughness"} + pt * .36, metal = pt * .22${body ? "" : " + pl * metalness"};
vec3 q0 = vP + uSeed; float a1 = fb(q0 * 3.1), a2 = n3(q0 * 15.), a3 = n3(q0 * 47.);
float wet = vD.w, pol = vE.y;
rough = mix(rough, rough * .2 + .02, max(pol, wet * .8)); col *= 1. - .16 * wet; col = mix(col, col * 1.12 + .004, pol);
float film = smoothstep(.02, .55, vD.x), mk = smoothstep(.33, .43, vD.x + (a1 - .5) * .62 + (a2 - .5) * .26);
col = mix(col, vec3(.25, .155, .08), film * .5); rough = mix(rough, .92, film);
col = mix(col, mix(vec3(.105, .050, .018), vec3(.27, .15, .066), a2 * .65 + a1 * .35) * (.86 + .28 * a3), mk); rough = mix(rough, mix(.95, .5, wet), mk); metal *= 1. - max(mk, film * .8);
float st = smoothstep(.3, .42, vD.y + (a1 - .5) * .5 + (a2 - .5) * .22);
vec3 sc = vE.x < .3 ? vec3(.014, .012, .017) : vE.x < .6 ? mix(vec3(.78, .78, .72), vec3(.32, .34, .2), smoothstep(.5, .7, a2)) : vec3(.18, .27, .03);
col = mix(col, sc * (.8 + .5 * a3), st); rough = mix(rough, vE.x < .3 ? .16 : .75, st); metal *= 1. - st;
float fk = smoothstep(.14, .4, vD.z + (a2 - .5) * .36);
col = mix(col, mix(vec3(.90, .96, 1.), a1 > .5 ? vec3(1., .62, .80) : vec3(.55, .82, 1.), smoothstep(.03, .2, abs(a1 - .5)) * .75) * (.86 + .2 * a3), fk); rough = mix(rough, .42, fk); metal *= 1. - fk;
float hgt = mk * (.5 + .7 * a2 + .12 * a3) * .034 + st * (.4 + .4 * a2) * .014 + fk * (a2 * .8 + a3 * .5) * .045 + wet * (1. - fk) * (1. - mk) * smoothstep(.55, .85, a2) * .004;
diffuseColor.rgb = col;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = rough;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = metal;")
      .replace("#include <normal_fragment_maps>", "normal = bumpy(-vViewPosition, normal, hgt);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.95, .98, 1.) * smoothstep(.2, 0., abs(vP.x + vP.y * .6 - uSweep)) * .75;");
  };
  return m;
}

const rim = () => tex(256, 256, (g) => {
  g.fillStyle = "#17181c"; g.fillRect(0, 0, 256, 256);
  const c = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill(); };
  c(122, "#cfd6de"); c(110, "#2a2d34");
  g.strokeStyle = "#dde3ea"; g.lineCap = "round"; for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.lineWidth = 27; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); g.stroke(); }
  c(34, "#eef2f6"); c(17, "#8f98a3"); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.63; g.fillStyle = "#555c66"; g.beginPath(); g.arc(128 + Math.cos(a) * 25, 128 + Math.sin(a) * 25, 4, 0, 7); g.fill(); }
});
let rimMap = null;

/** Tomdagi va yondagi qo'shimcha narsalar. */
function extras(M, o) {
  const T = Math.max(...M.top.map((p) => p[1])) + 0.02, sx = M.shield[1] - 0.1, by = line(M.belt)(sx), p = [];
  for (const s of [-1, 1]) p.push([put(box(0.13, 0.13, 0.17, 0.05), sx, by + 0.13, s * (M.W + 0.09)), o.accent && o.style !== "ice" ? o.accent : o.color], [put(box(0.05, 0.05, 0.14, 0.02), sx, by + 0.07, s * (M.W + 0.01)), "#1c1e24"]);
  if (o.style === "taxi") p.push([put(box(0.24, 0.2, 0.62, 0.06), -0.1, T + 0.1, 0), "#fff6d0"], [put(box(0.26, 0.05, 0.64, 0.02), -0.1, T + 0.02, 0), "#1c1e24"]);
  if (o.extra === "siren") p.push([put(box(0.2, 0.05, 0.9, 0.02), -0.1, T + 0.02, 0), "#1c1e24"], [put(box(0.17, 0.12, 0.4, 0.05), -0.1, T + 0.1, 0.22), "#e5263f"], [put(box(0.17, 0.12, 0.4, 0.05), -0.1, T + 0.1, -0.22), "#2a62ff"]);
  if (o.extra === "cone") p.push([put(new THREE.ConeGeometry(0.2, 0.5, 18), -0.35, T + 0.22, 0, Math.PI), "#d9a052"], [put(ball(0.25), -0.35, T + 0.52, 0), "#ff9ecb"], [put(ball(0.2), -0.35, T + 0.8, 0), "#fff4de"], [put(ball(0.06), -0.35, T + 1.02, 0), "#e5263f"]);
  if (o.extra === "pizza") { p.push([put(cyl(0.5, 0.5, 0.07, 28), -0.3, T + 0.42, 0, 0, 0, 1.2), "#c9823a"], [put(cyl(0.43, 0.43, 0.08, 28), -0.295, T + 0.425, 0, 0, 0, 1.2), "#ffd36b"], [put(cyl(0.05, 0.05, 0.3), -0.32, T + 0.08, 0), "#1c1e24"]); for (let i = 0; i < 6; i++) p.push([put(cyl(0.09, 0.09, 0.1, 14), -0.29 + Math.cos(i * 1.05) * 0.09, T + 0.425 + Math.cos(i * 1.05) * 0.24, Math.sin(i * 1.05) * 0.27, 0, 0, 1.2), "#c1341d"]); }
  if (o.extra === "rack") { for (const s of [-1, 1]) p.push([put(cyl(0.025, 0.025, 1.5, 8), -0.6, T + 0.1, s * 0.52, 0, 0, Math.PI / 2), "#c9d1da"]); for (const x of [-1.2, -0.6, 0]) p.push([put(cyl(0.02, 0.02, 1.04, 8), x, T + 0.1, 0, Math.PI / 2), "#c9d1da"], ...[-1, 1].map((s) => [put(cyl(0.02, 0.02, 0.12, 6), x, T + 0.04, s * 0.5), "#c9d1da"])); p.push([put(box(0.7, 0.24, 0.42, 0.06), -0.75, T + 0.24, 0.18), "#a8642e"], [put(box(0.5, 0.2, 0.34, 0.06), -0.7, T + 0.22, -0.26), "#3f7fb8"]); }
  if (o.extra === "wing") { p.push([put(box(0.24, 0.035, 1.5, 0.015), -M.L / 2 + 0.2, 1.24, 0, 0, 0, 0.14), "#17181c"]); for (const s of [-1, 1]) p.push([put(box(0.08, 0.3, 0.04, 0.015), -M.L / 2 + 0.24, 1.08, s * 0.42), "#17181c"]); }
  if (o.extra === "rocket") { for (const s of [-1, 1]) p.push([put(cyl(0.12, 0.15, 0.7, 18), -M.L / 2 + 0.1, 0.85, s * 0.5, 0, 0, Math.PI / 2), "#c9d1da"], [put(new THREE.ConeGeometry(0.1, 0.3, 14), -M.L / 2 - 0.36, 0.85, s * 0.5, 0, 0, Math.PI / 2), "#ff7a2f"]); p.push([put(cyl(0.012, 0.012, 0.5, 6), -0.6, T + 0.24, 0.2), "#c9d1da"], [put(ball(0.06), -0.6, T + 0.5, 0.2), "#39e6c3"], [put(lathe([[0.001, 0], [0.12, 0.03], [0.24, 0.14], [0.26, 0.17], [0.001, 0.05]], 20), 0, T + 0.02, -0.05, 0.5), "#eef1f6"]); }
  if (o.extra === "ball") p.push([put(ball(0.24, 20, 14), -0.3, T + 0.22, 0), "#fbfbfb"], ...[[0, 1, 0], [0.9, 0.3, 0.3], [-0.6, 0.4, 0.7], [0.1, 0.35, -0.93], [-0.8, 0.3, -0.5], [0.4, 0.3, 0.87]].map(([x, y, z]) => { const l = Math.hypot(x, y, z); return [put(ball(0.075, 10, 8), -0.3 + (x / l) * 0.19, T + 0.22 + (y / l) * 0.19, (z / l) * 0.19), "#17181c"]; }));
  return fuse(p);
}

export const PARTS = ["Old tomoni", "Kapot", "Tomi", "O'ng yoni", "Chap yoni", "Orqasi", "G'ildiraklar"], NONE = 255, WITH = 16; // WITH + qism — protektor, ko'zgu, tomdagi narsalar: hisobga kirmaydi, qismi tozalanganda ular ham tozalanadi
const lump = (x, y, z) => { // JS dagi yumshoq shovqin: loy qayerda qalinroq
  const h = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); }, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (v) => v * v * (3 - 2 * v), u = f(x - i), v = f(y - j), w = f(z - k);
  const e = (c) => mix(mix(h(i, j, c), h(i + 1, j, c), u), mix(h(i, j + 1, c), h(i + 1, j + 1, c), u), v); return mix(e(k), e(k + 1), w);
};

export class Car {
  /** o: { model, color, accent, style, extra, dirt } — dirt: loy qalinligi 0.6..1.3 */
  constructor(o, R) {
    const M = (this.M = MODELS[o.model]), sh = shell(M), n = HALF + 1;
    this.o = o; this.u = { uSweep: { value: 99 }, uSeed: { value: R() * 40 } };
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body);
    // kuzov
    const g = new THREE.BufferGeometry(), P = new Float32Array(NX * NY * 3), uv = new Float32Array(NX * NY * 2), ix = [];
    for (let c = 0; c < NX; c++) for (let j = 0; j < NY; j++) {
      const r = j <= HALF ? j : NY - 1 - j, s = (c * n + r) * 3, d = c * NY + j, side = j <= HALF ? 1 : -1;
      P[d * 3] = sh.P[s]; P[d * 3 + 1] = sh.P[s + 1]; P[d * 3 + 2] = sh.P[s + 2] * side;
      uv[d * 2] = c / (NX - 1); uv[d * 2 + 1] = r / HALF;
      if (c < NX - 1 && j < NY - 1) ix.push(d, d + NY, d + 1, d + 1, d + NY, d + NY + 1);
    }
    g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const W = 768, H = 384, D = new Uint8Array(W * H * 4);
    this.map = Object.assign(new THREE.DataTexture(D, W, H, THREE.RGBAFormat), { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4 });
    this.art = livery(M, sh, o, D, W, H); this.list = [];
    this.join(new THREE.Mesh(g, dirty(mat({ map: this.map, envMapIntensity: 1.5 }), this.u, true)));
    // g'ildiraklar
    rimMap ||= rim();
    const w = 0.2, r = M.R, disc = new THREE.RingGeometry(0.001, r * 0.66, 26, 5), q = disc.attributes;
    for (let i = 0; i < q.uv.count; i++) q.uv.setXY(i, 0.5 + (q.position.getX(i) / r / 0.66) * 0.48, 0.5 + (q.position.getY(i) / r / 0.66) * 0.48);
    const tire = lathe([[r * 0.64, 0.02], [r * 0.68, 0.055], [r * 0.9, 0.06], [r * 0.985, 0.03], [r, -0.03], [r, -w + 0.03], [r * 0.9, -w]].reverse(), 30).rotateX(Math.PI / 2);
    for (let i = 0; i < tire.attributes.uv.count; i++) tire.attributes.uv.setXY(i, 0.01, 0.01);
    const wg = fuse([[tire, "#ffffff"], [disc, "#ffffff"]]), wm = dirty(mat({ map: rimMap, roughness: 0.5, metalness: 0.35 }), this.u);
    this.wheels = M.ax.flatMap((x) => [1, -1].map((s) => { const m = new THREE.Mesh(s > 0 ? wg.clone() : wg.clone().rotateY(Math.PI), wm); m.position.set(x, r, s * (M.W - 0.05)); this.join(m, 6); return m; }));
    this.join(new THREE.Mesh(extras(M, o), dirty(mat({ vertexColors: true, roughness: 0.4 }), this.u)));
    this.build();
    this.soil(R, o.dirt ?? 1);
  }
  /** Bo'yoqni ms millisekund davomida davom ettiradi; tugasa — true. */
  paint(ms = 6) {
    for (const t = performance.now(); this.art && performance.now() - t < ms; ) if (this.art.next().done) { this.art = null; this.map.needsUpdate = true; }
    return !this.art;
  }
  join(m, part) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.body.add(m); this.list.push({ m, part }); }
  /** Hamma bo'laklar nuqtalari bitta uzun massivda: cho'tka shu bo'yicha ishlaydi. */
  build() {
    const N = (this.n = this.list.reduce((a, x) => a + x.m.geometry.attributes.position.count, 0)), M = this.M, end = M.L / 2 - 0.26, f = () => new Float32Array(N);
    Object.assign(this, { P: new Float32Array(N * 3), N: new Float32Array(N * 3), mud: f(), stain: f(), foam: f(), wet: f(), shine: f(), part: new Uint8Array(N).fill(NONE), kind: new Uint8Array(N), spots: [] });
    let o = 0;
    for (const x of this.list) {
      const { position: p, normal: nn } = x.m.geometry.attributes, c = p.count, at = x.m.position;
      Object.assign(x, { o, c, D: new Uint8Array(c * 4), E: new Uint8Array(c * 2) });
      x.m.geometry.setAttribute("aD", new THREE.BufferAttribute(x.D, 4, true)); x.m.geometry.setAttribute("aE", new THREE.BufferAttribute(x.E, 2, true));
      for (let i = 0; i < c; i++) {
        const X = p.getX(i) + at.x, Y = p.getY(i) + at.y, Z = p.getZ(i) + at.z, a = nn.getX(i), b = nn.getY(i), k = o + i;
        this.P.set([X, Y, Z], k * 3); this.N.set([a, b, nn.getZ(i)], k * 3);
        if (x.part !== undefined) { this.part[k] = nn.getZ(i) * Math.sign(at.z) > 0.3 ? x.part : x.part + WITH; continue; }
        if (b < -0.55 || (Math.abs(Z) < M.W * 0.7 && Y < M.belt[0][1] - 0.1 && Math.abs(X) < end) || (Math.abs(Z) < M.W * 0.82 && M.ax.some((q) => Math.hypot(X - q, Y - M.R) < M.R + 0.12)) || (Math.abs(X) > end && a * X < -0.1)) continue; // tagi va g'ildirak o'yig'i ko'rinmaydi
        this.part[k] = (x === this.list[0] ? 0 : WITH) + (X > end ? 0 : X < -end ? 5 : b > 0.42 && Y > M.belt[2][1] - 0.05 ? (X > M.shield[1] - 0.04 ? 1 : 2) : Z > 0 ? 3 : 4);
      }
      o += c;
    }
    this.size = PARTS.map((_, i) => this.part.reduce((a, v) => a + (v === i), 0)); // furgonda kapot yo'q: o'lchami 0 bo'lgan qism tayyor hisoblanadi
    this.left = this.size.map((s) => (s ? 1 : 0)); this.done = this.size.map((s) => !s); this.glow = this.size.map((s) => (s ? 0 : 1)); this.gleam = this.size.map((s) => !s);
    this.mid = PARTS.map((_, i) => { const c = [0, 0, 0]; for (let k = 0; k < N; k++) if (this.part[k] === i) for (let e = 0; e < 3; e++) c[e] += this.P[k * 3 + e] / this.size[i]; return c; });
    this.mid[6] = [M.ax[1], M.R, M.W];
  }
  soil(R, thick) {
    const s = R() * 50;
    for (let i = 0; i < this.n; i++) {
      if (this.part[i] === NONE) { this.mud[i] = 0.75; continue; }
      const x = this.P[i * 3], y = this.P[i * 3 + 1], z = this.P[i * 3 + 2];
      this.mud[i] = cl((1.12 - y * 0.32 + (lump(x * 2 + s, y * 2, z * 2) - 0.5) * 0.75) * thick) * 0.98;
    }
    this.mud0 = this.sum(this.mud); this.hot = true;
  }
  /** Qattiq dog'lar: moy, qush "sovg'asi", o't. Suvning o'zi ketkaza olmaydi. */
  spill(R, n) {
    const pale = parseInt(this.o.color.slice(1, 3), 16) + parseInt(this.o.color.slice(3, 5), 16) > 420;
    for (let t = 0; this.spots.length < n && t < 400; t++) {
      const i = Math.floor(R() * this.list[0].c), p = this.part[i]; // faqat kuzovda: mayda narsalar orqasida dog' yashirinib qolmasin
      if (p > 5 || this.N[i * 3 + 1] < -0.1) continue;
      const [x, y, z] = this.P.subarray(i * 3, i * 3 + 3), r = 0.17 + R() * 0.09;
      if (y < this.M.bot + 0.16 || this.spots.some((q) => Math.hypot(q.x - x, q.y - y, q.z - z) < 0.62)) continue;
      const k = !pale && (p === 2 || p === 1) ? 1 : pale ? [0, 2][Math.floor(R() * 2)] : Math.floor(R() * 3), // oq mashinada oq dog' ko'rinmaydi
        spot = { x, y, z, r, k, all: 0, left: 1, done: false, ids: [], n: [...this.N.subarray(i * 3, i * 3 + 3)] };
      for (let j = 0; j < this.list[0].c; j++) { const d = Math.hypot(this.P[j * 3] - x, this.P[j * 3 + 1] - y, this.P[j * 3 + 2] - z); if (d < r && this.part[j] < 7) { const v = cl((1 - d / r) * 2.2); this.stain[j] = v; this.kind[j] = 38 + k * 76; spot.ids.push(j); spot.all += v; } }
      if (spot.ids.length > 5) this.spots.push(spot);
    }
  }
  sum(a) { const s = PARTS.map(() => 0); for (let i = 0; i < this.n; i++) if (this.part[i] < 7) s[this.part[i]] += a[i]; return s; }
  /** Nur (mashina o'qida) kuzovning qayeriga tegadi. */
  pick(o, d) {
    const { P, N, part } = this;
    let best = 1e9, at = -1;
    for (let i = 0; i < this.n; i++) {
      if (part[i] === NONE) continue;
      const k = i * 3, x = P[k] - o.x, y = P[k + 1] - o.y, z = P[k + 2] - o.z, t = x * d.x + y * d.y + z * d.z;
      if (t >= best || N[k] * d.x + N[k + 1] * d.y + N[k + 2] * d.z > 0.1) continue;
      if (x * x + y * y + z * z - t * t < 0.0064) { best = t; at = i; }
    }
    if (at < 0) return null;
    const k = at * 3;
    return { i: at, x: o.x + d.x * best, y: o.y + d.y * best, z: o.z + d.z * best, n: [N[k], N[k + 1], N[k + 2]] };
  }
  /** Cho'tka: h atrofidagi r radiusda f(i, kuch 0..1). d — nur yo'nalishi: orqa tomonga tegmaydi. */
  brush(h, r, d, f) {
    const { P, N } = this, rr = r * r;
    for (let i = 0; i < this.n; i++) {
      const k = i * 3, x = P[k] - h.x, y = P[k + 1] - h.y, z = P[k + 2] - h.z, q = x * x + y * y + z * z;
      if (q < rr && N[k] * d.x + N[k + 1] * d.y + N[k + 2] * d.z < 0.25) f(i, (1 - q / rr) ** 1.4);
    }
    this.hot = true;
  }
  update(dt) {
    // tugagan qism qolgan-qutgan kiridan o'zi tozalanadi: oxirgi 3% ni qidirib o'tirmaysiz
    let work = this.hot;
    for (let p = 0; p < PARTS.length; p++) if ((this.done[p] && this.left[p] > 0) || (this.gleam[p] && this.glow[p] < 1)) work = true;
    if (!work) return;
    this.hot = false;
    const { mud, stain, foam, wet, shine, part, kind } = this, e = Math.exp(-dt * 7), rest = 0.75 * (1 - this.clean);
    for (let i = 0; i < this.n; i++) { if (part[i] === NONE && mud[i] > rest) mud[i] = Math.max(rest, mud[i] * e); const p = part[i] & 15; if (p < 7) { if (this.done[p]) mud[i] *= e; if (this.gleam[p]) { shine[i] += (1 - shine[i]) * (1 - e); wet[i] *= e; } } }
    for (const x of this.list) {
      for (let i = 0, j = x.o; i < x.c; i++, j++) { const a = i * 4; x.D[a] = mud[j] * 255; x.D[a + 1] = stain[j] * 255; x.D[a + 2] = foam[j] * 255; x.D[a + 3] = wet[j] * 255; x.E[i * 2] = kind[j]; x.E[i * 2 + 1] = shine[j] * 255; }
      x.m.geometry.attributes.aD.needsUpdate = x.m.geometry.attributes.aE.needsUpdate = true;
    }
  }
  /** Qancha qoldi? Endigina tugagan qism va dog'larni qaytaradi. */
  check() {
    const now = { mud: [], spots: [], shine: [] }, m = this.sum(this.mud), s = this.sum(this.shine);
    for (let p = 0; p < PARTS.length; p++) {
      if (!this.size[p]) continue;
      this.left[p] = m[p] / this.mud0[p]; this.glow[p] = s[p] / this.size[p];
      if (!this.done[p] && this.left[p] < 0.09) { this.done[p] = true; now.mud.push(p); }
      if (!this.gleam[p] && this.done[p] && this.glow[p] > 0.72) { this.gleam[p] = true; now.shine.push(p); }
    }
    for (const q of this.spots) if (!q.done) { q.left = q.ids.reduce((a, i) => a + this.stain[i], 0) / q.all; if (q.left < 0.16) { q.done = true; for (const i of q.ids) this.stain[i] = 0; this.hot = true; now.spots.push(q); } }
    this.soap = this.foam.reduce((a, v, i) => a + (this.part[i] < 7 ? v : 0), 0) / this.n;
    for (const q of this.spots) { let a = 0, b = 1e-6; for (const i of q.ids) { a += this.foam[i] * this.stain[i]; b += this.stain[i]; } q.soap = a / b; } // qolgan dog' ustida ko'pik bormi?
    this.soapy = this.spots.some((q) => !q.done && q.soap > 0.22);
    return now;
  }
  get clean() { let a = 0, b = 0; this.left.forEach((v, i) => { a += (this.done[i] ? 0 : v) * this.size[i]; b += this.size[i]; }); return 1 - a / b; }
  get bright() { let a = 0, b = 0; this.glow.forEach((v, i) => { a += (this.gleam[i] ? 1 : v) * this.size[i]; b += this.size[i]; }); return a / b; }
  get spotless() { return this.spots.length ? this.spots.reduce((a, q) => a + (q.done ? 1 : 1 - q.left), 0) / this.spots.length : 1; }
  dispose() { this.root.removeFromParent(); this.map.dispose(); for (const { m } of this.list) { m.geometry.dispose(); m.material.dispose(); } }
}
