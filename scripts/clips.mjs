// Tushuntirish videolarini qayta yozish:  py scripts/dev.py  ishlab turganda →  node scripts/clips.mjs [kalit,kalit]  (N=4 — 2D va klassiklar uchun birdan to'rttadan)
// Haqiqiy o'yin yashirin Chrome'da avtomat o'yinchi bilan o'ynaladi, kadrlar ffmpeg orqali public/video/<kalit>.mp4 bo'ladi.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { once } from "node:events";
import { chrome } from "./chrome.mjs";

const TALL = { xo: 520, c4: 500, memvs: 560, boss: 630 }; // taxta to'liq ko'rinsin
const URL0 = "http://localhost:8000", W = 360, H = 480, FPS = 24;
const pilots = readFileSync(new URL("./pilots.js", import.meta.url), "utf8");
const out = new URL("../public/video/", import.meta.url);
mkdirSync(out, { recursive: true });

// pre — yozishdan oldin necha soniya o'ynaladi, len — video uzunligi, real — haqiqiy vaqtda yozish (og'ir sahnada kadrma-kadr olish qotib qoladi), fast — necha barobar tezlatib ko'rsatish
const LIVE = {
  pizza: { pre: 0, len: 18, seed: 7, w: 400, h: 640, real: true },
  // birinchi (eng oson) buyurtma tashlab yuboriladi: videoda hamma bosqich ko'rinsin
  burger: { pre: 0, len: 18, fast: 1.45, seed: 7, w: 400, h: 640, real: true, craft: "burgerchi" },
  osh: { pre: 0, len: 19, fast: 2.5, seed: 7, w: 400, h: 640, real: true, craft: "oshpaz" },
  magazin: { pre: 7, len: 18, fast: 1.45, seed: 7, w: 400, h: 640, real: true, craft: "kassir" },
  hotel: { pre: 0, len: 18, fast: 1.45, seed: 7, w: 400, h: 640, real: true, craft: "bekach" },
  kabob: { pre: 0, len: 18, fast: 1.35, seed: 7, w: 400, h: 640, real: true, craft: "kabobpaz" }, moyka: { pre: 0, len: 17, seed: 7, w: 400, h: 640, real: true, craft: "moykachi" }, kulol: { pre: 0, len: 19, fast: 1.55, seed: 12, w: 400, h: 640, real: true, craft: "kulolpaz" },
  hoop: { pre: 5, len: 10, seed: 7 }, zombi: { pre: 22, len: 10, seed: 11 }, plane: { pre: 5, len: 10, seed: 11 }, snake: { pre: 6, len: 10, seed: 5 },
  slice: { pre: 14, len: 10, seed: 11 }, hop: { pre: 3, len: 10, seed: 11 }, race: { pre: 1, len: 11, seed: 7, w: 390, h: 640, touch: true }, tank: { pre: 0, len: 12, seed: 7 },
  tankco: { file: "tank", coop: true, pre: 6, len: 11, seed: 7 }, stack: { pre: 2, len: 10, seed: 7 }, run: { file: "runner", pre: 2, len: 11, seed: 5, w: 640, h: 360 },
  space: { pre: 6, len: 10, seed: 7 }, base: { pre: 24, len: 14, seed: 7, w: 390, h: 740 },
};
const CLASSIC = { xo: 11, c4: 13, rps: 11, dice: 12, nim: 12, quiz: 11, math: 11, duel: 12, boss: 14, memvs: 12 };

function encoder(key) {
  const p = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", FPS, "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p", "-movflags", "+faststart", decodeURIComponent(new URL(`${key}.mp4`, out).pathname.replace(/^\/(\w:)/, "$1"))], { stdio: ["pipe", "inherit", "inherit"] });
  return { async add(b) { if (!p.stdin.write(b)) await once(p.stdin, "drain"); }, async end() { p.stdin.end(); await once(p, "close"); } };
}

async function record(p, key, len, each) {
  const enc = encoder(key);
  for (let i = 0; i < len * FPS; i++) {
    await p.tick(1000 / FPS);
    if (each && i % 6 === 0) await each(i);
    await enc.add(await p.shot(90));
  }
  await enc.end();
}

async function film(p, key, len, fast = 1) {
  const got = [];
  p.on("Page.screencastFrame", (m) => { got.push([m.metadata.timestamp, m.data]); p.s("Page.screencastFrameAck", { sessionId: m.sessionId }); });
  await p.s("Page.startScreencast", { format: "jpeg", quality: 90 });
  await new Promise((r) => setTimeout(r, len * fast * 1000 + 300));
  await p.s("Page.stopScreencast");
  const enc = encoder(key);
  for (let i = 0, j = 0; i < len * FPS; i++) { while (got[j + 1]?.[0] <= got[0][0] + (i / FPS) * fast) j++; await enc.add(Buffer.from(got[j][1], "base64")); }
  await enc.end();
}

