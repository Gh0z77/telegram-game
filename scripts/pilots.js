// Avtomat o'yinchi: sinov va video yozishda men o'rnimda o'ynaydi. Sahifa ichida bajariladi.
window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 16); // sunʼiy vaqtda haqiqiy rAF juda siyrak keladi
window.cancelAnimationFrame = clearTimeout;
window.pilot = (file, m, skill = 1) => {
  const { K, game } = m.debug, every = (ms, f) => setInterval(() => K.playing && f(), ms);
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
  if (file === "race") { let last = 0, hot = false; loop(33, () => { const { tank, v } = m.debug.car, s = m.debug.car.side, d = (s - last) / 0.033, k = s + d * 0.55; last = s; if (Date.now() / 1000 > window.T0 - 0.35) hold("ArrowUp", Math.abs(k) < 2.5 || v < 34); hold("ArrowDown", Math.abs(k) > 4.5 && v > 30); hot = (tank > 0.6 || (hot && tank > 0)) && Math.abs(k) < 3; hold("Space", hot); hold("ArrowLeft", window.FLIP ? k < -0.5 : k > 0.5); hold("ArrowRight", window.FLIP ? k > 0.5 : k < -0.5); }); }
  if (file === "tank") {
    loop(33, () => {
      const i = m.info, foe = window.COOP ? m.debug.map((e) => [e[1], e[2]]).sort((a, b) => Math.hypot(a[0] - i.x, a[1] - i.z) - Math.hypot(b[0] - i.x, b[1] - i.z))[0] : [i.ox, i.oz];
      if (!foe) return hold("ArrowUp", true);
      const a = Math.atan2(foe[0] - i.x, foe[1] - i.z), d = Math.atan2(Math.sin(a - i.h), Math.cos(a - i.h)), far = Math.hypot(foe[0] - i.x, foe[1] - i.z);
      hold("ArrowLeft", d > 0.05); hold("ArrowRight", d < -0.05); hold("ArrowUp", window.COOP ? far > 14 && Math.abs(d) < 0.9 : Date.now() % 3000 < 2000);
      hold("Space", Math.abs(d) < 0.16 && (window.COOP || Date.now() % 1700 < 200)); // har 1.7 soniyada bitta o'q — jang darrov tugab qolmasin
    });
  }
  if (file === "stack") { let n = -1; const c = document.querySelector("#L canvas"); loop(8, () => { const { b, m: cur, f } = m.rt; if (!cur) n = -1; if (!cur || f === n) return; const top = b.at(-1), off = Math.max(Math.abs(cur[0] - top[0]), Math.abs(cur[1] - top[1])); if (off < (f % 4 === 2 ? 0.45 : 0.09)) { n = f; touch(c, 0, 90, 60); } }); }
  if (file === "runner") { // ▶ ni bosib turadi, to'siq oldida ⤴ ni bosadi
    const go = document.querySelector("#L [data-k=r]"), up = document.querySelector("#L [data-k=j]"), r = go.getBoundingClientRect();
    let busy = 0;
    go.dispatchEvent(new PointerEvent("pointerdown", { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 5, bubbles: true, buttons: 1 }));
    go.classList.add("on");
    loop(16, () => {
      const { p, ground, spikes, blocks } = m.debug, x = p.x, L = 12 + p.vx * 0.17;
      const gap = ground.some(([, e]) => e > x && e < x + L), sp = spikes.some((s) => s.x + s.w > x && s.x < x + L + 8), bl = blocks.some((b) => b.x + b.w > x && b.x < x + L + 12);
      if (!busy && !p.dead && (p.ground ? gap || sp || bl : p.vy > 60 && p.jumps < 2 && (sp || bl || !ground.some(([a, e]) => a <= x + 20 && e >= x + 20)))) { busy = 1; touch(up, 0, 0, 220).then(() => (busy = 0)); }
    });
  }
  if (file === "space") { // chap barmoq kemani suradi, o'ng barmoq 🔥 ni bosib turadi; qizib ketmasin deb dam beradi
    const box = document.querySelector("#L canvas").parentNode, gun = box.querySelector(".pad button"), r = box.getBoundingClientRect(), b = gun.getBoundingClientRect();
    let x = 0.42, y = 0.8, on = false;
    box.setPointerCapture = () => {};
    const ev = (n, t, id, X, Y) => n.dispatchEvent(new PointerEvent(t, { clientX: X, clientY: Y, pointerId: id, pointerType: "touch", bubbles: true, buttons: t === "pointerup" ? 0 : 1 }));
    const at = () => [r.left + r.width * x, r.top + r.height * y];
    ev(box, "pointerdown", 1, ...at());
    loop(16, () => {
      const { ship, rocks } = m.debug, W = 180, near = rocks.filter(([, b]) => b < ship.y - 25 && b > 0).sort((a, b) => b[1] - a[1])[0], bad = rocks.find(([a, b]) => Math.hypot(a - ship.x, b - ship.y) < 26);
      const goal = bad ? ship.x + (ship.x > bad[0] ? 40 : -40) : near ? near[0] : 90, d = Math.max(8, Math.min(W - 8, goal)) - ship.x;
      x += Math.max(-0.012, Math.min(0.012, d * 0.0006));
      ev(box, "pointermove", 1, ...at());
      const want = !!near && Math.abs(near[0] - ship.x) < 16 && ship.jam <= 0 && ship.heat < (on ? 0.9 : 0.35);
      if (want !== on) { on = want; ev(gun, on ? "pointerdown" : "pointerup", 2, b.left + b.width / 2, b.top + b.height / 2); }
    });
  }
  if (file === "base") {
    const box = document.querySelector("#L canvas").parentNode;
    const tap = async (c, r) => { const b = box.getBoundingClientRect(), e = { clientX: b.left + ((c + 0.5) / 9) * b.width, clientY: b.top + ((r + 0.5) / 16) * b.height, pointerId: 1, bubbles: true, buttons: 1 }; box.dispatchEvent(new PointerEvent("pointerdown", e)); await wait(180); box.dispatchEvent(new PointerEvent("pointerup", { ...e, buttons: 0 })); };
    const pick = async (i) => { await wait(420); const b = box.querySelectorAll(".bd-btn")[i]; if (b && !b.disabled) await touch(b, 0, 0, 160); else await tap(0, 0); };
    (async () => { while (Date.now() / 1000 < window.T0 + 0.6) await wait(50); for (const [c, r, i] of window.SPOTS) { await tap(c, r); await pick(i); await wait(650); }
      (async () => { // tangalarni barmoq bilan supurib yig'adi, yo'ldagi dushmanga to'p otadi
        const at = (t, x, y) => { const b = box.getBoundingClientRect(); box.dispatchEvent(new PointerEvent(t, { clientX: b.left + (x / 180) * b.width, clientY: b.top + (y / 320) * b.height, pointerId: 7, bubbles: true, buttons: 1 })); };
        for (;;) {
          await wait(200);
          const { coins, next, ready } = m.debug;
          if (coins.length) { at("pointerdown", coins[0].x - 20, coins[0].y); for (const c of coins.slice(0, 5)) for (let k = 1; k <= 6; k++) { await wait(16); at("pointermove", c.x + (k - 6) * 3, c.y); } at("pointerup", coins[0].x, coins[0].y); }
          else if (ready && next.length) { const [x, y] = next.at(0); if (y > 6 && y < 270) { at("pointerdown", x, y); await wait(120); at("pointerup", x, y); } }
        }
      })(); for (;;) { await wait(1500); const b = [...document.querySelectorAll("#L .bd-btn")].filter((x) => !box.contains(x) && !x.disabled).find((x) => /goblin/.test(x.textContent)); if (b) await touch(b, 0, 0, 160); } })();
  }
};
// tortib qo'yib yuborish (basketbol, qurbaqa): haqiqiy barmoq harakati bilan
window.hoops = (m, h = m.debug.K.el.clientHeight * 0.42, rest = 500, Y = 0.55) => setInterval(async () => {
  const { K, game } = m.debug, n = K.playing && !window.busy && game.need();
  if (!n) return;
  window.busy = 1;
  K.box.setPointerCapture = () => {};
  const r = K.box.getBoundingClientRect(), x = r.width * 0.5, y = r.height * Y, ev = (t, k, v = n) => K.box.dispatchEvent(new PointerEvent(t, { clientX: r.left + x + v[0] * h * k, clientY: r.top + y + v[1] * h * k, pointerId: 1, bubbles: true, buttons: 1 }));
  ev("pointerdown", 0);
  const N = rest < 300 ? 14 : 24;
  for (let i = 1; i <= N; i++) { await wait(16); ev("pointermove", 1 - (1 - i / N) ** 2); }
  await wait(rest * 0.4);
  const v = game.need() || n;
  ev("pointermove", 1, v);
  ev("pointerup", 1, v);
  await wait(rest);
  window.busy = 0;
}, 100);
/** Pitsapaz: haqiqiy barmoq harakati bilan xamirdan mijozgacha. gap — harakatlar orasi (ms), stop() — to'xtash sharti. */
/** O'yin maydonidagi barmoq: nuqtalar maydonning o'z piksellarida. */
const finger1 = (K, pace = 1) => {
  const box = K.box;
  box.setPointerCapture = () => {};
  const ev = (t, [x, y]) => { const r = box.getBoundingClientRect(); (document.elementFromPoint(r.left + x, r.top + y) || box).dispatchEvent(new PointerEvent(t, { clientX: r.left + x, clientY: r.top + y, pointerId: 1, bubbles: true, buttons: t === "pointerup" ? 0 : 1 })); };
  return { ev, path: async (f, ms) => { ms *= pace; ev("pointerdown", f(0)); for (let t = 16; t < ms; t += 16) { await wait(16); ev("pointermove", f(t / ms)); } ev("pointermove", f(1)); await wait(16); ev("pointerup", f(1)); } };
};
/** Avtomoyka ustasi: kir joyni topadi, kerakli asbobni oladi, mashinani aylantiradi va kalitni uzatadi. */
window.moykachi = async (m, { pace = 1, speed = 640, stop = () => false, log = [] } = {}) => {
  const { K, game } = m.debug, { C } = game, { ev, path } = finger1(K, pace);
  for (; !stop(); ) {
    const k = game.task(), t = k === "chay" ? "suv" : k;
    if (k === "wait" || C.panelOn || !C.live()) { await wait(60); continue; }
    if (k === "kalit") { const s = C.bar.querySelector(".cr-slide"); await touch(s, s.clientWidth, 0, 420 * pace); log.push([+K.t.toFixed(1), C.money]); await wait(300); continue; }
    if (game.tool !== t) { await touch(C.bar.querySelector(`[data-i=${t}]`)); await wait(160 * pace); continue; }
    let q = game.look(k);
    if (!q) { const y = K.box.clientHeight - game.S.ins.bottom - 16; await path((e) => [K.box.clientWidth / 2 - 60 + e * 120, y], 240); continue; }
    let [x, y] = q, n = 0;
    ev("pointerdown", [x, y + game.LIFT]);
    for (; n < 400 && (q = game.look(k)) && game.task() === k; n++) {
      const dx = q[0] - x, dy = q[1] - y, L = Math.hypot(dx, dy) || 1, s = Math.min(L, (speed / pace) * 0.016), rubs = t === "gubka" || t === "latta" ? 24 : 7;
      x += (dx / L) * s; y += (dy / L) * s;
      ev("pointermove", [x + Math.sin(n * 0.62) * rubs, y + game.LIFT + Math.cos(n * 0.41) * rubs * 0.5]);
      await wait(16);
    }
    ev("pointerup", [x, y + game.LIFT]);
    await wait(90 * pace);
  }
};
/** Kabobpaz: buyurtmaga qarab teradi, tuzlaydi, yelpiydi, aylantiradi, olovni o'chiradi va mijozga beradi. */
window.kabobpaz = async (m, { gap = 130, pace = 1, stop = () => false, log = [] } = {}) => {
  const { K, game } = m.debug, { C, Y, px } = game, { path } = finger1(K, pace), L = () => game.LIFT, line = (a, b, f = () => [0, 0]) => (q) => { const e = Math.min(1, q * 1.7), [x, y] = q > 0.55 ? f(q) : [0, 0]; return [a[0] + (b[0] - a[0]) * e + x, a[1] + (b[1] + L() - a[1]) * e + y]; };
  for (let seen = 0; !stop(); ) {
    const t = game.task(), P = Y.prep.position, slot = (i) => px(Y.slotX(i), 0.6, -1.1), bd = px(P.x + Y.board.x, 0.2, P.z + Y.board.z), home = (o) => px(P.x + o.home.x, 0.15, P.z + o.home.z);
    if (C.served !== seen) { seen = C.served; log.push([+K.t.toFixed(1), C.money]); }
    if (window.TRACE) TRACE.push(`${K.t.toFixed(1)} ${t.do}${t.i ?? ""}${t.k ?? ""}${t.do === "serve" ? `>${t.g.i}` : ""}`);
    if (t.do === "wait") { await wait(50); continue; }
    if (t.do === "add") { const b = Y.trays.find((x) => x.k === t.k); await path(line(px(P.x + b.x, 0.15, P.z + b.z), bd), 300); }
    if (t.do === "salt") await path(line(home(Y.shaker), bd, (q) => [Math.sin(q * 60) * 34, Math.cos(q * 47) * 8]), 1150);
    if (t.do === "grill") await path(line(bd, slot(t.i)), 320);
    if (t.do === "fan") await path(line(home(Y.fan), px(0, 1.1, -1.2), (q) => [Math.sin(q * 52) * 95, 0]), 1700);
    if (t.do === "turn") { const [x, y] = slot(t.i); await path((q) => [x - 30 + q * 60, y], 180); }
    if (t.do === "douse") { const p = slot(t.i); await path(() => p, 60); }
    if (t.do === "serve") await path(line(slot(t.i), px([-1.38, 0, 1.38][t.g.i], 1.2, -3.05)), 380);
    if (t.do === "junk") { await path(line(t.i === undefined ? bd : slot(t.i), px(Y.cat.position.x, 0.4, Y.cat.position.z)), 420); await wait(500); }
    await wait(gap * pace);
  }
};
/** Burgerchi: qiymani bosadi, kotletni ag'daradi, buyurtma bo'yicha teradi, sous chizadi va mijozga beradi. */
window.burgerchi = async (m, { gap = 110, pace = 1, stop = () => false, log = [] } = {}) => {
  const { K, game } = m.debug, { C, Y, S, px } = game, { ev, path } = finger1(K, pace), low = ([x, y]) => [x, y + game.LIFT], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const drag = (a, b, ms = 330) => path((q) => mix(a, b, Math.min(1, q * 1.35)), ms);
  for (let seen = 0; !stop(); ) {
    const t = game.task(), P = Y.prep.position, slot = (i) => px(Y.slot(i)[0], 0.52, Y.slot(i)[1]), [bx, by, bz] = game.base(), B = game.burger, top = () => px(bx, by + (B?.h || 0) + 0.26, bz), body = () => px(bx, by + (B?.h || 0) * 0.5, bz + 0.1);
    if (C.served !== seen) { seen = C.served; log.push([+K.t.toFixed(1), C.money]); }
    if (window.TRACE) TRACE.push(`${K.t.toFixed(1)} ${t.do}${t.i ?? ""}${t.k ?? ""}`);
    if (t.do === "wait") { await wait(50); continue; }
    const tray = (k) => { const b = Y.trays.find((x) => x.k === k); return px(P.x + b.x, 0.12, P.z + b.z); }, r = () => (Math.random() - 0.5) * 14;
    if (t.do === "ball") await drag(tray("kotlet"), low(slot(t.i)));
    if (t.do === "smash") { const p = slot(t.i), q = game.grill[t.i]; ev("pointerdown", p); for (let n = 0; n < 200 && q.flat < 0.97; n++) await wait(16); ev("pointerup", p); }
    if (t.do === "flip") { const [x, y] = slot(t.i); await path((q) => [x + 6, y - Math.sin(q * Math.PI) * 46], 260); }
    if (t.do === "stack") { const [x, y] = low(top()); await drag(slot(t.i), [x + r(), y + r()], 380); }
    if (t.do === "add") { const [x, y] = low(top()); await drag(tray(t.k), [x + r(), y + r()], 340); }
    if (t.do === "sauce") { const b = Y.bottles.find((x) => x.k === t.k), a = px(P.x + b.home.x, 0.3, P.z + b.home.z), n = 1; await path((q) => { if (q < 0.25) return mix(a, low(px(bx - 0.3, by + (B?.h || 0), bz - 0.28)), q * 4); const e = (q - 0.25) / 0.75; return low(px(bx + Math.sin(e * 27) * 0.33, by + (B?.h || 0), bz - 0.3 + e * 0.6)); }, 1000); }
    if (t.do === "serve") await path((q) => { const e = Math.min(1, q * 1.2); return mix(body(), px([-1.38, 0, 1.38][t.g.i], 1.2, -3.05), e * e * (3 - 2 * e)); }, 560);
    if (t.do === "peel" || t.do === "junk") { await drag(t.i === undefined ? body() : slot(t.i), px(Y.cat.position.x, 0.4, Y.cat.position.z), 420); await wait(500); }
    await wait(gap * pace);
  }
};
/** Oshpaz: olov yoqadi, zirvak qovuradi, sabzi to'g'raydi, guruch yoyib damlaydi va laganga suzib beradi. */
window.oshpaz = async (m, { gap = 110, pace = 1, stop = () => false, log = [] } = {}) => {
  const { K, game } = m.debug, { C, Y, S, px } = game, { ev, path } = finger1(K, pace), low = ([x, y]) => [x, y + game.LIFT], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], KX = -0.42, KY = 0.74, KQ = -1.1;
  const drag = (a, b, ms = 340) => path((q) => mix(a, b, Math.min(1, q * 1.35)), ms), pot = (y = KY + 0.2) => px(KX, y, KQ), home = (o) => px(o.home.x, 0.25, o.home.z);
  /** a dan boshlab ushlab turadi, f(t) bo'ylab yuradi, done() bo'lguncha. */
  const hold = async (a, f, done, max = 9000) => { ev("pointerdown", a); const b = f(0); for (let k = 0; k <= 1; k += 0.08 / pace) { ev("pointermove", mix(a, b, k)); await wait(16); } for (let t = 0; t < max && !done(); t += 16) { ev("pointermove", f(t / 1000 / pace)); await wait(16); } ev("pointerup", f(0)); };
  for (let seen = 0, last = ""; !stop(); ) {
    const t = game.task(), P = Y.prep.position, tray = (k) => { const b = Y.trays.find((x) => x.k === k); return px(P.x + b.x, 0.12, P.z + b.z); }, dish = low(px(P.x + Y.dish.x, 0.25, P.z + Y.dish.z)), bd = (dx = 0, dz = 0) => px(P.x + Y.board.x + dx, 0.15, P.z + Y.board.z + dz), same = () => game.task().do !== t.do;
    if (C.served !== seen) { seen = C.served; log.push([+K.t.toFixed(1), C.money]); }
    if (window.TRACE && last !== t.do + (t.k || "")) { last = t.do + (t.k || ""); TRACE.push(`${K.t.toFixed(1)} ${last}`); }
    if (t.do === "wait") { await wait(50); continue; }
    if (t.do === "log") await drag(home(Y.logs), low(px(KX, 0.3, KQ + 1.2)));
    if (t.do === "pour") { const o = t.k === "oil" ? Y.oil : Y.jug, n = t.k === "oil" ? "oil" : "water"; await hold(home(o), () => low(pot(KY + 0.3)), () => game.pot[n] > 0.97); }
    if (t.do === "bowl") await drag(tray(t.k), low(pot()));
    if (["stir", "mix", "level"].includes(t.do)) { const r = [0.3, 0.62, 0.8]; const at = (q) => { const k = r[Math.floor(q / 1.1) % 3]; return px(KX + Math.cos(q * 6.4) * k, game.surf(), KQ + Math.sin(q * 6.4) * k); }; await hold(at(0), at, t.do === "stir" ? () => game.task().do !== "stir" || game.stew.all.every((p) => p.age < 1.2) : same, 5000); }
    if (t.do === "carrot") await drag(tray("sabzi"), low(bd()));
    if (t.do === "cut") for (const z of [-0.17, 0.17]) { const y = game.LIFT * 0.4, a = bd(-0.75, z), b = bd(0.72, z); await path((q) => { const [X, Y1] = mix(a, b, q); return [X, Y1 + y]; }, 900); await wait(60); }
    if (t.do === "heap") await drag(bd(), low(px(KX, 1.05, KQ)));
    if (t.do === "salt") await hold(home(Y.salt), (q) => { const [x, y] = low(pot()); return [x + Math.sin(q * 22) * 30, y + Math.cos(q * 17) * 7]; }, () => game.pot.salt > 0.98);
    if (t.do === "rice") await hold(tray("guruch"), (q) => { const k = [0.75, 0.42, 0.1][Math.floor(q / 1.15) % 3]; return low(px(KX + Math.cos(q * 5.6) * k, KY + 0.2, KQ + Math.sin(q * 5.6) * k)); }, () => game.pot.rice >= 1 || game.pot.step !== 7);
    if (t.do === "lid") await drag(home(Y.lid), low(px(KX, 1.18, KQ)), 420);
    if (t.do === "unlid") { await drag(px(KX, KY, KQ), low(px(1.75, 1.1, -0.2)), 420); await wait(300); }
    if (t.do === "scoop") await drag(px(KX + (Math.random() - 0.5) * 0.8, game.surf(), KQ + (Math.random() - 0.3) * 0.6), dish, 360);
    if (t.do === "top") await drag(tray(t.k), dish);
    if (t.do === "serve") await drag(px(P.x + Y.dish.x, 0.2, P.z + Y.dish.z), low(px([-1.38, 0, 1.38][t.g.i], 1.2, -3.05)), 400);
    if (t.do === "junk") { await drag(px(P.x + Y.dish.x, 0.2, P.z + Y.dish.z), px(Y.cat.position.x, 0.4, Y.cat.position.z), 420); await wait(500); }
    await wait(gap * pace);
  }
};
/** Kassir: tovarni skaner ustida dumalatadi, tarozida tortadi, xaltaga joylaydi, qaytim beradi yoki karta o'tkazadi. */
window.kassir = async (m, { gap = 90, pace = 1, stop = () => false, log = [] } = {}) => {
  const { K, game } = m.debug, { C, Y, S, px } = game, { ev, path } = finger1(K, pace), low = ([x, y]) => [x, y + game.LIFT], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], drag = (a, b, ms = 320) => path((q) => mix(a, b, Math.min(1, q * 1.35)), ms);
  const { SCAN, BAG, DISH, POS, SEATS } = game.at, bag = () => low(px(BAG.x, 0.95, BAG.z)), scan = (dx = 0) => low(px(SCAN.x + dx, 0.42, SCAN.z));
  for (let seen = 0; !stop(); ) {
    const t = game.task(), P = Y.prep.position, o = t.q?.root.position, it = o && px(o.x, o.y, o.z), dish = low(px(P.x + DISH.x, 0.6, P.z + DISH.z)), slot = (n) => { const s = Y.drawer.slots.find((q) => q.n === n); return px(P.x + s.x, 0.02, P.z + s.z); };
    if (C.served !== seen) { seen = C.served; log.push([+K.t.toFixed(1), C.money]); }
    if (window.TRACE) TRACE.push(`${K.t.toFixed(1)} ${t.do}${t.q?.k || t.n || t.k || ""}`);
    if (t.do === "wait") { await wait(50); continue; }
    if (t.do === "scan") { // bitta harakat: lentadan skanerga, bip — xaltaga
      ev("pointerdown", it); let a = it; const go = async (b, ms) => { const s = a; for (let e = 16; e < ms * pace; e += 16) { a = mix(s, b, e / (ms * pace)); ev("pointermove", a); await wait(16); } a = b; };
      await go(scan(0.3), 210); for (let i = 0; i < 9 && !t.q.done; i++) await go(scan(i % 2 ? 0.32 : -0.32), 230); await go(bag(), 230); await wait(50); ev("pointerup", a);
    }
    if (t.do === "pack") await drag(it, bag());
    if (t.do === "weigh") { const [x, y, z] = game.scalePos(); await drag(it, low(px(x, 0.95, z))); await wait(240); }
    if (t.do === "key") { await touch(C.bar.querySelector(`[data-i=${t.k}]`)); await wait(150); }
    if (t.do === "note") { if (game.open < 0.9) { await wait(60); continue; } await drag(slot(t.n), dish, 280); }
    if (t.do === "back") { const n = game.cart.notes.at(-1); await drag(px(P.x + n.position.x, 0.1, P.z + n.position.z), px(P.x + 1.2, 0.1, P.z + 2)); }
    if (t.do === "card") { const f = (z) => low(px(P.x + POS.x + 0.245, 0.45, P.z + POS.z + z)), a = px(P.x + DISH.x, 0.1, P.z + DISH.z); await path((q) => (q < 0.45 ? mix(a, f(-0.62), q / 0.45) : mix(f(-0.62), f(0.7), (q - 0.45) / 0.55)), 760); await wait(200); }
    if (t.do === "give") await drag(px(BAG.x, 0.45, BAG.z), low(px(SEATS[0], 1.2, -3.05)), 360);
    await wait(gap * pace);
  }
};
/** Xona bekasi: axlatni chelakka otadi, choyshabni almashtirib tekislaydi, polni tozalaydi, so'ralgan narsalarni qo'yadi va kalitni beradi. */
window.bekach = async (m, { gap = 90, pace = 1, stop = () => false, log = [] } = {}) => {
  const { K, game } = m.debug, { C, Y, S, px } = game, { BED, BIN, KEY, VAC, SEATS } = game.at, { ev, path } = finger1(K, pace), low = ([x, y]) => [x, y + game.LIFT], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], drag = (a, b, ms = 320) => path((q) => mix(a, b, Math.min(1, q * 1.35)), ms);
  for (let seen = 0; !stop(); ) {
    const t = game.task(), P = Y.prep.position, r = game.room, tray = (k) => { const b = Y.trays.find((x) => x.k === k); return px(P.x + b.x, 0.12, P.z + b.z); }, bed = (dx = 0, dz = 0) => px(BED.x + dx, BED.y + 0.06, BED.z + dz);
    if (C.served !== seen) { seen = C.served; log.push([+K.t.toFixed(1), C.money]); }
    if (window.TRACE) TRACE.push(`${K.t.toFixed(1)} ${t.do}${t.k || ""}${t.i ?? ""}`);
    if (t.do === "wait" || Math.abs(game.off - game.cur) > 0.08) { await wait(50); continue; }
    if (t.do === "room") { await touch(C.bar.querySelector(`[data-i="${t.i}"]`)); await wait(350); }
    if (t.do === "trash") await drag(px(t.m.position.x, 0.1, t.m.position.z), low(px(BIN.x, 0.6, BIN.z)), 300);
    if (t.do === "strip") await drag(bed(), low(px(1.2, 0.95, 0.5)), 340);
    if (t.do === "sheet") await drag(tray("choyshab"), low(px(BED.x, 0.95, BED.z)));
    if (t.do === "pillow") await drag(tray("yostiq"), low(px(BED.x, 0.95, BED.z - 0.5)), 280);
    if (t.do === "smooth") { ev("pointerdown", bed(-0.7, -0.95)); for (let q = 0; q < 1 && game.task().do === "smooth"; q += 0.008 / pace) { const e = q * 5, s = Math.floor(e), f = e - s; ev("pointermove", bed(-0.72 + (s % 2 ? 1 - f : f) * 1.44, -0.9 + (s + f) * 0.38)); await wait(16); } ev("pointerup", bed()); }
    if (t.do === "vac") { const f = ([x, y]) => [x, y + game.LIFT * 0.8]; let a = px(VAC.x, 0.1, VAC.z); ev("pointerdown", a); for (let n = 0; n < 420 && game.task().do === "vac"; n++) { const o = Y.vac.position, d = r.dots.filter((q) => q.on).sort((p, q) => Math.hypot(p.x - o.x, p.z - o.z) - Math.hypot(q.x - o.x, q.z - o.z))[0]; if (!d) break; const b = f(px(d.x, 0.05, d.z)), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = Math.min(1, (9 / pace) / L); a = mix(a, b, s); ev("pointermove", a); await wait(16); } ev("pointerup", a); }
    if (t.do === "extra") await drag(tray(t.k), low(px(0.4, 0.95, -0.9)));
    if (t.do === "take") await drag(px(t.t.m.position.x, t.t.m.position.y + 0.15, t.t.m.position.z), low(px(P.x, 0.95, P.z + 2)), 360);
    if (t.do === "key") await drag(px(KEY.x, KEY.y, KEY.z), low(px(SEATS[t.g.i], 1.25, -3.05)), 340);
    await wait(gap * pace);
  }
};
/** Kulol: loyni charxga qo'yadi, pedalni bosadi, chizma bo'ylab shakl beradi, bo'yaydi, gul soladi, sirlab pishiradi va xaridorga beradi. */
window.kulolpaz = async (m, { gap = 130, pace = 1, stop = () => false, log = [] } = {}) => {
  const { K, game } = m.debug, { C, Y, px } = game, { ev, path } = finger1(K, pace), low = ([x, y]) => [x, y + game.LIFT], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], turn = (a) => a - Math.round(a / Math.PI / 2) * Math.PI * 2;
  const drag = (a, b, ms = 320) => path((q) => mix(a, b, Math.min(1, q * 1.4)), ms), clay = () => px(Y.clay.x, 0, Y.clay.z), hub = () => px(0, 0.45, 0);
  for (let seen = 0; !stop(); ) {
    const t = game.task(), p = game.pot;
    if (C.served !== seen) { seen = C.served; log.push([+K.t.toFixed(1), C.money]); }
    if (window.TRACE) TRACE.push(`${K.t.toFixed(1)} ${t.do}${t.k ?? ""}${t.i ?? ""}`);
    if (t.do === "wait") { await wait(50); continue; }
    if (t.do === "clay") await drag(clay(), low(px(0, 0.55, 0)));
    if (t.do === "kick") await path(() => px(Y.pedal.x, 0, Y.pedal.z), 50);
    if (t.do === "tool") await touch(C.bar.querySelector(`[data-i=${t.k}]`));
    if (t.do === "mould" || t.do === "paint") { // chiziq bo'ylab pastdan tepaga va qaytib
      const z = p.o.zones[t.z], at = (q) => { const e = 0.5 - Math.cos(q * Math.PI) / 2; return t.do === "mould" ? game.trace(e) : px(...game.onSkin(z.a + (z.b - z.a) * (0.08 + e * 0.84), 0.35)); }, T0 = K.t, go = () => { const k = game.task(); return k.do === t.do && k.z === t.z; };
      ev("pointerdown", at(0.02));
      for (let q = 0.02; q < 9 && go(); q += 0.016 / pace / (t.do === "mould" ? 1.5 : 1.1)) { await wait(16); ev("pointermove", at(q)); }
      ev("pointerup", at(0)); if (window.TRACE) TRACE.push(`  ${t.do} ${(K.t - T0).toFixed(1)}s`);
    }
    if (t.do === "stamp") {
      const M = p.o.motif, Z = p.o.zones[M.z], s = (Z.a + Z.b) / 2, step = (Math.PI * 2) / M.n;
      for (let i = 0; i < 400 && p.stamps.length; i++) { const q = turn(0 - p.rot - p.phase) / step, id = ((Math.round(q) % M.n) + M.n) % M.n; if (Math.abs(q - Math.round(q)) < 0.12 && !p.stamps.some((x) => x.id === id)) break; await wait(8); }
      const a = px(...game.onSkin(s, 0)); ev("pointerdown", a); await wait(30); ev("pointerup", a); continue;
    }
    if (t.do === "glaze" || t.do === "fire") { // botirib turadi, keyin xumdonga
      const vat = low(px(Y.vat.x, Y.milkY, Y.vat.z)), from = t.p === p && p ? hub() : px(Y.vat.x, Y.milkY, Y.vat.z), q = t.p || game.vat, i = game.kiln.indexOf(null);
      ev("pointerdown", from); for (let k = 0; k <= 1; k += 0.07 / pace) { ev("pointermove", mix(from, vat, k)); await wait(16); }
      for (let k = 0; k < 150 && q.glaze < 1; k++) { ev("pointermove", vat); await wait(16); }
      const to = i < 0 ? vat : low(game.slotAt(i)); for (let k = 0; k <= 1; k += 0.06 / pace) { ev("pointermove", mix(vat, to, k)); await wait(16); } ev("pointermove", to); await wait(40); ev("pointerup", to);
    }
    if (t.do === "log") await drag(px(Y.logs.x, 0, Y.logs.z), low(game.slotAt(Math.floor(game.kiln.length / 2))));
    if (t.do === "serve") await drag(game.slotAt(t.i), low(px([-1.4, 0, 1.4][t.g.i], 1.3, -2.75)), 380);
    if (t.do === "junk") { await drag(t.p ? hub() : game.slotAt(t.i), low(clay()), 380); await wait(400); }
    await wait(gap * pace);
  }
};
window.pizzaiolo = async (m, { gap = 160, pace = 1, stop = () => false, log = [] } = {}) => {
  const { K, game } = m.debug, { kit } = game, box = K.box, { path } = finger1(K, pace);
  const tap = (p) => path(() => p, 60), btn = async (a) => { const b = K.box.querySelector(`.pz-bar [data-a=${a}]`); if (b && !b.disabled) await touch(b); };
  // kurak dastasini ushlab, tepaga surish
  const push = async (a) => { const b = K.box.querySelector(`.pz-bar [data-grab=${a}]`); if (!b || b.disabled) return; const r = b.getBoundingClientRect(), o = box.getBoundingClientRect(), x = r.left - o.left + r.width / 2, y = r.top - o.top + r.height / 2; await path((q) => [x, y - q * o.height * 0.2], 380); };
  const bin = async (k) => { const b = kit.bins.find((x) => x.k === k); await tap(kit.screen(b.x, 0.1, b.z)); await wait(gap); };
  for (let n = 0; !stop(); ) {
    const s = game.state, k = game.task(), cur = s.cur, at = game.spot;
    if (k === "wait" || k === "show" || !(K.playing || s.day.on)) { await wait(50); continue; }
    if (k === "dough") { let w = 0; for (let i = 0; i < 72; i++) if (cur.dough.r[i] < cur.dough.r[w]) w = i; const a = (w / 72) * 6.283, c = cur.r; await path((q) => at(Math.cos(a) * (0.1 + q * (c + 0.2)), Math.sin(a) * (0.1 + q * (c + 0.2))), 230); }
    else if (["red", "white", "bbq"].includes(k)) { if (s.tool !== k) await bin(k); await path((q) => { const r = 0.05 + q * 1.13, a = q * 25; return at(Math.cos(a) * r, Math.sin(a) * r); }, 2300); }
    else if (k === "cheese") { if (s.tool !== k) await bin(k); await path((q) => { const r = 0.95 * Math.sqrt(1 - Math.abs(1 - 2 * q)) + 0.1, a = q * 22; return at(Math.cos(a) * r, Math.sin(a) * r); }, 2400); }
    else if (k === "bake") await push("bake"), await wait(900);
    else if (k === "oven") {
      const i = s.oven.reduce((b, p, j) => (p && !p.busy && (b < 0 || p.done > s.oven[b].done) ? j : b), -1), p = s.oven[i], goal = { light: 0.82, mid: 1, crisp: 1.2 }[p.guest?.o.bake || "mid"];
      const q = kit.slotAt(i), [x, y] = kit.screen(q.x, 0.2, q.z + 1);
      if (p.done > goal - 0.02) { await path((e) => [x, y + e * box.clientHeight * 0.27], 360); await wait(1300); } else { await path((e) => [x - 34 + e * 68, y], 260); }
    }
    else if (k === "back" || k === "full") await btn(k === "full" ? "oven" : "make");
    else if (k === "cut") { const a = game.guide(s.board)[0] + (s.board.rot || 0); await path((q) => at(Math.cos(a) * (-1.75 + 3.5 * q), Math.sin(a) * (-1.75 + 3.5 * q)), 420); }
    else if (k === "bell") { await push("serve"); log.push([+K.t.toFixed(1), s.money]); }
    else { if (s.tool !== k) await bin(k); const i = n++, r = 0.25 + 0.75 * Math.sqrt(((i * 7) % 11) / 11); await tap(at(Math.cos(i * 2.4) * r, Math.sin(i * 2.4) * r)); }
    await wait(gap);
  }
};
