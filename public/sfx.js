// Ovozlar: hammasi WebAudio bilan shu yerda "yasaladi" — fayl yuklanmaydi, litsenziya muammosi yo'q.
// Ishlatish: import { sfx, engine, audio } from "./sfx.js";  sfx("boom", { vol: 0.8 });
let ac = null, master = null, noiseBuf = null;
let muted = localStorage.mute === "1";
const last = {};

function A() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.7;
    const comp = ac.createDynamicsCompressor(); // ko'p portlash birga bo'lsa ham quloqni yormasin
    master.connect(comp);
    comp.connect(ac.destination);
  }
  if (ac.state === "suspended") ac.resume();
  return ac;
}
// brauzer ovozga faqat foydalanuvchi biror narsa bosgandan keyin ruxsat beradi
for (const ev of ["pointerdown", "keydown", "touchstart"]) addEventListener(ev, A, { passive: true });

function noiseSrc() {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  return s;
}

function out(vol, at, attack, dur, pan) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + dur);
  if (pan && ac.createStereoPanner) {
    const p = ac.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    g.connect(p);
    p.connect(master);
  } else g.connect(master);
  return g;
}

function tone({ type = "sine", f = 440, f2 = f, dur = 0.15, vol = 0.3, at = 0, attack = 0.004, pan = 0 }) {
  const t = ac.currentTime + at, o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + attack + dur);
  o.connect(out(vol, t, attack, dur, pan));
  o.start(t);
  o.stop(t + attack + dur + 0.05);
}

function hiss({ dur = 0.2, vol = 0.3, f = 2000, f2 = f, q = 0.7, kind = "lowpass", at = 0, attack = 0.004, pan = 0 }) {
  const t = ac.currentTime + at, s = noiseSrc(), flt = ac.createBiquadFilter();
  flt.type = kind;
  flt.Q.value = q;
  flt.frequency.setValueAtTime(f, t);
  flt.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + attack + dur);
  s.connect(flt);
  flt.connect(out(vol, t, attack, dur, pan));
  s.start(t, Math.random() * 0.5);
  s.stop(t + attack + dur + 0.05);
}

const notes = (list, type, step, vol, dur) => list.forEach((f, i) => tone({ type, f, dur, vol, at: i * step }));

