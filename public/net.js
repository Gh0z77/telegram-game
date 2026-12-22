// Raqib/sherik harakatini silliq ko'rsatish.
// Tarmoq holatni ~0.5 soniyada bir marta olib keladi, shuning uchun o'yinchi har 50 ms dagi joyini yozib boradi va
// to'plamni birga yuboradi; ko'ruvchi uni biroz kechikish bilan, lekin bir tekis qayta ijro etadi.

/** Yozuvchi: pose() → sonlar massivi. */
export function recorder(pose, now) {
  const buf = [];
  const id = setInterval(() => {
    const p = pose();
    if (!p) return;
    buf.push([+now().toFixed(2), ...p]);
    if (buf.length > 60) buf.shift();
  }, 50);
  // oxirgi 40 nuqta (2 soniya): bitta so'rov yo'qolsa ham uzilish bo'lmaydi
  return { get track() { return buf.slice(-40); }, stop: () => clearInterval(id) };
}

const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** Ijrochi. angles — burchak bo'lgan ustunlar, steps — oraliq qiymati bo'lmaydigan ustunlar (kadr raqami kabi). */
export function player({ angles = [], steps = [] } = {}) {
  const buf = [], gaps = [];
  let delay = 0.3, gap = 0;
  return {
    push(track) {
      if (!Array.isArray(track)) return;
      if (buf.length && track.at(-1)?.[0] > buf.at(-1)[0]) { // yangi to'plam kelguncha necha soniya nuqtasiz qolgan edik
        gaps.push(gap);
        if (gaps.length > 12) gaps.shift();
      }
      for (const s of track) {
        if (!Array.isArray(s) || !s.every(Number.isFinite) || (buf.length && (s[0] <= buf.at(-1)[0] || s.length !== buf.at(-1).length))) continue;
        buf.push(s);
      }
      while (buf.length > 200) buf.shift();
    },
    /** Hozir ko'rsatiladigan holat (vaqtsiz massiv) yoki null. */
    at(now, dt) {
      if (!buf.length) return null;
      // kechikish oxirgi to'plamlar orasidagi eng uzun uzilishdan sal katta bo'lsa, harakat hech to'xtamaydi
      gap = now - buf.at(-1)[0];
      const want = Math.max(0.1, ...gaps) + 0.06;
      if (delay > want + 1) delay = want; // uzoq uzilishdan keyin (varaq yopib qo'yilgan edi) hozirgi paytga qaytamiz
      delay = Math.max(delay + Math.max(-0.04 * dt, Math.min(0.25 * dt, want - delay)), gap);
      const t = now - delay;
      while (buf.length > 2 && buf[1][0] <= t) buf.shift();
      const [a, b] = [buf[0], buf[1] || buf[0]], span = b[0] - a[0], k = span > 0 ? Math.min(1, Math.max(0, (t - a[0]) / span)) : 1;
      return a.slice(1).map((v, i) => (steps.includes(i) ? (k < 1 ? v : b[i + 1]) : angles.includes(i) ? turnTo(v, b[i + 1], k) : v + (b[i + 1] - v) * k));
    },
    get delay() { return delay; },
  };
}
