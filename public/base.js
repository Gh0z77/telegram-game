// 🏰 Baza mudofaasi: piksel-art minora mudofaasi. Tangalarni o'yinchi barmoq bilan yig'adi, qal'a to'pini ham o'zi otadi. To'lqinlar urug'dan (seed) yasaladi — ikkala o'yinchida bir xil.
// Raqib (PvP) dushman yuboradi, sherik (co-op) oltin va ta'mir yuboradi. Effektlar — pixelfx (MIT), ovozlar — sfx.js.
// ctx.bot — kompyuter bilan mashq: robotning taxtasi shu yerda, xuddi shu qoidalar bilan simulyatsiya qilinadi.
import { createFrame, clearFrame, createFx, composite } from "./vendor/pixelfx/core/index.js";
import * as boom from "./vendor/pixelfx/fx/explosions/small-explosion.js";
import * as spark from "./vendor/pixelfx/fx/impacts/hit-spark.js";
import * as burst from "./vendor/pixelfx/fx/pickups/collect-burst.js";
import { sfx } from "./sfx.js";

const W = 180, H = 320, T = 20, COLS = 9, ROWS = 16, DT = 1 / 60, CX = 4 * T + T / 2;
let WAVES = 10, MAXT = 330, GROW = 1.25; // to'lqinlar sonini o'yinchi tanlaydi (mount); GROW — 10-to'lqindan keyin dushman joni shuncha marta oshib boradi
const WAY = [[4, -1], [4, 2], [1, 2], [1, 6], [7, 6], [7, 10], [2, 10], [2, 13], [4, 13], [4, 15]];
const ENEMY = {
  goblin: { hp: 26, sp: 22, gold: 5, dmg: 1, col: "#6fd35a", dark: "#2e6b2a", r: 4 },
  wolf: { hp: 15, sp: 40, gold: 4, dmg: 1, col: "#c4c4d6", dark: "#5d5d72", r: 3.5 },
  ogre: { hp: 120, sp: 15, gold: 15, dmg: 3, col: "#d08a4e", dark: "#6e3d18", r: 6 },
  boss: { hp: 260, sp: 10, gold: 80, dmg: 6, col: "#b05ad8", dark: "#4a1d63", r: 8 },
};
const TOWER = {
  arch: { name: "Kamonchi", icon: "🏹", cost: 50, up: [45, 80], range: [42, 48, 56], rate: [0.55, 0.45, 0.35], dmg: [9, 15, 24] },
  cann: { name: "To'p", icon: "💣", cost: 80, up: [70, 110], range: [38, 42, 48], rate: [1.5, 1.3, 1.1], dmg: [20, 34, 55], splash: [14, 16, 20] },
  frost: { name: "Muz", icon: "❄️", cost: 60, up: [55, 90], range: [36, 40, 46], rate: [1, 0.85, 0.7], dmg: [4, 7, 11], slow: [0.5, 0.42, 0.33] },
};
const GUN = { rate: 1.15, dur: 0.6, splash: 17, dmg: (lvl) => 14 + lvl * 8 }, COIN = 7; // qal'a to'pi (qo'lda); COIN — tanga yerda necha soniya yotadi
const LVL_COL = ["#a0744a", "#c9d2e0", "#ffd23f"];
const KINDS = Object.keys(TOWER), TYPES = Object.keys(ENEMY);
const waveStart = (k) => 6 + 20 * k;
const pan = (x) => (x / W - 0.5) * 1.2;

function rng(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

// yo'l: kataklar to'plami va piksel bo'laklari (masofa bo'yicha joylashuv uchun)
const PTS = WAY.map(([c, r]) => [c * T + T / 2, r * T + T / 2]);
const SEG = [];
const PATH = new Set();
let LEN = 0;
for (let i = 1; i < WAY.length; i++) {
  const [a, b] = [PTS[i - 1], PTS[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  SEG.push({ a, b, l, s: LEN });
  LEN += l;
  const [c0, r0] = WAY[i - 1], [c1, r1] = WAY[i];
  for (let k = 0; k <= Math.max(Math.abs(c1 - c0), Math.abs(r1 - r0)); k++)
    PATH.add(`${c0 + Math.sign(c1 - c0) * k},${r0 + Math.sign(r1 - r0) * k}`);
}
for (const c of [3, 5]) PATH.add(`${c},15`); // qal'a eni 3 katak
const posAt = (d) => {
  const s = SEG.find((g) => d <= g.s + g.l) || SEG.at(-1), u = Math.min(1, (d - s.s) / s.l);
  return [s.a[0] + (s.b[0] - s.a[0]) * u, s.a[1] + (s.b[1] - s.a[1]) * u];
};
const blocked = (col, r) => PATH.has(`${col},${r}`) || (r >= 14 && Math.abs(col - 4) <= 1);

// robot uchun minora joylari: yo'lning eng ko'p qismini "ko'radigan" kataklar birinchi
const SLOTS = [];
for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
  if (blocked(col, r)) continue;
  let cover = 0;
  for (const k of PATH) { const [c, rr] = k.split(",").map(Number); if (Math.hypot(c - col, rr - r) <= 2.3) cover++; }
  SLOTS.push({ col, r, cover });
}
SLOTS.sort((a, b) => b.cover - a.cover);

function makeQueue(R) {
  const q = [];
  for (let k = 0; k < WAVES; k++) {
    let t = waveStart(k);
    for (let i = 0, n = 6 + 2 * Math.min(k, 9); i < n; i++) {
      const type = k >= 2 && R() < 0.08 + 0.03 * Math.min(k, 9) ? "ogre" : R() < 0.3 ? "wolf" : "goblin";
      q.push({ t, type, wv: k });
      t += type === "ogre" ? 1.4 : 0.7 + R() * 0.4;
    }
    if (k === WAVES - 1) q.push({ t: t + 2, type: "boss", wv: k }); // oxirgi to'lqin — boss
  }
  return q;
}

function mapImage(R) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
    const x = col * T, y = r * T, path = PATH.has(`${col},${r}`);
    g.fillStyle = path ? "#c9a36a" : (col + r) % 2 ? "#3f8f46" : "#44974b";
    g.fillRect(x, y, T, T);
    for (let k = 0; k < 7; k++) {
      g.fillStyle = path ? (R() < 0.5 ? "#b38d55" : "#dbb986") : R() < 0.6 ? "#357a3c" : "#56ad5c";
      g.fillRect(x + Math.floor(R() * T), y + Math.floor(R() * T), 1, path ? 1 : 2);
    }
    if (!path && R() < 0.08) { g.fillStyle = R() < 0.5 ? "#ffe26b" : "#ff8ab5"; g.fillRect(x + 4 + Math.floor(R() * 12), y + 4 + Math.floor(R() * 12), 1, 1); }
  }
  // yo'l chetlari biroz qoraroq
  g.fillStyle = "#00000022";
  for (const key of PATH) {
    const [col, r] = key.split(",").map(Number);
    if (!PATH.has(`${col - 1},${r}`)) g.fillRect(col * T, r * T, 1, T);
    if (!PATH.has(`${col + 1},${r}`)) g.fillRect(col * T + T - 1, r * T, 1, T);
  }
  // qal'a
  const by = H - 2;
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(CX + x, by + y, w, h); };
  px(-28, -22, 56, 22, "#8d93ab"); px(-28, -22, 56, 3, "#b9bfd6"); px(-28, -2, 56, 2, "#5e6378");
  for (const tx of [-30, 18]) { px(tx, -34, 12, 34, "#9aa0b8"); px(tx, -34, 12, 2, "#c9cfe4"); for (let k = 0; k < 3; k++) px(tx + k * 5, -38, 3, 4, "#9aa0b8"); }
  for (let k = 0; k < 5; k++) px(-16 + k * 8, -26, 4, 4, "#8d93ab");
  px(-6, -14, 12, 14, "#3a2a1e"); px(-5, -13, 10, 1, "#5a4030");
  px(-25, -46, 1, 12, "#5e6378"); px(-24, -46, 7, 4, "#7c5cff");
  return c;
}

