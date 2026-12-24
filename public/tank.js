// 💥 3D Tanklar. Raqib rejimi: tekkanini OTGAN o'yinchi hal qiladi (rt.hits) — kechikishda ham jon albatta ketadi.
// Sherik rejimi (ctx.coop): ikkalangiz dushman to'lqinlariga qarshi; dushman joyi faqat vaqtdan hisoblanadi — ikkala ekranda bir xil.
// Kompyuter bilan (ctx.bot): raqib/sherik — shu fayldagi robot, server rt ishlatilmaydi.
import * as THREE from "three";
import { sfx, engine } from "./sfx.js";
import { player } from "./net.js";

const A = 55.4, TR = 2.2, SPEED = 60, DMG = 20, STEP = 1 / 120, BY = 1.8;
const COLORS = [0xff5470, 0x4da3ff], CSS = ["#ff5470", "#4da3ff"];
const SPAWN = [[-40, -40], [40, 40]];
const ESP = 6, ESPEED = 32, EDMG = 8, STAY = 45, BACK = 4, OLIVE = 0x5d6248;

function rng(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const rnd = (a, b) => a + Math.random() * (b - a);
// titrash faqat foydalanuvchi ekranga tekkandan keyin (aks holda brauzer konsolga xato yozadi)
const buzz = (p) => navigator.userActivation?.hasBeenActive && navigator.vibrate?.(p);
const col = (h) => new THREE.Color(h);
const WHITE = col(0xfff4d0), YEL = col(0xffb92e), ORA = col(0xff5a14), RED = col(0x6a1404);
const SMK0 = col(0x2c2926), SMK1 = col(0x77716a), GREY0 = col(0x7a756e), GREY1 = col(0xb5aea4), DUST0 = col(0xb9a983), DUST1 = col(0xe0d4b8);

function canvasTex(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const CHAR = new THREE.MeshStandardMaterial({ color: 0x1f1c1a, roughness: 1, emissive: 0x2a0c02 });
function makeTank(color) {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.3, emissive: 0x000000 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x26272c, roughness: 0.9 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x55575e, roughness: 0.5, metalness: 0.6 });
  const add = (geo, mat, x, y, z, parent = g) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const wheel = new THREE.CylinderGeometry(0.36, 0.36, 0.12, 12).rotateZ(Math.PI / 2);
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.85, 0.78, 4.7), dark, 1.45 * s, 0.45, 0);
    add(new THREE.BoxGeometry(0.98, 0.14, 4.4), paint, 1.5 * s, 0.92, 0); // qanot
    for (let k = 0; k < 5; k++) add(wheel, steel, 1.9 * s, 0.42, -1.7 + k * 0.85);
  }
  add(new THREE.BoxGeometry(2.25, 0.6, 3.9), paint, 0, 0.95, -0.05);
  add(new THREE.BoxGeometry(2.25, 0.5, 1.1), paint, 0, 0.98, 2.05).rotation.x = -0.55; // qiya old zirh
  add(new THREE.BoxGeometry(2.0, 0.3, 3.3), paint, 0, 1.38, -0.25);
  add(new THREE.BoxGeometry(1.5, 0.06, 0.9), dark, 0, 1.55, -1.45); // dvigatel panjarasi
  for (const s of [-0.6, 0.6]) {
    add(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 8).rotateX(Math.PI / 2), steel, s, 1.1, -2.2);
    add(new THREE.BoxGeometry(0.28, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: 0xfff2c0 }), s * 1.4, 1.2, 2.32);
  }
  const turret = new THREE.Group();
  turret.position.set(0, 1.5, -0.25);
  g.add(turret);
  add(new THREE.CylinderGeometry(1.0, 1.18, 0.62, 10), paint, 0, 0.32, 0, turret);
  add(new THREE.BoxGeometry(0.95, 0.5, 0.6), paint, 0, 0.3, 0.95, turret);
  add(new THREE.CylinderGeometry(0.36, 0.38, 0.12, 10), dark, 0.38, 0.69, -0.3, turret);
  add(new THREE.BoxGeometry(0.7, 0.3, 0.5), steel, -0.45, 0.6, -0.75, turret);
  add(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 4), dark, -0.7, 1.6, -0.75, turret);
  add(new THREE.CylinderGeometry(0.12, 0.16, 3.0, 10).rotateX(Math.PI / 2), steel, 0, 0.32, 2.6, turret);
  add(new THREE.CylinderGeometry(0.21, 0.21, 0.38, 10).rotateX(Math.PI / 2), dark, 0, 0.32, 4.05, turret);
  g.turret = turret;
  g.paint = paint;
  g.flash = 0;
  return g;
}

