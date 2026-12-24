// Hunarmandlik o'yinlarining umumiy qismi: mijozlar, sabr, baho, pul, robot, yozuvlar va "o'z biznesim" kuni.
// O'yin moduli faqat sahnasini, qo'l harakatlarini va bahosini yozadi. Ishlatish: const C = craft(K, ctx, { ... }).
import { clamp } from "./kit.js";
import { sfx, tune } from "./sfx.js";
import { person } from "./pizza-people.js";
import { pay, starsOf } from "./craft-sim.js";
import { bankOf, lobby, report, patience, fmt } from "./shop.js";

export const ease = (k) => k * k * (3 - 2 * k), back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, any = (l) => l[Math.floor(Math.random() * l.length)];

/** G: {
 *   S — sahna (craft-3d.js), biz, hall — mijozlar turadigan guruh, seats: [x, ...], door: [kirish x, chiqish x], head(g) → [px, py],
 *   card(o) → chek ichi, parts: {kalit: nom}, says: {5,4,3}, grumble: {kalit: gap, late}, wait — dueldagi sabr,
 *   botTime: [eng kam, eng ko'p], botFirst? — birinchi buyurtmaga ketadigan vaqt, botPic(f, buyurtma, nechanchi), snap() → raqibga yuboriladigan holat, mini(g, holat) — 88×88 rasm,
 *   come?(g), lost?(g), open?(), close?(), idle?(bo'shmi) } */
