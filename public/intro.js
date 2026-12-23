// O'yin oldidan qisqa tushuntirish videosi: istagan payt o'tkazib yuborsa bo'ladi.
import { sfx } from "./sfx.js";

// har video uchun 3 ta qadam — video vaqti bilan birga almashadi
const STEPS = {
  pizza: ["🫓 Xamirni barmoq bilan yoying", "🥄 Sousni o'zingiz surting, masalliq seping", "🔥 Pishiring, kesing va soting!"],
  hoop: ["👇 To'pni pastga torting", "🏀 Qo'yib yuboring — savatga uchadi", "🔥 Ketma-ket tushsa, ko'proq ochko"],
  zombi: ["🕹 Barmoqni sudrab yuring", "🔫 Qurol o'zi otadi", "💊 Dori va kuchli qurolni oling"],
  plane: ["🕹 Barmoqni sudrab uching", "⭕ Halqalar ichidan o'ting", "🚀 Ketma-ket 5 ta halqa — turbo"],
  snake: ["🕹 Barmoqni sudrab buriling", "🟡 Sharchalarni yeb kattalashing", "💥 Boshqa ilon tanasiga urilmang"],
  slice: ["👆 Mevalarni chizib kesing", "🍉 Birdan 3 ta kessangiz — kombo", "💣 Bombaga tegmang!"],
  hop: ["👈👉 Barmoqni chapga-o'ngga suring", "🟢 Taxtadan taxtaga sakrang", "⭐ Yulduz, prujina va raketani oling"],
  race: ["🏎 Mashina o'zi tezlashadi, siz buring", "🟡 Sariq chiziqlar — turbo", "🏁 3 aylanani birinchi tugating"],
  tank: ["🕹 Joystik bilan yuring", "🎯 Raqibga qarab 🔥 bosing", "🪨 Toshlar ortiga yashirining"],
  tankco: ["🕹 Joystik bilan yuring", "🎯 Dushman tanklarini uring", "🌊 To'lqinlarga birga chidang"],
  stack: ["🧱 Blok u yoqdan bu yoqqa suzadi", "👆 Ustma-ust kelganda bosing", "✨ Aniq tushsa — blok kichraymaydi"],
  run: ["👆 Bosing — sakraydi", "👆👆 Ikki marta — balandroq", "🪙 Tangalarni yig'ing, tikandan qoching"],
  space: ["👆 Kemani barmoq bilan sudrang", "☄️ Asteroidlarni urib tushiring", "🛡 Qalqon va kuchli o'qni oling"],
  base: ["👆 Bo'sh katakni bosib minora quring", "⬆️ Minora va qal'ani kuchaytiring", "👺 Oltinga raqibga goblin yuboring"],
  xo: ["👆 Bo'sh katakni bosing", "🔁 Navbat almashadi", "🏆 3 tasini bir qatorga tering"],
  c4: ["👆 Ustunni bosing — tosh tushadi", "🧱 Raqibning yo'lini to'sing", "🏆 4 tasini bir qatorga tering"],
  rps: ["👆 Kartani maydonga uloqtiring", "✊ Ikkalangiz birga ochasiz", "🏆 Yutgan qo'l ochko oladi"],
  dice: ["👆 Zarlarni ushlab silkiting", "🎲 Qo'yib yuboring — dumalaydi", "🏆 Yig'indisi katta bo'lgan yutadi"],
  nim: ["👆 1–3 ta cho'pni sidirib oling", "🔥 Olingan cho'plar yonib ketadi", "☠️ Oxirgi cho'pni olgan yutqazadi"],
  quiz: ["🧠 Savolni o'qing", "⚡ Javobni birinchi bo'lib bosing", "❌ Xato bo'lsa, navbat raqibga"],
  math: ["🧮 Misolni yeching", "⚡ Javobni birinchi bo'lib bosing", "❌ Xato bo'lsa, navbat raqibga"],
  duel: ["👆 Hujumni bosib turing", "🎯 Yashil joyda qo'yib yuboring", "🛡 Himoya va 💚 davolashni unutmang"],
  boss: ["👆 Hujumni bosib turing", "🎯 Yashil joyda qo'yib yuboring", "💚 Sherigingizni davolang, ajdarni yenging"],
  memvs: ["👆 Ikkita kartani oching", "🧠 Qayerda nima borligini eslab qoling", "✨ Juftini topsangiz — yana yurasiz"],
};
export const clipOf = (g) => (STEPS[g.key] ? g.key : g.pair); // sherik varianti asosiy o'yin videosini ko'rsatadi
const hidden = () => { try { return JSON.parse(localStorage.noIntro || "[]"); } catch { return []; } };

/** Videoni ko'rsatadi; o'yinchi "Boshlash" yoki "O'tkazib yuborish"ni bossa — tugaydi. force — "ko'rsatilmasin" belgisiga qaramaydi. */
export function intro(g, force) {
  const key = clipOf(g), steps = STEPS[key];
  if (!steps || (!force && hidden().includes(g.key))) return Promise.resolve();
  return new Promise((done) => {
    const d = document.body.appendChild(document.createElement("dialog"));
    d.className = "intro";
    d.innerHTML = `<form method="dialog">
      <div class="intro-head"><span>${g.emoji}</span><b></b><button class="skip" value="">O'tkazib yuborish ⏭</button></div>
      <div class="intro-v"><video muted playsinline autoplay preload="auto" src="video/${key}.mp4"></video><div class="bars"><i><u></u></i><i><u></u></i><i><u></u></i></div></div>
      <p class="step" role="status"></p><p class="goal"></p>
      <label class="nomore"><input type="checkbox"> Bu o'yin uchun boshqa ko'rsatilmasin</label>
      <button class="primary" value="">▶ Boshlash</button></form>`;
    d.querySelector("b").textContent = g.name;
    d.querySelector(".goal").textContent = `🎯 ${g.rules}`;
    const v = d.querySelector("video"), step = d.querySelector(".step"), bars = [...d.querySelectorAll(".bars u")], box = d.querySelector("input");
    box.checked = hidden().includes(g.key);
    v.muted = true; // ba'zi telefonlarda atribut yetmaydi — ovozsiz bo'lsa o'zi boshlanadi
    let at = -1, raf = 0;
    const show = (i) => { if (i === at) return; at = i; step.textContent = steps[i]; step.classList.remove("in"); void step.offsetWidth; step.classList.add("in"); };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const k = v.duration ? (v.currentTime / v.duration) * 3 : 0;
      bars.forEach((b, i) => (b.style.transform = `scaleX(${Math.max(0, Math.min(1, k - i))})`));
      show(Math.min(2, Math.floor(k)));
    };
    v.onloadedmetadata = () => (v.parentNode.style.aspectRatio = v.videoWidth / v.videoHeight);
    v.loop = true; // bir marta tugagach ham aylanib turadi
    v.onerror = () => { d.classList.add("novideo"); cancelAnimationFrame(raf); step.innerHTML = steps.join("<br>"); };
    bars.forEach((b, i) => (b.parentNode.onclick = () => { if (v.duration) v.currentTime = (v.duration * i) / 3; }));
    tick();
    d.onclose = () => {
      cancelAnimationFrame(raf);
      v.removeAttribute("src");
      v.load(); // yuklash davom etmasin
      const list = hidden().filter((k) => k !== g.key);
      localStorage.noIntro = JSON.stringify(box.checked ? [...list, g.key] : list);
      d.remove();
      sfx("click");
      done();
    };
    d.showModal();
    d.querySelector(".primary").focus();
    v.play?.().catch(() => {});
  });
}
