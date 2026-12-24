// 🧟 3D Zombi: bir barmoq yuradi, ikkinchisi nishonga olib otadi. O'q tugasa — qo'lda o'qlanadi. Yiqilsangiz, 3 soniyada qaytasiz.
// Har o'yinchining zombilari o'zida; sherik rejimida sherikning o'qlari ham sizning zombilaringizga tegadi.
import { run, clamp, turnTo, heat } from "./kit.js";
import { stage, THREE } from "./kit3.js";
import { sfx } from "./sfx.js";

const LEN = 80, SIZE = 17, MAX = 46, RANGE = 11, MAG = 16, LOAD = 0.85; // MAG — o'qdondagi o'qlar, LOAD — o'qlash vaqti
const TOUCH = matchMedia("(pointer: coarse)").matches;
const KIND = [ // hp, tezlik, o'lcham, ochko, rang
  { hp: 2, v: 1.9, s: 1, pts: 1, col: "#6fae5c" },
  { hp: 1, v: 3.5, s: 0.8, pts: 2, col: "#c9d25a" },
  { hp: 9, v: 1.35, s: 1.7, pts: 6, col: "#8a5cb8" },
];

export const mount = (el, ctx) => run(el, ctx, {
  dim: 3, len: LEN, icon: "🧟", hint: TOUCH ? "👈 Chap barmoq — yurish\n👉 O'ng barmoq — nishon va o'q" : "W A S D — yurish · sichqoncha — nishon va o'q · R — o'qlash",
  stick: true, aim: true, btns: [["re", "🔄", "r", "Qurolni o'qlash"]], angles: [2], steps: [3, 4, 5],
}, (K) => {
  const S = stage(K, { sky: ["#0d1026", "#2a2350"], fog: ["#1d1b3a", 16, 46], area: 16, fov: 50, sun: 1.5, hemi: 1.1 }), { scene, camera } = S;
  const R = K.R;

  // ── maydon: tungi qabriston ──
  const gt = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#38513f"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 500; i++) { g.fillStyle = ["#3f5b47", "#314738", "#4a6a52"][i % 3]; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 5); }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(9, 9);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const solid = [];
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * 6.283 + R() * 0.4, d = 5.5 + R() * 9, x = Math.cos(a) * d, z = Math.sin(a) * d, k = Math.floor(R() * 3);
    const g = k === 0 ? S.boxes([[1.1, 1.3, 0.35, 0, 0.65, 0, "#8a8f9c"], [0.7, 0.3, 0.33, 0, 1.4, 0, "#8a8f9c"], [1.5, 0.15, 0.8, 0, 0.07, 0, "#6d7280"]])
      : k === 1 ? S.boxes([[1.4, 1.4, 1.4, 0, 0.7, 0, "#8a5a34"], [1.5, 0.16, 1.5, 0, 0.25, 0, "#6b4426"], [1.5, 0.16, 1.5, 0, 1.2, 0, "#6b4426"]])
        : S.boxes([[0.5, 3, 0.5, 0, 1.5, 0, "#4a3a34"], [0.24, 1.6, 0.24, 0.5, 3, 0, "#4a3a34"], [0.22, 1.3, 0.22, -0.4, 3.2, 0.2, "#4a3a34"]]);
    g.children.forEach((m, j) => { if (k === 2 && j) m.rotation.z = j === 1 ? -0.7 : 0.7; });
    g.position.set(x, 0, z);
    g.rotation.y = R() * 3;
    scene.add(g);
    solid.push({ x, z, r: k === 2 ? 0.5 : 0.95 });
  }
  for (let i = 0; i < 44; i++) { // panjara
    const a = (i / 44) * 6.283;
    S.boxes([[0.18, 1.5, 0.18, Math.cos(a) * (SIZE + 1), 0.75, Math.sin(a) * (SIZE + 1), "#22202e"]], scene);
  }
  const moon = new THREE.Mesh(new THREE.SphereGeometry(4, 20, 14), new THREE.MeshBasicMaterial({ color: "#fdf3d0", fog: false }));
  moon.position.set(-22, 26, -60);
  scene.add(moon);
  S.light.position.set(-9, 20, -7);
  const lamp = new THREE.PointLight("#ffd9a0", 40, 15, 1.7);
  lamp.position.y = 3.2;
  scene.add(lamp);

  // ── odamcha ──
  function soldier(color) {
    const g = S.boxes([[0.72, 0.75, 0.42, 0, 1.12, 0, color], [0.5, 0.5, 0.5, 0, 1.78, 0, "#ffd3a8"], [0.58, 0.2, 0.62, 0, 2.03, 0.03, "#23232e"], [0.2, 0.2, 0.9, 0.28, 1.2, 0.55, "#23232e"], [0.18, 0.2, 0.62, -0.32, 1.18, 0.36, "#ffd3a8"]]);
    const legs = [-0.2, 0.2].map((x) => {
      const p = new THREE.Group();
      p.position.set(x, 0.78, 0);
      S.boxes([[0.26, 0.78, 0.3, 0, -0.39, 0, "#33364d"]], p);
      g.add(p);
      return p;
    });
    const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), new THREE.MeshBasicMaterial({ color: "#ffe08a" }));
    fl.position.set(0.28, 1.2, 1.15);
    g.add(fl);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.75, 28), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    g.add(ring);
    Object.assign(g, { legs, fl, step: 0 });
    scene.add(g);
    return g;
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, RANGE).translate(0, 0, RANGE / 2 + 1.1), new THREE.MeshBasicMaterial({ color: "#ff3b5c", transparent: true, opacity: 0.35, depthWrite: false })); // lazer nishon
  beam.position.set(0.28, 1.2, 0);
  const mine = soldier(K.col), theirs = soldier(K.ocol), tag = S.label(ctx.names[K.other], K.ocol);
  mine.add(beam);
  tag.position.y = 2.8;
  theirs.add(tag);
  theirs.visible = false;
  if (!K.coop) theirs.traverse((m) => { if (m.material) { m.material.transparent = true; m.material.opacity *= 0.5; } });
  const pose = (g, x, z, h, walk, flash, down, dt) => {
    g.position.set(x, down ? 0.3 : 0, z);
    g.rotation.set(down ? -1.45 : 0, h, 0, "YXZ");
    g.step += walk ? dt * 11 : 0;
    g.legs.forEach((l, i) => (l.rotation.x = walk ? Math.sin(g.step + i * Math.PI) * 0.75 : 0));
    g.fl.visible = flash > 0;
    g.fl.rotation.z += dt * 30;
  };

  // ── zombilar: har bo'lak bitta InstancedMesh (40 ta zombi = 6 ta chizish) ──
  const PARTS = [
    [0.7, 0.75, 0.42, 0, 1.1, 0, "body"], [0.52, 0.52, 0.52, 0, 1.76, 0.05, "skin"], [0.18, 0.18, 0.8, -0.34, 1.32, 0.45, "skin"], [0.18, 0.18, 0.8, 0.34, 1.32, 0.45, "skin"],
    [0.26, 0.76, 0.3, -0.2, 0.38, 0, "leg"], [0.26, 0.76, 0.3, 0.2, 0.38, 0, "leg"], [0.36, 0.09, 0.05, 0, 1.82, 0.33, "eye"],
  ].map(([w, h, d, x, y, z, kind]) => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, d), kind === "eye" ? new THREE.MeshBasicMaterial({ color: "#ff3b3b" }) : S.mat(kind === "leg" ? "#2c2f44" : "#fff"), MAX);
    m.castShadow = kind !== "eye";
    m.frustumCulled = false;
    scene.add(m);
    return { m, x, y, z, kind };
  });
  const base = new THREE.Matrix4(), loc = new THREE.Matrix4(), rot = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0), sv = new THREE.Vector3(), c = new THREE.Color();
  const zs = [];
  let nextZ = 0.5, idz = 0;
  function spawn(t) {
    if (zs.length >= MAX) return;
    const h = heat(t, K.len), a = R() * 6.283, k = R() < Math.min(0.09, h * 0.13) ? 2 : R() < 0.1 + h * 0.32 ? 1 : 0;
    zs.push({ id: idz++, x: Math.cos(a) * SIZE, z: Math.sin(a) * SIZE, h: 0, k, hp: KIND[k].hp, hurt: 0, up: 0, ph: R() * 6 });
  }

  const bullets = [], bGeo = new THREE.BoxGeometry(0.09, 0.09, 0.8), bMat = new THREE.MeshBasicMaterial({ color: "#ffe9a0" });
  const drops = [];
  const dropM = (kind) => kind === "med" ? S.boxes([[0.7, 0.5, 0.5, 0, 0.4, 0, "#f3f3f7"], [0.36, 0.12, 0.52, 0, 0.4, 0, "#ff3b4e", "#ff3b4e"], [0.12, 0.36, 0.52, 0, 0.4, 0, "#ff3b4e", "#ff3b4e"]])
    : S.boxes([[0.7, 0.45, 0.45, 0, 0.4, 0, "#ffb020", "#7a4a00"], [0.16, 0.5, 0.47, 0, 0.4, 0, "#5a3a10"]]);

  const p = { x: K.me ? 1.5 : -1.5, z: 0, h: 0, hp: 100, kills: 0, pts: 0, fire: 0, flash: 0, down: 0, inv: 0, tri: 0, walk: false, ammo: MAG, load: 0, dry: 0 };
  const mate = { x: -p.x, z: 0, h: 0, fire: 0, flash: 0, pts: 0, walk: false, down: 0, on: K.bot }; // sherik/raqib yoki robot

  const nearest = (x, z, max) => { let b = null, bd = max; for (const q of zs) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd && q.up >= 1) { bd = d; b = q; } } return b; };
  const collide = (o, r) => {
    for (const s of solid) { const dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz) || 1e-6; if (d < s.r + r) { o.x = s.x + (dx / d) * (s.r + r); o.z = s.z + (dz / d) * (s.r + r); } }
    const d = Math.hypot(o.x, o.z);
    if (d > SIZE - 0.4 && r > 0.4) { o.x *= (SIZE - 0.4) / d; o.z *= (SIZE - 0.4) / d; }
  };
  function shoot(s, owner, spread = 0) {
    const m = new THREE.Mesh(bGeo, bMat), h = s.h + spread;
    m.position.set(s.x + Math.sin(h) * 0.9, 1.2, s.z + Math.cos(h) * 0.9);
    m.rotation.y = h;
    scene.add(m);
    bullets.push({ m, vx: Math.sin(h) * 30, vz: Math.cos(h) * 30, t: 0, owner });
  }
  function hurtZ(q, b) {
    q.hp--;
    q.hurt = 0.12;
    q.x += b.vx * 0.006;
    q.z += b.vz * 0.006;
    const mineB = b.owner === 0, k = KIND[q.k];
    S.burst(q.x, 1.3 * k.s, q.z, { n: 4, colors: ["#9be05a", "#5f9c3a"], speed: 2.5, size: 0.13, life: 0.5 });
    if (q.hp > 0) { if (mineB) sfx("hit", { vol: 0.12 }); return; }
    zs.splice(zs.indexOf(q), 1);
    S.burst(q.x, 1 * k.s, q.z, { n: q.k === 2 ? 34 : 13, colors: [k.col, "#9be05a", "#42622f"], speed: 4, up: 3, size: 0.2 * k.s });
    if (mineB) {
      p.pts += k.pts;
      p.kills++;
      sfx(q.k === 2 ? "boom" : "pop", { vol: q.k === 2 ? 0.5 : 0.5 });
      if (q.k === 2) { K.say(`👹 +${k.pts}`); K.shake = 0.4; }
      if (p.kills % 13 === 0) drops.push({ x: q.x, z: q.z, kind: p.kills % 2 || p.hp > 70 ? "tri" : "med", t: 0, m: null });
    } else if (K.bot) mate.pts += k.pts;
  }

  // robot/sherik otishi (faqat sherik rejimida zombilarga tegadi)
  function mateFire(dt) {
    mate.flash -= dt;
    if (!K.coop || mate.down || !mate.on) return; // sherik ham tepkini o'zi bosadi: u otayotganda o'qlari yordam beradi
    const q = nearest(mate.x, mate.z, RANGE);
    if (!q) return;
    if (K.bot) mate.h = turnTo(mate.h, Math.atan2(q.x - mate.x, q.z - mate.z), Math.min(1, dt * 12));
    if ((mate.fire -= dt) > 0) return;
    mate.fire = 0.34;
    mate.flash = 0.05;
    const h = mate.h;
    mate.h = Math.atan2(q.x - mate.x, q.z - mate.z);
    shoot(mate, 1);
    if (!K.bot) mate.h = h;
  }

  const cam = new THREE.Vector3(0, 13, 10);
  let botT = 0, botAcc = 0, bd = [0, 0];
  function world(dt, t) {
    // to'lqin vaqt o'tishi bilan zichlashadi
    if (t > nextZ) { spawn(t); nextZ = t + 1.15 - heat(t, K.len) * 0.75; }
    for (const q of zs) {
      q.up = Math.min(1, q.up + dt * 1.6);
      q.hurt -= dt;
      if (q.up < 1) continue;
      const k = KIND[q.k], goM = K.coop && !mate.down && Math.hypot(mate.x - q.x, mate.z - q.z) < Math.hypot(p.x - q.x, p.z - q.z), g = goM ? mate : p;
      const dx = g.x - q.x, dz = g.z - q.z, d = Math.hypot(dx, dz) || 1e-6;
      q.h = turnTo(q.h, Math.atan2(dx, dz), Math.min(1, dt * 6));
      if (d > 0.85 * k.s) { q.x += Math.sin(q.h) * k.v * dt; q.z += Math.cos(q.h) * k.v * dt; }
      q.ph += dt * k.v * 3.2;
      collide(q, 0.38);
      if (!goM && d < 1.05 * k.s && !p.down && p.inv <= 0) {
        p.hp -= q.k === 2 ? 26 : 12;
        p.inv = 0.55;
        K.shake = 0.45;
        K.flash("#ff2846", 0.3);
        sfx("hurt");
        navigator.vibrate?.(60);
        if (p.hp <= 0) {
          p.down = 3;
          p.hp = 0;
          sfx("lose");
          K.say("💀 Yiqildingiz! 3 soniya...", "#ff8c9e");
          S.burst(p.x, 1, p.z, { n: 30, colors: [K.col, "#fff"], speed: 5 });
        }
      }
    }
    for (let i = 0; i < zs.length; i++) for (let j = i + 1; j < zs.length; j++) { // bir-biriga kirib ketmasin
      const a = zs[i], b = zs[j], dx = b.x - a.x, dz = b.z - a.z, r = 0.42 * (KIND[a.k].s + KIND[b.k].s), d2 = dx * dx + dz * dz;
      if (d2 < r * r && d2 > 1e-6) { const d = Math.sqrt(d2), f = (r - d) / d / 2; a.x -= dx * f; a.z -= dz * f; b.x += dx * f; b.z += dz * f; }
    }
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i], m = b.m.position;
      b.t += dt;
      m.x += b.vx * dt;
      m.z += b.vz * dt;
      const q = zs.find((z) => z.up >= 1 && Math.hypot(z.x - m.x, z.z - m.z) < 0.62 * KIND[z.k].s + 0.16), wall = solid.some((s) => Math.hypot(s.x - m.x, s.z - m.z) < s.r * 0.8);
      if (q) hurtZ(q, b);
      if (q || wall || b.t > 0.5) { scene.remove(b.m); bullets.splice(i, 1); }
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      if (!d.m) { d.m = dropM(d.kind); scene.add(d.m); }
      d.t += dt;
      d.m.position.set(d.x, 0.2 + Math.sin(d.t * 4) * 0.12, d.z);
      d.m.rotation.y += dt * 2;
      const got = !p.down && Math.hypot(d.x - p.x, d.z - p.z) < 1.2;
      if (got) {
        if (d.kind === "med") p.hp = Math.min(100, p.hp + 45); else p.tri = 9;
        K.say(d.kind === "med" ? "❤️ +45" : "🔫 Uchtalik o'q!", d.kind === "med" ? "#2ee59d" : "#ffd23f");
        sfx("upgrade");
      }
      if (got || d.t > 14) { scene.remove(d.m); drops.splice(i, 1); }
    }
  }

  /** O'yinchi qayerga nishon olyapti (burchak) yoki null. */
  function aiming() {
    const a = K.aim;
    if (a.mouse) { const q = S.pick(a.px, a.py, 1.2); return q && Math.atan2(q[0] - p.x, q[1] - p.z); }
    if (a.on) return Math.atan2(a.x, a.y);
    if (K.keys.go) { const q = nearest(p.x, p.z, RANGE); return q ? Math.atan2(q.x - p.x, q.z - p.z) : p.h; } // sichqonchasiz klaviatura
    return null;
  }
  const reload = () => { if (p.load || p.down || p.ammo === MAG) return; p.load = LOAD; sfx("click", { pitch: 0.7 }); K.btn.re.classList.remove("call"); };

  const auto = {};
  return {
    key: (k) => k === "re" && reload(),
    step(dt, t) {
      world(dt, t);
      p.inv -= dt;
      p.flash -= dt;
      p.tri = Math.max(0, p.tri - dt);
      if (p.down) {
        if ((p.down -= dt) <= 0) {
          Object.assign(p, { down: 0, hp: 100, inv: 2, x: 0, z: 0 });
          for (const q of zs) { const d = Math.hypot(q.x, q.z) || 1; if (d < 6) { q.x *= 9 / d; q.z *= 9 / d; } }
          K.say("Qaytdingiz!", "#2ee59d");
        }
      } else {
        const [dx, dy] = K.dir(), n = Math.hypot(dx, dy);
        p.walk = n > 0.1;
        p.x += dx * 5.4 * dt;
        p.z += dy * 5.4 * dt;
        collide(p, 0.45);
        const h = aiming(), on = K.aim.on || !!K.keys.go;
        if (h !== null) p.h = turnTo(p.h, h, Math.min(1, dt * 22));
        else if (p.walk) p.h = turnTo(p.h, Math.atan2(dx, dy), Math.min(1, dt * 14));
        p.on = on && p.ammo > 0 && !p.load;
        if (p.load && (p.load -= dt) <= 0) { p.load = 0; p.ammo = MAG; sfx("upgrade", { vol: 0.5, pitch: 1.4 }); }
        p.fire -= dt;
        if (on && !p.load && p.fire <= 0) {
          p.fire = 0.17;
          if (p.ammo > 0) {
            p.ammo--;
            p.flash = 0.05;
            shoot(p, 0, (Math.random() - 0.5) * 0.05);
            if (p.tri) { shoot(p, 0, 0.2); shoot(p, 0, -0.2); }
            sfx("laser", { vol: 0.5, pitch: 0.95 + Math.random() * 0.1 });
          } else { p.fire = 0.4; sfx("click"); }
          if (!p.ammo) { K.btn.re.classList.add("call"); if (t - p.dry > 6) { p.dry = t; K.say("🔄 O'q tugadi — o'qlang!", "#ffd23f"); } }
        }
      }
      if (!K.bot && K.opp.p) mateFire(dt);
    },
    bot: K.bot && {
      step(dt, t) {
        if ((botT -= dt) <= 0) { // aylanib yuradi, zombidan uzoqlashadi
          botT = 0.35;
          const q = nearest(mate.x, mate.z, 5), home = Math.hypot(mate.x, mate.z) > 9;
          const a = home ? Math.atan2(-mate.z, -mate.x) : q ? Math.atan2(mate.z - q.z, mate.x - q.x) + 0.6 : Math.atan2(mate.z, mate.x) + 1.7;
          bd = [Math.cos(a), Math.sin(a)];
        }
        mate.walk = true;
        mate.x += bd[0] * 3.6 * dt;
        mate.z += bd[1] * 3.6 * dt;
        collide(mate, 0.45);
        if (K.coop) mateFire(dt);
        else {
          mate.h = turnTo(mate.h, Math.atan2(bd[0], bd[1]), dt * 8);
          if ((botAcc += dt * (0.36 + heat(t, K.len) * 0.55) * (0.6 + Math.random() * 0.8)) >= 1) { botAcc--; mate.pts += Math.random() < 0.06 ? 6 : Math.random() < 0.25 ? 2 : 1; mate.flash = 0.08; }
          else mate.flash -= dt;
        }
      },
      pose: () => [mate.x, mate.z, mate.h, 1, 0],
      value: () => mate.pts,
    },
    // sinov/video: zombidan qochib, o'ljaga qarab yuradi, eng yaqinini nishonga oladi va o'qlaydi
    auto() {
      const e = nearest(p.x, p.z, 9);
      if (p.ammo < 1 || (!e && p.ammo < 7)) reload();
      auto.a = turnTo(auto.a || 0, e ? Math.atan2(e.x - p.x, e.z - p.z) : p.h, 0.045);
      Object.assign(K.aim, { mouse: false, x: Math.sin(auto.a), y: Math.cos(auto.a), on: !!e && Math.abs(Math.sin(auto.a - Math.atan2(e.x - p.x, e.z - p.z))) < 0.25 });
      const d = drops[0], q = nearest(p.x, p.z, 4.2);
      const a = q ? Math.atan2(p.z - q.z, p.x - q.x) + 0.7 : d ? Math.atan2(d.z - p.z, d.x - p.x) : Math.atan2(-p.z, -p.x) + 1.1;
      return [Math.cos(a), Math.sin(a)];
    },
    pose: () => [+p.x.toFixed(2), +p.z.toFixed(2), +p.h.toFixed(2), p.walk && !p.down ? 1 : 0, p.down ? 1 : 0, p.on && !p.down ? 1 : 0],
    value: () => p.pts,
    note: () => `❤️ ${Math.ceil(p.hp)}  🔫 ${p.load ? "..." : p.ammo}`,
    draw(dt) {
      const o = K.opp.p;
      theirs.visible = !!o;
      if (o) {
        if (!K.bot) Object.assign(mate, { x: o[0], z: o[1], h: o[2], walk: o[3] > 0, down: o[4], on: o[5] > 0 });
        pose(theirs, mate.x, mate.z, mate.h, mate.walk, mate.flash, mate.down, dt);
      }
      pose(mine, p.x, p.z, p.h, p.walk && K.playing, p.flash, p.down, dt);
      beam.visible = K.playing && !p.down && (K.aim.mouse || K.aim.on);
      beam.material.opacity = p.load ? 0.12 : 0.35;
      K.btn.re.style.setProperty("--k", p.load ? 1 - p.load / LOAD : p.ammo / MAG);
      mine.visible = p.inv <= 0 || p.down || Math.floor(p.inv * 14) % 2 === 0;
      lamp.position.x = p.x;
      lamp.position.z = p.z;
      for (let i = 0; i < MAX; i++) {
        const q = zs[i];
        for (const a of PARTS) {
          if (!q) { a.m.setMatrixAt(i, zero); continue; }
          const k = KIND[q.k];
          base.makeRotationY(q.h).scale(sv.setScalar(k.s)).setPosition(q.x, (q.up - 1) * 2 * k.s, q.z);
          loc.makeTranslation(a.x, a.y, a.z);
          if (a.kind === "leg") loc.premultiply(rot.makeRotationX(Math.sin(q.ph + (a.x > 0 ? Math.PI : 0)) * 0.35));
          a.m.setMatrixAt(i, loc.premultiply(base));
          if (a.kind === "body" || a.kind === "skin") a.m.setColorAt(i, c.set(q.hurt > 0 ? "#ffffff" : a.kind === "skin" ? k.col : ["#5b6b8c", "#8c5b5b", "#4a3a66"][q.k]));
        }
      }
      for (const a of PARTS) { a.m.instanceMatrix.needsUpdate = true; if (a.m.instanceColor) a.m.instanceColor.needsUpdate = true; }
      const e = 1 - Math.exp(-dt * 5);
      cam.x += (p.x - cam.x) * e;
      cam.z += (p.z + 9.5 - cam.z) * e;
      camera.position.copy(cam);
      camera.lookAt(cam.x, 0.6, cam.z - 9.5);
      S.light.position.set(p.x - 9, 20, p.z - 7);
      S.light.target.position.set(p.x, 0, p.z);
      S.render(dt);
    },
    destroy: S.destroy,
  };
});