async function live(c, key) {
  const o = LIVE[key], file = o.file || key, p = await c.page(o.w || W, o.h || H, URL0);
  if (o.touch) await p.s("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 }); // telefondagi rul ko'rinsin
  await p.eval((o.real ? pilots.replace(/^window\.(request|cancel)AnimationFrame.*$/gm, "") : pilots) + `document.body.innerHTML='<div id="L" style="position:fixed;inset:0"></div>'; finger(); window.COOP=${!!o.coop}; window.SPOTS=[[3,4,0],[5,7,0]];
    const m = await import('/${file}.js'); window.T0 = Date.now()/1000 + 5;
    window.M = m.mount(L, { seed: ${o.seed}, t0: T0, me: 0, names: ['Siz','Raqib'], bot: true, coop: ${!!o.coop}, target: 200, now: () => Date.now()/1000, finish(){}, finishBot(){}, timeout(){} });
    '${o.craft || ""}' ? (M.debug.game.C.queue.shift(), window['${o.craft}'](M, { pace: 0.6, gap: 60 })) : '${file}' === 'hoop' ? hoops(M) : '${file}' === 'hop' ? hoops(M, 1, 250, 0.72) : '${file}' === 'pizza' ? (M.debug.game.state.gear.T = 3.6, pizzaiolo(M, { pace: 0.6, gap: 60 })) : M.debug?.game ? pilot('${file}', M, 0.8) : drive('${file}', M);`);
  if (key === "kulol") await p.eval(`setInterval(() => M.debug.game.kiln.forEach((q) => q && (q.bake += 0.011)), 30);`); // xumdon videoda tezroq pishiradi
  if (o.craft || ["pizza", "hoop", "zombi", "plane", "race", "tank", "stack"].includes(file)) { // 3D sahna haqiqiy vaqtda tayyor bo'lib olsin
    await new Promise((r) => setTimeout(r, 3500));
    await p.shot();
  }
  while (await p.eval(`return Date.now() / 1000 < window.T0 + ${o.pre}`)) await (o.real ? new Promise((r) => setTimeout(r, 100)) : p.tick(250));
  await (o.real ? film(p, key, o.len, o.fast) : record(p, key, o.len));
  return p.errors;
}

/** Klassik o'yin: chapdagi o'yinchi — sahifadagi haqiqiy taxta, raqib — shu yerdan API orqali yuradi. */
async function classic(c, key) {
  const p = await c.page(W, TALL[key] || H, URL0), vsid = "clip" + Math.random().toString(16).slice(2).padEnd(20, "0"), src = readFileSync(new URL("../api/_games.py", import.meta.url), "utf8");
  const api = (op, b = {}) => fetch(`${URL0}/api/room`, { method: "POST", body: JSON.stringify({ op, sid: vsid, name: "Raqib", room, ...b }) }).then((r) => r.json());
  let room = await p.eval(`localStorage.name = "Siz"; localStorage.noIntro = '["${key}"]'; const r = await fetch('/api/room', { method:'POST', body: JSON.stringify({ op:'create', game:'${key}', sid: sessionStorage.sid, name:'Siz' }) }).then(r=>r.json()); return r.room`);
  await p.s("Page.navigate", { url: `${URL0}/?room=${room}` });
  await new Promise((r) => setTimeout(r, 1500));
  await p.eval(pilots + `finger(); document.head.insertAdjacentHTML('beforeend', '<style>.bar,#chat,#lobby{display:none!important}#room{padding:6px!important}#toast{display:none}#stage{padding:0!important}</style>');`);
  await api("join", { data: `j:${key}` });
  for (let i = 0; i < 8; i++) await p.tick(250);
  const script = { xo: ["11", "01", "00", "02", "22"], c4: ["c3", "c2", "c3", "c2", "c3", "c5", "c3"], rps: ["r", "s", "p", "r", "s", "p"] }[key] || [], seen = {};
  let busy = 0, acted = "", oppAt = 0, frame = 0;
  const flat = (d) => +d[0] * 3 + +d[1];
  const step = async (i) => {
    frame = i;
    if (busy) return;
    const s = await api("state"), u = s.ui, mark = JSON.stringify([s.v, s.turn]);
    if (!u || s.over) return;
    if (key.startsWith("mem")) for (const k of [...u.open, ...(u.pair?.c || [])]) seen[k] = u.cards[k] ?? u.pair?.e[u.pair.c.indexOf(k)];
    const myTurn = await p.eval(`return document.querySelector('#table').dataset.turn === 'me'`);
    const both = ["rps", "dice"].includes(key), quiz = ["quiz", "math"].includes(key);
    const act = (code) => p.eval(`(async()=>{${code}})(); return 1`);
    if (quiz) {
      if (acted === `${u.n}` || !u.opts?.length || !(await p.eval(`return !!document.querySelector('.opt2:not(:disabled)')`))) return;
      acted = `${u.n}`;
      const good = key === "math" ? u.opts.findIndex((o) => +o === Math.round(Function(`return ${u.q.replace(/<[^>]+>/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/[^\d+*/(). -]/g, "")}`)())) : u.opts.findIndex((o) => src.includes(`", "${o}",`) && src.split("\n").some((l) => l.includes(`("${u.q}", "${o}"`)));
      return act(`await wait(1100); touch(document.querySelectorAll('.opt2')[${Math.max(0, good)}])`);
    }
    if (both) {
      if (!u.picked[1] && s.now > oppAt) { oppAt = s.now + 1; if (u.picked[0] || u.rnd % 2) await api("move", { data: key === "rps" ? script[u.rnd * 2 + 1] || "r" : "roll" }); }
      if (!myTurn || acted === `${u.rnd}`) return;
      acted = `${u.rnd}`;
      return act(key === "rps" ? `await wait(500); touch(document.querySelectorAll('.cards .act')["rps".indexOf("${script[u.rnd * 2] || "p"}")], 0, -120, 380)` : `await wait(500); const f=document.querySelector('.arena.dice'); for (const [x,y] of [[0,0]]) await touch(f, 40, -60, 900, 250)`);
    }
    if (acted === mark) return;
    const n = key === "xo" ? u.b.flat().filter((v) => v !== null).length : u.b?.flat().filter((v) => v !== null).length;
    if (s.turn === 1) { // raqib biroz "o'ylab" yuradi
      if (!oppAt) return void (oppAt = frame + 20);
      if (frame < oppAt) return;
      oppAt = 0;
      acted = mark;
      const free = Object.keys([...Array(16)]).map(Number).filter((k) => !u.found?.includes(k) && !u.open?.includes(k));
      return void (await api("move", { data: script[n] || (key === "nim" ? "t2" : key === "duel" ? "atk:60" : key === "boss" ? "atk:95" : `m${free[Math.floor(Math.random() * free.length)]}`) }));
    }
    if (!myTurn) return;
    acted = mark;
    if (key === "xo") return act(`await wait(400); touch(document.querySelectorAll('.cell')[${flat(script[n])}])`);
    if (key === "c4") return act(`await wait(400); touch(document.querySelectorAll('.col')[${script[n][1]}])`);
    if (key === "nim") return act(`await wait(400); const a=[...document.querySelectorAll('.sticks i:not(.off)')], b=a.at(-1), t=a[a.length-Math.min(3,a.length)], x=b.getBoundingClientRect(), y=t.getBoundingClientRect(); const box=document.querySelector('.sticks'); box.setPointerCapture=()=>{}; const ev=(k,e)=>box.dispatchEvent(new PointerEvent(k,{clientX:x.left+4+(y.left-x.left)*e,clientY:x.top+30+(y.top-x.top)*e,pointerId:1,bubbles:true,buttons:1})); ev('pointerdown',0); for(let i=1;i<=30;i++){await wait(16);ev('pointermove',i/30)} await wait(150); ev('pointerup',1)`);
    if (key === "duel" || key === "boss") { return act(`await wait(450); aimed(document.querySelector('.a-${s.v % 4 < 2 ? "pow" : "atk"}'))`); }
    const free = [...Array(16).keys()].filter((k) => !u.found.includes(k) && !u.open.includes(k));
    let k = u.open.length ? free.find((q) => seen[q] && seen[q] === u.cards[u.open[0]]) : free.find((q) => seen[q] && free.some((z) => z !== q && seen[z] === seen[q]));
    k ??= free.find((q) => !seen[q]) ?? free[0];
    return act(`await wait(300); touch(document.querySelectorAll('.mc')[${k}])`);
  };
  if (key.startsWith("mem")) for (let i = 0; i < 260 && Object.keys(seen).length < 10; i++) { await p.tick(60); if (i % 4 === 0) await step(i * 2); }
  await record(p, key, CLASSIC[key], step);
  return p.errors;
}

const keys = process.argv[2]?.split(",") || [...Object.keys(LIVE), ...Object.keys(CLASSIC)];
const c = await chrome();
let bad = 0;
const work = async () => { for (let k; (k = keys.shift()); ) { const t = Date.now(); try { const e = await (LIVE[k] ? live : classic)(c, k); console.log(k, `${((Date.now() - t) / 1000).toFixed(0)}s`, e.slice(0, 2)); bad += e.length; } catch (e) { bad++; console.log(k, "XATO", e.message.slice(0, 300)); } } };
try { await Promise.all([...Array(+process.env.N || 1)].map(work)); } finally { await c.close(); }
process.exitCode = bad ? 1 : 0;
