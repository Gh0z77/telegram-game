// 🚀 Kosmik jang: piksel-art shooter. Asteroidlar urug'dan (seed) yasaladi — ikkala o'yinchida bir xil joyda uchadi.
// Portlash va uchqunlar — pixelfx kutubxonasi (MIT, github.com/patch-gg/pixelfx), ovozlar — sfx.js. ctx.bot — kompyuter bilan mashq.
import { createFrame, clearFrame, createFx, composite } from "./vendor/pixelfx/core/index.js";
import * as boom from "./vendor/pixelfx/fx/explosions/small-explosion.js";
import * as spark from "./vendor/pixelfx/fx/impacts/hit-spark.js";
import * as burst from "./vendor/pixelfx/fx/pickups/collect-burst.js";
import { sfx } from "./sfx.js";
import { player } from "./net.js";
import { clock, heat } from "./kit.js";

const W = 180, H = 320, BACK = 5; // BACK — kema yo'q bo'lsa, yangisi shuncha soniyada keladi
const SHIP = ["....a....", "...aba...", "...aba...", "..aabaa..", ".aaacaaa.", "aaacccaaa", "aa.c.c.aa", "a..d.d..a"];
const SHIP_PAL = [
  { a: "#ff3b5c", b: "#9ff3ff", c: "#7a1030", d: "#ffb02e" },
  { a: "#2f8bff", b: "#fff3a6", c: "#123a7a", d: "#ffb02e" },
];
const ROCK_COLS = ["#5a4e7a", "#8a7fb0", "#2b2440", "#c9c1ea"], GOLD_COLS = ["#d79b12", "#ffd23f", "#fff3a6"], FLAME = ["#ffb02e", "#ff5a3c", "#ffe26b"];
const HEAT = 0.05, COOL = 0.6, JAM = 1.2; // har o'q qizdiradi, otilmasa soviydi; to'lib ketsa qurol shuncha soniya qotadi
const pan = (x) => (x / W - 0.5) * 1.2;

function rng(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

function sprite(rows, pal) {
  const c = document.createElement("canvas");
  c.width = rows[0].length; c.height = rows.length;
  const g = c.getContext("2d");
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}

function rockSprite(a, R) {
  const s = a.r * 2 + 2, c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d");
  const ramp = a.gold ? ["#7a4a00", "#d79b12", "#ffd23f", "#fff3a6"] : ["#2b2440", "#5a4e7a", "#8a7fb0", "#c9c1ea"];
  const bumps = [0, 1, 2, 3, 4, 5].map(() => R() * 0.25);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = x - s / 2 + 0.5, dy = y - s / 2 + 0.5, ang = Math.atan2(dy, dx);
    const edge = a.r * (0.82 + bumps[Math.floor(((ang + Math.PI) / (2 * Math.PI)) * 6) % 6]);
    const d = Math.hypot(dx, dy);
    if (d > edge) continue;
    const light = (-dx - dy) / (a.r * 1.6) + 0.35 - (d > edge - 1 ? 0.35 : 0);
    g.fillStyle = ramp[Math.max(0, Math.min(3, Math.round(1 + light * 1.8)))];
    g.fillRect(x, y, 1, 1);
  }
  for (let k = 0; k < a.r / 3; k++) { g.fillStyle = ramp[0]; g.fillRect(s / 2 + (R() - 0.5) * a.r, s / 2 + (R() - 0.5) * a.r, 2, 1); }
  return c;
}

// orqa fondagi tumanlik (sekin suriladi — chuqurlik hissi)
function nebula(R) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  for (const col of ["#3a1d6e", "#1d2f6e", "#5a1d4e"]) {
    const x = R() * W, y = 60 + R() * (H - 120), r = 40 + R() * 25, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col + "99");
    gr.addColorStop(1, col + "00");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
  }
  return c;
}