const filterIn = (a, f) => { let j = 0; for (const x of a) if (f(x)) a[j++] = x; a.length = j; };

// ── bitta taxta (o'yinchi yoki robot): holat + qat'iy qadamli simulyatsiya. hk — ovoz/effekt/xabar ilgaklari ──
function makeBoard(tpl, seed, hk) {
  const R = rng(seed);
  const B = {
    hp: 20, max: 20, blvl: 1, gold: 120, cleared: 0, done: false, flash: 0, st: -99, horn: 0, alarmT: -9, snd: {}, fireT: 0, collapsed: false,
    eid: 0, towers: new Map(), enemies: [], shots: [], coins: [], gunT: 0, streak: 0, puffs: [], texts: [], rings: [], queue: tpl.map((q) => ({ ...q })), clr: Array(WAVES).fill(false),
  };
  const puff = (x, y, n, cols, sp = 40, life = 0.45, g = 80) => {
    for (let k = 0; k < n; k++) B.puffs.push({ x, y, vx: (R() - 0.5) * sp, vy: (R() - 0.8) * sp, life: life * (0.6 + R() * 0.6), col: cols[k % cols.length], g, big: k % 3 === 0 });
  };
  const shotSnd = (kind, x) => {
    if (B.st - (B.snd[kind] ?? -9) < 0.12) return; // 9 ta minora birga otsa ham quloq charchamasin
    B.snd[kind] = B.st;
    hk.snd(kind === "arch" ? "arrow" : kind === "cann" ? "shoot" : "freeze", { vol: kind === "cann" ? 0.28 : 0.5, pan: pan(x) });
  };

  B.waveNow = () => Math.min(WAVES, Math.max(0, Math.floor((B.st - 6) / 20) + 1));
  B.pay = (c, help) => (B.gold >= c && B.st >= 0 && (!B.done || help) ? ((B.gold -= c), true) : false);
  B.build = (col, r, kind) => {
    const d = TOWER[kind];
    if (!B.pay(d.cost)) return false;
    B.towers.set(`${col},${r}`, { kind, lvl: 1, spent: d.cost, cd: 0, ang: -Math.PI / 2, col, r, born: B.st, glow: 0 });
    puff(col * T + T / 2, r * T + T - 2, 10, ["#8b7a5c", "#c9b48a", "#6f7488"], 60, 0.35);
    hk.snd("build");
    return true;
  };
  B.upgrade = (tw) => {
    const c = TOWER[tw.kind].up[tw.lvl - 1];
    if (tw.lvl >= 3 || !B.pay(c)) return false;
    tw.spent += c; tw.lvl++; tw.glow = 0.8;
    puff(tw.col * T + T / 2, tw.r * T + 12, 10, ["#ffd23f", "#fff3a6", "#ffffff"], 30, 0.7, -40);
    hk.snd("upgrade");
    return true;
  };
  B.sell = (key) => {
    const tw = B.towers.get(key);
    if (!tw) return;
    B.gold += Math.floor(tw.spent * 0.6);
    B.towers.delete(key);
    puff(tw.col * T + T / 2, tw.r * T + 12, 12, ["#6f7488", "#9aa0b8", "#4a4e60"], 70, 0.45);
    hk.snd("sell");
  };
  B.castleUp = () => {
    if (!B.pay(80 * B.blvl)) return false;
    B.blvl++; B.max += 10; B.hp = B.max;
    hk.fx(burst, { x: CX, y: H - 6, seed: B.blvl });
    hk.snd("upgrade");
    hk.say(`🏰 Qal'a ${B.blvl}-daraja!`);
    return true;
  };
  B.receive = (kind, name) => {
    if (B.done) return;
    if (kind === "gob") { for (let k = 0; k < 6; k++) B.queue.push({ t: B.st + k * 0.45, type: "goblin", wv: -1, hw: B.waveNow() - 1 }); hk.say(`👺 ${name} 6 goblin yubordi!`); hk.snd("alarm"); }
    else if (kind === "ogre") { B.queue.push({ t: B.st, type: "ogre", wv: -1, hw: B.waveNow() - 1 }); hk.say(`👹 ${name} ogre yubordi!`); hk.snd("alarm"); }
    else if (kind === "gold") { B.gold += 50; hk.say(`🎁 ${name}dan +50💰`); hk.snd("coin"); }
    else if (kind === "fix") { B.hp = Math.min(B.max, B.hp + 5); hk.say(`🛠 ${name} qal'ani ta'mirladi`); hk.snd("upgrade"); puff(CX, H - 22, 12, ["#2ee59d", "#d8fff0"], 40, 0.7, -30); }
  };

  function spawn(type, wv, hw = wv) {
    const e = ENEMY[type], hp = e.hp * (1 + 0.28 * Math.max(0, Math.min(hw, 9))) * GROW ** Math.max(0, hw - 9);
    B.enemies.push({ type, wv, d: 0, hp, max: hp, slowF: 1, slowT: 0, id: ++B.eid, x: PTS[0][0], y: PTS[0][1], bob: R() * 6, hf: 0 });
    if (type === "boss") { hk.say("👑 Boss keldi!"); hk.snd("horn"); hk.shake(4); }
  }

  /** Qal'a to'pi: yo'lning (x, y) nuqtasiga otadi. O'q uchib borguncha dushman yurib ketadi — oldinroqqa mo'ljallash kerak. */
  B.gun = (x, y) => {
    if (B.gunT > 0 || B.done || B.st < 0) return false;
    B.gunT = GUN.rate;
    B.shots.push({ kind: "cann", big: true, sx: CX, sy: H - 40, ex: x, ey: y, t: 0, dur: GUN.dur, dmg: GUN.dmg(B.blvl), sp: GUN.splash, tr: 0 });
    puff(CX, H - 42, 8, ["#d8d8e0", "#9a9aa8", "#ffd23f"], 40, 0.4, -10);
    hk.snd("shoot", { vol: 0.6 });
    hk.shake(1.5);
    return true;
  };
  /** Barmoq ostidagi tangalarni yig'adi. */
  B.grab = (x, y, r = 15) => {
    let n = 0;
    for (const c of B.coins) if (!c.got && Math.hypot(c.x - x, c.y - y) < r) {
      c.got = 1e-6;
      n++;
      B.gold += c.v;
      B.streak = B.st - (B.grabT ?? -9) < 0.8 ? Math.min(14, B.streak + 1) : 0;
      B.grabT = B.st;
      hk.snd("coin", { vol: 0.5, pitch: 1 + B.streak * 0.05 });
      B.texts.push({ x: c.x, y: c.y - 4, s: `+${c.v}`, age: 0, big: c.v >= 15 });
    }
    return n;
  };
  function hurt(en, dmg) {
    en.hp -= dmg;
    en.hf = 0.08;
    if (en.hp > 0 || en.dead) return;
    en.dead = true;
    const e = ENEMY[en.type], big = e.r >= 6;
    if (hk.auto) B.gold += e.gold; // robot tangalarini o'zi oladi
    else for (let k = 0, n = Math.min(4, Math.ceil(e.gold / 6)); k < n; k++) { // tanga yerga tushadi — o'yinchi yig'adi
      B.coins.push({ x: Math.max(8, Math.min(W - 8, en.x + (R() - 0.5) * 8 * n)), y: Math.max(8, en.y + (R() - 0.5) * 6 * n), v: Math.floor(e.gold / n) + (k < e.gold % n ? 1 : 0), age: 0, got: 0 });
    }
    puff(en.x, en.y, big ? 18 : 9, [e.col, e.dark, "#ffffff"], big ? 70 : 50);
    B.rings.push({ x: en.x, y: en.y, max: e.r + 6, life: 0.22, t: 0.22, col: "255,255,255" });
    if (big) {
      hk.fx(boom, { x: en.x, y: en.y + 4, size: en.type === "boss" ? 0.32 : 0.14, seed: Math.floor(en.d) });
      hk.snd("smallboom", { vol: 0.7, pan: pan(en.x) });
      hk.shake(en.type === "boss" ? 7 : 2.5);
    } else hk.snd("pop", { vol: 0.35, pan: pan(en.x) });
  }

  function collapse() {
    B.collapsed = true;
    hk.fx(boom, { x: CX, y: H - 4, size: 0.45, seed: 99 });
    hk.fx(boom, { x: CX - 22, y: H - 14, size: 0.22, seed: 98 });
    hk.fx(boom, { x: CX + 22, y: H - 12, size: 0.22, seed: 97 });
    puff(CX, H - 20, 46, ["#8d93ab", "#5e6378", "#b9bfd6", "#ff8a2a", "#ffd23f"], 140, 1.3);
    B.rings.push({ x: CX, y: H - 16, max: 60, life: 0.5, t: 0.5, col: "255,210,63" });
    hk.snd("boom");
    hk.shake(12);
  }

  B.step = (st) => {
    B.st = st;
    if (B.horn < WAVES && st >= waveStart(B.horn)) {
      const k = B.horn++;
      hk.snd(k ? "wave" : "horn");
      hk.say(k === WAVES - 1 ? "🌊 Oxirgi to'lqin! 👑" : `🌊 ${k + 1}-to'lqin!`);
    }
    for (let i = B.queue.length - 1; i >= 0; i--) if (B.queue[i].t <= st) { const q = B.queue[i]; spawn(q.type, q.wv, q.hw ?? q.wv); B.queue.splice(i, 1); }

    for (const en of B.enemies) {
      const e = ENEMY[en.type];
      if ((en.slowT -= DT) <= 0) en.slowF = 1;
      en.hf -= DT;
      en.d += e.sp * en.slowF * DT;
      [en.x, en.y] = posAt(en.d);
      if (en.d >= LEN && !en.dead) {
        en.dead = en.reached = true;
        B.hp = Math.max(0, B.hp - e.dmg);
        B.flash = 0.35;
        puff(CX + (R() - 0.5) * 30, H - 24, 10, ["#ff8a2a", "#ffd23f", "#5e6378", "#b9bfd6"], 70, 0.5);
        hk.hit(e.dmg);
        if (B.hp > 0 && B.hp <= 5 && st - B.alarmT > 2.5) { B.alarmT = st; hk.snd("alarm"); hk.say("⚠️ Qal'a xavf ostida!"); }
      }
    }

    for (const tw of B.towers.values()) {
      const d = TOWER[tw.kind], L = tw.lvl - 1, x = tw.col * T + T / 2, y = tw.r * T + T / 2;
      tw.glow = Math.max(0, tw.glow - DT);
      if ((tw.cd -= DT) > 0) continue;
      let best = null;
      for (const en of B.enemies) if (!en.dead && Math.hypot(en.x - x, en.y - y) <= d.range[L] && (!best || en.d > best.d)) best = en;
      if (!best) continue;
      tw.cd = d.rate[L];
      tw.ang = Math.atan2(best.y - y, best.x - x);
      tw.kick = 0.12;
      shotSnd(tw.kind, x);
      if (tw.kind === "cann") {
        B.shots.push({ kind: "cann", sx: x, sy: y - 4, ex: best.x, ey: best.y, t: 0, dur: 0.55, dmg: d.dmg[L], sp: d.splash[L], tr: 0 });
        puff(x + Math.cos(tw.ang) * 9, y - 3 + Math.sin(tw.ang) * 9, 4, ["#d8d8e0", "#9a9aa8"], 25, 0.35, -10);
      } else B.shots.push({ kind: tw.kind, x, y: y - 6, tgt: best, dmg: d.dmg[L], slow: d.slow?.[L], v: tw.kind === "arch" ? 170 : 120 });
    }
    B.gunT = Math.max(0, B.gunT - DT);
    if (hk.auto && B.gunT <= 0 && B.enemies.length && (B.gunW = (B.gunW ?? 1) - DT) <= 0) { // robot ham qal'a to'pidan foydalanadi, lekin biroz shoshmasdan
      const en = B.enemies.reduce((a, b) => (b.d > a.d ? b : a)), [x, y] = posAt(en.d + ENEMY[en.type].sp * GUN.dur * (0.6 + R() * 0.8));
      B.gunW = 1.4;
      B.gun(x, y);
    }
    for (const c of B.coins) { c.age += DT; if (c.got) c.got += DT * 3.2; }
    filterIn(B.coins, (c) => c.got < 1 && c.age < COIN);
    for (const tw of B.towers.values()) tw.kick = Math.max(0, (tw.kick || 0) - DT);

    for (const s of B.shots) {
      if (s.kind === "cann") {
        s.t += DT;
        const u = Math.min(1, s.t / s.dur);
        s.x = s.sx + (s.ex - s.sx) * u;
        s.y = s.sy + (s.ey - s.sy) * u - Math.sin(u * Math.PI) * 18;
        if ((s.tr += DT) > 0.04) { s.tr = 0; B.puffs.push({ x: s.x, y: s.y, vx: 0, vy: -6, life: 0.3, col: "#9a9aa8", g: 0 }); }
        if (u >= 1) {
          s.gone = true;
          for (const en of B.enemies) if (!en.dead && Math.hypot(en.x - s.ex, en.y - s.ey) <= s.sp) hurt(en, s.dmg);
          hk.fx(boom, { x: s.ex, y: s.ey + 3, size: s.big ? 0.17 : 0.1, seed: Math.floor(s.ex * 7 + s.ey) });
          B.rings.push({ x: s.ex, y: s.ey, max: s.sp + 3, life: 0.3, t: 0.3, col: "255,210,63" });
          puff(s.ex, s.ey, 8, ["#8b6a3e", "#c9a36a", "#ff8a2a"], 60, 0.4);
          hk.snd("smallboom", { vol: 0.35, pan: pan(s.ex) });
          hk.shake(1.2);
        }
        continue;
      }
      const tx = s.tgt.x, ty = s.tgt.y, dx = tx - s.x, dy = ty - s.y, dist = Math.hypot(dx, dy);
      s.ang = Math.atan2(dy, dx);
      if (dist < 4) {
        s.gone = true;
        if (s.tgt.dead) continue;
        hurt(s.tgt, s.dmg);
        if (s.slow) { s.tgt.slowF = Math.min(s.tgt.slowF, s.slow); s.tgt.slowT = 1.6; puff(tx, ty, 4, ["#bff0ff", "#5fd3ff", "#ffffff"], 30, 0.35, 20); }
        else if (st - (B.sparkT ?? -9) > 0.3) { B.sparkT = st; hk.fx(spark, { x: tx, y: ty + 2, angle: s.ang, seed: Math.floor(st * 10) }); }
      } else {
        s.x += (dx / dist) * s.v * DT; s.y += (dy / dist) * s.v * DT;
        if (s.kind === "frost" && R() < 0.3) B.puffs.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.2, col: "#bff0ff", g: 0 });
      }
    }

    // qal'a yonmoqda: HP qancha kam bo'lsa, shuncha ko'p olov va tutun
    const hurtR = 1 - B.hp / B.max;
    if (!B.collapsed && hurtR > 0.5 && (B.fireT -= DT) <= 0) {
      B.fireT = 0.25 - hurtR * 0.18;
      const fx0 = CX + (R() < 0.5 ? -24 : 24) + (R() - 0.5) * 8;
      B.puffs.push({ x: fx0, y: H - 34, vx: (R() - 0.5) * 6, vy: -20, life: 0.6, col: R() < 0.5 ? "#ff8a2a" : "#ffd23f", g: -10 });
      B.puffs.push({ x: fx0, y: H - 38, vx: (R() - 0.5) * 8, vy: -14, life: 1.1, col: "#3a3a46", g: -6, big: true });
    }

    for (const p of B.puffs) { p.x += p.vx * DT; p.y += p.vy * DT; p.vy += p.g * DT; p.life -= DT; }
    for (const t of B.texts) { t.age += DT; t.y -= 16 * DT; }
    for (const r of B.rings) r.life -= DT;
    filterIn(B.enemies, (e) => !e.dead);
    filterIn(B.shots, (s) => !s.gone);
    filterIn(B.puffs, (p) => p.life > 0);
    if (B.puffs.length > 400) B.puffs.splice(0, B.puffs.length - 400);
    filterIn(B.texts, (t) => t.age < 0.9);
    filterIn(B.rings, (r) => r.life > 0);
    B.flash -= DT;

    // to'lqin tozalandimi?
    for (let k = 0; k < WAVES; k++) {
      if (B.clr[k] || st < waveStart(k) || B.queue.some((q) => q.wv === k) || B.enemies.some((e) => e.wv === k)) continue;
      B.clr[k] = true;
      B.cleared++;
      B.gold += 25 + 5 * k;
      hk.fx(burst, { x: CX, y: H - 10, seed: k + 1, palette: ["#08201a", "#0d3b2e", "#126b4f", "#1fa874", "#2ee59d", "#8ff5c8", "#d8fff0", "#ffffff"] });
      hk.say(`✨ ${k + 1}-to'lqin yengildi! +${25 + 5 * k}💰`);
      hk.snd("perfect", { vol: 0.6 });
    }
    if (B.hp <= 0) { collapse(); finish(B.cleared * 100); }
    else if (B.cleared === WAVES && !B.enemies.length && !B.queue.length) finish(100 * WAVES + B.hp);
    else if (st >= MAXT - 5) finish(B.cleared * 100 + (B.cleared === WAVES ? B.hp : 0)); // shortcut: raqib cheksiz dushman yuborsa ham vaqtida tugaydi
  };
  function finish(v) {
    if (B.done) return;
    B.done = true;
    hk.finish(v);
  }

  // robot "fikrlashi": oddiy ochko'z strategiya — avval yaxshi joylarga minora, keyin kuchaytirish
  B.think = (other, coop, name) => {
    if (B.st < 2 || B.done) return;
    if (B.hp <= 6 && B.gold >= 80 * B.blvl) return void B.castleUp();
    if (coop) {
      // sherik qal'asi xavfda — pul yig'ib, ta'mirga yuboradi (2 ta minoradan keyin)
      if (!other.done && other.hp <= other.max * 0.5 && B.towers.size >= 2) return void (B.pay(60, true) && other.receive("fix", name));
      if (!other.done && B.towers.size >= 5 && B.gold >= 120 && other.gold < 50 && B.pay(50, true)) return void other.receive("gold", name);
    } else if (B.towers.size >= 4 && B.gold >= 150 && R() < 0.35 && B.pay(40)) return void other.receive("gob", name);
    const n = B.towers.size;
    const kind = ["arch", "arch", "cann", "frost", "arch", "cann", "arch", "cann", "frost"][n % 9];
    const low = [...B.towers.values()].filter((t) => t.lvl < 3).sort((a, b) => a.lvl - b.lvl)[0];
    if ((n < 9 || !low) && (n < 4 || !low || low.lvl >= 2 || R() < 0.5)) {
      const s = SLOTS.find((s) => !B.towers.has(`${s.col},${s.r}`));
      if (s) B.build(s.col, s.r, kind);
    } else if (low) B.upgrade(low);
  };
  return B;
}

