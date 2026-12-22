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
    turn.innerHTML = html;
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
      queue.forEach((t) => clearTimeout(t.id));
      queue = [];
      root.replaceChildren();
      root.dataset.turn = "";
      document.title = "O'yinlar — do'st bilan o'yna";
    },
  };
}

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

// ── Gugurt: olingan cho'plar uchib ketadi ──
function nim(root, c) {
  const box = root.appendChild(el("sticks")), bar = root.appendChild(el("acts three"));
  let n = 0;
  const mark = (k) => [...box.querySelectorAll("i:not(.off)")].forEach((x, i, a) => x.classList.toggle("sel", i >= a.length - k));
  const take = (k, who) => {
    const live = [...box.querySelectorAll("i:not(.off)")].slice(-k);
    live.reverse().forEach((x, i) => { x.style.transitionDelay = `${i * 70}ms`; x.className = `off w${who}`; });
    n -= k;
    sfx("whoosh", { vol: 0.5 });
  };
  const bs = [1, 2, 3].map((k) => {
    const b = bar.appendChild(btn("act", `<b>${k} ta</b><small>olish</small>`, async () => {
      if (k > n || !c.can()) return;
      mark(0);
      take(k, c.me);
      await c.send(`t${k}`);
    }));
    b.onpointerenter = () => mark(Math.min(k, n));
    b.onpointerleave = () => mark(0);
    return b;
  });
  const tell = ([who, k]) => c.say(`${c.name(who)} <b>${k} ta</b> ${who === c.me ? "oldingiz" : "oldi"}`, "drawn");
  return {
    info: (s) => `Qoldi: <b class="big">${s.ui.n}</b> ta &nbsp;·&nbsp; oxirgisini olgan yutqazadi`,
    update(s, first) {
      let wait = 0;
      const took = s.ui.took, rob = took[1]?.[1] || 0, own = n - s.ui.n - rob;
      if (first || own < 0 || n < s.ui.n) {
        n = s.ui.n;
        box.innerHTML = "<i></i>".repeat(n);
      } else if (n !== s.ui.n) {
        if (own > 0) take(own, took[0][0]);
        tell(took[0]);
        wait = 900;
        if (rob) { c.later(() => { take(rob, 2); tell(took[1]); }, 900); wait = 1900; }
      } else if (took.length) { tell(took[0]); wait = 700; }
      bs.forEach((b, i) => (b.disabled = i + 1 > s.ui.n || s.over));
      return wait;
    },
  };
}