export function mount(el, ctx) {
  const R = rng(ctx.seed), LEN = (ctx.len || 1) * 60;
  const me = ctx.me, other = 1 - me;

  // asteroidlar jadvali: butun o'yin uchun oldindan
  const rocks = [];
  for (let t = 0.8, id = 0; t < LEN - 1.5; id++) {
    const h = heat(t, LEN), gold = R() < 0.07, r = gold ? 4 : 3 + Math.floor(R() * 7);
    const a = { id, t, r, gold, x: 12 + R() * (W - 24), vy: (gold ? 75 : 20 + R() * 26) + h * 33, wob: R() * 2, wa: R() * 12,
      hp: r > 7 ? 3 : r > 4 ? 2 : 1, pts: gold ? 50 : r > 7 ? 30 : r > 4 ? 20 : 10 };
    rocks.push(a);
    t += (0.9 - h * 0.55) * (0.6 + R() * 0.8);
  }
  const stars = Array.from({ length: 70 }, () => [R() * W, R() * H, 1 + Math.floor(R() * 3)]);
  // bonuslar ham urug'dan: qalqon (bitta zarbani yutadi) va 3x o'q (7 soniya). Har o'yinchida o'z nusxasi.
  const powers = Array.from({ length: Math.floor((LEN - 3) / 12) }, (_, i) => ({ t: 10 + i * 12, kind: i % 2 ? "dbl" : "shield", x: 20 + R() * (W - 40), y: -9, got: false }));
  const neb = nebula(R);
  const ships = SHIP_PAL.map((p) => sprite(SHIP, p));

  const wrap = document.createElement("div");
  wrap.style.cssText = "position:absolute;inset:0;display:grid;place-items:center;touch-action:none";
  const box = document.createElement("div");
  box.style.cssText = "position:relative;height:100%;max-width:100%;aspect-ratio:9/16;border-radius:16px;overflow:hidden;border:2px solid #ffffff1f";
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated";
    box.append(c);
    return c;
  };
  const g = mk().getContext("2d"), fxCanvas = mk(), fg = fxCanvas.getContext("2d");
  const hud = document.createElement("div");
  hud.className = "hud";
  hud.innerHTML = `<div class="tl"></div><div class="tr"></div><div class="center"></div><div class="bottom" style="display:none;white-space:pre-line;text-align:center;font-size:13px"></div><div class="pad r"><button type="button" class="big" aria-label="Otish" tabindex="-1">🔥</button></div>`;
  box.append(hud);
  wrap.append(box);
  el.append(wrap);
  const [tl, tr, center, bottom, pad] = hud.children, gun = pad.firstChild;

  // pixelfx effektlari
  const frame = createFrame(W, H), img = new ImageData(W, H), fxs = [];
  const fx = (mod, o) => { fxs.push(createFx(mod, o)); if (fxs.length > 14) fxs.shift(); };

  // holat
  const ship = { x: W / 2 + (me ? 30 : -30), y: H - 40, lives: 3, inv: 0, score: 0, shield: false, dbl: 0, heat: 0, jam: 0 };
  const ghost = player();
  const opp = { x: W / 2 + (me ? -30 : 30), y: H - 40, score: 0, lives: 3, tx: 0, ty: 0, seen: false };
  const bot = ctx.bot ? { x: opp.x, y: H - 40, lives: 3, inv: 0, score: 0, fireT: 0.3, aimT: 0, tx: opp.x, bullets: [], done: false } : null;
  if (bot) opp.seen = true;
  const killed = new Set(), myKills = [], bullets = [], texts = [], oppShots = [], parts = [];
  let fireT = 0, oppFireT = 0, doneAt = 0, done = false, over = false, sentTimeout = false;
  let flash = 0, shake = 0, slow = 0, combo = 0, comboT = -9;

  // boshqaruv: bir barmoq kemani suradi, 🔥 tugma (yoki ikkinchi barmoq) otadi. Kompyuterda: sichqoncha + bosish yoki klavishlar + Space
  const keys = {}, fingers = new Set();
  let pointer = null, drag = null;
  const onKey = (e) => {
    const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "fire", Enter: "fire" }[e.code];
    if (k) { keys[k] = e.type === "keydown"; e.preventDefault(); }
  };
  addEventListener("keydown", onKey);
  addEventListener("keyup", onKey);
  const toGame = (e) => { const b = box.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width) * W, y: ((e.clientY - b.top) / b.height) * H - 22 }; };
  box.onpointerdown = (e) => {
    try { box.setPointerCapture(e.pointerId); } catch { /* sun'iy hodisa */ }
    if (e.pointerType === "mouse" || drag) return void fingers.add(e.pointerId);
    const p = toGame(e);
    drag = { id: e.pointerId, x: p.x, y: p.y, sx: ship.x, sy: ship.y }; // barmoq qayerga qo'yilsa ham kema o'z joyidan suriladi
  };
  box.onpointermove = (e) => {
    const p = toGame(e);
    if (e.pointerType === "mouse") pointer = { x: p.x, y: p.y + 22 };
    else if (drag?.id === e.pointerId) pointer = { x: drag.sx + (p.x - drag.x) * 1.25, y: drag.sy + (p.y - drag.y) * 1.25 };
  };
  box.onpointerup = box.onpointercancel = box.onlostpointercapture = (e) => { fingers.delete(e.pointerId); if (drag?.id === e.pointerId) drag = pointer = null; };
  gun.onpointerdown = (e) => { e.stopPropagation(); e.preventDefault(); gun.classList.add("on"); fingers.add("gun"); };
  gun.onpointerup = gun.onpointercancel = gun.onlostpointercapture = () => { gun.classList.remove("on"); fingers.delete("gun"); };
  gun.oncontextmenu = () => false;

  const posOf = (a, t) => { const age = t - a.t; return [a.x + Math.sin(age * a.wob) * a.wa, -a.r + a.vy * age]; };
  const alive = (a, t) => !killed.has(a.id) && t >= a.t && posOf(a, t)[1] < H + a.r;

  // ── effektlar ──
  const part = (x, y, n, cols, sp, life, vy0 = 0) => {
    for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * sp, vy: (Math.random() - 0.5) * sp + vy0, life: life * (0.5 + Math.random() * 0.7), col: cols[k % cols.length], big: k % 3 === 0 });
    if (parts.length > 500) parts.splice(0, parts.length - 500);
  };
  const trail = (x, y) => parts.push({ x: x + (Math.random() - 0.5) * 3, y: y + 5, vx: (Math.random() - 0.5) * 8, vy: 50 + Math.random() * 30, life: 0.15 + Math.random() * 0.12, col: FLAME[Math.floor(Math.random() * 3)] });

  function blast(a, x, y, mine) {
    const vol = mine ? 1 : 0.45;
    part(x, y, a.r * 3, a.gold ? GOLD_COLS : ROCK_COLS, 30 + a.r * 8, 0.8);
    if (a.gold) { fx(burst, { x, y: y + 20, seed: a.id }); sfx("coin", { vol }); }
    else {
      fx(boom, { x, y: y + 4, size: 0.12 + a.r * 0.02, seed: a.id });
      sfx(a.r > 7 ? "boom" : a.r > 4 ? "smallboom" : "pop", { vol: vol * (a.r > 7 ? 0.4 : 0.6), pan: pan(x) });
    }
    if (mine) shake = Math.max(shake, a.r > 7 ? 3 : 1);
  }

  function kill(a, x, y, who) {
    killed.add(a.id);
    if (who === "me") {
      myKills.push(a.id);
      if (!done) ship.score += a.pts; // natija yuborilgandan keyingi o'qlar hisobga kirmaydi
      texts.push({ x, y, s: `+${a.pts}`, age: 0, c: a.gold ? "#ffd23f" : "#fff" });
      const now = performance.now() / 1000;
      combo = now - comboT < 1.2 ? combo + 1 : 1;
      comboT = now;
      if (combo >= 3) { texts.push({ x, y: y - 10, s: `x${combo} KOMBO!`, age: 0, c: "#ff8ab5", big: true }); sfx("perfect", { vol: 0.35, pitch: Math.min(2, 1 + combo * 0.06) }); }
      blast(a, x, y, true);
    } else {
      if (!bot.done) bot.score += a.pts;
      texts.push({ x, y, s: `+${a.pts}`, age: 0, c: "#9fe8ff" });
      blast(a, x, y, false);
    }
  }

  function crash(s, a, isMe) {
    killed.add(a.id);
    if (s.shield) { // qalqon zarbani yutadi
      s.shield = false;
      s.inv = 1;
      part(s.x, s.y, 16, ["#5fd3ff", "#bff0ff", "#ffffff"], 90, 0.5);
      sfx("ricochet", { vol: 1 });
      sfx("smallboom", { vol: 0.4 });
      shake = Math.max(shake, 3);
      return;
    }
    s.lives--;
    s.inv = 1.6;
    const pal = SHIP_PAL[isMe ? me : other], dead = s.lives <= 0;
    fx(boom, { x: s.x, y: s.y + 4, size: dead ? 0.5 : 0.3, seed: a.id });
    part(s.x, s.y, dead ? 44 : 16, [pal.a, pal.c, pal.d, "#ffe26b"], dead ? 150 : 80, dead ? 1.3 : 0.8);
    if (isMe) {
      flash = 0.45;
      shake = Math.max(shake, dead ? 14 : 6);
      navigator.vibrate?.(dead ? 300 : 120);
      sfx(dead ? "boom" : "crash");
      sfx("hurt", { vol: 0.7 });
      if (dead) slow = 1.3;
    } else sfx(dead ? "boom" : "crash", { vol: 0.4, pan: pan(s.x) });
  }

  /** Kema yo'q bo'ldi: BACK soniyadan keyin 3 jon bilan qaytadi, o'yin oxirigacha davom etadi. */
  function rebuild(s, t) {
    s.back ??= t + BACK;
    if (t < s.back || t > LEN - 1) return;
    Object.assign(s, { lives: 3, inv: 3, back: null, x: W / 2, y: H - 40 });
    if (s === ship) { Object.assign(ship, { heat: 0, jam: 0, dbl: 0 }); pointer = null; texts.push({ x: W / 2, y: H - 60, s: "YANGI KEMA!", age: 0, c: "#2ee59d", big: true }); sfx("upgrade"); }
  }

  function finish() {
    if (done) return;
    done = true;
    doneAt = performance.now();
    ctx.finish(ship.score);
  }

  // robot: eng qimmat va yaqin toshni nishonga oladi, yaqinlashgan toshdan chetga qochadi
  function botAI(dt, t, playing) {
    bot.inv -= dt;
    for (const b of bot.bullets) b.y -= 230 * dt;
    while (bot.bullets.length && bot.bullets[0].y < -6) bot.bullets.shift();
    if (bot.lives <= 0 && !over) rebuild(bot, t);
    if (!bot.done && t >= LEN) { bot.done = true; ctx.finishBot?.(bot.score); }
    if (!playing) return;
    if ((bot.aimT -= dt) <= 0) {
      bot.aimT = 0.35 + Math.random() * 0.3; // odamdek sekinroq o'ylaydi
      let tx = W / 2, best = -1;
      for (const a of rocks) {
        if (!alive(a, t)) continue;
        const [x, y] = posOf(a, t);
        if (y < 0 || y > bot.y - 30) continue;
        const s = (a.pts * (a.gold ? 2 : 1)) / (1 + Math.abs(x - bot.x) / 25) / a.hp;
        if (s > best) { best = s; tx = x + (Math.random() - 0.5) * 34; } // biroz xato bilan nishonga oladi
      }
      for (const a of rocks) {
        if (!alive(a, t)) continue;
        const [x, y] = posOf(a, t), dy = bot.y - y;
        if (dy > -8 && dy < 70 && Math.abs(x - bot.x) < a.r + 10) tx = x + (x >= bot.x ? -1 : 1) * (a.r + 16);
      }
      bot.tx = Math.max(8, Math.min(W - 8, tx));
    }
    const sp = 55 * dt;
    bot.x += Math.max(-sp, Math.min(sp, bot.tx - bot.x));
    bot.y += Math.max(-sp, Math.min(sp, H - 44 - bot.y));
    if ((bot.fireT -= dt) <= 0) { bot.fireT = 0.55; bot.bullets.push({ x: bot.x - 3, y: bot.y - 4 }, { x: bot.x + 3, y: bot.y - 4 }); }
    trail(bot.x, bot.y);
  }

  function update(dt, t) {
    const playing = t >= 0 && t < LEN && ship.lives > 0 && !over && !done;
    if (playing) {
      if (pointer) { ship.x += (pointer.x - ship.x) * Math.min(1, dt * 14); ship.y += (pointer.y - ship.y) * Math.min(1, dt * 14); }
      ship.x += ((keys.r ? 1 : 0) - (keys.l ? 1 : 0)) * 120 * dt;
      ship.y += ((keys.d ? 1 : 0) - (keys.u ? 1 : 0)) * 120 * dt;
      ship.x = Math.max(6, Math.min(W - 6, ship.x));
      ship.y = Math.max(20, Math.min(H - 8, ship.y));
      ship.dbl -= dt;
      const trig = keys.fire || fingers.size > 0;
      fireT -= dt;
      if (ship.jam > 0) { if ((ship.jam -= dt) <= 0) { ship.heat = 0; gun.classList.remove("call"); sfx("upgrade", { vol: 0.4, pitch: 1.4 }); } }
      else if (!trig) ship.heat = Math.max(0, ship.heat - COOL * dt);
      if (trig && ship.jam <= 0 && fireT <= 0) {
        fireT = 0.16;
        if ((ship.heat += HEAT) >= 1) { ship.jam = JAM; gun.classList.add("call"); texts.push({ x: ship.x, y: ship.y - 14, s: "QIZIB KETDI!", age: 0, c: "#ff8a5c", big: true }); sfx("click", { vol: 1, pitch: 0.5 }); part(ship.x, ship.y - 4, 10, ["#9aa0b5", "#d7dbe8"], 40, 0.7, -10); }
        bullets.push({ x: ship.x - 3, y: ship.y - 4, vx: 0 }, { x: ship.x + 3, y: ship.y - 4, vx: 0 });
        if (ship.dbl > 0) bullets.push({ x: ship.x - 4, y: ship.y - 2, vx: -45 }, { x: ship.x + 4, y: ship.y - 2, vx: 45 });
        sfx("laser", { vol: 0.22, pan: pan(ship.x) });
      }
      trail(ship.x, ship.y);
    } else if (t >= LEN) finish();
    else if (ship.lives <= 0 && !over) rebuild(ship, t);
    if (done && !over && !sentTimeout && t > LEN + 25) { sentTimeout = true; ctx.timeout(); }

    ship.inv -= dt;
    for (const b of bullets) { b.y -= 230 * dt; b.x += b.vx * dt; }
    while (bullets.length && bullets[0].y < -6) bullets.shift();
    const botPlaying = bot && t >= 0 && t < LEN && bot.lives > 0 && !over;
    if (bot) botAI(dt, t, botPlaying);

    const shooters = bot ? [[bullets, "me"], [bot.bullets, "bot"]] : [[bullets, "me"]];
    for (const a of rocks) {
      if (!alive(a, t)) continue;
      const [x, y] = posOf(a, t);
      for (const [list, who] of shooters) {
        const b = list.find((b) => b.y > -5 && Math.abs(b.x - x) < a.r + 1 && Math.abs(b.y - y) < a.r + 2);
        if (!b) continue;
        b.y = -99;
        fx(spark, { x, y: y + a.r, angle: -Math.PI / 2, seed: a.id + a.hp });
        part(x, y + a.r, 3, ["#ffe26b", "#ffffff"], 40, 0.2, 25);
        if (who === "me") sfx("hit", { vol: 0.12, pan: pan(x) });
        if (--a.hp <= 0) kill(a, x, y, who);
        break;
      }
      if (killed.has(a.id)) continue;
      if (playing && ship.inv <= 0 && Math.hypot(ship.x - x, ship.y - y) < a.r + 3) crash(ship, a, true);
      else if (botPlaying && bot.inv <= 0 && Math.hypot(bot.x - x, bot.y - y) < a.r + 3) crash(bot, a, false);
    }

    for (const p of powers) {
      if (p.got || t < p.t) continue;
      p.y = -9 + (t - p.t) * 45;
      p.cx = p.x + Math.sin((t - p.t) * 2) * 10;
      if (playing && Math.hypot(ship.x - p.cx, ship.y - p.y) < 11) {
        p.got = true;
        if (p.kind === "shield") ship.shield = true;
        else ship.dbl = 7;
        texts.push({ x: p.cx, y: p.y - 6, s: p.kind === "shield" ? "QALQON!" : "3x O'Q!", age: 0, c: p.kind === "shield" ? "#5fd3ff" : "#ffd23f", big: true });
        fx(burst, { x: p.cx, y: p.y + 20, seed: p.t });
        sfx("upgrade");
      }
    }

    for (const tx of texts) { tx.age += dt; tx.y -= 18 * dt; }
    while (texts.length && texts[0].age > 0.9) texts.shift();
    const oppPlaying = !bot && done && opp.seen && opp.lives > 0 && t < LEN && !over;
    if (oppPlaying && (oppFireT -= dt) <= 0) { oppFireT = 0.16; oppShots.push({ x: opp.x - 3, y: opp.y - 4 }, { x: opp.x + 3, y: opp.y - 4 }); }
    if (oppPlaying) trail(opp.x, opp.y);
    for (const b of oppShots) {
      b.y -= 230 * dt;
      for (const a of rocks) if (alive(a, t)) { const [x, y] = posOf(a, t); if (Math.abs(b.x - x) < a.r + 1 && Math.abs(b.y - y) < a.r + 2) { b.y = -99; break; } }
    }
    while (oppShots.length && oppShots[0].y < -6) oppShots.shift();
    if (bot) Object.assign(opp, { x: bot.x, y: bot.y, tx: bot.x, ty: bot.y, score: bot.score, lives: bot.lives });
    else {
      const gp = ghost.at(ctx.now(), dt);
      if (gp) { [opp.x, opp.y] = gp; opp.seen = true; }
    }
    const ts = slow > 0 ? 0.35 : 1; // o'lganda sekinlashuv
    for (const p of parts) { p.x += p.vx * dt * ts; p.y += p.vy * dt * ts; p.life -= dt * ts; }
    let j = 0;
    for (const p of parts) if (p.life > 0) parts[j++] = p;
    parts.length = j;
    flash -= dt;
    slow -= dt;
  }

  function draw(t) {
    g.fillStyle = "#07051a";
    g.fillRect(0, 0, W, H);
    const ny = (Math.max(0, t) * 4) % H;
    g.drawImage(neb, 0, ny);
    g.drawImage(neb, 0, ny - H);
    for (const [x, y, z] of stars) {
      g.fillStyle = ["", "#3b3570", "#7c74c8", "#e9e4ff"][z];
      g.fillRect(x, (y + Math.max(0, t) * z * 14) % H, 1, z > 2 ? 2 : 1);
    }
    for (const p of powers) {
      if (p.got || t < p.t || p.y > H + 9) continue;
      const col = p.kind === "shield" ? "#5fd3ff" : "#ffd23f", x = Math.round(p.cx), y = Math.round(p.y);
      g.globalAlpha = 0.35 + 0.25 * Math.sin(t * 8);
      g.fillStyle = col; g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
      g.fillStyle = "#07051a"; g.fillRect(x - 4, y - 4, 9, 9);
      g.strokeStyle = col; g.lineWidth = 1; g.strokeRect(x - 3.5, y - 3.5, 8, 8);
      g.fillStyle = col; g.font = "bold 7px monospace"; g.textAlign = "center"; g.fillText(p.kind === "shield" ? "S" : "3", x + 0.5, y + 3);
    }
    for (const a of rocks) if (alive(a, t)) { const [x, y] = posOf(a, t); g.drawImage(a.img ||= rockSprite(a, rng(a.id * 7919 + 1)), Math.round(x - a.r - 1), Math.round(y - a.r - 1)); }
    g.fillStyle = "#ffe26b";
    for (const b of bullets) g.fillRect(Math.round(b.x), Math.round(b.y), 1, 3);
    g.fillStyle = "#9fe8ff";
    for (const b of bot ? bot.bullets : oppShots) if (b.y > -5) g.fillRect(Math.round(b.x), Math.round(b.y), 1, 3);
    for (const p of parts) {
      g.globalAlpha = Math.min(1, p.life * 4);
      g.fillStyle = p.col;
      g.fillRect(Math.round(p.x), Math.round(p.y), p.big ? 2 : 1, p.big ? 2 : 1);
    }
    g.globalAlpha = 1;
    const botBlink = bot && bot.inv > 0 && !(Math.floor(bot.inv * 10) % 2);
    if (opp.seen && opp.lives > 0 && !botBlink) { g.globalAlpha = done || bot ? 1 : 0.75; g.drawImage(ships[other], Math.round(opp.x - 4), Math.round(opp.y - 4)); g.globalAlpha = 1; }
    if (ship.lives > 0 && (ship.inv <= 0 || Math.floor(ship.inv * 10) % 2)) {
      g.drawImage(ships[me], Math.round(ship.x - 4), Math.round(ship.y - 4));
      if (ship.heat > 0.02) { // qurol issig'i — kema ostidagi chiziq
        const k = ship.jam > 0 ? ship.jam / JAM : ship.heat, x = Math.round(ship.x) - 7, y = Math.round(ship.y) + 8;
        g.fillStyle = "#2b2440"; g.fillRect(x, y, 14, 2);
        g.fillStyle = ship.jam > 0 ? "#ff5a3c" : k > 0.7 ? "#ffb02e" : "#5fd3ff"; g.fillRect(x, y, Math.round(14 * k), 2);
      }
      if (ship.shield) { g.strokeStyle = `rgba(95,211,255,${0.55 + 0.3 * Math.sin(t * 8)})`; g.lineWidth = 1; g.beginPath(); g.arc(ship.x, ship.y, 9, 0, Math.PI * 2); g.stroke(); }
    }
    g.textAlign = "center";
    for (const tx of texts) {
      g.font = `bold ${tx.big ? 9 : 8}px monospace`;
      g.fillStyle = "#07051a"; g.fillText(tx.s, tx.x + 1, tx.y + 1);
      g.fillStyle = tx.c; g.fillText(tx.s, tx.x, tx.y);
    }
    if (flash > 0) { g.fillStyle = `rgba(255,40,70,${(flash * 0.6).toFixed(3)})`; g.fillRect(0, 0, W, H); }

    clearFrame(frame);
    for (const f of fxs) f.draw(frame);
    composite(frame, img.data, null);
    fg.putImageData(img, 0, 0);
  }

  let raf = 0, last = performance.now(), lastCount = "";
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    const t = ctx.now() - ctx.t0;
    for (const f of fxs) f.update(dt * (slow > 0 ? 0.35 : 1));
    for (let i = fxs.length - 1; i >= 0; i--) {
      if (fxs[i].meta === boom.meta && fxs[i].t > 1.4) fxs[i].stop(); // portlash tutuni kosmosda uzoq qolmasin
      if (fxs[i].done()) fxs.splice(i, 1);
    }
    update(dt, t);
    draw(t);
    shake = Math.max(0, shake - dt * 24);
    box.style.transform = shake > 0.3 ? `translate(${((Math.random() - 0.5) * shake).toFixed(1)}px,${((Math.random() - 0.5) * shake).toFixed(1)}px)` : "";

    const hearts = "❤️".repeat(Math.max(0, ship.lives)) + "🖤".repeat(3 - Math.max(0, ship.lives));
    tl.textContent = `${hearts}${ship.shield ? " 🛡" : ""}${ship.dbl > 0 ? " ⚡" : ""}  ${clock(Math.max(0, Math.ceil(LEN - Math.max(0, t))))}`;
    gun.style.setProperty("--k", ship.jam > 0 ? ship.jam / JAM : ship.heat);
    gun.style.setProperty("--c", ship.jam > 0 || ship.heat > 0.7 ? "#ff5a3c" : "#5fd3ff");
    pad.hidden = t < -3 || done;
    tr.textContent = ctx.coop ? `⭐ ${ship.score + opp.score}/${ctx.target}` : `${ship.score} : ${opp.score}`;
    const watching = done && !over && opp.seen && opp.lives > 0 && t < LEN && performance.now() - doneAt > 2500;
    const label = watching ? `👀 ${ctx.coop ? "Sherigingizni" : "Raqibni"} kuzatyapsiz\nNatijani kutamiz...` : "";
    if (bottom.textContent !== label) { bottom.textContent = label; bottom.style.display = label ? "" : "none"; }
    const count = over || watching ? "" : t < -3 ? "Tayyorlaning..." : t < 0 ? String(Math.ceil(-t)) : t < 1 ? "GO!" : done ? "⏱ Vaqt tugadi!\nNatijani kutamiz..." : ship.lives <= 0 && ship.back ? `💥 Kema yo'q bo'ldi\nYangisi: ${Math.max(1, Math.ceil(ship.back - t))}` : "";
    if (count !== lastCount) {
      center.textContent = count;
      center.className = `center pop${count.length > 4 ? " small" : ""}`;
      if (/^[123]$/.test(count)) sfx("beep");
      else if (count === "GO!") sfx("go");
      lastCount = count;
    }
  }
  raf = requestAnimationFrame(loop);

  return {
    fast: true,
    get pose() { return [+ship.x.toFixed(1), +ship.y.toFixed(1)]; },
    get rt() { return { s: ship.score, l: ship.lives, k: myKills.slice(-150) }; },
    get debug() { const t = ctx.now() - ctx.t0; return { ship, rocks: rocks.filter((a) => alive(a, t)).map((a) => posOf(a, t)) }; },
    update(s) {
      over = !!s.over;
      if (bot) return; // mashqda raqib — mahalliy robot
      const r = s.rt?.[other];
      if (!r) return;
      ghost.push(r.tr);
      if (opp.seen && r.l < opp.lives) part(opp.x, opp.y, 16, [SHIP_PAL[other].a, SHIP_PAL[other].d, "#ffe26b"], 80, 0.8); // raqib urildi
      Object.assign(opp, { score: r.s | 0, lives: r.l | 0 });
      const t = ctx.now() - ctx.t0;
      for (const id of r.k || []) {
        if (killed.has(id)) continue;
        killed.add(id);
        const a = rocks[id];
        if (a && alive({ ...a, id: -1 }, t)) { const [x, y] = posOf(a, t); blast(a, x, y, false); }
      }
    },
    destroy() {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKey);
      el.innerHTML = "";
    },
  };
}
