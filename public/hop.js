// 🐸 Osmonga sakra: qurbaqa o'zi sakraydi, siz uni chapga-o'ngga boshqarasiz. Kim balandroq chiqsa — yutadi.
import { run, clamp, gauss } from "./kit.js";
import { sfx } from "./sfx.js";

const LEN = 75, W = 400, H = 640, G = 1150, JUMP = 640, M = 40; // 1 metr = 40 piksel
const SKY = [["#8fd3ff", "#e6f7ff"], ["#7fa6ff", "#ffd3ea"], ["#7a4fb8", "#ff9ec4"], ["#140f33", "#3d2a78"]];
const mix = (a, b, k) => { const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)).join(",")})`; };

export const mount = (el, ctx) => run(el, ctx, {
  box: [W, H], len: LEN, icon: "🐸", unit: " m", hint: "Barmoqni sudrang yoki ← → · balandga chiqing", steps: [2],
}, (K) => {
  const R = K.R, g = K.g;
  // ── yo'l: tekis (0), siljuvchi (1), mo'rt (2); prujina va raketa ustida turadi. y yuqoriga o'sadi ──
  const plats = [{ x: W / 2, y: 0, w: 400, k: 0 }];
  for (let y = 0, i = 0; i < 420; i++) {
    const hard = Math.min(1, y / 9000);
    y += 62 + R() * (44 + hard * 52);
    const r = R(), k = r < 0.12 + hard * 0.28 ? 1 : 0;
    const p = { x: 45 + R() * (W - 90), y, w: 76 - hard * 22, k, v: 0.7 + R() * 0.9, ph: R() * 6 };
    const e = R();
    if (e < 0.09) p.spring = true; else if (e < 0.115 && i > 6) p.jet = true; else if (e < 0.4) p.star = true;
    plats.push(p);
    if (R() < 0.22) plats.push({ x: 45 + R() * (W - 90), y: y + 28 + R() * 20, w: 70, k: 2 }); // mo'rt — aldamchi yo'l
  }
  const px = (p, t) => (p.k === 1 ? clamp(p.x + Math.sin(t * p.v + p.ph) * 70, p.w / 2, W - p.w / 2) : p.x);

  const frog = (x) => ({ x, y: 10, vx: 0, vy: JUMP * 0.8, top: 0, pts: 0, face: 1, sq: 0, jet: 0, safe: 0, fall: 0, got: new Set(), broke: new Set() });
  const f = frog(K.me ? W * 0.65 : W * 0.35), b = K.bot ? frog(W * 0.65) : null;
  const parts = [], floats = [];
  const puff = (x, y, n, c, v = 90) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * v * 2, vy: (Math.random() - 0.2) * v, t: 0, c, r: 2 + Math.random() * 4 }); if (parts.length > 200) parts.splice(0, parts.length - 200); };

  function move(s, want, dt, t, mine) {
    s.vx += (want * 330 - s.vx) * Math.min(1, dt * 9);
    if (Math.abs(want) > 0.1) s.face = want > 0 ? 1 : -1;
    s.x += s.vx * dt;
    if (s.x < -12) s.x += W + 24; else if (s.x > W + 12) s.x -= W + 24; // bir chetdan chiqib, ikkinchisidan kiradi
    s.sq *= Math.pow(0.002, dt);
    const y0 = s.y;
    if (s.jet > 0) { s.jet -= dt; s.vy = 900; if (mine && Math.random() < 0.5) puff(s.x, s.y, 1, "#ff9a3f", 60); } else s.vy -= G * dt;
    s.y += s.vy * dt;
    for (let i = 0; i < plats.length; i++) {
      const p = plats[i];
      if (p.y > s.y + 70) break;
      if (p.y < s.y - 60) continue;
      const x = px(p, t), near = Math.abs(s.x - x);
      if (p.star && !s.got.has(i) && near < 26 && Math.abs(s.y + 14 - p.y - 34) < 30) {
        s.got.add(i);
        s.pts += 3;
        if (mine) { sfx("coin"); puff(x, p.y + 34, 8, "#ffd23f"); floats.push({ x, y: p.y + 50, s: "+3", t: 0 }); }
      }
      if (s.vy > 0 || y0 < p.y || s.y > p.y || near > p.w / 2 + 13 || s.broke.has(i)) continue;
      if (p.k === 2) { s.broke.add(i); if (mine) { sfx("cut"); puff(x, p.y, 12, "#a9795a"); } continue; }
      s.y = p.y;
      s.safe = i;
      s.sq = 1;
      s.vy = JUMP;
      if (p.jet && !s.got.has(i)) { s.got.add(i); s.jet = 1.5; if (mine) { K.say("🚀 RAKETA!"); sfx("whoosh"); K.shake = 0.3; } }
      else if (p.spring) { s.vy = JUMP * 1.55; if (mine) { sfx("jump", { vol: 1 }); K.say("BOING!", "#2ee59d"); } }
      else if (mine) sfx("jump", { vol: 0.6 });
      if (mine) puff(s.x, s.y, 5, "#ffffff");
      break;
    }
    s.top = Math.max(s.top, s.y);
    if (s.y < s.top - H * 0.62) { // pastga tushib ketdi: oxirgi tayanchdan qaytadi
      const p = plats[s.safe];
      Object.assign(s, { x: px(p, t), y: p.y + 4, vx: 0, vy: JUMP, fall: 0.9, jet: 0 });
      s.top = Math.max(p.y, s.top - 4 * M); // jarima: 4 metr
      if (mine) { sfx("lose", { vol: 0.6 }); K.say("−4 m", "#ff8c9e"); K.shake = 0.5; }
    }
    s.fall = Math.max(0, s.fall - dt);
  }
  /** Robot: yetib borsa bo'ladigan eng baland mustahkam taxtaga qarab suriladi (ekran chetidan o'tish ham yo'l). */
  function pilot(s, t, err) {
    const way = (p, at) => { const d = px(p, at) - s.x; return Math.abs(d) > (W + 24) / 2 ? d - Math.sign(d) * (W + 24) : d; };
    let best = null, bs = -1e9, bt = 0;
    for (let i = Math.max(0, s.safe - 4); i < plats.length && plats[i].y < s.y + 220; i++) {
      const p = plats[i], q = s.vy * s.vy - 2 * G * (p.y - s.y);
      if (p.k === 2 || q < 400) continue;
      const land = (s.vy + Math.sqrt(q)) / G, d = Math.abs(way(p, t + land)); // qachon va qayerda qo'nadi
      if (land <= 0.02) continue;
      const sc = p.y - Math.max(0, d - p.w / 3 - 250 * land) * 20 + (p.spring || p.jet ? 80 : 0);
      if (sc > bs) { bs = sc; best = p; bt = land; }
    }
    return best ? clamp((way(best, t + bt) + err) / 34, -1, 1) : 0;
  }
  const score = (s) => Math.floor(Math.max(0, s.top) / M) + s.pts;
  let cam = -120, err = 0, errT = 0;

  function drawFrog(x, y, col, face, sq, up, alpha, name) {
    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y);
    g.scale(face * (1 + sq * 0.22), 1 - sq * 0.25);
    g.fillStyle = col;
    for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * 13, up ? 2 : -3, 5, up ? 10 : 5, k * 0.35, 0, 7); g.fill(); } // oyoqlar
    g.beginPath(); g.ellipse(0, -15, 18, 15, 0, 0, 7); g.fill();
    g.fillStyle = "#ffffff55"; g.beginPath(); g.ellipse(2, -10, 11, 8, 0, 0, 7); g.fill();
    for (const k of [-8, 9]) {
      g.fillStyle = col; g.beginPath(); g.arc(k, -29, 7.5, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(k + 1, -30, 5.2, 0, 7); g.fill();
      g.fillStyle = "#14141c"; g.beginPath(); g.arc(k + 2.6, -30.5, 2.6, 0, 7); g.fill();
    }
    g.strokeStyle = "#14141c"; g.lineWidth = 2; g.lineCap = "round"; g.beginPath(); g.arc(3, -18, 7, 0.3, 2.6); g.stroke();
    g.restore();
    if (name) { g.font = "800 13px Manrope, sans-serif"; g.textAlign = "center"; g.fillStyle = col; g.strokeStyle = "#fffc"; g.lineWidth = 3; g.strokeText(name, x, y - 46); g.fillText(name, x, y - 46); }
  }

  return {
    step(dt, t) {
      const [dx] = K.dir();
      let want = dx;
      if (K.ptr) want = clamp((K.ptr.x - f.x) / 40, -1, 1); // barmoq qayerda bo'lsa, qurbaqa o'sha yoqqa boradi
      move(f, K.pilot ? K.pilot() : want, dt, t, true);
    },
    bot: b && {
      step(dt, t) {
        if ((errT -= dt) <= 0) { errT = 0.7; err = gauss() * 45; }
        move(b, pilot(b, t, err) * 0.7, dt, t, false);
      },
      pose: () => [b.x, b.y, b.face],
      value: () => score(b),
    },
    auto: () => pilot(f, K.t, 0),
    pose: () => [+f.x.toFixed(1), +f.y.toFixed(1), f.face],
    value: () => score(f),
    note: () => (f.pts ? `⭐ ${f.pts / 3}` : ""),
    draw(dt, t) {
      cam = Math.max(cam, Math.min(cam + 2200 * dt, f.y - H * 0.48));
      if (f.y < cam + 60) cam += (f.y - H * 0.3 - cam) * Math.min(1, dt * 6);
      const Y = (y) => H - (y - cam), h = clamp(cam / 11000, 0, 1) * 3, i = Math.min(2, Math.floor(h)), k = h - i;
      g.setTransform(K.scale, 0, 0, K.scale, 0, 0);
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, mix(SKY[i][0], SKY[i + 1][0], k)); sky.addColorStop(1, mix(SKY[i][1], SKY[i + 1][1], k));
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      if (h > 1.6) { g.fillStyle = "#fff"; g.globalAlpha = Math.min(1, h - 1.6); for (let s = 0; s < 50; s++) { const y = (s * 137 + cam * 0.12) % H; g.fillRect((s * 89) % W, y, s % 4 ? 2 : 3, s % 4 ? 2 : 3); } g.globalAlpha = 1; }
      g.fillStyle = "#ffffff"; g.globalAlpha = 0.55 * clamp(2.6 - h, 0.12, 1);
      for (let c = 0; c < 7; c++) { const y = ((c * 173 + cam * 0.35) % (H + 120)) - 60, x = ((c * 127 + t * 9) % (W + 160)) - 80; for (const [ox, oy, r] of [[0, 0, 22], [24, 5, 17], [-24, 6, 16], [8, -11, 17]]) { g.beginPath(); g.arc(x + ox, y + oy, r, 0, 7); g.fill(); } }
      g.globalAlpha = 1;
      if (cam < 40) { g.fillStyle = "#6cc04a"; g.fillRect(0, Y(-2), W, 300); g.fillStyle = "#58a63a"; g.fillRect(0, Y(-2), W, 8); }

      plats.forEach((p, n) => {
        const y = Y(p.y);
        if (n === 0 || y < -60 || y > H + 20 || f.broke.has(n)) return;
        const x = px(p, t), L = x - p.w / 2, col = p.k === 1 ? ["#5fa8ff", "#3b78d6"] : p.k === 2 ? ["#c79a78", "#8d6548"] : ["#7ddb5a", "#4fae36"];
        g.fillStyle = col[1]; g.beginPath(); g.roundRect(L, y, p.w, 13, 6.5); g.fill();
        g.fillStyle = col[0]; g.beginPath(); g.roundRect(L, y, p.w, 8.5, 5); g.fill();
        if (p.k === 2) { g.strokeStyle = "#5b3d28"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 2, y + 6); g.lineTo(x - 3, y + 13); g.stroke(); }
        if (p.spring) { g.strokeStyle = "#e9ecf5"; g.lineWidth = 3; g.beginPath(); for (let s = 0; s < 5; s++) g.lineTo(x + (s % 2 ? 8 : -8), y - s * 3.4); g.stroke(); g.fillStyle = "#ff5470"; g.fillRect(x - 12, y - 18, 24, 5); }
        if (p.jet && !f.got.has(n)) { g.font = "28px sans-serif"; g.textAlign = "center"; g.fillText("🚀", x, y - 6 + Math.sin(t * 5) * 2); }
        if (p.star && !f.got.has(n)) { g.save(); g.translate(x, y - 34 + Math.sin(t * 3 + n) * 3); g.rotate(Math.sin(t * 2 + n) * 0.3); g.fillStyle = "#ffd23f"; g.beginPath(); for (let s = 0; s < 10; s++) { const r = s % 2 ? 5 : 11, a = (s / 10) * 6.283 - 1.57; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); }
      });
      // raqib: ekrandan tashqarida bo'lsa — strelka va masofa
      const o = K.opp.p;
      if (o) {
        const y = Y(o[1]);
        if (y > -10 && y < H + 40) drawFrog(o[0], y, K.ocol, o[2] < 0 ? -1 : 1, 0, true, 0.7, ctx.names[K.other]);
        else {
          const up = y < 0, x = clamp(o[0], 50, W - 50), ay = up ? 120 : H - 74;
          g.fillStyle = K.ocol; g.globalAlpha = 0.9;
          g.beginPath(); g.roundRect(x - 34, ay - 13, 68, 26, 13); g.fill();
          g.beginPath(); g.moveTo(x - 9, up ? ay - 13 : ay + 13); g.lineTo(x + 9, up ? ay - 13 : ay + 13); g.lineTo(x, up ? ay - 24 : ay + 24); g.fill();
          g.globalAlpha = 1; g.fillStyle = "#fff"; g.font = "800 13px Manrope, sans-serif"; g.textAlign = "center"; g.fillText(`${Math.round(Math.abs(o[1] - f.y) / M)} m`, x, ay + 5);
        }
      }
      if (!(f.fall > 0 && Math.floor(f.fall * 12) % 2)) drawFrog(f.x, Y(f.y), K.col, f.face, f.sq, f.vy > 60, 1);
      if (f.jet > 0) { g.fillStyle = "#ff9a3f"; g.beginPath(); g.moveTo(f.x - 9, Y(f.y)); g.lineTo(f.x + 9, Y(f.y)); g.lineTo(f.x, Y(f.y) + 26 + Math.random() * 18); g.fill(); }
      for (let n = parts.length - 1; n >= 0; n--) {
        const q = parts[n];
        q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy -= 260 * dt;
        if (q.t > 0.5) { parts.splice(n, 1); continue; }
        g.globalAlpha = 1 - q.t * 2; g.fillStyle = q.c; g.beginPath(); g.arc(q.x, Y(q.y), q.r, 0, 7); g.fill();
      }
      g.textAlign = "center"; g.font = "800 18px Manrope, sans-serif";
      for (let n = floats.length - 1; n >= 0; n--) {
        const q = floats[n];
        if ((q.t += dt) > 0.7) { floats.splice(n, 1); continue; }
        g.globalAlpha = 1 - q.t / 0.7; g.fillStyle = "#b07a00"; g.fillText(q.s, q.x, Y(q.y + q.t * 40));
      }
      g.globalAlpha = 1;
    },
  };
});
