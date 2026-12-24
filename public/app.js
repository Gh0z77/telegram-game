// Sayt: o'yin tanlash, xona, chat. O'yin holati serverda (/api/room), brauzer uni tez-tez so'rab turadi.
// Telegram ichida ochilsa — Telegram akkaunti bilan (initData'ni server imzo bo'yicha tekshiradi).
import { sfx, audio } from "./sfx.js";
import { classic } from "./classic.js";
import { intro } from "./intro.js";
import { recorder } from "./net.js";

const tg = window.Telegram?.WebApp;
const initData = tg?.initData || "";
tg?.ready();
tg?.expand();
tg?.setHeaderColor?.("#0f0f13");
tg?.setBackgroundColor?.("#0f0f13");
if (tg?.isVersionAtLeast?.("7.7")) tg.disableVerticalSwipes(); // pastga surilganda o'yin yopilib qolmasin
const $ = (s) => document.querySelector(s);
const haptic = (k = "light") => tg?.HapticFeedback?.impactOccurred(k);
const swap = (fn) => (document.startViewTransition ? document.startViewTransition(fn) : fn());

// har bir varaq alohida o'yinchi — bitta kompyuterda ikki varaq ochib o'zingiz bilan sinab ko'rish mumkin
const sid = sessionStorage.sid || (sessionStorage.sid = crypto.randomUUID().replaceAll("-", ""));
const nameInput = $("#name");
nameInput.value = localStorage.name || "";
nameInput.oninput = () => {
  localStorage.name = nameInput.value.trim();
  setAvatar();
};
let isTg = false, bot = "", botApp = false;

// uzoq kutiladigan joylarda (xona, 3D yuklash) — aylanib turadigan belgi
function loading(text) {
  $("#loading").hidden = !text;
  if (text) $("#loading span").textContent = text;
}

let games = {}, S = null, room = null, chatAfter = 0, pollT = 0, live = null, liveSeed = 0, offset = 0, bestRtt = Infinity, busy = false;
let table = null, rec = null, doneMsg = "", goneAt = 0, fails = 0, chatAt = 0;

const again = () => new Promise((r) => setTimeout(r, 400));
/** O'yin fayli; yuklanmasa, bir marta qayta uriniladi. */
const load = (f) => import(`./${f}.js`).catch(() => again().then(() => import(`./${f}.js?2`)));

async function api(op, body = {}) {
  let t0 = 0;
  const post = () => {
    t0 = Date.now();
    return fetch("/api/room", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ op, sid, tg: initData, name: nameInput.value.trim(), ...body }),
    });
  };
  const r = await post().catch(() => again().then(post)); // telefonda internet bir lahza uzilsa — o'zi qayta so'raydi
  const s = await r.json(), rtt = Date.now() - t0;
  // server soati: eng tez kelgan javobdan olamiz. Har javobda qayta hisoblansa, jonli o'yinlarda vaqt oldinga-orqaga sakraydi
  if (s.now && rtt < bestRtt - 5) {
    bestRtt = rtt;
    offset = s.now - (t0 + rtt / 2) / 1000;
  }
  return s;
}

function toast(t) {
  if (!t) return;
  const el = $("#toast");
  el.textContent = t;
  el.classList.add("on");
  clearTimeout(el.t);
  el.t = setTimeout(() => el.classList.remove("on"), 1800);
}

function setAvatar() {
  const a = $("#ava"), photo = tg?.initDataUnsafe?.user?.photo_url;
  a.style.backgroundImage = isTg && photo ? `url("${encodeURI(photo)}")` : "";
  a.textContent = isTg && photo ? "" : (nameInput.value.trim()[0] || "?").toUpperCase();
}

// ── bosh sahifa: har o'yin bitta karta, bosilganda rejim tanlanadi ──
const kind = (g) => g.dim || "classic";

function card(g, i) {
  const b = document.createElement("button");
  b.className = `card ${{ "3D": "d3", "2D": "d2" }[g.dim] || "classic"}`;
  b.dataset.k = kind(g);
  b.style.setProperty("--i", i);
  b.innerHTML = `<span class="ico">${g.emoji}</span><b></b><small></small><span class="modes">${g.own ? "🏪 O'zimniki · " : ""}⚔️ Raqib · 🤝 Sherik</span>`;
  b.querySelector("b").textContent = g.name;
  if (g.dim) b.querySelector("b").insertAdjacentHTML("beforeend", `<span class="tag">${g.dim}</span>`);
  b.querySelector("small").textContent = g.rules;
  b.onclick = () => pickMode(g);
  return b;
}

