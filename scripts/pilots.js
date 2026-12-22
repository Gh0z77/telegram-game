// Avtomat o'yinchi: sinov va video yozishda men o'rnimda o'ynaydi. Sahifa ichida bajariladi.
window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 16); // sunʼiy vaqtda haqiqiy rAF juda siyrak keladi
window.cancelAnimationFrame = clearTimeout;
window.pilot = (file, m, skill = 1) => {
  const { K, game } = m.debug, every = (ms, f) => setInterval(() => K.playing && f(), ms);
  if (file === "hop") K.pilot = () => game.auto();
  if (["plane", "zombi", "snake"].includes(file)) K.dir = () => game.auto();
  if (file === "hoop") every(1250, () => game.auto(0.05 / skill));
  if (file === "slice") {
    let busy = 0;
    every(60, () => {
      const t = game.targets().filter(([, y]) => y < 470);
      if (busy || !t.length) return;
      const [x, y] = t[0], b = t[1] || [x + 70, y - 30], L = Math.hypot(b[0] - x, b[1] - y) || 1, ux = (b[0] - x) / L, uy = (b[1] - y) / L;
      const from = [x - ux * 70, y - uy * 70], to = [b[0] + ux * 60, b[1] + uy * 60];
      if (game.bombs().some(([p, q]) => { const k = Math.max(0, Math.min(1, ((p - from[0]) * (to[0] - from[0]) + (q - from[1]) * (to[1] - from[1])) / ((to[0] - from[0]) ** 2 + (to[1] - from[1]) ** 2))); return Math.hypot(from[0] + (to[0] - from[0]) * k - p, from[1] + (to[1] - from[1]) * k - q) < 50; })) return;
      busy = 1;
      let k = 0;
      game.down({ x: from[0], y: from[1] });
      const id = setInterval(() => { k += 0.14; game.move({ x: from[0] + (to[0] - from[0]) * k, y: from[1] + (to[1] - from[1]) * k }); if (k >= 1) { clearInterval(id); game.up(); setTimeout(() => (busy = 0), 260 / skill); } }, 16);
    });
  }
};

