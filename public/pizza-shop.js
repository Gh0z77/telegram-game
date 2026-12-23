// "Mening pitseriyam": doimiy saqlash (telefon + Telegram akkaunti), kun boshi, do'kon va kun hisoboti oynalari.
import { sfx } from "./sfx.js";
import { UPS, SAUCES, TOPS, clean, newer, rank, dayPlan } from "./pizza-sim.js";

const KEY = "pizza";
export const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Pul, kun va yaxshilanishlar. Telefonda darrov, Telegram foydalanuvchisida serverda ham saqlanadi. */
let bank = null; // butun sahifaga bitta: duelda topilgan pul ham shu yerga tushadi
export const wallet = (api) => (bank ||= store(api));
function store(api) {
  let t = 0;
  const read = () => { try { return JSON.parse(localStorage[KEY] || "null"); } catch { return null; } };
  const keep = () => { try { localStorage[KEY] = JSON.stringify(s.d); } catch { /* xotira yopiq — serverda qoladi */ } };
  const push = () => { clearTimeout(t); t = 0; return api?.("pizza", { save: s.d }).then(take, () => (t = setTimeout(push, 8000))); };
  const take = (r) => { if (r?.save) { Object.assign(s.d, newer(s.d, r.save)); keep(); } if (r?.guest) api = null; }; // mehmonda faqat telefonda saqlanadi
  const s = {
    d: clean(read()),
    save(now) { keep(); if (!api) return; clearTimeout(t); now ? push() : (t = setTimeout(push, 1500)); },
    earn(n) { s.d.money += n; s.d.total += n; s.save(); },
    /** Yopilayotganda kutib turgan yozuv yo'qolmasin. */
    flush() { if (t) push(); },
  };
  s.ready = api ? api("pizza").then(take).catch(() => {}) : Promise.resolve();
  return s;
}

const el = (html) => { const d = document.createElement("div"); d.innerHTML = html; return d.firstElementChild; };
const stat = (d) => (d.pizzas ? (d.stars / d.pizzas).toFixed(1) : "—");

function summary(d) {
  const r = rank(d.total), k = r.next ? (d.total - r.from) / (r.next - r.from) : 1;
  return `<div class="pz-rank"><b>${r.name}</b><small>${r.next ? `Keyingi daraja: yana ${fmt(r.next - d.total)} ming` : "Eng yuqori daraja!"}</small><i><u style="transform:scaleX(${k.toFixed(3)})"></u></i></div>
    <div class="pz-nums"><span>💰<b>${fmt(d.money)}</b><small>ming so'm</small></span><span>🍕<b>${fmt(d.pizzas)}</b><small>pitsa</small></span><span>⭐<b>${stat(d)}</b><small>baho</small></span></div>`;
}

/** Kun boshidagi oyna. o: { store, sign, icons, start(), changed } */
export function lobby(host, o) {
  const d = o.store.d, p = dayPlan(d), box = el(`<div class="pz-panel pz-lobby">${summary(d)}
    <div class="pz-day"><b>${d.day}-kun · ${p.title}</b><small>${p.note}</small><small>🙋 ${p.list.length} ta mijoz · 🎯 ${fmt(p.goal)} ming so'm</small></div>
    <button class="primary" data-go>▶ Eshikni ochish</button><button class="soft" data-shop>🛒 Do'kon</button></div>`);
  box.querySelector("[data-go]").onclick = () => { sfx("door"); box.remove(); o.start(); };
  box.querySelector("[data-shop]").onclick = () => { sfx("click"); box.remove(); shop(host, o, () => lobby(host, o)); };
  if (affordable(d)) box.querySelector("[data-shop]").classList.add("pz-new");
  host.append(box);
}

const goods = (d, tab) => tab === "ing"
  ? Object.entries({ ...SAUCES, ...TOPS }).filter(([, v]) => v.price).map(([k, v]) => ({ k, img: true, name: v.name, about: SAUCES[k] ? "Yangi sous — buyurtmalar qimmatroq" : `Yangi masalliq — bo'lagi ${v.unit} ming`, lv: d.ing.includes(k) ? 1 : 0, price: [v.price] }))
  : Object.entries(UPS).filter(([, u]) => u.tab === tab).map(([k, u]) => ({ k, icon: u.icon, name: u.name, about: u.about, lv: d.up[k] || 0, price: u.price }));
const affordable = (d) => ["ing", "osh", "zal"].some((t) => goods(d, t).some((x) => x.lv < x.price.length && x.price[x.lv] <= d.money));

/** Do'kon: sotib olingan narsa abadiy qoladi. */
export function shop(host, o, back) {
  const d = o.store.d, box = el(`<div class="pz-panel pz-shop"><header><button class="icon" data-back aria-label="Orqaga"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b>Do'kon</b><span class="pz-cash">💰 <b></b></span></header>
    <nav><button data-t="ing">🍅 Masalliq</button><button data-t="osh">🔥 Oshxona</button><button data-t="zal">🛋️ Zal</button></nav><div class="pz-goods"></div></div>`);
  let tab = "ing";
  const list = box.querySelector(".pz-goods"), cash = box.querySelector(".pz-cash b");
  const draw = (hot) => {
    cash.textContent = `${fmt(d.money)} ming`;
    box.querySelectorAll("nav button").forEach((b) => b.classList.toggle("on", b.dataset.t === tab));
    list.replaceChildren(...goods(d, tab).map((x) => {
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
  const ok = r.income >= r.goal, box = el(`<div class="pz-panel pz-lobby pz-report"><h2>${ok ? "🎉 Zo'r kun bo'ldi!" : "🌙 Kun tugadi"}</h2>
    <ul><li><span>Mijozlar</span><b>${r.served} / ${r.all}</b></li><li><span>O'rtacha baho</span><b>${r.served ? (r.stars / r.served).toFixed(1) : "—"} ⭐</b></li><li><span>Daromad</span><b>${fmt(r.income)} ming</b></li><li><span>Shundan choychaqa</span><b>${fmt(r.tips)} ming</b></li>
    <li class="${ok ? "ok" : ""}"><span>🎯 Maqsad ${fmt(r.goal)} ming</span><b>${ok ? `+${fmt(r.bonus)} mukofot` : "bo'lmadi"}</b></li></ul>${summary(o.store.d)}
    <button class="primary" data-next>${o.store.d.day}-kunga o'tish ▶</button><button class="soft" data-shop>🛒 Do'kon</button></div>`);
  box.querySelector("[data-next]").onclick = () => { sfx("click"); box.remove(); lobby(host, o); };
  box.querySelector("[data-shop]").onclick = () => { sfx("click"); box.remove(); shop(host, o, () => lobby(host, o)); };
  if (affordable(o.store.d)) box.querySelector("[data-shop]").classList.add("pz-new");
  host.append(box);
  sfx(ok ? "win" : "horn", { vol: ok ? 1 : 0.4 });
}