let vsBot = false;
document.querySelectorAll("#who button").forEach((b) => (b.onclick = (e) => {
  e.preventDefault();
  vsBot = b.dataset.bot === "1";
  document.querySelectorAll("#who button").forEach((x) => x.classList.toggle("on", x === b));
  sfx("click");
}));

/** O'yin uzunligi (daqiqa, raund, aylana...): o'yinchi tanlaydi, telefon keyingi safar uchun eslab qoladi. g.len = [nomi, birligi, variantlar, odatdagisi] */
const lenOf = (g) => { const n = +localStorage[`len:${g.key}`]; return g.len[2].includes(n) ? n : g.len[3]; };
/** Qoida matni: "{}" o'rniga shu uzunlikdagi jamoa maqsadi qo'yiladi. */
const rulesOf = (g, n) => g.rules.replace("{}", g.goals[g.len[2].indexOf(n)]);

/** Maydoni bo'yiga cho'zilgan o'yinlar: telefonda ularga ko'proq joy beriladi (barmoq bilan bosish oson bo'lsin). */
const tall = (g) => !!(g.own || games[g.pair].own || ["base", "space", "hop"].includes(g.file));

/** Rejim tanlanguncha yoki video ko'rilguncha o'yin fayllari yuklanib turadi. */
const warm = (g) => g.live && load(g.file).catch(() => {});

function pickMode(g) {
  if (!vsBot && needName()) return;
  sfx("click");
  warm(g);
  haptic();
  const pair = games[g.pair], [title, unit, opts] = g.len, chips = $("#len .chips");
  let len = lenOf(g);
  const pick = (n) => {
    localStorage[`len:${g.key}`] = len = n;
    $("#len b").textContent = `${n} ${unit}`;
    [...chips.children].forEach((b, i) => { b.classList.toggle("on", opts[i] === n); b.ariaPressed = opts[i] === n; });
    $("#opt-pvp small").textContent = rulesOf(g, n);
    $("#opt-coop small").textContent = rulesOf(pair, n);
  };
  $("#len-t").textContent = title;
  chips.replaceChildren(...opts.map((n) => Object.assign(document.createElement("button"), { type: "button", textContent: n, onclick: () => { sfx("click"); haptic(); pick(n); } })));
  pick(len);
  $("#mode-ico").textContent = g.emoji;
  $("#mode-name").textContent = g.name;
  for (const [id, x] of [["#opt-pvp", g], ["#opt-coop", pair]]) {
    const o = $(id);
    o.querySelector("b").textContent = `${x.emoji} ${x.name}`;
    o.onclick = async (e) => {
      e.preventDefault();
      sfx("click");
      const bot = vsBot && g.live;
      $("#mode").close();
      await intro({ ...x, rules: rulesOf(x, len) });
      bot ? startSolo(x.key, false, len) : create(x.key, len);
    };
  }
  $("#opt-own").hidden = !g.own; // o'z biznesim: raqibsiz, istagan payt davom ettiriladi
  if (g.own) [$("#opt-own b").textContent, $("#opt-own small").textContent] = g.own;
  $("#opt-own").onclick = async (e) => {
    e.preventDefault();
    sfx("click");
    $("#mode").close();
    await intro({ ...g, rules: g.own[1] });
    startSolo(g.key, true);
  };
  $("#who").hidden = !g.live;
  $("#watch").onclick = () => intro(g, true);
  $("#mode").showModal();
}

function filter(f, btn) {
  document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("on", b === btn));
  const ink = $(".ink");
  ink.style.width = `${btn.offsetWidth}px`;
  ink.style.transform = `translateX(${btn.offsetLeft}px)`;
  let i = 0;
  for (const c of document.querySelectorAll(".card")) {
    const show = f === "all" || c.dataset.k === f;
    c.hidden = !show;
    if (show) {
      c.style.setProperty("--i", i++);
      c.style.animation = "none";
      void c.offsetWidth;
      c.style.animation = "";
    }
  }
}
document.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => filter(b.dataset.f, b)));

async function loadTop() {
  const list = (await api("top")).top || [];
  $("#top").innerHTML = "";
  list.forEach((s, i) => {
    const li = document.createElement("li");
    li.style.setProperty("--i", i);
    li.append(Object.assign(document.createElement("span"), { textContent: s.name }),
      Object.assign(document.createElement("em"), { textContent: `${s.w} g'alaba · ${s.g} o'yin` }));
    $("#top").append(li);
  });
  if (!list.length) $("#top").innerHTML = `<li><span>Hali hech kim yo'q — birinchi bo'ling</span></li>`;
}