const press = (code, on) => dispatchEvent(new KeyboardEvent(on ? "keydown" : "keyup", { code, bubbles: true }));
const hold = (() => { const now = {}; return (code, on) => { if (!!now[code] !== !!on) { now[code] = on; press(code, on); } }; })();
const wait = window.wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Barmoq harakati: [x, y] nuqtalardan ms davomida o'tadi (0–1 — element ichidagi ulush yoki px siljish). */
window.touch = async (n, dx = 0, dy = 0, ms = 120, stay = 0) => {
  const r = n.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, N = Math.max(2, Math.round(ms / 16));
  const o = (X, Y, b) => ({ clientX: X, clientY: Y, pointerId: 1, bubbles: true, buttons: b });
  n.setPointerCapture = () => {};
  n.hasPointerCapture = () => true;
  n.dispatchEvent(new PointerEvent("pointerdown", o(x, y, 1)));
  if (stay) await wait(stay);
  for (let i = 1; i <= N; i++) { await wait(16); n.dispatchEvent(new PointerEvent("pointermove", o(x + (dx * i) / N, y + (dy * i) / N, 1))); }
  n.dispatchEvent(new PointerEvent("pointerup", o(x + dx, y + dy, 0)));
  n.dispatchEvent(new MouseEvent("click", { detail: 1, bubbles: true }));
};
/** Zarba tugmasini bosib turib, ko'rsatkich o'rtaga kelganda qo'yib yuboradi. */
window.aimed = async (n) => {
  const r = n.getBoundingClientRect(), ev = (t) => n.dispatchEvent(new PointerEvent(t, { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 1, bubbles: true, buttons: 1 }));
  n.setPointerCapture = () => {};
  ev("pointerdown");
  await wait(900);
  for (let i = 0; i < 200 && Math.abs(parseFloat(document.querySelector(".meter u").style.left) - 50) > 4; i++) await wait(8);
  ev("pointerup");
};
// ekranda barmoq izi: tomoshabin nimani qilishni ko'radi
window.finger = () => {
  const f = document.body.appendChild(document.createElement("div"));
  f.style.cssText = "position:fixed;left:0;top:0;z-index:99999;width:44px;height:44px;margin:-22px;border-radius:50%;background:#ffffff66;border:3px solid #fff;box-shadow:0 2px 10px #0009;pointer-events:none;opacity:0;transition:opacity .15s";
  const at = (e) => (f.style.transform = `translate(${e.clientX}px,${e.clientY}px)`);
  addEventListener("pointerdown", (e) => { at(e); f.style.opacity = 1; }, true);
  addEventListener("pointermove", (e) => e.buttons && at(e), true);
  addEventListener("pointerup", () => (f.style.opacity = 0), true);
};
// eski jonli o'yinlar uchun avtomat
window.drive = (file, m) => {
  const loop = (ms, f) => setInterval(f, ms);
  if (file === "race") { let last = 0; hold("ArrowUp", true); loop(33, () => { const s = m.debug.car.side, d = (s - last) / 0.033, k = s + d * 0.55; last = s; hold("ArrowLeft", window.FLIP ? k < -0.5 : k > 0.5); hold("ArrowRight", window.FLIP ? k > 0.5 : k < -0.5); }); }
  if (file === "tank") {
    loop(33, () => {
      const i = m.info, foe = window.COOP ? m.debug.map((e) => [e[1], e[2]]).sort((a, b) => Math.hypot(a[0] - i.x, a[1] - i.z) - Math.hypot(b[0] - i.x, b[1] - i.z))[0] : [i.ox, i.oz];
      if (!foe) return hold("ArrowUp", true);
      const a = Math.atan2(foe[0] - i.x, foe[1] - i.z), d = Math.atan2(Math.sin(a - i.h), Math.cos(a - i.h)), far = Math.hypot(foe[0] - i.x, foe[1] - i.z);
      hold("ArrowLeft", d > 0.05); hold("ArrowRight", d < -0.05); hold("ArrowUp", window.COOP ? far > 14 && Math.abs(d) < 0.9 : Date.now() % 3000 < 2000);
      hold("Space", Math.abs(d) < 0.16 && (window.COOP || Date.now() % 1700 < 200)); // har 1.7 soniyada bitta o'q — jang darrov tugab qolmasin
    });
  }
  if (file === "stack") { let n = -1; const c = document.querySelector("#L canvas"); loop(8, () => { const { b, m: cur, f } = m.rt; if (!cur || f === n) return; const top = b.at(-1), off = Math.max(Math.abs(cur[0] - top[0]), Math.abs(cur[1] - top[1])); if (off < (f % 4 === 2 ? 0.45 : 0.09)) { n = f; touch(c, 0, 90, 60); } }); }
  if (file === "runner") {
    const box = document.querySelector("#L canvas").parentNode;
    let busy = 0;
    loop(16, () => {
      const { p, ground, spikes, blocks } = m.debug, x = p.x;
      const gap = ground.some(([, e]) => e > x && e < x + 34), sp = spikes.some((s) => s.x + s.w > x && s.x < x + 46), bl = blocks.some((b) => b.x + b.w > x && b.x < x + 52);
      if (!busy && (p.ground ? gap || sp || bl : p.vy > 60 && p.jumps < 2 && (sp || bl || !ground.some(([a, e]) => a <= x + 20 && e >= x + 20)))) { busy = 1; touch(box, 60, 60, 220).then(() => (busy = 0)); }
    });
  }
  if (file === "space") {
    const box = document.querySelector("#L canvas").parentNode, r = box.getBoundingClientRect();
    let x = 0.5, y = 0.8;
    box.setPointerCapture = () => {};
    const ev = (t) => box.dispatchEvent(new PointerEvent(t, { clientX: r.left + r.width * x, clientY: r.top + r.height * y, pointerId: 1, bubbles: true, buttons: 1 }));
    ev("pointerdown");
    loop(16, () => {
      const { ship, rocks } = m.debug, W = 160, near = rocks.filter(([, b]) => b < ship.y - 25 && b > 0).sort((a, b) => b[1] - a[1])[0], bad = rocks.find(([a, b]) => Math.hypot(a - ship.x, b - ship.y) < 26);
      const goal = bad ? ship.x + (ship.x > bad[0] ? 40 : -40) : near ? near[0] : 80;
      x += (Math.max(0.06, Math.min(0.94, goal / W)) - x) * 0.1;
      ev("pointermove");
    });
  }
  if (file === "base") {
    const box = document.querySelector("#L canvas").parentNode;
    const tap = async (c, r) => { const b = box.getBoundingClientRect(), e = { clientX: b.left + ((c + 0.5) / 9) * b.width, clientY: b.top + ((r + 0.5) / 16) * b.height, pointerId: 1, bubbles: true, buttons: 1 }; box.dispatchEvent(new PointerEvent("pointerdown", e)); await wait(180); box.dispatchEvent(new PointerEvent("pointerup", { ...e, buttons: 0 })); };
    const pick = async (i) => { await wait(420); const b = box.querySelectorAll(".bd-btn")[i]; if (b && !b.disabled) await touch(b, 0, 0, 160); else await tap(0, 0); };
    (async () => { while (Date.now() / 1000 < window.T0 + 0.6) await wait(50); for (const [c, r, i] of window.SPOTS) { await tap(c, r); await pick(i); await wait(650); } for (;;) { await wait(1500); const b = [...document.querySelectorAll("#L .bd-btn")].filter((x) => !box.contains(x) && !x.disabled).find((x) => /goblin/.test(x.textContent)); if (b) await touch(b, 0, 0, 160); } })();
  }
};
// to'pni haqiqiy barmoq harakati bilan otish
window.hoops = (m) => setInterval(async () => {
  const { K, game } = m.debug, n = K.playing && !window.busy && game.need();
  if (!n) return;
  window.busy = 1;
  const h = K.el.clientHeight * 0.42;
  K.box.setPointerCapture = () => {};
  const r = K.box.getBoundingClientRect(), x = r.width * 0.5, y = r.height * 0.55, ev = (t, k, v = n) => K.box.dispatchEvent(new PointerEvent(t, { clientX: r.left + x + v[0] * h * k, clientY: r.top + y + v[1] * h * k, pointerId: 1, bubbles: true, buttons: 1 }));
  ev("pointerdown", 0);
  for (let i = 1; i <= 24; i++) { await wait(16); ev("pointermove", 1 - (1 - i / 24) ** 2); }
  await wait(200);
  const v = game.need() || n;
  ev("pointermove", 1, v);
  ev("pointerup", 1, v);
  await wait(500);
  window.busy = 0;
}, 100);