// ── Tosh-qaychi-qog'oz va zar: yashirin tanlov, keyin birga ochiladi ──
const HAND = { r: "✊", p: "✋", s: "✌️" };
const PIPS = ["", "4", "26", "246", "0268", "02468", "023568"];
const die = (n) => `<span class="die">${[...Array(9)].map((_, k) => `<u${PIPS[n].includes(k) ? ' class="on"' : ""}></u>`).join("")}</span>`;
const dice = (p) => `<span class="dcs">${p.map(die).join("")}</span><em>${p.reduce((a, b) => a + b, 0)}</em>`;
const KIND = {
  rps: { face: (p) => HAND[p], blank: "✊", acts: [["r", "✊", "Tosh"], ["p", "✋", "Qog'oz"], ["s", "✌️", "Qaychi"]], ask: "✊✋✌️ Tanlang!", wait: "tanlashi" },
  dice: { face: dice, blank: dice([1, 1]).replace(/<em>.*/, ""), acts: [["roll", "🎲", "Tashlash"]], ask: "🎲 Zarni tashlang!", wait: "zar tashlashi" },
};
const rounds = (kind) => (root, c) => {
  const K = KIND[kind], arena = root.appendChild(el(`arena ${kind}`)), bar = root.appendChild(el("acts")), hands = [];
  let rnd = 0;
  const bs = K.acts.map(([d, ico, name]) => bar.appendChild(btn("act", `<b>${ico}</b><small>${name}</small>`, async () => {
    if (!c.can(true)) return;
    bs.forEach((b) => (b.disabled = true));
    if (kind === "rps") { hands[c.me].show(d); play(hands[c.me].n, "pick"); } else hands[c.me].shake();
    await c.send(d);
  })));
  function hand(i, name, small) {
    const n = arena.appendChild(el(`hand h${i}`, `<div class="f"></div><small>${name}</small>`)), f = n.firstChild;
    const blank = i === 2 && kind === "dice" ? K.blank + K.blank : K.blank; // robotda 4 ta zar
    return hands[i] = {
      n,
      show(p) { n.className = `hand h${i}`; f.innerHTML = K.face(p); n.dataset.p = JSON.stringify(p); },
      idle(cls = "", mark = "") { n.className = `hand h${i} ${cls}`; f.innerHTML = blank + mark; delete n.dataset.p; },
      shake() { n.className = `hand h${i} shaking`; f.innerHTML = blank; delete n.dataset.p; sfx("land"); },
    };
  }
  function idle(s) {
    const u = s.ui;
    if (u.mine) { if (hands[s.me].n.dataset.p !== JSON.stringify(u.mine)) { hands[s.me].show(u.mine); play(hands[s.me].n, "pick"); } }
    [0, 1].forEach((i) => (i !== s.me || !u.mine) && hands[i].idle(u.picked[i] ? "ready" : "think", u.picked[i] ? "<s>✓</s>" : ""));
    hands[2]?.idle();
    bs.forEach((b) => (b.disabled = !!u.mine || s.me === null));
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
    c.say(v > 0 ? `✅ ${who}` : v < 0 ? "❌ Raund raqibniki" : "🤝 Bu raund durang", v > 0 ? "won" : v < 0 ? "lost" : "drawn");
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
        (s.me === 1 ? [1, 0] : [0, 1]).forEach((i) => hand(i, i === s.me ? "Siz" : s.players[i]));
        if (s.coop) hand(2, ROBOT);
      }
      const news = s.ui.shown && s.ui.rnd !== rnd;
      rnd = s.ui.rnd;
      if (s.over) bs.forEach((b) => (b.disabled = true));
      if (first && s.over) return reveal(s), 0;
      if (first || !news) return idle(s), 0;
      bs.forEach((b) => (b.disabled = true));
      const all = [...s.ui.shown.picks, s.ui.shown.bot];
      hands.forEach((h, i) => h.n.dataset.p !== JSON.stringify(all[i]) && h.shake());
      c.say("Ochilmoqda...", "they");
      c.later(() => reveal(s), 750);
      if (!s.over) c.later(() => idle(s), 2700);
      return s.over ? 2100 : 2700;
    },
  };
};

