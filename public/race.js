// 🏎 3D Poyga: har kim o'z mashinasini o'zi hisoblaydi, serverga joylashuvini yuboradi.
// Fizika qat'iy qadam bilan (1/120 s): tezlik kadrlar soniga bog'liq emas.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { sfx, engine } from "./sfx.js";
import { player } from "./net.js";

const N = 800, HALF = 8, KERB = 1.4, WALL = HALF + KERB + 6, STEP = 1 / 120;
const PAINT = [0xff5470, 0x4da3ff];
const GEARS = [13, 23, 34, 46, 60, 82]; // har uzatmaning eng katta tezligi (m/s) — dvigatel ovozi uchun
const UP = new THREE.Vector3(0, 1, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Zarralar: har biri o'z rangi va shaffofligi bilan (RGBA), og'irlik va havo qarshiligi bilan
function particles(scene, map, { max, size, additive = false }) {
  const pos = new Float32Array(max * 3).fill(-999), col = new Float32Array(max * 4), vel = new Float32Array(max * 3);
  const life = new Float32Array(max), ttl = new Float32Array(max), a0 = new Float32Array(max), grav = new Float32Array(max), drag = new Float32Array(max);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 4));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    map, size, transparent: true, depthWrite: false, vertexColors: true,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  }));
  pts.frustumCulled = false;
  scene.add(pts);
  let n = 0, alive = 0;
  return {
    spawn(x, y, z, vx, vy, vz, t, [r, g, b], a = 1, gr = 0, dr = 1) {
      const i = n++ % max;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
      col[i * 4] = r; col[i * 4 + 1] = g; col[i * 4 + 2] = b; col[i * 4 + 3] = a;
      life[i] = ttl[i] = t;
      a0[i] = a;
      grav[i] = gr;
      drag[i] = dr;
      alive = max;
    },
    update(dt) {
      if (!alive) return;
      let any = 0;
      for (let i = 0; i < max; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt;
        if (life[i] <= 0) { pos[i * 3 + 1] = -999; col[i * 4 + 3] = 0; continue; }
        any = 1;
        const k = Math.exp(-drag[i] * dt);
        vel[i * 3] *= k;
        vel[i * 3 + 1] = vel[i * 3 + 1] * k - grav[i] * dt;
        vel[i * 3 + 2] *= k;
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        if (pos[i * 3 + 1] < 0.08) { pos[i * 3 + 1] = 0.08; vel[i * 3 + 1] *= -0.35; } // yerga tegib sakraydi
        col[i * 4 + 3] = a0[i] * Math.min(1, (life[i] / ttl[i]) * 1.6);
      }
      if (!any) alive = 0;
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
  };
}

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function noise(g, w, h, base, spread, n) {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const v = (Math.random() - 0.5) * spread;
    g.fillStyle = `rgba(${v > 0 ? "255,255,255" : "0,0,0"},${Math.abs(v)})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

const stripes = (a, b) => canvasTex(8, 64, (g) => { g.fillStyle = a; g.fillRect(0, 0, 8, 32); g.fillStyle = b; g.fillRect(0, 32, 8, 32); }, true);

function makeCar(color) {
  const car = new THREE.Group(), body = new THREE.Group();
  car.add(body);
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.3, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0c1220, metalness: 0.6, roughness: 0.08 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x16161c, roughness: 0.8 });
  // yon profil (uzunlik, balandlik) kenglikka cho'ziladi: +z — mashinaning oldi
  const side = (pts, width, b = 0.08) => {
    const s = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v)));
    const g = new THREE.ExtrudeGeometry(s, { depth: width - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 4 });
    return g.rotateY(-Math.PI / 2).translate(width / 2 - b, 0, 0);
  };
  body.add(new THREE.Mesh(side([[-2.2, 0.38], [-2.3, 0.72], [-1.9, 0.9], [-1.2, 0.96], [1.3, 0.92], [2.15, 0.72], [2.35, 0.5], [2.2, 0.38]], 2.0, 0.2), paint));
  body.add(new THREE.Mesh(side([[-1.25, 0.95], [-0.45, 1.36], [0.45, 1.38], [1.3, 0.92]], 1.4, 0.14), glass));
  const roof = new THREE.Mesh(side([[-0.42, 1.38], [0.44, 1.4], [0.38, 1.46], [-0.36, 1.45]], 1.2, 0.05), paint);
  body.add(roof);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.5), dark);
  wing.position.set(0, 1.25, -2.0);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 0.25), dark);
  diffuser.position.set(0, 0.42, -2.3);
  body.add(wing, diffuser);
  for (const x of [-0.45, 0.45]) {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x999999, metalness: 0.9, roughness: 0.3 }));
    ex.position.set(x, 0.45, -2.42);
    body.add(ex);
  }
  for (const x of [-0.6, 0.6]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.2), dark);
    p.position.set(x, 1.08, -2.0);
    body.add(p);
  }
  const lamp = (c, x, z, k) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.06), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k }));
    m.position.set(x, 0.72, z);
    body.add(m);
    return m;
  };
  lamp(0xfff6d8, 0.6, 2.3, 2);
  lamp(0xfff6d8, -0.6, 2.3, 2);
  car.tail = [lamp(0xff2a3a, 0.62, -2.33, 0.6), lamp(0xff2a3a, -0.62, -2.33, 0.6)];
  body.traverse((m) => (m.castShadow = true));

  const tire = new THREE.CylinderGeometry(0.46, 0.46, 0.4, 20).rotateZ(Math.PI / 2);
  const rim = new THREE.CylinderGeometry(0.28, 0.28, 0.42, 10).rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcfd3dc, metalness: 0.8, roughness: 0.3 });
  car.wheels = [[1.0, 1.42], [-1.0, 1.42], [1.0, -1.42], [-1.0, -1.42]].map(([x, z]) => {
    const pivot = new THREE.Group(), w = new THREE.Group();
    const t = new THREE.Mesh(tire, dark);
    t.castShadow = true;
    w.add(t, new THREE.Mesh(rim, rimMat));
    pivot.position.set(x, 0.46, z);
    pivot.add(w);
    car.add(pivot);
    return { pivot, w, front: z > 0 };
  });
  car.flame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 8).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x7cc8ff, transparent: true, opacity: 0.85 }));
  car.flame.position.set(0, 0.5, -2.7);
  car.add(car.flame);
  car.body = body;
  return car;
}

function nameTag(text, color) {
  const tex = canvasTex(256, 64, (g) => {
    g.fillStyle = "#0f0f13cc";
    g.beginPath();
    g.roundRect(8, 10, 240, 44, 22);
    g.fill();
    g.font = "800 28px Manrope, sans-serif";
    g.textAlign = "center";
    g.fillStyle = color;
    g.fillText(text.slice(0, 14), 128, 42);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  s.scale.set(5, 1.25, 1);
  s.position.y = 3.2;
  return s;
}

export function mount(el, ctx) {
  const R = rng(ctx.seed), me = ctx.me, other = 1 - me;
  const touch = matchMedia("(pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.75 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.append(renderer.domElement);

  const scene = new THREE.Scene();
  const HORIZON = new THREE.Color(0xdbe9f7);
  scene.fog = new THREE.Fog(HORIZON, 150, 1100);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  // osmon: gradient gumbaz
  const skyGeo = new THREE.SphereGeometry(1500, 32, 16), top = new THREE.Color(0x4f8fe6), cols = [];
  for (let i = 0; i < skyGeo.attributes.position.count; i++) {
    const c = HORIZON.clone().lerp(top, Math.pow(Math.max(0, skyGeo.attributes.position.getY(i) / 1500), 0.6));
    cols.push(c.r, c.g, c.b);
  }
  skyGeo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  scene.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));

  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x5a7a4a, 0.9));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 });
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);
  const SUN_OFF = new THREE.Vector3(60, 90, 30);

  // ── trassa: urug'dan (seed) — ikkala o'yinchida bir xil ──
  const ctrl = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r = 150 + (R() - 0.5) * 100;
    ctrl.push(new THREE.Vector3(Math.cos(a) * r * 1.35, 0, Math.sin(a) * r));
  }
  const P = new THREE.CatmullRomCurve3(ctrl, true, "centripetal").getSpacedPoints(N).slice(0, N);
  const NRM = P.map((_, i) => {
    const t = P[(i + 1) % N].clone().sub(P[(i - 1 + N) % N]).normalize();
    return new THREE.Vector3(-t.z, 0, t.x);
  });
  const segLen = P[0].distanceTo(P[1]);
  const TAN = NRM.map((n) => new THREE.Vector3(n.z, 0, -n.x)); // harakat yo'nalishi
  // burilish: 24 nuqta oldinga yo'nalish qanchaga o'zgaradi (+ — o'ngga, NRM tomonga)
  const LOOK = 24;
  const ANG = P.map((_, i) => {
    const j = (i + LOOK) % N, a = TAN[i].angleTo(TAN[j]);
    return TAN[j].dot(NRM[i]) > 0 ? a : -a;
  });
  // jamoa poygasi: "oltin vaqt" — o'rtacha ~120 km/soat bilan hamma aylana (trassa uzunligiga qarab)
  const LAPS = ctx.len || 3, PAR = (segLen * N * LAPS) / 33;
  const pct = (time) => ((time / PAR) * 100).toFixed(1);
  const WHO = ctx.coop ? "Sherigingizni" : "Raqibni";

  // trassa bo'ylab lenta: a..b — markazdan yon masofa, ya..yb — balandlik (a=b bo'lsa — devor)
  const ribbon = (a, b, ya, yb, mat, vScale) => {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const p = P[i % N], n = NRM[i % N];
      pos.push(p.x + n.x * a, ya, p.z + n.z * a, p.x + n.x * b, yb, p.z + n.z * b);
      uv.push(0, (i * segLen) / vScale, 1, (i * segLen) / vScale);
      if (i < N) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const asphalt = canvasTex(256, 256, (g, w, h) => {
    noise(g, w, h, "#3a3d46", 0.16, 9000);
    g.fillStyle = "#f4f4f6";
    g.fillRect(14, 0, 5, h);
    g.fillRect(w - 19, 0, 5, h);
    g.fillRect(w / 2 - 2, 0, 4, h * 0.45);
  }, true);
  ribbon(-HALF, HALF, 0.02, 0.02, new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.92 }), 12);
  const kerbMat = new THREE.MeshStandardMaterial({ map: stripes("#e8384f", "#f2f2f2"), roughness: 0.7 });
  ribbon(HALF, HALF + KERB, 0.05, 0.05, kerbMat, 5);
  ribbon(-HALF - KERB, -HALF, 0.05, 0.05, kerbMat, 5);
  // devorlar: urilsa — sakrab qaytadi
  const wallMat = new THREE.MeshStandardMaterial({ map: stripes("#d8364a", "#f0f0f0"), roughness: 0.6, side: THREE.DoubleSide });
  for (const s of [-1, 1]) ribbon(s * WALL, s * WALL, 0, 1.1, wallMat, 16).castShadow = true;

  const grass = canvasTex(256, 256, (g, w, h) => noise(g, w, h, "#6aa84f", 0.18, 14000), true);
  grass.repeat.set(160, 160);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1000, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }));
  ground.receiveShadow = true;
  scene.add(ground);

  // obyektni trassa nuqtasiga qo'yish: lokal +z — harakat yo'nalishi
  const orient = (obj, i) => {
    obj.position.set(P[i].x, 0, P[i].z);
    obj.rotation.y = Math.atan2(NRM[i].z, -NRM[i].x);
  };
  const checker = canvasTex(128, 16, (g) => {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? "#111" : "#fff"; g.fillRect(x * 8, y * 8, 8, 8); }
  });
  const gate = new THREE.Group();
  const line = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: checker }));
  line.position.y = 0.04;
  gate.add(line);
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x24242c, roughness: 0.5 });
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7, 0.6), pillarMat);
    p.position.set(s * (WALL - 0.5), 3.5, 0);
    p.castShadow = true;
    gate.add(p);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(WALL * 2, 1.2, 0.5), pillarMat);
  beam.position.y = 7;
  beam.castShadow = true;
  gate.add(beam);
  const lights = [-2, 0, 2].map((x) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0x000000 }));
    m.position.set(x, 7, -0.26);
    m.rotation.y = Math.PI;
    gate.add(m);
    return m.material;
  });
  orient(gate, 0);
  scene.add(gate);

  // tribuna start yonida
  const stand = new THREE.Group();
  const crowd = new THREE.MeshStandardMaterial({ map: canvasTex(128, 32, (g, w, h) => {
    g.fillStyle = "#2a2d38";
    g.fillRect(0, 0, w, h);
    // tomoshabinlar qatorlari (tasodifiy shovqin emas — uzoqdan "jimirlab" ko'rinmasin)
    for (let y = 2; y < h; y += 8) for (let x = 1; x < w; x += 4) { g.fillStyle = `hsl(${Math.random() * 360},45%,62%)`; g.fillRect(x, y + (x % 3), 3, 5); }
  }) });
  for (let k = 0; k < 4; k++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(40, 1.2, 2.2), [pillarMat, pillarMat, pillarMat, pillarMat, pillarMat, crowd]);
    step.position.set(0, 0.6 + k * 1.2, k * 2.2);
    step.castShadow = step.receiveShadow = true;
    stand.add(step);
  }
  const shade = new THREE.Mesh(new THREE.BoxGeometry(42, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xf2f2f2 }));
  shade.position.set(0, 7.5, 3.5);
  shade.castShadow = true;
  stand.add(shade);
  stand.position.copy(P[20]).addScaledVector(NRM[20], -(WALL + 6));
  stand.rotation.y = Math.atan2(-NRM[20].x, -NRM[20].z);
  scene.add(stand);

  // tezlatgichlar
  const BOOST = [0.2, 0.45, 0.7, 0.9].map((f) => Math.floor(f * N));
  const arrow = canvasTex(64, 64, (g) => {
    g.fillStyle = "#ffb020";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#fff";
    g.beginPath();
    [[32, 8], [56, 34], [42, 34], [42, 56], [22, 56], [22, 34], [8, 34]].forEach(([x, y]) => g.lineTo(x, y));
    g.fill();
  });
  const padMat = new THREE.MeshStandardMaterial({ map: arrow, emissive: 0xffb020, emissiveIntensity: 0.4 });
  for (const b of BOOST) {
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 1.1, 5).rotateX(-Math.PI / 2), padMat);
    orient(pad, b);
    pad.rotation.y += Math.PI; // rasmning tepasi harakat tomonga qarasin
    pad.position.y = 0.06;
    scene.add(pad);
  }

  // daraxtlar (trassadan uzoqda), bulutlar, tog'lar
  const far = (x, z, d) => P.every((p, i) => i % 8 || (p.x - x) ** 2 + (p.z - z) ** 2 > d * d);
  const trees = [];
  for (let k = 0; k < 1400 && trees.length < 240; k++) {
    const x = (R() - 0.5) * 900, z = (R() - 0.5) * 700;
    if (far(x, z, WALL + 6)) trees.push([x, z, 0.8 + R() * 0.9, R() * 6]);
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3();
  const inst = (geo, mat, list, fn, shadow = true) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((t, k) => { q.identity(); fn(t); m.setMatrixAt(k, m4.compose(v3, q, sc)); });
    m.castShadow = shadow;
    scene.add(m);
  };
  const leaf = new THREE.MeshStandardMaterial({ color: 0x3f8f4a, flatShading: true, roughness: 0.9 });
  inst(new THREE.ConeGeometry(2.4, 5, 7), leaf, trees, ([x, z, s, r]) => { v3.set(x, 4.6 * s, z); q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, r); sc.setScalar(s); });
  inst(new THREE.ConeGeometry(1.8, 4, 7), leaf, trees, ([x, z, s]) => { v3.set(x, 7 * s, z); sc.setScalar(s); });
  inst(new THREE.CylinderGeometry(0.35, 0.45, 2.4, 6), new THREE.MeshStandardMaterial({ color: 0x7a5534 }), trees, ([x, z, s]) => { v3.set(x, 1.2 * s, z); sc.setScalar(s); });
  const clouds = Array.from({ length: 26 }, () => [(R() - 0.5) * 1400, 140 + R() * 60, (R() - 0.5) * 1200, 10 + R() * 18]);
  inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, emissive: 0x888888, fog: false }), clouds,
    ([x, y, z, s]) => { v3.set(x, y, z); sc.set(s * 2.2, s * 0.6, s); }, false);
  const mts = Array.from({ length: 22 }, (_, k) => [(k / 22) * Math.PI * 2 + R() * 0.2, 60 + R() * 70, 90 + R() * 150]);
  inst(new THREE.ConeGeometry(1, 1, 6), new THREE.MeshStandardMaterial({ color: 0x8c97b3, flatShading: true, roughness: 1 }), mts,
    ([a, r, h]) => { v3.set(Math.cos(a) * 760, h / 2 - 2, Math.sin(a) * 620); sc.set(r, h, r); }, false);

  // ── keskin burilishlar: ogohlantiruvchi strelkalar va shina to'siqlari (tashqi tomonda) ──
  const corners = [];
  for (let i = 0; i < N; i++) {
    const a = Math.abs(ANG[i]);
    if (a < 0.42) continue;
    let top = true;
    for (let d = -40; d <= 40 && top; d++) if (Math.abs(ANG[(i + d + N) % N]) > a) top = false;
    if (top && corners.every((c) => Math.min(Math.abs(c - i), N - Math.abs(c - i)) > 60)) corners.push(i);
  }
  const chev = canvasTex(128, 64, (g) => {
    g.fillStyle = "#e8384f";
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = "#fff";
    for (const x of [22, 62, 102]) {
      g.beginPath();
      [[x - 14, 8], [x, 8], [x + 16, 32], [x, 56], [x - 14, 56], [x + 2, 32]].forEach(([u, v]) => g.lineTo(u, v));
      g.fill();
    }
  });
  const chevMat = new THREE.MeshStandardMaterial({ map: chev, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.15, emissiveMap: chev });
  const chevGeo = new THREE.PlaneGeometry(3.2, 1.6), postGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.2, 6);
  const tyres = [];
  for (const c of corners) {
    const s = Math.sign(ANG[c]), apex = c + LOOK / 2;
    for (const d of [-14, -6, 2]) {
      const k = (apex + d + N) % N, out = NRM[k].clone().multiplyScalar(-s * (WALL + 1));
      const board = new THREE.Group();
      const face = new THREE.Mesh(chevGeo, chevMat);
      face.position.y = 1.9;
      face.scale.x = s > 0 ? 1 : -1; // strelka burilish tomonga qarasin
      const post = new THREE.Mesh(postGeo, pillarMat);
      post.position.y = 0.6;
      board.add(face, post);
      board.position.copy(P[k]).add(out);
      board.rotation.y = Math.atan2(-TAN[k].x, -TAN[k].z); // yaqinlashayotgan haydovchiga qaraydi
      face.castShadow = true;
      scene.add(board);
    }
    for (let d = -24; d <= 26; d += 3) {
      const k = (apex + d + N) % N;
      tyres.push(P[k].clone().addScaledVector(NRM[k], -s * (WALL + 0.75)));
    }
  }
  if (tyres.length) {
    const tm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.55, 1.05, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), tyres.length);
    const red = new THREE.Color(0xd8364a), dark = new THREE.Color(0x1d1d22);
    tyres.forEach((p, k) => {
      tm.setMatrixAt(k, m4.compose(v3.set(p.x, 0.52, p.z), q.identity(), sc.setScalar(1)));
      tm.setColorAt(k, k % 3 ? dark : red);
    });
    tm.castShadow = tm.receiveShadow = true;
    scene.add(tm);
  }

  // ── zarralar: chang/tutun, uchqunlar, konfetti ──
  const puffTex = canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "#ffffffcc");
    r.addColorStop(1, "#ffffff00");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  const smoke = particles(scene, puffTex, { max: 260, size: 2.6 });
  const sparks = particles(scene, puffTex, { max: 300, size: 0.45, additive: true });
  const confetti = particles(scene, null, { max: 320, size: 0.35 });
  const DUST = [0.85, 0.8, 0.72], TYRE = [0.93, 0.93, 0.95], EXH = [0.45, 0.46, 0.5], SPARK = [1, 0.72, 0.3], NITRO = [0.45, 0.75, 1];
  const rnd = (k = 1) => (Math.random() - 0.5) * 2 * k;
  const puff = (x, z, c = DUST, a = 0.5) => smoke.spawn(x, 0.4, z, rnd(1), 1 + Math.random(), rnd(1), 1.1, c, a, -0.3, 1.2);
  const sparkBurst = (x, y, z, vx, vz, n) => {
    for (let i = 0; i < n; i++) sparks.spawn(x, y, z, vx * 0.4 + rnd(5), 1 + Math.random() * 5, vz * 0.4 + rnd(5), 0.35 + Math.random() * 0.4, SPARK, 1, 14, 1);
  };

  // ── shina izlari: halqali bufer (eng eskisi o'chib, yangisi yoziladi) ──
  const SKID = 900;
  const skid = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x15151a, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), SKID);
  sc.setScalar(0);
  for (let k = 0; k < SKID; k++) skid.setMatrixAt(k, m4.compose(v3.set(0, -5, 0), q.identity(), sc));
  skid.frustumCulled = false;
  scene.add(skid);
  let skidI = 0;
  const addSkid = (a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
    if (len < 0.05 || len > 4) return;
    q.setFromAxisAngle(UP, Math.atan2(dx, dz));
    skid.setMatrixAt(skidI++ % SKID, m4.compose(v3.set((a.x + b.x) / 2, 0.045, (a.z + b.z) / 2), q, sc.set(1, 1, len + 0.05)));
    skid.instanceMatrix.needsUpdate = true;
  };

  // ── mashinalar ──
  const cars = [0, 1].map((k) => {
    const c = makeCar(PAINT[k]);
    if (k !== me) c.add(nameTag(ctx.names[k] || "", k ? "#7fbcff" : "#ff8aa0"));
    scene.add(c);
    return c;
  });
  const s0 = N - 10, d0 = P[(s0 + 1) % N].clone().sub(P[s0]);
  const startPos = (k) => P[s0].clone().addScaledVector(NRM[s0], k ? -3.5 : 3.5);
  const car = { pos: startPos(me), vx: 0, vz: 0, h: Math.atan2(d0.x, d0.z), steer: 0, idx: s0, total: -10, boost: 0, done: 0, side: 0, grass: false, hit: 0, vF: 0, vL: 0, lap: 0, last: 0, tank: 0.35, strip: false, gasAt: 0, slip: 0 };
  const opp = { pos: startPos(other), h: car.h, p: -10, v: 0, s: 0 };
  cars[other].position.copy(opp.pos);
  const ghost = player({ angles: [2] }); // internetdagi raqibning yozib olingan yo'li
  cars[other].rotation.y = car.h;

  // ── kompyuter mashinasi (mashq rejimi): trassadagi "ideal chiziq" bo'ylab yuradi ──
  // burilish radiusiga qarab xavfsiz tezlik: o'yinchi mashinasining rul formulasi bilan bir xil
  const vFor = (r) => {
    let lo = 12, hi = 80;
    for (let k = 0; k < 18; k++) {
      const m = (lo + hi) / 2;
      if ((m * (1 + (m * m) / 3600)) / 2.1 <= r) lo = m; else hi = m;
    }
    return lo;
  };
  const VC = ANG.map((a) => vFor(((LOOK * segLen) / Math.max(1e-3, Math.abs(a))) * 0.8));
  const VA = VC.map((_, i) => { let m = 99; for (let d = 0; d < 45; d++) m = Math.min(m, VC[(i + d) % N]); return m; });
  const bot = ctx.bot && { pos: opp.pos.clone(), h: car.h, v: 0, steer: 0, idx: s0, total: -10, side: 0, boost: 0, done: 0, lane: me ? 3.5 : -3.5, think: 0, aim: 0 };

  function botStep(dt, racing) {
    if (!racing) return;
    const lead = bot.total - car.total;
    // biroz "rezina": juda oldinda bo'lsa sekinlashadi, ortda qolsa — yetib olishga harakat qiladi
    const skill = 0.95 - clamp(lead / 900, -0.07, 0.08);
    bot.think -= dt;
    if (bot.think <= 0) {
      bot.think = 0.4 + Math.random() * 0.6;
      bot.aim = Math.sin(bot.total * 0.013) * 3;
      // oldida o'yinchi bo'lsa — yonidan aylanib o'tadi
      const ahead = car.total - bot.total;
      if (ahead > 0 && ahead < 14 && Math.abs(car.side - bot.lane) < 3) bot.aim = car.side > 0 ? car.side - 4.5 : car.side + 4.5;
      bot.aim = clamp(bot.aim, -HALF + 2, HALF - 2);
    }
    bot.lane += (bot.aim - bot.lane) * Math.min(1, dt * 0.8);
    const L = 7 + Math.floor(bot.v * 0.3), ti = (bot.idx + L) % N;
    const tx = P[ti].x + NRM[ti].x * bot.lane, tz = P[ti].z + NRM[ti].z * bot.lane;
    const dh = Math.atan2(Math.sin(Math.atan2(tx - bot.pos.x, tz - bot.pos.z) - bot.h), Math.cos(Math.atan2(tx - bot.pos.x, tz - bot.pos.z) - bot.h));
    const w = (2.1 * Math.min(1, bot.v / 10)) / (1 + (bot.v * bot.v) / 3600);
    const turn = clamp(dh * 4, -w, w);
    bot.h += turn * dt;
    bot.steer = clamp(turn / Math.max(0.2, w), -1, 1);
    if (Math.abs(bot.side) < HALF && BOOST.some((b) => Math.abs(b - bot.idx) < 3)) bot.boost = 1.4;
    bot.boost = Math.max(0, bot.boost - dt);
    const vmax = bot.boost > 0 ? 80 : 60;
    const target = bot.done ? 0 : Math.min(VA[bot.idx] * (bot.boost > 0 ? 1.15 : 1), vmax) * skill;
    if (bot.v < target) bot.v += (bot.boost > 0 ? 34 : 22) * dt * Math.max(0.15, 1 - bot.v / vmax);
    else bot.v -= Math.min(bot.v - target, (bot.done ? 8 : 40) * dt);
    bot.pos.x += Math.sin(bot.h) * bot.v * dt;
    bot.pos.z += Math.cos(bot.h) * bot.v * dt;
    nearest(bot);
    const n = NRM[bot.idx], lim = WALL - 1.1;
    if (Math.abs(bot.side) > lim) {
      const s = Math.sign(bot.side), push = Math.abs(bot.side) - lim;
      bot.pos.x -= n.x * s * push;
      bot.pos.z -= n.z * s * push;
      bot.v *= 0.995;
    }
    if (!bot.done && bot.total >= LAPS * N) {
      bot.done = ctx.now() - ctx.t0;
      ctx.finishBot?.(ctx.coop ? pct(bot.done) : bot.done.toFixed(2));
    }
    opp.pos.copy(bot.pos);
    Object.assign(opp, { h: bot.h, p: bot.total, v: bot.v, s: bot.steer });
  }

  // ── boshqaruv ──
  const keys = {};
  let wheel = 0; // telefondagi rul: −1 (o'ngga) … 1 (chapga)
  const onKey = (e) => {
    if (e.target.closest?.("input,textarea")) return; // chatga yozayotganda mashina yurmasin
    const k = { ArrowUp: "gas", KeyW: "gas", ArrowDown: "brake", KeyS: "brake", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "nitro", ShiftLeft: "nitro", ShiftRight: "nitro" }[e.code];
    if (k) {
      keys[k] = e.type === "keydown";
      e.preventDefault();
    }
  };
  addEventListener("keydown", onKey);
  addEventListener("keyup", onKey);
  const onBlur = () => { for (const k in keys) keys[k] = false; wheel = 0; }; // oynadan chiqilsa gaz "yopishib" qolmasin
  addEventListener("blur", onBlur);

  // tezlik chiziqlari (yuqori tezlik / nitro)
  const lines = document.createElement("canvas");
  lines.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  el.append(lines);
  const lg = lines.getContext("2d");
  let linesOn = false;

  const hud = document.createElement("div");
  hud.className = "hud";
  hud.innerHTML = `<div class="tl"></div><div class="tr"></div><div class="center"></div><div class="bottom"></div>
    <canvas width="150" height="120" style="position:absolute;top:56px;right:12px;width:120px;height:96px;border-radius:12px;background:#0f0f13a0;border:1px solid #ffffff14"></canvas>
    ${touch ? '<div class="pad l"><div class="wheel" role="slider" aria-label="Rul"><i></i><i></i><i></i></div></div>' : `<div class="pad l"><button data-k="left" aria-label="Chapga">◀</button><button data-k="right" aria-label="O'ngga">▶</button></div>`}
    <div class="pad r pedals"><button data-k="nitro" aria-label="Nitro">🔥</button><button data-k="brake" aria-label="Tormoz">■</button><button data-k="gas" class="big" aria-label="Gaz">▲</button></div>`;
  el.append(hud);
  hud.querySelectorAll(".pad button").forEach((b) => {
    const set = (v) => (e) => {
      e.preventDefault();
      keys[b.dataset.k] = v;
      b.classList.toggle("on", v);
    };
    b.onpointerdown = set(true);
    b.onpointerup = b.onpointerleave = b.onpointercancel = set(false);
  });
  const nitroB = hud.querySelector("[data-k=nitro]"), rul = hud.querySelector(".wheel");
  if (rul) { // rulni barmoq bilan chapga-o'ngga aylantirasiz; qo'yib yuborilsa to'g'rilanadi
    let from = null;
    rul.onpointerdown = (e) => { e.preventDefault(); rul.setPointerCapture(e.pointerId); from = e.clientX; };
    rul.onpointermove = (e) => { if (from !== null) wheel = clamp((from - e.clientX) / 58, -1, 1); };
    rul.onpointerup = rul.onpointercancel = rul.onlostpointercapture = () => { from = null; wheel = 0; };
  }
  const [tl, tr, center, bottom, mapC] = hud.children;
  // mini xarita
  const mg = mapC.getContext("2d");
  const xs = P.map((p) => p.x), zs = P.map((p) => p.z);
  const minX = Math.min(...xs), minZ = Math.min(...zs);
  const ms = Math.min(130 / (Math.max(...xs) - minX), 100 / (Math.max(...zs) - minZ));
  const mx = (x) => 10 + (x - minX) * ms, mz = (z) => 10 + (z - minZ) * ms;
  const mapBg = document.createElement("canvas");
  mapBg.width = 150;
  mapBg.height = 120;
  const bg = mapBg.getContext("2d");
  bg.strokeStyle = "#ffffff55";
  bg.lineWidth = 3;
  bg.lineJoin = "round";
  bg.beginPath();
  P.forEach((p) => bg.lineTo(mx(p.x), mz(p.z)));
  bg.closePath();
  bg.stroke();

  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 3000);
  const resize = () => {
    renderer.setSize(el.clientWidth, el.clientHeight);
    lines.width = Math.max(1, el.clientWidth >> 1);
    lines.height = Math.max(1, el.clientHeight >> 1);
    camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  resize();

  // ── fizika ──
  function nearest(c) {
    let best = c.idx, bd = Infinity;
    for (let d = -30; d <= 30; d++) {
      const i = (c.idx + d + N) % N, dd = (P[i].x - c.pos.x) ** 2 + (P[i].z - c.pos.z) ** 2;
      if (dd < bd) { bd = dd; best = i; }
    }
    let delta = best - c.idx;
    if (delta < -N / 2) delta += N;
    if (delta > N / 2) delta -= N;
    c.total += delta;
    c.idx = best;
    c.side = (c.pos.x - P[best].x) * NRM[best].x + (c.pos.z - P[best].z) * NRM[best].z;
  }
  let bumpCd = 0;

  function physics(dt, racing) {
    const fx = Math.sin(car.h), fz = Math.cos(car.h);
    let vF = car.vx * fx + car.vz * fz, vL = -car.vx * fz + car.vz * fx;
    car.grass = Math.abs(car.side) > HALF + KERB;
    // sariq chiziq nitro bakini to'ldiradi, yoqish — o'yinchining ishi
    const strip = racing && Math.abs(car.side) < HALF && BOOST.some((b) => Math.abs(b - car.idx) < 3);
    if (strip && !car.strip && !car.done) { car.tank = Math.min(1, car.tank + 0.45); sfx("upgrade", { vol: 0.6 }); flash = 0.9; flashText = "🔥 Nitro +"; }
    car.strip = strip;
    if (racing && keys.nitro && car.tank > 0 && !car.done) { car.tank = Math.max(0, car.tank - dt / 3.1); car.boost = Math.max(car.boost, 0.12); }
    car.boost = Math.max(0, car.boost - dt);
    car.slip = Math.max(0, car.slip - dt);
    const vmax = car.grass ? 24 : car.boost > 0 ? 80 : 60;
    const gas = racing && !car.done && (keys.gas || keys.nitro) && !keys.brake;
    const brake = racing && keys.brake;
    if (gas) vF += (car.slip ? 5 : car.boost > 0 ? 34 : 22) * dt * Math.max(0, 1 - vF / vmax);
    if (vF > vmax) vF += (vmax - vF) * Math.min(1, dt * 1.5); // o'tga chiqsa — silliq sekinlashadi
    if (brake) vF -= (vF > 0.5 ? 40 : 8) * dt;
    if (!gas && !brake) vF -= Math.sign(vF) * Math.min(Math.abs(vF), 5 * dt);
    vF = Math.max(vF, -10);
    // rul silliq buriladi; tezlikda burilish kamayadi (yo'qsa mashina "aylanib" ketadi)
    const target = racing ? clamp((keys.left ? 1 : 0) - (keys.right ? 1 : 0) + wheel, -1, 1) : 0;
    car.steer += (target - car.steer) * Math.min(1, dt * (wheel ? 12 : 7));
    car.h += car.steer * 2.1 * (Math.max(-1, Math.min(1, vF / 10)) / (1 + (vF * vF) / 3600)) * dt;
    vL += car.steer * vF * 0.7 * dt;              // burilishda biroz sirpanish (drift)
    vL *= Math.exp(-(car.grass ? 4 : 9) * dt);    // shinalar yon sirpanishni so'ndiradi
    const hx = Math.sin(car.h), hz = Math.cos(car.h);
    car.vx = hx * vF - hz * vL;
    car.vz = hz * vF + hx * vL;
    car.pos.x += car.vx * dt;
    car.pos.z += car.vz * dt;
    nearest(car);
    // devor: chegaradan chiqarmaymiz, devorga qarab tezlikni orqaga qaytaramiz
    const n = NRM[car.idx], lim = WALL - 1.1;
    if (Math.abs(car.side) > lim) {
      const s = Math.sign(car.side), push = Math.abs(car.side) - lim;
      car.pos.x -= n.x * s * push;
      car.pos.z -= n.z * s * push;
      const vn = (car.vx * n.x + car.vz * n.z) * s;
      const cx = car.pos.x + n.x * s * 1.1, cz = car.pos.z + n.z * s * 1.1, spd = Math.hypot(car.vx, car.vz);
      if (vn > 0) {
        car.vx = (car.vx - n.x * s * vn * 1.35) * 0.92;
        car.vz = (car.vz - n.z * s * vn * 1.35) * 0.92;
        car.hit = Math.max(car.hit, Math.min(1, vn / 20));
        if (vn > 4) {
          sfx("crash", { vol: Math.min(1, vn / 22), pan: s * 0.6 });
          sparkBurst(cx, 0.6, cz, car.vx, car.vz, Math.min(40, 6 + vn * 2));
          for (let k = 0; k < 3; k++) puff(cx, cz, EXH, 0.4);
        }
      }
      // devorga ishqalanib ketish: uchqunlar va g'ichirlash
      if (spd > 12 && Math.random() < 0.35) {
        sparkBurst(cx, 0.5, cz, car.vx, car.vz, 1);
        sfx("cut", { vol: Math.min(0.6, spd / 80), pan: s * 0.6 });
      }
    }
    // ikki mashina to'qnashuvi: bir-biridan itariladi, kuchli urilsa — ovoz va uchqun
    bumpCd = Math.max(0, bumpCd - dt);
    const o = bot ? bot.pos : cars[other].position, ox = car.pos.x - o.x, oz = car.pos.z - o.z, od = Math.hypot(ox, oz);
    if (od < 2.6 && od > 0.01) {
      const nx = ox / od, nz = oz / od, push = (2.6 - od) * 0.5;
      car.pos.x += nx * push;
      car.pos.z += nz * push;
      if (bot) { bot.pos.x -= nx * push; bot.pos.z -= nz * push; }
      const close = (Math.sin(opp.h) * opp.v - car.vx) * nx + (Math.cos(opp.h) * opp.v - car.vz) * nz;
      if (close > 0) {
        car.vx += nx * close * 0.6;
        car.vz += nz * close * 0.6;
        if (bot) bot.v *= 1 - Math.min(0.3, close / 60);
        if (close > 3 && !bumpCd) {
          bumpCd = 0.3;
          car.hit = Math.max(car.hit, Math.min(1, close / 15));
          sfx(close > 8 ? "crash" : "hit", { vol: Math.min(1, close / 14) });
          sparkBurst(car.pos.x - nx * 1.3, 0.7, car.pos.z - nz * 1.3, car.vx, car.vz, Math.min(30, close * 2.5));
        }
      }
    }
    car.vF = vF;
    car.vL = vL;
  }

  // ── sikl ──
  let raf = 0, last = performance.now(), acc = 0, lastCount = "", over = false, sentTimeout = false;
  let camYaw = car.h, camDist = 7.2, fov = 62, flash = 0, flashText = "";
  const look = new THREE.Vector3(), focus = new THREE.Vector3();
  let spec = 0;
  const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, "0")}`;
  const angLerp = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

  // ovoz va effekt holati
  const motor = engine({ base: 40, range: 170, vol: 0.09, kind: "car" });
  let rpm = 0.12, gear = 0, lastSec = 99, goPlayed = false, screechT = 0, rumbleT = 0, wrongT = 0, wasBoost = false;
  let lead = 0, best = Infinity, finFx = false, oppFx = false;
  const rearL = new THREE.Vector3(), rearR = new THREE.Vector3(), prevL = new THREE.Vector3(), prevR = new THREE.Vector3();
  let skidPrev = false;
  const toWorld = (out, lx, lz) => out.set(car.pos.x + lx * Math.cos(car.h) + lz * Math.sin(car.h), 0, car.pos.z - lx * Math.sin(car.h) + lz * Math.cos(car.h));

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    const now = ctx.now(), left = ctx.t0 - now, racing = left <= 0 && !over;
    for (acc += dt; acc >= STEP; acc -= STEP) {
      physics(STEP, racing);
      if (bot) botStep(STEP, racing);
    }
    const ease = (k) => 1 - Math.exp(-k * dt);
    const kmh = Math.round(Math.max(0, car.vF) * 3.6);

    // start: 3-2-1 signal va "GO!"
    const sec = Math.ceil(left);
    if (sec !== lastSec && sec >= 1 && sec <= 3) sfx("beep");
    lastSec = sec;
    // start: gazni aynan "GO!" oldidan bosgan otilib chiqadi, erta bosib turgan — joyida g'ildirak aylantiradi
    if (!(keys.gas || keys.nitro)) car.gasAt = 0; else if (!car.gasAt) car.gasAt = now;
    if (left <= 0 && !goPlayed) {
      goPlayed = true;
      sfx("go");
      const held = car.gasAt && left > -1 ? now - car.gasAt : 9;
      if (held < 0.75) { car.boost = 1.1; flash = 1.6; flashText = "🚀 Zo'r start!"; sfx("perfect"); }
      else if (car.gasAt && held > 1.3) { car.slip = 0.8; flash = 1.6; flashText = "Erta bosdingiz!"; sfx("screech"); }
    }

    if (racing && !car.done) {
      const lap = Math.floor(car.total / N);
      if (lap > car.lap) {
        const lt = now - ctx.t0 - car.last;
        const pb = lt < best;
        best = Math.min(best, lt);
        flash = 2.2;
        flashText = lap === LAPS - 1 ? `So'nggi aylana!\n${fmt(lt)}${pb ? " · eng yaxshi" : ""}` : `Aylana ${lap}: ${fmt(lt)}${pb && lap > 1 ? " · eng yaxshi!" : ""}`;
        sfx(lap === LAPS - 1 ? "wave" : "upgrade");
        car.last = now - ctx.t0;
        car.lap = lap;
      }
      if (car.total >= LAPS * N) {
        car.done = now - ctx.t0;
        ctx.finish(ctx.coop ? pct(car.done) : car.done.toFixed(2));
      }
      // quvib o'tish (raqib rejimida)
      if (!ctx.coop && !(opp.p >= LAPS * N)) {
        const d = car.total - opp.p, nl = d > 3 ? 1 : d < -3 ? -1 : lead;
        if (lead && nl !== lead) {
          flash = 1.4;
          flashText = nl > 0 ? "⬆ 1-o'ringa chiqdingiz!" : "⬇ Sizni quvib o'tishdi";
          sfx(nl > 0 ? "whoosh" : "ricochet");
        }
        lead = nl;
      }
    }
    // poyga cheksiz cho'zilmasin: vaqt tugasa natijani so'raymiz (marraga yetmagan bo'lsak ham)
    if (!over && !sentTimeout && now > ctx.t0 + LAPS * 80 + 1) {
      sentTimeout = true;
      ctx.timeout();
    }

    // marra: konfetti va qo'shiq
    if (car.done && !finFx) {
      finFx = true;
      sfx("perfect");
      for (let i = 0; i < 260; i++) {
        const c = new THREE.Color().setHSL(Math.random(), 0.9, 0.6);
        confetti.spawn(car.pos.x + rnd(4), 3 + Math.random() * 3, car.pos.z + rnd(4), rnd(7) + car.vx * 0.3, 5 + Math.random() * 9, rnd(7) + car.vz * 0.3, 2.5 + Math.random() * 1.5, [c.r, c.g, c.b], 1, 9, 1.4);
      }
    }
    if (opp.p >= LAPS * N && !oppFx && !car.done) {
      oppFx = true;
      flash = 2;
      flashText = ctx.coop ? `${ctx.names[other]} marrada! Endi siz` : `${ctx.names[other]} marraga yetdi!`;
    }

    const gp = !bot && ghost.at(now, dt);
    if (gp) {
      opp.pos.set(gp[0], 0, gp[1]);
      Object.assign(opp, { h: gp[2], p: gp[3], v: gp[4], s: gp[5] });
    }

    // mashinalar ko'rinishi
    const c = cars[me];
    c.position.copy(car.pos);
    c.rotation.y = car.h;
    c.body.rotation.z += (clamp(-car.vL * 0.02, -0.08, 0.08) - c.body.rotation.z) * ease(8);
    c.body.rotation.x += ((keys.brake ? 0.03 : car.boost > 0 ? -0.02 : 0) - c.body.rotation.x) * ease(6);
    c.body.position.y = car.grass && Math.abs(car.vF) > 5 ? Math.random() * 0.04 : 0; // o'tda silkinadi
    c.wheels.forEach((w) => {
      w.w.rotation.x += (car.vF * dt) / 0.46;
      if (w.front) w.pivot.rotation.y = car.steer * 0.45;
    });
    c.tail.forEach((m) => (m.material.emissiveIntensity = keys.brake ? 3 : 0.6));
    c.flame.visible = car.boost > 0;
    c.flame.scale.setScalar(0.8 + Math.random() * 0.5);
    const o = cars[other];
    o.position.copy(opp.pos);
    o.rotation.y = opp.h;
    o.wheels.forEach((w) => {
      w.w.rotation.x += (opp.v * dt) / 0.46;
      if (w.front) w.pivot.rotation.y = opp.s * 0.45;
    });
    o.flame.visible = opp.v > 61; // tezlatgichda — orqasidan olov
    o.flame.scale.setScalar(0.8 + Math.random() * 0.5);

    // ── effektlar ──
    const fx = Math.sin(car.h), fz = Math.cos(car.h), spd = Math.hypot(car.vx, car.vz);
    const onTrack = Math.abs(car.side) < HALF + KERB;
    // chang (o'tda), shina tutuni (sirpanish/qattiq tormoz)
    const slide = Math.abs(car.vL) > 3.2 || car.slip > 0 || (keys.brake && car.vF > 18);
    if (car.grass && Math.abs(car.vF) > 8) puff(car.pos.x - fx * 2, car.pos.z - fz * 2, DUST, 0.55);
    if (slide && onTrack && Math.random() < 0.7) puff(car.pos.x - fx * 2, car.pos.z - fz * 2, TYRE, Math.min(0.6, 0.15 + Math.abs(car.vL) * 0.06));
    // shina izlari
    toWorld(rearL, 1, -1.42);
    toWorld(rearR, -1, -1.42);
    const skidNow = slide && onTrack && racing;
    if (skidNow && skidPrev) { addSkid(prevL, rearL); addSkid(prevR, rearR); }
    skidPrev = skidNow;
    prevL.copy(rearL);
    prevR.copy(rearR);
    screechT -= dt;
    if (skidNow && screechT <= 0) {
      screechT = 0.2;
      sfx("screech", { vol: Math.min(1, 0.3 + (Math.abs(car.vL) - 2) / 6) });
    }
    // bordyurda titrash ovozi
    rumbleT -= dt;
    if (Math.abs(car.side) > HALF && Math.abs(car.side) < HALF + KERB && spd > 8 && rumbleT <= 0) {
      rumbleT = 0.07;
      sfx("land", { vol: 0.35 });
      car.hit = Math.max(car.hit, 0.12);
    }
    // nitro: zarralar va ovoz
    if (car.boost > 0) {
      if (!wasBoost) { sfx("whoosh"); flash = Math.max(flash, 0.9); flashText = flash > 0.9 ? flashText : "NITRO!"; }
      for (let k = 0; k < 2; k++) sparks.spawn(car.pos.x - fx * 2.7 + rnd(0.15), 0.5, car.pos.z - fz * 2.7 + rnd(0.15), -car.vx * 0.2 + rnd(1), rnd(0.5), -car.vz * 0.2 + rnd(1), 0.3, NITRO, 0.9, 0, 3);
    }
    wasBoost = car.boost > 0;
    // dvigatel: uzatmalar bilan; joyida turib gaz bossangiz "o'kirgan" ovoz
    const v = Math.abs(car.vF), gas = keys.gas || keys.nitro;
    let ng = 0;
    while (ng < 5 && v > GEARS[ng]) ng++;
    const lo = ng ? GEARS[ng - 1] * 0.62 : 0, rpmT = !racing && !car.done ? (gas && left < 3.5 ? 0.85 : 0.12) : clamp((v - lo) / (GEARS[ng] - lo), 0.12, 1);
    if (ng > gear && racing && gas && !car.done) {
      // yuqori uzatmaga o'tganda — "otilib" chiqish (backfire)
      sfx("pop", { vol: 0.45 });
      for (let k = 0; k < 6; k++) sparks.spawn(car.pos.x - fx * 2.5, 0.45, car.pos.z - fz * 2.5, -fx * 6 + rnd(1.5), rnd(1), -fz * 6 + rnd(1.5), 0.18, [1, 0.5, 0.15], 1, 0, 4);
      rpm *= 0.55;
    }
    gear = ng;
    rpm += (rpmT - rpm) * ease(8);
    motor.set(rpm, gas && !car.done ? 1 : 0.2);
    // egzos tutuni: sekin harakatda gaz bosilsa
    if (gas && v < 25 && Math.random() < (racing ? 0.5 : 0.25)) smoke.spawn(car.pos.x - fx * 2.5, 0.45, car.pos.z - fz * 2.5, -fx * 2 + rnd(0.5), 0.6, -fz * 2 + rnd(0.5), 0.8, EXH, 0.3, -0.4, 1.5);

    smoke.update(dt);
    sparks.update(dt);
    confetti.update(dt);
    padMat.emissiveIntensity = 0.45 + 0.35 * Math.sin(t * 0.008);

    lights.forEach((m, i) => m.emissive.setHex(left <= 0 ? 0x2ee59d : left < 3 - i ? 0xff2a3a : 0x000000));

    // teskari yo'nalish ogohlantirishi
    const along = fx * TAN[car.idx].x + fz * TAN[car.idx].z;
    wrongT = racing && !car.done && along < -0.3 && car.vF > 3 ? wrongT + dt : 0;
    if (wrongT > 0.8 && wrongT - dt <= 0.8) sfx("alarm");

    // kamera: joyi mashinaga qattiq bog'langan, faqat burchagi va masofasi silliqlanadi —
    // tezlashganda kamera orqada qolib "uchib" ketmaydi, silkinmaydi
    // marradan keyin kamera 1.5 soniyada raqib (sherik) mashinasiga o'tadi va uni kuzatadi
    const watching = car.done && !over && opp.p < LAPS * N;
    spec = clamp(spec + (watching ? dt : -dt) / 1.5, 0, 1);
    const k = spec * spec * (3 - 2 * spec);
    focus.lerpVectors(car.pos, o.position, k);
    const near = camera.position.distanceTo(o.position);
    o.children.forEach((ch) => { // raqib yaqin kelsa yoki uni kuzatsangiz, ism yozuvi ko'rinishni to'smasin
      if (!ch.isSprite) return;
      ch.visible = k < 0.5 && near > 7;
      ch.scale.set(5, 1.25, 1).multiplyScalar(Math.min(1, near / 30));
    });
    const speed = watching ? Math.abs(opp.v) : spd;
    camYaw = angLerp(camYaw, angLerp(car.h, o.rotation.y, k), ease(5));
    camDist += (7.2 + Math.min(speed, 70) * 0.015 + (car.boost > 0 && !watching ? 0.8 : 0) - camDist) * ease(3);
    camera.position.set(focus.x - Math.sin(camYaw) * camDist, 2.9, focus.z - Math.cos(camYaw) * camDist);
    car.hit = Math.max(0, car.hit - dt * 3);
    if (car.hit && !watching) {
      camera.position.x += rnd(car.hit * 0.25);
      camera.position.y += rnd(car.hit * 0.2);
    }
    look.set(focus.x + Math.sin(camYaw) * 5, 1.1, focus.z + Math.cos(camYaw) * 5);
    camera.lookAt(look);
    fov += (62 + Math.min(speed, 75) * 0.08 + (car.boost > 0 && !watching ? 8 : 0) - fov) * ease(2);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    sun.position.copy(focus).add(SUN_OFF);
    sun.target.position.copy(focus);
    renderer.render(scene, camera);

    // tezlik chiziqlari: ekran chetidan markazga qarab
    const I = watching ? 0 : clamp((spd - 50) / 25, 0, 1) * 0.7 + (car.boost > 0 ? 0.6 : 0);
    if (I > 0.03) {
      const w = lines.width, h = lines.height, r0 = Math.hypot(w, h) / 2;
      lg.clearRect(0, 0, w, h);
      lg.strokeStyle = `rgba(255,255,255,${(0.22 * I).toFixed(3)})`;
      lg.lineWidth = 1.5;
      lg.beginPath();
      for (let i = 0; i < 34; i++) {
        const a = Math.random() * Math.PI * 2, r = r0 * (0.55 + Math.random() * 0.35), len = r0 * (0.12 + 0.25 * I) * Math.random();
        lg.moveTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r);
        lg.lineTo(w / 2 + Math.cos(a) * (r + len), h / 2 + Math.sin(a) * (r + len));
      }
      lg.stroke();
      linesOn = true;
    } else if (linesOn) {
      lg.clearRect(0, 0, lines.width, lines.height);
      linesOn = false;
    }

    // HUD
    const lapOf = (p) => Math.min(LAPS, Math.max(1, Math.floor(p / N) + 1));
    tl.textContent = watching ? `${ctx.names[other]}: aylana ${lapOf(opp.p)}/${LAPS}` : `🏁 ${lapOf(car.total)}/${LAPS}${best < Infinity ? ` · ⚡ ${fmt(best)}` : ""}`;
    const gapM = Math.round(Math.abs(car.total - opp.p) * segLen);
    tr.textContent = ctx.coop ? `Oltin vaqt ${fmt(PAR)}`
      : car.done ? "Marrada" : car.total >= opp.p ? `1-o'rin · +${gapM} m` : `2-o'rin · −${gapM} m`;
    bottom.textContent = watching
      ? `👀 ${WHO} kuzatyapsiz · ${Math.round(Math.abs(opp.v) * 3.6)} km/soat · ${fmt(Math.max(0, now - ctx.t0))}`
      : `${kmh} km/soat · ${gear + 1}-uzatma · ${fmt(Math.max(0, car.done || now - ctx.t0))}`;
    nitroB.style.setProperty("--k", car.tank);
    nitroB.classList.toggle("call", car.tank > 0.9 && racing && !car.done);
    if (rul) rul.style.transform = `rotate(${-car.steer * 100}deg)`;
    flash = Math.max(0, flash - dt);
    const fin = ctx.coop ? `${fmt(car.done)} · oltin vaqtning ${pct(car.done)}%` : fmt(car.done);
    const count = over ? "" : left > 3 ? (touch ? "Gaz ▲ · rulni buring · 🔥 nitro" : "↑ gaz · ← → rul · Space — nitro") : left > 0 ? String(Math.ceil(left)) : left > -1 ? "GO!"
      : car.done ? (now - ctx.t0 - car.done < 3 || !watching ? `Marra! ${fin}\nNatijani kutamiz...` : "")
      : wrongT > 0.8 ? "⛔ Teskari yo'nalish!\nOrqaga buriling" : flash ? flashText : "";
    if (count !== lastCount) {
      center.textContent = count;
      center.className = `center pop${count.length > 4 ? " small" : ""}`;
      lastCount = count;
    }
    mg.clearRect(0, 0, 150, 120);
    mg.drawImage(mapBg, 0, 0);
    for (const [x, z, col] of [[opp.pos.x, opp.pos.z, PAINT[other]], [car.pos.x, car.pos.z, PAINT[me]]]) {
      mg.fillStyle = `#${col.toString(16).padStart(6, "0")}`;
      mg.beginPath();
      mg.arc(mx(x), mz(z), 4, 0, 7);
      mg.fill();
    }
  }
  raf = requestAnimationFrame(frame);

  return {
    fast: true,
    rt: {},
    get pose() {
      return [+car.pos.x.toFixed(2), +car.pos.z.toFixed(2), +car.h.toFixed(3), car.total, +car.vF.toFixed(1), +car.steer.toFixed(2)];
    },
    update(s) {
      over = s.over;
      if (bot) return; // mashqda raqib shu yerda — kompyuter
      ghost.push(s.rt[other]?.tr);
    },
    get debug() {
      return { car: { total: car.total, v: car.vF, side: car.side, tank: car.tank }, opp: [opp.pos.x, opp.pos.z, opp.p], bot: bot && { total: bot.total, v: bot.v, side: bot.side, done: bot.done }, corners: corners.length };
    },
    destroy() {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKey);
      removeEventListener("blur", onBlur);
      motor.stop();
      ro.disconnect();
      pmrem.dispose();
      renderer.dispose();
      el.innerHTML = "";
    },
  };
}
