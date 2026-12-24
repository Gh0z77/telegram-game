// 🍕 3D Pitseriya: xamirni yoyasiz, sousni barmoq bilan surtasiz, pishirasiz, kesasiz va sotasiz.
// Ikki xil o'yin: do'st/robot bilan vaqtga (LEN) va doimiy "Mening pitseriyam" (ctx.career).
import { run, clamp } from "./kit.js";
import { sfx, tune } from "./sfx.js";
import { THREE, kitchen, Pie, CAKE, OVEN, CUT, HALL, FIRE } from "./pizza-3d.js";
import { person, fuse, put, mat } from "./pizza-people.js";
import * as P from "./pizza-sim.js";
import { bankOf, lobby, report, patience, fmt } from "./shop.js";
export const wallet = (api) => bankOf(P.BIZ, api);

const LEN = 150, SPLIT = 0.29, SCALE = 1.7; // SCALE — pishish chizig'i oxiri
const BAKE_ICON = { light: "🌤️", mid: "🔥", crisp: "🌋" };
const pick = (l) => l[Math.floor(Math.random() * l.length)];

export const mount = (el, ctx) => run(el, ctx, { dim: 3, hud: false, len: ctx.career ? Infinity : LEN, icon: "🍕", hint: "" }, (K) => {
  const own = !!ctx.career, bank = wallet(ctx.api), gear = own ? P.gear(bank.d) : P.FAIR;
  const items = [...gear.sauces, "cheese", ...gear.tops], sign = !own ? "BELLA PITSA" : ctx.names[0] ? `${ctx.names[0]} pitseriyasi` : "Mening pitseriyam";
  const kit = kitchen(K, { items, up: own ? bank.d.up : {}, slots: gear.slots, sign }), icons = kit.icons([...new Set([...items, ...(own ? Object.keys({ ...P.SAUCES, ...P.TOPS }) : [])])]);
  const music = own && bank.d.up.music ? tune() : null;

  // ───────────── ekran yozuvlari ─────────────
  const ui = document.createElement("div");
  ui.className = "pz";
  ui.innerHTML = `<div class="pz-hud"><b></b><span></span><b></b></div><div class="pz-says"></div><div class="pz-rail"></div><p class="pz-tip" role="status"></p><div class="pz-marks"></div><div class="pz-ovens"></div><div class="pz-bar"></div><div class="pz-end" hidden></div><i class="pz-hand">👆</i>`;
  K.box.append(ui);
  const [hud, says, rail, tipEl, marks, chips, bar, end, hand] = ui.children, setHtml = (n, h) => { if (n.sig !== h) { n.sig = h; n.innerHTML = h; return true; } };
  let grab = null; // kurak dastasi ushlandi: "bake" yoki "serve" — barmoq bilan surib yuboriladi
  ui.addEventListener("pointerdown", (e) => { const g = e.target.closest("[data-grab]"); if (g && !g.disabled) grab = g.dataset.grab; else if (e.target.closest("button, .pz-panel, .pz-end")) e.stopPropagation(); }); // tugma bosilganda o'yin maydoni barmoqni "ushlab" olmasin
  ui.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) { touched = clock; acts[b.dataset.a]?.(+b.dataset.i, b); } });
  let tipT = 0;
  const tip = (text, hold = 2.6) => { tipEl.textContent = text; tipEl.classList.toggle("on", !!text); tipT = hold; };

  // ───────────── vaqt bilan ishlash ─────────────
  const lobbyCam = () => ({ x: 0, y: kit.w < kit.h ? 0.3 : 1.9, w: 8.6, h: 7.4, el: 7 }); // tor ekranda pastni oyna yopadi — zal yuqoriroqda ko'rinsin
  let clock = 0, fast = false;
  const jobs = [];
  /** s soniya davomida f(0..1) chaqiriladi, tugagach va'da bajariladi. */
  const tween = (s, f = () => {}) => new Promise((ok) => jobs.push({ t: 0, s, f, ok }));
  const runJobs = (dt) => { for (const j of [...jobs]) { j.t += fast ? dt * 6 : dt; const k = Math.min(1, j.t / j.s); j.f(k); if (k >= 1) { jobs.splice(jobs.indexOf(j), 1); j.ok(); } } };
  const ease = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) ** 3;

  // ───────────── holat ─────────────
  let cur = null, board = null, tool = null, lad = { kind: "", load: 0 }, press = null, busy = 0, show = null, money = 0, seen = 0, combo = 0, served = 0, touched = 0, hints = own ? Math.max(0, 2 - bank.d.pizzas) : 1, dirtyShape = 0, coverT = 0, trashAsk = 0;
  const oven = Array(gear.slots).fill(null), guests = [null, null, null], gone = [], pies = new Set();
  const day = { on: false, plan: null, i: 0, next: 0, income: 0, tips: 0, served: 0, stars: 0 };
  const next = P.crowd(K.R), queue = own ? [] : Array.from({ length: 40 }, (_, i) => P.makeOrder(K.R, { lvl: 1 + i * 0.75, sauces: gear.sauces, tops: gear.tops, who: next() }));
  let qi = 0;
  const live = () => (own ? day.on : K.playing);

  // ───────────── mijozlar ─────────────
  function welcome(o, i, wait) {
    const man = person(o.who);
    kit.hall.add(man.root);
    man.root.position.z = -3.9; man.x = 9.5; man.tx = (i - 1) * 2.5;
    const g = (guests[i] = { o, man, i, wait, left: wait, pie: null, said: 0, voice: 0.7 + Math.random() * 0.8 });
    const b = (g.bub = document.createElement("div")); b.className = "pz-bub"; says.append(b);
    const c = (g.tag = document.createElement("button")); c.className = "pz-t"; c.dataset.a = "guest"; c.dataset.i = i;
    c.innerHTML = `<i><u></u></i><span>${ticket(o)}</span><small><span>${BAKE_ICON[o.bake]} ${P.BAKES[o.bake].name}</span><span>✂️ ${o.slices}</span></small>`;
    c.style.gridColumn = i + 1;
    rail.append(c);
    sfx("door", { vol: 0.8 });
  }
  const ticket = (o) => `<img alt="${P.SAUCES[o.sauce].name}" src="${icons[o.sauce]}"><img alt="Pishloq" src="${icons.cheese}">${o.free ? `<em class="pz-free">✨ O'zingiz bilganingizni qiling</em>` : Object.entries(o.top).map(([k, n], i) => `${o.half && i ? "<s>½</s>" : ""}<em data-k="${k}"><img alt="${P.TOPS[k].name}" src="${icons[k]}"><b>${n}</b></em>`).join("")}${o.vip ? "<q>👑</q>" : ""}`;
  const speak = (g, text, s = 3.6) => { for (const x of [...guests, ...gone]) if (x && x !== g && x.said > 0) x.said = 0; g.bub.textContent = text; g.bub.classList.add("on"); g.said = s; sfx("mumble", { pitch: g.voice, vol: 0.8, pan: (g.i - 1) * 0.5 }); };
  function leave(g, mood) {
    guests[g.i] = null;
    g.tag.remove();
    if (g.pie) { g.pie.guest = null; g.pie = null; }
    g.man.act = "idle"; g.man.mood = mood; g.man.tx = -11;
    gone.push(g);
    if (own && day.on) day.next = Math.min(day.next, 2);
  }
  const waiting = () => guests.filter((g) => g && !g.pie && !g.done && Math.abs(g.man.tx - g.man.x) < 1).sort((a, b) => a.left / a.wait - b.left / b.wait);
  const bind = (pie, g) => { if (pie.guest) pie.guest.pie = null; pie.guest = g; if (g) g.pie = pie; };

  // ───────────── stol: yangi xamir ─────────────
  function fresh(g) {
    const pie = (cur = new Pie(gear.r0));
    pies.add(pie);
    bind(pie, g);
    pie.root.position.y = 6;
    pie.busy = true;
    kit.scene.add(pie.root);
    tool = null;
    tween(0.42, (k) => (pie.root.position.y = 6 * (1 - k * k))).then(() => {
      sfx("slap"); kit.S.burst(0, 0.1, 0, { n: 22, colors: ["#fff6e6", "#f3e6cf"], speed: 2.2, up: 1.2, size: 0.05, life: 0.6, g: 5 });
      pie.busy = false;
      return tween(0.4, (k) => pie.shape(0, 1 - Math.sin(k * Math.PI * 2.5) * 0.4 * (1 - k)));
    }).then(() => pie.shape());
  }
  /** Xamir yetarlicha yoyildi. */
  function ready(pie) {
    const r = pie.dough.r, m = pie.dough.mean, was = pie.dough.round;
    for (let i = 0; i < r.length; i++) r[i] += (m - r[i]) * 0.5; // o'zi ham biroz tekislanadi
    pie.set(); pie.shape(); kit.setCrust(pie);
    sfx("perfect"); navigator.vibrate?.(15);
    kit.S.burst(0, 0.3, 0, { n: 26, colors: ["#fff6e6", "#ffe0a0"], speed: 3, up: 1.5, size: 0.06 });
    K.say(was > 0.9 ? "Ideal doira! 👌" : "Xamir tayyor!", "#ffe9b8");
    press = null;
    if (hints) tool = pie.guest?.o.sauce || "red";
  }
  function toss(pie) {
    pie.busy = true; press = null;
    sfx("whoosh", { vol: 0.6 });
    const y = 3.1, a0 = pie.body.rotation.y;
    tween(0.95, (k) => { pie.root.position.y = 4 * y * k * (1 - k); pie.body.rotation.y = a0 + ease(k) * Math.PI * 4; pie.root.rotation.z = Math.sin(k * 9) * 0.16 * (1 - k); pie.shape(Math.sin(k * 16) * 0.16); }).then(() => {
      pie.root.rotation.z = 0; pie.body.rotation.y = 0; pie.dough.toss(); pie.shape(); pie.busy = false;
      sfx("slap"); K.shake = 0.12; K.say("Zo'r irg'itdingiz! 🤌", "#ffd23f");
      kit.S.burst(0, 0.1, 0, { n: 30, colors: ["#fff6e6", "#f3e6cf"], speed: 3, up: 1.6, size: 0.05 });
    });
  }

  // ───────────── pechga qo'yish, chiqarish ─────────────
  const peel = kit.tools.peel.g;
  const place = (pie, x, y, z) => { pie.root.position.set(x, y, z); peel.position.set(x, y - 0.04, z); };
  /** Pitsani qo'l bilan surish: pechga (bake), pechdan (out), mijozga (serve). press.k — qancha surildi (0..1). */
  function slide(kind, p, i = 0) {
    const pie = { bake: cur, serve: board, out: oven[i] }[kind];
    if (!pie || pie.busy || busy || (kind === "bake" && !pie.ready)) return;
    if (kind === "bake" && !oven.includes(null)) return tip("Pech band — avval undagi pitsani chiqaring 🍕");
    if (kind === "out" && board) return tip("Avval taxtadagi pitsani bering");
    if (kind === "bake") { kit.clearPieces(pie); kit.setCrust(null); tool = null; }
    if (kind !== "serve") peel.visible = true;
    press = { mode: "slide", kind, i, pie, y0: p.py, k: 0, at: pie.root.position.clone() };
    sfx("whoosh", { vol: 0.25 });
  }
  const slid = (q, k) => { const way = q.kind === "out" ? 3.4 : -1.7, y = q.at.y + 0.3 * Math.min(1, k * 3); q.pie.root.position.set(q.at.x, y, q.at.z + way * k); if (q.kind !== "serve") peel.position.copy(q.pie.root.position).y -= 0.04; };
  function slideBack(q) { // yetarlicha surilmadi — joyiga qaytadi
    if (q.k < 0.06) tip(q.kind === "out" ? "Pitsani pastga torting ⬇" : "Bosib turib, tepaga suring ⬆", 3);
    q.pie.busy = true;
    tween(0.16, (k) => slid(q, q.k * (1 - k))).then(() => { q.pie.root.position.copy(q.at); q.pie.busy = false; peel.visible = false; if (q.pie === cur) kit.setCrust(cur); });
  }
  async function bake(byHand) {
    const i = oven.indexOf(null), pie = cur;
    if (!pie?.ready || pie.busy) return;
    if (i < 0) return tip("Pech band — avval pitsani chiqaring");
    cur = null; tool = null; press = null; busy++;
    oven[i] = pie; pie.busy = true; pie.rot = 0; pie.told = 0;
    kit.clearPieces(pie); kit.setCrust(null);
    peel.visible = true;
    sfx("whoosh", { vol: 0.35 });
    if (byHand !== true) await tween(0.2, (k) => { place(pie, 0, 0.05 + k * 0.25, 0); peel.position.z = (1 - k) * 5; });
    kit.view = "oven";
    const s = kit.slotAt(i), z0 = pie.root.position.z;
    await tween(0.5, (k) => { const e = ease(k); place(pie, s.x * e, 0.3 + Math.sin(k * Math.PI) * 0.7, z0 + (s.z + 3.6 - z0) * e); });
    await tween(0.32, (k) => place(pie, s.x, 0.3 - 0.25 * k, s.z + 3.6 * (1 - ease(k))));
    sfx("sizzle"); pie.busy = false;
    await tween(0.25, (k) => (peel.position.z = s.z + k * 6));
    peel.visible = false; busy--;
    // keyingi mijoz kutayotgan bo'lsa — stolga qaytamiz (birinchi marta pechda qolib, aylantirishni ko'rsatamiz)
    if (!hints && waiting().length && kit.view === "oven") await tween(0.5), !press && kit.view === "oven" && acts.make();
  }
  async function takeOut(i, byHand) {
    const pie = oven[i];
    if (!pie || pie.busy || busy) return;
    if (board) return tip("Avval taxtadagi pitsani bering");
    busy++; pie.busy = true; board = pie; press = null;
    peel.visible = true;
    const s = kit.slotAt(i);
    if (!byHand) {
      sfx("whoosh", { vol: 0.35 });
      await tween(0.25, (k) => peel.position.set(s.x, 0.02, s.z + 5 * (1 - k)));
      await tween(0.35, (k) => place(pie, s.x, 0.05 + k * 0.3, s.z + 3.6 * ease(k)));
    }
    oven[i] = null; kit.view = "cut";
    await tween(0.6, (k) => { const e = ease(k); place(pie, s.x + (CUT - s.x) * e, 0.35 + Math.sin(k * Math.PI) * 0.8, (s.z + 3.6) * (1 - e)); });
    await tween(0.18, (k) => place(pie, CUT, 0.35 - 0.19 * k, 0));
    sfx("place", { vol: 0.7 }); pie.busy = false;
    await tween(0.2, (k) => (peel.position.z = k * 6));
    peel.visible = false; busy--;
  }

  // ───────────── mijozga berish va baho ─────────────
  const facts = (pie) => ({ round: pie.dough.round, sauce: { ...P.cover(pie.sauce.a, pie.rho), kinds: pie.sauce.kinds }, cheese: P.cover(pie.cheese, pie.rho).cover, pieces: pie.pieces.filter((p) => p.out === undefined), cook: [...pie.cook], cuts: pie.cuts });
  const sliceMesh = () => { const m = new THREE.Mesh(fuse([[put(new THREE.CylinderGeometry(0.72, 0.72, 0.05, 10, 1, false, -0.3, 0.6), 0, 0, -0.35), "#f0b64a"], [put(new THREE.CylinderGeometry(0.8, 0.8, 0.1, 10, 1, false, -0.3, 0.6), 0, 0, -0.35, 0, 0, 0, 1, 1, 1), "#c9823a"], [put(new THREE.CylinderGeometry(0.66, 0.66, 0.112, 10, 1, false, -0.27, 0.54), 0, 0, -0.35), "#f3c055"], [put(new THREE.CylinderGeometry(0.1, 0.1, 0.125, 12), 0.03, 0, 0.05), "#b8321c"]]), mat({ vertexColors: true, roughness: 0.4 })); m.position.set(0, -1.02, 0.16); m.rotation.set(-0.5, 0, 0); return m; };
  async function serve() {
    const pie = board;
    if (!pie || pie.busy || show) return;
    let g = pie.guest;
    if (!g) g = guests.filter((x) => x && !x.done).sort((a, b) => P.judge(facts(pie), b.o).total - P.judge(facts(pie), a.o).total)[0]; // egasi ketib qolgan — eng mos mijozga
    if (!g) return tip("Mijoz yo'q — birozdan keyin keladi");
    bind(pie, g);
    pie.busy = g.done = true;
    const j = P.judge(facts(pie), g.o), left = clamp(g.left / g.wait, 0, 1), at = P.BAKES[g.o.bake].at, late = left < 0.12 && j.stars < 5;
    combo = j.stars >= 4 ? combo + 1 : 0;
    const pay = P.pay(g.o, j, left, { tip: gear.tip, combo: combo - 1 });
    money += pay.sum; served++;
    if (own) { bank.d.pizzas++; bank.d.stars += j.stars; if (j.stars === 5) bank.d.five++; bank.earn(pay.sum); day.income += pay.sum; day.tips += pay.tip; day.served++; day.stars += j.stars; } else if (!K.done) bank.earn(pay.sum);
    if (hints) hints--;
    show = { g, pie, j, pay };
    fast = false;
    sfx("bell"); tween(0.5, (k) => (kit.bell.scale.y = 1 - Math.sin(k * 18) * 0.25 * (1 - k)));
    const z0 = pie.root.position.z;
    await tween(z0 ? 0.08 : 0.22, (k) => pie.part(0.05 * k));
    await tween(0.3, (k) => { pie.root.position.z = z0 - (5 + z0) * k * k; });
    // zalda
    board = null;
    kit.hall.add(pie.root); pie.root.scale.setScalar(0.6); pie.body.rotation.y = 0;
    kit.want = 1; kit.focus = { x: g.man.tx };
    g.bub.classList.remove("on"); tip("");
    g.man.act = "down"; g.man.mood = "wow"; g.man.look = 0;
    await tween(0.45, (k) => pie.root.position.set(g.man.tx, 0.05 + (1 - k) * 1.2, 0.25 + (1 - k) * 2.4));
    sfx("place", { vol: 0.6 });
    for (let i = 0; i < 5; i++) kit.puff(g.man.tx, 0.4, HALL + 0.2, { size: 0.55, a: 0.3, up: 0.9 });
    // bir bo'lak oladi: ikkita kesik orasidagi bo'lak
    const an = pie.cuts.flatMap((c) => { const a = Math.atan2(c[0], -c[1]); return [a, a + Math.PI]; }).map((a) => (a + Math.PI * 4) % (Math.PI * 2)).sort((a, b) => a - b), front = Math.PI / 2;
    const k0 = an.findLastIndex((a) => a <= front), a0 = an[k0] ?? front - 0.45, a1 = an.length ? an[(k0 + 1) % an.length] + (k0 + 1 >= an.length ? Math.PI * 2 : 0) : front + 0.45;
    pie.bite((a0 + a1) / 2, Math.min(1.2, (a1 - a0) / 2));
    const sl = sliceMesh();
    g.man.arms[1].add(sl);
    g.man.act = "eat"; g.man.mood = "calm";
    await tween(own ? 0.35 : 0.25);
    g.man.mood = "chew"; sfx("munch"); kit.S.burst(g.man.tx, 1.4, HALL - 0.8, { n: 10, colors: ["#e8b25a", "#c9823a"], speed: 1.4, up: 1, size: 0.05 });
    await tween(own ? 0.75 : 0.5, (k) => sl.scale.setScalar(1 - 0.45 * k));
    // hukm
    const good = j.stars >= 4, bad = j.stars <= 2;
    g.man.act = good ? "cheer" : bad ? "mad" : "idle"; g.man.mood = good ? "wow" : bad ? (j.stars === 1 ? "yuck" : "mad") : "calm";
    if (good) g.man.hop();
    sl.removeFromParent(); sl.geometry.dispose(); sl.material.dispose();
    const cook = P.avg(pie.cook), why = j.worst === "bake" ? (cook < at ? "raw" : "burnt") : j.worst;
    speak(g, j.stars >= 3 && !(j.stars === 3 && j[j.worst] < 0.4) ? pick(P.SAYS[j.stars]) : late ? P.GRUMBLE.late : P.GRUMBLE[why], 9);
    const names = P.PARTS;
    end.hidden = false;
    end.innerHTML = `<div class="pz-stars">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= j.stars ? "" : "no"}" style="--i:${i}">★</i>`).join("")}</div><div class="pz-parts">${Object.keys(names).map((k) => `<span><small>${names[k]}</small><i><u style="--v:${j[k].toFixed(2)};--c:${j[k] > 0.75 ? "#2ee59d" : j[k] > 0.45 ? "#ffd23f" : "#ff5470"}"></u></i></span>`).join("")}</div><div class="pz-pay">+${pay.sum} ming${pay.tip ? `<small>🪙 choychaqa ${pay.tip}</small>` : ""}</div>`;
    end.onclick = () => (fast = true);
    for (let i = 1; i <= j.stars; i++) setTimeout(() => show && sfx("star", { pitch: 1 + i * 0.12 }), i * 110);
    if (j.stars === 5) { K.shake = 0.15; kit.S.burst(g.man.tx, 2.2, HALL + 0.5, { n: 60, colors: ["#ffd23f", "#ff5470", "#2ee59d", "#4da3ff", "#ffffff"], speed: 5, up: 4, size: 0.12, life: 1.4, g: 6 }); }
    await tween(0.35);
    kit.money(clamp(Math.round(pay.sum / 6), 3, 12), g.man.tx, () => sfx("coin", { vol: 0.5 })); sfx("cash");
    if (combo > 1) K.say(`🔥 Kombo ×${combo}`, "#ff9a3f");
    await tween(own ? 1.9 : 1.15);
    // xayr
    end.hidden = true; end.innerHTML = "";
    show = null; fast = false;
    kit.want = SPLIT; kit.focus = null;
    kit.view = oven.some((p) => p && !p.busy && p.done > 0.8) || (!cur && !waiting().length && oven.some(Boolean)) ? "oven" : "make";
    g.said = 0;
    if (bad) { pie.root.removeFromParent(); pies.delete(pie); pie.dispose(); } else { g.box = pie; pie.root.scale.setScalar(0.42); }
    leave(g, good ? "wow" : bad ? "mad" : "calm");
    if (own) hudT = 0;
  }
  const trash = (pie) => {
    if (!pie || pie.busy) return;
    if (clock - trashAsk > 2.5) { trashAsk = clock; return tip("Pitsani tashlaymi? Yana bir marta bosing 🗑️"); }
    trashAsk = 0; pie.busy = true; press = null; tool = null; bind(pie, null);
    if (pie === cur) { kit.clearPieces(pie); kit.setCrust(null); cur = null; } else board = null;
    sfx("whoosh", { vol: 0.5 });
    const x = pie.root.position.x;
    tween(0.4, (k) => { pie.root.position.set(x + k * 5, 0.2 + Math.sin(k * 3) * 1.4, k * 2); pie.root.rotation.z = -k * 3; }).then(() => { pies.delete(pie); pie.dispose(); });
    if (kit.view === "cut") acts.make();
  };

  // ───────────── tugmalar ─────────────
  const acts = {
    guest(i) { // qaysi mijozning pitsasini yasashni tanlash
      const g = guests[i];
      if (!g || g.done || show) return;
      sfx("click");
      if (g.pie && g.pie !== cur) return tip(oven.includes(g.pie) ? "Uning pitsasi pechda" : "Uning pitsasi taxtada");
      if (cur && !g.pie) bind(cur, g);
      if (kit.view !== "make" && !board) acts.make();
    },
    bake, bell: serve,
    out: (i) => takeOut(i),
    make() { if (show || (busy && kit.view !== "oven")) return; kit.view = "make"; press = null; },
    oven() { if (show || board) return; sfx("click"); kit.view = "oven"; tool = null; press = null; },
    undo() { const p = cur?.pieces.filter((x) => x.out === undefined).at(-1); if (p) { kit.removePiece(cur, p); sfx("pop", { vol: 0.5 }); } },
    trash: () => trash(kit.view === "cut" ? board : cur),
  };

  // ───────────── barmoq ─────────────
  const need = (k) => cur?.guest?.o.top[k] || 0, count = (pie, k) => pie.pieces.reduce((n, p) => n + (p.k === k && p.out === undefined), 0);
  const turn = (n, dx, dz) => { let a = Math.atan2(dx, dz); if (Math.cos(a - kit.tools[n].rot) < 0) a += Math.PI; return a; };
  const lift = (p) => (matchMedia("(pointer: coarse)").matches && p.id !== 1 ? 22 : 0); // telefonda asbob barmoq ostida qolib ketmasin
  function choose(k) {
    if (!cur?.ready) return tip("Avval xamirni yoying");
    tool = tool === k && !P.SAUCES[k] ? null : k;
    const b = kit.bins.find((x) => x.k === k);
    b.bump = 1;
    if (P.SAUCES[k]) { lad = { kind: k, load: gear.load }; sfx("squish", { pitch: 0.8 }); } else sfx("plop", { pitch: 1.4, vol: 0.6 });
  }
  function scatter(x, z) {
    if (Math.hypot(x, z) > cur.r * 1.25) return;
    const k = tool, n = count(cur, k), want = need(k);
    if (press.fresh === false && want && n >= want && !cur.guest?.o.free) { if (!press.full) { press.full = true; sfx("upgrade", { vol: 0.5 }); } return; } // sudrab ketsa, kerakligidan ortiq tushmaydi
    press.fresh = false;
    if (cur.pieces.length >= 34) return tip("Pitsaga boshqa sig'maydi 😄");
    if (!want && !cur.guest?.o.free && !cur.warned) { cur.warned = true; tip("Bu buyurtmada yo'q edi 🤔"); }
    if (kit.drop(cur, k, x, z)) { sfx("whoosh", { vol: 0.08 }); if (want && n + 1 === want) { sfx("star", { pitch: 1.3, vol: 0.7 }); navigator.vibrate?.(12); } }
  }
  const slotNear = (p) => { let best = -1, d = 1e9; oven.forEach((pie, i) => { if (!pie || pie.busy) return; const s = kit.slotAt(i), [x, y] = kit.screen(s.x, 0.2, s.z), q = Math.hypot(p.px - x, p.py - y); if (q < d) { d = q; best = i; } }); return best; };
  const local = (pie, x, z) => { const a = pie.rot || 0; return [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)]; };

  function down(p) {
    touched = clock;
    const g0 = grab;
    grab = null;
    if (show) return void (fast = true);
    if (!live()) return;
    if (g0) return slide(g0, p);
    if (p.py < kit.top) { const x = p.px / kit.w; let b = -1, d = 0.2; guests.forEach((g, i) => { if (!g) return; const q = Math.abs(kit.screen(g.man.x, 1, HALL - 1.9, true)[0] / kit.w - x); if (q < d) { d = q; b = i; } }); if (b >= 0) { acts.guest(b); guests[b]?.man.hop(); } return; }
    const [x, z] = kit.at(p.px, p.py - lift(p));
    if (kit.view === "make") {
      const b = kit.binAt(p.px, p.py);
      if (b) { choose(b.k); press = { mode: "carry", x, z }; return; }
      if (!cur || cur.busy) return;
      if (!cur.ready) press = { mode: "dough", x, z, px: p.px, py: p.py, trail: [[clock, p.px, p.py]], run: 0 };
      else if (!tool) { const m = nextUp(); if (m && m !== "bake") { const q = kit.bins.find((v) => v.k === m); if (q) q.bump = 1.5; tip("👇 Pastdagi idishni tanlang"); } }
      else start(x, z);
    } else if (kit.view === "oven") { const i = slotNear(p); if (i >= 0) press = { mode: "turn", i, px: p.px, x0: p.px, y0: p.py }; }
    else if (board && !board.busy) press = { mode: "cut", x, z, len: 0 };
  }
  function start(x, z) {
    press = { mode: P.SAUCES[tool] ? "sauce" : tool === "cheese" ? "cheese" : "top", x, z, lx: x, lz: z, run: 0 };
    if (press.mode === "sauce" && (lad.kind !== tool || lad.load < gear.load * 0.3)) { lad = { kind: tool, load: gear.load }; const b = kit.bins.find((v) => v.k === tool); b.bump = 1; }
    if (press.mode === "top") scatter(x, z);
  }
  function move(p) {
    if (!press || show) return;
    touched = clock;
    const [x, z] = kit.at(p.px, p.py - lift(p));
    if (press.mode === "slide") { // barmoq qancha yursa, pitsa ham shuncha yuradi
      const q = press;
      q.k = clamp((q.kind === "out" ? p.py - q.y0 : q.y0 - p.py) / (kit.h * 0.17), 0, 1);
      slid(q, q.k);
      if (q.k >= 1) { press = null; navigator.vibrate?.(12); q.kind === "bake" ? bake(true) : q.kind === "serve" ? serve() : takeOut(q.i, true); }
      return;
    }
    if (press.mode === "carry") { if (tool && cur?.ready && Math.hypot(x, z) < cur.r) start(x, z); return; } // idishdan to'g'ri pitsaga sudrash ham mumkin
    if (press.mode === "dough") {
      const dx = x - press.x, dz = z - press.z, L = Math.hypot(dx, dz);
      press.trail.push([clock, p.px, p.py]); if (press.trail.length > 12) press.trail.shift();
      if (L < 0.01) return;
      const near = Math.hypot(x, z) < cur.r + 0.75;
      kit.hold("pin", x, z, { down: near, ang: turn("pin", dx, dz), spin: L * 5 });
      if (near) { cur.dough.pull(x, z, dx, dz); dirtyShape = 1; press.run += L; if (press.run > 0.55) { press.run = 0; sfx("roll"); if (Math.random() < 0.5) kit.S.burst(x, 0.3, z, { n: 3, colors: ["#fff6e6"], speed: 0.9, up: 0.7, size: 0.035, life: 0.5, g: 3 }); } }
    } else if (press.mode === "top") {
      press.run += Math.hypot(x - press.x, z - press.z);
      if (press.run > 0.5) { press.run = 0; scatter(x, z); }
    } else if (press.mode === "turn" && p.py - press.y0 > 18 && p.py - press.y0 > Math.abs(p.px - press.x0) * 1.3) { const i = press.i; press = null; slide("out", p, i); return; } // pastga tortsa — pechdan chiqadi
    else if (press.mode === "turn") { const pie = oven[press.i]; if (pie) { pie.rot -= ((p.px - press.px) / kit.w) * (gear.slots > 1 ? 7 : 5); press.px = p.px; } }
    else if (press.mode === "cut") cutTo(x, z);
    if (press) { press.x = x; press.z = z; }
  }
  function up(p) {
    if (press?.mode === "dough" && cur && !cur.busy && !cur.ready) { // tepaga tez siltansa — havoga otiladi
      const a = press.trail.find(([t]) => clock - t < 0.16) || press.trail[0], v = (a[2] - p.py) / Math.max(0.03, clock - a[0]);
      if (v > 900 && a[2] - p.py > 50 && cur.r > 0.95) toss(cur);
    }
    if (press?.mode === "cut" && press.cut) finishCut();
    if (press?.mode === "slide") slideBack(press);
    press = null;
  }

  // kesish: chiziq barmoq yo'liga to'g'rilanadi va markazga biroz tortiladi
  function cutTo(x, z) {
    const pie = board;
    if (!pie) return;
    if (!press.o) press.o = [press.x, press.z];
    const [ox, oz] = press.o;
    let dx = x - ox, dz = z - oz, L = Math.hypot(dx, dz);
    kit.hold("wheel", x, z, { ang: L > 0.1 ? turn("wheel", dx, dz) : undefined, down: Math.hypot(x, z) < pie.r + 0.2 });
    if (L < 0.35 || press.done) return;
    if (pie.cuts.length >= 4 && !press.cut) { press.done = true; return tip("Yetarli kesildi — mijozga suring ⬆"); }
    const [ax, az] = local(pie, ox, oz), [bx, bz] = local(pie, x, z);
    dx = bx - ax; dz = bz - az; L = Math.hypot(dx, dz);
    let a = Math.atan2(dz, dx), d = (ax * dz - az * dx) / L;
    if (gear.guide) { const g = guide(pie); let m = 0.5; for (const q of g) for (const s of [q, q + Math.PI]) { const e = Math.atan2(Math.sin(s - a), Math.cos(s - a)); if (Math.abs(e) < Math.abs(m)) m = e; } if (Math.abs(m) < 0.5) { a += m; d *= 0.1; } }
    d *= 0.45;
    const nx = Math.sin(a), nz = -Math.cos(a), e = bx * Math.cos(a) + bz * Math.sin(a);
    press.cut = [nx, nz, d, e];
    press.max = Math.max(press.max ?? -9, e);
    pie.cuts[press.slot ??= pie.cuts.length] = [nx, nz, d, press.max];
    pie.slice();
    press.run = (press.run || 0) + Math.hypot(x - press.x, z - press.z);
    if (press.run > 0.35) { press.run = 0; sfx("crust", { vol: 0.8 }); kit.S.burst(CUT + x, 0.35, z, { n: 3, colors: ["#e8b25a", "#c9823a"], speed: 1.1, up: 1, size: 0.035, life: 0.5 }); }
    if (press.max > pie.r + 0.05) finishCut();
  }
  function finishCut() {
    const pie = board, c = press.cut;
    if (press.done || !pie || !c) return;
    press.done = true;
    if (press.max < pie.r * 0.35) pie.cuts.length = press.slot; // yarim yo'lda qolgan kesik hisoblanmaydi
    else { pie.cuts[press.slot][3] = 9; navigator.vibrate?.(10); if (pie.guest && pie.cuts.length === pie.guest.o.slices / 2) sfx("star", { pitch: 1.4 }); }
    pie.slice();
  }
  /** Lazerli chizg'ich: qolgan ideal chiziqlar burchagi (pitsaning o'z o'qida). */
  function guide(pie) {
    const n = (pie.guest?.o.slices || 6) / 2, base = pie.cuts.length && !press?.cut ? Math.atan2(-pie.cuts[0][0], pie.cuts[0][1]) : pie.base ?? (pie.base = 0), at = pie.cuts.length ? Math.atan2(pie.cuts[0][0], -pie.cuts[0][1]) : base;
    return Array.from({ length: n }, (_, i) => at + (i * Math.PI) / n).filter((a) => !pie.cuts.some((c, i) => !(press?.cut && i === press.slot) && Math.abs(Math.sin(a) * c[0] - Math.cos(a) * c[1]) > 0.97));
  }

  // ───────────── nima qilish kerak? (maslahat, belgi va avtomat o'yinchi shundan foydalanadi) ─────────────
  function nextUp() {
    const o = cur?.guest?.o;
    if (!o) return null;
    if ((cur.cs || 0) < 0.78) return o.sauce;
    if ((cur.cc || 0) < 0.72) return "cheese";
    if (o.free) { const kinds = new Set(cur.pieces.map((p) => p.k)); return cur.pieces.length >= 9 && kinds.size >= Math.min(3, gear.tops.length) ? "bake" : gear.tops.find((k) => !kinds.has(k)) || gear.tops[0]; }
    return Object.keys(o.top).find((k) => count(cur, k) < o.top[k]) || "bake";
  }
  function task() {
    if (show) return "show";
    if (kit.view === "cut") return !board || board.busy ? "wait" : board.cuts.length < (board.guest?.o.slices || 6) / 2 ? "cut" : "bell";
    if (kit.view === "oven") return oven.some((p) => p && !p.busy) ? "oven" : busy ? "wait" : "back";
    if (!cur || cur.busy) return "wait";
    const k = cur.ready ? nextUp() || "wait" : "dough";
    return k === "bake" && !oven.includes(null) ? "full" : k;
  }
  const TIPS = {
    dough: "Xamirni o'qlov bilan markazdan chetga yoying. Tepaga siltasangiz — havoga otiladi!", cheese: "Pishloqni silkitib, bir tekis seping 🧀", bake: "Hammasi joyida! Pastdagi kurakni bosib, tepaga — pechga suring 🔥", full: "Pech band — avval undagi pitsani chiqaring 🍕",
    oven: "Pitsani yonga surib aylantiring, pishgach — pastga torting ⬇", cut: "Bir chetidan ikkinchisigacha kesing ✂️", bell: "Bosib turib tepaga suring — mijozga uzating ⬆",
  };
  /** Shu stansiyadagi (x, z) nuqta ekranda qayerda. */
  const spot = (x, z) => kit.screen({ make: 0, oven: OVEN, cut: CUT }[kit.view] + x, CAKE, z);
  function coach() { // yangi o'yinchiga barmoq bilan ko'rsatib beramiz
    const k = task(), idle = clock - touched, on = hints > 0 && live() && !press && !busy && idle > 1.1;
    if (hints > 0 && live() && k !== coach.k) { coach.k = k; const t = TIPS[k] || (P.SAUCES[k] ? "Sousni o'rtasidan boshlab aylantirib surting 🥄" : P.TOPS[k] ? `${P.TOPS[k].name}: idishni tanlab, pitsa ustiga bosing` : ""); tip(t, 7); }
    let q = null;
    if (on) {
      const t = clock, w = spot, pie = kit.view === "make" ? cur : board;
      const bin = kit.bins.find((b) => b.k === k);
      if (k === "dough") { const a = Math.floor(t / 0.9) * 2.4, r = 0.1 + ease((t / 0.9) % 1) * 1.35; q = w(Math.cos(a) * r, Math.sin(a) * r); }
      else if (bin && tool !== k) q = kit.screen(bin.x, 0.3, bin.z + 0.05 + Math.sin(t * 7) * 0.08);
      else if (P.SAUCES[k]) { const c = (t % 3.2) / 3.2, r = 0.1 + c * 1.05; q = w(Math.cos(c * 19) * r, Math.sin(c * 19) * r); }
      else if (k === "cheese") q = w(Math.cos(t * 2.6) * 0.75, Math.sin(t * 2.6) * 0.75);
      else if (P.TOPS[k]) { const i = Math.floor(t / 0.7); q = w(Math.cos(i * 2.4) * 0.8, Math.sin(i * 2.4) * 0.8 - 0.12 * Math.sin(((t / 0.7) % 1) * Math.PI)); }
      else if (k === "oven") { const i = oven.findIndex((p) => p && !p.busy), s = kit.slotAt(i); q = oven[i].done < P.BAKES[oven[i].guest?.o.bake || "mid"].at - 0.08 ? kit.screen(s.x + Math.sin(t * 2.2) * 1.1, 0.2, s.z + 1.2) : kit.screen(s.x, 0.2, s.z + ease((t / 1.1) % 1) * 3); }
      else if (k === "bake" || k === "bell") { const b = bar.querySelector("[data-grab]"); if (b) q = [b.offsetLeft + bar.offsetLeft + b.offsetWidth / 2, bar.offsetTop + b.offsetTop + 20 - ease((t / 1.1) % 1) * kit.h * 0.18]; }
      else if (k === "cut" && pie) { const a = guide(pie)[0] ?? 0, r = -1.7 + ease((t / 1.3) % 1) * 3.4, b = a + (pie.rot || 0); q = w(Math.cos(b) * r, Math.sin(b) * r); }
    }
    hand.style.opacity = q ? 1 : 0;
    if (q) hand.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`;
  }

  // ───────────── har kadr: asboblar ─────────────
  function work(dt) {
    for (const n in kit.tools) kit.tools[n].on = 0;
    if (!live() || show) return;
    if (press?.mode === "dough") { const q = kit.tools.pin; q.on = 1; q.down = Math.hypot(press.x, press.z) < 2.3; q.tx = press.x; q.tz = press.z; q.spin = 0; }
    if (press?.mode === "slide") return;
    if (kit.view === "cut" && press?.mode === "cut") { const q = kit.tools.wheel; q.on = 1; q.tx = press.x; q.tz = press.z; q.down = Math.hypot(press.x, press.z) < 1.8; }
    if (!cur || cur.busy) return;
    if (!cur.ready) { if (dirtyShape) { cur.dough.relax(dt); cur.shape(); dirtyShape = press ? 1 : 0; if (cur.r > 1.42 && Math.min(...cur.dough.r) > 1.24) ready(cur); } return; }
    const o = cur.guest?.o;
    if (press?.mode === "sauce") {
      const { x, z, lx, lz } = press, L = Math.hypot(x - lx, z - lz), on = Math.hypot(x, z) < cur.r + 0.1;
      const q = on ? Math.min(lad.load, (L * gear.load) / 9 + dt * 0.55) : 0;
      if (on) { cur.smear(lx, lz, x, z, gear.brush, q, tool); press.run += L + dt * 0.4; if (press.run > 0.4) { press.run = 0; sfx("squish", { vol: 0.35 + Math.min(0.5, L * 3), pitch: 0.85 + Math.random() * 0.35 }); } }
      lad.load -= q; press.lx = x; press.lz = z;
      kit.hold("ladle", x, z, { down: on });
    } else if (press?.mode === "cheese") {
      const v = Math.hypot(press.x - press.lx, press.z - press.lz) / Math.max(dt, 0.004); // pishloq qo'l silkitilganda to'kiladi, shunchaki ushlab turilsa — deyarli yo'q
      press.v = (press.v || 0) + (v - (press.v || 0)) * Math.min(1, dt * 9);
      press.lx = press.x; press.lz = press.z;
      const n = dt * 64 * gear.shake * clamp(press.v / 3.4, 0.08, 1.25) + (press.rest || 0), whole = Math.floor(n);
      press.rest = n - whole;
      for (let i = 0; i < whole; i++) { const a = Math.random() * 6.283, r = 0.34 * Math.sqrt(Math.random()); cur.shred(press.x + Math.cos(a) * r, press.z + Math.sin(a) * r); }
      if (whole) sfx("sprinkle");
      kit.hold("scoop", press.x, press.z);
    } else if (P.SAUCES[tool] && kit.view === "make") { const q = kit.tools.ladle; if (q.on === 0 && q.a > 0.1) kit.hold("ladle", q.tx, q.tz, { down: false }); }
    kit.load.scale.setScalar(Math.sqrt(clamp(lad.load / gear.load, 0.02, 1)));
    kit.load.material.color.set(`rgb(${P.SAUCES[P.SAUCES[tool] ? tool : "red"].rgb})`);
    if ((coverT -= dt) < 0 && (press || cur.fall.length)) { coverT = 0.15; const a = cur.cs || 0; cur.cs = P.cover(cur.sauce.a, cur.rho).cover * ((cur.sauce.kinds[o?.sauce || "red"] || 0) > 0.5 ? 1 : 0); cur.cc = P.cover(cur.cheese, cur.rho).cover; if (a < 0.78 && cur.cs >= 0.78) sfx("star", { pitch: 1.2, vol: 0.7 }); }
  }

  let hudT = 0;
  function paint() {
    // tepadagi yozuvlar
    seen += (money - seen) * 0.12;
    if (own) { hud.children[0].textContent = `💰 ${fmt(bank.d.money)}`; hud.children[1].textContent = day.on ? `${bank.d.day}-kun · 🙋 ${day.served + day.lost}/${day.plan.list.length}` : ""; hud.children[2].textContent = day.on ? `🎯 ${fmt(day.income)}/${fmt(day.plan.goal)}` : ""; }
    else {
      const left = Math.max(0, Math.ceil(K.len - Math.max(0, K.t)));
      hud.children[0].textContent = `💰 ${Math.round(seen)}`; hud.children[1].textContent = `⏱️ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; hud.children[1].classList.toggle("hot", left <= 15);
      setHtml(hud.children[2], `<canvas width="88" height="88"></canvas><span>${K.coop ? `Jami<br>${money + K.opp.v}/${ctx.target}` : `${K.who}<br>💰 ${K.opp.v}`}</span>`) && (mini.sig = "");
      mini();
    }
    hud.hidden = kit.split > 0.9 && !own;
    // cheklar (telefon yotqizilganda ular chapda, tugmalar o'ngda turadi — pitsaga joy qolsin)
    const flat = kit.h < 430 && kit.w > kit.h * 1.5;
    ui.classList.toggle("flat", flat);
    rail.style.transform = `translateY(${flat ? 46 : kit.top}px)`; rail.style.opacity = tipEl.style.opacity = show || kit.want > 0.9 ? 0 : 1;
    tipEl.style.top = `${kit.top + (flat ? 4 : kit.ins.top - 4)}px`;
    const focus = kit.view === "cut" ? board : kit.view === "oven" ? oven.find((p) => p) : cur;
    for (const g of guests) {
      if (!g) continue;
      const k = clamp(g.left / g.wait, 0, 1), on = !!focus && focus.guest === g;
      g.tag.classList.toggle("on", on); g.tag.classList.toggle("off", !!g.pie && g.pie !== focus);
      g.tag.firstChild.firstChild.style.cssText = `transform:scaleX(${k.toFixed(3)});background:${k > 0.5 ? "#2ee59d" : k > 0.22 ? "#ffb020" : "#ff5470"}`;
      if (g.pie) g.tag.querySelectorAll("em[data-k]").forEach((e) => { const n = count(g.pie, e.dataset.k), w = g.o.top[e.dataset.k], t = n === w ? "✓" : n ? `${n}/${w}` : `${w}`; const b = e.lastChild; if (b.textContent !== t) { b.textContent = t; e.className = n === w ? "ok" : n > w ? "over" : ""; } });
      if (g.said > 0 && !(show && show.g !== g)) { const [x, y] = kit.screen(g.man.x, show ? 3.25 : 0.62, HALL - (show ? 1.9 : 1), true), w = g.bub.offsetWidth / 2, h = g.bub.offsetHeight; g.bub.style.transform = `translate(${clamp(x - w, 6, kit.w - w * 2 - 6).toFixed(0)}px,${Math.max(46, show ? y - h : Math.min(y, kit.top - h - 5)).toFixed(0)}px)`; }
    }
    // idishlardagi belgilar
    const nx = live() && !show && kit.view === "make" && cur?.ready && !cur.busy ? nextUp() : null, o = cur?.guest?.o;
    kit.bins.forEach((b, i) => {
      b.on = tool === b.k;
      const m = marks.children[i] || marks.appendChild(document.createElement("span")), n = nx && o ? (b.k === o.sauce ? (cur.cs >= 0.78 ? "✓" : `${Math.round((cur.cs || 0) * 100)}%`) : b.k === "cheese" ? (cur.cc >= 0.72 ? "✓" : `${Math.round((cur.cc || 0) * 100)}%`) : o.top[b.k] ? (count(cur, b.k) >= o.top[b.k] ? "✓" : `${o.top[b.k] - count(cur, b.k)}`) : "") : "";
      if (m.textContent !== n) m.textContent = n;
      m.className = `${n ? "on" : ""}${n === "✓" ? " ok" : ""}${nx === b.k && tool !== b.k ? " next" : ""}`;
      if (n) { const [x, y] = kit.screen(b.x + 0.24, 0.42 + b.up, b.z - 0.32); m.style.translate = `${x.toFixed(0)}px ${y.toFixed(0)}px`; }
    });
    // pechdagilar: stolda turganda kichik belgi, pech oldida — pishish chizig'i
    const inside = oven.filter((p) => p && !p.busy);
    kit.only = oven.filter(Boolean).length === 1 ? oven.findIndex(Boolean) : -1; // bitta pitsa bo'lsa, kamera unga yaqinlashadi
    chips.style.top = `${flat ? 46 : kit.top + kit.ins.top + 42}px`; K.box.style.setProperty("--pop", show ? "20%" : "54%");
    if (kit.view === "make" && !show && kit.want < 0.9 && setHtml(chips, oven.map((p, i) => (p && !p.busy ? `<button data-a="oven" data-i="${i}" aria-label="Pech"><b>🍕</b></button>` : "")).join(""))) hudT = 0; else if (kit.view !== "make" || show) setHtml(chips, "");
    [...chips.children].forEach((c) => { const p = oven[c.dataset.i], at = P.BAKES[p?.guest?.o.bake || "mid"].at, d = p ? p.done / at : 0; c.style.setProperty("--k", Math.min(1, d).toFixed(3)); c.className = d > 1.22 ? "burn" : d > 0.9 ? "rdy" : ""; });
    let html = "";
    if (live() && !show && kit.want < 0.9) {
      if (kit.view === "make") html = cur ? `<button data-a="trash" class="sq" aria-label="Tashlash">🗑️</button><button data-a="undo" class="sq" aria-label="Oxirgi bo'lakni olish" ${cur.pieces.length ? "" : "disabled"}>↩</button><button ${oven.includes(null) ? 'data-grab="bake"' : 'data-a="oven"'} class="big${nx === "bake" ? " go" : ""}" ${cur.ready && cur.cs > 0.05 ? "" : "disabled"}>${oven.includes(null) ? "⬆ Pechga suring 🔥" : "🍕 Pechni ochish"}</button>` : `<p>${guests.some(Boolean) ? "Mijoz kelyapti..." : own ? "Eshik ochiq — mijoz kutilmoqda" : ""}</p>`;
      if (kit.view === "oven") html = `<button data-a="make" class="sq wide">⬅ Stol</button>${inside.map((p) => { const at = P.BAKES[p.guest?.o.bake || "mid"].at; return `<div class="pz-g" data-i="${oven.indexOf(p)}"><div class="pz-track"><s style="left:${((at - 0.13) / SCALE) * 100}%;width:${(0.26 / SCALE) * 100}%"></s><u></u><b></b></div><em>⬇ torting</em></div>`; }).join("") || `<p>${busy ? "" : "Pech bo'sh"}</p>`}`;
      if (kit.view === "cut" && board) { const n = (board.guest?.o.slices || 6) / 2; html = `<button data-a="trash" class="sq" aria-label="Tashlash">🗑️</button><p>✂️ ${Math.min(9, board.cuts.length - (press?.cut && !press.done ? 1 : 0))} / ${n}</p><button data-grab="serve" class="big${board.cuts.length >= n ? " go" : ""}">⬆ Mijozga suring 🛎️</button>`; }
    }
    setHtml(bar, html);
    bar.hidden = !html;
    if (kit.view === "oven") bar.querySelectorAll(".pz-g").forEach((n) => { const p = oven[n.dataset.i]; if (!p) return; const c = [...p.cook], lo = Math.min(...c), hi = Math.max(...c), [, u, b] = n.firstChild.children, at = P.BAKES[p.guest?.o.bake || "mid"].at; u.style.left = `${clamp(lo / SCALE, 0, 1) * 100}%`; u.style.width = `${clamp((hi - lo) / SCALE, 0, 1 - lo / SCALE) * 100}%`; b.style.left = `${clamp(p.done / SCALE, 0, 1) * 100}%`; n.lastChild.className = Math.abs(p.done - at) < 0.13 ? "go" : p.done > at ? "burn" : ""; });
    kit.ins.bottom = bar.hidden || flat ? 12 : bar.offsetHeight + 14;
    kit.ins.top = flat ? 34 : rail.offsetHeight + 12;
    kit.ins.side = flat ? 184 : 0;
  }

  // ───────────── raqib oshxonasi: uning pitsasi jonli ko'rinadi ─────────────
  let foe = null;
  const snap = () => { const p = cur?.ready || cur ? cur : board || oven.find(Boolean); return p ? { r: +p.r.toFixed(2), c: +(p.cs || 0).toFixed(2), k: p.guest?.o.sauce || "red", h: +(p.cc || 0).toFixed(2), b: +p.done.toFixed(2), n: p.cuts.length, p: p.pieces.slice(0, 30).map((q) => [q.k, +q.x.toFixed(1), +q.z.toFixed(1)]) } : null; };
  function mini() {
    const c = hud.children[2].querySelector("canvas"), e = K.bot ? bot?.pic() : foe, sig = JSON.stringify(e);
    if (!c || mini.sig === sig) return;
    mini.sig = sig;
    const g = c.getContext("2d"), dot = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, s = 26;
    g.clearRect(0, 0, 88, 88);
    if (!e || typeof e !== "object") return;
    const R = clamp(+e.r || 0, 0, 1.6) * s, b = clamp(+e.b || 0, 0, 2), mix = (x, y, k) => x.map((v, i) => Math.round(v + (y[i] - v) * clamp(k, 0, 1))), rgb = (v) => `rgb(${v})`;
    dot(44, 44, R, rgb(b > 1.3 ? mix([170, 100, 40], [25, 20, 18], (b - 1.3) * 2) : mix([240, 222, 186], [205, 140, 66], b)));
    if (e.c > 0) dot(44, 44, R * 0.84 * Math.sqrt(clamp(+e.c, 0, 1)), rgb((P.SAUCES[e.k] || P.SAUCES.red).rgb));
    if (e.h > 0) { g.globalAlpha = clamp(+e.h, 0, 1) * 0.9; dot(44, 44, R * 0.8, rgb(mix([255, 226, 140], [190, 120, 50], b - 0.7))); g.globalAlpha = 1; }
    for (const q of Array.isArray(e.p) ? e.p.slice(0, 30) : []) dot(44 + clamp(+q[1] || 0, -1.6, 1.6) * s, 44 + clamp(+q[2] || 0, -1.6, 1.6) * s, 5, P.TOPS[q[0]]?.col || "#c23a22");
    g.strokeStyle = "#0008"; g.lineWidth = 2; for (let i = 0; i < Math.min(4, +e.n || 0); i++) { const a = (i / e.n) * Math.PI; g.beginPath(); g.moveTo(44 - Math.cos(a) * R, 44 - Math.sin(a) * R); g.lineTo(44 + Math.cos(a) * R, 44 + Math.sin(a) * R); g.stroke(); }
  }
  const bot = K.bot && (() => {
    const b = { v: 0, i: 0, t: 0, T: 36 };
    return {
      step(dt) {
        if ((b.t += dt) < b.T) return;
        const o = queue[b.i++], total = 0.6 + Math.random() * 0.36;
        b.v += P.pay(o, { total, stars: total > 0.88 ? 5 : total > 0.74 ? 4 : 3 }, 0.45).sum;
        b.t = 0; b.T = 31 + Math.random() * 10;
      },
      pose: () => [0], value: () => b.v,
      pic() { const f = b.t / b.T, o = queue[b.i], k = (a, c) => clamp((f - a) / (c - a), 0, 1), all = Object.entries(o.free ? { pep: 5, mush: 4 } : o.top).flatMap(([q, n]) => Array(n).fill(q)); return { r: +(0.8 + 0.66 * k(0, 0.14)).toFixed(2), c: +k(0.15, 0.3).toFixed(2), k: o.sauce, h: +k(0.31, 0.42).toFixed(2), p: all.slice(0, Math.floor(all.length * k(0.43, 0.62))).map((q, i) => [q, +(Math.cos(i * 2.4) * 0.9 * Math.sqrt((i + 1) / all.length)).toFixed(1), +(Math.sin(i * 2.4) * 0.9 * Math.sqrt((i + 1) / all.length)).toFixed(1)]), b: +k(0.64, 0.92).toFixed(2), n: f > 0.93 ? o.slices / 2 : 0 }; },
    };
  })();

  // ───────────── "Mening pitseriyam" kuni ─────────────
  const opts = { G: P.BIZ, store: bank, icons, changed: false, start: openDay, reload: () => ctx.reload?.() };
  function openDay() {
    Object.assign(day, { on: true, plan: P.dayPlan(bank.d), i: 0, next: 0.4, income: 0, tips: 0, served: 0, lost: 0, stars: 0 });
    kit.want = SPLIT; kit.focus = null; kit.view = "make"; combo = 0; touched = clock;
    music?.on();
    K.say(`${bank.d.day}-kun: ${day.plan.title}`, "#ffe9b8");
  }
  async function closeDay() {
    day.on = false;
    music?.off();
    if (cur) { const p = cur; cur = null; kit.clearPieces(p); kit.setCrust(null); pies.delete(p); p.dispose(); }
    for (const p of [...oven, board]) if (p) { pies.delete(p); p.dispose(); }
    oven.fill(null); board = null; tool = null; press = null;
    const ok = day.income >= day.plan.goal, bonus = ok ? Math.round(day.plan.goal * 0.25) : 0, r = { ...day, all: day.plan.list.length, goal: day.plan.goal, bonus };
    bank.d.day++;
    if (bonus) bank.earn(bonus);
    bank.save(true);
    kit.want = 1; kit.focus = lobbyCam();
    await tween(0.9);
    report(ui, opts, r);
  }
  function flow(dt) { // kim qachon keladi va kimning sabri tugaydi
    if (!own && K.done) return;
    if (own ? day.on : K.t > -3.2) {
      day.next -= dt;
      const i = [1, 0, 2].find((k) => !guests[k]), more = own ? day.i < day.plan.list.length : true, n = guests.filter(Boolean).length;
      if (own && !n && day.next > 1.2) day.next = 1.2;
      if (i !== undefined && more && !show && day.next <= 0) {
        welcome(own ? day.plan.list[day.i++] : queue[qi++ % queue.length], i, own ? day.plan.wait * patience() : 150);
        day.next = own ? day.plan.gap : qi < 2 ? 1.2 : qi < 3 ? 9 : 2;
      }
      if (own && !more && !n && !show && !gone.length) closeDay();
    }
    for (const g of guests) {
      if (!g || g.done || show || !live()) continue;
      if (Math.abs(g.man.tx - g.man.x) > 0.3) continue;
      if (!g.met && !guests.some((x) => x && x.said > 1)) { g.met = true; speak(g, g.o.line); g.man.act = "idle"; } // gapni navbat bilan aytadi
      g.left -= dt;
      const k = g.left / g.wait;
      g.man.mood = k > 0.5 ? "calm" : k > 0.22 ? "wait" : "mad";
      g.man.act = k > 0.5 ? "idle" : k > 0.22 ? "tap" : "mad";
      if (k < 0.22 && !g.warn) { g.warn = true; speak(g, pick(["Hey, qancha kutaman?!", "Tezroq bo'ling-da!", "Ketib qolaman-a!"]), 2.5); }
      if (g.left <= 0) {
        speak(g, P.GRUMBLE.late, 2.5); combo = 0; if (own) day.lost++;
        const p = g.pie;
        leave(g, "mad");
        if (p && !waiting().length) continue;
        if (p) bind(p, waiting()[0]);
        tip("Mijoz ketib qoldi 😞");
      }
    }
    if (live() && !cur && !busy && !show && kit.view !== "cut") { const g = waiting()[0]; if (g) fresh(g); }
    if (cur && !cur.guest) { const g = waiting()[0]; if (g) bind(cur, g); }
  }

  // ───────────── sekin telefonlarda sifatni biroz tushirish ─────────────
  let slow = 0, frames = 0, level = 0;
  function pace(dt) {
    if (clock < 3 || dt > 0.09 || document.hidden) return;
    slow += dt;
    if (++frames < 60) return;
    if (slow / 60 > 0.027 && level < 3) { level++; if (level < 3) kit.S.renderer.setPixelRatio(Math.max(1, kit.S.renderer.getPixelRatio() * 0.75)), kit.S.renderer.setSize(kit.w, kit.h, false); else kit.S.light.castShadow = false; }
    slow = frames = 0;
  }

  if (own) { kit.split = kit.want = 1; kit.focus = lobbyCam(); lobby(ui, opts); }
  else { kit.split = kit.want = SPLIT; tip("Mijozlar kelyapti! Buyurtmani bajaring 🍕", 4); }

  return {
    down, move, up,
    key(k) { if (k !== "go") return; if (show) fast = true; else if (kit.view === "make" && cur?.ready) bake(); else if (kit.view === "cut") serve(); else if (kit.view === "oven") { const i = oven.findIndex((p) => p && p.done > 0.6); if (i >= 0) takeOut(i); } },
    step(dt) {
      for (const p of oven) if (p && !p.busy) {
        if (gear.spin) p.rot += dt * 1.1;
        P.bake(p.cook, dt, gear.T, p.rot, FIRE, gear.spin);
      }
    },
    bot,
    draw(dt, t) {
      clock += dt;
      runJobs(dt); flow(dt); work(dt);
      for (const g of [...guests, ...gone]) {
        if (!g) continue;
        g.man.update(dt, clock);
        g.said -= dt; if (g.said <= 0 && g.said > -1) { g.bub.classList.remove("on"); g.said = -2; }
        if (g.box) g.box.root.position.set(g.man.x - 0.2, 0.55, -0.7 + g.man.root.position.z + 1.9);
        else if (!show && !g.done && Math.random() < dt * 0.4) g.man.look = pick([-1, 0, 0, 1]);
      }
      for (const g of gone.filter((x) => x.man.x < -10)) { gone.splice(gone.indexOf(g), 1); g.man.dispose(); g.bub.remove(); if (g.box) { pies.delete(g.box); g.box.dispose(); } }
      for (const p of pies) {
        p.update(dt);
        if (oven.includes(p) && !p.busy) {
          p.body.rotation.y = -p.rot;
          const at = P.BAKES[p.guest?.o.bake || "mid"].at, d = p.done, w = p.root.position;
          if (p.told < 1 && d > at - 0.1) { p.told = 1; sfx("bell", { vol: 0.5 }); if (kit.view !== "oven") tip("🔔 Pitsa pishdi — pechga qarang!"); }
          if (p.told < 2 && d > at + 0.27) { p.told = 2; sfx("alarm"); tip("🔥 Kuyib ketyapti! Chiqaring!"); }
          if (Math.random() < dt * (d > at + 0.27 ? 14 : d > 0.4 ? 3 : 0)) kit.puff(w.x + (Math.random() - 0.5) * 2, 0.5, w.z + (Math.random() - 0.5) * 2, d > at + 0.27 ? { color: "#1b1512", a: 0.55, size: 0.9, up: 1.1 } : { a: 0.16, size: 0.5 });
        }
      }
      if (cur) kit.pieces(cur, dt, (p, e) => { if (e === "hit") sfx("plop", { vol: 0.7, pitch: 0.85 + Math.random() * 0.4 }); else if (e === "miss") { sfx("land", { vol: 0.6 }); tip("Stolga tushib ketdi 🙈"); } });
      if (board && !board.busy && gear.guide && board.cuts.length < (board.guest?.o.slices || 6) / 2) laser(guide(board)); else laser([]);
      if (tipT > 0 && (tipT -= dt) <= 0) tipEl.classList.remove("on");
      paint(); coach(); pace(dt);
      kit.frame(dt, clock);
    },
    value: () => Math.round(money),
    pose: () => [0],
    extra: snap,
    onExtra(e) { foe = e; },
    destroy() { music?.off(); bank.flush(); kit.destroy(); },
    // sinov va video uchun
    kit, task, guide, spot, get state() { return { cur, board, oven, guests, tool, money, served, show, day, bank, gear, press, combo }; }, set hints(v) { hints = v; }, openDay, choose, acts,
  };

  // lazer chiziqlari
  function laser(list) {
    laser.m ||= Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.004, 0.03), new THREE.MeshBasicMaterial({ color: "#ff2f5a", transparent: true, opacity: 0.8, toneMapped: false })); m.position.set(CUT, 0.52, 0); m.visible = false; kit.scene.add(m); return m; });
    laser.m.forEach((m, i) => { m.visible = i < list.length; if (m.visible) m.rotation.y = -(list[i] + (board?.rot || 0)); });
  }
});
