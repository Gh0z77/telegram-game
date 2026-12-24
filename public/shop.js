// "O'z biznesim": doimiy saqlash (telefon + Telegram akkaunti), kun boshi, do'kon va kun hisoboti oynalari.
// G — biznes tavsifi (pizza-sim.js dagi BIZ yoki craft-sim.js dagi biz()): { key, count, icon, unit, client, open, tabs, goods(d, tab), clean, newer, rank, plan }
import { sfx } from "./sfx.js";

export const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Pul, kun va yaxshilanishlar. Telefonda darrov, Telegram foydalanuvchisida serverda ham saqlanadi. */
const banks = {}; // butun sahifaga bittadan: duelda topilgan pul ham shu yerga tushadi
export const bankOf = (G, api) => (banks[G.key] ||= store(G, api));
function store(G, api) {
  const { key: KEY, clean, newer } = G;
  let t = 0;
  const read = () => { try { return JSON.parse(localStorage[KEY] || "null"); } catch { return null; } };
  const keep = () => { try { localStorage[KEY] = JSON.stringify(s.d); } catch { /* xotira yopiq — serverda qoladi */ } };
  const push = () => { clearTimeout(t); t = 0; return api?.("save", { game: KEY, save: s.d }).then(take, () => (t = setTimeout(push, 8000))); };
  const take = (r) => { if (r?.save) { Object.assign(s.d, newer(s.d, r.save)); keep(); } if (r?.guest) api = null; }; // mehmonda faqat telefonda saqlanadi
  const s = {
    d: clean(read()),
    save(now) { keep(); if (!api) return; clearTimeout(t); now ? push() : (t = setTimeout(push, 1500)); },
    earn(n) { if (!(n > 0)) return; s.d.money += n; s.d.total += n; s.save(); },
    /** Yopilayotganda kutib turgan yozuv yo'qolmasin. */
    flush() { if (t) push(); },
  };
  s.ready = api ? api("save", { game: KEY }).then(take).catch(() => {}) : Promise.resolve();
  return s;
}

const el = (html) => { const d = document.createElement("div"); d.innerHTML = html; return d.firstElementChild; };

function summary(G, d) {
  const n = d[G.count], r = G.rank(d.total), k = r.next ? (d.total - r.from) / (r.next - r.from) : 1;
  return `<div class="pz-rank"><b>${r.name}</b><small>${r.next ? `Keyingi daraja: yana ${fmt(r.next - d.total)} ming` : "Eng yuqori daraja!"}</small><i><u style="transform:scaleX(${k.toFixed(3)})"></u></i></div>
    <div class="pz-nums"><span>💰<b>${fmt(d.money)}</b><small>ming so'm</small></span><span>${G.icon}<b>${fmt(n)}</b><small>${G.unit}</small></span><span>⭐<b>${n ? (d.stars / n).toFixed(1) : "—"}</b><small>baho</small></span></div>`;
}

/** O'z biznesimda mijozlar sabri: o'yinchi tanlaydi, hamma do'konlar uchun bitta. */
const CALM = [["⚡ Tez", 1], ["🙂 Oddiy", 1.6], ["🐢 Sabrli", 999]];
export const patience = () => { try { return +localStorage.sabr || CALM[1][1]; } catch { return CALM[1][1]; } };

/** Kun boshidagi oyna. o: { G, store, icons, start(), reload(), changed } */
export function lobby(host, o) {
  const G = o.G, d = o.store.d, p = G.plan(d), box = el(`<div class="pz-panel pz-lobby">${summary(G, d)}
    <div class="pz-day"><b>${d.day}-kun · ${p.title}</b><small>${p.note}</small><small>🙋 ${p.list.length} ta ${G.client} · 🎯 ${fmt(p.goal)} ming so'm</small></div>
    <div class="pz-calm" role="group" aria-label="Mijozlar sabri"><small>⏳ Mijozlar qancha kutadi?</small>${CALM.map(([t, v]) => `<button data-v="${v}">${t}</button>`).join("")}</div>
    <button class="primary" data-go>▶ ${G.open}</button><button class="soft" data-shop>🛒 Do'kon</button></div>`);
  const calm = [...box.querySelectorAll("[data-v]")], mark = () => calm.forEach((b) => { b.ariaPressed = +b.dataset.v === patience(); b.classList.toggle("on", +b.dataset.v === patience()); });
  calm.forEach((b) => (b.onclick = () => { try { localStorage.sabr = b.dataset.v; } catch { /* xotira yopiq — odatdagisi qoladi */ } sfx("click"); mark(); }));
  mark();
  box.querySelector("[data-go]").onclick = () => { sfx("door"); box.remove(); o.start(); };
  box.querySelector("[data-shop]").onclick = () => { sfx("click"); box.remove(); shop(host, o, () => lobby(host, o)); };
  if (affordable(G, d)) box.querySelector("[data-shop]").classList.add("pz-new");
  host.append(box);
}