const SOUNDS = {
  shoot: (v, p) => { tone({ type: "sine", f: 140, f2: 38, dur: 0.35, vol: 0.7 * v, pan: p }); hiss({ f: 2400, f2: 200, dur: 0.3, vol: 0.5 * v, pan: p }); },
  boom: (v, p) => {
    tone({ type: "sine", f: 90, f2: 25, dur: 1.1, vol: 0.9 * v, pan: p });
    hiss({ f: 1800, f2: 60, dur: 1.4, vol: 0.9 * v, pan: p });
    for (let i = 0; i < 5; i++) hiss({ kind: "highpass", f: 3000, dur: 0.05, vol: 0.25 * v, at: 0.15 + Math.random() * 0.6, pan: p }); // chirsillash
  },
  smallboom: (v, p) => { tone({ f: 120, f2: 40, dur: 0.35, vol: 0.5 * v, pan: p }); hiss({ f: 1500, f2: 120, dur: 0.45, vol: 0.5 * v, pan: p }); },
  hit: (v, p) => { tone({ type: "square", f: 900, f2: 520, dur: 0.07, vol: 0.18 * v, pan: p }); hiss({ kind: "bandpass", f: 3200, q: 2, dur: 0.12, vol: 0.4 * v, pan: p }); tone({ type: "triangle", f: 210, f2: 180, dur: 0.25, vol: 0.25 * v, pan: p }); },
  hurt: (v) => { tone({ type: "sawtooth", f: 160, f2: 60, dur: 0.3, vol: 0.35 * v }); hiss({ f: 900, f2: 100, dur: 0.3, vol: 0.4 * v }); },
  ricochet: (v, p) => tone({ type: "sine", f: 2400, f2: 900, dur: 0.18, vol: 0.12 * v, pan: p }),
  coin: (v) => { tone({ type: "square", f: 988, dur: 0.06, vol: 0.12 * v }); tone({ type: "square", f: 1319, dur: 0.16, vol: 0.12 * v, at: 0.06 }); },
  jump: (v) => tone({ type: "square", f: 280, f2: 620, dur: 0.14, vol: 0.12 * v }),
  land: (v) => hiss({ f: 500, f2: 120, dur: 0.08, vol: 0.25 * v }),
  click: (v) => tone({ type: "triangle", f: 1300, f2: 900, dur: 0.035, vol: 0.12 * v }),
  beep: (v) => tone({ type: "sine", f: 660, dur: 0.14, vol: 0.3 * v }),
  go: (v) => { tone({ type: "sine", f: 990, dur: 0.35, vol: 0.35 * v }); tone({ type: "triangle", f: 1980, dur: 0.25, vol: 0.1 * v }); },
  win: (v) => notes([523, 659, 784, 1047, 1319], "triangle", 0.09, 0.28 * v, 0.28),
  lose: (v) => notes([392, 330, 262, 196], "triangle", 0.16, 0.25 * v, 0.35),
  whoosh: (v) => hiss({ kind: "bandpass", f: 300, f2: 3500, q: 1.5, dur: 0.55, vol: 0.5 * v, attack: 0.05 }),
  screech: (v) => hiss({ kind: "bandpass", f: 2600, f2: 2200, q: 9, dur: 0.25, vol: 0.25 * v, attack: 0.03 }),
  crash: (v, p) => { hiss({ f: 2500, f2: 150, dur: 0.5, vol: 0.7 * v, pan: p }); tone({ type: "square", f: 220, f2: 70, dur: 0.25, vol: 0.2 * v, pan: p }); },
  place: (v, p, k = 1) => { tone({ type: "triangle", f: 180 * k, f2: 150 * k, dur: 0.14, vol: 0.35 * v }); hiss({ f: 800, f2: 200, dur: 0.07, vol: 0.25 * v }); },
  perfect: (v, p, k = 1) => { tone({ type: "sine", f: 880 * k, dur: 0.3, vol: 0.25 * v }); tone({ type: "sine", f: 1320 * k, dur: 0.4, vol: 0.18 * v, at: 0.07 }); },
  cut: (v) => hiss({ kind: "highpass", f: 1800, f2: 600, dur: 0.12, vol: 0.2 * v }),
  laser: (v, p) => tone({ type: "square", f: 1500, f2: 320, dur: 0.1, vol: 0.08 * v, pan: p }),
  pop: (v, p) => { tone({ type: "sine", f: 620, f2: 160, dur: 0.1, vol: 0.25 * v, pan: p }); hiss({ f: 1200, f2: 200, dur: 0.12, vol: 0.2 * v, pan: p }); },
  build: (v) => { hiss({ f: 600, f2: 150, dur: 0.1, vol: 0.35 * v }); tone({ type: "triangle", f: 330, f2: 660, dur: 0.15, vol: 0.2 * v, at: 0.05 }); },
  upgrade: (v) => notes([660, 880, 1175], "triangle", 0.06, 0.2 * v, 0.18),
  sell: (v) => { tone({ type: "square", f: 1046, dur: 0.06, vol: 0.1 * v }); tone({ type: "square", f: 784, dur: 0.12, vol: 0.1 * v, at: 0.06 }); },
  arrow: (v, p) => hiss({ kind: "bandpass", f: 1500, f2: 4000, q: 3, dur: 0.08, vol: 0.15 * v, pan: p }),
  freeze: (v, p) => tone({ type: "sine", f: 1800, f2: 2600, dur: 0.15, vol: 0.08 * v, pan: p }),
  horn: (v) => { tone({ type: "sawtooth", f: 196, dur: 0.9, vol: 0.12 * v, attack: 0.08 }); tone({ type: "sawtooth", f: 294, dur: 0.9, vol: 0.08 * v, attack: 0.08 }); },
  alarm: (v) => { tone({ type: "square", f: 880, dur: 0.12, vol: 0.12 * v }); tone({ type: "square", f: 660, dur: 0.12, vol: 0.12 * v, at: 0.14 }); },
  wave: (v) => notes([440, 554, 659], "sawtooth", 0.1, 0.08 * v, 0.3),
  // pitseriya
  slap: (v) => { tone({ f: 150, f2: 55, dur: 0.14, vol: 0.5 * v }); hiss({ f: 1400, f2: 250, dur: 0.1, vol: 0.45 * v }); },
  roll: (v) => hiss({ f: 420, f2: 260, dur: 0.12, vol: 0.7 * v, attack: 0.04 }),
  squish: (v, p, k = 1) => { hiss({ kind: "bandpass", f: 520 * k, f2: 260 * k, q: 3, dur: 0.13, vol: 1.3 * v, attack: 0.03 }); tone({ f: 190 * k, f2: 120 * k, dur: 0.08, vol: 0.16 * v }); },
  sprinkle: (v) => { for (let i = 0; i < 3; i++) hiss({ kind: "highpass", f: 5200, dur: 0.02, vol: 0.09 * v, at: i * 0.022 }); },
  plop: (v, p, k = 1) => { tone({ f: 360 * k, f2: 130 * k, dur: 0.09, vol: 0.3 * v }); hiss({ f: 900, f2: 300, dur: 0.05, vol: 0.18 * v }); },
  sizzle: (v) => hiss({ kind: "highpass", f: 3800, f2: 5200, dur: 1.1, vol: 0.16 * v, attack: 0.08 }),
  bell: (v) => { tone({ f: 2093, dur: 1.1, vol: 0.28 * v }); tone({ f: 3951, dur: 0.7, vol: 0.12 * v }); tone({ f: 5587, dur: 0.3, vol: 0.06 * v }); },
  door: (v) => { tone({ f: 1175, dur: 0.4, vol: 0.1 * v }); tone({ f: 932, dur: 0.6, vol: 0.1 * v, at: 0.16 }); },
  cash: (v) => { hiss({ kind: "highpass", f: 2600, dur: 0.05, vol: 0.3 * v }); hiss({ kind: "highpass", f: 3200, dur: 0.07, vol: 0.3 * v, at: 0.08 }); tone({ f: 2637, dur: 0.5, vol: 0.18 * v, at: 0.12 }); tone({ f: 3520, dur: 0.6, vol: 0.14 * v, at: 0.16 }); },
  crust: (v) => { for (let i = 0; i < 4; i++) hiss({ kind: "bandpass", f: 1800 + Math.random() * 1600, q: 2, dur: 0.03, vol: 0.4 * v, at: i * 0.045 + Math.random() * 0.02 }); },
  munch: (v) => { for (let i = 0; i < 3; i++) hiss({ kind: "bandpass", f: 900 + Math.random() * 500, q: 1.5, dur: 0.07, vol: 0.5 * v, at: i * 0.21 }); },
  mumble: (v, p, k = 1) => { for (let i = 0; i < 6; i++) { const f = (150 + Math.random() * 90) * k; tone({ type: "triangle", f, f2: f * (0.8 + Math.random() * 0.5), dur: 0.07, vol: 0.16 * v, at: i * 0.095, pan: p }); hiss({ kind: "bandpass", f: 700 + Math.random() * 1500, q: 6, dur: 0.05, vol: 0.12 * v, at: i * 0.095, pan: p }); } },
  // avtomoyka, shashlikxona, kulolchilik
  squeak: (v, p, k = 1) => tone({ f: 900 * k, f2: 1500 * k, dur: 0.07, vol: 0.12 * v, attack: 0.02 }),
  bubble: (v, p, k = 1) => tone({ f: 420 * k, f2: 1100 * k, dur: 0.06, vol: 0.16 * v }),
  honk: (v) => { for (const at of [0, 0.17]) { tone({ type: "square", f: 415, dur: 0.11, vol: 0.09 * v, at }); tone({ type: "square", f: 523, dur: 0.11, vol: 0.09 * v, at }); } },
  rev: (v) => { tone({ type: "sawtooth", f: 70, f2: 190, dur: 0.5, vol: 0.22 * v, attack: 0.06 }); hiss({ f: 500, f2: 900, dur: 0.5, vol: 0.2 * v, attack: 0.06 }); },
  splash: (v) => { hiss({ kind: "bandpass", f: 900, f2: 2600, q: 0.8, dur: 0.35, vol: 0.5 * v, attack: 0.02 }); for (let i = 0; i < 4; i++) tone({ f: 500 + Math.random() * 700, f2: 1300, dur: 0.05, vol: 0.06 * v, at: 0.08 + i * 0.05 }); },
  clank: (v, p, k = 1) => { for (const [f, d] of [[1240, 0.22], [1870, 0.14], [2790, 0.08]]) tone({ type: "triangle", f: f * k, dur: d, vol: 0.14 * v }); },
  fire: (v) => { hiss({ f: 300, f2: 900, dur: 0.5, vol: 0.6 * v, attack: 0.08 }); hiss({ kind: "highpass", f: 3000, dur: 0.05, vol: 0.2 * v, at: 0.1 }); },
  sparkle: (v, p, k = 1) => notes([1568, 2093, 2637, 3136].map((f) => f * k), "sine", 0.045, 0.09 * v, 0.22),
  star: (v, p, k = 1) => { tone({ type: "triangle", f: 660 * k, dur: 0.22, vol: 0.4 * v }); tone({ f: 1320 * k, dur: 0.3, vol: 0.16 * v }); },
  meow: (v) => { tone({ type: "sawtooth", f: 520, f2: 880, dur: 0.18, vol: 0.12 * v, attack: 0.05 }); tone({ type: "sawtooth", f: 860, f2: 430, dur: 0.32, vol: 0.12 * v, at: 0.2, attack: 0.03 }); },
};

