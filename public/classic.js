// Klassik o'yinlar taxtasi. Server holatni (s.ui) yuboradi, bu yerda faqat o'zgargan joy animatsiya bilan yangilanadi —
// taxta hech qachon qaytadan chizilmaydi.
// Har bir taxta: { update(s, first) → necha ms animatsiya ketadi; pts?(s), info?(s), banner?(s), over?(s) }
import { sfx } from "./sfx.js";

const el = (cls, html = "", tag = "div") => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
const btn = (cls, html, onclick, label) => {
  const b = Object.assign(el(cls, html, "button"), { type: "button", onclick });
  if (label) b.ariaLabel = label;
  return b;
};
// animatsiyani boshidan o'ynatish
const play = (n, cls) => { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); };
const ROBOT = "🤖 Robot";

/** root ichida o'yin. o = { send(data) → Promise, now(), haptic(k), toast(t), again(), end(s) } */
export function classic(root, o) {
  root.replaceChildren();
  const vs = root.appendChild(el("vs")), turn = root.appendChild(el("turn")), info = root.appendChild(el("info"));
  const bd = root.appendChild(el("bd")), fin = root.appendChild(el("fin"));
  turn.setAttribute("role", "status");
  let s = null, sig = "", board = null, hold = false, sent = false, queue = [], tid = 0, pls = [], lastMine = null;

  // rejalashtirilgan animatsiyalar: yangi holat kelsa, qolganlari darrov bajariladi — hech narsa yarim ochiq qolmaydi
  const later = (fn, ms) => {
    const t = { fn, id: setTimeout(() => { queue = queue.filter((x) => x !== t); fn(); }, ms) };
    queue.push(t);
  };
  const flush = () => { const q = queue; queue = []; for (const t of q) { clearTimeout(t.id); t.fn(); } };

  const c = {
    later,
    now: o.now,
    haptic: o.haptic,
    get me() { return s.me; },
    get other() { return s.me === 1 ? 0 : 1; },
    name: (i) => (i === 2 ? ROBOT : i === s.me ? "Siz" : s.players[i]),
    /** Hozir bosish mumkinmi? Bo'lmasa — sababini ko'rsatadi. */
    can(simultaneous) {
      if (s.me === null || s.over || hold || sent) return false;
      if (simultaneous || s.turn === s.me) return true;
      play(turn, "nudge");
      o.toast(`Hozir ${txt(s.players[s.turn])} navbati`);
      return false;
    },
    async send(data) {
      sent = true;
      sfx("click");
      try { return await o.send(data); } finally { sent = false; }
    },
    say: (html, cls = "") => setTurn(html, cls),
  };
  const txt = (html) => new DOMParser().parseFromString(html, "text/html").body.textContent;

  function setTurn(html, cls) {
    const k = html + cls;
    if (turn.k === k) return;
    turn.k = k;
    turn.innerHTML = `<span>${html}</span>`; // bitta bola — flex so'zlar orasidagi bo'shliqni yutib yubormasin
    turn.className = `turn ${cls}`;
    play(turn, "in");
  }

  function panels() {
    // men doim chapda, raqib/sherik o'ngda
    vs.replaceChildren();
    pls = [];
    for (const i of s.me === 1 ? [1, 0] : [0, 1]) {
      const p = pls[i] = vs.appendChild(el(`pl p${i}`, `<i class="av"></i><div><b>${s.players[i]}</b><small>${i === s.me ? "Siz" : s.coop ? "Sherik" : "Raqib"}</small></div><span class="pt"></span>`));
      p.querySelector(".av").textContent = (txt(s.players[i])[0] || "?").toUpperCase();
    }
  }

  // kimning navbati: panel yonadi, yozuv rangi, taxta atrofidagi nur — uchalasi birga o'zgaradi
  function showTurn() {
    hold = false;
    const pts = board.pts?.(s);
    pls.forEach((p, i) => {
      const t = p.querySelector(".pt"), v = String(pts?.[i] ?? "");
      if (t.textContent !== v) { t.textContent = v; play(t, "bump"); }
    });
    const inf = board.info?.(s) || "";
    if (info.k !== inf) info.innerHTML = info.k = inf;
    const b = s.over ? { html: s.result, mine: null } : board.banner?.(s) || {
      mine: s.me === null ? null : s.turn === s.me, on: [s.turn],
      html: s.turn === s.me ? "👉 Sizning navbatingiz!" : `${s.players[s.turn]} yurmoqda<i class="dots"><u></u><u></u><u></u></i>`,
    };
    pls.forEach((p, i) => p.classList.toggle("on", !s.over && !!b.on?.includes(i)));
    root.dataset.turn = b.mine === null ? "" : b.mine ? "me" : "they";
    setTurn(b.html, s.over ? (s.winners.includes(s.me) ? "won" : s.winners.length || s.coop ? "lost" : "drawn") : b.mine ? "me" : "they");
    if (b.mine && lastMine === false && !s.over) { sfx("beep", { vol: 0.7 }); o.haptic("medium"); }
    lastMine = b.mine;
    document.title = b.mine && !s.over ? "🟢 Sizning navbatingiz" : "O'yinlar — do'st bilan o'yna";
    if (s.over && !fin.childNodes.length) {
      if (s.me !== null) fin.append(btn("again", "🔄 Yana o'ynash", o.again));
      o.end(s);
    }
  }

  return {
    update(next, coop, force) {
      const k = JSON.stringify([next.ui, next.turn, next.over, next.me]);
      if (k === sig && !force) return;
      const prev = s, first = !prev || prev.me !== next.me || (prev.over && !next.over);
      flush();
      sig = k;
      s = { ...next, coop };
      if (first) {
        bd.className = `bd ${s.game}`;
        bd.replaceChildren();
        fin.replaceChildren();
        turn.k = info.k = null;
        lastMine = null;
        panels();
        board?.destroy?.();
        board = BOARDS[s.game](bd, c);
      }
      const wait = board.update(s, first) || 0;
      if (wait) {
        hold = true;
        root.dataset.turn = "";
        pls.forEach((p) => p.classList.remove("on"));
        later(showTurn, wait);
      } else showTurn();
    },
    destroy() {
      board?.destroy?.();
      queue.forEach((t) => clearTimeout(t.id));
      queue = [];
      root.replaceChildren();
      root.dataset.turn = "";
      document.title = "O'yinlar — do'st bilan o'yna";
    },
  };
}

