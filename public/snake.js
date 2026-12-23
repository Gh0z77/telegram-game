// 🐍 Ilon jangi: sharchalarni yeb kattalashasiz, birovning tanasiga boshingiz bilan urilsangiz — portlaysiz.
// Raqib ilon haqiqiy, qolgan mayda ilonlarni har bir brauzer o'zi yuritadi.
import { run, clamp, turnTo } from "./kit.js";
import { sfx } from "./sfx.js";

const LEN = 75, RAD = 720, GAP = 7, FOOD = 230, START = 10;
const HUES = ["#ff9a3f", "#2ee59d", "#c77dff", "#ffd23f", "#5fd3ff"];

export const mount = (el, ctx) => run(el, ctx, {
  len: LEN, icon: "🐍", hint: "Barmoqni sudrang yoki ← ↑ ↓ → · tanaga urilmang\n⚡ (yoki Space) — tez yurish, lekin uzunlik sarflaydi", stick: true, btns: [["go", "⚡", "r", "Tez yurish"]], angles: [2], steps: [3, 4],
}, (K) => {
  const R = K.R, g = K.g;
  const spot = (r = R, k = 0.94) => { const a = r() * 6.283, d = Math.sqrt(r()) * RAD * k; return [Math.cos(a) * d, Math.sin(a) * d]; };
  const food = Array.from({ length: FOOD }, () => { const [x, y] = spot(); return { x, y, v: 1, c: HUES[Math.floor(R() * 5)], ph: R() * 6 }; });
  const parts = [];

  const make = (x, y, a, len, col) => ({ x, y, a, len, col, path: [[x, y]], dist: 0, dead: 0, eat: 0, inv: 2 });
  const me = make(K.me ? 170 : -170, 0, K.me ? Math.PI : 0, START, K.col);
  const foe = make(-me.x, 0, K.me ? 0 : Math.PI, START, K.ocol); // raqib/sherik (tarmoqdan) yoki robot
  const bots = Array.from({ length: 6 }, (_, i) => { const [x, y] = spot(); return Object.assign(make(x, y, R() * 6, 8 + Math.floor(R() * 14), HUES[i % 5]), { ai: { t: 0, ta: 0 } }); });
  const width = (s) => 7 + Math.min(9, s.len * 0.06);

  /** Bosh yurgan yo'l bo'yicha tana cho'ziladi. */
  function trail(s, d) {
    s.dist += d;
    if (s.dist >= GAP) { s.dist = 0; s.path.unshift([s.x, s.y]); }
    while (s.path.length > s.len + 1) s.path.pop();
  }
  function go(s, dt, v = 128) {
    s.inv = Math.max(0, s.inv - dt);
    s.eat = Math.max(0, s.eat - dt * 3);
    s.x += Math.cos(s.a) * v * dt;
    s.y += Math.sin(s.a) * v * dt;
    trail(s, v * dt);
  }
  function eat(s, mine) {
    const w = width(s) + 9;
    for (let i = food.length - 1; i >= 0; i--) {
      const f = food[i], dx = s.x - f.x, dy = s.y - f.y, d2 = dx * dx + dy * dy;
      if (d2 > w * w) continue; // ovqatni aniq borib yeyish kerak
      s.len += f.v;
      s.eat = 1;
      if (f.drop) food.splice(i, 1);
      else { const [x, y] = spot(Math.random); Object.assign(f, { x, y }); }
      if (mine) sfx("pop", { vol: 0.35 });
    }
  }
  const hits = (s, o) => {
    if (o.dead || s === o) return false;
    const r = (width(s) + width(o)) * 0.75;
    for (let i = o === foe && s === me ? 1 : 0; i < o.path.length; i++) { const dx = s.x - o.path[i][0], dy = s.y - o.path[i][1]; if (dx * dx + dy * dy < r * r) return true; }
    return false;
  };
  /** ⚡ bosilganda tezlashadi: soniyasiga 5 bo'g'in sarflanadi, dumidan sharchalar tushib qoladi. */
  function sprint(s, dt) {
    s.fast = K.keys.go && s.len > START;
    if (!s.fast) return 128;
    if ((s.burn = (s.burn || 0) + dt * 5) >= 1) {
      s.burn -= 1;
      s.len--;
      const [x, y] = s.path.at(-1);
      if (food.length < 420 && Math.random() < 0.6) food.push({ x, y, v: 1, c: s.col, ph: Math.random() * 6, drop: true });
    }
    return 225;
  }
  function burst(s) { // o'lgan ilon ovqatga aylanadi
    s.path.forEach(([x, y], i) => {
      if (i % 2 === 0 && food.length < 420) food.push({ x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 14, v: 1, big: 1, c: s.col, ph: Math.random() * 6, drop: true });
      if (i % 3 === 0) for (let k = 0; k < 3; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220, t: 0, c: s.col });
    });
    if (parts.length > 260) parts.splice(0, parts.length - 260);
  }
  function die(s, mine) {
    burst(s);
    s.dead = mine ? 1.6 : 2.5;
    s.keep = Math.max(START, Math.floor(s.len / 2));
    if (!mine) return sfx("smallboom", { vol: 0.35 });
    K.shake = 0.9;
    K.flash("#ff2846", 0.35);
    K.say("💥 Yarmi yo'qoldi!", "#ff8c9e");
    sfx("boom", { vol: 0.7 });
    navigator.vibrate?.(150);
  }
  function rebirth(s) {
    const [x, y] = spot(Math.random, 0.6);
    Object.assign(s, { x, y, len: s.keep, path: [[x, y]], dist: 0, dead: 0, inv: 2.2, a: Math.atan2(-y, -x) });
  }
  // yo'l oldida tana yoki devor bormi
  const blocked = (s, a, d) => {
    const x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d;
    if (Math.hypot(x, y) > RAD - 16) return true;
    return [me, foe, ...bots].some((o) => o !== s && !o.dead && o.path.some(([px, py], i) => i % 2 === 0 && (px - x) ** 2 + (py - y) ** 2 < 24 ** 2));
  };
  function think(s, dt, sharp) {
    const ai = (s.ai ||= { t: 0, ta: s.a });
    if ((ai.t -= dt) <= 0) {
      ai.t = 0.12 + Math.random() * 0.12;
      let best = null, bd = 1e9;
      for (const f of food) { const d = Math.hypot(f.x - s.x, f.y - s.y) - (f.big ? 90 : 0); if (d < bd && d < 320) { bd = d; best = f; } }
      ai.ta = best ? Math.atan2(best.y - s.y, best.x - s.x) : Math.atan2(-s.y, -s.x);
      for (const off of [0, 0.7, -0.7, 1.5, -1.5, 2.4, -2.4]) if (!blocked(s, ai.ta + off, 34) && (Math.random() > sharp || !blocked(s, ai.ta + off, 62))) { ai.ta += off; break; }
    }
    s.a = turnTo(s.a, ai.ta, Math.min(1, dt * 6));
  }

  let score = START;
  return {
    step(dt) {
      if (me.dead) { if ((me.dead -= dt) <= 0) rebirth(me); }
      else {
        const [dx, dy] = K.dir();
        if (Math.hypot(dx, dy) > 0.15) me.a = turnTo(me.a, Math.atan2(dy, dx), Math.min(1, dt * 7));
        const v = sprint(me, dt);
        if (me.fast && !me.was) sfx("whoosh", { vol: 0.4 });
        me.was = me.fast;
        go(me, dt, v);
        eat(me, true);
        const crash = me.inv <= 0 && ((!K.coop && hits(me, foe)) || bots.some((b) => hits(me, b)));
        if (crash || Math.hypot(me.x, me.y) > RAD) die(me, true);
      }
      score = me.dead ? me.keep : me.len;
      for (const b of bots) {
        if (b.dead) { if ((b.dead -= dt) <= 0) { b.keep = 8 + Math.floor(Math.random() * 12); rebirth(b); } continue; }
        think(b, dt, 0.5);
        go(b, dt, 104);
        eat(b);
        if (b.inv <= 0 && (hits(b, me) || hits(b, foe) || Math.hypot(b.x, b.y) > RAD)) { if (hits(b, me)) { K.say("🐍 Tutdingiz!", "#2ee59d"); sfx("perfect", { vol: 0.6 }); } die(b); }
      }
    },
    bot: K.bot && {
      step(dt) {
        if (foe.dead) { if ((foe.dead -= dt) <= 0) rebirth(foe); return; }
        think(foe, dt, 0.8);
        go(foe, dt, 122);
        eat(foe);
        if (foe.inv <= 0 && ((!K.coop && hits(foe, me)) || bots.some((b) => hits(foe, b)) || Math.hypot(foe.x, foe.y) > RAD)) die(foe);
      },
      pose: () => null, // robot ilon shu yerda yashaydi
      value: () => (foe.dead ? foe.keep : foe.len),
    },
    auto() { think(me, 0.016, 0.9); K.keys.go = me.len > 24 && K.t % 7 < 1.1; K.btn.go.classList.toggle("on", K.keys.go); return [Math.cos(me.ai.ta), Math.sin(me.ai.ta)]; },
    pose: () => [+me.x.toFixed(1), +me.y.toFixed(1), +me.a.toFixed(2), me.dead ? 1 : 0, me.len],
    value: () => score,
    draw(dt, t) {
      const o = K.opp.p;
      if (o && !K.bot) { // raqib tanasini uning yurgan yo'lidan tiklaymiz
        const was = foe.dead;
        foe.dead = o[3];
        if (foe.dead && !was) burst(foe);
        const d = Math.hypot(o[0] - foe.x, o[1] - foe.y);
        if ((!foe.dead && was) || d > 120) foe.path = [[o[0], o[1]]];
        [foe.x, foe.y, foe.a] = o;
        foe.len = clamp(o[4] | 0, 1, 2000);
        trail(foe, Math.min(d, 60));
      }
      K.btn.go.style.setProperty("--k", clamp((me.len - START) / 30, 0, 1));
      const { W, H } = K, z = 1 - Math.min(0.28, me.len * 0.0016);
      K.cx = (K.cx ?? me.x) + (me.x - (K.cx ?? me.x)) * Math.min(1, dt * 9);
      K.cy = (K.cy ?? me.y) + (me.y - (K.cy ?? me.y)) * Math.min(1, dt * 9);
      g.setTransform(K.scale, 0, 0, K.scale, 0, 0);
      g.fillStyle = "#0b0d18";
      g.fillRect(0, 0, W, H);
      g.translate(W / 2, H / 2);
      g.scale(z, z);
      g.translate(-K.cx, -K.cy);
      const vx = W / 2 / z + 30, vy = H / 2 / z + 30, seen = (x, y) => Math.abs(x - K.cx) < vx && Math.abs(y - K.cy) < vy;
      g.save();
      g.beginPath(); g.arc(0, 0, RAD, 0, 7);
      g.fillStyle = "#131729"; g.fill();
      g.clip();
      g.strokeStyle = "#1d233c"; g.lineWidth = 2;
      g.beginPath();
      for (let i = Math.floor((K.cx - vx) / 60) * 60; i < K.cx + vx; i += 60) { g.moveTo(i, K.cy - vy); g.lineTo(i, K.cy + vy); }
      for (let i = Math.floor((K.cy - vy) / 60) * 60; i < K.cy + vy; i += 60) { g.moveTo(K.cx - vx, i); g.lineTo(K.cx + vx, i); }
      g.stroke();
      g.restore();
      g.strokeStyle = `rgba(255,84,112,${0.65 + 0.25 * Math.sin(t * 4)})`; g.lineWidth = 8;
      g.beginPath(); g.arc(0, 0, RAD, 0, 7); g.stroke();

      for (const f of food) {
        if (!seen(f.x, f.y)) continue;
        const r = (f.big ? 6.5 : 4.4) + Math.sin(t * 4 + f.ph) * 0.9;
        g.fillStyle = f.c;
        g.globalAlpha = 0.22; g.beginPath(); g.arc(f.x, f.y, r * 2.1, 0, 7); g.fill();
        g.globalAlpha = 1; g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.fill();
      }
      const body = (s, label) => {
        if (s.dead) return;
        const w = width(s);
        g.globalAlpha = s.inv > 0 ? 0.55 + 0.3 * Math.sin(t * 16) : 1;
        g.lineCap = g.lineJoin = "round";
        const line = () => { g.beginPath(); g.moveTo(s.x, s.y); for (const [x, y] of s.path) g.lineTo(x, y); g.stroke(); };
        if (s.fast) { g.strokeStyle = s.col + "44"; g.lineWidth = w * 2 + 14 + Math.sin(t * 30) * 4; line(); }
        g.strokeStyle = "#00000055"; g.lineWidth = w * 2 + 5; line();
        g.strokeStyle = s.col; g.lineWidth = w * 2; line();
        g.fillStyle = "#ffffff40";
        for (let i = 2; i < s.path.length; i += 3) { const [x, y] = s.path[i]; if (seen(x, y)) { g.beginPath(); g.arc(x, y, w * 0.5, 0, 7); g.fill(); } }
        g.save();
        g.translate(s.x, s.y); g.rotate(s.a);
        g.fillStyle = s.col; g.beginPath(); g.arc(2, 0, w * (1.18 + s.eat * 0.2), 0, 7); g.fill();
        for (const k of [-1, 1]) {
          g.fillStyle = "#fff"; g.beginPath(); g.arc(w * 0.55, k * w * 0.52, w * 0.4, 0, 7); g.fill();
          g.fillStyle = "#12121a"; g.beginPath(); g.arc(w * 0.7, k * w * 0.52, w * 0.2, 0, 7); g.fill();
        }
        if (Math.sin(t * 5 + s.x * 0.01) > 0.6) { g.strokeStyle = "#ff3b5c"; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 1.1, 0); g.lineTo(w * 1.8, 0); g.lineTo(w * 2.1, -3); g.moveTo(w * 1.8, 0); g.lineTo(w * 2.1, 3); g.stroke(); }
        g.restore();
        if (label) { g.font = "800 13px Manrope, sans-serif"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(label, s.x, s.y - w - 12); }
        g.globalAlpha = 1;
      };
      bots.forEach((b) => body(b));
      if (o || K.bot) body(foe, ctx.names[K.other]);
      body(me);
      for (let i = parts.length - 1; i >= 0; i--) {
        const q = parts[i];
        q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - dt * 3; q.vy *= 1 - dt * 3;
        if (q.t > 0.7) { parts.splice(i, 1); continue; }
        g.globalAlpha = 1 - q.t / 0.7; g.fillStyle = q.c;
        g.beginPath(); g.arc(q.x, q.y, 4, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      // kichik xarita
      g.setTransform(K.scale, 0, 0, K.scale, 0, 0);
      const mx = W - 46, my = 92, k = 32 / RAD;
      g.fillStyle = "#0f0f13b0"; g.beginPath(); g.arc(mx, my, 36, 0, 7); g.fill();
      for (const s of [...bots, ...(o || K.bot ? [foe] : []), me]) if (!s.dead) { g.fillStyle = s === me || s === foe ? s.col : "#ffffff50"; g.beginPath(); g.arc(mx + s.x * k, my + s.y * k, s === me || s === foe ? 3.6 : 2, 0, 7); g.fill(); }
    },
  };
});