/** Bir martalik ovoz. opts: { vol: 0..1, pan: -1..1, pitch: ko'paytiruvchi (place/perfect uchun) } */
export function sfx(name, { vol = 1, pan = 0, pitch = 1 } = {}) {
  if (muted || !SOUNDS[name] || !A() || vol <= 0.01) return;
  const now = performance.now();
  if (now - (last[name] || 0) < 35) return; // bir kadrda 20 ta portlash — bitta ovoz yetadi
  last[name] = now;
  try { SOUNDS[name](Math.min(1, vol), pan, pitch); } catch { /* eski brauzer — ovozsiz davom etamiz */ }
}

/** Uzluksiz dvigatel ovozi (mashina, tank). set(rpm 0..1, yuk 0..1), stop(). */
export function engine({ base = 45, range = 150, vol = 0.1, kind = "car" } = {}) {
  if (!A()) return { set() {}, stop() {} };
  const g = ac.createGain(), flt = ac.createBiquadFilter(), o1 = ac.createOscillator(), o2 = ac.createOscillator();
  o1.type = "sawtooth";
  o2.type = kind === "tank" ? "square" : "sawtooth";
  flt.type = "lowpass";
  flt.Q.value = 2;
  g.gain.value = 0;
  o1.connect(flt);
  o2.connect(flt);
  flt.connect(g);
  g.connect(master);
  o1.start();
  o2.start();
  return {
    set(rpm, load = 0.5) {
      const t = ac.currentTime, f = base + range * rpm;
      o1.frequency.setTargetAtTime(f, t, 0.05);
      o2.frequency.setTargetAtTime(f * (kind === "tank" ? 0.5 : 1.01), t, 0.05);
      flt.frequency.setTargetAtTime(250 + 1400 * load + 600 * rpm, t, 0.08);
      g.gain.setTargetAtTime(muted ? 0 : vol * (0.55 + 0.45 * load), t, 0.08);
    },
    stop() {
      g.gain.setTargetAtTime(0, ac.currentTime, 0.05);
      setTimeout(() => { o1.stop(); o2.stop(); g.disconnect(); }, 300);
    },
  };
}