/** Bir necha raundli o'yin (X-O, To'rtlik, Gugurt): raund tugasa, avval o'sha taxta oxirigacha ko'rsatiladi, keyin yangisi ochiladi. */
const series = (make) => (root, c) => {
  let b = make(root, c), rnd = 0;
  return {
    pts: (s) => { const p = b.pts?.(s) || []; return s.coop || s.ui.of === 1 ? p : [0, 1].map((i) => `${p[i] || ""} ${s.ui.score[i]}`.trim()); },
    info: (s) => {
      const u = s.ui, text = b.info?.(s) || "";
      if (u.of === 1) return text;
      return `Raund <b>${Math.min(u.rnd + 1, u.of)}/${u.of}</b>${s.coop ? ` &nbsp;·&nbsp; 🤝 Jamoa <b class="big">${u.score[0]}</b> : <b class="big">${u.score[1]}</b> Robot 🤖` : ""}${text && `<br>${text}`}`;
    },
    banner: (s) => b.banner?.(s),
    update(s, first) {
      const u = s.ui, news = !first && u.rnd !== rnd;
      rnd = u.rnd;
      if (!news) return b.update(s, first);
      const wait = b.update({ ...s, over: true, ui: u.past }, false), w = u.past.w, mine = s.coop ? w === 0 : w === s.me;
      c.later(() => {
        const who = s.coop ? (w ? "robotniki" : "jamoaniki") : s.me === null ? `${s.players[w]}niki` : w === s.me ? "sizniki" : "raqibniki";
        c.say(w === null ? "🤝 Bu raund durang" : `${mine ? "✅" : "❌"} Raund ${who}!`, w === null ? "drawn" : mine ? "won" : "lost");
        sfx(w === null ? "pop" : mine ? "coin" : "hurt", { vol: 0.7 });
      }, wait);
      c.later(() => { root.replaceChildren(); b = make(root, c); b.update(s, true); play(root, "deal"); }, wait + 1500);
      return wait + 1700;
    },
  };
};

// ── X-O ──
const MARK = [
  '<svg viewBox="0 0 40 40"><path d="M9 9L31 31"/><path d="M31 9L9 31"/></svg>',
  '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="12"/></svg>',
];
function xo(root, c) {
  const cells = [...Array(9)].map((_, k) => root.appendChild(btn("cell", "", async () => {
    if (cells[k].dataset.v || !c.can()) return;
    set(k, my); // darrov qo'yamiz, server keyin tasdiqlaydi
    await c.send(`${Math.floor(k / 3)}${k % 3}`);
  }, `${Math.floor(k / 3) + 1}-qator, ${(k % 3) + 1}-katak`)));
  let my = 0;
  function set(k, v) {
    const old = cells[k].dataset.v ?? "";
    if (old === String(v ?? "")) return;
    if (v == null) { delete cells[k].dataset.v; cells[k].innerHTML = ""; return; }
    cells[k].dataset.v = v;
    cells[k].innerHTML = MARK[v];
    sfx("place", { pitch: v ? 1.3 : 1 });
  }
  return {
    pts: (s) => (s.coop ? [] : ["✕", "◯"]),
    info: (s) => (s.coop ? "Jamoa — <b class='c0'>✕</b> &nbsp;·&nbsp; 🤖 Robot — <b class='c1'>◯</b>" : ""),
    update(s, first) {
      my = s.coop ? 0 : s.me;
      const rob = !first && s.coop && s.ui.put[1] ? s.ui.put[1][0] * 3 + s.ui.put[1][1] : -1;
      const flat = s.ui.b.flat();
      flat.forEach((v, k) => k !== rob && set(k, v));
      let wait = 0;
      if (rob >= 0 && !cells[rob].dataset.v) {
        c.say("🤖 Robot o'ylayapti...", "they");
        c.later(() => set(rob, 1), 650);
        wait = 950;
      }
      const win = () => s.ui.win.forEach(([r, q], i) => c.later(() => cells[r * 3 + q].classList.add("win"), i * 90));
      if (s.over) { c.later(win, wait + (first ? 0 : 350)); wait += first ? 0 : 1000; }
      return wait;
    },
  };
}

// ── To'rtlik: tosh yuqoridan tushadi ──
function c4(root, c) {
  const wrap = root.appendChild(el("c4b", '<div class="discs"></div><div class="face"></div><div class="cols"></div>'));
  const [discs, , cols] = wrap.children, at = {};
  let my = 0;
  const free = (q) => { for (let r = 5; r >= 0; r--) if (!at[`${r}${q}`]) return r; return -1; };
  for (let q = 0; q < 7; q++) cols.append(btn("col", "<i></i>", async () => {
    if (!c.can()) return;
    const r = free(q);
    if (r < 0) return play(cols.children[q], "nudge");
    set(r, q, my);
    await c.send(`c${q}`);
  }, `${q + 1}-ustun`));
  function set(r, q, v, still) {
    const k = `${r}${q}`;
    if (v == null) { at[k]?.remove(); delete at[k]; return; }
    if (at[k]) return;
    const d = at[k] = discs.appendChild(el(`disc v${v}${still ? "" : " drop"}`));
    d.style.cssText = `left:${(q * 100) / 7}%;top:${(r * 100) / 6}%;--h:${-(r + 1) * 100}%;--t:${0.22 + Math.sqrt(r + 1) * 0.13}s`;
    if (!still) setTimeout(() => sfx("place", { pitch: 0.8 }), (0.22 + Math.sqrt(r + 1) * 0.13) * 700);
  }
  return {
    pts: (s) => (s.coop ? [] : ["🔴", "🟡"]),
    info: (s) => (s.coop ? "Jamoa — 🔴 &nbsp;·&nbsp; 🤖 Robot — 🟡" : ""),
    update(s, first) {
      my = s.coop ? 0 : s.me;
      wrap.dataset.my = my;
      const [rr, rq] = (!first && s.coop && s.ui.put[1]) || [-1];
      s.ui.b.forEach((row, r) => row.forEach((v, q) => (r !== rr || q !== rq) && set(r, q, v, first)));
      let wait = first ? 0 : 450;
      if (rr >= 0 && !at[`${rr}${rq}`]) {
        c.say("🤖 Robot o'ylayapti...", "they");
        c.later(() => set(rr, rq, 1), 800);
        wait = 1350;
      }
      if (s.over) {
        c.later(() => { discs.classList.add("done"); s.ui.win.forEach(([r, q], i) => c.later(() => at[`${r}${q}`].classList.add("win"), i * 90)); }, wait);
        wait += first ? 0 : 1000;
      }
      return wait;
    },
  };
}

