// Sayt: o'yin tanlash, xona, chat. O'yin holati serverda (/api/room), brauzer uni tez-tez so'rab turadi.
// Telegram ichida ochilsa — Telegram akkaunti bilan (initData'ni server imzo bo'yicha tekshiradi).
import { sfx, audio } from "./sfx.js";

const tg = window.Telegram?.WebApp;
const initData = tg?.initData || "";
tg?.ready();
tg?.expand();
tg?.setHeaderColor?.("#0f0f13");
tg?.setBackgroundColor?.("#0f0f13");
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

let games = {}, S = null, room = null, chatAfter = 0, pollT = 0, live = null, liveSeed = 0, offset = 0, busy = false;

async function api(op, body = {}) {
  const r = await fetch("/api/room", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op, sid, tg: initData, name: nameInput.value.trim(), ...body }),
  });
  return r.json();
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
  b.innerHTML = `<span class="ico">${g.emoji}</span><b></b><small></small><span class="modes">⚔️ Raqib · 🤝 Sherik</span>`;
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

function pickMode(g) {
  if (!vsBot && needName()) return;
  sfx("click");
  if (g.live) import(`./${g.file}.js`).catch(() => {}); // rejim tanlaguncha 3D fayllar yuklanib turadi
  haptic();
  const pair = games[g.pair];
  $("#mode-ico").textContent = g.emoji;
  $("#mode-name").textContent = g.name;
  for (const [id, x] of [["#opt-pvp", g], ["#opt-coop", pair]]) {
    const o = $(id);
    o.querySelector("b").textContent = `${x.emoji} ${x.name}`;
    o.querySelector("small").textContent = x.rules;
    o.onclick = (e) => {
      e.preventDefault();
      sfx("click");
      $("#mode").close();
      vsBot && g.live ? startSolo(x.key) : create(x.key);
    };
  }
  $("#who").hidden = !g.live;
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

async function create(key) {
  if (needName() || busy) return;
  busy = true;
  haptic();
  showRoom("Xona ochilmoqda...");
  try {
    const s = await api("create", { game: key });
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
  $("#btext").innerHTML = $("#bgrid").innerHTML = "";
  $("#title").textContent = "";
  loading(text);
}

function enter(s) {
  if (s.error) return toast(s.error);
  room = s.room;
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
  room = null;
  clearTimeout(pollT);
  unmount();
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
  try { apply(await api("state", { room, after: chatAfter, rt: live?.rt })); } catch {}
  pollT = setTimeout(poll, live?.fast ? 160 : 1000);
}

async function act(data) {
  haptic();
  const op = data.startsWith("j:") ? "join" : data === "again" ? "again" : "move";
  if (op === "join" && needName()) return;
  const s = await api(op, { room, data, after: chatAfter });
  toast(s.msg);
  apply(s);
}

function apply(s) {
  if (!room || s.room !== room) return s.error && (toast(s.error), leave());
  if (!liveLoading) loading(false);
  const wasOver = S?.over;
  S = s;
  offset = s.now - Date.now() / 1000;
  const g = games[s.game];
  $("#title").innerHTML = `${g.emoji} ${g.name}<small>${g.coop ? "Sherik bo'lib" : "Raqib bo'lib"}</small>`;
  // startapp — Telegram o'yinni darrov ochadi; Main Mini App yoqilmagan bo'lsa, start — avval botga
  $("#link").value = bot ? `https://t.me/${bot}?${botApp ? "startapp" : "start"}=r${room}` : `${location.origin}/?room=${room}`;
  $("#lobby").hidden = s.ready || s.me === null;

  // birinchi ikki qator (o'yin nomi va chiziq) sarlavhada bor
  $("#btext").innerHTML = s.ready || s.me === null ? s.text.split("\n").slice(2).join("\n").trim() : "";
  const grid = $("#bgrid");
  const sig = JSON.stringify(s.rows) + s.me;
  if (grid.dataset.sig !== sig) {
    grid.dataset.sig = sig;
    grid.className = { xo: "square", xoco: "square", memvs: "square", memco: "square", c4: "c4", c4co: "c4" }[s.game] || "";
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

  for (const m of s.chat) addMsg(m);
  if (s.over && !wasOver && s.me !== null) cheer(s.winners.includes(s.me), s.text.includes("Durang"));

  const el = $("#room");
  el.classList.toggle("live-game", g.live);
  const playing = g.live && s.ready && s.me !== null;
  if (playing && s.live.seed !== liveSeed) mount(s);
  if (!playing) unmount();
  live?.update(s);
  el.classList.toggle("playing", playing && !s.over);
  el.classList.toggle("result", playing && s.over);
}

let liveLoading = false;
async function mount(s) {
  unmount();
  liveSeed = s.live.seed;
  liveLoading = true;
  loading(games[s.game].dim === "3D" ? "3D o'yin yuklanmoqda..." : "O'yin yuklanmoqda...");
  let mod;
  try { mod = await import(`./${games[s.game].file}.js`); } catch {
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
    now: () => Date.now() / 1000 + offset,
    finish: (v) => act(`done:${v}`),
    timeout: () => act("timeout"),
  });
  live.update(S);
}

function unmount() {
  live?.destroy();
  live = null;
  liveSeed = 0;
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
  apply(await api("chat", { room, text, after: chatAfter }));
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

async function startSolo(key) {
  stopSolo();
  unmount();
  const g = games[key];
  solo = { key, res: [undefined, undefined], judged: false, tick: 0 };
  const my = solo;
  room = null;
  S = { players: [nameInput.value.trim() || "Siz", "Robot 🤖"] };
  history.replaceState(null, "", location.pathname);
  swap(() => {
    $("#hub").hidden = true;
    $("#room").hidden = false;
    $("#room").className = "live-game playing solo";
    $("#lobby").hidden = true;
    $("#btext").innerHTML = "";
    $("#bgrid").innerHTML = "";
    $("#bgrid").dataset.sig = "";
    $("#title").innerHTML = `${g.emoji} ${g.name}<small>🤖 Kompyuter bilan · ${g.coop ? "sherik" : "raqib"}</small>`;
  });
  tg?.BackButton?.show();
  loading(g.dim === "3D" ? "3D o'yin yuklanmoqda..." : "O'yin yuklanmoqda...");
  let mod;
  try { mod = await import(`./${g.file}.js`); } catch {
    loading(false);
    return toast("O'yinni yuklab bo'lmadi — internetni tekshiring");
  }
  if (solo !== my) return;
  loading(false);
  const el = $("#live");
  el.classList.add("on");
  live = mod.mount(el, {
    seed: 1 + Math.floor(Math.random() * 1e9),
    t0: Date.now() / 1000 + 4,
    me: 0,
    names: S.players,
    coop: g.coop,
    bot: true,
    now: () => Date.now() / 1000,
    finish: (v) => soloDone(my, 0, v),
    finishBot: (v) => soloDone(my, 1, v),
    timeout: () => soloJudge(my),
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
  const r = await api("judge", { game: my.key, a: my.res[0] ?? null, b: my.res[1] ?? null });
  if (my !== solo) return;
  live?.update({ over: true, rt: [null, null] });
  $("#btext").innerHTML = r.text || r.error || "";
  const row = $("#bgrid").appendChild(document.createElement("div"));
  row.className = "row";
  for (const [label, fn, cls] of [["🔄 Yana o'ynash", () => startSolo(my.key), "again"], ["⬅️ O'yinlar", leave, ""]]) {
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

  if (r) {
    room = r;
    const s = first;
    if (s.error) return toast(s.error), leave();
    enter(s);
    if (s.me === null && !s.ready && (isTg || nameInput.value.trim())) act(`j:${s.game}`);
  }
})();
