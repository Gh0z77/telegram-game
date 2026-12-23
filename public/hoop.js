// 🏀 3D Basketbol: to'pni orqaga tortib qo'yib yuborasiz (ragatka kabi). Savat asta-sekin qimirlay boshlaydi.
import { run, clamp, gauss } from "./kit.js";
import { stage, THREE } from "./kit3.js";
import { sfx } from "./sfx.js";

const LEN = 60, G = 9.8, BR = 0.2, RIM = 0.45, HY = 3.05, ELEV = 1.05; // ELEV — otish burchagi (60°)
const BOARD_Z = -0.62;

export const mount = (el, ctx) => run(el, ctx, {
  dim: 3, len: LEN, icon: "🏀", hint: "To'pni pastga torting va qo'yib yuboring", steps: [3],
}, (K) => {
  const S = stage(K, { sky: ["#1b1740", "#51357a"], sun: 2.2, hemi: 1.5, area: 8, fov: 55 }), { scene, camera } = S;
  S.light.position.set(4, 11, 7);

  // maydon
  const floorTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d");
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#c98a4b" : "#c18245"; g.fillRect(i * 32, 0, 32, 512); g.fillStyle = "#0000000d"; g.fillRect(i * 32, (i * 97) % 512, 32, 3); }
    g.strokeStyle = "#fff"; g.lineWidth = 6;
    g.strokeRect(176, -10, 160, 250);
    g.beginPath(); g.arc(256, 240, 80, 0, 7); g.stroke();
    g.beginPath(); g.arc(256, 30, 330, 0, Math.PI); g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  })();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.45 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 6.4;
  floor.receiveShadow = true;
  scene.add(floor);
  // tomoshabinlar
  const crowd = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.9 }), 150);
  const m4 = new THREE.Matrix4(), cc = new THREE.Color();
  for (let i = 0; i < 150; i++) crowd.setColorAt(i, cc.setHSL(Math.random(), 0.55, 0.55));
  scene.add(crowd);
  S.boxes([0, 1, 2].map((k) => [18, 0.7, 1.1, 0, 0.35 + k * 0.7, -3.4 - k * 1.1, k % 2 ? "#2d2655" : "#372e68"]), scene);

  // savat
  const hoop = new THREE.Group();
  scene.add(hoop);
  S.boxes([[1.9, 1.2, 0.06, 0, HY + 0.52, BOARD_Z, "#f5f6ff"], [0.72, 0.05, 0.02, 0, HY + 0.72, BOARD_Z + 0.04, "#ff5470"], [0.72, 0.05, 0.02, 0, HY + 0.2, BOARD_Z + 0.04, "#ff5470"],
    [0.05, 0.57, 0.02, -0.34, HY + 0.46, BOARD_Z + 0.04, "#ff5470"], [0.05, 0.57, 0.02, 0.34, HY + 0.46, BOARD_Z + 0.04, "#ff5470"], [0.12, 0.08, 0.2, 0, HY, BOARD_Z + 0.1, "#ff7a2f"]], hoop);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(RIM, 0.028, 10, 36), new THREE.MeshStandardMaterial({ color: "#ff7a2f", emissive: "#ff5a10", emissiveIntensity: 0.5 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = HY;
  rim.castShadow = true;
  hoop.add(rim);
  const net = new THREE.Mesh(new THREE.CylinderGeometry(RIM, RIM * 0.6, 0.5, 14, 4, true), new THREE.MeshBasicMaterial({ color: "#ffffff", wireframe: true, transparent: true, opacity: 0.75 }));
  net.position.y = HY - 0.26;
  hoop.add(net);
  const pole = S.boxes([[0.16, 4.2, 0.16, 0, 2.1, -1.6, "#3b3560"], [0.12, 0.12, 1, 0, 3.6, -1.15, "#3b3560"]], scene);

  // to'plar
  const ballTex = (() => {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#f07a2b"; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = "#3a1c0c"; g.lineWidth = 4;
    for (const x of [0, 64, 128, 192, 256]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
    g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const ballGeo = new THREE.SphereGeometry(BR, 24, 18);
  const newBall = (ghost) => {
    const m = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.7, ...(ghost ? { color: K.ocol, transparent: true, opacity: 0.55 } : {}) }));
    m.castShadow = true;
    scene.add(m);
    return m;
  };
  const oppBall = newBall(true);
  oppBall.visible = false;
  const dots = Array.from({ length: 16 }, (_, i) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.055 - i * 0.002, 8, 6), new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 1 - i * 0.05 }));
    d.visible = false;
    scene.add(d);
    return d;
  });

  const hoopAt = (t) => {
    const a = clamp((t - 18) / 6, 0, 1), b = clamp((t - 40) / 5, 0, 1);
    return [Math.sin((t - 18) * 0.95) * 1.15 * a, Math.sin((t - 40) * 1.4) * 0.3 * b];
  };
  // ikkala o'yinchida otish joylari bir xil ketma-ketlikda
  const spots = Array.from({ length: 200 }, (_, i) => (i ? [(K.R() - 0.5) * 2.6, 5 + K.R() * 1.3] : [0, 5.4]));

  function shooter(isMe) {
    const s = { n: 0, balls: [], ready: 0, pts: 0, combo: 0, mesh: isMe ? newBall() : null };
    s.spot = () => spots[s.n % spots.length];
    s.throw = (vx, v) => {
      const [x, z] = s.spot();
      s.balls.push({ p: new THREE.Vector3(x, 1.25, z), v: new THREE.Vector3(vx, Math.sin(ELEV) * v, -Math.cos(ELEV) * v), id: s.n, clean: true, t: 0, mesh: isMe ? newBall() : null, spin: 6 + Math.random() * 3 });
      s.n++;
      s.ready = 0.45;
    };
    s.step = (dt, t) => {
      s.ready -= dt;
      const [hx, hy] = hoopAt(t), y0 = HY + hy;
      for (const b of s.balls) {
        b.t += dt;
        const py = b.p.y;
        b.v.y -= G * dt;
        b.p.addScaledVector(b.v, dt);
        // shchit
        if (b.v.z < 0 && b.p.z - BR < BOARD_Z + 0.03 && b.p.z > BOARD_Z - 0.3 && Math.abs(b.p.x - hx) < 1.05 && Math.abs(b.p.y - y0 - 0.52) < 0.72) {
          b.p.z = BOARD_Z + 0.03 + BR;
          b.v.z *= -0.55;
          b.clean = false;
          if (isMe) sfx("place", { vol: 0.8 });
        }
        // halqa: eng yaqin nuqtasidan qaytadi
        const dx = b.p.x - hx, dz = b.p.z, d = Math.hypot(dx, dz) || 1e-6;
        const nx = b.p.x - (hx + (dx / d) * RIM), ny = b.p.y - y0, nz = b.p.z - (dz / d) * RIM, n = Math.hypot(nx, ny, nz);
        if (n < BR + 0.02 && !b.in) {
          const vn = (b.v.x * nx + b.v.y * ny + b.v.z * nz) / n;
          if (vn < 0) {
            b.v.x -= (1.55 * vn * nx) / n; b.v.y -= (1.55 * vn * ny) / n; b.v.z -= (1.55 * vn * nz) / n;
            b.clean = false;
            if (isMe) sfx("hit", { vol: 0.35 });
          }
        }
        if (!b.in && py >= y0 && b.p.y < y0 && d < RIM - 0.05) { b.in = true; score(b, hx, y0); }
        if (b.in && b.p.y > y0 - 0.6) { b.v.x *= 1 - 6 * dt; b.v.z *= 1 - 6 * dt; }
        if (b.p.y < BR) {
          if (!b.in && !b.miss) { b.miss = true; s.combo = 0; }
          b.p.y = BR;
          b.v.y = Math.abs(b.v.y) * 0.62;
          if (isMe && b.v.y > 1) sfx("land", { vol: 0.5 });
        }
      }
      while (s.balls.length && s.balls[0].t > 3.2) { const b = s.balls.shift(); if (b.mesh) { scene.remove(b.mesh); b.mesh.material.dispose(); } }
    };
    function score(b, hx, y) {
      s.combo++;
      const fire = s.combo >= 3, add = (b.clean ? 3 : 2) + (fire ? 1 : 0);
      if (!K.done) s.pts += add;
      swish = 1;
      if (!isMe) return;
      cheer = 1;
      sfx("perfect", { pitch: 1 + Math.min(0.8, s.combo * 0.08) });
      if (fire) sfx("whoosh", { vol: 0.5 });
      K.say(`${b.clean ? "TOZA! " : ""}+${add}${fire ? ` 🔥×${s.combo}` : ""}`, fire ? "#ff9a3f" : b.clean ? "#2ee59d" : "#ffd23f");
      S.burst(hx, y, 0, { n: fire ? 40 : 20, colors: fire ? ["#ff5a10", "#ffd23f", "#ff9a3f"] : ["#ffd23f", "#fff", K.col], speed: 3, up: 2 });
      navigator.vibrate?.(20);
    }
    return s;
  }
  let swish = 0, cheer = 0, aim = null, clock = 0;
  const my = shooter(true), rob = K.bot ? shooter(false) : null;

  // eng to'g'ri kuch: savatga yetadigan tezlik
  const ideal = ([, z], hy) => { const d = z, h = HY + hy - 1.25; return Math.sqrt((G * d * d) / (2 * Math.cos(ELEV) ** 2 * (d * Math.tan(ELEV) - h))); };
  /** Tortish → tezlik. Nishonga juda yaqin bo'lsagina biroz yordam beramiz: qolgani — o'yinchining qo'li. */
  function shot(a) {
    const spot = my.spot(), [, hy] = hoopAt(K.t), v0 = ideal(spot, hy);
    let v = 5.6 + a.y * 6.4, vx = -a.x * 5;
    const T = spot[1] / (Math.cos(ELEV) * v), [hx] = hoopAt(K.t + T), ix = (hx - spot[0]) / T;
    if (Math.abs(v - v0) < 0.4) v += (v0 - v) * 0.3;
    if (Math.abs(vx - ix) * T < 0.4) vx += (ix - vx) * 0.3;
    return [vx, v];
  }
  const readAim = (p, f) => {
    const h = K.el.clientHeight * 0.42;
    aim = p.py - f.py > 8 ? { x: clamp((p.px - f.px) / h, -0.8, 0.8), y: clamp((p.py - f.py) / h, 0, 1) } : null;
  };
  const fire = () => {
    if (aim && K.playing && my.ready <= 0 && aim.y > 0.08) { my.throw(...shot(aim)); sfx("whoosh", { vol: 0.45 }); }
    aim = null;
  };
  const cam = new THREE.Vector3(0, 2.2, 9), look = new THREE.Vector3();

  return {
    move: readAim,
    up: fire,
    // klaviatura: Space bosib turilsa kuch yig'iladi, ←/→ — yo'nalish
    key(k) { if (k === "go" && K.playing && my.ready <= 0) aim = { x: 0, y: 0.05, k: true }; },
    keyup(k) { if (k === "go") fire(); },
    step(dt, t) {
      if (aim?.k) {
        aim.y = Math.min(1, aim.y + dt * 0.55);
        aim.x = clamp(aim.x + ((K.keys.l ? 1 : 0) - (K.keys.r ? 1 : 0)) * dt * 0.6, -0.8, 0.8);
      }
      my.step(dt, t);
    },
    bot: rob && {
      step(dt, t) {
        rob.step(dt, t);
        if (rob.ready > 0) return;
        rob.wait = (rob.wait ?? 1) - dt;
        if (rob.wait > 0) return;
        const sp = rob.spot(), [, hy] = hoopAt(t), v = ideal(sp, hy), T = sp[1] / (Math.cos(ELEV) * v), [hx] = hoopAt(t + T);
        rob.throw((hx - sp[0]) / T + gauss() * 0.16, v + gauss() * 0.13);
        rob.wait = 1.1 + Math.random() * 1.1;
      },
      pose: () => { const b = rob.balls.find((x) => !x.miss && x.t < 2.2); return b ? [b.p.x, b.p.y, b.p.z, 1] : [0, -5, 5, 0]; },
      value: () => rob.pts,
    },
    pose: () => {
      const b = my.balls.find((x) => !x.miss && x.t < 2.2);
      return b ? [+b.p.x.toFixed(2), +b.p.y.toFixed(2), +b.p.z.toFixed(2), 1] : [0, -5, 5, 0];
    },
    value: () => my.pts,
    note: () => (my.combo >= 2 ? `🔥×${my.combo}` : ""),
    // sinov uchun: aniq otish
    auto(err = 0) { if (my.ready > 0) return; const sp = my.spot(), v = ideal(sp, hoopAt(K.t)[1]), T = sp[1] / (Math.cos(ELEV) * v), [hx] = hoopAt(K.t + T); my.throw((hx - sp[0]) / T + gauss() * err, v + gauss() * err); },
    /** Aniq tushadigan tortish [x, y] (0..1); to'p tayyor bo'lmasa — null. Video yozish uchun. */
    need() { if (my.ready > 0) return null; const sp = my.spot(), v = ideal(sp, hoopAt(K.t)[1]), T = sp[1] / (Math.cos(ELEV) * v); return [-(hoopAt(K.t + T)[0] - sp[0]) / T / 5, (v - 5.6) / 6.4]; },
    draw(dt, t) {
      clock += dt;
      if (K.done) { // vaqt tugaganda havodagi to'plar tushib bo'lsin (ochkosiz)
        my.step(dt, t);
      }
      const [hx, hy] = hoopAt(Math.max(0, t));
      hoop.position.set(hx, hy, 0);
      pole.position.set(hx, 0, 0);
      swish = Math.max(0, swish - dt * 3);
      net.scale.set(1 + swish * 0.12, 1 + Math.sin(swish * 9) * 0.25 * swish, 1 + swish * 0.12);
      cheer = Math.max(0, cheer - dt * 0.8);
      for (let i = 0; i < 150; i++) {
        const row = i % 3;
        crowd.setMatrixAt(i, m4.makeTranslation(((i / 3) | 0) * 0.36 - 9 + row * 0.12, 0.95 + row * 0.7 + Math.abs(Math.sin(clock * (cheer ? 9 : 2) + i * 1.7)) * (0.06 + cheer * 0.35), -3.3 - row * 1.1));
      }
      crowd.instanceMatrix.needsUpdate = true;
      for (const b of my.balls) { b.mesh.position.copy(b.p); b.mesh.rotation.x -= b.spin * dt; }
      const [sx, sz] = my.spot(), pull = aim ? aim.y : 0;
      my.mesh.visible = my.ready <= 0 && !K.done;
      my.mesh.position.set(sx + (aim ? aim.x * 0.5 : 0), 1.25 - pull * 0.35, sz + pull * 0.45);
      my.mesh.rotation.y = clock;
      // yo'l nuqtalari: parvozning birinchi 60 foizi
      const [vx, v] = aim && aim.y > 0.08 ? shot(aim) : [0, 0], T = v ? sz / (Math.cos(ELEV) * v) : 0;
      dots.forEach((d, i) => {
        d.visible = !!v && my.ready <= 0;
        const q = ((i + 1) / 16) * T * 0.62;
        d.position.set(sx + vx * q, 1.25 + Math.sin(ELEV) * v * q - (G * q * q) / 2, sz - Math.cos(ELEV) * v * q);
      });
      const op = K.opp.p;
      oppBall.visible = !!op && op[3] > 0 && op[1] > 0;
      if (oppBall.visible) { oppBall.position.set(op[0], op[1], op[2]); oppBall.rotation.x -= 6 * dt; }
      const e = 1 - Math.exp(-dt * 5);
      cam.lerp(look.set(sx * 0.85, 2.05, sz + 3.3), e);
      camera.position.copy(cam);
      camera.lookAt(sx * 0.3 + hx * 0.3, 2.35, 0);
      S.render(dt);
    },
    destroy: S.destroy,
  };
});
