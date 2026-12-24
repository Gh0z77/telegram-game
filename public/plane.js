// ✈️ 3D Samolyot: dengiz ustida halqalardan uchib o'ting — ular turbo bakini to'ldiradi, uni qachon yoqishni o'zingiz hal qilasiz.
import { run, clamp } from "./kit.js";
import { stage, THREE } from "./kit3.js";
import { sfx, engine } from "./sfx.js";

const LEN = 70, GAP = 46, RX = 15, YMIN = 2, YMAX = 17, RING = 2.7;

export const mount = (el, ctx) => run(el, ctx, {
  dim: 3, len: LEN, icon: "✈️", hint: "Sudrang yoki ← ↑ ↓ → · halqalar turbo yig'adi\n🚀 (yoki Space) bosib turing — ochko ×2", stick: true, btns: [["go", "🚀", "r", "Turbo"]],
}, (K) => {
  const S = stage(K, { sky: ["#3f8de0", "#ffd9b0"], fog: ["#e9d6c4", 90, 330], area: 26, fov: 62, sun: 2.4 }), { scene, camera } = S;
  const R = K.R, motor = engine({ base: 70, range: 90, vol: 0.05 });

  // ── yo'l: halqalar ilon izi bo'lib boradi, oralarida to'siqlar ──
  const rings = [], rocks = [], N = Math.ceil((K.len * 52) / GAP) + 12; // eng tez uchganda ham yo'l yetadi
  let x = 0, y = 8;
  for (let i = 0; i < N; i++) {
    const hard = Math.min(1, i / 45);
    x = clamp(x + (R() - 0.5) * (10 + hard * 10), -RX + 3, RX - 3);
    y = clamp(y + (R() - 0.5) * (6 + hard * 7), 4, YMAX - 2);
    rings.push({ x, y, z: 70 + i * GAP, gold: R() < 0.16, hit: 0 });
    if (i > 2) for (let k = 0; k < 1 + (R() < hard ? 1 : 0); k++) {
      const pillar = R() < 0.45;
      rocks.push({ z: 70 + i * GAP + GAP * (0.35 + R() * 0.3), x: (R() - 0.5) * 2 * RX, y: pillar ? 0 : 4 + R() * 12, r: pillar ? 1.7 : 1.6, pillar, h: 9 + R() * 9, hue: R() });
    }
  }

  // ── dunyo ──
  const seaTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#2f8fb8"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? "#3aa0c8" : "#7fd0e6"; g.fillRect(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 26, 2); }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(26, 26);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ map: seaTex, roughness: 0.35, metalness: 0.1 }));
  sea.rotation.x = -Math.PI / 2;
  sea.receiveShadow = true;
  scene.add(sea);
  const scatter = (geo, color, n, place, glow = 0) => { // bezaklar kamera bilan birga aylanib turadi
    const m = new THREE.InstancedMesh(geo, S.mat(color, { flatShading: true, emissive: color, emissiveIntensity: glow }), n), list = Array.from({ length: n }, (_, i) => place(i));
    m.frustumCulled = false;
    scene.add(m);
    return { m, list };
  };
  const side = () => (Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 90);
  const isles = scatter(new THREE.ConeGeometry(1, 1, 7), "#5fae5a", 26, () => ({ x: side(), z: Math.random() * 400, s: 8 + Math.random() * 16, h: 8 + Math.random() * 26 }));
  const sand = scatter(new THREE.CylinderGeometry(1, 1.25, 1, 9), "#ecd7a0", 26, (i) => ({ ...isles.list[i], s: isles.list[i].s * 1.25, h: 1.4 }));
  const clouds = scatter(new THREE.IcosahedronGeometry(1, 1), "#ffffff", 34, () => ({ x: side() * 1.2, y: 26 + Math.random() * 30, z: Math.random() * 400, s: 5 + Math.random() * 8, h: 3 + Math.random() * 3 }), 0.45);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const wrapZ = ({ m, list }, z) => {
    list.forEach((o, i) => {
      const zz = z - 40 + ((((o.z - z) % 400) + 400) % 400);
      m.setMatrixAt(i, m4.compose(v3.set(o.x, o.y ?? o.h / 2 - 0.4, zz), q4, s3.set(o.s, o.h, o.s)));
    });
    m.instanceMatrix.needsUpdate = true;
  };

  const ringGeo = new THREE.TorusGeometry(RING, 0.22, 10, 30);
  const ringM = Array.from({ length: 7 }, () => {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshStandardMaterial({ emissiveIntensity: 0.9, roughness: 0.4 }));
    scene.add(m);
    return m;
  });
  const pillarGeo = new THREE.CylinderGeometry(1.1, 1.8, 1, 7), balloonGeo = new THREE.SphereGeometry(1.6, 16, 12);
  const rockM = Array.from({ length: 14 }, () => {
    const g = new THREE.Group(), a = new THREE.Mesh(pillarGeo, S.mat("#8d7a6b", { flatShading: true })), b = new THREE.Mesh(balloonGeo, S.mat("#ff5470", { roughness: 0.35 }));
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.8), S.mat("#7a4a28"));
    basket.position.y = -2.5;
    b.add(basket);
    a.castShadow = b.castShadow = true;
    g.add(a, b);
    scene.add(g);
    return g;
  });

  function plane(color, ghost) {
    const g = S.boxes([[0.7, 0.7, 3.2, 0, 0, 0, color], [0.5, 0.45, 0.9, 0, 0.5, -0.1, "#bfe6ff"], [5.4, 0.14, 1.1, 0, 0.05, -0.2, "#ffffff"], [1.1, 0.15, 1.12, -2.2, 0.06, -0.2, color], [1.1, 0.15, 1.12, 2.2, 0.06, -0.2, color],
      [2, 0.12, 0.7, 0, 0.1, -1.45, "#ffffff"], [0.14, 1, 0.8, 0, 0.6, -1.45, color], [0.5, 0.5, 0.3, 0, 0, 1.7, "#333344"]]);
    const prop = new THREE.Mesh(new THREE.BoxGeometry(2, 0.14, 0.06), S.mat("#22222c"));
    prop.position.z = 1.9;
    g.add(prop);
    g.prop = prop;
    if (ghost) g.traverse((m) => { if (m.material) { m.material.transparent = true; m.material.opacity = K.coop ? 0.9 : 0.55; } });
    scene.add(g);
    return g;
  }
  const mine = plane(K.col), theirs = plane(K.ocol, true), tag = S.label(ctx.names[K.other], K.ocol);
  tag.position.y = 2;
  theirs.add(tag);
  theirs.visible = false;

  const pilot = () => ({ x: K.me ? 2 : -2, y: 8, z: 0, vx: 0, vy: 0, v: 30, ri: 0, ro: 0, pts: 0, combo: 0, tank: 0, boost: 0, spin: 0, inv: 0 });
  const p = pilot(), b = K.bot ? pilot() : null;
  if (b) b.x = 2;

  function fly(s, [dx, dy], dt, isMe, go) {
    s.boost = Math.max(0, s.boost - dt);
    if (go && s.tank > 0 && !s.spin) {
      if (isMe && !s.boost) { sfx("whoosh"); K.say("🚀 TURBO ×2", "#ff9a3f"); }
      s.tank = Math.max(0, s.tank - dt / 2.6);
      s.boost = 0.2;
    }
    s.spin = Math.max(0, s.spin - dt);
    s.inv = Math.max(0, s.inv - dt);
    s.v += ((s.spin ? 16 : s.boost ? 50 : 32 + Math.min(8, K.t * 0.12)) - s.v) * Math.min(1, dt * 2.5);
    s.vx += (dx * 17 - s.vx) * Math.min(1, dt * 5);
    s.vy += (-dy * 13 - s.vy) * Math.min(1, dt * 5);
    s.x = clamp(s.x + s.vx * dt, -RX, RX);
    s.y = clamp(s.y + s.vy * dt, YMIN, YMAX);
    s.z += s.v * dt;
    for (; s.ri < N && rings[s.ri].z <= s.z; s.ri++) {
      const r = rings[s.ri];
      if (Math.hypot(s.x - r.x, s.y - r.y) < RING + 0.35) {
        s.combo++;
        const add = ((r.gold ? 25 : 10) + (s.combo % 5 === 0 ? 10 : 0)) * (s.boost ? 2 : 1), was = s.tank;
        s.pts += add;
        s.tank = Math.min(1, s.tank + (r.gold ? 0.5 : 0.24)); // halqa bakni to'ldiradi, yoqish — o'yinchining ishi
        if (!isMe) continue;
        if (s.tank === 1 && was < 1) sfx("bell", { vol: 0.5 });
        r.hit = 1;
        sfx(r.gold ? "upgrade" : "coin");
        if (s.combo % 5 === 0) { K.say(`KOMBO ×${s.combo}  +${add}`); sfx("perfect", { vol: 0.6 }); } else K.say(`+${add}`, r.gold ? "#ffd23f" : "#fff");
        S.burst(s.x, s.y, s.z + 3, { n: 18, colors: r.gold ? ["#ffd23f", "#fff"] : [K.col, "#fff"], speed: 7, up: 0, g: 2 });
      } else {
        if (isMe && s.combo >= 3) sfx("land");
        s.combo = 0;
      }
    }
    while (s.ro < rocks.length && rocks[s.ro].z < s.z - 3) s.ro++;
    for (let i = s.ro; i < rocks.length && rocks[i].z < s.z + 3; i++) {
      const o = rocks[i];
      if (s.inv || Math.abs(o.z - s.z) > 1.8 || Math.abs(o.x - s.x) > o.r + 0.9 || (o.pillar ? s.y > o.h + 0.3 : Math.abs(o.y - s.y) > o.r + 0.6)) continue;
      s.spin = 1;
      s.inv = 2;
      s.combo = 0;
      s.boost = 0;
      s.pts = Math.max(0, s.pts - 10);
      if (!isMe) continue;
      K.shake = 0.8;
      K.flash("#ff2846", 0.4);
      K.say("💥 −10", "#ff8c9e");
      sfx("crash");
      navigator.vibrate?.(120);
      S.burst(s.x, s.y, s.z + 1, { n: 30, colors: ["#ff9a3f", "#ffd23f", "#777"], speed: 8 });
    }
  }
  // robot: keyingi halqaga buriladi, yo'lidagi to'siqdan qochadi
  let wob = 0, bdir = [0, 0];
  function autopilot(s, err) {
    const r = rings[s.ri];
    if (!r) return [0, 0];
    let tx = r.x + Math.sin(wob * 1.3) * err, ty = r.y + Math.cos(wob * 1.7) * err;
    for (let i = s.ro; i < rocks.length && rocks[i].z < s.z + 26; i++) {
      const o = rocks[i];
      if (Math.abs(o.x - s.x) < o.r + 1.8 && (o.pillar ? s.y < o.h + 1.5 : Math.abs(o.y - s.y) < o.r + 1.8)) tx = o.x + (s.x >= o.x ? 1 : -1) * (o.r + 3);
    }
    return [clamp((tx - s.x) / 3, -1, 1), clamp((s.y - ty) / 3, -1, 1)];
  }

  const show = (m, x, y, z, roll, pitch, dt) => {
    m.position.set(x, y, z);
    m.rotation.set(pitch, 0, roll);
    m.prop.rotation.z += dt * 40;
  };
  const cam = new THREE.Vector3(p.x, p.y + 3, -10);
  let trail = 0, rush = 0;

  return {
    step(dt) { fly(p, K.dir(), dt, true, K.keys.go); },
    bot: b && {
      step(dt) { wob += dt; bdir = autopilot(b, 2.8); fly(b, bdir, dt, false, b.tank > 0.95 || b.boost > 0); },
      pose: () => [b.x, b.y, b.z, -b.vx * 0.05, -b.vy * 0.03],
      value: () => b.pts,
    },
    auto() { K.keys.go = p.tank > 0.9 || (p.boost > 0 && p.tank > 0); K.btn.go.classList.toggle("on", K.keys.go); return autopilot(p, 0.4); },
    pose: () => [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +(-p.vx * 0.05 + p.spin * 6.28).toFixed(2), +(-p.vy * 0.03).toFixed(2)],
    value: () => p.pts,
    note: () => (p.combo >= 2 ? `×${p.combo}` : ""),
    draw(dt) {
      if (K.done) p.z += p.v * dt; // tugagach ham uchib ketaveradi
      show(mine, p.x, p.y, p.z, -p.vx * 0.05 + p.spin * 6.28, -p.vy * 0.03, dt);
      const o = K.opp.p;
      theirs.visible = !!o && o[2] > p.z - 12;
      if (o) show(theirs, o[0], o[1], o[2], o[3], o[4], dt);
      motor.set(clamp((p.v - 16) / 36, 0, 1), p.boost ? 1 : 0.5);
      if (K.playing && (trail -= dt) < 0) { trail = p.boost ? 0.02 : 0.07; S.burst(p.x, p.y, p.z - 2, { n: 1, colors: p.boost ? ["#ff9a3f"] : ["#ffffff"], speed: 0.6, up: 0, g: 0, size: p.boost ? 0.4 : 0.2, life: 0.6 }); }

      const near = rings.slice(p.ri > 0 ? p.ri - 1 : 0, p.ri + 6);
      ringM.forEach((m, i) => {
        const r = near[i];
        m.visible = !!r;
        if (!r) return;
        r.hit = r.hit ? Math.min(2, r.hit + dt * 3) : 0;
        const c = r.hit ? "#2ee59d" : r.gold ? "#ffd23f" : "#ff8a3f";
        m.material.color.set(c);
        m.material.emissive.set(c);
        m.position.set(r.x, r.y, r.z);
        m.scale.setScalar(r.hit ? r.hit : rings[p.ri] === r ? 1 + Math.sin(K.t * 8) * 0.04 : 1);
        m.rotation.z += dt * (r.gold ? 2 : 0.4);
      });
      const close = rocks.slice(Math.max(0, p.ro - 1), p.ro + 13);
      rockM.forEach((g, i) => {
        const r = close[i];
        g.visible = !!r;
        if (!r) return;
        const [a, bl] = g.children;
        a.visible = r.pillar;
        bl.visible = !r.pillar;
        g.position.set(r.x, r.pillar ? r.h / 2 : r.y + Math.sin(K.t * 1.5 + r.hue * 9) * 0.3, r.z);
        a.scale.y = r.h;
        bl.material.color.setHSL(r.hue, 0.7, 0.55);
      });
      wrapZ(isles, p.z); wrapZ(sand, p.z); wrapZ(clouds, p.z);
      sea.position.z = p.z + 200;
      seaTex.offset.y = -((p.z + 200) / 800) * 26 + K.t * 0.02;

      const e = 1 - Math.exp(-dt * 6);
      cam.x += (p.x * 0.82 - cam.x) * e;
      cam.y += (p.y * 0.86 + 3.1 - cam.y) * e;
      rush += ((p.boost ? 1 : 0) - rush) * Math.min(1, dt * 5);
      camera.zoom = 1 - rush * 0.13; // turboda ko'rish burchagi kengayadi — tezlik seziladi
      camera.updateProjectionMatrix();
      K.btn.go.style.setProperty("--k", p.tank);
      K.btn.go.classList.toggle("call", p.tank === 1 && !p.boost);
      camera.position.set(cam.x, cam.y, p.z - 9.5 - rush * 1.5);
      camera.lookAt(p.x * 0.9, p.y * 0.92 + 0.8, p.z + 14);
      S.light.position.set(p.x + 14, 40, p.z - 8);
      S.light.target.position.set(p.x, 0, p.z + 12);
      S.render(dt);
    },
    destroy() { motor.stop(); S.destroy(); },
  };
});