// ── umumiy harakatlar ──
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mid = (host, n) => { const h = host.getBoundingClientRect(), r = n.getBoundingClientRect(); return [r.left - h.left + r.width / 2, r.top - h.top + r.height / 2]; };
/** Belgi a elementdan b elementga yoy bo'ylab uchadi. */
function fly(host, a, b, html, { ms = 420, size = 40, arc = 50, spin = 360 } = {}) {
  const [x, y] = mid(host, a), [X, Y] = mid(host, b), n = host.appendChild(el("fly", html));
  n.style.fontSize = `${size}px`;
  const at = (k, r) => `translate(-50%,-50%) translate(${x + (X - x) * k}px,${y + (Y - y) * k - Math.sin(k * Math.PI) * arc}px) rotate(${r}deg)`;
  n.animate([0, 0.25, 0.5, 0.75, 1].map((k) => ({ transform: at(k, spin * k) })), { duration: calm ? 1 : ms, easing: "ease-in" }).onfinish = () => n.remove();
}
/** Element ustida bo'laklar sochiladi. */
function bits(host, n, list, count = 12) {
  if (calm) return;
  const [x, y] = mid(host, n);
  for (let i = 0; i < count; i++) {
    const p = host.appendChild(el("fly", list[i % list.length])), a = Math.random() * 6.283, d = 40 + Math.random() * 80;
    p.style.fontSize = `${12 + Math.random() * 16}px`;
    p.animate([{ transform: `translate(-50%,-50%) translate(${x}px,${y}px)`, opacity: 1 },
      { transform: `translate(-50%,-50%) translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d + 30}px) rotate(${Math.random() * 720 - 360}deg)`, opacity: 0 }],
    { duration: 500 + Math.random() * 400, easing: "cubic-bezier(.1,.7,.4,1)" }).onfinish = () => p.remove();
  }
}
/** Tugmani ushlab sudrash: yuqoriga uloqtirilsa yoki bosilsa — go(), aks holda joyiga qaytadi. */
function flick(b, ok, go) {
  let p = null;
  b.addEventListener("pointerdown", (e) => { if (!b.disabled && ok()) { p = [e.clientX, e.clientY]; b.setPointerCapture(e.pointerId); b.classList.add("held"); } });
  b.addEventListener("pointermove", (e) => { if (p) b.style.transform = `translate(${e.clientX - p[0]}px,${Math.min(20, e.clientY - p[1])}px) rotate(${(e.clientX - p[0]) * 0.12}deg) scale(1.12)`; });
  const end = (e) => {
    if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    p = null;
    b.classList.remove("held");
    if (e.type === "pointerup" && (dy < -36 || Math.hypot(dx, dy) < 8)) go();
    b.style.transform = "";
  };
  b.addEventListener("pointerup", end);
  b.addEventListener("pointercancel", end);
  b.addEventListener("click", (e) => e.detail === 0 && !b.disabled && ok() && go()); // klaviatura
}

// ── Gugurt: cho'plarni barmoq bilan sidirib olasiz, ular yonib ketadi ──
function nim(root, c) {
  const box = root.appendChild(el("sticks")), bar = root.appendChild(el("acts three"));
  let n = 0, sel = 0, drag = false;
  const live = () => [...box.querySelectorAll("i:not(.off)")];
  const mark = (k) => { if (k !== sel && k) sfx("click"); sel = k; live().forEach((x, i, a) => x.classList.toggle("sel", i >= a.length - k)); };
  const take = (k, who) => {
    live().slice(-k).reverse().forEach((x, i) => { x.style.animationDelay = `${i * 110}ms`; x.className = `off w${who}`; });
    n -= k;
    sfx("whoosh", { vol: 0.6 });
    c.later(() => sfx("freeze"), 200);
  };
  const pull = async (k) => {
    mark(0);
    if (k < 1 || k > n || !c.can()) return;
    take(k, c.me);
    await c.send(`t${k}`);
  };
  // barmoq ostidagi cho'pdan oxirigacha (3 tadan oshmaydi) belgilanadi
  const under = (e) => {
    const a = live();
    let best = 0, bd = 40;
    a.forEach((x, i) => { const r = x.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - e.clientX, Math.max(0, Math.abs(r.top + r.height / 2 - e.clientY) - r.height / 2)); if (d < bd) { bd = d; best = Math.min(3, a.length - i); } });
    return best;
  };
  box.onpointerdown = (e) => { if (c.can()) { drag = true; box.setPointerCapture(e.pointerId); mark(under(e)); } };
  box.onpointermove = (e) => { if (drag) { const k = under(e); if (k) mark(Math.max(sel, k)); } };
  box.onpointerup = () => { if (drag) { drag = false; pull(sel); } };
  box.onpointercancel = () => { drag = false; mark(0); };
  const bs = [1, 2, 3].map((k) => {
    const b = bar.appendChild(btn("act", `<b>${k} ta</b><small>olish</small>`, () => pull(k)));
    b.onpointerenter = () => mark(Math.min(k, n));
    b.onpointerleave = () => mark(0);
    return b;
  });
  const tell = ([who, k]) => c.say(`${c.name(who)} <b>${k} ta</b> ${who === c.me ? "oldingiz" : "oldi"}`, "drawn");
  return {
    info: (s) => `Qoldi: <b class="big">${s.ui.n}</b> ta &nbsp;·&nbsp; oxirgisini olgan yutqazadi`,
    banner: (s) => (s.turn === s.me ? { mine: true, on: [s.me], html: "👉 Cho'plarni sidirib oling (1–3 ta)" } : null),
    update(s, first) {
      let wait = 0;
      const took = s.ui.took, rob = took[1]?.[1] || 0, own = n - s.ui.n - rob;
      if (first || own < 0 || n < s.ui.n) {
        n = s.ui.n;
        box.innerHTML = [...Array(n)].map((_, i) => `<i style="--i:${i}"></i>`).join("");
      } else if (n !== s.ui.n) {
        if (own > 0) take(own, took[0][0]);
        tell(took[0]);
        wait = 1100;
        if (rob) { c.later(() => { take(rob, 2); tell(took[1]); }, 1100); wait = 2200; }
      } else if (took.length) { tell(took[0]); wait = 800; }
      bs.forEach((b, i) => (b.disabled = i + 1 > s.ui.n || s.over));
      return wait;
    },
  };
}

