// Jonli o'yinlarning umumiy qismi: sanoq, HUD, boshqaruv, vaqt, raqibni ko'rsatish, robot va natija.
// O'yin moduli faqat o'z qoidasi va rasmini yozadi:
//   run(el, ctx, { len, icon, hint, unit?, box?, stick?, angles?, steps?, hud? }, (K) => o'yin)   hud: false — yozuvlarni o'yinning o'zi chizadi
//   o'yin = { step(dt, t), draw(dt, t), pose(), value(), bot?: { step(dt, t), pose(), value() }, extra?(), onExtra?(e), destroy?() }
import { sfx } from "./sfx.js";
import { player } from "./net.js";

export const COL = ["#ff5470", "#4da3ff"];
const STEP = 1 / 120, WAIT = 25; // WAIT — tugagach raqib natijasini shuncha soniya kutamiz

export function rng(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
export const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

const KEYS = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", Space: "go", Enter: "go" };

export function run(el, ctx, o, make) {
  const me = ctx.me, other = 1 - me, who = ctx.bot ? "Robot" : ctx.coop ? "Sherik" : "Raqib";
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:absolute;inset:0;display:grid;place-items:center;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden";
  const box = document.createElement("div");
  box.style.cssText = `position:relative;overflow:hidden;width:100%;height:100%;${o.box ? "border-radius:16px" : ""}`;
  wrap.append(box);
  el.append(wrap);

  const K = {
    el, box, ctx, me, other, coop: !!ctx.coop, bot: !!ctx.bot, R: rng(ctx.seed), col: COL[me], ocol: COL[other], who,
    W: o.box?.[0] || 400, H: o.box?.[1] || 600, t: -4, playing: false, done: false, over: false,
    opp: { p: null, v: 0 }, keys: {}, ptr: null, shake: 0,
    /** Boshqaruv yo'nalishi [x, y] (−1..1, y pastga): klaviatura yoki barmoq bilan sudrash. */
    dir() {
      const k = K.keys, x = (k.r ? 1 : 0) - (k.l ? 1 : 0), y = (k.d ? 1 : 0) - (k.u ? 1 : 0), n = Math.hypot(x, y) || 1;
      return x || y ? [x / n, y / n] : stick;
    },
    /** Ekran o'rtasida bir lahzalik katta yozuv. */
    say(text, color = "#ffd23f") {
      pop.textContent = text;
      pop.style.color = color;
      pop.classList.remove("pop");
      void pop.offsetWidth;
      pop.classList.add("pop");
      pop.style.opacity = 1;
      clearTimeout(pop.t);
      pop.t = setTimeout(() => (pop.style.opacity = 0), 800);
    },
    flash(color = "#fff", a = 0.35) {
      flashEl.style.cssText += `;background:${color};transition:none;opacity:${a}`;
      requestAnimationFrame(() => requestAnimationFrame(() => (flashEl.style.cssText += ";transition:opacity .4s;opacity:0")));
    },
  };

  // 2D o'yinlar uchun tiniq kanva; box berilsa — o'lcham qat'iy, bo'lmasa butun maydonni egallaydi
  let fit = () => {};
  if (o.dim !== 3) {
    const c = box.appendChild(document.createElement("canvas"));
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    K.g = c.getContext("2d");
    fit = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      if (o.box) {
        const s = Math.min(w / K.W, h / K.H);
        box.style.width = `${K.W * s}px`;
        box.style.height = `${K.H * s}px`;
      } else {
        const s = Math.min(w, h) / 400;
        K.W = w / s;
        K.H = h / s;
      }
      const dpr = Math.min(devicePixelRatio || 1, 2), bw = o.box ? K.W * Math.min(w / K.W, h / K.H) : w;
      c.width = Math.round(bw * dpr);
      c.height = Math.round((c.width * K.H) / K.W);
      K.scale = c.width / K.W;
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    K.ro = ro;
    fit();
  }

  const hud = document.createElement("div");
  hud.className = o.hud === false ? "hud bare" : "hud";
  hud.innerHTML = `<div class="tl"></div><div class="tr"></div><div class="bottom kit"></div><div class="center"></div>
    <div class="lead"><i style="background:${COL[me]}"></i><i style="background:${COL[other]}"></i></div>
    <div class="stick" hidden><i></i></div><div class="kflash"></div><div class="kpop"></div>`;
  const [tl, tr, bottom, center, lead, stickEl, flashEl, pop] = hud.children;

  // ── boshqaruv ──
  let stick = [0, 0], from = null;
  const at = (e) => {
    const b = box.getBoundingClientRect();
    return { x: ((e.clientX - b.left) / b.width) * K.W, y: ((e.clientY - b.top) / b.height) * K.H, px: e.clientX - b.left, py: e.clientY - b.top, id: e.pointerId };
  };
  box.onpointerdown = (e) => {
    try { box.setPointerCapture(e.pointerId); } catch { /* sun'iy hodisa */ }
    K.ptr = from = at(e);
    if (o.stick) {
      stickEl.hidden = false;
      stickEl.style.left = `${from.px}px`;
      stickEl.style.top = `${from.py}px`;
      stickEl.firstChild.style.transform = "";
    }
    game.down?.(K.ptr);
  };
  box.onpointermove = (e) => {
    if (!from || e.pointerId !== from.id) return;
    K.ptr = at(e);
    if (o.stick) {
      const dx = K.ptr.px - from.px, dy = K.ptr.py - from.py, n = Math.hypot(dx, dy), m = Math.min(1, n / 48);
      stick = n < 4 ? [0, 0] : [(dx / n) * m, (dy / n) * m];
      stickEl.firstChild.style.transform = `translate(${stick[0] * 34}px,${stick[1] * 34}px)`;
    }
    game.move?.(K.ptr, from);
  };
  box.onpointerup = box.onpointercancel = (e) => {
    if (!from || e.pointerId !== from.id) return;
    const f = from;
    game.up?.(at(e), f);
    K.ptr = from = null;
    stick = [0, 0];
    stickEl.hidden = true;
  };
  const onKey = (e) => {
    const k = KEYS[e.code];
    if (!k || /INPUT|TEXTAREA/.test(e.target?.tagName)) return;
    e.preventDefault();
    const on = e.type === "keydown";
    if (on && !K.keys[k]) game.key?.(k);
    if (!on && K.keys[k]) game.keyup?.(k);
    K.keys[k] = on;
  };
  const onBlur = () => (K.keys = {});
  addEventListener("keydown", onKey);
  addEventListener("keyup", onKey);
  addEventListener("blur", onBlur);

  const game = make(K);
  box.append(hud);
  const ghost = player({ angles: o.angles, steps: o.steps });
  const target = ctx.target || 0, unit = o.unit || "";
  let raf = 0, last = performance.now(), acc = 0, lastCount = null, botDone = false, asked = false, tick = 0, total = false;

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = clamp((now - last) / 1000, 0, 0.1), t = (K.t = ctx.now() - ctx.t0);
    last = now;
    K.playing = t >= 0 && t < o.len && !K.done && !K.over;
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      if (K.playing) game.step(STEP, t);
      if (K.bot && t >= 0 && t < o.len && !K.over) game.bot.step(STEP, t);
    }
    if (K.bot) {
      K.opp.p = game.bot.pose();
      K.opp.v = game.bot.value();
      if (t >= o.len && !botDone) { botDone = true; ctx.finishBot(Math.max(0, K.opp.v)); }
    } else {
      const p = ghost.at(ctx.now(), dt);
      if (p) K.opp.p = p;
    }
    if (t >= o.len && !K.done) { K.done = true; ctx.finish(Math.max(0, game.value())); sfx("horn"); }
    if (K.done && !K.over && !asked && !K.bot && t > o.len + WAIT) { asked = true; ctx.timeout(); }

    K.shake = Math.max(0, K.shake - dt * 2);
    const sh = K.shake * 14;
    box.style.transform = sh > 0.3 ? `translate(${((Math.random() - 0.5) * sh).toFixed(1)}px,${((Math.random() - 0.5) * sh).toFixed(1)}px)` : "";
    game.draw(dt, t);

    // HUD
    const v = game.value(), left = Math.max(0, Math.ceil(o.len - Math.max(0, t)));
    tl.textContent = `${o.icon} ${v}${unit}${game.note ? `  ${game.note()}` : ""}`;
    tr.textContent = K.coop ? `Jami: ${v + K.opp.v} / ${target}` : `${who}: ${K.opp.v}${unit}`;
    if (K.coop && !total && v + K.opp.v >= target && t > 0) { total = true; K.say("🎉 Maqsad bajarildi!", "#2ee59d"); sfx("win"); }
    const top = K.coop ? Math.max(target, v + K.opp.v) : Math.max(1, v, K.opp.v);
    lead.children[0].style.height = `${(v / top) * 100}%`;
    lead.children[1].style.height = `${(K.opp.v / top) * 100}%`;
    if (t > o.len - 6 && left < 6 && left > 0 && left !== tick) { tick = left; sfx("beep", { vol: 0.6 }); }
    bottom.textContent = t < 5 ? o.hint : `⏱ ${left}s`;
    bottom.style.color = t > o.len - 10 ? "#ff8c9e" : "";
    const count = K.over ? "" : t < -3 ? "Tayyorlaning..." : t < 0 ? String(Math.ceil(-t)) : t < 1 ? "GO!" : K.done ? "⏱ Vaqt tugadi!\nNatijani kutamiz..." : "";
    if (count !== lastCount) {
      if (/^[123]$/.test(count)) sfx("beep");
      if (count === "GO!") sfx("go");
      center.textContent = lastCount = count;
      center.className = `center pop${count.length > 4 ? " small" : ""}`;
    }
  }
  raf = requestAnimationFrame(loop);

  return {
    fast: true,
    get pose() { return game.pose(); },
    get rt() { return { v: game.value(), e: game.extra?.() }; },
    /** Sinov va video yozish uchun: o'yin ichki holati. */
    get debug() { return { K, game }; },
    update(s) {
      K.over = !!s.over;
      if (K.bot) return; // mashqda raqib — mahalliy robot
      const r = s.rt?.[other];
      if (!r) return;
      ghost.push(r.tr);
      if (Number.isFinite(r.v)) K.opp.v = clamp(Math.floor(r.v), 0, 1e5);
      if (r.e != null) game.onExtra?.(r.e);
    },
    destroy() {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKey);
      removeEventListener("blur", onBlur);
      K.ro?.disconnect();
      game.destroy?.();
      el.innerHTML = "";
    },
  };
}
