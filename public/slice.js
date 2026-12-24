// 🍉 Meva kesar: barmoq bilan chizib mevalarni kesing, bombaga tegmang. Mevalar ikkala o'yinchida bir xil uchadi.
import { run, clamp, heat } from "./kit.js";
import { sfx } from "./sfx.js";

const LEN = 60, W = 400, H = 640, G = 620;
const FRUIT = [ // nom, radius, po'st, ichi, qirra, urug'
  { r: 38, skin: "#2f9e44", stripe: "#1d6e2e", in: "#ff5a6e", rim: "#eafbe0", seed: "#2a1a1a" }, // tarvuz
  { r: 29, skin: "#ff922b", in: "#ffb866", rim: "#fff1dc", seg: "#ff9a3f" }, // apelsin
  { r: 28, skin: "#e03131", in: "#fff6d8", rim: "#ffd9d0", seed: "#6b3a1e", leaf: true }, // olma
  { r: 26, skin: "#8a6d3b", in: "#9bd346", rim: "#dff5b0", seed: "#25311a", core: "#f4f9e0" }, // kivi
  { r: 26, skin: "#ffe03a", in: "#fff3a0", rim: "#fffbe0", seg: "#ffe25a" }, // limon
  { r: 25, skin: "#9c36b5", in: "#ffc9e9", rim: "#f3d9fa", core: "#c2255c" }, // olxo'ri
];