// ── 3D zar ──
const PIPS = ["", "4", "26", "246", "0268", "02468", "023568"];
const SIDES = { 1: "", 6: "rotateY(180deg)", 3: "rotateY(90deg)", 4: "rotateY(-90deg)", 2: "rotateX(90deg)", 5: "rotateX(-90deg)" };
const FRONT = { 1: "", 6: "rotateY(180deg)", 3: "rotateY(-90deg)", 4: "rotateY(90deg)", 2: "rotateX(-90deg)", 5: "rotateX(90deg)" }; // shu tomonni oldinga buradi
function cube(host, size) {
  const n = host.appendChild(el("cube", Object.entries(SIDES).map(([k, r]) =>
    `<span style="transform:${r} translateZ(${size / 2}px)">${[...Array(9)].map((_, i) => `<u${PIPS[k].includes(i) ? ' class="on"' : ""}></u>`).join("")}</span>`).join("")));
  const sh = host.appendChild(el("csh"));
  n.style.setProperty("--s", `${size}px`);
  sh.style.setProperty("--s", `${size}px`);
  const q = { x: 0, y: 0, z: 0, r: [0, 0, 0], face: 1 + Math.floor(Math.random() * 6), run: 0 };
  q.draw = () => {
    n.style.transform = `translate3d(${q.x - size / 2}px,${q.y - size / 2 - q.z * 0.35}px,${q.z}px) rotateX(-20deg) rotateY(${q.tilt || 16}deg) rotateX(${q.r[0]}deg) rotateY(${q.r[1]}deg) rotateZ(${q.r[2]}deg) ${FRONT[q.face]}`;
    sh.style.transform = `translate(${q.x - size / 2 + q.z * 0.25}px,${q.y - size / 2 + size * 0.2 + q.z * 0.2}px) scale(${1 + q.z / 260})`;
    sh.style.opacity = 0.5 - Math.min(0.35, q.z / 400);
  };
  q.stop = () => cancelAnimationFrame(q.run);
  /** (X, Y) joyga sakrab-sakrab dumalaydi va face tomoni bilan to'xtaydi. */
  q.roll = (X, Y, face, ms = 1050) => {
    q.stop();
    const x0 = q.x, y0 = q.y, z0 = q.z, t0 = performance.now(), sp = [540 + Math.random() * 500, 540 + Math.random() * 500, (Math.random() - 0.5) * 500];
    q.face = face;
    q.tilt = 10 + Math.random() * 14;
    let hop = 0;
    const f = (now) => {
      const k = Math.min(1, (now - t0) / (calm ? 1 : ms)), e = 1 - (1 - k) ** 2.4;
      q.x = x0 + (X - x0) * e;
      q.y = y0 + (Y - y0) * e;
      // uch marta sakraydi: har safar pastroq
      const seg = k < 0.45 ? [0, 0.45, 110] : k < 0.75 ? [0.45, 0.3, 45] : [0.75, 0.25, 14], u = (k - seg[0]) / seg[1];
      q.z = seg[2] * 4 * u * (1 - u) + z0 * Math.max(0, 1 - k * 3);
      if (seg[0] !== hop) { hop = seg[0]; sfx("place", { vol: 0.9 - hop, pitch: 1.6 }); }
      q.r = sp.map((v) => v * (1 - e));
      q.draw();
      if (k < 1) q.run = requestAnimationFrame(f);
    };
    q.run = requestAnimationFrame(f);
  };
  q.remove = () => { q.stop(); n.remove(); sh.remove(); };
  return q;
}

const HAND = { r: "✊", p: "✋", s: "✌️" }, BEATS = { r: "s", s: "p", p: "r" }, BITS = { r: ["🪨", "💥"], p: ["📄", "💨"], s: ["✂️", "✨"] };

/** Tosh-qaychi-qog'oz: uchta karta, tanlaganingizni maydonga uloqtirasiz. */
function handsTable(root, c, arena, send) {
  const bar = root.appendChild(el("acts cards")), hands = [];
  const bs = [["r", "Tosh"], ["p", "Qog'oz"], ["s", "Qaychi"]].map(([d, name]) => {
    const b = bar.appendChild(btn("act", `<b>${HAND[d]}</b><small>${name}</small>`));
    flick(b, () => c.can(true), () => {
      fly(root, b, hands[c.me].n.firstChild, HAND[d], { ms: 260, size: 56, arc: 30, spin: 0 });
      sfx("whoosh", { vol: 0.4 });
      c.later(() => { hands[c.me].show(d); play(hands[c.me].n, "pick"); }, 230);
      send(d);
    });
    return b;
  });
  return {
    hands,
    lock: (v) => bs.forEach((b) => (b.disabled = v)),
    seat(i, name) {
      const n = arena.appendChild(el(`hand h${i}`, `<div class="f"></div><small>${name}</small>`)), f = n.firstChild;
      hands[i] = {
        n,
        show(p) { n.className = `hand h${i}`; f.innerHTML = HAND[p]; n.dataset.p = JSON.stringify(p); },
        idle(cls = "", mark = "") { n.className = `hand h${i} ${cls}`; f.innerHTML = "✊" + mark; delete n.dataset.p; },
        shake() { n.className = `hand h${i} shaking`; f.innerHTML = "✊"; delete n.dataset.p; },
      };
    },
    /** Uch marta silkitib ochiladi, keyin yutgan qo'l yutqazganini uradi. */
    open(all, done) {
      hands.forEach((h) => h.shake());
      ["Tosh...", "Qaychi...", "Qog'oz!"].forEach((w, i) => c.later(() => { c.say(`✊ ${w}`, "they"); sfx("land"); }, i * 300));
      c.later(() => { all.forEach((p, i) => p && hands[i]?.show(p)); sfx("pop"); }, 900);
      c.later(() => {
        const duels = hands[2] ? [[0, 2], [1, 2]] : [[0, 1]];
        for (const [a, b] of duels) {
          if (all[a] === all[b]) continue;
          const [w, l] = BEATS[all[a]] === all[b] ? [a, b] : [b, a], W = hands[w].n.firstChild, L = hands[l].n.firstChild;
          const [x, y] = mid(root, W), [X, Y] = mid(root, L);
          W.animate([{ transform: "none" }, { transform: `translate(${(x - X) * 0.12}px,-14px) scale(1.15)`, offset: 0.35 }, { transform: `translate(${(X - x) * 0.72}px,${(Y - y) * 0.72}px) scale(1.4)`, offset: 0.6 }, { transform: "none" }], { duration: calm ? 1 : 620, easing: "ease-in-out" });
          c.later(() => { bits(root, L, BITS[all[w]], 14); play(hands[l].n, "smash"); play(arena, "quake"); sfx(all[w] === "s" ? "cut" : "crash", { vol: 0.8 }); c.haptic("medium"); }, 370);
        }
      }, 1150);
      c.later(done, 1900);
      return 3600;
    },
  };
}

