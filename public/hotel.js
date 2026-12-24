// 🏨 3D Mehmonxona: axlatni chelakka otasiz, polni changyutgich bilan tozalaysiz, choyshabni barmoq bilan tekislaysiz, mehmon so'ragan narsalarni qo'yib, kalitni topshirasiz.
import { run } from "./kit.js";
import { clamp } from "./craft-sim.js";
import { sfx, stream } from "./sfx.js";
import { THREE, studio } from "./craft-3d.js";
import { craft, ease, any } from "./craft.js";
import { hotel, pictures, thing, COUNTER, SEATS, HALL, W, BED, BIN, KEY, VAC } from "./hotel-3d.js";
import { BIZ, EXTRA, STAY, PILLOWS, clean, ready, judge, SAYS, GRUMBLE, LABEL } from "./hotel-sim.js";
import { bankOf } from "./shop.js";
export const wallet = (api) => bankOf(BIZ, api);

const LEN = 150, PI = Math.PI, hy = Math.hypot, ONBED = ["sochiq", "shokolad", "ayiq"];
const TIPS = { trash: "🗑️ Axlatni ushlab, chelakka oting", strip: "🛏️ Eski choyshabni tortib oling", sheet: "🧺 Toza choyshabni yotoqqa yozing", smooth: "🤚 G'ijimlarni barmoq bilan silab tekislang", pillow: "🛏️ Yostiqlarni qo'ying (2 ta)", vac: "🌀 Changyutgichni pol bo'ylab yurgizing", key: "🔑 Xona tayyor! Kalitni mehmonga bering", room: "🚪 Bo'sh xonaga o'ting", take: "↩️ Bu so'ralmagan — aravaga qaytaring" };

