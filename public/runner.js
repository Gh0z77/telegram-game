// 🏃 Parkur poyga: yugurish ham, sakrash ham qo'lda. To'xtamay yugursangiz tezlik oshib boradi, yiqilsangiz — o'sha joydan davom etasiz. Trassa urug'dan (seed) yasaladi — ikkala o'yinchida bir xil.
// Effektlar — pixelfx (MIT, github.com/patch-gg/pixelfx). ctx.bot — kompyuter bilan mashq.
import { createFrame, clearFrame, createFx, composite } from "./vendor/pixelfx/core/index.js";
import * as boom from "./vendor/pixelfx/fx/explosions/small-explosion.js";
import * as spark from "./vendor/pixelfx/fx/impacts/hit-spark.js";
import * as burst from "./vendor/pixelfx/fx/pickups/collect-burst.js";
import { sfx } from "./sfx.js";
import { player } from "./net.js";
import { clock } from "./kit.js";

const W = 320, H = 180, GY = 150, M = 10, STEP = 1 / 120;
const PCOL = ["#ff5470", "#4da3ff"];
const ACC = 430, STOP = 640, TOP = 150, FLOW = 70, BACK = 0.9; // FLOW — to'xtamay yugurilganda qo'shiladigan tezlik, BACK — yiqilgach turish vaqti
const COYOTE = 0.09, BUFFER = 0.12; // chetdan biroz kech bosilsa ham, yerga tegishidan oldin bosilsa ham sakraydi
const HEAD = ["..hhh...", "..hhd...", "..hhh...", ".bbbbb..", "b.bbb.b.", "..bbb..."];
const LEGS = [
  ["..b.b...", ".b...b..", "b.....b.", "d.....d."],
  ["..bb....", "..b.b...", ".b..b...", ".d..d..."],
  ["...b....", "...b....", "..bb....", "..dd...."],
  ["..bb....", ".b.b....", ".b..b...", ".d...d.."],
];
const JUMP = ["..b.b...", ".b...b..", ".b....b.", ".d....d."];
// osmon: kunduz → shom → kech (o'yin vaqti bo'yicha)
const SKY = [["#2a5aa8", "#7fb3e6"], ["#5a3a8a", "#ff9a6b"], ["#1b1638", "#4b3a6b"]];