/** Zar stoli: zarlarni ushlab silkitasiz va stolga uloqtirasiz. */
function diceTable(root, c, arena, send) {
  const felt = arena, hands = [], tip = felt.appendChild(el("tip", "👆 Ushlab silkiting va uloqtiring"));
  felt.tabIndex = 0;
  felt.setAttribute("role", "button");
  felt.ariaLabel = "Zar tashlash";
  let locked = true, grab = null, raf = 0, rattle = 0;
  const box = () => [felt.clientWidth, felt.clientHeight];
  const mine = () => hands[c.me];
  const frame = (t) => { // qo'lda silkinayotgan yoki javobni kutib havoda aylanayotgan zarlar
    raf = requestAnimationFrame(frame);
    const h = mine();
    if (!h || !(grab || h.air)) return;
    h.cubes.forEach((q, k) => {
      const [X, Y] = grab ? [grab.x + (k ? 30 : -30), grab.y] : [h.home[0] + (k ? 34 : -34), box()[1] * 0.45], v = grab ? 0.35 : 0.12;
      q.x += (X + Math.sin(t * 0.05 + k * 2) * (grab ? 9 : 2) - q.x) * v;
      q.y += (Y + Math.cos(t * 0.06 + k * 3) * (grab ? 7 : 2) - q.y) * v;
      q.z += ((grab ? 60 : 90) - q.z) * 0.2;
      q.r = q.r.map((r, i) => r + (grab ? 9 : 16) + i * 3 + k * 2);
      q.draw();
    });
    if (grab && t - rattle > 95) { rattle = t; sfx("place", { vol: 0.5, pitch: 1.5 + Math.random() * 0.8 }); }
  };
  raf = requestAnimationFrame(frame);
  const toss = () => { grab = null; const h = mine(); h.air = true; felt.classList.remove("grab"); sfx("whoosh", { vol: 0.6 }); c.haptic("medium"); send("roll"); };
  const pt = (e) => { const r = felt.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  felt.onpointerdown = (e) => {
    if (locked || !c.can(true)) return;
    felt.setPointerCapture(e.pointerId);
    grab = pt(e);
    grab.at = performance.now();
    mine().cubes.forEach((q) => q.stop());
    felt.classList.add("grab");
  };
  felt.onpointermove = (e) => { if (grab) Object.assign(grab, pt(e)); };
  felt.onpointerup = () => {
    if (!grab) return;
    const left = 420 - (performance.now() - grab.at); // shunchaki bosilsa ham bir lahza silkinadi
    left > 0 ? c.later(() => grab && toss(), left) : toss();
  };
  felt.onpointercancel = () => { grab = null; felt.classList.remove("grab"); };
  felt.onkeydown = (e) => { if ((e.code === "Enter" || e.code === "Space") && !locked && c.can(true)) { e.preventDefault(); toss(); } };

  return {
    hands,
    lock(v) { locked = v; tip.hidden = v; felt.classList.toggle("ready", !v); },
    seat(i, name, coop) {
      const n = felt.appendChild(el(`seat h${i}`, `<b class="sum"></b><small>${name}</small><i class="cup"></i>`)), sum = n.firstChild;
      const count = i === 2 ? 4 : 2, size = i === 2 || coop ? 38 : 46, me = i === c.me;
      const spot = () => { // o'zim pastda, raqib/robot tepada, sherik — yonimda
        const [w, h] = box();
        return i === 2 ? [w * 0.5, h * 0.24] : coop ? [w * (me ? 0.27 : 0.73), h * 0.72] : [w * 0.5, h * (me ? 0.73 : 0.25)];
      };
      const place = (k) => { const [x, y] = hand.home, g = size * (i === 2 ? 1.5 : 1.45); return [x + (k - (count - 1) / 2) * g, y]; };
      const hand = hands[i] = {
        n, home: [0, 0], air: false, cubes: [],
        layout() { hand.home = spot(); n.style.left = `${hand.home[0]}px`; n.style.top = `${hand.home[1]}px`; },
        make() { if (!hand.cubes.length) { hand.layout(); hand.cubes = [...Array(count)].map((_, k) => { const q = cube(felt, size); [q.x, q.y] = place(k); q.draw(); return q; }); } },
        show(p) {
          const quick = n.dataset.p === JSON.stringify(p);
          hand.make();
          hand.layout();
          n.className = `seat h${i}`;
          n.dataset.p = JSON.stringify(p);
          if (quick) return;
          if (!hand.air) hand.cubes.forEach((q, k) => { const [w, h] = box(); q.x = me ? w * 0.5 : w * (0.3 + 0.4 * Math.random()); q.y = me || (coop && i !== 2) ? h + 30 : -30; q.z = 60 + k * 10; }); // stol chetidan otiladi
          hand.air = false;
          hand.cubes.forEach((q, k) => { const [x, y] = place(k); q.roll(x + (Math.random() - 0.5) * 8, y + (Math.random() - 0.5) * 14, p[k], 950 + k * 110); });
          sum.textContent = "";
          c.later(() => { sum.textContent = p.reduce((a, b) => a + b, 0); play(sum, "bump"); }, 1000 + count * 60);
        },
        idle(cls = "") {
          n.className = `seat h${i} ${cls}`;
          delete n.dataset.p;
          hand.air = false;
          sum.textContent = "";
          hand.make();
          hand.layout();
          hand.cubes.forEach((q, k) => { q.stop(); const [x, y] = place(k); Object.assign(q, { x, y, z: 0, r: [0, 0, 0] }); q.draw(); });
        },
        shake() {},
      };
    },
    open(all, done) {
      c.say("🎲 Zarlar dumalayapti...", "they");
      all.forEach((p, i) => p && hands[i] && hands[i].n.dataset.p !== JSON.stringify(p) && hands[i].show(p));
      c.later(done, 1500);
      return 3500;
    },
    destroy: () => { cancelAnimationFrame(raf); hands.forEach((h) => h.cubes.forEach((q) => q.stop())); },
  };
}

// ── Raundli o'yinlar: yashirin tanlov, keyin birga ochiladi ──
const KIND = {
  rps: { table: handsTable, ask: "✊✋✌️ Kartani maydonga uloqtiring!", wait: "tanlashi" },
  dice: { table: diceTable, ask: "🎲 Zarni silkitib tashlang!", wait: "zar tashlashi" },
};
const rounds = (kind) => (root, c) => {
  const K = KIND[kind], arena = root.appendChild(el(`arena ${kind}`));
  let rnd = 0;
  const T = K.table(root, c, arena, async (d) => { T.lock(true); await c.send(d); }), hands = T.hands;
  function idle(s) {
    const u = s.ui;
    if (u.mine) { if (hands[s.me].n.dataset.p !== JSON.stringify(u.mine)) { hands[s.me].show(u.mine); play(hands[s.me].n, "pick"); } }
    [0, 1].forEach((i) => (i !== s.me || !u.mine) && hands[i].idle(u.picked[i] ? "ready" : i === s.me ? "" : "think", u.picked[i] ? "<s>✓</s>" : ""));
    hands[2]?.idle();
    T.lock(!!u.mine || s.me === null || s.over);
  }
  function reveal(s) {
    const { picks, w, bot, res } = s.ui.shown, ok = res ? null : w ?? null;
    const sum = (a) => a.reduce((x, y) => x + y, 0);
    [...picks, bot].forEach((p, i) => p && hands[i] && hands[i].n.dataset.p !== JSON.stringify(p) && hands[i].show(p));
    // har kim uchun natija: 1 yutdi, -1 yutqazdi, 0 durang
    const d = s.coop && !res ? Math.sign(sum(picks.flat()) - sum(bot)) : 0;
    const r = res || (s.coop ? [d, d] : ok === null ? [0, 0] : ok ? [-1, 1] : [1, -1]);
    r.forEach((v, i) => hands[i].n.classList.add(v > 0 ? "win" : v < 0 ? "lose" : "tie"));
    if (s.me === null) return;
    const v = s.coop && res ? r[0] + r[1] : r[s.me], who = s.coop ? "Raund jamoaniki!" : "Raund sizniki!";
    const pts = kind === "dice" ? (s.coop ? ` ${sum(picks.flat())} : ${sum(bot)}` : ` ${sum(picks[s.me])} : ${sum(picks[1 - s.me])}`) : "";
    c.say((v > 0 ? `✅ ${who}` : v < 0 ? `❌ Raund ${s.coop ? "robotniki" : "raqibniki"}` : "🤝 Bu raund durang") + pts, v > 0 ? "won" : v < 0 ? "lost" : "drawn");
    if (v > 0) bits(root, hands[s.me].n, ["⭐", "✨", "🎉"], 12);
    sfx(v > 0 ? "coin" : v < 0 ? "hurt" : "pop", { vol: 0.7 });
  }
  return {
    pts: (s) => (s.coop ? [] : s.ui.score),
    info: (s) => (s.coop ? `🤝 Jamoa <b class="big">${s.ui.score[0]}</b> : <b class="big">${s.ui.score[1]}</b> Robot 🤖 &nbsp;·&nbsp; ${s.ui.target} ochkogacha` : `${s.ui.target} ochkogacha`),
    banner: (s) => {
      const mine = s.me !== null && !s.ui.mine;
      return { mine: s.me === null ? null : mine, on: [0, 1].filter((i) => !s.ui.picked[i]), html: mine ? K.ask : `${s.players[c.other]} ${K.wait} kutilmoqda<i class="dots"><u></u><u></u><u></u></i>` };
    },
    update(s, first) {
      if (first) {
        (s.me === 1 ? [1, 0] : [0, 1]).forEach((i) => T.seat(i, i === s.me ? "Siz" : s.players[i], s.coop));
        if (s.coop) T.seat(2, ROBOT, true);
      }
      const news = s.ui.shown && s.ui.rnd !== rnd;
      rnd = s.ui.rnd;
      if (s.over) T.lock(true);
      if (first && s.over) return reveal(s), 0;
      if (first || !news) return idle(s), 0;
      T.lock(true);
      const wait = T.open([...s.ui.shown.picks, s.ui.shown.bot], () => reveal(s));
      if (!s.over) c.later(() => idle(s), wait);
      return wait;
    },
    destroy: T.destroy,
  };
};

// ── Viktorina va matematika ──
function quiz(root, c) {
  const top = root.appendChild(el("dotsrow")), card = root.appendChild(el("q")), opts = root.appendChild(el("opts"));
  let shown = "", marks = [], cur = null;
  function draw(key, q, list) { // yangi savol — yonidan sirpanib kiradi
    if (shown === key) return false;
    shown = key;
    card.innerHTML = q;
    play(card, "in");
    opts.replaceChildren(...(list || []).map((t, k) => {
      const b = btn("opt2", "", async () => {
        if (!c.can(true) || b.disabled) return;
        [...opts.children].forEach((x) => (x.disabled = true));
        b.classList.add("sel");
        await c.send(`a${k}:${key}`);
      });
      b.textContent = t;
      b.style.setProperty("--i", k);
      return b;
    }));
    return true;
  }
  function tags(picks, s) { // kim qaysi javobni tanladi
    opts.querySelectorAll("em").forEach((x) => x.remove());
    picks.forEach((k, i) => k != null && opts.children[k]?.append(Object.assign(el(`p${i}`, "", "em"), { textContent: i === s.me ? "Siz" : new DOMParser().parseFromString(s.players[i], "text/html").body.textContent })));
  }
  function phase(s) {
    const u = s.ui, p = u.prev, wait = Math.max(0, u.at - c.now());
    top.style.setProperty("--n", u.total > 15 ? Math.ceil(u.total / 2) : u.total);
    top.innerHTML = [...Array(u.total)].map((_, k) => `<i class="${marks[k] || (k === u.n && !s.over ? "now" : k < u.n ? "past" : "")}"></i>`).join("");
    if (p && (s.over || wait > 0.05)) {
      draw(p.n, p.q, p.opts);
      const good = p.picks.findIndex((k) => k === p.ans);
      [...opts.children].forEach((b, k) => {
        b.disabled = true;
        b.classList.toggle("ok", k === p.ans);
        b.classList.toggle("bad", p.picks.includes(k) && k !== p.ans);
      });
      tags(p.picks, s);
      if (marks[p.n] === undefined) {
        marks[p.n] = good < 0 ? "bad" : s.coop || good === s.me ? "ok" : "their";
        top.children[p.n].className = marks[p.n];
        sfx(marks[p.n] === "ok" ? "coin" : "hurt", { vol: 0.7 });
        if (good >= 0) { fly(root, opts.children[p.ans], top.children[p.n], "⭐", { ms: 620, size: 30 }); bits(root, opts.children[p.ans], ["⭐", "✨", "🎉"], 12); } else play(root, "quake");
        c.haptic(marks[p.n] === "ok" ? "medium" : "light");
      }
      c.say(good < 0 ? `❌ To'g'ri javob: ${p.opts[p.ans]}` : `✅ ${c.name(good)} ${good === s.me ? "topdingiz!" : "topdi!"}`, marks[p.n] === "ok" ? "won" : "lost");
      return s.over ? 1900 : wait * 1000;
    }
    if (s.over) return 0;
    if (wait > 0.05) { shown = ""; card.innerHTML = "Tayyorlaning..."; opts.replaceChildren(); c.say("🧠 Savollar boshlanmoqda", "they"); return wait * 1000; }
    if (draw(u.n, u.q, u.opts)) sfx("pop", { vol: 0.6 });
    [...opts.children].forEach((b, k) => { b.disabled = u.mine != null; b.classList.toggle("bad", u.mine === k); b.classList.remove("sel"); });
    return 0;
  }
  return {
    pts: (s) => s.ui.score,
    info: (s) => (s.ui.lives == null ? "" : `Umumiy jon: ${"❤️".repeat(s.ui.lives)}${"🖤".repeat(s.ui.full - s.ui.lives)}`),
    banner: (s) => (s.ui.mine != null && !s.over
      ? { mine: false, on: [c.other], html: `❌ Noto'g'ri. ${s.players[c.other]} o'ylayapti<i class="dots"><u></u><u></u><u></u></i>` }
      : { mine: s.me === null ? null : true, on: [0, 1].filter((i) => !s.ui.locked.includes(i)), html: s.coop ? "🧠 Birga o'ylang — bittangiz javob bering" : "⚡ Kim birinchi topadi?" }),
    update(s, first) {
      if (first) marks = [...Array(s.ui.prev?.n ?? 0)].map(() => "past");
      cur = s;
      const go = () => { // javob ko'rsatib bo'lingach — keyingi savol; soat surilib vaqt yetmagan bo'lsa, yana kutadi
        if (cur !== s) return 0;
        const wait = phase(s);
        if (wait && !s.over) c.later(go, wait);
        return wait;
      };
      return go();
    },
  };
}

// ── Jang va Boss ──
function fighter(root, cls, face, name) {
  const n = root.appendChild(el(`ft ${cls}`, `<div class="face"><span>${face}</span><b class="sh">🛡</b></div><small>${name}</small><div class="hp"><i></i><em></em></div>`));
  const face1 = n.querySelector(".face"), bar = n.querySelector(".hp i"), num = n.querySelector(".hp em");
  let hp = null;
  return {
    n,
    hp(v, max = 100) {
      if (hp === v) return;
      hp = v;
      bar.style.width = `${(v / max) * 100}%`;
      bar.className = v > max / 2 ? "" : v > max / 4 ? "mid" : "low";
      num.textContent = v;
      n.classList.toggle("dead", v <= 0);
    },
    shield(v) { n.classList.toggle("guard", !!v); },
    act(a) { play(face1, a); },
    float(t, k) {
      const f = face1.appendChild(el(`fl ${k}`, t));
      setTimeout(() => f.remove(), 1100);
    },
    hit(dmg, blocked) {
      if (!dmg) { this.float("Xato!", "miss"); play(face1, "dodge"); sfx("whoosh", { vol: 0.6 }); return; }
      this.float(`−${dmg}${blocked ? " 🛡" : ""}`, "dmg");
      play(face1, "hurt");
      sfx(dmg > 22 ? "crash" : "hit");
    },
  };
}
const ACT = [["atk", "⚔️", "Hujum", "ushlab turing"], ["pow", "💥", "Kuchli zarba", "aniq bo'lmasa — xato"], ["def", "🛡", "Himoya", "zarba yarmi"], ["heal", "💚", "Davolash", ""]];
const slash = () => { const n = el("slash"); setTimeout(() => n.remove(), 320); return n; };
function fight(boss) {
  return (root, c) => {
    const arena = root.appendChild(el(`fight${boss ? " boss" : ""}`)), bar = root.appendChild(el("acts two"));
    let dragon, f = [];
    const go = async (d) => {
      if (!c.can()) return;
      bs.forEach((b) => (b.disabled = true));
      await c.send(d);
    };
    // zarba o'lchagichi: tugma bosib turiladi, ko'rsatkich yashil joyga kelganda qo'yib yuboriladi (tez bosilsa — ikkinchi bosish to'xtatadi)
    const meter = root.appendChild(el("meter", "<i></i><u></u><em>Yashil joyda qo'yib yuboring!</em>")), pin = meter.children[1];
    let m = null;
    const spot = () => { const k = ((performance.now() - m.t) / m.ms) % 2; return k < 1 ? k : 2 - k; };
    const tick = () => { if (!m) return; pin.style.left = `${spot() * 100}%`; m.raf = requestAnimationFrame(tick); };
    const start = (d) => {
      if (!c.can()) return;
      m = { d, t: performance.now(), ms: d === "pow" ? 520 : 760 };
      meter.className = `meter on ${d}`;
      tick();
      c.later(() => m && fire(), 5000);
    };
    const fire = () => {
      const q = Math.round((1 - Math.abs(spot() - 0.5) * 2) * 100), { d, raf } = m;
      cancelAnimationFrame(raf);
      m = null;
      meter.classList.add("hit");
      setTimeout(() => (meter.className = "meter"), 260);
      go(`${d}:${q}`);
    };
    const bs = ACT.map(([d, ico, name, sub]) => {
      const b = bar.appendChild(btn(`act a-${d}`, `<b>${ico} ${boss && d === "def" ? "Qalqon" : name}</b><small>${boss && d === "heal" ? "sherikni" : sub}</small>`));
      if (d === "def" || d === "heal") { b.onclick = () => !m && go(d); return b; }
      b.onpointerdown = (e) => { if (b.disabled) return; b.setPointerCapture(e.pointerId); m ? fire() : start(d); };
      b.onpointerup = () => m && performance.now() - m.t > 220 && fire();
      b.onclick = (e) => e.detail === 0 && (m ? fire() : start(d)); // klaviatura
      return b;
    });
    const settle = (s) => {
      const u = s.ui, heals = boss ? u.heals : u.heals[s.me] ?? 0;
      f.forEach((x, i) => { x.hp(u.hp[i], u.full); x.shield(boss ? u.shield : u.guard[i]); });
      dragon?.hp(u.boss, u.max);
      bs.forEach((b, i) => (b.disabled = s.over || s.turn !== s.me || (ACT[i][0] === "heal" && !heals)));
      bs[3].querySelector("small").textContent = `${boss ? "sherikni" : "12–20 jon"} · ${heals} marta`;
    };
    return {
      update(s, first) {
        const u = s.ui, e = u.ev;
        if (first) {
          if (boss) dragon = fighter(arena, "drg", "🐉", "Ajdar");
          const row = boss ? arena.appendChild(el("heroes")) : arena;
          (s.me === 1 ? [1, 0] : [0, 1]).forEach((i, k) => (f[i] = fighter(row, `p${i}${k ? " right" : ""}`, i ? "🧙" : "🥷", i === s.me ? "Siz" : s.players[i])));
        }
        if (first || !e) return settle(s), 0;
        bs.forEach((b) => (b.disabled = true));
        const me = f[e.by], to = boss ? dragon : f[1 - e.by], who = c.name(e.by), you = e.by === s.me;
        const cls = you || boss ? "won" : "lost";
        if (e.act === "heal") {
          const h = boss ? f[1 - e.by] : me;
          me.act("cast");
          if (h !== me) fly(root, me.n, h.n, "💚", { ms: 380 });
          bits(root, h.n, ["💚", "✨", "➕"], 10);
          h.float(`+${e.heal}`, "heal");
          sfx("upgrade");
          c.say(`💚 ${who}: +${e.heal} jon`, cls);
        } else if (e.act === "def") {
          me.act("cast");
          bits(root, me.n, ["🛡", "✨"], 6);
          sfx("build");
          c.say(`🛡 ${who} ${you ? "himoyalandingiz" : "himoyaga o'tdi"}`, cls);
        } else {
          const pow = e.act === "pow", t = pow ? 380 : 200;
          me.act(pow ? "cast" : "lunge");
          if (pow) { fly(root, me.n, to.n, "☄️", { ms: 380, size: 46, arc: 40, spin: 0 }); sfx("whoosh"); }
          c.later(() => {
            to.hit(e.dmg, e.blocked);
            if (!e.dmg) return;
            bits(root, to.n, pow ? ["🔥", "💥", "✨"] : ["💥", "⚡"], e.crit ? 18 : 9);
            if (!pow) to.n.querySelector(".face").append(slash());
            if (e.crit || pow) { play(arena, "quake"); c.haptic("heavy"); }
          }, t);
          c.say(e.dmg ? `${e.crit ? "🎯 ANIQ! " : ""}${e.act === "pow" ? "💥" : "⚔️"} ${who} ${e.dmg} zarar ${you ? "berdingiz" : "berdi"}` : `💨 ${who} ${you ? "xato urdingiz" : "xato urdi"}!`, cls);
        }
        if (!boss) { c.later(() => settle(s), 440); return s.over ? 1500 : 1200; }
        // avval bizning zarba, keyin ajdarning javobi
        c.later(() => dragon.hp(u.boss, u.max), 440);
        f.forEach((x) => x.shield(e.blocked));
        if (!e.hits) { c.later(() => settle(s), 300); return 1400; }
        c.later(() => {
          dragon.act("roar");
          for (const [i] of e.hits) for (let k = 0; k < 5; k++) c.later(() => fly(root, dragon.n, f[i].n, "🔥", { ms: 320, size: 24 + k * 5, arc: 0, spin: 90 }), k * 45);
          sfx(e.rage ? "boom" : "whoosh");
          c.say(e.rage ? "🔥 Ajdar g'azabi — ikkalangizga!" : `🐉 Ajdar ${c.name(e.hits[0][0])}${e.hits[0][0] === s.me ? "ga" : "ga"} hujum qildi`, "lost");
        }, 1000);
        c.later(() => { for (const [i, d] of e.hits) { f[i].hit(d, e.blocked); bits(root, f[i].n, ["🔥", "💥"], 8); } play(arena, "quake"); settle(s); }, 1360);
        return 2300;
      },
    };
  };
}

// ── Juftlik: karta joyida aylanadi, mos kelmasa o'zi yopiladi ──
function memory(root, c) {
  let cards = [], moves = 0;
  const deal = (n) => [...Array(n)].map((_, k) => root.appendChild(btn("mc", '<span class="in"><i class="bk"></i><i class="fr"></i></span>', async () => {
    if (cards[k].classList.contains("up") || !c.can()) return;
    cards[k].classList.add("peek"); // server javobigacha ham bosilgani ko'rinib turadi
    try { await c.send(`m${k}`); } finally { cards[k].classList.remove("peek"); }
  }, `${k + 1}-karta`)));
  const up = (k, e) => {
    if (cards[k].classList.contains("up")) return;
    cards[k].querySelector(".fr").textContent = e;
    cards[k].classList.add("up");
    sfx("click");
  };
  return {
    pts: (s) => (s.coop ? [] : s.ui.score),
    info: (s) => (s.coop ? `Juftlar <b class="big">${s.ui.found.length / 2}</b>/${s.ui.cards.length / 2} &nbsp;·&nbsp; Urinish <b class="big">${s.ui.moves}</b>/${s.ui.limit}` : `Topildi: ${s.ui.found.length / 2}/${s.ui.cards.length / 2} juft`),
    banner: (s) => (s.ui.open.length === 1 ? {
      mine: s.me === null ? null : s.turn === s.me, on: [s.turn],
      html: s.turn === s.me ? "👉 Endi juftini toping!" : `${s.players[s.turn]} juftini qidirmoqda<i class="dots"><u></u><u></u><u></u></i>`,
    } : null),
    update(s, first) {
      const u = s.ui, p = u.pair, news = !first && p && u.moves !== moves;
      if (first) { cards = deal(u.cards.length); root.classList.toggle("many", u.cards.length > 20); }
      moves = u.moves;
      let wait = 0;
      const now = [...u.found, ...(u.open.length === 1 && !news ? u.open : [])];
      now.forEach((k) => (!news || !p.c.includes(k)) && up(k, u.cards[k]));
      u.found.forEach((k) => (!news || !p.c.includes(k)) && cards[k].classList.add("got"));
      if (news) {
        const [a, b] = p.c, gap = cards[a].classList.contains("up") ? 0 : 450;
        up(a, p.e[0]);
        c.later(() => up(b, p.e[1]), gap);
        if (p.ok) {
          c.later(() => {
            for (const k of p.c) cards[k].classList.add("got");
            sfx("perfect");
            c.haptic("medium");
            c.say(`✨ ${c.name(p.by)} juft ${p.by === s.me ? "topdingiz" : "topdi"}! ${p.e[0]}`, p.by === s.me || s.coop ? "won" : "lost");
          }, gap + 420);
          wait = gap + 1100;
        } else {
          c.later(() => {
            for (const k of p.c) cards[k].classList.add("no");
            c.say("🙈 Mos kelmadi", "drawn");
          }, gap + 520);
          c.later(() => { for (const k of p.c) cards[k].classList.remove("up", "no"); sfx("land"); }, gap + 1350);
          wait = gap + 1650;
          if (u.open.length === 1) c.later(() => up(u.open[0], u.cards[u.open[0]]), wait);
        }
      }
      if (s.over) c.later(() => cards.forEach((x, k) => { if (!x.classList.contains("up")) { x.classList.add("ghost"); up(k, u.cards[k]); } }), wait);
      return wait;
    },
  };
}

const BOARDS = {
  xo: series(xo), xoco: series(xo), c4: series(c4), c4co: series(c4), nim: series(nim), nimco: series(nim), rps: rounds("rps"), rpsco: rounds("rps"), dice: rounds("dice"), diceco: rounds("dice"),
  quiz, quizco: quiz, math: quiz, mathco: quiz, duel: fight(false), boss: fight(true), memvs: memory, memco: memory,
};