function needName() {
  if (isTg || nameInput.value.trim()) return false;
  const l = $("#me");
  l.classList.remove("shake");
  void l.offsetWidth;
  l.classList.add("shake");
  nameInput.focus();
  toast("Avval ismingizni yozing");
  return true;
}

async function create(key, len) {
  if (needName() || busy) return;
  busy = true;
  haptic();
  showRoom("Xona ochilmoqda...");
  try {
    const s = await api("create", { game: key, len });
    if (s.error) leave();
    enter(s);
  } catch {
    leave();
    toast("Internet bilan muammo — qayta urinib ko'ring");
  } finally { busy = false; }
}

// ── xona ──
// xona sahifasini darrov ochamiz, server javobini kutib turgan paytda aylanib turadi
function showRoom(text) {
  $("#hub").hidden = true;
  $("#room").hidden = false;
  $("#lobby").hidden = true;
  clearBoard();
  $("#title").textContent = "";
  loading(text);
}

function clearBoard() {
  $("#btext").innerHTML = $("#bgrid").innerHTML = $("#bgrid").dataset.sig = $("#title").dataset.k = "";
  table?.destroy();
  table = null;
}

function enter(s) {
  if (s.error) return toast(s.error);
  room = s.room;
  S = null;
  chatAfter = 0;
  $("#msgs").innerHTML = "";
  history.replaceState(null, "", `?room=${room}`);
  swap(() => {
    $("#hub").hidden = true;
    $("#room").hidden = false;
    apply(s);
  });
  tg?.BackButton?.show();
  poll();
}

function leave() {
  loading(false);
  stopSolo();
  room = S = null;
  clearTimeout(pollT);
  unmount();
  clearBoard();
  history.replaceState(null, "", location.pathname);
  swap(() => {
    $("#room").hidden = true;
    $("#hub").hidden = false;
  });
  tg?.BackButton?.hide();
  loadTop();
}

async function poll() {
  clearTimeout(pollT);
  if (!room) return;
  const t0 = Date.now(), quiet = !!live && t0 - chatAt < 1200; // jonli o'yinda chat har so'rovda emas, ~1 soniyada bir marta o'qiladi
  if (!quiet) chatAt = t0;
  try {
    apply(await api("state", { room, after: chatAfter, quiet, rt: live ? { ...live.rt, tr: rec?.track } : undefined }));
    fails = 0;
  } catch {
    if (++fails === 3) toast("📡 Internet uzildi — qayta ulanmoqda...");
  }
  clearTimeout(pollT);
  // raqib yurishini kutayotganda tez-tez, o'z navbatimda va lobbida kamroq so'raymiz
  const every = live?.fast ? (S?.over ? 1200 : live.calm ? 600 : 300) : S?.ready && !S.over && S.turn !== S.me ? 500 : 1200;
  pollT = setTimeout(poll, live?.fast ? Math.max(40, every - (Date.now() - t0)) : every);
}

async function act(data, len = S?.len) {
  haptic();
  const op = data.startsWith("j:") ? "join" : data === "again" ? "again" : "move";
  if (op === "join") {
    if (needName()) return;
    const r = room, g = games[data.slice(2)];
    warm(g);
    await intro({ ...g, rules: rulesOf(g, len) });
    if (room !== r || (S?.me ?? null) !== null) return; // video paytida chiqib ketgan yoki allaqachon qo'shilgan
  }
  try {
    const s = await api(op, { room, data, after: chatAfter });
    if (!/^[✅❌]/.test(s.msg || "")) toast(s.msg); // to'g'ri/noto'g'ri — taxtaning o'zida ko'rinadi
    apply(s);
  } catch {
    if (!live) toast("📡 Internet bilan muammo — qayta bosing");
    if (S && table) table.update(S, games[S.game].coop, true); // oldindan qo'yilgan belgini qaytarib olamiz
  }
}