const affordable = (G, d) => G.tabs.some(([t]) => G.goods(d, t).some((x) => x.lv < x.price.length && x.price[x.lv] <= d.money));

/** Do'kon: sotib olingan narsa abadiy qoladi. */
export function shop(host, o, back) {
  const G = o.G, d = o.store.d, box = el(`<div class="pz-panel pz-shop"><header><button class="icon" data-back aria-label="Orqaga"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b>Do'kon</b><span class="pz-cash">💰 <b></b></span></header>
    <nav>${G.tabs.map(([t, name]) => `<button data-t="${t}">${name}</button>`).join("")}</nav><div class="pz-goods"></div></div>`);
  let tab = G.tabs[0][0];
  const list = box.querySelector(".pz-goods"), cash = box.querySelector(".pz-cash b");
  const draw = (hot) => {
    cash.textContent = `${fmt(d.money)} ming`;
    box.querySelectorAll("nav button").forEach((b) => b.classList.toggle("on", b.dataset.t === tab));
    list.replaceChildren(...G.goods(d, tab).map((x) => {
      const max = x.lv >= x.price.length, cost = x.price[x.lv], c = el(`<div class="pz-item${max ? " own" : ""}${hot === x.k ? " hot" : ""}"><span class="pz-pic">${x.img ? `<img alt="" src="${o.icons[x.k] || ""}">` : x.icon}</span><div><b>${x.name}</b><small>${x.about}</small>${x.price.length > 1 ? `<em>${x.price.map((_, i) => `<i class="${i < x.lv ? "on" : ""}"></i>`).join("")}</em>` : ""}</div><button ${max || cost > d.money ? "disabled" : ""}>${max ? "✓ Bor" : `${fmt(cost)}`}</button></div>`);
      c.querySelector("button").onclick = () => {
        d.money -= cost;
        if (x.img) d.ing.push(x.k); else d.up[x.k] = x.lv + 1;
        o.changed = true;
        o.store.save(true);
        sfx("cash"); sfx("upgrade");
        draw(x.k);
      };
      return c;
    }));
  };
  box.querySelectorAll("nav button").forEach((b) => (b.onclick = () => { tab = b.dataset.t; sfx("click"); draw(); }));
  box.querySelector("[data-back]").onclick = () => { sfx("click"); box.remove(); o.changed ? o.reload() : back(); };
  draw();
  host.append(box);
}

/** Kun yakuni. r: { day, title, served, all, income, tips, goal, bonus, stars } */
export function report(host, o, r) {
  const G = o.G, ok = r.income >= r.goal, box = el(`<div class="pz-panel pz-lobby pz-report"><h2>${ok ? "🎉 Zo'r kun bo'ldi!" : "🌙 Kun tugadi"}</h2>
    <ul><li><span>Xizmat ko'rsatildi</span><b>${r.served} / ${r.all}</b></li><li><span>O'rtacha baho</span><b>${r.served ? (r.stars / r.served).toFixed(1) : "—"} ⭐</b></li><li><span>Daromad</span><b>${fmt(r.income)} ming</b></li><li><span>Shundan choychaqa</span><b>${fmt(r.tips)} ming</b></li>
    <li class="${ok ? "ok" : ""}"><span>🎯 Maqsad ${fmt(r.goal)} ming</span><b>${ok ? `+${fmt(r.bonus)} mukofot` : "bo'lmadi"}</b></li></ul>${summary(G, o.store.d)}
    <button class="primary" data-next>${o.store.d.day}-kunga o'tish ▶</button><button class="soft" data-shop>🛒 Do'kon</button></div>`);
  box.querySelector("[data-next]").onclick = () => { sfx("click"); box.remove(); lobby(host, o); };
  box.querySelector("[data-shop]").onclick = () => { sfx("click"); box.remove(); shop(host, o, () => lobby(host, o)); };
  if (affordable(G, o.store.d)) box.querySelector("[data-shop]").classList.add("pz-new");
  host.append(box);
  sfx(ok ? "win" : "horn", { vol: ok ? 1 : 0.4 });
}