export function mount(el, ctx) {
  const R = rng(ctx.seed);
  const LEN = (ctx.len || 2) * 60, WAVES = Math.floor((LEN - 5) / 15) + 1, HP = ctx.coop ? 100 : Math.max(100, LEN / 1.2); // uzun duelda jon ham ko'proq
  const me = ctx.me, other = 1 - me;
  const coarse = matchMedia("(pointer: coarse)").matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:none";
  el.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe6dccb);
  scene.fog = new THREE.Fog(0xe6dccb, 80, 240);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 600);
  scene.add(new THREE.HemisphereLight(0xfff8ee, 0xa8946c, 1.3));
  const sun = new THREE.DirectionalLight(0xffecd0, 2.4);
  sun.position.set(40, 80, 25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -64, right: 64, top: 64, bottom: -64, near: 10, far: 200 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  // portlash/o'q yoritgichlari: soni o'zgarmaydi (shader qayta yig'ilmasin), faqat yorqinligi
  const [mLight, bLight, fLight] = [0, 1, 2].map(() => {
    const l = new THREE.PointLight(0xff9a40, 0, 34, 1.3);
    scene.add(l);
    return l;
  });

  // ── maydon ──
  const tex = canvasTex(256, 256, (g) => {
    g.fillStyle = "#d6c8a8";
    g.fillRect(0, 0, 256, 256);
    const nr = rng(7);
    for (let k = 0; k < 18; k++) {
      g.fillStyle = `rgba(${nr() < 0.5 ? "120,100,70" : "245,235,210"},0.07)`;
      g.beginPath();
      g.arc(nr() * 256, nr() * 256, 10 + nr() * 40, 0, 7);
      g.fill();
    }
    for (let k = 0; k < 1600; k++) {
      g.fillStyle = nr() < 0.5 ? "#cbbd9c" : "#e2d6bb";
      g.fillRect(nr() * 256, nr() * 256, 2, 2);
    }
    g.strokeStyle = "#bfae8c";
    g.lineWidth = 2;
    g.strokeRect(0, 0, 256, 256);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = 4;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * A, 2 * A), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const outer = new THREE.Mesh(new THREE.CircleGeometry(400, 32), new THREE.MeshStandardMaterial({ color: 0xcdbd99, roughness: 1 }));
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = -0.05;
  scene.add(outer);
  const duneMat = new THREE.MeshStandardMaterial({ color: 0xd2c19b, roughness: 1 });
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * 6.28 + R() * 0.3, r = 110 + R() * 60, d = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), duneMat);
    d.scale.set(30 + R() * 30, 6 + R() * 10, 20 + R() * 20);
    d.position.set(Math.cos(a) * r, -2, Math.sin(a) * r);
    d.rotation.y = a;
    scene.add(d);
  }
  const stripe = canvasTex(256, 32, (g, w, h) => {
    g.fillStyle = "#b9b4aa";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#e8b63a";
    g.fillRect(0, 0, w, 9);
    g.fillStyle = "#26272c";
    for (let x = -16; x < w; x += 24) {
      g.beginPath();
      g.moveTo(x, 9); g.lineTo(x + 9, 0); g.lineTo(x + 18, 0); g.lineTo(x + 9, 9);
      g.fill();
    }
    g.fillStyle = "rgba(0,0,0,.12)";
    for (let x = 0; x < w; x += 64) g.fillRect(x, 9, 2, h);
  });
  stripe.wrapS = THREE.RepeatWrapping;
  for (const [x, z, w, d] of [[0, A + 0.6, 2 * A + 2.4, 1.2], [0, -A - 0.6, 2 * A + 2.4, 1.2], [A + 0.6, 0, 1.2, 2 * A], [-A - 0.6, 0, 1.2, 2 * A]]) {
    const t = stripe.clone();
    t.repeat.set(Math.max(w, d) / 8, 1);
    t.needsUpdate = true;
    const w_ = new THREE.Mesh(new THREE.BoxGeometry(w, 1.6, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
    w_.position.set(x, 0.8, z);
    w_.castShadow = w_.receiveShadow = true;
    scene.add(w_);
  }

  // to'siqlar: urug'dan, nuqtaga simmetrik (adolatli bo'lsin)
  const obs = [];
  for (let k = 0; k < 80 && obs.length < 18; k++) {
    const x = (R() - 0.5) * 90, z = (R() - 0.5) * 90, crate = R() < 0.55, s = 2.2 + R() * 1.8;
    const o = { x, z, r: crate ? s * 0.62 : s, s, crate };
    const ok = (p) => SPAWN.every(([sx, sz]) => Math.hypot(p.x - sx, p.z - sz) > 16) && Math.hypot(p.x, p.z) > 6 &&
      obs.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > p.r + q.r + 5);
    const m = { ...o, x: -x, z: -z };
    if (ok(o) && ok(m) && Math.hypot(2 * x, 2 * z) > 2 * o.r + 5) obs.push(o, m);
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3();
  const crates = obs.filter((o) => o.crate), rocks = obs.filter((o) => !o.crate);
  const inst = (geo, mat, list, y, scale) => {
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    im.count = list.length;
    list.forEach((o, k) => {
      q.setFromAxisAngle(up, (o.x * 7 + o.z) % 6.28);
      im.setMatrixAt(k, m4.compose(new THREE.Vector3(o.x, y(o), o.z), q, new THREE.Vector3().setScalar(scale(o))));
    });
    im.castShadow = im.receiveShadow = true;
    scene.add(im);
  };
  const crateTex = canvasTex(64, 64, (g) => {
    g.fillStyle = "#a8814f";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#8a6638";
    for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 2);
    g.strokeStyle = "#6e4f2a";
    g.lineWidth = 6;
    g.strokeRect(3, 3, 58, 58);
    g.beginPath(); g.moveTo(4, 4); g.lineTo(60, 60); g.stroke();
  });
  inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.8 }), crates, (o) => o.s / 2, (o) => o.s);
  inst(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8d8a84, flatShading: true }), rocks, (o) => o.r * 0.45, (o) => o.r);

  // ── effektlar: yumshoq zarrachalar (olov — qo'shiluvchi, tutun — oddiy) ──
  const PSCALE = { value: 600 };
  function partSys(n, additive, soft) {
    const geo = new THREE.BufferGeometry();
    const P = new Float32Array(n * 3), C = new Float32Array(n * 4), S = new Float32Array(n);
    geo.setAttribute("position", new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("pc", new THREE.BufferAttribute(C, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("size", new THREE.BufferAttribute(S, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0, 0);
    const mat = new THREE.ShaderMaterial({
      uniforms: { scale: PSCALE, soft: { value: soft } },
      vertexShader: `attribute float size; attribute vec4 pc; varying vec4 vC; uniform float scale;
        void main(){ vC = pc; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(size * scale / -mv.z, 300.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec4 vC; uniform float soft;
        void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vC.rgb, vC.a * pow(1.0 - r, soft)); }`,
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = additive ? 3 : 2;
    scene.add(pts);
    return { list: [], n, P, C, S, geo };
  }
  const glow = partSys(coarse ? 700 : 1100, true, 1.6), smoke = partSys(coarse ? 500 : 800, false, 1.2);
  function emit(sys, x, y, z, vx, vy, vz, life, s0, s1, c0, c1, a, grav = 0, drag = 0) {
    if (sys.list.length < sys.n) sys.list.push({ x, y, z, vx, vy, vz, age: 0, life, s0, s1, c0, c1, a, grav, drag });
  }
  function stepParts(sys, dt) {
    const L = sys.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      if ((p.age += dt) >= p.life) { L[i] = L[L.length - 1]; L.pop(); continue; }
      p.vy -= p.grav * dt;
      const f = Math.max(0, 1 - p.drag * dt);
      p.vx *= f; p.vy *= f; p.vz *= f;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.05) { p.y = 0.05; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; }
    }
    for (let k = 0; k < L.length; k++) {
      const p = L[k], t = p.age / p.life;
      sys.P[k * 3] = p.x; sys.P[k * 3 + 1] = p.y; sys.P[k * 3 + 2] = p.z;
      sys.S[k] = p.s0 + (p.s1 - p.s0) * t;
      sys.C[k * 4] = p.c0.r + (p.c1.r - p.c0.r) * t;
      sys.C[k * 4 + 1] = p.c0.g + (p.c1.g - p.c0.g) * t;
      sys.C[k * 4 + 2] = p.c0.b + (p.c1.b - p.c0.b) * t;
      sys.C[k * 4 + 3] = p.a * (1 - t) * Math.min(1, t * 12);
    }
    sys.geo.setDrawRange(0, L.length);
    for (const a of ["position", "pc", "size"]) sys.geo.attributes[a].needsUpdate = true;
  }
  const sparks = (x, y, z, n, sp = 14) => {
    for (let k = 0; k < n; k++)
      emit(glow, x, y, z, rnd(-1, 1) * sp, rnd(0.2, 1) * sp * 0.8, rnd(-1, 1) * sp, rnd(0.25, 0.6), 0.45, 0.08, WHITE, ORA, 1, 24, 1.2);
  };
  const fireball = (x, y, z, n, size, sp) => {
    for (let k = 0; k < n; k++)
      emit(glow, x + rnd(-1, 1) * size * 0.3, y + rnd(0, 1) * size * 0.3, z + rnd(-1, 1) * size * 0.3,
        rnd(-1, 1) * sp, rnd(0.4, 1.6) * sp, rnd(-1, 1) * sp, rnd(0.45, 1.0), size * 0.6, size * rnd(1.2, 1.8), YEL, RED, 0.85, -3, 3);
  };
  const puff = (x, y, z, n, size, dark = true, rise = 2, spread = 1) => {
    for (let k = 0; k < n; k++)
      emit(smoke, x + rnd(-0.5, 0.5) * spread, y + rnd(0, 0.4), z + rnd(-0.5, 0.5) * spread, rnd(-1, 1) * spread, rise * rnd(0.6, 1.3), rnd(-1, 1) * spread,
        rnd(1.6, 3.2), size * 0.6, size * 2.2, dark ? SMK0 : DUST0, dark ? SMK1 : DUST1, dark ? 0.6 : 0.5, 0, 0.7);
  };

  // qoldiqlar (temir bo'laklari): fizikasi bilan sakraydi
  const CN = 120, chunks = [];
  const cmesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.3 }), CN);
  cmesh.castShadow = true;
  cmesh.count = 0;
  cmesh.frustumCulled = false;
  scene.add(cmesh);
  const eul = new THREE.Euler(), cc = new THREE.Color();
  function debris(x, y, z, n, color, sp = 9) {
    for (let k = 0; k < n && chunks.length < CN; k++)
      chunks.push({ x, y, z, vx: rnd(-1, 1) * sp, vy: rnd(0.5, 1.6) * sp, vz: rnd(-1, 1) * sp, rx: 0, ry: 0, rz: 0,
        wx: rnd(-9, 9), wy: rnd(-9, 9), wz: rnd(-9, 9), s: rnd(0.15, 0.55), age: 0, life: rnd(5, 7), c: Math.random() < 0.5 ? color : 0x2a2622, burn: Math.random() < 0.4 });
  }
  // uchib ketgan minoralar
  const flyers = [];
  // yer izlari: halqa bufer, eskisi o'z-o'zidan yangisiga almashadi
  const TM = 700;
  const tmMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.8, 0.42).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x7d6c4e, transparent: true, opacity: 0.24, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), TM);
  tmMesh.count = 0;
  tmMesh.frustumCulled = false;
  scene.add(tmMesh);
  let tmI = 0;
  const dummy = new THREE.Object3D();
  function trackMark(x, z, h) {
    for (const s of [-1.45, 1.45]) {
      dummy.position.set(x + Math.cos(h) * s, 0.02, z - Math.sin(h) * s);
      dummy.rotation.set(0, h, 0);
      dummy.updateMatrix();
      tmMesh.setMatrixAt(tmI, dummy.matrix);
      tmI = (tmI + 1) % TM;
      tmMesh.count = Math.min(TM, tmMesh.count + 1);
    }
    tmMesh.instanceMatrix.needsUpdate = true;
  }
  // kuygan dog'lar
  const scorchTex = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, "rgba(20,16,12,.9)");
    gr.addColorStop(0.55, "rgba(30,24,18,.6)");
    gr.addColorStop(1, "rgba(30,24,18,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });
  const scorchMat = new THREE.MeshBasicMaterial({ map: scorchTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const scorchGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), scorches = [];
  function scorch(x, z, s) {
    const m = new THREE.Mesh(scorchGeo, scorchMat);
    m.position.set(x, 0.03, z);
    m.scale.set(s, 1, s);
    m.rotation.y = Math.random() * 6.28;
    scene.add(m);
    scorches.push(m);
    if (scorches.length > 24) scene.remove(scorches.shift());
  }
  const ringGeo = new THREE.RingGeometry(0.88, 1, 48).rotateX(-Math.PI / 2), rings = [];
  function ring(x, z, size) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x8f7d5c, transparent: true, opacity: 0.6, depthWrite: false }));
    m.position.set(x, 0.3, z);
    scene.add(m);
    rings.push({ m, age: 0, size });
  }
  const wrecks = [];
  let shake = 0, slow = 0, hurt = 0, boomT = 0, muzT = 0;

  // ovoz: masofaga qarab pasayadi, chap/o'ng quloqqa taqsimlanadi
  let camYaw = 0;
  function spat(name, x, z, vol = 1) {
    const dx = x - camera.position.x, dz = z - camera.position.z, d = Math.hypot(dx, dz);
    const pan = d > 0.5 ? ((dx * -Math.cos(camYaw) + dz * Math.sin(camYaw)) / d) * 0.8 : 0;
    sfx(name, { vol: vol * Math.max(0.08, 1 - d / 120), pan });
  }
  const eng = engine({ kind: "tank", base: 30, range: 55, vol: 0.08 });
  let engOn = true;
  const engStop = () => { if (engOn) { engOn = false; eng.stop(); } };

  // tank to'liq yo'q bo'ladi: olov shari, to'lqin, minora uchadi, bo'laklar, kuygan qoldiq tutab yonadi
  function explode(t, player) {
    if (t.dead) return;
    t.dead = true;
    const x = t.position.x, z = t.position.z, color = t.paint.color.getHex();
    t.traverse((m) => { if (m.isMesh && !m.material.isMeshBasicMaterial) m.material = CHAR; else if (m.isMesh) m.visible = false; });
    const tu = t.turret;
    scene.attach(tu);
    flyers.push({ o: tu, vx: rnd(-1, 1) * 4, vy: rnd(10, 14), vz: rnd(-1, 1) * 4, wx: rnd(-5, 5), wy: rnd(-6, 6), wz: rnd(-5, 5), rest: false, owner: t });
    fireball(x, 1.4, z, player ? 34 : 18, player ? 4.5 : 3, 4);
    sparks(x, 1.5, z, player ? 50 : 26, 20);
    puff(x, 1, z, player ? 18 : 9, 3.2, true, 3, 2.5);
    puff(x, 0.3, z, 10, 2.6, false, 1, 4);
    debris(x, 1.3, z, player ? 26 : 12, color, 11);
    ring(x, z, player ? 22 : 14);
    scorch(x, z, player ? 9 : 7);
    bLight.position.set(x, 3, z);
    boomT = 1;
    const d = Math.hypot(x - camera.position.x, z - camera.position.z);
    shake = Math.max(shake, (player ? 2.2 : 1.2) * Math.max(0.15, 1 - d / 70));
    if (player) slow = 0.6;
    spat("boom", x, z, player ? 1 : 0.75);
    wrecks.push({ t, x, z, age: 0, player });
    if (!player) buzz(30);
  }
  function muzzle(x, z, h, id) {
    const dx = Math.sin(h), dz = Math.cos(h), mx = x + dx * 4.1, mz = z + dz * 4.1;
    for (let k = 0; k < 5; k++) emit(glow, mx + dx * k * 0.25, BY, mz + dz * k * 0.25, dx * rnd(4, 10), rnd(0, 1), dz * rnd(4, 10), rnd(0.06, 0.12), 2.2 - k * 0.3, 0.5, WHITE, ORA, 1);
    for (let k = 0; k < 4; k++) emit(smoke, mx, BY, mz, dx * rnd(2, 5) + rnd(-1, 1), rnd(0.5, 1.5), dz * rnd(2, 5) + rnd(-1, 1), rnd(0.7, 1.2), 0.6, 2.2, GREY0, GREY1, 0.45, 0, 2);
    mLight.position.set(mx, BY + 0.5, mz);
    muzT = 0.07;
    spat("shoot", x, z, id === me ? 1 : 0.85);
  }

  // ── tanklar ──
  const tanks = [0, 1].map((k) => {
    const t = makeTank(COLORS[k]);
    const [x, z] = SPAWN[k];
    t.position.set(x, 0, z);
    t.rotation.y = Math.atan2(-x, -z);
    scene.add(t);
    return t;
  });
  let ot = tanks[other];
  // ── sherik rejimi: dushman tanklari to'lqinlari (yo'li urug'dan, joyi vaqtdan) ──
  const enemies = [];
  if (ctx.coop) {
    const clear = (x, z) => obs.every((o) => Math.hypot(x - o.x, z - o.z) > o.r + TR + 1);
    const segClear = (a, b) => obs.every((o) => {
      const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((o.x - a[0]) * dx + (o.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(a[0] + dx * t - o.x, a[1] + dz * t - o.z) > o.r + TR + 0.5;
    });
    // har 15 soniyada yangi to'lqin; tanklar STAY soniyadan keyin chekinadi — uzun o'yinda ham maydon to'lib ketmaydi
    for (let w = 0; w < WAVES; w++) for (let j = 0, n = Math.min(2 + w, 6 + (w % 3)); j < n; j++) {
      const id = w * 16 + j, er = rng((ctx.seed ^ Math.imul(id + 1, 2654435761)) >>> 0), pts = [];
      for (let tries = 0; pts.length < 4 && tries < 300; tries++) {
        const p = [(er() - 0.5) * 96, (er() - 0.5) * 96];
        if (!clear(p[0], p[1]) || (pts.length && !segClear(pts[pts.length - 1], p)) || (pts.length === 3 && !segClear(p, pts[0]))) continue;
        if (!pts.length && SPAWN.some(([sx, sz]) => Math.hypot(p[0] - sx, p[1] - sz) < 28)) continue; // boshlanishda yoniga tushmasin
        pts.push(p);
      }
      if (pts.length < 2) continue;
      const seg = pts.map((p, k) => { const n = pts[(k + 1) % pts.length]; return [p, n, Math.hypot(n[0] - p[0], n[1] - p[1])]; });
      enemies.push({ id, ts: 2 + w * 15 + j * 0.9, seg, len: seg.reduce((a, x) => a + x[2], 0), x: pts[0][0], z: pts[0][1], h: 0, mesh: null, dead: false, nf: 0 });
    }
  }
  const byId = new Map(enemies.map((e) => [e.id, e]));
  function place(e, gt) {
    let d = ((gt - e.ts) * ESP) % e.len;
    for (const [p, n, l] of e.seg) {
      if (d <= l) {
        const t = d / (l || 1);
        e.x = p[0] + (n[0] - p[0]) * t;
        e.z = p[1] + (n[1] - p[1]) * t;
        e.h = Math.atan2(n[0] - p[0], n[1] - p[1]);
        return;
      }
      d -= l;
    }
  }
  const myKills = [];
  // who: "me" — men, "bot" — robot sherik, null — internetdagi sherik (uning ro'yxati rt.k dan)
  function kill(e, who) {
    if (e.dead) return;
    e.dead = true;
    if (who === "me") myKills.push(e.id);
    if (who === "bot") bot.kills++;
    if (e.mesh) explode(e.mesh, false);
  }

  const my = { x: SPAWN[me][0], z: SPAWN[me][1], h: tanks[me].rotation.y, v: 0, thr: 0, hp: HP, cd: 0, alive: true, back: 0 };
  const opp = { x: SPAWN[other][0], z: SPAWN[other][1], h: ot.rotation.y, hp: HP, dead: false, back: 0 };
  const ghost = player({ angles: [2] }), shotQ = [], hitQ = []; // raqib harakati, o'qlari va zarbalari bir xil kechikish bilan ko'rsatiladi
  let oppRt = HP, oppDmg = 0; // raqib joni = min(o'zi aytgani, HP - men bergan zarar) — kechikishsiz ko'rinadi
  const bot = ctx.bot ? { x: opp.x, z: opp.z, h: opp.h, v: 0, cd: 2, err: 0, think: 0, gx: 0, gz: 0, move: 0, stuck: 0, rev: 0, kills: 0, fin: false, shot: 0 } : null;
  const botFinish = (v) => { if (bot && !bot.fin) { bot.fin = true; ctx.finishBot?.(v); } };

  // o'qlar: own 0 — meniki, 1 — raqib/sherik/robot, 2 — dushman
  const bulletGeo = new THREE.SphereGeometry(0.2, 8, 6).scale(1, 1, 3.2);
  const bulletMat = [new THREE.MeshBasicMaterial({ color: 0xffe3a0, toneMapped: false }), new THREE.MeshBasicMaterial({ color: 0xffe3a0, toneMapped: false }),
    new THREE.MeshBasicMaterial({ color: 0xff7a5a, toneMapped: false })];
  const bullets = [];
  // o'q qayergacha uchadi (devor/to'siq) — ikkala mijozda bir xil hisoblanadi
  function range(ox, oz, dx, dz) {
    let t = 90;
    if (dx > 0) t = Math.min(t, (A - ox) / dx);
    if (dx < 0) t = Math.min(t, (-A - ox) / dx);
    if (dz > 0) t = Math.min(t, (A - oz) / dz);
    if (dz < 0) t = Math.min(t, (-A - oz) / dz);
    for (const o of obs) {
      const cx = o.x - ox, cz = o.z - oz, p = cx * dx + cz * dz, rr = (o.r + 0.3) ** 2, d2 = cx * cx + cz * cz - p * p;
      if (cx * cx + cz * cz < rr) return 0;
      if (p > 0 && d2 < rr) t = Math.min(t, p - Math.sqrt(rr - d2));
    }
    return Math.max(0, t);
  }
  // kesmaning (a..b masofa) nuqtaga eng yaqin joyi
  function segHit(b, a0, a1, px, pz, rad) {
    const p = Math.max(a0, Math.min(a1, (px - b.ox) * b.dx + (pz - b.oz) * b.dz));
    return Math.hypot(b.ox + b.dx * p - px, b.oz + b.dz * p - pz) < rad;
  }
  function addBullet(s, own, sp = SPEED) {
    const [id, ox, oz, dx, dz, tf] = s;
    const mesh = new THREE.Mesh(bulletGeo, bulletMat[own]);
    mesh.position.set(ox, BY, oz);
    mesh.rotation.y = Math.atan2(dx, dz);
    scene.add(mesh);
    bullets.push({ id, ox, oz, dx, dz, tf, sp, own, max: range(ox, oz, dx, dz), prev: 0, mesh });
  }

  const myShots = [], myHits = [], seen = new Set(), gotHits = new Set();
  let shotId = 0;
  function fire() {
    const dx = Math.sin(my.h), dz = Math.cos(my.h);
    const s = [++shotId, +(my.x + dx * 3).toFixed(2), +(my.z + dz * 3).toFixed(2), +dx.toFixed(4), +dz.toFixed(4), +ctx.now().toFixed(3)];
    myShots.push(s);
    if (myShots.length > 8) myShots.shift();
    addBullet(s, 0);
    my.cd = 0.6;
    tanks[me].turret.position.z = -0.7; // otishdagi tepki
    my.v -= 2.5;
    shake = Math.max(shake, 0.25);
    muzzle(my.x, my.z, my.h, me);
  }

  // ── HUD ──
  const keys = {}, joy = { x: 0, y: 0 };
  let fireBtn = false;
  const onKey = (e) => {
    if (/INPUT|TEXTAREA/.test(e.target?.tagName)) return;
    const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "f" }[e.code];
    if (k) { keys[k] = e.type === "keydown"; e.preventDefault(); }
  };
  addEventListener("keydown", onKey);
  addEventListener("keyup", onKey);

  const hud = document.createElement("div");
  hud.className = "hud";
  hud.innerHTML = `<div class="vig" style="position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at center,transparent 45%,rgba(230,20,20,.7) 100%)"></div>
    <div class="tl"></div><div class="tr"></div><div class="center"></div><div class="bottom"></div>`;
  el.append(hud);
  const [vig, tl, tr, center, bottom] = hud.children;
  const hpBox = (box, name, color) => {
    box.innerHTML = `<div style="font-size:13px;opacity:.85"><span></span> <b style="opacity:.7"></b></div>
      <div style="width:min(34vw,150px);height:8px;background:#ffffff22;border-radius:4px;overflow:hidden;margin-top:4px">
      <i style="display:block;height:100%;width:100%;background:${color};transition:width .25s"></i></div>`;
    box.querySelector("span").textContent = name;
    return { bar: box.querySelector("i"), num: box.querySelector("b"), box, last: -1 };
  };
  const bars = [hpBox(tl, ctx.names[me] || "Siz", CSS[me]), hpBox(tr, ctx.names[other] || "Raqib", CSS[other])];
  const floats = [];
  function floatText(txt, x, y, z, color, size = 24, life = 1) {
    const d = document.createElement("div");
    d.textContent = txt;
    d.style.cssText = `position:absolute;left:0;top:0;font-size:${size}px;font-weight:900;color:${color};text-shadow:0 2px 10px #000b;will-change:transform,opacity`;
    hud.append(d);
    floats.push({ d, x, y, z, age: 0, life });
  }

  if (coarse) {
    const l = document.createElement("div"), r = document.createElement("div");
    l.className = "pad l";
    r.className = "pad r";
    l.innerHTML = `<div style="width:120px;height:120px;border-radius:50%;background:#ffffff1f;border:2px solid #ffffff40;position:relative;touch-action:none">
      <div style="position:absolute;left:35px;top:35px;width:50px;height:50px;border-radius:50%;background:#ffffffcc"></div></div>`;
    r.innerHTML = `<button style="width:84px;height:84px;font-size:30px">🎯</button>`;
    hud.append(l, r);
    const base = l.firstChild, knob = base.firstElementChild;
    const move = (e) => {
      const b = base.getBoundingClientRect(), dx = e.clientX - b.left - 60, dy = e.clientY - b.top - 60, d = Math.min(1, Math.hypot(dx, dy) / 50);
      const a = Math.atan2(dy, dx);
      joy.x = -Math.cos(a) * d;
      joy.y = -Math.sin(a) * d;
      knob.style.transform = `translate(${-joy.x * 40}px,${-joy.y * 40}px)`;
    };
    base.onpointerdown = (e) => { base.setPointerCapture(e.pointerId); move(e); };
    base.onpointermove = (e) => { if (base.hasPointerCapture(e.pointerId)) move(e); };
    base.onpointerup = base.onpointercancel = () => { joy.x = joy.y = 0; knob.style.transform = ""; };
    const fb = r.firstChild;
    fb.onpointerdown = (e) => { e.preventDefault(); fireBtn = true; fb.classList.add("on"); };
    fb.onpointerup = fb.onpointerleave = fb.onpointercancel = () => { fireBtn = false; fb.classList.remove("on"); };
  }

  let W = 1, H = 1;
  const resize = () => {
    W = el.clientWidth;
    H = Math.max(1, el.clientHeight);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    PSCALE.value = (H * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  };
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  resize();

  let over = false, finished = false, sentTimeout = false, acc = 0, raf = 0, last = performance.now(), lastCount = "";
  let finAt = 0, lastWave = 0, waveUntil = 0, beepN = -1;
  camYaw = my.h;
  const focus = { x: my.x, z: my.z };
  const trk = [{ x: my.x, z: my.z }, { x: opp.x, z: opp.z }];
  const finish = (v) => { if (!finished) { finished = true; finAt = performance.now(); ctx.finish(v); } };

  function damageMe(n) {
    if (!my.alive || finished || over) return;
    my.hp = Math.max(0, my.hp - n);
    hurt = 1;
    shake = Math.max(shake, 0.8);
    tanks[me].flash = 1;
    buzz(70);
    sfx("hurt");
    floatText(`-${n}`, my.x, 3.6, my.z, "#ff6b6b", 26);
    if (my.hp <= 0) {
      my.alive = false;
      explode(tanks[me], true);
      if (!ctx.coop) engStop();
      buzz([120, 60, 200]);
      if (ctx.coop) return void (my.back = ctx.now() + BACK); // sherik rejimida yangi tank keladi, o'yin vaqt tugaguncha davom etadi
      finish(0);
      botFinish(Math.max(0, opp.hp));
    }
  }
  function hitOpp(n, bx, bz, mine) {
    oppDmg += n;
    ot.flash = 1;
    floatText(`-${n}`, ot.position.x, 3.8, ot.position.z, "#ffd166", mine ? 28 : 22);
    if (mine) {
      floatText("✕", bx, BY, bz, "#fff", 30, 0.3);
      sfx("hit");
    } else spat("smallboom", bx, bz, 0.6);
  }
  function oppDies() {
    opp.dead = true;
    explode(ot, true);
    if (ctx.coop) return void (opp.back = ctx.now() + BACK);
    if (my.alive) finish(Math.max(0, my.hp));
    if (bot) botFinish(0);
  }
  /** Sherik rejimi: portlagan tank o'rniga boshlang'ich joyda yangisi. */
  function revive(k) {
    const [x, z] = SPAWN[k], s = k === me ? my : opp, old = wrecks.find((w) => w.t === tanks[k]), t = makeTank(COLORS[k]);
    if (old) Object.assign(old, { player: false, age: 9.1 }); // eski qoldiq yerga cho'kib yo'qoladi
    t.position.set(x, 0, z);
    t.rotation.y = Math.atan2(-x, -z);
    scene.add(t);
    tanks[k] = t;
    Object.assign(s, { x, z, h: t.rotation.y, v: 0, hp: HP, back: 0 });
    Object.assign(trk[k === me ? 0 : 1], { x, z });
    if (k === me) { my.alive = true; sfx("upgrade"); }
    else { ot = t; opp.dead = false; oppDmg = 0; if (bot) Object.assign(bot, { x, z, h: s.h, v: 0, cd: 2 }); }
    ring(x, z, 9);
  }

  function step(dt, playing) {
    const thr = playing ? Math.max(-1, Math.min(1, (keys.u ? 1 : 0) - (keys.d ? 1 : 0) + joy.y)) : 0;
    const turn = Math.max(-1, Math.min(1, (keys.l ? 1 : 0) - (keys.r ? 1 : 0) + joy.x));
    my.thr = thr;
    my.v += (thr * (thr > 0 ? 14 : 8) - my.v) * Math.min(1, dt * 3);
    if (playing) my.h += turn * 1.9 * dt;
    my.x += Math.sin(my.h) * my.v * dt;
    my.z += Math.cos(my.h) * my.v * dt;
    for (const o of obs) {
      const dx = my.x - o.x, dz = my.z - o.z, d = Math.hypot(dx, dz), min = o.r + TR;
      if (d < min && d > 0) { my.x = o.x + (dx / d) * min; my.z = o.z + (dz / d) * min; }
    }
    const push = (px, pz) => {
      const dx = my.x - px, dz = my.z - pz, d = Math.hypot(dx, dz);
      if (d < 2 * TR && d > 0) { my.x = px + (dx / d) * 2 * TR; my.z = pz + (dz / d) * 2 * TR; }
    };
    push(ot.position.x, ot.position.z); // tirik bo'lsa ham, qoldig'i bo'lsa ham
    for (const e of enemies) if (e.mesh && !e.dead) push(e.x, e.z);
    my.x = Math.max(-A + TR, Math.min(A - TR, my.x));
    my.z = Math.max(-A + TR, Math.min(A - TR, my.z));
    my.cd -= dt;
    if (playing && (keys.f || fireBtn) && my.cd <= 0) fire();
  }

  // ── robot: to'siqni aylanib o'tadi, oldindan mo'ljal oladi, ba'zan adashadi ──
  function botStep(dt) {
    let tx = 0, tz = 0, tvx = 0, tvz = 0, tgt = false;
    if (!ctx.coop) {
      if (my.alive && !finished) { tx = my.x; tz = my.z; tvx = Math.sin(my.h) * my.v; tvz = Math.cos(my.h) * my.v; tgt = true; }
    } else {
      let best = 1e9;
      for (const e of enemies) {
        if (!e.mesh || e.dead || e.mesh.scale.x < 1) continue;
        const d = Math.hypot(e.x - bot.x, e.z - bot.z);
        if (d < best) { best = d; tx = e.x; tz = e.z; tvx = Math.sin(e.h) * ESP; tvz = Math.cos(e.h) * ESP; tgt = true; }
      }
    }
    const dist = tgt ? Math.hypot(tx - bot.x, tz - bot.z) : 0;
    let aim = bot.h, los = false;
    if (tgt) {
      const tt = dist / SPEED;
      aim = Math.atan2(tx + tvx * tt - bot.x, tz + tvz * tt - bot.z) + bot.err;
      const dx = Math.sin(aim), dz = Math.cos(aim);
      los = range(bot.x + dx * 3, bot.z + dz * 3, dx, dz) + 3 >= dist - TR;
    }
    if ((bot.think -= dt) <= 0) {
      bot.think = rnd(0.7, 1.4);
      bot.err = rnd(-0.11, 0.11);
      if (!tgt) {
        const [cx, cz] = ctx.coop && my.alive ? [my.x, my.z] : [0, 0];
        bot.gx = Math.max(-A + 6, Math.min(A - 6, cx + rnd(-18, 18)));
        bot.gz = Math.max(-A + 6, Math.min(A - 6, cz + rnd(-18, 18)));
      } else if (bot.move <= 0) {
        bot.gx = tx;
        bot.gz = tz;
      }
    }
    const shooting = tgt && los && dist < 44 && bot.move <= 0;
    let want = shooting ? aim : Math.atan2(bot.gx - bot.x, bot.gz - bot.z);
    if (!shooting) {
      const fx = Math.sin(bot.h), fz = Math.cos(bot.h), lx = Math.cos(bot.h), lz = -Math.sin(bot.h);
      for (const o of obs) {
        const rx = o.x - bot.x, rz = o.z - bot.z, ahead = rx * fx + rz * fz, side = rx * lx + rz * lz;
        if (ahead > 0 && ahead < 9 && Math.abs(side) < o.r + TR + 1) want += (side > 0 ? -1 : 1) * (1 - ahead / 9) * 1.6;
      }
      if (Math.abs(bot.x + fx * 8) > A - 4 || Math.abs(bot.z + fz * 8) > A - 4) want = Math.atan2(-bot.x, -bot.z);
    }
    const d = angDiff(want, bot.h);
    let thr = shooting ? (dist < 14 ? -0.5 : 0.25) : Math.abs(d) > 1.3 ? 0.3 : 1;
    if (!shooting && tgt && dist < 12) thr = -0.6;
    if (bot.rev > 0) { bot.rev -= dt; thr = -1; }
    bot.h += Math.max(-1, Math.min(1, d * 3)) * 1.9 * dt * (bot.rev > 0 ? -1 : 1);
    bot.v += (thr * (thr > 0 ? 12 : 7) - bot.v) * Math.min(1, dt * 3);
    bot.stuck = thr > 0.5 && Math.abs(bot.v) < 1.5 ? bot.stuck + dt : 0;
    if (bot.stuck > 1.1) { bot.stuck = 0; bot.rev = 0.9; }
    bot.x += Math.sin(bot.h) * bot.v * dt;
    bot.z += Math.cos(bot.h) * bot.v * dt;
    for (const o of obs) {
      const dx = bot.x - o.x, dz = bot.z - o.z, dd = Math.hypot(dx, dz), min = o.r + TR;
      if (dd < min && dd > 0) { bot.x = o.x + (dx / dd) * min; bot.z = o.z + (dz / dd) * min; }
    }
    const dx = bot.x - my.x, dz = bot.z - my.z, dd = Math.hypot(dx, dz);
    if (dd < 2 * TR && dd > 0) { bot.x = my.x + (dx / dd) * 2 * TR; bot.z = my.z + (dz / dd) * 2 * TR; }
    bot.x = Math.max(-A + TR, Math.min(A - TR, bot.x));
    bot.z = Math.max(-A + TR, Math.min(A - TR, bot.z));
    bot.move -= dt;
    bot.cd -= dt;
    if (shooting && Math.abs(angDiff(aim, bot.h)) < 0.06 && bot.cd <= 0) {
      const fx = Math.sin(bot.h), fz = Math.cos(bot.h);
      addBullet([++bot.shot, bot.x + fx * 3, bot.z + fz * 3, fx, fz, ctx.now()], 1);
      muzzle(bot.x, bot.z, bot.h, other);
      ot.turret.position.z = -0.7;
      bot.cd = ctx.coop ? rnd(1.1, 1.7) : rnd(1.5, 2.3); // odamdan sekinroq otadi — yangi boshlovchi ham yuta olsin
      // otgandan keyin yon tomonga o'tib oladi — qotib turgan nishon bo'lmasin
      if (!ctx.coop && Math.random() < 0.6) {
        const a = Math.atan2(bot.x - tx, bot.z - tz) + (Math.random() < 0.5 ? 1 : -1) * rnd(0.7, 1.1), r = Math.max(18, Math.min(30, dist));
        bot.gx = Math.max(-A + 6, Math.min(A - 6, tx + Math.sin(a) * r));
        bot.gz = Math.max(-A + 6, Math.min(A - 6, tz + Math.cos(a) * r));
        bot.move = rnd(0.9, 1.6);
      }
    }
    Object.assign(opp, { x: bot.x, z: bot.z, h: bot.h });
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    const vdt = slow > 0 ? dt * 0.3 : dt; // portlashdagi sekinlashuv faqat ko'rinishga ta'sir qiladi
    slow -= dt;
    const now = ctx.now(), gt = now - ctx.t0;
    const playing = gt >= 0 && my.alive && !finished && !over;
    const botOn = bot && !opp.dead && !bot.fin && gt >= 0 && !over;
    for (acc += dt; acc >= STEP; acc -= STEP) {
      step(STEP, playing);
      if (botOn) botStep(STEP);
    }
    if (ctx.coop && !over && gt < LEN - 1) {
      if (!my.alive && now > my.back) revive(me);
      if (opp.dead && (bot ? now > opp.back : oppRt > 0)) revive(other);
    }
    if (gt >= LEN) {
      if (my.alive || ctx.coop) finish(ctx.coop ? myKills.length : Math.max(0, my.hp));
      if (bot && (!opp.dead || ctx.coop)) botFinish(ctx.coop ? bot.kills : Math.max(0, opp.hp));
    }
    if (gt < 0 && gt >= -3) {
      const c = Math.ceil(-gt);
      if (c !== beepN) { beepN = c; sfx("beep"); }
    } else if (gt >= 0 && gt < 2 && beepN !== 0) { beepN = 0; sfx("go"); }

    const gp = !bot && ghost.at(now, dt);
    if (gp && !opp.dead) {
      [opp.x, opp.z, opp.h] = gp;
      for (let i = shotQ.length - 1; i >= 0; i--) if (now >= shotQ[i][5] + ghost.delay) {
        const sh = shotQ.splice(i, 1)[0];
        addBullet([...sh.slice(0, 5), now], 1);
        muzzle(sh[1] - sh[3] * 3, sh[2] - sh[4] * 3, Math.atan2(sh[3], sh[4]), other);
        ot.turret.position.z = -0.7;
      }
    }
    // zarar o'q ko'zga tekkanda (ko'pi bilan 1.5 s keyin) yoziladi
    for (let i = hitQ.length - 1; i >= 0; i--) {
      const q = hitQ[i], fly = shotQ.some((s) => s[0] === q.id) || bullets.some((b) => b.own === 1 && b.id === q.id);
      if (fly && now < q.till && gt < LEN - 0.2) continue;
      hitQ.splice(i, 1);
      damageMe(q.dmg);
    }

    // dushmanlar: eng yaqin tirik tankka o'q uzadi
    const targets = [];
    if (my.alive && !finished) targets.push(my);
    if (!opp.dead && (bot || !targets.length)) targets.push(ot.position);
    for (const e of enemies) {
      if (e.dead || e.gone || gt < e.ts) continue;
      if (gt > e.ts + STAY) { // chekindi: tutun ichida g'oyib bo'ladi
        e.gone = true;
        if (e.mesh) { puff(e.x, 1.2, e.z, 9, 2.6, false, 1.5, 3); scene.remove(e.mesh); e.mesh = null; }
        continue;
      }
      place(e, gt);
      if (!e.mesh) {
        e.mesh = makeTank(OLIVE);
        e.mesh.rotation.y = e.h;
        scene.add(e.mesh);
        e.nf = gt + 1.5 + (e.id % 5) * 0.4;
      }
      e.mesh.position.set(e.x, 0, e.z);
      e.mesh.rotation.y += angDiff(e.h, e.mesh.rotation.y) * Math.min(1, dt * 6);
      e.mesh.scale.setScalar(Math.min(1, (gt - e.ts) * 2));
      let aimAt = null, bd = 1e9;
      for (const p of targets) { const d = Math.hypot(p.x - e.x, p.z - e.z); if (d < bd) { bd = d; aimAt = p; } }
      if (!aimAt) continue;
      const aim = Math.atan2(aimAt.x - e.x, aimAt.z - e.z);
      e.mesh.turret.rotation.y = angDiff(aim, e.mesh.rotation.y);
      if (!over && gt >= e.nf && bd < 45) {
        e.nf = gt + 3.4;
        const dx = Math.sin(aim), dz = Math.cos(aim);
        addBullet([0, e.x + dx * 3, e.z + dz * 3, dx, dz, now], 2, ESPEED);
        muzzle(e.x, e.z, aim, -1);
      }
    }
    if (finished && !over && !sentTimeout && gt > LEN + 25) { sentTimeout = true; ctx.timeout(); }

    // o'qlar: joyi vaqtdan hisoblanadi
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i], d = Math.min(b.max, (now - b.tf) * b.sp);
      let hit = false;
      if (ctx.coop && b.own !== 2) {
        // dushmanni faqat o'z o'qim (yoki robot) o'ldiradi; internetdagi sherik o'qi faqat portlaydi — o'limni uning rt.k keltiradi
        const e = enemies.find((e) => e.mesh && !e.dead && segHit(b, b.prev, d, e.x, e.z, TR + 0.3));
        if (e) {
          hit = true;
          if (b.own === 0) { kill(e, "me"); floatText("✕", e.x, BY, e.z, "#fff", 30, 0.3); sfx("hit"); }
          else if (bot) kill(e, "bot");
        }
      }
      if (!hit && !ctx.coop && b.own === 0 && !opp.dead && segHit(b, b.prev, d, ot.position.x, ot.position.z, TR + 0.3)) {
        // otgan hal qiladi: men ko'rgan tegish = tegish
        hit = true;
        hitOpp(DMG, b.ox + b.dx * d, b.oz + b.dz * d, true);
        if (!bot) { myHits.push([b.id, DMG]); if (myHits.length > 16) myHits.shift(); }
      }
      const hurtsMe = b.own === 2 || (!ctx.coop && b.own === 1);
      if (!hit && hurtsMe && my.alive && segHit(b, b.prev, d, my.x, my.z, TR + 0.3)) {
        hit = true;
        // internetdagi raqib o'qi: zararni u yuboradi (rt.hits); bu yerda faqat uchqun
        if (b.own === 2 || bot) damageMe(b.own === 2 ? EDMG : DMG);
      }
      if (!hit && b.own === 2 && !opp.dead && segHit(b, b.prev, d, ot.position.x, ot.position.z, TR + 0.3)) {
        hit = true;
        if (bot) hitOpp(EDMG, b.ox + b.dx * d, b.oz + b.dz * d, false);
      }
      b.prev = d;
      const bx = b.ox + b.dx * d, bz = b.oz + b.dz * d;
      b.mesh.position.set(bx, BY, bz);
      if (!hit && d < b.max) emit(glow, bx, BY, bz, 0, 0, 0, 0.12, 0.7, 0.15, b.own === 2 ? ORA : YEL, RED, 0.7);
      if (hit || d >= b.max) {
        sparks(bx, BY, bz, hit ? 16 : 9, hit ? 13 : 9);
        fireball(bx, BY, bz, hit ? 6 : 3, hit ? 1.4 : 0.9, 1.5);
        puff(bx, BY - 0.5, bz, hit ? 4 : 3, hit ? 1.4 : 1.6, hit, 1.2, 0.8);
        if (hit) debris(bx, BY, bz, 3, 0x3a3631, 6);
        else spat("smallboom", bx, bz, 0.45);
        scene.remove(b.mesh);
        bullets.splice(i, 1);
      }
    }
    opp.hp = Math.max(0, Math.min(oppRt, HP - oppDmg));
    if (!opp.dead && opp.hp <= 0) oppDies();

    // ── ko'rinish ──
    const mt = tanks[me];
    if (my.alive) {
      mt.position.set(my.x, 0, my.z);
      mt.rotation.y = my.h;
      mt.turret.position.z += (-0.25 - mt.turret.position.z) * Math.min(1, dt * 10);
    }
    if (!opp.dead) {
      ot.position.x = opp.x;
      ot.position.z = opp.z;
      ot.rotation.y = opp.h;
      ot.turret.position.z += (-0.25 - ot.turret.position.z) * Math.min(1, dt * 10);
    }
    // izlar, chang, shikast tutuni/olovi
    [[mt, my.alive, my.hp], [ot, !opp.dead, opp.hp]].forEach(([tk, alive, hp], k) => {
      if (!alive) return;
      const p = trk[k], x = tk.position.x, z = tk.position.z, mv = Math.hypot(x - p.x, z - p.z);
      if (mv > 0.6) {
        trackMark(x, z, tk.rotation.y);
        if (mv < 3 && Math.random() < 0.5) puff(x - Math.sin(tk.rotation.y) * 2.4, 0.2, z - Math.cos(tk.rotation.y) * 2.4, 1, 1.3, false, 0.8, 0.6);
        p.x = x; p.z = z;
      }
      if (tk.flash > 0) {
        tk.flash = Math.max(0, tk.flash - dt * 5);
        tk.paint.emissive.setRGB(tk.flash, tk.flash * 0.75, tk.flash * 0.6);
      }
      const rx = x - Math.sin(tk.rotation.y) * 1.3, rz = z - Math.cos(tk.rotation.y) * 1.3;
      const bad = hp < HP / 4;
      if (hp < HP / 2 && Math.random() < vdt * (bad ? 14 : 6)) puff(rx, 1.7, rz, 1, bad ? 1.3 : 1, bad, 2.5, 0.4);
      if (hp < 25 && Math.random() < vdt * 16) emit(glow, rx + rnd(-0.4, 0.4), 1.7, rz + rnd(-0.4, 0.4), 0, rnd(1.5, 3), 0, rnd(0.25, 0.5), 0.9, 0.3, YEL, RED, 0.9);
    });
    // qoldiqlar yonadi va tutaydi; dushman qoldiqlari keyin yerga botib yo'qoladi
    let fireAt = null;
    for (let i = wrecks.length - 1; i >= 0; i--) {
      const w = wrecks[i];
      w.age += vdt;
      const burning = w.age < (w.player ? 25 : 7);
      if (Math.random() < vdt * (w.age < 4 ? 14 : burning ? 7 : 2)) puff(w.x + rnd(-0.6, 0.6), 1.6, w.z + rnd(-0.6, 0.6), 1, 1.6, true, 3.2, 0.5);
      if (burning && Math.random() < vdt * (w.age < 3 ? 30 : 12)) emit(glow, w.x + rnd(-1, 1), 1.3, w.z + rnd(-1.4, 1.4), rnd(-0.3, 0.3), rnd(1.5, 3.5), rnd(-0.3, 0.3), rnd(0.3, 0.6), 1.4, 0.4, YEL, RED, 0.9);
      if (burning && (w.player || !fireAt)) fireAt = w;
      if (!w.player && w.age > 9) {
        w.t.position.y -= dt * 0.8;
        if (w.t.position.y < -3) {
          scene.remove(w.t);
          for (let j = flyers.length - 1; j >= 0; j--) if (flyers[j].owner === w.t) { scene.remove(flyers[j].o); flyers.splice(j, 1); }
          wrecks.splice(i, 1);
        }
      }
    }
    fLight.intensity = fireAt ? 14 + Math.random() * 12 : 0;
    if (fireAt) fLight.position.set(fireAt.x, 2.2, fireAt.z);
    for (const f of flyers) {
      if (f.rest) continue;
      f.vy -= 22 * vdt;
      f.o.position.x += f.vx * vdt; f.o.position.y += f.vy * vdt; f.o.position.z += f.vz * vdt;
      f.o.rotation.x += f.wx * vdt; f.o.rotation.y += f.wy * vdt; f.o.rotation.z += f.wz * vdt;
      if (Math.random() < vdt * 25) puff(f.o.position.x, f.o.position.y, f.o.position.z, 1, 0.9, true, 0.5, 0.2);
      if (f.o.position.y < 0.35 && f.vy < 0) {
        f.o.position.y = 0.35;
        if (f.vy > -4) { f.rest = true; f.o.rotation.x *= 0.3; f.o.rotation.z *= 0.3; }
        f.vy *= -0.3; f.vx *= 0.5; f.vz *= 0.5; f.wx *= 0.4; f.wy *= 0.4; f.wz *= 0.4;
        puff(f.o.position.x, 0.3, f.o.position.z, 4, 1.6, false, 1, 1.5);
        spat("crash", f.o.position.x, f.o.position.z, 0.35);
      }
    }
    for (let i = chunks.length - 1; i >= 0; i--) {
      const c = chunks[i];
      if ((c.age += vdt) > c.life) { chunks.splice(i, 1); continue; }
      c.vy -= 22 * vdt;
      c.x += c.vx * vdt; c.y += c.vy * vdt; c.z += c.vz * vdt;
      c.rx += c.wx * vdt; c.ry += c.wy * vdt; c.rz += c.wz * vdt;
      if (c.y < c.s / 2) { c.y = c.s / 2; c.vy *= -0.35; c.vx *= 0.6; c.vz *= 0.6; c.wx *= 0.5; c.wy *= 0.5; c.wz *= 0.5; }
      if (c.burn && c.age < 1.4 && Math.random() < vdt * 20) emit(smoke, c.x, c.y, c.z, 0, 0.6, 0, 0.8, 0.4, 1.1, SMK0, SMK1, 0.5);
    }
    for (let k = 0; k < chunks.length; k++) {
      const c = chunks[k], s = c.s * Math.min(1, (c.life - c.age) * 2);
      cmesh.setMatrixAt(k, m4.compose(v3.set(c.x, c.y, c.z), q.setFromEuler(eul.set(c.rx, c.ry, c.rz)), new THREE.Vector3(s, s * 0.6, s)));
      cmesh.setColorAt(k, cc.set(c.c));
    }
    cmesh.count = chunks.length;
    cmesh.instanceMatrix.needsUpdate = true;
    if (cmesh.instanceColor) cmesh.instanceColor.needsUpdate = true;
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i], k = (r.age += vdt) / 0.55;
      if (k >= 1) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); continue; }
      r.m.scale.setScalar(1 + r.size * (1 - (1 - k) ** 3));
      r.m.material.opacity = 0.6 * (1 - k);
    }
    stepParts(glow, vdt);
    stepParts(smoke, vdt);
    muzT -= dt;
    mLight.intensity = muzT > 0 ? 60 : 0;
    boomT = Math.max(0, boomT - vdt * 1.6);
    bLight.intensity = 260 * boomT * boomT;

    // kamera: o'lsam — raqib/sherik (yoki robot)ni kuzataman
    const spect = (finished || !my.alive) && !opp.dead && !over;
    const kf = 1 - Math.exp(-4 * dt);
    if (spect) {
      focus.x += (ot.position.x - focus.x) * kf;
      focus.z += (ot.position.z - focus.z) * kf;
      camYaw += angDiff(ot.rotation.y, camYaw) * kf;
    } else if (my.alive) {
      focus.x = my.x;
      focus.z = my.z;
      camYaw += angDiff(my.h, camYaw) * kf;
    }
    shake = Math.max(0, shake - dt * 2.2);
    const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake * 0.6, sz = (Math.random() - 0.5) * shake;
    const back = my.alive || spect ? 13 : 17; // tank portlasa — kamera biroz uzoqlashadi
    camera.position.set(focus.x - Math.sin(camYaw) * back + sx, 8.5 + (back - 13) * 0.4 + sy, focus.z - Math.cos(camYaw) * back + sz);
    camera.lookAt(focus.x + Math.sin(camYaw) * 5, 1, focus.z + Math.cos(camYaw) * 5);
    renderer.render(scene, camera);
    if (engOn) eng.set(Math.min(1, Math.abs(my.v) / 14), playing ? Math.abs(my.thr) : 0);

    // HUD
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      if ((f.age += dt) > f.life) { f.d.remove(); floats.splice(i, 1); continue; }
      v3.set(f.x, f.y + f.age * 1.6, f.z).project(camera);
      if (v3.z > 1) { f.d.style.opacity = 0; continue; }
      const pop = 1 + 0.5 * Math.max(0, 0.15 - f.age) / 0.15;
      f.d.style.transform = `translate(${(v3.x * 0.5 + 0.5) * W}px,${(-v3.y * 0.5 + 0.5) * H}px) translate(-50%,-50%) scale(${pop})`;
      f.d.style.opacity = Math.min(1, (f.life - f.age) / (f.life * 0.4));
    }
    hurt = Math.max(0, hurt - dt * 1.8);
    const low = my.alive && my.hp <= HP / 4 && gt >= 0 && !finished ? 0.3 + 0.15 * Math.sin(t / 160) : 0;
    vig.style.opacity = Math.max(hurt, low).toFixed(3);
    [my.alive ? my.hp : 0, opp.hp].forEach((hp, k) => {
      const b = bars[k];
      if (b.last === hp) return;
      b.last = hp;
      b.bar.style.width = `${(100 * hp) / HP}%`;
      b.num.textContent = hp;
      b.box.animate?.([{ transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 220 });
    });
    const rem = Math.max(0, Math.ceil(LEN - Math.max(0, gt)));
    const wave = Math.max(1, Math.min(WAVES, Math.floor((gt - 2) / 15) + 1));
    if (ctx.coop && gt >= 2 && wave !== lastWave) { lastWave = wave; waveUntil = gt + 1.6; sfx("wave"); }
    const team = enemies.filter((e) => e.dead).length;
    const who = bot ? "Robotni" : ctx.coop ? "Sherigingizni" : "Raqibni";
    bottom.textContent = spect ? `👀 ${who} kuzatyapsiz · Natijani kutamiz...`
      : `⏱ ${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, "0")}` + (ctx.coop ? ` · 🌊 ${wave} · 💥 Jami: ${team} / ${ctx.target}` : "");
    const done = !my.alive && !ctx.coop ? "💥 Tankingiz yo'q qilindi" : ctx.coop ? `⏱ Vaqt tugadi · 💥 ${myKills.length} ta` : opp.dead ? "🏆 Raqib yo'q qilindi!" : "⏱ Vaqt tugadi";
    const count = over ? "" : gt < -3 ? "Tayyorlaning..." : gt < 0 ? String(Math.ceil(-gt)) : gt < 1 ? "GO!"
      : !my.alive && my.back && !finished ? `💥 Tank yo'q bo'ldi\nYangisi: ${Math.max(1, Math.ceil(my.back - now))}`
      : finished || !my.alive ? (spect && performance.now() - finAt > 2500 ? "" : done + "\nNatijani kutamiz...")
      : gt < waveUntil ? `🌊 To'lqin ${wave}` : "";
    if (count !== lastCount) {
      center.textContent = count;
      center.className = `center pop${count.length > 4 ? " small" : ""}`;
      lastCount = count;
    }
  }
  raf = requestAnimationFrame(frame);

  return {
    fast: true,
    get debug() { return enemies.filter((e) => e.mesh && !e.dead).map((e) => [e.id, +e.x.toFixed(2), +e.z.toFixed(2)]); },
    get info() { return { me: my.hp, opp: opp.hp, x: my.x, z: my.z, h: my.h, ox: ot.position.x, oz: ot.position.z, alive: my.alive, oppDead: opp.dead, finished, bot: bot && { x: +bot.x.toFixed(1), z: +bot.z.toFixed(1), kills: bot.kills, fin: bot.fin }, parts: glow.list.length + smoke.list.length }; },
    get rt() {
      const r = { hp: Math.max(0, my.hp), shots: myShots };
      if (ctx.coop) r.k = myKills;
      else r.hits = myHits;
      return r;
    },
    get pose() { return my.alive ? [+my.x.toFixed(2), +my.z.toFixed(2), +my.h.toFixed(3)] : null; },
    update(s) {
      over = !!s.over;
      if (bot) return; // robot rejimi: raqib shu yerda yashaydi
      const r = s.rt?.[other];
      if (!r || !Number.isFinite(r.hp)) return;
      ghost.push(r.tr);
      oppRt = Math.max(0, Math.min(HP, r.hp));
      const now = ctx.now();
      for (const sh of Array.isArray(r.shots) ? r.shots : []) {
        if (!Array.isArray(sh) || sh.length !== 6 || !sh.every(Number.isFinite) || seen.has(sh[0])) continue;
        seen.add(sh[0]);
        if (now - sh[5] < 3) shotQ.push(sh); // eskirganini o'tkazib yuboramiz
      }
      // raqib menga tekkanini aytdi — har bir o'q faqat bir marta
      if (!ctx.coop && Array.isArray(r.hits)) for (const h of r.hits) {
        if (!Array.isArray(h) || h.length !== 2 || !h.every(Number.isFinite) || gotHits.has(h[0])) continue;
        gotHits.add(h[0]);
        hitQ.push({ id: h[0], dmg: Math.max(0, Math.min(DMG, h[1])), till: now + 1.5 });
      }
      if (Array.isArray(r.k)) for (const id of r.k) if (byId.has(id)) kill(byId.get(id), null);
    },
    destroy() {
      cancelAnimationFrame(raf);
      engStop();
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKey);
      ro.disconnect();
      renderer.dispose();
      el.innerHTML = "";
    },
  };
}