/** Uzluksiz shovqin: suv oqimi, jaz-buz, g'ildirak guvillashi. set(kuch 0..1, balandlik), stop(). */
export function stream({ f = 2400, q = 0.6, kind = "bandpass", vol = 0.3 } = {}) {
  let g = null, flt = null, src = null, was = 0;
  return {
    set(k, pitch = 1) {
      if (!g) { if (k <= 0.01 || muted || !A()) return; g = ac.createGain(); flt = ac.createBiquadFilter(); src = noiseSrc(); flt.type = kind; flt.Q.value = q; g.gain.value = 0; src.connect(flt); flt.connect(g); g.connect(master); src.start(); }
      const v = muted ? 0 : vol * k;
      if (Math.abs(v - was) < 0.004 && k > 0.01) return;
      was = v;
      g.gain.setTargetAtTime(v, ac.currentTime, 0.05); flt.frequency.setTargetAtTime(f * pitch, ac.currentTime, 0.06);
    },
    stop() { if (!g) return; g.gain.setTargetAtTime(0, ac.currentTime, 0.05); const s = src, x = g; g = null; setTimeout(() => { s.stop(); x.disconnect(); }, 300); },
  };
}

/** Pitseriya musiqasi: shu yerda o'ylab topilgan yengil 6/8 kuy. on() / off(). */
export function tune() {
  const CH = [[57, 60, 64], [52, 56, 59], [57, 60, 64], [50, 53, 57], [55, 59, 62], [48, 52, 55], [52, 56, 59], [57, 60, 64]], hz = (m) => 440 * 2 ** ((m - 69) / 12);
  let id = 0, at = 0, n = 0;
  const step = () => {
    if (muted || !A()) return;
    if (at < ac.currentTime) at = ac.currentTime + 0.05;
    for (; at < ac.currentTime + 0.35; at += 0.17, n++) {
      const c = CH[Math.floor(n / 6) % 8], k = n % 6, dly = at - ac.currentTime;
      if (k % 3 === 0) tone({ type: "triangle", f: hz(c[k ? 1 : 0] - 12), dur: 0.26, vol: 0.09, at: dly });
      else tone({ type: "triangle", f: hz(c[k % 3]), dur: 0.09, vol: 0.03, at: dly });
      if (Math.random() < (k % 3 ? 0.35 : 0.75)) tone({ type: "square", f: hz(c[Math.floor(Math.random() * 3)] + 12), dur: 0.12, vol: 0.018, at: dly, attack: 0.02 });
    }
  };
  return { on() { if (!id) id = setInterval(step, 120); }, off() { clearInterval(id); id = 0; } };
}

export const audio = {
  get muted() { return muted; },
  toggle() {
    muted = !muted;
    localStorage.mute = muted ? "1" : "0";
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.7, ac.currentTime, 0.05);
    return muted;
  },
};