export const mount = (el, ctx) => run(el, ctx, { dim: 3, hud: false, len: ctx.career ? Infinity : LEN, icon: "🏨", hint: "" }, (K) => {
  const own = !!ctx.career, bank = wallet(ctx.api), up = own ? bank.d.up : {}, gear = own ? BIZ.gear(bank.d) : BIZ.FAIR, sign = !own ? "MEHMONXONA" : ctx.names[0] ? `${ctx.names[0]} mehmonxonasi` : "Mening mehmonxonam";
  const LOBBY = { x: 0, y: 1.7, z: -3, el: 12, w: 6.2, h: 5.4 }, VIEW = () => (C.flat ? { x: 2.1, y: 0.35, z: -1.15, el: 47, w: 8.8, h: 4.7 } : { x: 0, y: 0.3, z: -0.3, el: 47, w: 4.24, h: 6.1 });
  const S = studio(K, { sky: ["#7a3b34", "#e8d2b0"], env: 0.55, sun: 2.1, hemi: 1.05, area: 7, cam: LOBBY }), pics = pictures(S, gear.items), Y = hotel(S, { up, sign, rooms: gear.rooms, items: gear.items });
  const v = new THREE.Vector3(), V = (x, y, z) => new THREE.Vector3(x, y, z), P = Y.prep.position, LIFT = matchMedia("(pointer: coarse)").matches ? 44 : 0, HAND = 0.95, px = (x, y, z) => S.screen(x, y, z);
  let cur = 0, off = 0, press = null, held = null, idle = 0, stroke = 0, zz = 0, lent = null;
  const R = () => Y.rooms[cur];

  const C = craft(K, ctx, {
    S, biz: BIZ, hall: Y.hall, seats: SEATS.map((x) => x / HALL), door: [7.5, -7.5], wait: 160, botTime: [17, 26], botFirst: 26, parts: LABEL, says: SAYS, grumble: GRUMBLE, say: [undefined, 26],
    card: (o) => `<span class="ht-w">${o.want.map((k) => `<img src="${pics[k]}" alt="${EXTRA[k].name}">`).join("")}</span><small>${o.vip ? "⭐ " : ""}🛏️ ${o.price * (o.vip ? 2 : 1)} ming</small>`,
    head: (g) => { g.man.head.getWorldPosition(v); return S.screen(v.x, v.y + 0.3, v.z); },
    open: () => { for (const r of Y.rooms) { if (r.guest) r.wake(); r.cycle = 0; r.mess(); } Object.assign(S.goal, VIEW()); }, close: () => { drop0(); Object.assign(S.goal, LOBBY); },
    snap: () => Y.rooms.map((r) => [+ready(r.state).toFixed(1), +!!r.guest]), botPic: (f) => [[+Math.min(1, f * 1.2).toFixed(1), 0], [f < 0.55 ? 1 : +(f - 0.55).toFixed(1), +(f < 0.55)]], mini,
  });
  if (!own) { Object.assign(S.goal, VIEW()); Object.assign(S.cam, S.goal); }
  const hum = stream({ f: 340, q: 0.7, vol: 0.32 }), rub = stream({ f: 2600, q: 0.6, vol: 0.16 });
  function goTo(i) { if (i === cur || !Y.rooms[i]) return; cur = i; idle = 0; sfx("whoosh", { vol: 0.4 }); }
  C.acts.room = (i) => { if (!press) goTo(+i); };

  // ───────────── kimga nima kerak ─────────────
  const has = (l, w) => { const q = [...w]; return l.every((k) => { const i = q.indexOf(k); return i >= 0 && q.splice(i, 1); }); };
  function goal(r = R()) { const g = C.waiting().find((q) => has(r.state.extra, q.o.want)); if (!g) return { g: null }; const left = g.o.want.filter((k) => !r.state.extra.includes(k)); return { g, next: left[0] || null }; }
  const done = (r) => { const c = clean(r.state); return !r.state.trash && c.dust >= 1 && c.bed > 0.98; };
  /** Hozir eng foydali ish: maslahat beruvchi qo'l va sinov roboti shundan foydalanadi. */
  function task() {
    if (!C.live() || C.panelOn) return { do: "wait" };
    const r = R(), s = r.state, other = Y.rooms.map((q, i) => [q, i]).filter(([q, i]) => i !== cur && !q.guest).sort((a, b) => ready(b[0].state) - ready(a[0].state))[0];
    if (r.guest) return other ? { do: "room", i: other[1] } : { do: "wait" };
    if (r.junk.length) return { do: "trash", m: r.junk[0] };
    if (s.sheet === "old") return { do: "strip" }; if (!s.sheet) return { do: "sheet" }; if (s.fold > 0.07) return { do: "smooth" }; if (s.pillows < PILLOWS) return { do: "pillow" };
    if (clean(s).dust < 1) return { do: "vac" };
    const q = goal();
    if (q.g) return q.next ? { do: "extra", k: q.next } : { do: "key", g: q.g };
    if (s.extra.length && C.waiting().length) return { do: "take", t: r.things.find((t) => !C.waiting().some((g) => g.o.want.includes(t.k))) || r.things[0] };
    const o = Y.rooms.findIndex((q, i) => i !== cur && !q.guest && !done(q)); return o >= 0 ? { do: "room", i: o } : { do: "wait" };
  }

  // ───────────── qo'l harakati ─────────────
  const prep = (p, y = 0.12, d = 0) => { const q = S.pick(p.px, p.py - d, y); return q && [q[0] - P.x, q[1] - P.z]; };
  const onBed = (x, z, e = 0) => Math.abs(x - BED.x) < BED.w / 2 + e && Math.abs(z - BED.z) < BED.l / 2 + e, inRoom = (x, z) => Math.abs(x) < W / 2 && z > -2.8 && z < 1.25;
  function hold(m, x, y, z) { m.held = true; m.position.set(x, y, z); S.scene.add(m); held = m; }
  function down(p) {
    idle = 0;
    if (!C.live() || C.panelOn || press || Math.abs(off - cur) > 0.08) return;
    const g = S.pick(p.px, p.py, 0.1), b = S.pick(p.px, p.py, BED.y + 0.06), t = prep(p), c = S.pick(p.px, p.py, KEY.y), r = R(); if (!g || !b || !t || !c) return;
    const near = (q, d) => hy(p.px - q[0], p.py - q[1]) < d * (C.w / (C.flat ? 800 : 390)), tray = Y.trays.find((q) => Math.abs(t[0] - q.x) < q.w / 2 && Math.abs(t[1] - q.z) < q.d / 2);
    if (hy(c[0] - KEY.x, c[1] - KEY.z) < 0.36 && !lent) { if (r.guest) C.tip(`${r.no}-xonada mehmon bor 😴`); else { press = { mode: "key" }; sfx("clank", { vol: 0.4, pitch: 1.6 }); } }
    else if (tray) { tray.up = 1; press = { mode: "put", k: tray.k }; hold(thing(tray.k), P.x + tray.x, 0.5, P.z + tray.z); sfx("plop", { vol: 0.7, pitch: 1.1 }); }
    else if (r.guest) { press = { mode: "swipe", x: p.px }; if (g[1] < 1.2) C.tip(`😴 ${r.no}-xonada mehmon uxlayapti — boshqa xonani tayyorlang`); }
    else {
      const j = r.junk.map((m) => [hy(m.position.x - g[0], m.position.z - g[1]), m]).sort((a, q) => a[0] - q[0])[0], h = r.things.map((q) => { const o = px(q.m.position.x, q.m.position.y + 0.15, q.m.position.z); return [hy(p.px - o[0], p.py - o[1]), q]; }).sort((a, q) => a[0] - q[0])[0], k = C.w / (C.flat ? 800 : 390);
      if (!(j && j[0] < 0.16) && (near(px(VAC.x, 0.1, VAC.z), 36) || near(px(VAC.x, 0.55, VAC.z + 0.45), 38))) { press = { mode: "vac", x: null }; sfx("click"); }
      else if (j && j[0] < 0.32) { press = { mode: "trash", m: j[1], vx: 0, vz: 0 }; j[1].held = true; sfx("pop", { vol: 0.5 }); }
      else if (h && h[0] < 30 * k) { press = { mode: "take", q: h[1] }; h[1].m.held = true; sfx("pop", { vol: 0.5, pitch: 0.9 }); }
      else if (onBed(b[0], b[1])) {
        if (r.sheet.kind === "old") { press = { mode: "strip" }; r.sheet.set(null); r.state.sheet = null; const m = new THREE.Mesh((Y.lump ||= new THREE.IcosahedronGeometry(0.34, 2)), (Y.lumpM ||= new THREE.MeshStandardMaterial({ color: "#d6c39c", roughness: 0.95, flatShading: true }))); m.castShadow = true; m.scale.set(1.2, 0.8, 1); hold(m, b[0], 0.7, b[1]); sfx("whoosh", { vol: 0.5, pitch: 0.8 }); }
        else if (r.sheet.kind === "new") press = { mode: "smooth", x: b[0], z: b[1] }; else C.tip(TIPS.sheet);
      } else press = { mode: "swipe", x: p.px };
    }
    if (press) { C.touched = C.clock; navigator.vibrate?.(8); }
  }
  const move = () => {};
  const guestAt = (x, y) => { const g = C.waiting().map((q) => [Math.abs(px(SEATS[q.i], COUNTER.y, COUNTER.z)[0] - x), q]).sort((a, b) => a[0] - b[0])[0], w = Math.abs(px(SEATS[1], COUNTER.y, COUNTER.z)[0] - px(SEATS[0], COUNTER.y, COUNTER.z)[0]) * 0.75; return y < px(0, COUNTER.y, COUNTER.z + 0.25)[1] && g && g[0] < w ? g[1] : null; };
  function drop0() { if (held) { S.scene.remove(held); held = null; } if (press?.m) press.m.held = false; if (press?.q) press.q.m.held = false; if (press?.mode === "strip") { R().sheet.set("old"); R().state.sheet = "old"; } press = null; }
  function drop(p) { // on — yotoq sathida, gr — polda barmoq ko'rsatgan joy
    const a = press, { mode, k } = a, h = held, r = R(), on = S.pick(p.px, p.py - LIFT, BED.y) || [9, 9], gr = S.pick(p.px, p.py - LIFT, 0.3) || [9, 9]; press = null; held = null; if (h) S.scene.remove(h);
    if (mode === "swipe") { const d = p.px - a.x; if (Math.abs(d) > 55) goTo(clamp(cur - Math.sign(d), 0, Y.rooms.length - 1)); return; }
    if (mode === "trash") {
      const m = a.m, sp = hy(a.vx, a.vz), f = sp > 2.4 ? clamp(((BIN.x - m.position.x) * a.vx + (BIN.z - m.position.z) * a.vz) / sp ** 2, 0.05, 0.4) : 0, x = m.position.x + a.vx * f, z = m.position.z + a.vz * f; m.held = false; // otilgan yo'li chelak yonidan o'tsa — tushadi
      if (hy(x - BIN.x, z - BIN.z) < 0.28 + gear.bin * (f ? 1 : 0.75)) { r.junk.splice(r.junk.indexOf(m), 1); r.state.trash = r.junk.length; m.held = true; const s = m.position.clone(); C.tween(f ? 0.26 : 0.16, (e) => { m.position.set(s.x + (BIN.x - s.x) * e, s.y + (0.42 - s.y) * e + Math.sin(e * PI) * (f ? 0.5 : 0.15), s.z + (BIN.z - s.z) * e); m.rotation.x += 0.2; m.scale.setScalar(1 - e * 0.4); }).then(() => { m.removeFromParent(); sfx("land", { vol: 0.6, pitch: 1.2 }); sfx("coin", { vol: 0.3 }); S.burst(BIN.x, 0.55, BIN.z, { n: 7, colors: ["#ffffff", "#2ee59d"], speed: 1.1, up: 1.4, size: 0.035, life: 0.4 }); if (!r.junk.length) { sfx("star", { pitch: 1.2 }); C.float("✓ Axlat yig'ildi", ...px(BIN.x - 0.3, 0.9, BIN.z), "ok"); } }); if (f) C.float("🏀 Aniq otish!", ...px(BIN.x - 0.4, 0.9, BIN.z), "gold"); }
      else { m.home.set(clamp(x, -2, 2), 0.02, clamp(z, -1.4, 0.95)); if (onBed(m.home.x, m.home.z, 0.1)) m.home.set(0.5, 0.02, 0.35); }
      return;
    }
    if (mode === "strip") { if (onBed(...on, -0.1)) { r.sheet.set("old"); r.state.sheet = "old"; return; } sfx("plop", { vol: 0.6, pitch: 0.7 }); C.float("🧺 Kirga ketdi", ...px(h.position.x, 0.8, h.position.z), "ok"); C.tip(TIPS.sheet); return; }
    if (mode === "take") { a.q.m.held = false; if (!inRoom(...gr)) { a.q.m.removeFromParent(); r.things.splice(r.things.indexOf(a.q), 1); r.state.extra.splice(r.state.extra.indexOf(a.q.k), 1); sfx("plop", { vol: 0.5 }); } return; }
    if (mode === "key") { const g = guestAt(p.px, p.py - LIFT); if (g) { if (r.guest) return C.tip(`${r.no}-xona band 😴`); if (ready(r.state) < 0.4) { C.tip("Xona hali tayyor emas! Avval tozalang 🧹"); return sfx("lose", { vol: 0.4 }); } checkin(g, r); } return; }
    if (mode === "put") {
      if (!inRoom(...gr)) return;
      if (r.guest) return C.tip(`😴 ${r.no}-xona band`);
      if (k === "choyshab") { if (!onBed(...on, 0.2)) return C.tip(TIPS.sheet); if (r.sheet.kind) return C.tip(r.sheet.kind === "old" ? "Avval eski choyshabni tortib oling" : "Choyshab yozilgan 👌"); r.sheet.set("new", gear.crisp); r.state.sheet = "new"; r.state.fold = r.sheet.fold; sfx("whoosh", { vol: 0.6 }); sfx("slap", { vol: 0.35, pitch: 0.8 }); navigator.vibrate?.(14); C.tip(TIPS.smooth); return; }
      if (k === "yostiq") { if (!onBed(...on, 0.2)) return C.tip(TIPS.pillow); if (r.sheet.kind !== "new") return C.tip("Avval toza choyshab yozing"); if (r.pads.length >= PILLOWS) return C.tip("Ikkita yostiq yetadi 👌"); r.addPad(); sfx("plop", { pitch: 0.8 }); if (r.pads.length === PILLOWS && r.state.fold < 0.1) C.float("✓ O'rin tayyor!", ...px(BED.x, 1, BED.z), "ok"); return; }
      if (r.state.extra.includes(k)) return C.tip(`${EXTRA[k].name} bor 👌`);
      if (ONBED.includes(k) && r.sheet.kind !== "new") return C.tip("Avval o'rinni tayyorlang 🛏️");
      r.addThing(k); sfx("place", { pitch: 1.2 }); navigator.vibrate?.(10); const q = goal(r); if (!q.g && C.waiting().length) C.tip("Buni hech kim so'ramagan 🤔"); else if (q.g && !q.next && done(r)) { sfx("star", { pitch: 1.3 }); C.float("✨ Xona tayyor!", ...px(0, 1, -0.6), "ok"); }
    }
  }
  async function checkin(g, r) {
    g.done = true; lent = { x: Y.key.position.x, y: Y.key.position.y, z: Y.key.position.z }; const to = V(SEATS[g.i], COUNTER.y + 0.35, COUNTER.z + 0.1), a = Y.key.position.clone(), j = judge(r.state, g.o);
    r.sleep(g.o.who, STAY * gear.stay); r.guest.box.visible = r.cover.visible = false; // mehmon xonaga yetib borguncha
    sfx("clank", { vol: 0.6, pitch: 1.5 }); await C.tween(0.22, (k) => { Y.key.position.lerpVectors(a, to, ease(k)); });
    const p = C.settle(g, j), [x, y] = C.G.head(g);
    C.float(`<b class="kb-st">${"★".repeat(j.stars)}<s>${"★".repeat(5 - j.stars)}</s></b> +${p.sum}`, x, y + 6, p.good ? "ok" : p.bad ? "bad" : "");
    sfx(p.good ? "perfect" : p.bad ? "lose" : "star", { vol: p.bad ? 0.5 : 0.8, pitch: 0.95 + Math.min(C.combo, 6) * 0.06 });
    if (j.stars === 5) for (const c of ["#ffd23f", "#ff9a3f", "#ffffff"]) S.burst(to.x, to.y + 0.4, to.z, { n: 9, colors: [c], speed: 2.2, up: 2.6, size: 0.08, life: 0.9 });
    await C.tween(0.9); C.leave(g, p.good ? "wow" : p.bad ? "mad" : "calm"); lent = null; Y.key.position.set(KEY.x, KEY.y + 0.5, KEY.z);
    await C.tween(0.5); if (r.guest) { r.guest.box.visible = r.cover.visible = true; r.guest.t = 0; if (R() === r) { sfx("door", { vol: 0.6 }); C.float("😴 Xayrli tun!", ...px(BED.x, 1.2, BED.z), "ok"); } }
  }

  // ───────────── har kadr ─────────────
  function work(dt) {
    const p = press && K.ptr, e = 1 - Math.exp(-dt * 26), k = 1 - Math.exp(-dt * 13), r = R(), m = p ? press.mode : ""; let suck = 0, wipe = 0;
    if (p) {
      C.touched = C.clock; const y = p.py - LIFT, h = S.pick(p.px, y, HAND);
      if (held && h) { held.position.lerp(v.set(h[0], HAND, h[1]), e); held.rotation.z = Math.sin(C.clock * 6) * 0.05; }
      const t = m === "trash" && S.pick(p.px, y, 0.6); if (t) { const o = press.m.position, x0 = o.x, z0 = o.z; o.lerp(v.set(t[0], 0.6, t[1]), e); const f = Math.min(1, dt * 14), d = Math.max(dt, 0.004); press.vx += ((o.x - x0) / d - press.vx) * f; press.vz += ((o.z - z0) / d - press.vz) * f; }
      if (m === "take" && h) press.q.m.position.lerp(v.set(h[0], HAND, h[1]), e);
      if (m === "key" && h) Y.key.position.lerp(v.set(h[0], HAND, h[1]), e);
      if (m === "vac") {
        const g = S.pick(p.px, p.py - LIFT * 0.8, 0.05); if (g) {
          const o = Y.vac.position, x = clamp(g[0], -2.08, 2.08), z = clamp(g[1], -1.75, 1.02); if (press.x === null) { press.x = o.x; press.z = o.z; } o.lerp(v.set(x, 0.02, z), e);
          const n = r.vacuum(press.x, press.z, o.x, o.z, gear.vac), d = hy(o.x - press.x, o.z - press.z); press.x = o.x; press.z = o.z; suck = 0.55 + Math.min(0.45, d * 9); Y.vac.rotation.y += (clamp(-(x - o.x) * 1.2, -0.5, 0.5) - Y.vac.rotation.y) * Math.min(1, dt * 9);
          if (n) { stroke += n; S.burst(o.x, 0.12, o.z - 0.15, { n: 2, colors: ["#7a6a55", "#a89878"], speed: 0.5, up: 0.8, size: 0.03, life: 0.3 }); if (stroke > 4) { stroke = 0; sfx("sprinkle", { vol: 0.35, pitch: 1.5 }); navigator.vibrate?.(5); } if (clean(r.state).dust >= 1 && !r.shiny) { r.shiny = true; sfx("sparkle"); C.float("✨ Pol yaltirayapti!", ...px(0.9, 0.6, 0), "ok"); for (let i = 0; i < 5; i++) S.burst(-1.4 + i * 0.75, 0.15, 0.3 - (i % 2) * 0.8, { n: 4, colors: ["#ffffff", "#ffe9a8"], speed: 0.6, up: 1.5, size: 0.05, life: 0.7 }); } }
        }
      }
      if (m === "smooth") {
        const b = S.pick(p.px, p.py, BED.y + 0.05); if (b && r.sheet.kind === "new") {
          const d = hy(b[0] - press.x, b[1] - press.z), n = Math.min(6, Math.ceil(d / 0.14)); for (let i = 1; i <= n; i++) r.sheet.smooth(press.x + ((b[0] - press.x) * i) / n - BED.x, press.z + ((b[1] - press.z) * i) / n - BED.z, 0.44, (d / n) * 2.1); press.x = b[0]; press.z = b[1]; wipe = Math.min(1, (d / Math.max(dt, 0.004)) * 0.35);
          const was = r.state.fold; r.state.fold = r.sheet.fold; if (was > 0.07 && r.state.fold <= 0.07) { r.sheet.w.fill(0); r.sheet.dirty = true; r.state.fold = 0; sfx("star", { pitch: 1.3 }); sfx("sparkle", { vol: 0.6 }); navigator.vibrate?.(16); C.float("✨ Oynadek tekis!", ...px(BED.x, 1, BED.z), "ok"); C.tip(r.pads.length < 2 ? TIPS.pillow : ""); }
        }
      }
    }
    hum.set(suck, 0.9 + suck * 0.25); rub.set(wipe);
    if (m !== "vac") { Y.vac.position.lerp(Y.vac.home, k); Y.vac.rotation.y *= 1 - k; } Y.vac.visible = !r.guest || m === "vac";
    if (m !== "key" && !lent) Y.key.position.lerp(v.set(KEY.x, KEY.y, KEY.z), k); Y.key.visible = !r.guest || !!lent; Y.key.label(r.no);
    for (const q of Y.rooms) {
      if (clean(q.state).dust < 1) q.shiny = false;
      if (!q.guest) continue; q.guest.t += dt;
      if (q === r && C.live() && (zz -= dt) <= 0) { zz = 1.5; const n = C.ui.appendChild(Object.assign(document.createElement("i"), { className: "ht-z", textContent: any(["💤", "Zzz", "😴"]) })), [x, y] = px(BED.x + 0.3, 1, BED.z - 0.9); n.style.left = `${x}px`; n.style.top = `${y}px`; setTimeout(() => n.remove(), 1700); }
      if (q.guest.t >= q.guest.T) { q.wake(); q.mess(); sfx("bell", { vol: 0.5, pitch: 0.9 }); const [x, y] = px(q === r ? 0 : 0, 0.8, -0.4); C.float(q === r ? "🌅 Mehmon jo'nadi" : `🌅 ${q.no}-xona bo'shadi`, x, y, "gold"); }
    }
    off = C.flat ? cur : off + (cur - off) * Math.min(1, dt * 9); if (Math.abs(off - cur) < 0.004) off = cur; Y.slide.position.x = -off * W; Y.rooms.forEach((q, i) => (q.root.visible = Math.abs(i - off) < 0.98));
  }

  // ───────────── belgilar: axlat soni, choyshab, pol, uxlayotgan mehmon va xonalar ro'yxati ─────────────
  const dial = (t) => C.marks.appendChild(Object.assign(document.createElement("span"), { className: "kb-dial", textContent: t })), dBin = dial(""), dBed = dial("🛏️"), dVac = dial("🌀"), dZ = dial("😴"), put = (n, [x, y]) => (n.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`), set = (n, on, k, c) => { n.classList.toggle("on", on); n.style.setProperty("--k", clamp(k, 0, 1).toFixed(3)); n.style.setProperty("--c", c || (k >= 0.99 ? "#2ee59d" : "#ffb020")); };
  C.bar.classList.add("ht-rooms");
  function marks() {
    const live = C.live() && !C.panelOn, r = R(), s = r.state, c = clean(s), here = live && !r.guest && Math.abs(off - cur) < 0.1;
    set(dBin, here, c.trash); if (here) { dBin.textContent = s.trash || "✓"; put(dBin, px(BIN.x, 0.75, BIN.z)); } set(dBed, here, c.bed); put(dBed, px(BED.x + 1.02, 0.55, BED.z + 0.78)); set(dVac, here && press?.mode !== "vac", c.dust); put(dVac, px(VAC.x - 0.5, 0.1, VAC.z - 0.05));
    set(dZ, live && !!r.guest?.box.visible, r.guest ? 1 - r.guest.t / r.guest.T : 0, "#8fb8ff"); if (r.guest) put(dZ, px(BED.x + 1.1, 0.7, BED.z + 0.2));
    C.setHtml(C.bar, live ? Y.rooms.map((q, i) => `<button data-a="room" data-i="${i}" class="${i === cur ? "on" : ""}${q.guest ? " zz" : done(q) ? " ok" : ""}"><b>${q.no}</b><small>${q.guest ? `😴 ${Math.max(0, Math.ceil(q.guest.T - q.guest.t))}s` : done(q) ? "✨ toza" : `🧹 ${Math.round(ready(q.state) * 100)}%`}</small></button>`).join("") : "");
    const q = goal(), key = press?.mode === "key";
    for (const g of C.guests) { if (!g || g.done) continue; const mine = !r.guest && g === q.g && (key || s.extra.length > 0 || done(r)); g.tag.classList.toggle("on", mine); const n = mine ? g.o.want.map((k) => +s.extra.includes(k)).join("") : ""; if (g.sig !== n) { g.sig = n; g.tag.querySelectorAll(".ht-w img").forEach((im, i) => (im.className = n[i] === "1" ? "ok" : "")); } }
  }

  /** Yangi o'yinchiga (yoki o'ylanib qolganga) keyingi harakatni ko'rsatadi. */
  function coach(dt) {
    idle += dt;
    const k = task(), fresh = C.hints > 0;
    if (press || k.do === "wait" || idle < (fresh ? 0.8 : 6)) return C.point(null);
    const w = (C.clock * 0.7) % 1, a = C.clock * 3.4, tray = (q) => { const b = Y.trays.find((x) => x.k === q); return px(P.x + b.x, 0.2, P.z + b.z); }, bed = px(BED.x, BED.y + 0.1, BED.z), room = px(0.6, 0.3, -0.6), go = (A, B) => { const e = ease(Math.min(1, w * 1.5)); return [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e]; };
    const dot = R().dots.find((d) => d.on), pt = { trash: () => go(px(k.m.position.x, 0.1, k.m.position.z), px(BIN.x, 0.5, BIN.z)), strip: () => go(bed, px(0.9, 0.4, 0.2)), sheet: () => go(tray("choyshab"), bed), smooth: () => px(BED.x + Math.sin(a) * 0.55, BED.y, BED.z + Math.sin(a * 0.31) * 0.75), pillow: () => go(tray("yostiq"), px(BED.x, 0.7, BED.z - 0.7)), vac: () => (w < 0.35 ? go(px(VAC.x, 0.3, VAC.z), px(dot?.x ?? 0, 0, dot?.z ?? 0)) : px((dot?.x ?? 0) + Math.sin(a * 1.6) * 0.3, 0, dot?.z ?? 0)), extra: () => go(tray(k.k), room), take: () => go(px(k.t.m.position.x, k.t.m.position.y, k.t.m.position.z), tray(k.t.k)), key: () => go(px(KEY.x, KEY.y, KEY.z), px(SEATS[k.g?.i ?? 1], COUNTER.y + 0.5, COUNTER.z)), room: () => { const b = C.bar.querySelector(`[data-i="${k.i}"]`)?.getBoundingClientRect(), u = C.ui.getBoundingClientRect(); return b ? [b.left - u.left + b.width / 2, b.top - u.top + 8] : null; } }[k.do]();
    C.point(pt); C.tip(k.do === "extra" ? `👆 Mehmon so'radi: ${EXTRA[k.k].name.toLowerCase()}` : TIPS[k.do]);
  }

  /** Raqibning ishi: xonalari qancha tayyor, kimda mehmon bor. */
  function mini(g, l) {
    g.fillStyle = "#2a1712"; g.fillRect(0, 0, 88, 88); const n = l.length, h = 84 / n;
    l.forEach(([k, z], i) => { const y = 2 + i * h; g.fillStyle = z ? "#24385c" : "#c9a276"; g.fillRect(3, y + 2, 82, h - 4); g.fillStyle = z ? "#5f93cc" : k > 0.6 ? "#ffffff" : "#d6c39c"; g.beginPath(); g.roundRect(10, y + 8, 30, Math.max(8, h - 16), 4); g.fill(); g.font = `${Math.min(22, h * 0.55)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(z ? "😴" : k >= 0.95 ? "✨" : "🧹", 62, y + h / 2 - 3); if (!z) { g.fillStyle = "#0004"; g.fillRect(8, y + h - 9, 72, 4); g.fillStyle = "#2ee59d"; g.fillRect(8, y + h - 9, 72 * k, 4); } });
  }

  const game = {
    ...C.game, C, S, Y, task, LIFT, px, at: { BED, BIN, KEY, VAC, SEATS }, get room() { return R(); }, get cur() { return cur; }, get off() { return off; }, get press() { return press; },
    step() {}, down, move, up(p) { if (press) drop(p); },
    draw(dt) {
      C.tick(dt);
      const live = C.live() || (!own && K.t < 0);
      P.set(C.flat ? 4.32 : 0, 0, C.flat ? -2.2 : 0);
      Object.assign(S.ins, live ? { top: C.flat ? 46 : 142, bottom: C.flat ? 4 : 48, left: C.flat ? 150 : 0 } : C.rest);
      if (live && !(own && !C.day.on)) Object.assign(S.goal, VIEW());
      if (press && (!live || (!own && K.done))) drop0();
      S.aim(dt); work(dt);
      for (const q of Y.trays) { q.up = Math.max(0, q.up - dt * 4); q.pile.scale.setScalar(1 + Math.sin(q.up * PI) * 0.07); }
      Y.update(dt, C.clock); marks(); coach(dt);
      K.box.style.setProperty("--pad", `${(C.h - px(0, COUNTER.y, COUNTER.z + 0.42)[1] - 32).toFixed(0)}px`);
      C.paint(dt); S.show(dt);
    },
    destroy() { hum.stop(); rub.stop(); for (const r of Y.rooms) if (r.guest) r.wake(); C.game.destroy(); },
  };
  return game;
});
