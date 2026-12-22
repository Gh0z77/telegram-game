// Raqib harakati silliq chiqadimi: node test_net.mjs
// 60 m/s mashina, xabar har ~0.54 s da va 0.35-0.70 s kechikib keladi — ko'ruvchi ekranida u hech to'xtamasligi kerak.
import assert from "node:assert";
import { readFileSync } from "node:fs";
const { player } = await import("data:text/javascript," + encodeURIComponent(readFileSync(new URL("./public/net.js", import.meta.url), "utf8")));

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const p = player({ angles: [1], steps: [2] }), track = [], v = [];
let mail = [], next = 0, last = null;
const frames = (from, to) => {
  for (let t = from; t < to; t += 1 / 60) {
    while (track.length <= t * 20) track.push([track.length / 20, track.length * 3, ((track.length * 0.1 + Math.PI) % (2 * Math.PI)) - Math.PI, track.length % 4]);
    if (t >= next) { mail.push([t + 0.35 + rnd() * 0.35, track.slice(-40)]); next = t + 0.54; }
    mail = mail.filter(([at, tr]) => at > t || p.push(tr));
    const s = p.at(t, 1 / 60);
    if (s && last && t > 8) v.push((s[0] - last[0]) * 60);
    if (s) assert(Number.isInteger(s[2]), "kadr raqami oraliq qiymat olmasin");
    last = s;
  }
};
frames(0, 40);
assert(v.filter((x) => x < 30).length <= 3, "harakat to'xtab qoldi");
assert(v.every((x) => x < 80 && x >= 0), "harakat sakradi yoki orqaga ketdi");
assert(p.delay < 1.6, `kechikish katta: ${p.delay}`);
p.push([["x", 1, 2, 3], [99, NaN, 0, 0], null, "soxta"]); // soxta ma'lumot buzmaydi
p.push("soxta");
assert(p.at(40, 1 / 60).every(Number.isFinite));
console.log("Tarmoq: harakat silliq!");