export function mount(el, ctx) {
  WAVES = ctx.len || 10;
  MAXT = 130 + 20 * WAVES;
  GROW = ctx.coop ? 1.14 : 1.25; // jamoada ikkala qal'a oxirigacha chidashi mumkin bo'lsin; duelda — kim uzoqroq chidaydi
  const R0 = rng(ctx.seed), me = ctx.me, other = 1 - me, coop = ctx.coop;
  const tpl = makeQueue(R0);
  const map = mapImage(R0);
  const oppName = () => ctx.names[other] || (ctx.bot ? "Robot" : coop ? "Sherik" : "Raqib");

  // ── DOM ──
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;gap:8px;padding:8px;touch-action:none;user-select:none";
  const box = document.createElement("div");
  box.style.cssText = "position:relative;flex:1 1 auto;min-height:0;max-width:100%;aspect-ratio:9/16;border-radius:14px;overflow:hidden;border:1px solid #ffffff14";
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
  const pop = document.createElement("div");
  pop.style.cssText = "position:absolute;display:none;flex-direction:column;gap:6px;padding:8px;background:#17171df2;border:1px solid #ffffff14;border-radius:12px;z-index:3;min-width:150px;max-width:calc(100% - 12px);box-shadow:0 8px 24px #0008;font:600 13px Manrope,sans-serif;color:#ededf2";
  box.append(hud, pop);
  const bar = document.createElement("div");
  bar.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;justify-content:center;max-width:100%";
  wrap.append(box, bar);
  el.append(wrap);
  const [tl, tr, center, bottom] = hud.children;
  bottom.style.cssText = "font-size:12px;padding:6px 8px;bottom:6px;left:6px;transform:none;text-align:left"; // yo'l oxiri va to'pni to'smasin
  for (const x of [tl, tr]) x.style.cssText = "font-size:12px;padding:6px 8px;white-space:nowrap"; // tor telefonda ikkalasi ustma-ust tushmasin
  tl.style.left = tr.style.right = "6px";

  const style = document.createElement("style");
  style.textContent = `.bd-btn{min-height:44px;padding:8px 12px;border:1px solid #ffffff14;border-radius:12px;background:#17171d;color:#ededf2;font:700 13px Manrope,sans-serif;cursor:pointer;transition:transform .1s,opacity .15s;text-align:left;display:flex;justify-content:space-between;gap:10px;align-items:center}
.bd-btn:active{transform:scale(.95)}.bd-btn:disabled{opacity:.4;cursor:default}.bd-btn b{color:#ffb020;font-weight:800}`;
  wrap.append(style);
  const button = (parent, label, cost, fn) => {
    const b = document.createElement("button");
    b.className = "bd-btn";
    b.innerHTML = `<span>${label}</span>${cost != null ? `<b>${cost}💰</b>` : ""}`;
    b.onpointerdown = (e) => e.stopPropagation();
    b.onclick = (e) => { e.stopPropagation(); sfx("click"); fn(); };
    b.cost = cost;
    parent.append(b);
    return b;
  };

  // pixelfx effektlari
  const frame = createFrame(W, H), img = new ImageData(W, H), fxs = [];
  const fx = (mod, o) => { fxs.push(createFx(mod, o)); if (fxs.length > 14) fxs.shift(); };

  // ── holat ──
  let over = false, doneAt = 0, st = -99, sel = null, sentTimeout = false, msg = "", msgT = 0, shake = 0, watching = false, botThink = 0;
  const say = (t) => { msg = t; msgT = 2.2; };
  const mine = makeBoard(tpl, ctx.seed ^ 0x51ed, {
    fx, say, snd: sfx,
    shake: (a) => (shake = Math.max(shake, a)),
    hit: (dmg) => { sfx("hurt", { vol: 0.5 + 0.1 * dmg }); shake = Math.max(shake, 2 + dmg); navigator.vibrate?.(60); },
    finish: (v) => { doneAt = performance.now(); sel = null; pop.style.display = "none"; ctx.finish(v); },
  });
  // robot taxtasi: o'zi jim, faqat uni kuzatayotganda ovoz va effektlari chiqadi
  const bot = ctx.bot ? makeBoard(tpl, ctx.seed ^ 0xb07, {
    fx: (m, o) => watching && fx(m, o),
    snd: (n, o = {}) => watching && sfx(n, { ...o, vol: (o.vol ?? 1) * 0.7 }),
    shake: (a) => watching && (shake = Math.max(shake, a)),
    hit: () => watching && sfx("hurt", { vol: 0.4 }),
    say() {},
    auto: true,
    finish: (v) => ctx.finishBot?.(v),
  }) : null;
  const myEv = [], seen = new Set();
  const opp = { hp: null, w: 0, g: 0, mx: 20, tw: [], en: [], at: 0, pos: new Map(), sh: [], boom: [], cd: {} };

  // ── tugmalar ──
  const actions = [];
  actions.push(button(bar, "🏰 Kuchaytirish", 80, () => mine.castleUp()));
  const send = (kind, cost, text) => () => {
    if (!mine.pay(cost, coop)) return;
    say(text);
    sfx("whoosh", { vol: 0.6 });
    if (bot) bot.receive(kind, ctx.names[me] || "Siz");
    else myEv.push([myEv.length + 1, kind]);
  };
  if (coop) {
    actions.push(button(bar, "🎁 Sherikka 50💰", 50, send("gold", 50, "🎁 Oltin yuborildi")));
    actions.push(button(bar, "🛠 Ta'mir +5", 60, send("fix", 60, "🛠 Sherik qal'asi ta'mirlandi")));
  } else {
    actions.push(button(bar, "👺 +6 goblin", 40, send("gob", 40, "👺 Goblinlar yo'lda!")));
    actions.push(button(bar, "👹 Ogre", 90, send("ogre", 90, "👹 Ogre yuborildi!")));
  }

  // ── minora menyusi ──
  function openMenu(col, r) {
    const key = `${col},${r}`, tw = mine.towers.get(key);
    pop.innerHTML = "";
    if (tw) {
      const d = TOWER[tw.kind];
      pop.insertAdjacentHTML("beforeend", `<div style="padding:2px 4px;color:#8b8b98">${d.icon} ${d.name} · ${tw.lvl}-daraja</div>`);
      if (tw.lvl < 3) button(pop, "⬆️ Kuchaytirish", d.up[tw.lvl - 1], () => { if (mine.upgrade(tw)) close(); });
      button(pop, `💲 Sotish +${Math.floor(tw.spent * 0.6)}`, null, () => { mine.sell(key); close(); });
    } else {
      for (const [kind, d] of Object.entries(TOWER))
        button(pop, `${d.icon} ${d.name}`, d.cost, () => { if (mine.build(col, r, kind)) close(); });
    }
    sel = { col, r };
    pop.style.display = "flex";
    // menyu doim taxta ichida qolsin (chetdagi kataklarda ham)
    const bw = box.clientWidth, bh = box.clientHeight, pw = pop.offsetWidth, ph = pop.offsetHeight, cell = bw / COLS;
    const cx = (col + 0.5) * cell, cy = ((r + 0.5) / ROWS) * bh;
    let left = cx + cell * 0.7;
    if (left + pw > bw - 6) left = cx - cell * 0.7 - pw;
    pop.style.left = `${Math.max(6, Math.min(bw - pw - 6, left))}px`;
    pop.style.top = `${Math.max(6, Math.min(bh - ph - 6, cy - ph / 2))}px`;
    pop.animate([{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, transform: "none" }], { duration: 140, easing: "ease-out" });
  }
  const close = () => { sel = null; pop.style.display = "none"; };
  const spot = (e) => { const b = box.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H]; };
  let sweep = null, mark = null; // sweep — tanga yig'ayotgan barmoq, mark — to'p nishoni
  box.onpointermove = (e) => { if (sweep === e.pointerId && !mine.done) mine.grab(...spot(e)); };
  box.onpointerup = box.onpointercancel = (e) => { if (sweep === e.pointerId) sweep = null; };
  box.onpointerdown = (e) => {
    if (mine.done || st < -3) return;
    const [x, y] = spot(e), col = Math.floor(x / T), r = Math.floor(y / T);
    sweep = e.pointerId;
    try { box.setPointerCapture(e.pointerId); } catch { /* sun'iy hodisa */ }
    if (mine.grab(x, y)) return;
    if (!sel && PATH.has(`${col},${r}`) && r < 14) { // yo'lga bosildi — qal'a to'pi o'sha yerga otadi
      if (mine.gun(x, y)) mark = { x, y, t: 0 }; else sfx("click", { pitch: 0.6, vol: 0.5 });
      return;
    }
    if (sel || col < 0 || col >= COLS || r < 0 || r >= ROWS || blocked(col, r)) return close();
    sfx("click");
    openMenu(col, r);
  };

  // ── chizish ──
  function drawTower(tw, now) {
    const x = tw.col * T, y = tw.r * T, lc = LVL_COL[tw.lvl - 1], px = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
    if (tw.glow > 0) { g.fillStyle = `rgba(255,210,63,${tw.glow * 0.45})`; g.beginPath(); g.arc(x + 10, y + 10, 13, 0, Math.PI * 2); g.fill(); }
    const age = now - (tw.born ?? -9);
    g.save();
    if (age >= 0 && age < 0.35) { const s = 1 + Math.sin((age / 0.35) * Math.PI) * 0.3; g.translate(x + 10, y + 19); g.scale(2 - s, s); g.translate(-x - 10, -y - 19); }
    px(3, 8, 14, 11, "#6f7488"); px(3, 8, 14, 2, "#9aa0b8"); px(3, 17, 14, 2, "#4a4e60");
    if (tw.kind === "arch") { px(4, 2, 12, 7, "#7a4b2a"); px(4, 2, 12, 2, "#a8703f"); px(9, -2 - tw.lvl, 1, 4 + tw.lvl, "#3a2a1e"); px(10, -2 - tw.lvl, 4, 3, lc); }
    else if (tw.kind === "frost") { px(7, 1, 6, 8, "#5fd3ff"); px(8, -2, 4, 3, "#bff0ff"); px(9, 0, 2, 9, "#e8fbff"); px(6, 4, 8, 2, lc === LVL_COL[0] ? "#3aa9d8" : lc); }
    else {
      const k = (tw.kick || 0) * 16; // otganda stvol orqaga tepadi
      g.save(); g.translate(x + 10, y + 7); g.rotate(tw.ang); g.fillStyle = "#2a2a34"; g.fillRect(-k, -2, 8 + tw.lvl, 4); g.restore();
      px(5, 3, 10, 7, "#3c3c48"); px(5, 3, 10, 2, lc);
    }
    for (let k = 0; k < tw.lvl; k++) px(5 + k * 4, 16, 2, 2, lc);
    g.restore();
  }
  function drawEnemy(en, now) {
    const e = ENEMY[en.type], ph = Math.sin(now * 12 + en.bob), bob = Math.abs(ph) * 1.2;
    const x = Math.round(en.x), y = Math.round(en.y - bob), gy = Math.round(en.y);
    g.fillStyle = "#00000040"; g.fillRect(x - e.r, gy + e.r - 1, e.r * 2, 2);
    g.fillStyle = e.dark; // yurish: oyoqlar navbat bilan
    g.fillRect(x - 3, gy + e.r - 2 - (ph > 0 ? 1 : 0), 2, 2);
    g.fillRect(x + 1, gy + e.r - 2 - (ph > 0 ? 0 : 1), 2, 2);
    g.beginPath(); g.arc(x, y, e.r + 1, 0, Math.PI * 2); g.fill();
    g.fillStyle = en.hf > 0 ? "#ffffff" : en.slowF < 1 ? "#9fe6ff" : e.col;
    g.beginPath(); g.arc(x, y, e.r, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff"; g.fillRect(x - 2, y - 2, 1, 1); g.fillRect(x + 1, y - 2, 1, 1);
    if (en.type === "ogre" || en.type === "boss") { g.fillRect(x - 3, y + 2, 1, 2); g.fillRect(x + 2, y + 2, 1, 2); }
    if (en.type === "boss") { g.fillStyle = "#ffd23f"; g.fillRect(x - 4, y - e.r - 2, 9, 2); for (const cx of [-4, 0, 4]) g.fillRect(x + cx, y - e.r - 4, 1, 2); }
    if (en.slowF < 1) { g.fillStyle = "#e8fbff"; g.fillRect(x + e.r - 1, y - e.r + 1, 1, 1); g.fillRect(x - e.r + 1, y + 1, 1, 1); }
    if (en.hp < en.max) {
      const bw = e.r >= 8 ? 18 : 10;
      g.fillStyle = "#000a"; g.fillRect(x - bw / 2, y - e.r - 5, bw, 2);
      g.fillStyle = en.hp / en.max < 0.35 ? "#ff5470" : "#2ee59d"; g.fillRect(x - bw / 2, y - e.r - 5, Math.ceil((bw * Math.max(0, en.hp)) / en.max), 2);
    }
  }
  function drawCastle(hp, max, collapsed) {
    const rr = hp / max, by = H - 2;
    g.fillStyle = "#1a1422";
    if (collapsed) { // xaroba
      g.fillStyle = "#2a2a34"; g.fillRect(CX - 31, by - 40, 62, 40);
      for (let k = 0; k < 14; k++) { g.fillStyle = k % 2 ? "#5e6378" : "#8d93ab"; g.fillRect(CX - 30 + ((k * 37) % 58), by - 4 - ((k * 13) % 14), 4 + (k % 3), 3); }
      return;
    }
    const crack = (pts) => { for (const [a, b] of pts) g.fillRect(CX + a, by + b, 1, 1); };
    if (rr < 0.7) crack([[-20, -18], [-19, -17], [-19, -16], [-18, -15], [-18, -14], [10, -12], [11, -11], [11, -10], [12, -9]]);
    if (rr < 0.4) crack([[22, -30], [23, -29], [22, -28], [23, -27], [-26, -31], [-25, -30], [-25, -29], [-24, -28], [2, -24], [3, -23], [3, -22]]);
  }
  function drawBoard(B, isMine) {
    g.drawImage(map, 0, 0);
    drawCastle(B.hp, B.max, B.collapsed);
    if (B.flash > 0) { g.fillStyle = `rgba(255,84,112,${Math.min(0.4, B.flash)})`; g.fillRect(0, H - 60, W, 60); }
    if (isMine && sel) {
      const tw = B.towers.get(`${sel.col},${sel.r}`);
      g.fillStyle = "#ffffff30";
      g.fillRect(sel.col * T, sel.r * T, T, T);
      if (tw) {
        g.strokeStyle = "#ffffffaa"; g.setLineDash([2, 2]); g.beginPath();
        g.arc(tw.col * T + T / 2, tw.r * T + T / 2, TOWER[tw.kind].range[tw.lvl - 1], 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      }
    }
    for (const tw of B.towers.values()) drawTower(tw, B.st);
    for (const en of B.enemies) drawEnemy(en, B.st);
    { // qal'a to'pi va uning o'qlanishi
      const k = 1 - B.gunT / GUN.rate, a = mark && isMine ? Math.atan2(mark.y - (H - 40), mark.x - CX) : -Math.PI / 2;
      g.save(); g.translate(CX, H - 38); g.rotate(a); g.fillStyle = "#1c1c24"; g.fillRect(-3 - (k < 0.15 ? 3 : 0), -3, 14, 6); g.fillStyle = "#4a4a58"; g.fillRect(7, -4, 3, 8); g.restore();
      g.fillStyle = "#3c3c48"; g.beginPath(); g.arc(CX, H - 37, 5, 0, 7); g.fill();
      if (k < 1) { g.fillStyle = "#000a"; g.fillRect(CX - 9, H - 30, 18, 3); g.fillStyle = "#ffb02e"; g.fillRect(CX - 9, H - 30, Math.round(18 * k), 3); }
      if (isMine && mark && (mark.t += 1 / 60) < GUN.dur + 0.1) { const s = 5 + Math.sin(mark.t * 20) * 1.5; g.strokeStyle = "#ff5470"; g.lineWidth = 1.5; g.beginPath(); g.arc(mark.x, mark.y, s + 3, 0, 7); g.moveTo(mark.x - s - 5, mark.y); g.lineTo(mark.x + s + 5, mark.y); g.moveTo(mark.x, mark.y - s - 5); g.lineTo(mark.x, mark.y + s + 5); g.stroke(); }
    }
    for (const c of B.coins) {
      const k = c.got, up = Math.max(0, 1 - c.age * 3), x = c.x + (14 - c.x) * k * k, y = c.y + (10 - c.y) * k * k - Math.sin(up * Math.PI) * 9; // sakrab tushadi, olinsa — hamyonga uchadi
      if (!k && c.age > COIN - 2 && Math.floor(c.age * 8) % 2) continue;
      const w = Math.abs(Math.cos(c.age * 5 + c.x)) * 3 + 1;
      g.fillStyle = "#00000050"; g.fillRect(Math.round(x) - 3, Math.round(y) + 4, 6, 1);
      g.fillStyle = "#b07a00"; g.beginPath(); g.ellipse(x, y, w + 1, 4.6, 0, 0, 7); g.fill();
      g.fillStyle = "#ffd23f"; g.beginPath(); g.ellipse(x, y, w, 3.6, 0, 0, 7); g.fill();
      g.fillStyle = "#fff6c8"; g.fillRect(Math.round(x - w / 2), Math.round(y) - 2, 1, 2);
    }
    for (const s of B.shots) {
      if (s.kind === "cann") { const u = s.t / s.dur; g.fillStyle = "#00000040"; g.fillRect(Math.round(s.sx + (s.ex - s.sx) * u), Math.round(s.sy + (s.ey - s.sy) * u) + 2, 3, 1); g.fillStyle = "#1c1c24"; if (s.big) { g.beginPath(); g.arc(s.x, s.y, 3.4, 0, 7); g.fill(); } else g.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 3, 3); }
      else if (s.kind === "arch") { g.strokeStyle = "#f3e1b5"; g.lineWidth = 1; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - Math.cos(s.ang) * 5, s.y - Math.sin(s.ang) * 5); g.stroke(); }
      else { g.fillStyle = "#bff0ff"; g.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 2, 2); }
    }
    for (const r of B.rings) {
      const u = 1 - r.life / r.t;
      g.strokeStyle = `rgba(${r.col},${r.life / r.t})`; g.lineWidth = 1.5;
      g.beginPath(); g.arc(r.x, r.y, 1 + r.max * u, 0, Math.PI * 2); g.stroke();
    }
    for (const p of B.puffs) {
      g.globalAlpha = Math.min(1, p.life * 3);
      g.fillStyle = p.col;
      g.fillRect(Math.round(p.x), Math.round(p.y), p.big ? 2 : 1, p.big ? 2 : 1);
    }
    g.globalAlpha = 1;
    g.textAlign = "center";
    for (const t of B.texts) {
      g.font = `bold ${t.big ? 10 : 8}px monospace`;
      g.fillStyle = "#1a1422"; g.fillText(t.s, t.x + 1, t.y + 1);
      g.fillStyle = "#ffd23f"; g.fillText(t.s, t.x, t.y);
    }
  }
  // onlayn kuzatish: raqib/sherik taxtasi (rt'dagi surat; dushmanlar oraliqda tezligi bo'yicha suriladi)
  function drawSpectate() {
    g.drawImage(map, 0, 0);
    drawCastle(Math.max(0, opp.hp ?? 1), opp.mx || 20, opp.hp === 0);
    for (const [i, k, lvl] of opp.tw) drawTower({ col: i % COLS, r: Math.floor(i / COLS), kind: KINDS[k], lvl, ang: -Math.PI / 2 }, st);
    const now = performance.now(), dt = Math.min(0.1, (now - (opp.last || now)) / 1000), age = Math.min(3, (now - opp.at) / 1000);
    opp.last = now;
    // har bir dushman o'z tezligida bir tekis yuradi, yangi xabar kelganda joyi sakramaydi — asta to'g'rilanadi
    const live = new Map();
    for (const [d, k, hp, slow, id] of opp.en) {
      const type = TYPES[k], sp = ENEMY[type].sp * (slow ? 0.5 : 1), to = d + sp * age, was = opp.pos.get(id);
      const dd = Math.min(LEN, was ? was.d + Math.max(0, sp * dt + (to - was.d - sp * dt) * Math.min(1, dt * 3)) : to);
      const [x, y] = posAt(dd), e = { d: dd, type, x, y, hp, max: 100, slowF: slow ? 0.5 : 1, bob: id, hf: 0 };
      live.set(id, e);
      drawEnemy(e, st);
    }
    for (const [id, e] of opp.pos) if (!live.has(id)) opp.boom.push({ x: e.x, y: e.y, t: 0 }); // o'ldirildi
    opp.pos = live;
    // minoralar o'qi: faqat ko'rinish uchun, eng oldindagi dushmanga
    for (const [i, k, lvl] of opp.tw) {
      const D = TOWER[KINDS[k]], tx = (i % COLS) * T + T / 2, ty = Math.floor(i / COLS) * T + T / 2 - 6;
      if ((opp.cd[i] = (opp.cd[i] ?? 0) - dt) > 0) continue;
      const tgt = [...live.values()].filter((e) => Math.hypot(e.x - tx, e.y - ty) < D.range[lvl - 1] + 6).sort((a, b) => b.d - a.d)[0];
      if (!tgt) continue;
      opp.cd[i] = D.rate[lvl - 1];
      opp.sh.push({ x: tx, y: ty, tgt, t: 0, col: ["#f3e1b5", "#1c1c24", "#bff0ff"][k] ?? "#fff" });
    }
    for (const s of opp.sh) {
      s.t += dt / 0.22;
      g.fillStyle = s.col;
      g.fillRect(Math.round(s.x + (s.tgt.x - s.x) * s.t) - 1, Math.round(s.y + (s.tgt.y - s.y) * s.t) - 1, 3, 3);
    }
    filterIn(opp.sh, (s) => s.t < 1);
    for (const b of opp.boom) {
      b.t += dt * 3;
      g.strokeStyle = `rgba(255,210,63,${Math.max(0, 1 - b.t)})`;
      g.beginPath(); g.arc(b.x, b.y, 2 + b.t * 9, 0, Math.PI * 2); g.stroke();
    }
    filterIn(opp.boom, (b) => b.t < 1);
  }
  function drawFx() {
    clearFrame(frame);
    for (const f of fxs) f.draw(frame);
    composite(frame, img.data, null);
    fg.putImageData(img, 0, 0);
  }

  // ── asosiy sikl (qat'iy qadam: har qanday fps'da bir xil) ──
  let raf = 0, last = performance.now(), lastCount = "", lastHud = "";
  function loop(nowMs) {
    raf = requestAnimationFrame(loop);
    const dt = Math.max(0, Math.min(0.1, (nowMs - last) / 1000));
    last = nowMs;
    const t = ctx.now() - ctx.t0;
    if (st < -98) st = Math.min(t, 0);
    if (!over && (!mine.done || (bot && !bot.done))) {
      for (let n = 0; st + DT <= t && n < 600; n++) {
        st += DT;
        if (!mine.done) mine.step(st);
        if (bot && !bot.done) {
          bot.step(st);
          if (st - botThink >= 1.5) { botThink = st; bot.think(mine, coop, oppName()); }
        }
      }
    } else st = Math.max(st, t);
    if (mine.done && !over && !sentTimeout && ctx.now() > ctx.t0 + MAXT) { sentTimeout = true; ctx.timeout(); }
    for (const f of fxs) f.update(dt);
    for (let i = fxs.length - 1; i >= 0; i--) {
      if (fxs[i].meta === boom.meta && fxs[i].t > 1.2) fxs[i].stop();
      if (fxs[i].done()) fxs.splice(i, 1);
    }
    msgT -= dt;
    const wasWatching = watching;
    watching = mine.done && !over && performance.now() - doneAt > 2500 && (bot ? !bot.done : !!opp.at);
    if (watching !== wasWatching) fxs.length = 0; // boshqa taxtaga o'tganda eski portlashlar qolmasin
    if (bot) Object.assign(opp, { hp: bot.hp, w: bot.waveNow(), g: bot.gold, mx: bot.max });
    if (watching) bot ? drawBoard(bot, false) : drawSpectate();
    else drawBoard(mine, true);
    drawFx();

    // silkinish
    shake = Math.max(0, shake - dt * 22);
    box.style.transform = shake > 0.3 ? `translate(${((Math.random() - 0.5) * shake).toFixed(1)}px,${((Math.random() - 0.5) * shake).toFixed(1)}px)` : "";

    const w = mine.waveNow(), next = w < WAVES ? Math.ceil(waveStart(w) - st) : 0;
    const who = oppName().replace(/^(.{9}).{2,}$/, "$1…"); // uzun ism chap yozuvga urilmasin
    const hudTxt = watching
      ? `${who}: ❤️ ${opp.hp}/${opp.mx}  💰 ${opp.g}|🌊 ${opp.w}/${WAVES}|👀 ${coop ? "Sherigingizni" : "Raqibni"} kuzatyapsiz\nNatijani kutamiz...`
      : `❤️ ${mine.hp}/${mine.max}  💰 ${mine.gold}|${who}: ${opp.hp == null ? "…" : `❤️ ${opp.hp} · 🌊 ${opp.w}`}|🌊 ${w}/${WAVES}${w < WAVES && st >= 0 && !mine.done ? `\n⏱ ${next}s` : ""}`;
    if (hudTxt !== lastHud) { [tl.textContent, tr.textContent, bottom.textContent] = hudTxt.split("|"); lastHud = hudTxt; }
    actions[0].querySelector("b").textContent = `${80 * mine.blvl}💰`;
    actions[0].cost = 80 * mine.blvl;
    for (const b of [...actions, ...pop.querySelectorAll(".bd-btn")]) b.disabled = b.cost != null && (mine.gold < b.cost || st < 0 || (mine.done && !(coop && b !== actions[0])));

    const count = over ? "" : t < -3 ? "Tayyorlaning..." : t < 0 ? String(Math.ceil(-t)) : t < 1 ? "GO!"
      : mine.done && !watching ? `${mine.hp > 0 ? "🏆 Qal'a omon qoldi!" : "💥 Qal'a qulab tushdi"}\nNatijani kutamiz...` : msgT > 0 ? msg : t < waveStart(0) ? "👆 Yo'lni bosing — to'p otadi\n💰 Tangalarni barmoq bilan yig'ing" : "";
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
    /** Sinov va video uchun: tangalar va dushmanlarning yaqin kelajakdagi joyi. */
    get debug() { return { coins: mine.coins.filter((c) => !c.got), next: mine.enemies.map((e) => posAt(e.d + ENEMY[e.type].sp * e.slowF * GUN.dur)), ready: mine.gunT <= 0, st, bot }; },
    get rt() {
      // taxta surati — raqib/sherik o'yin tugagach shu orqali kuzatadi
      const tw = [...mine.towers.values()].map((t) => [t.col + t.r * COLS, KINDS.indexOf(t.kind), t.lvl]);
      const en = mine.enemies.slice(0, 50).map((e) => [Math.round(e.d), TYPES.indexOf(e.type), Math.round((100 * e.hp) / e.max), e.slowF < 1 ? 1 : 0, e.id]);
      return { hp: mine.hp, mx: mine.max, w: mine.waveNow(), g: mine.gold, ev: myEv.slice(-60), tw, en };
    },
    update(s) {
      over = !!s.over;
      if (ctx.bot) return; // mashqda raqib — mahalliy robot
      const r = s.rt?.[other];
      if (!r) return;
      Object.assign(opp, { hp: r.hp, w: r.w, g: r.g ?? 0, mx: r.mx ?? 20, at: performance.now() });
      if (Array.isArray(r.tw)) opp.tw = r.tw.filter((t) => Array.isArray(t) && KINDS[t[1]] && t[2] >= 1 && t[2] <= 3);
      if (Array.isArray(r.en)) opp.en = r.en.filter((e) => Array.isArray(e) && TYPES[e[1]] && Number.isFinite(e[0]));
      for (const [id, kind] of r.ev || []) {
        if (seen.has(id)) continue;
        seen.add(id);
        mine.receive(kind, oppName());
      }
    },
    destroy() {
      cancelAnimationFrame(raf);
      el.innerHTML = "";
    },
  };
}