// ── Viktorina va matematika ──
function quiz(root, c) {
  const top = root.appendChild(el("dotsrow")), card = root.appendChild(el("q")), opts = root.appendChild(el("opts"));
  let shown = "", marks = [];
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
    info: (s) => (s.ui.lives == null ? "" : `Umumiy jon: ${"❤️".repeat(s.ui.lives)}${"🖤".repeat(3 - s.ui.lives)}`),
    banner: (s) => (s.ui.mine != null && !s.over
      ? { mine: false, on: [c.other], html: `❌ Noto'g'ri. ${s.players[c.other]} o'ylayapti<i class="dots"><u></u><u></u><u></u></i>` }
      : { mine: s.me === null ? null : true, on: [0, 1].filter((i) => !s.ui.locked.includes(i)), html: s.coop ? "🧠 Birga o'ylang — bittangiz javob bering" : "⚡ Kim birinchi topadi?" }),
    update(s, first) {
      if (first) marks = [...Array(s.ui.prev?.n ?? 0)].map(() => "past");
      const wait = phase(s);
      if (wait && !s.over) c.later(() => phase(s), wait); // javob ko'rsatib bo'lingach — keyingi savol
      return wait;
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
const ACT = [["atk", "⚔️", "Hujum", "12–20 zarar"], ["pow", "💥", "Kuchli zarba", "25–38, ba'zan xato"], ["def", "🛡", "Himoya", "zarba yarmi"], ["heal", "💚", "Davolash", ""]];
function fight(boss) {
  return (root, c) => {
    const arena = root.appendChild(el(`fight${boss ? " boss" : ""}`)), bar = root.appendChild(el("acts two"));
    let dragon, f = [];
    const bs = ACT.map(([d, ico, name, sub]) => bar.appendChild(btn(`act a-${d}`, `<b>${ico} ${boss && d === "def" ? "Qalqon" : name}</b><small>${boss && d === "heal" ? "sherikni" : sub}</small>`, async () => {
      if (!c.can()) return;
      bs.forEach((b) => (b.disabled = true));
      await c.send(d);
    })));
    const settle = (s) => {
      const u = s.ui, heals = boss ? u.heals : u.heals[s.me] ?? 0;
      f.forEach((x, i) => { x.hp(u.hp[i]); x.shield(boss ? u.shield : u.guard[i]); });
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
          h.float(`+${e.heal}`, "heal");
          sfx("upgrade");
          c.say(`💚 ${who}: +${e.heal} jon`, cls);
        } else if (e.act === "def") {
          me.act("cast");
          sfx("build");
          c.say(`🛡 ${who} ${you ? "himoyalandingiz" : "himoyaga o'tdi"}`, cls);
        } else {
          me.act("lunge");
          c.later(() => to.hit(e.dmg, e.blocked), 200);
          c.say(e.dmg ? `${e.act === "pow" ? "💥" : "⚔️"} ${who} ${e.dmg} zarar ${you ? "berdingiz" : "berdi"}` : `💨 ${who} ${you ? "xato urdingiz" : "xato urdi"}!`, cls);
        }
        if (!boss) { c.later(() => settle(s), 260); return s.over ? 1400 : 1000; }
        // avval bizning zarba, keyin ajdarning javobi
        c.later(() => dragon.hp(u.boss, u.max), 260);
        f.forEach((x) => x.shield(e.blocked));
        if (!e.hits) { c.later(() => settle(s), 300); return 1400; }
        c.later(() => {
          dragon.act("roar");
          sfx(e.rage ? "boom" : "whoosh");
          c.say(e.rage ? "🔥 Ajdar g'azabi — ikkalangizga!" : `🐉 Ajdar ${c.name(e.hits[0][0])}${e.hits[0][0] === s.me ? "ga" : "ga"} hujum qildi`, "lost");
        }, 1000);
        c.later(() => { for (const [i, d] of e.hits) f[i].hit(d, e.blocked); settle(s); }, 1300);
        return 2300;
      },
    };
  };
}

// ── Juftlik: karta joyida aylanadi, mos kelmasa o'zi yopiladi ──
function memory(root, c) {
  const cards = [...Array(16)].map((_, k) => root.appendChild(btn("mc", '<span class="in"><i class="bk"></i><i class="fr"></i></span>', async () => {
    if (cards[k].classList.contains("up") || !c.can()) return;
    cards[k].classList.add("peek"); // server javobigacha ham bosilgani ko'rinib turadi
    try { await c.send(`m${k}`); } finally { cards[k].classList.remove("peek"); }
  }, `${k + 1}-karta`)));
  let moves = 0;
  const up = (k, e) => {
    if (cards[k].classList.contains("up")) return;
    cards[k].querySelector(".fr").textContent = e;
    cards[k].classList.add("up");
    sfx("click");
  };
  return {
    pts: (s) => (s.coop ? [] : s.ui.score),
    info: (s) => (s.coop ? `Juftlar <b class="big">${s.ui.found.length / 2}</b>/8 &nbsp;·&nbsp; Urinish <b class="big">${s.ui.moves}</b>/${s.ui.limit}` : `Topildi: ${s.ui.found.length / 2}/8 juft`),
    banner: (s) => (s.ui.open.length === 1 ? {
      mine: s.me === null ? null : s.turn === s.me, on: [s.turn],
      html: s.turn === s.me ? "👉 Endi juftini toping!" : `${s.players[s.turn]} juftini qidirmoqda<i class="dots"><u></u><u></u><u></u></i>`,
    } : null),
    update(s, first) {
      const u = s.ui, p = u.pair, news = !first && p && u.moves !== moves;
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
  xo, xoco: xo, c4, c4co: c4, nim, nimco: nim, rps: rounds("rps"), rpsco: rounds("rps"), dice: rounds("dice"), diceco: rounds("dice"),
  quiz, quizco: quiz, math: quiz, mathco: quiz, duel: fight(false), boss: fight(true), memvs: memory, memco: memory,
};