export function craft(K, ctx, G) {
  const B = G.biz, S = G.S, own = !!ctx.career, bank = bankOf(B, ctx.api), gear = own ? B.gear(bank.d) : B.FAIR, music = own && bank.d.up.music ? tune() : null;

  // ───────────── yozuvlar ─────────────
  const ui = document.createElement("div");
  ui.className = `pz craft ${B.key}${G.seats.length > 1 ? "" : " solo"}`;
  ui.innerHTML = `<div class="pz-hud"><b></b><span></span><b></b></div><div class="pz-says"></div><div class="pz-rail"></div><p class="pz-tip" role="status"></p><div class="pz-marks"></div><div class="pz-bar"></div><div class="pz-end" hidden></div><i class="pz-hand">👆</i>`;
  K.box.append(ui);
  const [hud, says, rail, tipEl, marks, bar, end, hand] = ui.children, setHtml = (n, h) => { if (n.sig !== h) { n.sig = h; n.innerHTML = h; return true; } };
  ui.addEventListener("pointerdown", (e) => { if (e.target.closest("button, .pz-panel, .pz-end, .cr-slide")) e.stopPropagation(); }); // tugma bosilganda o'yin maydoni barmoqni "ushlab" olmasin
  ui.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) { C.touched = C.clock; C.acts[b.dataset.a]?.(b.dataset.i, b); } });
  let tipT = 0, hudT = 0, seen = 0, money = 0, combo = 0, served = 0, foe = null, fast = false, panelOn = false;
  const tip = (text, hold = 2.6) => { if (text) tipEl.textContent = text; tipEl.classList.toggle("on", !!text); tipT = hold; };

  // ───────────── vaqt bilan ishlash ─────────────
  const jobs = [];
  /** s soniya davomida f(0..1) chaqiriladi, tugagach va'da bajariladi. */
  const tween = (s, f = () => {}) => new Promise((ok) => jobs.push({ t: 0, s, f, ok }));
  const runJobs = (dt) => { for (const j of [...jobs]) { j.t += fast ? dt * 6 : dt; const k = Math.min(1, j.t / j.s); j.f(k); if (k >= 1) { jobs.splice(jobs.indexOf(j), 1); j.ok(); } } };

  // ───────────── mijozlar ─────────────
  const guests = G.seats.map(() => null), gone = [], order = G.seats.map((x, i) => i).sort((a, b) => Math.abs(G.seats[a]) - Math.abs(G.seats[b]));
  const day = { on: false, plan: null, i: 0, next: 0, income: 0, tips: 0, served: 0, lost: 0, stars: 0 }, queue = own ? [] : B.queue(K.R);
  let qi = 0;
  const live = () => (own ? day.on : K.playing);
  const speak = (g, text, s = 3.6) => { for (const x of [...guests, ...gone]) if (x && x !== g && x.said > 0) x.said = 0; g.bub.textContent = text; g.bub.classList.add("on"); g.said = s; sfx("mumble", { pitch: g.voice, vol: 0.8 }); };
  function welcome(o, i, wait) {
    const man = person(o.who), g = (guests[i] = { o, man, i, wait, left: wait, said: 0, voice: 0.7 + Math.random() * 0.8 });
    G.hall.add(man.root);
    man.root.position.z = -3.9; man.x = G.door[0]; man.tx = G.seats[i];
    says.append((g.bub = Object.assign(document.createElement("div"), { className: "pz-bub" })));
    g.tag = Object.assign(document.createElement("button"), { className: "pz-t", innerHTML: `<i><u></u></i>${G.card(o)}` });
    g.tag.dataset.a = "guest"; g.tag.dataset.i = i; g.tag.style.gridColumn = i + 1;
    rail.append(g.tag);
    sfx("door", { vol: 0.8 });
    G.come?.(g);
  }
  function leave(g, mood = "calm") {
    guests[g.i] = null;
    g.tag.remove();
    Object.assign(g.man, { act: "idle", mood, tx: G.door[1] });
    gone.push(g);
    if (own && day.on) day.next = Math.min(day.next, 2);
  }
  const waiting = () => guests.filter((g) => g && !g.done && Math.abs(g.man.tx - g.man.x) < 1).sort((a, b) => a.left / a.wait - b.left / b.wait);

  /** Kutilmagan topilma: pul darrov qo'shiladi. */
  function gift(n, x, y) { if (own || !K.done) money += n; if (own) { day.income += n; bank.earn(n); } else if (!K.done) bank.earn(n); coins(3, x, y); float(`🪙 +${n}`, x, y - 24, "gold"); sfx("coin"); }

  /** Baho → pul, kayfiyat, gap. j = grade(...) */
  function settle(g, j) {
    const left = clamp(g.left / g.wait, 0, 1), late = left < 0.12 && j.stars < 5, good = j.stars >= 4, bad = j.stars <= 2;
    combo = good ? combo + 1 : 0;
    const p = pay(g.o, j, left, { tip: gear.tip, combo: combo - 1 });
    if (!Number.isFinite(p.sum)) throw new Error(`Baho hisoblanmadi: ${JSON.stringify(j)}`);
    if (own || !K.done) money += p.sum; // vaqt tugagach berilgani hisobga kirmaydi: natija allaqachon yuborilgan
    served++;
    if (own) { bank.d.n++; bank.d.stars += j.stars; if (j.stars === 5) bank.d.five++; bank.earn(p.sum); day.income += p.sum; day.tips += p.tip; day.served++; day.stars += j.stars; } else if (!K.done) bank.earn(p.sum);
    if (C.hints) C.hints--;
    g.done = true;
    Object.assign(g.man, { act: good ? "cheer" : bad ? "mad" : "idle", mood: good ? "wow" : bad ? (j.stars === 1 ? "yuck" : "mad") : "calm", look: 0 });
    if (good) g.man.hop();
    speak(g, j.stars >= 3 && !(j.stars === 3 && Object.keys(G.parts).some((k) => j[k] < 0.4)) ? any(G.says[j.stars]) : late ? G.grumble.late : G.grumble[j.worst], 5);
    const [x, y] = G.head(g);
    coins(clamp(Math.round(p.sum / 7), 3, 10), x, y + 20); sfx("cash");
    if (combo > 1) K.say(`🔥 Kombo ×${combo}`, "#ff9a3f");
    return { ...p, good, bad };
  }
  /** Katta baho oynasi: yulduzlar, qismlar, pul. Ekranga bosilsa tezroq o'tadi. */
  async function panel(j, p, hold = own ? 2.4 : 1.5) {
    panelOn = true; fast = false; tip("");
    end.hidden = false;
    end.innerHTML = `<div class="pz-stars">${stars(j.stars)}</div><div class="pz-parts">${Object.keys(G.parts).filter((k) => j[k] !== undefined).map((k) => `<span><small>${G.parts[k]}</small><i><u style="--v:${j[k].toFixed(2)};--c:${j[k] > 0.75 ? "#2ee59d" : j[k] > 0.45 ? "#ffd23f" : "#ff5470"}"></u></i></span>`).join("")}</div><div class="pz-pay">+${p.sum} ming${p.tip ? `<small>choychaqa ${p.tip}</small>` : ""}</div>`;
    end.onclick = () => (fast = true);
    for (let i = 1; i <= j.stars; i++) setTimeout(() => panelOn && sfx("star", { pitch: 1 + i * 0.12 }), i * 110);
    await tween(hold);
    end.hidden = true; end.innerHTML = "";
    panelOn = fast = false;
  }
  const stars = (n) => [1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? "" : "no"}" style="--i:${i}">★</i>`).join("");
  /** Kichik baho: mijoz boshi ustida suzib chiqadi (o'yin to'xtamaydi). */
  function float(html, x, y, cls = "") {
    const n = ui.appendChild(Object.assign(document.createElement("div"), { className: `cr-float ${cls}`, innerHTML: html }));
    n.style.left = `${clamp(x, 60, C.w - 60)}px`; n.style.top = `${Math.max(70, y)}px`;
    setTimeout(() => n.remove(), 1500);
  }
  function coins(n, x, y) {
    const o = ui.getBoundingClientRect(), t = hud.firstChild.getBoundingClientRect(), tx = t.left - o.left + 8, ty = t.top - o.top + 4;
    for (let i = 0; i < n; i++) {
      const c = ui.appendChild(Object.assign(document.createElement("i"), { className: "cr-coin", textContent: "🪙" })), a = Math.random() * 6.28, r = 24 + Math.random() * 46;
      c.animate([{ transform: `translate(${x}px,${y}px) scale(.3)` }, { transform: `translate(${x + Math.cos(a) * r}px,${y + Math.sin(a) * r}px) scale(1.15)`, offset: 0.4, easing: "cubic-bezier(.5,0,.8,.4)" }, { transform: `translate(${tx}px,${ty}px) scale(.6)` }], { duration: 640 + i * 55, easing: "cubic-bezier(.2,.8,.3,1)" })
        .onfinish = () => { c.remove(); sfx("coin", { vol: 0.35 }); hud.firstChild.animate([{ transform: "scale(1.18)" }, { transform: "none" }], 160); };
    }
  }

  // ───────────── raqib: uning ishi kichik rasmda jonli ko'rinadi ─────────────
  function mini() {
    const c = hud.children[2].querySelector("canvas"), e = K.bot ? bot.pic() : foe, sig = JSON.stringify(e);
    if (!c || mini.sig === sig) return;
    mini.sig = sig;
    const g = c.getContext("2d");
    g.clearRect(0, 0, 88, 88);
    if (e && typeof e === "object") { g.save(); G.mini(g, e); g.restore(); }
  }
  const bot = K.bot && (() => {
    const long = () => G.botTime[0] + Math.random() * (G.botTime[1] - G.botTime[0]), b = { v: 0, i: 0, t: 0, T: G.botFirst || G.botTime[1] };
    return {
      step(dt) { if ((b.t += dt) < b.T) return; const o = queue[b.i++ % queue.length], total = 0.6 + Math.random() * 0.36; b.v += pay(o, { total, stars: starsOf(total) }, 0.45).sum; b.t = 0; b.T = long(); },
      pose: () => [0], value: () => b.v, pic: () => G.botPic(clamp(b.t / b.T, 0, 1), queue[b.i % queue.length], b.i),
    };
  })();

  // ───────────── "o'z biznesim" kuni ─────────────
  const opts = { G: B, store: bank, icons: {}, changed: false, start: openDay, reload: () => ctx.reload?.() };
  function openDay() {
    Object.assign(day, { on: true, plan: B.plan(bank.d), i: 0, next: 0.4, income: 0, tips: 0, served: 0, lost: 0, stars: 0 });
    combo = 0; C.touched = C.clock;
    music?.on(); G.open?.();
    K.say(`${bank.d.day}-kun: ${day.plan.title}`, "#ffe9b8");
  }
  async function closeDay() {
    day.on = false;
    music?.off(); G.close?.(); tip("");
    const ok = day.income >= day.plan.goal, bonus = ok ? Math.round(day.plan.goal * 0.25) : 0, r = { ...day, all: day.plan.list.length, goal: day.plan.goal, bonus };
    bank.d.day++;
    if (bonus) bank.earn(bonus);
    bank.save(true);
    await tween(0.9);
    report(ui, opts, r);
  }
  function flow(dt) { // kim qachon keladi va kimning sabri tugaydi
    if (!own && K.done) return;
    if (own ? day.on : K.t > -3.2) {
      day.next -= dt;
      const i = order.find((k) => !guests[k]), more = own ? day.i < day.plan.list.length : true, n = guests.filter(Boolean).length;
      if (own && !n && day.next > 1.2) day.next = 1.2;
      if (i !== undefined && more && !panelOn && day.next <= 0 && !C.busy) {
        welcome(own ? day.plan.list[day.i++] : queue[qi++ % queue.length], i, own ? day.plan.wait * patience() : G.wait);
        day.next = own ? day.plan.gap : qi < G.seats.length ? 1.2 : 1.6;
      }
      if (own && !more && !n && !panelOn && !C.busy && !gone.length) closeDay();
    }
    for (const g of guests) {
      if (!g || g.done || panelOn || !live() || Math.abs(g.man.tx - g.man.x) > 0.3) continue;
      if (!g.met && !guests.some((x) => x && x.said > 1)) { g.met = true; speak(g, g.o.line); }
      g.left -= dt;
      const k = g.left / g.wait;
      g.man.mood = k > 0.5 ? "calm" : k > 0.22 ? "wait" : "mad";
      g.man.act = k > 0.5 ? "idle" : k > 0.22 ? "tap" : "mad";
      if (k < 0.22 && !g.warn) { g.warn = true; speak(g, any(["Hey, qancha kutaman?!", "Tezroq bo'ling-da!", "Ketib qolaman-a!"]), 2.5); }
      if (g.left <= 0) { speak(g, G.grumble.late, 2.5); combo = 0; if (own) day.lost++; G.lost?.(g); leave(g, "mad"); tip("Mijoz ketib qoldi 😞"); }
    }
  }

  // ───────────── har kadr ─────────────
  let slow = 0, frames = 0, level = 0;
  function pace(dt) { // sekin telefonda sifatni biroz tushiramiz
    if (C.clock < 3 || dt > 0.09 || document.hidden) return;
    slow += dt;
    if (++frames < 60) return;
    if (slow / 60 > 0.027 && level < 3) { level++; if (level < 3) S.renderer.setPixelRatio(Math.max(1, S.renderer.getPixelRatio() * 0.75)), S.renderer.setSize(C.w, C.h, false); else S.light.castShadow = false; }
    slow = frames = 0;
  }
  function paint() {
    seen += (money - seen) * 0.12;
    if (own) { hud.children[0].textContent = `💰 ${fmt(bank.d.money)}`; hud.children[1].textContent = day.on ? `${bank.d.day}-kun · 🙋 ${day.served + day.lost}/${day.plan.list.length}` : ""; hud.children[2].textContent = day.on ? `🎯 ${fmt(day.income)}/${fmt(day.plan.goal)}` : ""; }
    else {
      const left = Math.max(0, Math.ceil(K.len - Math.max(0, K.t)));
      hud.children[0].textContent = `💰 ${Math.round(seen)}`; hud.children[1].textContent = `⏱️ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; hud.children[1].classList.toggle("hot", left <= 15);
      if (setHtml(hud.children[2], `<canvas width="88" height="88"></canvas><span>${K.coop ? `Jami<br>${money + K.opp.v}/${ctx.target}` : `${K.who}<br>💰 ${K.opp.v}`}</span>`)) mini.sig = "";
      mini();
    }
    C.flat = C.h < 430 && C.w > C.h * 1.5;
    ui.classList.toggle("flat", C.flat);
    K.box.classList.toggle("idle", !live() || panelOn);
    rail.style.opacity = panelOn ? 0 : 1;
    for (const g of [...guests, ...gone]) {
      if (!g) continue;
      if (!g.done && guests.includes(g)) { const k = clamp(g.left / g.wait, 0, 1); g.tag.firstChild.firstChild.style.cssText = `transform:scaleX(${k.toFixed(3)});background:${k > 0.5 ? "#2ee59d" : k > 0.22 ? "#ffb020" : "#ff5470"}`; }
      if (g.said > 0) { const [x, y] = G.head(g), w = g.bub.offsetWidth, h = g.bub.offsetHeight; g.bub.style.transform = `translate(${clamp(x + (G.say?.[0] ?? -w / 2), 6, C.w - w - 6).toFixed(0)}px,${Math.max(46, y + (G.say?.[1] ?? -h - 10)).toFixed(0)}px)`; }
    }
  }

  const C = {
    K, G, own, bank, gear, day, guests, gone, queue, ui, bar, marks, rail, end, tipEl, acts: {}, clock: 0, touched: 0, hints: own ? Math.max(0, 2 - bank.d.n) : 1, busy: false, flat: false, w: 1, h: 1,
    tip, tween, speak, leave, waiting, gift, settle, panel, float, coins, setHtml, live, openDay, stars,
    /** Kun boshlanmaganda sahna oynadan yuqorida, peshlavhasi bilan ko'rinadi. */
    get rest() { return { top: 60, bottom: C.flat ? 14 : C.h * 0.44, left: 0, right: 0 }; },
    get money() { return money; }, get served() { return served; }, get combo() { return combo; }, get panelOn() { return panelOn; }, skip() { fast = true; },
    /** Yangi o'yinchiga qayerni bosishni ko'rsatadigan qo'l: [px, py] yoki null. */
    point(q) { hand.style.opacity = q ? 1 : 0; if (q) hand.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; },
    /** Oxirigacha surib yuboriladigan tasma: ishni topshirish ham qo'l bilan bo'ladi. */
    slider(text, done) {
      const n = Object.assign(document.createElement("div"), { className: "cr-slide", innerHTML: `<span></span><i>➜</i>` });
      let id = null, x0 = 0;
      n.firstChild.textContent = text;
      const set = (k) => n.style.setProperty("--k", k);
      n.onpointerdown = (e) => { if (n.classList.contains("off")) return; try { n.setPointerCapture(e.pointerId); } catch { /* sun'iy hodisa */ } id = e.pointerId; x0 = e.clientX; n.classList.add("drag"); C.touched = C.clock; };
      n.onpointermove = (e) => { if (e.pointerId !== id) return; const k = clamp((e.clientX - x0) / Math.max(60, n.clientWidth - 62), 0, 1); set(k); if (k > 0.94) { id = null; n.classList.remove("drag"); set(0); navigator.vibrate?.(15); done(); } };
      n.onpointerup = n.onpointercancel = () => { id = null; n.classList.remove("drag"); set(0); };
      n.done = done;
      return n;
    },
    /** Kadr boshida: vaqt, mijozlar, navbat. */
    tick(dt) {
      C.clock += dt; C.w = K.el.clientWidth || 1; C.h = K.el.clientHeight || 1;
      runJobs(dt); flow(dt);
      for (const g of [...guests, ...gone]) {
        if (!g) continue;
        g.man.update(dt, C.clock);
        g.said -= dt; if (g.said <= 0 && g.said > -1) { g.bub.classList.remove("on"); g.said = -2; }
        if (!g.done && Math.random() < dt * 0.4) g.man.look = any([-1, 0, 0, 1]);
      }
      for (const g of gone.filter((x) => Math.abs(x.man.x - G.door[1]) < 0.3)) { gone.splice(gone.indexOf(g), 1); g.man.dispose(); g.bub.remove(); }
      if (tipT > 0 && (tipT -= dt) <= 0) tipEl.classList.remove("on");
    },
    /** Kadr oxirida: yozuvlar va sifat. */
    paint(dt) { paint(); pace(dt); },
    /** kit.js kutadigan umumiy qism. */
    game: { bot, value: () => Math.round(money), pose: () => [0], extra: () => G.snap(), onExtra(e) { foe = e; }, destroy() { music?.off(); bank.flush(); for (const g of [...guests, ...gone]) g?.man.dispose(); S.destroy(); } },
  };
  C.w = K.el.clientWidth || 1; C.h = K.el.clientHeight || 1;
  if (own) queueMicrotask(() => lobby(ui, opts));
  return C;
}