export const mount = (el, ctx) => run(el, ctx, {
  box: [W, H], len: LEN, icon: "🍉", hint: "Barmoq bilan chizib kesing · 💣 ga tegmang", steps: [2],
}, (K) => {
  const R = K.R, g = K.g;
  // ── reja: hamma uchish vaqti va yo'li urug'dan ──
  const items = [];
  for (let t = 0.8; t < K.len - 1.6;) {
    const h = heat(t, K.len), n = 1 + Math.floor(R() * (1.6 + h * 2.7));
    for (let k = 0; k < n; k++) {
      const x = 60 + R() * (W - 120), peak = 330 + R() * 210, vy = Math.sqrt(2 * G * peak);
      const bomb = R() < 0.09 + h * 0.13, gold = !bomb && R() < 0.05;
      items.push({ t: t + k * 0.13, x, vx: ((W / 2 - x) / (W / 2)) * 70 + (R() - 0.5) * 60, vy, f: Math.floor(R() * 6), bomb, gold, w: (R() - 0.5) * 7, cut: false, id: items.length });
    }
    t += (1.55 - h * 0.8) * (0.8 + R() * 0.4);
  }
  const at = (i, t) => { const a = t - i.t; return [i.x + i.vx * a, H + 40 - i.vy * a + (G / 2) * a * a]; };
  const live = (i, t) => !i.cut && t > i.t && at(i, t)[1] < H + 60;

  const halves = [], drops = [], stains = [], floats = [], blade = [], foe = [];
  let pts = 0, stun = 0, streak = 0, streakT = 0, streakAt = [0, 0], cur = null, down = false;
  const rad = (i) => (i.bomb ? 27 : FRUIT[i.f].r);
  const juice = (i) => (i.gold ? "#ffd23f" : FRUIT[i.f].in);

  function splash(x, y, col, n = 16) {
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, v = 60 + Math.random() * 230; drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 2 + Math.random() * 5, t: 0, c: col }); }
    stains.push({ x, y, c: col, t: 0, b: Array.from({ length: 6 }, () => [(Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, 8 + Math.random() * 20]) });
    if (stains.length > 14) stains.shift();
  }
  function closeStreak() {
    if (streak >= 3) {
      pts += streak * 2;
      K.say(`${streak}× KOMBO +${streak * 2}`, "#ffd23f");
      sfx("perfect", { pitch: 1 + streak * 0.08 });
    }
    streak = 0;
  }
  function cut(i, t, ang) {
    i.cut = true;
    const [x, y] = at(i, t);
    if (i.bomb) {
      pts = Math.max(0, pts - 15);
      stun = 1;
      streak = 0;
      blade.length = 0;
      K.shake = 1.3;
      K.flash("#fff", 0.8);
      K.say("💣 −15", "#ff8c9e");
      sfx("boom");
      navigator.vibrate?.(200);
      for (const c of ["#ff9a3f", "#ffd23f", "#777"]) splash(x, y, c, 14);
      stains.splice(-3);
      return;
    }
    const add = i.gold ? 10 : 2;
    pts += add;
    streak++;
    streakT = 0.32;
    streakAt = [x, y];
    const a = t - i.t, vy = -i.vy + G * a, rot = i.w * a;
    for (const s of [-1, 1]) halves.push({ i, s, x, y, vx: i.vx + Math.cos(ang + Math.PI / 2) * s * 95, vy: vy * 0.6 + Math.sin(ang + Math.PI / 2) * s * 95 - 40, a: ang, w: s * (2 + Math.random() * 3), t: 0, rot });
    splash(x, y, juice(i));
    floats.push({ x, y: y - 20, s: `+${add}`, t: 0, c: i.gold ? "#ffd23f" : "#fff" });
    sfx("cut", { vol: 1 });
    sfx(i.gold ? "upgrade" : "pop", { vol: 0.7 });
  }
  /** Kesma: a → b chizig'i tegib o'tgan mevalar. */
  function swipe(a, b) {
    if (!K.playing || stun > 0) return;
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
    if (L < 9) return;
    for (const i of items) {
      if (i.t > K.t) break;
      if (!live(i, K.t)) continue;
      const [x, y] = at(i, K.t), k = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L, 0, 1);
      if (Math.hypot(a[0] + dx * k - x, a[1] + dy * k - y) < rad(i) * (i.bomb ? 0.75 : 1.05)) cut(i, K.t, Math.atan2(dy, dx));
    }
  }

  // ── rasmlar ──
  function whole(i, x, y, rot) {
    g.save();
    g.translate(x, y); g.rotate(rot);
    if (i.bomb) {
      g.fillStyle = "#22222c"; g.beginPath(); g.arc(0, 0, 27, 0, 7); g.fill();
      g.fillStyle = "#ffffff30"; g.beginPath(); g.arc(-9, -10, 7, 0, 7); g.fill();
      g.fillStyle = "#555566"; g.fillRect(-6, -34, 12, 9);
      g.strokeStyle = "#c9a26b"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -34); g.quadraticCurveTo(8, -46, 17, -42); g.stroke();
      g.fillStyle = Math.random() < 0.5 ? "#ffd23f" : "#ff7a2f"; g.beginPath(); g.arc(17, -42, 5 + Math.random() * 4, 0, 7); g.fill();
      g.fillStyle = "#ff4d5e"; g.font = "800 24px sans-serif"; g.textAlign = "center"; g.fillText("✕", 0, 9);
    } else {
      const f = FRUIT[i.f];
      if (i.gold) { g.fillStyle = "#ffd23f44"; g.beginPath(); g.arc(0, 0, f.r + 9 + Math.sin(K.t * 9) * 3, 0, 7); g.fill(); }
      g.fillStyle = i.gold ? "#ffc61a" : f.skin; g.beginPath(); g.arc(0, 0, f.r, 0, 7); g.fill();
      if (f.stripe && !i.gold) { g.strokeStyle = f.stripe; g.lineWidth = 5; for (const k of [-0.62, 0, 0.62]) { g.beginPath(); g.ellipse(0, 0, Math.abs(k) * f.r + 1, f.r - 2, 0, k < 0 ? 1.57 : -1.57, k < 0 ? 4.71 : 1.57); g.stroke(); } }
      g.fillStyle = "#ffffff45"; g.beginPath(); g.ellipse(-f.r * 0.35, -f.r * 0.42, f.r * 0.28, f.r * 0.17, -0.7, 0, 7); g.fill();
      if (f.leaf) { g.strokeStyle = "#6b3a1e"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -f.r + 2); g.lineTo(3, -f.r - 9); g.stroke(); g.fillStyle = "#51a83c"; g.beginPath(); g.ellipse(12, -f.r - 7, 9, 5, -0.4, 0, 7); g.fill(); }
    }
    g.restore();
  }
  function half(h) {
    const f = FRUIT[h.i.f], r = f.r, gold = h.i.gold;
    g.save();
    g.translate(h.x, h.y); g.rotate(h.a + (h.s > 0 ? 0 : Math.PI));
    // yarim doira: tashqarisi po'st, ichi rangli kesim
    g.fillStyle = gold ? "#ffc61a" : f.skin; g.beginPath(); g.arc(0, 0, r, 0, Math.PI); g.fill();
    g.fillStyle = f.rim; g.beginPath(); g.ellipse(0, 0, r, r * 0.42, 0, 0, 7); g.fill();
    g.fillStyle = gold ? "#ffe680" : f.in; g.beginPath(); g.ellipse(0, 0, r * 0.86, r * 0.34, 0, 0, 7); g.fill();
    if (f.core) { g.fillStyle = f.core; g.beginPath(); g.ellipse(0, 0, r * 0.3, r * 0.12, 0, 0, 7); g.fill(); }
    if (f.seg) { g.strokeStyle = f.rim; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(k * 1.05) * r * 0.85, Math.sin(k * 1.05) * r * 0.33); g.stroke(); } }
    if (f.seed) { g.fillStyle = f.seed; for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(Math.cos(k * 0.9) * r * 0.55, Math.sin(k * 0.9) * r * 0.2, 2.4, 1.6, 0, 0, 7); g.fill(); } }
    g.restore();
  }
  function drawBlade(list, col, wide) {
    if (list.length < 2) return;
    for (let k = 1; k < list.length; k++) {
      const q = k / list.length;
      g.strokeStyle = col; g.globalAlpha = q; g.lineWidth = wide * q; g.lineCap = "round";
      g.beginPath(); g.moveTo(list[k - 1][0], list[k - 1][1]); g.lineTo(list[k][0], list[k][1]); g.stroke();
    }
    g.globalAlpha = 1;
  }
  const wood = document.createElement("canvas");
  wood.width = W; wood.height = H;
  {
    const w = wood.getContext("2d");
    w.fillStyle = "#4b2f22"; w.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) {
      w.fillStyle = i % 2 ? "#54362741" : "#3f271c80"; w.fillRect(0, (i * H) / 6, W, H / 6);
      w.fillStyle = "#2c1a12"; w.fillRect(0, (i * H) / 6, W, 3);
      w.strokeStyle = "#00000022"; w.lineWidth = 2;
      for (let k = 0; k < 5; k++) { w.beginPath(); const y = (i * H) / 6 + 14 + k * 19; w.moveTo(0, y); w.bezierCurveTo(130, y + (Math.random() - 0.5) * 22, 270, y + (Math.random() - 0.5) * 22, W, y); w.stroke(); }
    }
    const v = w.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 430);
    v.addColorStop(0, "#0000"); v.addColorStop(1, "#000a"); w.fillStyle = v; w.fillRect(0, 0, W, H);
  }

  // robot: ko'ringan mevani biroz kechikib kesadi
  const rob = K.bot ? { pts: 0, i: 0, x: W / 2, y: H * 0.7, on: 0, q: [] } : null;

  return {
    down(p) { cur = [p.x, p.y]; down = true; blade.length = 0; blade.push([p.x, p.y, 0]); },
    move(p) { if (!cur) return; const n = [p.x, p.y]; if (stun <= 0) blade.push([n[0], n[1], 0]); swipe(cur, n); if (Math.hypot(n[0] - cur[0], n[1] - cur[1]) > 60) sfx("arrow", { vol: 0.6 }); cur = n; },
    up() { cur = null; down = false; closeStreak(); },
    step(dt) {
      stun -= dt;
      if (streak && (streakT -= dt) <= 0) closeStreak();
    },
    bot: rob && {
      step(dt, t) {
        while (rob.i < items.length && items[rob.i].t < t - 0.55) { const i = items[rob.i++]; if (!i.bomb ? Math.random() < 0.74 : Math.random() < 0.05) rob.q.push({ i, at: t + 0.1 + Math.random() * 0.35 }); }
        const q = rob.q[0];
        rob.on -= dt;
        if (!q) return;
        const [x, y] = at(q.i, t), e = Math.min(1, dt * 16);
        rob.x += (x - rob.x) * e;
        rob.y += (y - rob.y) * e;
        rob.on = 0.12;
        if (t > q.at) { rob.q.shift(); rob.pts = Math.max(0, rob.pts + (q.i.bomb ? -15 : q.i.gold ? 10 : Math.random() < 0.25 ? 4 : 2)); }
      },
      pose: () => [rob.x, rob.y, rob.on > 0 ? 1 : 0],
      value: () => rob.pts,
    },
    // sinov/video uchun: hozir kesish mumkin bo'lgan mevalar
    targets: () => items.filter((i) => !i.bomb && live(i, K.t) && K.t - i.t > 0.5).map((i) => at(i, K.t)),
    bombs: () => items.filter((i) => i.bomb && live(i, K.t)).map((i) => at(i, K.t)),
    pose: () => (cur ? [+cur[0].toFixed(0), +cur[1].toFixed(0), 1] : [W / 2, H, 0]),
    value: () => pts,
    draw(dt, t) {
      g.setTransform(K.scale, 0, 0, K.scale, 0, 0);
      g.drawImage(wood, 0, 0);
      for (const s of stains) {
        s.t += dt;
        g.globalAlpha = Math.max(0, 0.42 - s.t * 0.05); g.fillStyle = s.c;
        for (const [x, y, r] of s.b) { g.beginPath(); g.arc(s.x + x, s.y + y, r, 0, 7); g.fill(); }
      }
      g.globalAlpha = 1;
      for (const i of items) {
        if (i.t > t) break;
        if (!live(i, t)) continue;
        const [x, y] = at(i, t);
        whole(i, x, y, i.w * (t - i.t));
      }
      for (let k = halves.length - 1; k >= 0; k--) {
        const h = halves[k];
        h.t += dt; h.vy += G * 1.3 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.a += h.w * dt;
        if (h.y > H + 60) halves.splice(k, 1); else half(h);
      }
      for (let k = drops.length - 1; k >= 0; k--) {
        const d = drops[k];
        d.t += dt; d.vy += 500 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
        if (d.t > 0.8) { drops.splice(k, 1); continue; }
        g.globalAlpha = 1 - d.t / 0.8; g.fillStyle = d.c; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      // pichoq izlari
      const o = K.opp.p;
      if (o && o[2]) foe.push([o[0], o[1], 0]);
      for (const l of [blade, foe]) { for (const q of l) q[2] += dt; while (l.length && l[0][2] > 0.16) l.shift(); }
      drawBlade(foe, K.ocol, 7);
      drawBlade(blade, K.col, 15);
      drawBlade(blade, "#fff", 7);
      if (foe.length) { const q = foe.at(-1); g.font = "800 13px Manrope, sans-serif"; g.textAlign = "center"; g.fillStyle = K.ocol; g.fillText(ctx.names[K.other], clamp(q[0], 40, W - 40), q[1] - 14); }
      g.textAlign = "center";
      for (let k = floats.length - 1; k >= 0; k--) {
        const f = floats[k];
        f.t += dt;
        if (f.t > 0.7) { floats.splice(k, 1); continue; }
        g.globalAlpha = 1 - f.t / 0.7; g.font = "800 24px Manrope, sans-serif";
        g.fillStyle = "#0008"; g.fillText(f.s, f.x + 2, f.y - f.t * 50 + 2);
        g.fillStyle = f.c; g.fillText(f.s, f.x, f.y - f.t * 50);
      }
      g.globalAlpha = 1;
      if (stun > 0) { g.fillStyle = `rgba(255,40,70,${stun * 0.25})`; g.fillRect(0, 0, W, H); }
    },
  };
});