function rng(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}
const mixHex = (a, b, k) => {
  const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)).join(",")})`;
};
const skyAt = (k, i) => (k < 0.5 ? mixHex(SKY[0][i], SKY[1][i], k * 2) : mixHex(SKY[1][i], SKY[2][i], k * 2 - 1));

function sprite(rows, body) {
  const c = document.createElement("canvas");
  c.width = 8; c.height = rows.length;
  const g = c.getContext("2d");
  const pal = { b: body, h: "#ffd9b3", d: "#1b1b24" };
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}

export function mount(el, ctx) {
  const LEN = (ctx.len || 1.5) * 60;
  const R = rng(ctx.seed);
  const me = ctx.me, other = 1 - me;
  const frames = PCOL.map((c) => [...LEGS, JUMP].map((l) => sprite([...HEAD, ...l], c)));

  // ── trassa: ketma-ket generatsiya, shuning uchun ikkala o'yinchida bir xil ──
  const ground = [[-200, 400]], spikes = [], blocks = [], plats = [], coins = [];
  let gx = 400;
  function generate(upTo) {
    while (gx < upTo) {
      const diff = Math.min(1, gx / 9000), r = R(), gap = 70 + R() * 90;
      if (r < 0.22) { // jarlik
        const w = 34 + R() * (26 + diff * 22);
        ground.at(-1)[1] = gx;
        for (let k = 0; k < 3; k++) coins.push({ x: gx + (w * (k + 1)) / 4, y: GY - 34 - Math.sin(((k + 1) / 4) * Math.PI) * 14 });
        gx += w;
        ground.push([gx, gx + gap + 60]);
        gx += 40;
      } else if (r < 0.45) { // tikanlar
        const w = 16 + Math.floor(R() * (2 + diff * 2)) * 8;
        spikes.push({ x: gx, w });
        coins.push({ x: gx + w / 2, y: GY - 40 });
      } else if (r < 0.65) { // past blok
        const h = 12 + R() * 12, w = 18 + R() * 24;
        blocks.push({ x: gx, y: GY - h, w, h });
        coins.push({ x: gx + w / 2, y: GY - h - 12 });
      } else if (r < 0.78) { // baland ingichka devor — to'liq sakrash kerak
        const h = 34 + R() * 10;
        blocks.push({ x: gx, y: GY - h, w: 14, h });
      } else { // osma platforma
        const w = 50 + R() * 40, y = 98 + R() * 18;
        plats.push({ x: gx, y, w });
        for (let k = 0; k < 3; k++) coins.push({ x: gx + 10 + k * ((w - 20) / 2), y: y - 10 });
        if (R() < 0.5) spikes.push({ x: gx + 8, w: Math.floor((w - 16) / 8) * 8 });
      }
      gx += gap;
      ground.at(-1)[1] = Math.max(ground.at(-1)[1], gx);
    }
  }
  generate(W * 3);

  // ── fon qatlamlari (parallaks) — bezak, shuning uchun alohida tasodif: trassaga ta'sir qilmaydi ──
  const D = rng(ctx.seed ^ 0x5bd1e995);
  const hills = (amp, base, n) => Array.from({ length: n }, () => base - D() * amp);
  const far = hills(40, 110, 16), mid = hills(26, 132, 20), near = hills(14, 146, 24);
  const stars = Array.from({ length: 40 }, () => [D() * W, D() * 90, D() < 0.3 ? 2 : 1]);
  const clouds = Array.from({ length: 6 }, () => [D() * W * 2, 14 + D() * 50, 18 + D() * 26]);

  // ── DOM ──
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:absolute;inset:0;display:grid;place-items:center;touch-action:none;user-select:none";
  const box = document.createElement("div");
  box.style.cssText = "position:relative;border-radius:14px;overflow:hidden;border:1px solid #ffffff1a";
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated";
    box.append(c);
    return c;
  };
  const g = mk().getContext("2d"), fg = mk().getContext("2d");
  const hud = document.createElement("div");
  hud.className = "hud";
  hud.innerHTML = `<div class="tl"></div><div class="tr"></div><div class="center"></div><div class="bottom"></div>`;
  box.append(hud);
  const pads = document.createElement("div"); // tugmalar o'yin oynasida emas, sahnaning pastki burchaklarida — tor telefonda ham katta turadi
  pads.className = "hud";
  pads.innerHTML = `<div class="pad l"><button type="button" data-k="l" aria-label="Orqaga" tabindex="-1">◀</button><button type="button" data-k="r" class="big" aria-label="Oldinga" tabindex="-1">▶</button></div><div class="pad r"><button type="button" data-k="j" class="big" aria-label="Sakrash" tabindex="-1">⤴</button></div>`;
  wrap.append(box, pads);
  el.append(wrap);
  const [tl, tr, center, bottom] = hud.children;
  bottom.style.cssText = "bottom:auto;top:12px"; // vaqt tepada: pastda yo'lni to'sib qo'yardi
  const fit = () => {
    const s = Math.min(el.clientWidth / W, el.clientHeight / H);
    box.style.width = `${Math.floor(W * s)}px`;
    box.style.height = `${Math.floor(H * s)}px`;
  };
  const ro = new ResizeObserver(fit);
  ro.observe(el);
  fit();

  const frame = createFrame(W, H), img = new ImageData(W, H), fxs = [];
  const fx = (mod, o) => { fxs.push(createFx(mod, o)); if (fxs.length > 8) fxs.shift(); };
  const dust = [], texts = [];
  const puff = (x, y, n, col = "#d8cff0", up = 30) => {
    for (let k = 0; k < n; k++) dust.push({ x, y, vx: (Math.random() - 0.6) * 60, vy: -Math.random() * up, life: 0.35 + Math.random() * 0.3, t: 0, col });
    if (dust.length > 120) dust.splice(0, dust.length - 120);
  };
  const float = (x, y, txt, col = "#ffd23f") => texts.push({ x, y, txt, col, t: 0 });

  // ── holat ──
  const p = { x: 40, y: GY, vx: 0, face: 1, flow: 0, far: 40, safe: 40, up: 0, inv: 0, falls: 0, vy: 0, jumps: 0, ground: true, c: 0, dead: false, anim: 0, sq: 0, air: 0, coy: 0, buf: 0 };
  const ghost = player({ steps: [2, 3] });
  const opp = { x: 4, y: GY, ty: GY, tx: 4, c: 0, v: 0, a: 0, dead: false, seen: false };
  const got = []; // men olgan tangalar (id) — sherik rejimida sherikda ham yo'qoladi
  const shared = new Set(); // sherik olganlari (u oldinda bo'lsa, hali yaratilmagan tangalar ham bo'lishi mumkin)
  const keys = {};
  let held = false, down = false, done = false, over = false, sentTimeout = false, cam = 0, runT = 0, acc = 0;
  let shake = 0, slow = 0, mile = 1;
  const meters = () => Math.max(0, (p.far - 40) / M);
  const value = () => Math.floor(meters()) + 5 * p.c;

  function doJump() {
    if (p.ground || p.coy > 0) {
      p.vy = -330; p.jumps = 1; p.ground = false; p.coy = 0; p.sq = 1;
      sfx("jump");
      puff(p.x + 4, p.y, 4);
    } else if (p.jumps < 2) {
      p.vy = -290; p.jumps = 2; p.sq = 0.8;
      sfx("jump", { pitch: 1.4 });
      fx(spark, { x: p.x + 4, y: p.y, angle: Math.PI / 2, height: 10, seed: p.c + 3 });
    } else return false;
    return true;
  }
  const jump = () => {
    if (p.dead || ctx.now() < ctx.t0) return;
    if (!doJump()) p.buf = BUFFER; // havoda bosildi — yerga tushgach o'zi sakraydi
  };
  const keyMap = { Space: "j", ArrowUp: "j", KeyW: "j", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
  const press = (k, on) => { if (k === "d") down = on; else if (k === "j") { if (on) jump(); held = on; } else keys[k] = on; };
  const onKey = (e) => {
    if (/INPUT|TEXTAREA/.test(e.target?.tagName)) return;
    const k = keyMap[e.code];
    if (!k) return;
    e.preventDefault();
    if (!e.repeat) press(k, e.type === "keydown");
  };
  pads.querySelectorAll("button").forEach((b) => {
    b.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add("on"); press(b.dataset.k, true); };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { b.classList.remove("on"); press(b.dataset.k, false); };
    b.oncontextmenu = () => false;
  });
  addEventListener("keydown", onKey);
  addEventListener("keyup", onKey);
  box.onpointerdown = (e) => { try { box.setPointerCapture(e.pointerId); } catch { /* sun'iy hodisa */ } held = true; jump(); };
  box.onpointerup = box.onpointercancel = () => (held = false);

  const hit = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  const groundAt = (cx) => ground.some(([a, b]) => cx > a && cx < b);

  function die() {
    if (p.dead || p.inv > 0) return;
    p.dead = true;
    p.up = BACK;
    p.falls++;
    fx(boom, { x: p.x + 4, y: Math.min(p.y, GY) + 2, size: 0.25, seed: 9 });
    puff(p.x + 4, Math.min(p.y, GY) - 4, 14, PCOL[me], 80);
    sfx("crash");
    sfx("hurt");
    shake = 0.5;
    slow = 0.7;
    navigator.vibrate?.(150);
  }

  function step(dt) {
    runT += dt;
    p.inv = Math.max(0, p.inv - dt);
    const dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), way = Math.sign(p.vx);
    if (dir) { p.vx += dir * (way && way !== dir ? ACC + STOP : ACC) * (p.ground ? 1 : 0.65) * dt; p.face = dir; }
    else p.vx -= way * Math.min(Math.abs(p.vx), (p.ground ? STOP : 90) * dt);
    p.flow = dir > 0 && p.vx > 120 ? Math.min(1, p.flow + dt / 7) : Math.max(0, p.flow - dt * 1.6);
    p.vx = Math.max(-120, Math.min(TOP + FLOW * p.flow, p.vx));
    const speed = Math.abs(p.vx), py = p.y, was = p.ground;
    p.x = Math.max(4, p.x + p.vx * dt);
    p.far = Math.max(p.far, p.x);
    p.vy += (down ? 2600 : 900) * dt;
    if (!held && p.vy < -120) p.vy = -120; // tugma qo'yib yuborilsa, sakrash pastroq bo'ladi
    p.y += p.vy * dt;
    p.ground = false;
    const cx = p.x + 4;
    // yer
    if (p.y >= GY && py <= GY + 0.5 && groundAt(cx)) land(GY);
    // platformalar: faqat ustidan qo'nadi
    for (const q of plats) if (p.vy >= 0 && py <= q.y + 0.5 && p.y >= q.y && cx > q.x && cx < q.x + q.w) land(q.y);
    // bloklar: ustiga qo'nadi, yonidan ursa — to'xtab qoladi
    for (const b of blocks) {
      if (!hit(p.x + 1, p.y - 10, 6, 10, b.x, b.y, b.w, b.h)) continue;
      if ((py <= b.y + 0.5 || py - b.y < 5) && p.vy >= 0) land(b.y); // chetiga ilinsa ham chiqib oladi
      else if (py - 10 < b.y + b.h) {
        if (speed > 60) { sfx("land", { vol: 0.6 }); puff(p.vx > 0 ? b.x : b.x + b.w, p.y - 6, 4); shake = Math.max(shake, 0.12); }
        p.x = p.x + 4 < b.x + b.w / 2 ? b.x - 7 : b.x + b.w - 1;
        p.vx = 0;
        p.flow = 0;
      }
    }
    for (const s of spikes) if (hit(p.x + 2, p.y - 8, 4, 8, s.x + 2, GY - 6, s.w - 4, 6)) die();
    for (const [k, c] of coins.entries()) if (!c.got && !shared.has(k) && Math.abs(c.x - cx) < 7 && Math.abs(c.y - (p.y - 6)) < 9) {
      c.got = true;
      got.push(k);
      p.c++;
      fx(burst, { x: c.x, y: c.y + 30, seed: p.c });
      float(c.x, c.y - 4, "+5");
      sfx("coin");
    }
    if (p.y > H + 20) { p.inv = 0; die(); }
    if (p.dead) return;
    if (p.ground && p.y === GY && [-14, 0, 14].every((k) => groundAt(cx + k)) && !spikes.some((s) => s.x < cx + 16 && s.x + s.w > cx - 16)) p.safe = p.x; // yiqilsa — shu yerdan
    // yerga tushish: ovoz, chang, "yassilanish"
    if (p.ground && !was && p.air > 0.12) {
      sfx("land", { vol: Math.min(1, p.air * 1.5) });
      puff(cx, p.y, 5);
      p.sq = -1;
    }
    p.air = p.ground ? 0 : p.air + dt;
    p.coy = p.ground ? COYOTE : Math.max(0, p.coy - dt);
    if (was && !p.ground && p.vy >= 0) p.jumps = 1; // chetdan yiqilsa ham bir marta havoda sakrash qoladi
    if (p.buf > 0) { p.buf -= dt; if (p.ground && doJump()) p.buf = 0; }
    p.sq *= Math.pow(0.002, dt);
    p.anim += dt * speed * 0.06;
    if (p.ground && Math.random() < dt * speed * 0.04) puff(cx - 3, p.y, 1, "#ffffff55", 10);
    if (meters() >= mile * 100) { mile++; sfx("whoosh", { vol: 0.5 }); float(p.x + 4, p.y - 22, `${(mile - 1) * 100} m`, "#ffffff"); }
  }
  function land(y) { p.y = y; p.vy = 0; p.jumps = 0; p.ground = true; }

  // ── robot (kompyuter bilan mashq): oldidagi to'siqni ko'rib sakraydi, taqdiri oldindan belgilangan ──
  const bot = ctx.bot ? { x: 40, y: GY, vy: 0, ground: true, c: 0, dead: false, anim: 0, runT: 0, vx: 0, trip: 6 + Math.random() * 6, sent: false } : null;
  const botGot = new Set();
  function botStep(dt) {
    const b = bot;
    b.runT += dt;
    if (b.dead) { if ((b.up -= dt) <= 0) { b.dead = false; b.vx = 0; } return; } // robot ham vaqti-vaqti bilan qoqiladi
    if (b.ground && (b.trip -= dt) <= 0) { b.trip = 6 + Math.random() * 8; b.dead = true; b.up = 1.5; return; }
    b.vx = Math.min(158, b.vx + 260 * dt);
    const speed = b.vx, cx = b.x + 4, py = b.y;
    b.x += speed * dt;
    // ~0.25 s oldinda jarlik, tikan yoki blok bo'lsa — sakraydi
    const look = cx + speed * 0.22;
    const danger = !groundAt(look) || spikes.some((s) => look > s.x - 4 && cx < s.x + s.w) || blocks.some((k) => look > k.x && cx < k.x + k.w && k.y < b.y - 2);
    if (b.ground && danger) { b.vy = -330; b.ground = false; }
    b.vy += 900 * dt;
    b.y += b.vy * dt;
    b.ground = false;
    // robot to'siqqa urilmaydi, faqat ustiga qo'nadi
    const tops = [];
    if (groundAt(cx)) tops.push(GY);
    for (const q of plats) if (cx > q.x && cx < q.x + q.w) tops.push(q.y);
    for (const k of blocks) if (cx > k.x && cx < k.x + k.w) tops.push(k.y);
    for (const y of tops) if (b.vy >= 0 && py <= y + 0.5 && b.y >= y) { b.y = y; b.vy = 0; b.ground = true; }
    for (const [k, c] of coins.entries()) if (!c.got && !botGot.has(k) && Math.abs(c.x - cx) < 7 && Math.abs(c.y - (b.y - 6)) < 9) {
      botGot.add(k);
      b.c++;
      if (ctx.coop) shared.add(k);
    }
    b.anim += dt * speed * 0.06;
    if (b.y > H + 20) { b.y = GY; b.vy = 0; b.dead = true; b.up = 1; }
  }
  const botValue = () => Math.floor(Math.max(0, (bot.x - 40) / M)) + 5 * bot.c;

  function draw(t, dt) {
    const k = Math.min(1, Math.max(0, t) / LEN);
    const shx = shake > 0 ? (Math.random() - 0.5) * shake * 10 : 0, shy = shake > 0 ? (Math.random() - 0.5) * shake * 8 : 0;
    const view = cam + shx;
    g.save();
    g.translate(0, Math.round(shy));
    // osmon va parallaks
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, skyAt(k, 0)); sky.addColorStop(1, skyAt(k, 1));
    g.fillStyle = sky; g.fillRect(0, -10, W, H + 20);
    // quyosh botadi
    g.fillStyle = k < 0.8 ? "#ffe9a8" : "#ffffff22";
    g.beginPath(); g.arc(W * 0.78, 30 + k * 110, 12, 0, 7); g.fill();
    g.globalAlpha = Math.max(0, (k - 0.6) / 0.4);
    for (const [x, y, s] of stars) { g.fillStyle = s > 1 ? "#e9e4ff" : "#8f86c4"; g.fillRect(Math.floor((x - view * 0.05 + W * 9) % W), y, 1, 1); }
    g.globalAlpha = 0.5;
    g.fillStyle = "#ffffff";
    for (const [x, y, w] of clouds) {
      const cx = Math.floor(((x - view * 0.1 - t * 4) % (W * 2) + W * 2) % (W * 2)) - 30;
      g.fillRect(cx, y, w, 4); g.fillRect(cx + 4, y - 3, w - 10, 3);
    }
    g.globalAlpha = 1;
    const layer = (pts, kk, col) => {
      g.fillStyle = col;
      const sp = 40, off = (view * kk) % sp, i0 = Math.floor((view * kk) / sp);
      g.beginPath(); g.moveTo(0, H);
      for (let i = 0; i <= W / sp + 2; i++) g.lineTo(Math.floor(i * sp - off), pts[(i0 + i) % pts.length]);
      g.lineTo(W, H); g.fill();
    };
    layer(far, 0.15, mixHex("#4a5a9a", "#2f2752", k));
    layer(mid, 0.35, mixHex("#3d4a86", "#3b3163", k));
    layer(near, 0.6, mixHex("#2c3466", "#2a2148", k));
    const sx = (x) => Math.round(x - view);
    // tezlik chiziqlari
    const speed = p.vx;
    if (!p.dead && t > 0 && speed > 160) {
      g.fillStyle = "#ffffff";
      g.globalAlpha = Math.min(0.35, (speed - 160) / 150);
      for (let i = 0; i < 6; i++) {
        const y = 20 + ((i * 53 + Math.floor(t * 7) * 31) % 120), x = W - ((t * 900 + i * 97) % (W + 60));
        g.fillRect(Math.floor(x), y, 24 + i * 3, 1);
      }
      g.globalAlpha = 1;
    }
    // yer
    for (const [a, b] of ground) {
      if (b < view - 10 || a > view + W + 10) continue;
      g.fillStyle = "#2b2244"; g.fillRect(sx(a), GY, b - a, H - GY + 10);
      g.fillStyle = "#7c5cff"; g.fillRect(sx(a), GY, b - a, 2);
      g.fillStyle = "#3a2f5c";
      for (let x = Math.ceil(a / 12) * 12; x < b; x += 12) g.fillRect(sx(x), GY + 6 + ((x / 12) % 2) * 6, 3, 2);
    }
    for (const q of plats) { g.fillStyle = "#7c5cff"; g.fillRect(sx(q.x), q.y, q.w, 2); g.fillStyle = "#3a2f5c"; g.fillRect(sx(q.x), q.y + 2, q.w, 3); }
    for (const b of blocks) { g.fillStyle = "#5b4b8a"; g.fillRect(sx(b.x), b.y, b.w, b.h); g.fillStyle = "#8a78c8"; g.fillRect(sx(b.x), b.y, b.w, 2); }
    for (const s of spikes) for (let x = 0; x < s.w; x += 8) {
      g.fillStyle = "#ff5470";
      for (let kk = 0; kk < 4; kk++) g.fillRect(sx(s.x + x + kk), GY - 2 * kk - 1, 8 - 2 * kk, 1);
      g.fillStyle = "#ffffff"; g.fillRect(sx(s.x + x + 3), GY - 7, 2, 1);
    }
    for (const [kk, c] of coins.entries()) if (!c.got && !shared.has(kk) && c.x > view - 8 && c.x < view + W + 8) {
      const w = Math.abs(Math.sin(t * 4 + c.x)) * 3 + 1, by = c.y + Math.sin(t * 3 + c.x) * 1.5;
      g.fillStyle = "#ffd23f"; g.fillRect(sx(c.x - w / 2), by - 3, w, 6);
      g.fillStyle = "#fff3a6"; g.fillRect(sx(c.x - w / 2), by - 3, 1, 2);
    }
    // raqib/sherik: o'ynab turganda — sharpa, kuzatishda — to'liq ko'rinadi
    const ox = opp.x * M + 40;
    if (opp.seen && !(opp.dead && watching) && ox > view - 10 && ox < view + W) {
      g.globalAlpha = watching ? 1 : 0.4;
      g.drawImage(frames[other][opp.dead ? 4 : opp.a], sx(ox), Math.round(opp.y) - 10);
      g.globalAlpha = 1;
      if (ctx.coop || watching) {
        g.font = "bold 7px sans-serif";
        g.textAlign = "center";
        g.fillStyle = PCOL[other];
        g.fillText(ctx.coop ? "Sherik" : "Raqib", sx(ox) + 4, Math.round(opp.y) - 13);
      }
    }
    if (!p.dead) {
      // squash & stretch: sakraganda cho'ziladi, qo'nganda yassilanadi
      const s = Math.max(-1, Math.min(1, p.sq)), hh = 10 * (1 + s * 0.25), ww = 8 * (1 - s * 0.2);
      if (!(p.inv > 0 && Math.floor(p.inv * 14) % 2)) {
        g.save();
        g.translate(sx(p.x) + 4, 0);
        g.scale(p.face, 1);
        g.drawImage(frames[me][p.ground ? (Math.abs(p.vx) < 8 ? 2 : Math.floor(p.anim) % 4) : 4], -ww / 2, Math.round(p.y) - hh, ww, hh);
        g.restore();
      }
    }
    // chang va suzuvchi yozuvlar
    for (const d of dust) {
      d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 60 * dt;
      g.globalAlpha = Math.max(0, 1 - d.t / d.life);
      g.fillStyle = d.col;
      g.fillRect(sx(d.x), Math.round(d.y), 2, 2);
    }
    for (let i = dust.length - 1; i >= 0; i--) if (dust[i].t > dust[i].life) dust.splice(i, 1);
    g.font = "bold 8px sans-serif";
    g.textAlign = "center";
    for (const f of texts) {
      f.t += dt;
      g.globalAlpha = Math.max(0, 1 - f.t / 0.8);
      g.fillStyle = "#0008"; g.fillText(f.txt, sx(f.x) + 1, f.y - f.t * 24 + 1);
      g.fillStyle = f.col; g.fillText(f.txt, sx(f.x), f.y - f.t * 24);
    }
    for (let i = texts.length - 1; i >= 0; i--) if (texts[i].t > 0.8) texts.splice(i, 1);
    g.globalAlpha = 1;
    // o'lganda qizil chaqnash
    if (slow > 0.4) { g.fillStyle = `rgba(255,84,112,${(slow - 0.4) * 0.8})`; g.fillRect(0, -10, W, H + 20); }
    g.restore();

    clearFrame(frame);
    frame.ox = Math.round(view);
    for (const f of fxs) f.draw(frame);
    composite(frame, img.data, null);
    fg.putImageData(img, 0, 0);
  }

  let raf = 0, last = performance.now(), lastCount = "", watching = false;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const real = Math.min(0.1, (now - last) / 1000);
    last = now;
    const dt = real * (slow > 0 ? 0.35 : 1); // halok bo'lganda bir lahza sekinlashadi
    slow = Math.max(0, slow - real);
    shake = Math.max(0, shake - real);
    const t = ctx.now() - ctx.t0;
    for (const f of fxs) f.update(dt);
    for (let i = fxs.length - 1; i >= 0; i--) {
      if (fxs[i].meta === boom.meta && fxs[i].t > 1.2) fxs[i].stop();
      if (fxs[i].done()) fxs.splice(i, 1);
    }
    if (p.dead && !done && (p.up -= real) <= 0) { // oxirgi xavfsiz joydan davom etadi
      Object.assign(p, { dead: false, x: p.safe, y: GY, vx: 0, vy: 0, flow: 0, inv: 1.2, ground: true, jumps: 0, sq: 1 });
      sfx("whoosh", { vol: 0.4 });
    }
    if (t >= 0 && !p.dead && !done && !over) {
      acc += dt;
      while (acc >= STEP) { step(STEP); acc -= STEP; }
    }
    if (bot) {
      if (t >= 0 && !over && t < LEN) {
        bot.acc = (bot.acc || 0) + real;
        while (bot.acc >= STEP) { botStep(STEP); bot.acc -= STEP; }
      }
      Object.assign(opp, { tx: (bot.x - 40) / M, ty: bot.y, c: bot.c, v: botValue(), a: bot.ground ? Math.floor(bot.anim) % 4 : 4, dead: bot.dead, seen: true });
      if (!bot.sent && t >= LEN) { bot.sent = true; ctx.finishBot?.(botValue()); }
    }
    const gp = bot ? [opp.tx, opp.ty, opp.a, opp.dead] : ghost.at(ctx.now(), real);
    if (gp) Object.assign(opp, { x: gp[0], tx: gp[0], y: gp[1], a: gp[2], dead: !!gp[3], seen: true });
    // vaqt tugagach — kamera raqib/sherikka o'tadi, trassa uning ostida davom etadi
    watching = done && !over && opp.seen && slow <= 0;
    const fx0 = watching ? opp.x * M + 40 : p.x;
    generate(Math.max(p.x, fx0) + W * 2);
    cam += (fx0 - (watching ? 80 : 104 - p.vx * 0.16) - cam) * Math.min(1, real * (watching ? 4 : 7));
    if (!done && t >= LEN) { done = true; ctx.finish(value()); }
    if (done && !over && !sentTimeout && !ctx.bot && t > LEN + 25) { sentTimeout = true; ctx.timeout(); }
    draw(Math.max(0, t), dt);

    tl.textContent = `🏃 ${Math.floor(meters())} m · 🪙 ${p.c}`;
    tr.textContent = ctx.coop ? `Jami: ${value() + opp.v} / ${ctx.target} m` : `${ctx.bot ? "Robot" : "Raqib"}: ${Math.floor(opp.tx)} m${opp.dead ? " 💫" : ""}`;
    bottom.style.top = watching || t < 4 ? "54px" : "12px"; // uzun yozuv ochkolar ostiga tushadi
    bottom.textContent = watching && !opp.dead ? `👀 ${ctx.coop ? "Sherigingizni" : "Raqibni"} kuzatyapsiz · Siz: ${value()} · Natijani kutamiz...` : t >= 0 && t < 4 ? "▶ bosib turing — yuguradi · ⤴ — sakraydi (2 marta ham)" : `⏱ ${clock(Math.max(0, Math.ceil(LEN - Math.max(0, t))))}`;
    const count = over ? "" : t < -3 ? "Tayyorlaning..." : t < 0 ? String(Math.ceil(-t)) : t < 1 ? "GO!" : done && !(watching && !opp.dead) ? `⏱ Vaqt tugadi — ${value()}\nNatijani kutamiz...` : "";
    if (count !== lastCount) {
      if (/^[123]$/.test(count)) sfx("beep");
      if (count === "GO!") sfx("go");
      center.textContent = count;
      center.className = `center pop${count.length > 4 ? " small" : ""}`;
      center.style.whiteSpace = "pre-line";
      lastCount = count;
    }
  }
  raf = requestAnimationFrame(loop);

  return {
    fast: true,
    // v — natija, a — animatsiya kadri, g — oxirgi olingan tangalar (sherik rejimi uchun)
    get pose() { return [+meters().toFixed(2), +p.y.toFixed(1), p.ground ? Math.floor(p.anim) % 4 : 4, p.dead ? 1 : 0]; },
    get rt() { return { v: value(), g: ctx.coop ? got.slice(-30) : [] }; },
    get debug() { return { p, bot, ground, spikes, blocks }; },
    update(s) {
      over = s.over;
      if (ctx.bot) return; // mashqda raqib — mahalliy robot
      const r = s.rt?.[other];
      if (!r) return;
      ghost.push(r.tr);
      opp.v = r.v | 0;
      if (ctx.coop && Array.isArray(r.g)) for (const k of r.g) if (Number.isInteger(k)) shared.add(k);
    },
    destroy() {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKey);
      ro.disconnect();
      el.innerHTML = "";
    },
  };
}