function apply(s) {
  if (!room || s.room !== room) return s.error && (toast(s.error), leave());
  if (!liveLoading) loading(false);
  for (const m of s.chat) if (m.id > chatAfter) addMsg(m);
  if (S && s.v < S.v) return; // kechikib kelgan eski javob — taxtani orqaga qaytarmasin
  const wasOver = S?.over;
  S = s;
  const g = games[s.game];
  if ($("#title").dataset.k !== s.game) {
    $("#title").dataset.k = s.game;
    $("#title").innerHTML = `${g.emoji} ${g.name}<small>${g.coop ? "Sherik bo'lib" : "Raqib bo'lib"} · ${s.len} ${g.len[1]}</small>`;
    $("#lobby b").textContent = g.coop ? "Sherik kutilmoqda" : "Raqib kutilmoqda";
  }
  // startapp — Telegram o'yinni darrov ochadi; Main Mini App yoqilmagan bo'lsa, start — avval botga
  $("#link").value = bot ? `https://t.me/${bot}?${botApp ? "startapp" : "start"}=r${room}` : `${location.origin}/?room=${room}`;
  $("#lobby").hidden = s.ready || s.me === null;

  if (s.ui) { // klassik o'yin: taxta o'zi faqat o'zgargan joyini yangilaydi
    $("#btext").innerHTML = $("#bgrid").innerHTML = $("#bgrid").dataset.sig = $("#room").className = "";
    table ||= classic($("#table"), {
      send: act, toast, haptic, now: serverNow, again: () => act("again"),
      end: (x) => x.me !== null && cheer(x.winners.includes(x.me), !x.winners.length && !g.coop),
    });
    return table.update(s, g.coop);
  }
  table?.destroy();
  table = null;

  // birinchi ikki qator (o'yin nomi va chiziq) sarlavhada bor
  $("#btext").innerHTML = s.ready || s.me === null ? s.text.split("\n").slice(2).join("\n").trim() : "";
  const grid = $("#bgrid");
  const sig = JSON.stringify(s.rows) + s.me;
  if (grid.dataset.sig !== sig) {
    grid.dataset.sig = sig;
    grid.innerHTML = "";
    let n = 0;
    for (const row of s.rows) {
      const r = grid.appendChild(document.createElement("div"));
      r.className = "row";
      for (const [label, data] of row) {
        if (data.startsWith("j:") && s.me !== null) continue; // allaqachon qo'shilgan
        const b = r.appendChild(document.createElement("button"));
        b.textContent = label;
        b.style.animationDelay = `${n++ * 18}ms`;
        if (data.startsWith("j:")) b.className = "join";
        if (data === "again") b.className = "again";
        b.onclick = () => act(data);
      }
    }
  }

  if (s.over && !wasOver && s.me !== null) cheer(s.winners.includes(s.me), s.text.includes("Durang"));

  const el = $("#room");
  el.classList.toggle("live-game", g.live);
  el.classList.toggle("tall", tall(g));
  const playing = g.live && s.ready && s.me !== null;
  if (playing && s.live.seed !== liveSeed) mount(s);
  if (!playing) unmount();
  live?.update(s);
  if (playing && live && !s.over) watchdog(s);
  el.classList.toggle("playing", playing && !s.over);
  el.classList.toggle("result", playing && s.over);
}

const serverNow = () => Date.now() / 1000 + offset;

function watchdog(s) {
  const mine = s.live.res[s.me], r = s.rt[1 - s.me];
  if (Date.now() < goneAt) return;
  goneAt = Date.now() + 4000;
  if (doneMsg && mine === null) act(doneMsg); // natija yo'lda yo'qolgan bo'lsa — qayta yuboramiz
  // men tugatdim, raqib esa 30 soniyadan beri jim: chiqib ketgan (server ham buni o'zi tekshiradi)
  else if (mine !== null && s.rt.length && s.now > s.live.t0 + 30 && (!r || s.now - r.at > 30)) act("timeout");
}

let liveLoading = false;
async function mount(s) {
  unmount();
  liveSeed = s.live.seed;
  liveLoading = true;
  loading(games[s.game].dim === "3D" ? "3D o'yin yuklanmoqda..." : "O'yin yuklanmoqda...");
  let mod;
  try { mod = await load(games[s.game].file); } catch {
    return toast("O'yinni yuklab bo'lmadi — internetni tekshiring");
  } finally { liveLoading = false; loading(false); }
  if (liveSeed !== s.live.seed || !room) return;
  const el = $("#live");
  el.classList.add("on");
  live = mod.mount(el, {
    seed: s.live.seed,
    t0: s.live.t0,
    me: s.me,
    names: S.players.map((n) => new DOMParser().parseFromString(n, "text/html").body.textContent),
    coop: games[s.game].coop,
    len: s.len,
    target: s.live.target,
    now: serverNow,
    finish: (v) => { goneAt = Date.now() + 4000; act(doneMsg = `done:${v}`); },
    timeout: () => act("timeout"),
    api,
  });
  if ("pose" in live) rec = recorder(() => live?.pose, serverNow); // qiymati emas, borligi: o'yin boshlanguncha pose bo'sh (null) bo'lishi mumkin
  live.update(S);
}

function unmount() {
  rec?.stop();
  live?.destroy();
  live = rec = null;
  liveSeed = 0;
  doneMsg = "";
  $("#live").classList.remove("on");
  $("#live").innerHTML = "";
}

// ── chat ──
function addMsg(m) {
  chatAfter = Math.max(chatAfter, m.id);
  const el = document.createElement("div");
  el.className = `msg${m.mine ? " mine" : ""}${/^\p{Extended_Pictographic}{1,3}$/u.test(m.t) ? " big" : ""}`;
  el.append(Object.assign(document.createElement("b"), { textContent: m.n }), m.t);
  const box = $("#msgs");
  box.append(el);
  box.scrollTop = box.scrollHeight;
  if (!m.mine) {
    haptic("soft");
    sfx("pop", { vol: 0.4 });
  }
}

async function say(text) {
  text = text.trim();
  if (!text || !room) return;
  if (needName()) return;
  try { apply(await api("chat", { room, text, after: chatAfter })); } catch { toast("📡 Xabar yuborilmadi"); }
}
$("#cform").onsubmit = (e) => {
  e.preventDefault();
  say($("#ctext").value);
  $("#ctext").value = "";
};
document.querySelectorAll(".quick button").forEach((b) => (b.onclick = () => say(b.textContent)));

// ── taklif ──
const shareUrl = () =>
  `https://t.me/share/url?url=${encodeURIComponent($("#link").value)}&text=${encodeURIComponent(
    `🎮 Keling, ${games[S.game].name} o'ynaymiz!`
  )}`;
$("#copy").onclick = async () => {
  await navigator.clipboard?.writeText($("#link").value);
  toast("Havola nusxalandi");
};
$("#share").onclick = $("#invite").onclick = () =>
  tg?.openTelegramLink ? tg.openTelegramLink(shareUrl()) : window.open(shareUrl(), "_blank");
$("#back").onclick = leave;
const muteIcon = () => ($("#mute").innerHTML = audio.muted
  ? '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6"/></svg>'
  : '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/></svg>');
$("#mute").onclick = () => { audio.toggle(); muteIcon(); sfx("click"); };
muteIcon();

function cheer(won, draw) {
  haptic(won ? "heavy" : "light");
  if (!draw) sfx(won ? "win" : "lose");
  if (won) confetti();
}

function confetti() {
  const box = document.createElement("div");
  box.className = "confetti";
  for (let i = 0; i < 60; i++) {
    const p = box.appendChild(document.createElement("i"));
    p.style.cssText = `left:${Math.random() * 100}%;background:hsl(${Math.random() * 360} 90% 65%);` +
      `animation-delay:${Math.random() * 0.4}s;animation-duration:${1.6 + Math.random() * 1.4}s;--x:${(Math.random() - 0.5) * 200}px;--r:${Math.random() * 720}deg`;
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 3500);
}

// ── kompyuter bilan mashq: server xonasisiz, robot o'yin modulining ichida yashaydi ──
let solo = null;

/** own — "O'z biznesim": robotsiz va vaqtsiz, hammasi saqlanadi. len — tanlangan uzunlik. */
async function startSolo(key, own, len) {
  stopSolo();
  unmount();
  const g = games[key];
  solo = { key, len, res: [undefined, undefined], judged: false, tick: 0 };
  const my = solo;
  room = null;
  const name = isTg ? $("#tgname").textContent : nameInput.value.trim();
  S = { players: [name || "Siz", "Robot 🤖"] };
  history.replaceState(null, "", location.pathname);
  swap(() => {
    $("#hub").hidden = true;
    $("#room").hidden = false;
    $("#room").className = `live-game playing solo${tall(g) ? " tall" : ""}`;
    $("#lobby").hidden = true;
    clearBoard();
    $("#title").innerHTML = own ? `🏪 ${g.own[0]}` : `${g.emoji} ${g.name}<small>🤖 ${g.coop ? "Robot sherik" : "Robot raqib"} · ${len} ${g.len[1]}</small>`;
  });
  tg?.BackButton?.show();
  loading(g.dim === "3D" ? "3D o'yin yuklanmoqda..." : "O'yin yuklanmoqda...");
  let mod;
  try { mod = await load(g.file); } catch {
    loading(false);
    return toast("O'yinni yuklab bo'lmadi — internetni tekshiring");
  }
  if (own) await Promise.race([mod.wallet(api).ready, new Promise((r) => setTimeout(r, 5000))]); // saqlangan pul va uskunalar
  if (solo !== my) return;
  loading(false);
  const el = $("#live");
  el.classList.add("on");
  if (own) {
    live = mod.mount(el, { career: true, seed: 1, t0: Date.now() / 1000 - 5, me: 0, names: [name], api, now: () => Date.now() / 1000, reload: () => startSolo(key, true) });
    return;
  }
  live = mod.mount(el, {
    seed: 1 + Math.floor(Math.random() * 1e9),
    t0: Date.now() / 1000 + 4,
    me: 0,
    names: S.players,
    coop: g.coop,
    len,
    target: g.goals[g.len[2].indexOf(len)],
    bot: true,
    now: () => Date.now() / 1000,
    finish: (v) => soloDone(my, 0, v),
    finishBot: (v) => soloDone(my, 1, v),
    timeout: () => soloJudge(my),
    api,
  });
  my.tick = setInterval(() => live?.update({ over: my.judged, rt: [null, null] }), 160);
}

function soloDone(my, i, v) {
  if (my !== solo || my.res[i] !== undefined) return;
  my.res[i] = Number(v);
  if (my.res.every((x) => x !== undefined)) soloJudge(my);
}

async function soloJudge(my) {
  if (my !== solo || my.judged) return;
  my.judged = true;
  const r = await api("judge", { game: my.key, len: my.len, a: my.res[0] ?? null, b: my.res[1] ?? null });
  if (my !== solo) return;
  live?.update({ over: true, rt: [null, null] });
  $("#btext").innerHTML = r.text || r.error || "";
  const row = $("#bgrid").appendChild(document.createElement("div"));
  row.className = "row";
  for (const [label, fn, cls] of [["🔄 Yana o'ynash", () => startSolo(my.key, false, my.len), "again"], ["⬅️ O'yinlar", leave, ""]]) {
    const b = row.appendChild(document.createElement("button"));
    b.textContent = label;
    b.className = cls;
    b.onclick = () => { sfx("click"); fn(); };
  }
  $("#room").className = "live-game result solo";
  cheer((r.winners || []).includes(0), (r.text || "").includes("Durang"));
}

function stopSolo() {
  if (!solo) return;
  clearInterval(solo.tick);
  solo = null;
  $("#room").classList.remove("solo");
}
tg?.BackButton?.onClick(leave);

// ── boshlash ──
(async () => {
  const r = new URLSearchParams(location.search).get("room") || tg?.initDataUnsafe?.start_param?.replace(/^r/, "");
  if (r) showRoom("O'yinga ulanmoqda...");
  // hammasi bir vaqtda so'raladi — taklif havolasidan kelgan do'st kamroq kutadi
  const [list, me, cfg, first] = await Promise.all([
    api("list"),
    initData ? api("me") : null,
    fetch("/config.json").then((r) => (r.ok ? r.json() : {}), () => ({})),
    r ? api("state", { room: r }) : null,
  ]);
  bot = cfg.bot || "";
  botApp = !!cfg.app;
  if (me?.tg) {
    isTg = true;
    nameInput.hidden = true;
    $("#tgname").hidden = false;
    $("#tgname").textContent = me.name;
  } else if (!initData) $("#tghint").hidden = false;
  setAvatar();

  if (list.db_missing) {
    const w = document.createElement("p");
    w.className = "warn";
    w.textContent = "⚠️ Saytga ma'lumotlar bazasi ulanmagan: do'st bilan o'ynash ishlamaydi. Vercel → Storage → Upstash for Redis → Connect, keyin Redeploy.";
    $("#hub").prepend(w);
  }
  list.games.forEach((g) => (games[g.key] = g));
  $("#grid").replaceChildren(...list.games.filter((g) => !g.coop).map(card));
  filter("all", $(".tabs button"));
  loadTop();
  setTimeout(() => import("three").catch(() => {}), 1500); // o'yin tanlaguncha og'ir 3D kutubxona yuklanib turadi

  if (r) {
    room = r;
    const s = first;
    if (s.error) return toast(s.error), leave();
    enter(s);
    if (s.me === null && !s.ready && (isTg || nameInput.value.trim())) act(`j:${s.game}`, s.len);
  }
})();
