// 🧱 3D Minora: blok u yoqdan-bu yoqqa suzadi, bosganda tushadi, ortiqchasi kesilib tushib ketadi.
// Blok butunlay chetga tushsa: tepadagi 3 qavat qulaydi, ustiga yangi keng plita qo'yiladi va o'yin vaqt tugaguncha davom etadi.
// Har kim o'z minorasini quradi, serverga faqat qavatlar soni boradi. ctx.bot — kompyuter bilan mashq.
import * as THREE from "three";
import { sfx } from "./sfx.js";
import { player } from "./net.js";
import { clock } from "./kit.js";

const H = 0.5, SIZE = 3, RANGE = 4.2, TOL = 0.09, DROP = 3;
const PCOL = ["#ff5470", "#4da3ff"];
const OFF = new THREE.Vector3(8, 0, -8); // raqib minorasi: izometrik kamerada ekranning o'ng tomoniga tushadi

function rng(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const speedAt = (f) => 1.1 + Math.min(1.6, f * 0.035);

// blokni minoraga qo'yish (o'yinchi ham, robot ham shu qoida bilan quradi)
function settle(tower, c, st) {
  const top = tower.at(-1), a = c.axis, s = a === "x" ? "w" : "d";
  let delta = c[a] - top[a], perfect = false;
  if (Math.abs(delta) < TOL) {
    delta = 0;
    c[a] = top[a];
    perfect = true;
    st.combo++;
    if (st.combo >= 3) c[s] = Math.min(SIZE, c[s] + 0.12); // ketma-ket aniq tushirsa, blok biroz kattalashadi
  } else st.combo = 0;
  const keep = c[s] - Math.abs(delta);
  if (keep <= 0) return { miss: true };
  let piece = null;
  if (delta) {
    // kesilgan bo'lak tashqi tomonda qoladi va pastga qulaydi
    piece = { ...c };
    piece[s] = Math.abs(delta);
    piece[a] = top[a] + Math.sign(delta) * (keep / 2 + Math.abs(delta) / 2);
    c[s] = keep;
    c[a] = top[a] + delta / 2;
  }
  tower.push({ x: c.x, z: c.z, w: c.w, d: c.d });
  return { perfect, piece };
}
/** Xato: tepadagi DROP qavat ketadi, qolganining ustki qavati yana to'la kenglikda bo'ladi. Ketgan qavatlar sonini qaytaradi. */
function repair(tower) {
  const n = Math.min(DROP, tower.length - 1);
  tower.length -= n;
  tower[tower.length - 1] = { x: 0, z: 0, w: SIZE, d: SIZE };
  return n;
}
const moving = (tower) => ({ ...tower.at(-1), axis: tower.length % 2 ? "x" : "z" });
const slide = (c, phase) => {
  const p = phase % 2 < 1 ? phase % 2 : 2 - (phase % 2); // uchburchak to'lqin: chetlarda keskin qaytadi
  c[c.axis] = -RANGE + p * 2 * RANGE;
};

export function mount(el, ctx) {
  const R = rng(ctx.seed), LEN = (ctx.len || 3) * 60;
  const hue0 = R();
  const me = ctx.me, other = 1 - me;
  const color = (i) => new THREE.Color().setHSL((hue0 + i * 0.018) % 1, 0.55, 0.68);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none";
  // fon balandlik bilan rangini o'zgartiradi; ikki qatlam orasida silliq almashadi
  const bgA = document.createElement("div"), bgB = document.createElement("div");
  for (const b of [bgA, bgB]) b.style.cssText = "position:absolute;inset:0;transition:opacity 1.2s";
  el.append(bgA, bgB);
  let bgFlip = false;
  const bg = () => {
    const c = color(tower.length + 6), d = color(tower.length + 20), dark = new THREE.Color("#0f0f13");
    const layer = bgFlip ? bgA : bgB;
    layer.style.background = `linear-gradient(180deg, #${c.clone().lerp(dark, 0.7).getHexString()}, #${d.clone().lerp(dark, 0.9).getHexString()})`;
    layer.style.opacity = 1;
    (bgFlip ? bgB : bgA).style.opacity = 0;
    bgFlip = !bgFlip;
  };
  el.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3550, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(6, 12, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  scene.add(sun, sun.target);

  const geo = new THREE.BoxGeometry(1, 1, 1);
  const towerG = new THREE.Group(); // minora baland bo'lsa, asosidan biroz tebranadi
  scene.add(towerG);
  const block = (b, i, parent = towerG) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: color(i), roughness: 0.55 }));
    m.scale.set(b.w, H, b.d);
    m.position.set(b.x, i * H, b.z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  // poydevor: pastga cho'zilgan ustun, minora havoda osilib turmasin
  const foot = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: color(0).lerp(new THREE.Color("#1d1b29"), 0.5), roughness: 0.8 }));
  foot.scale.set(SIZE, 12, SIZE);
  foot.position.y = -6 - H / 2;
  foot.receiveShadow = true;
  scene.add(foot);

  // raqib minorasi: rt'dagi oxirgi bloklardan quriladi (kuzatish uchun)
  const oppG = new THREE.Group();
  oppG.position.copy(OFF);
  oppG.add(foot.clone());
  scene.add(oppG);
  const oppMeshes = [];
  const oppMesh = (k) => {
    while (oppMeshes.length <= k) {
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.55 }));
      m.castShadow = m.receiveShadow = true;
      oppG.add(m);
      oppMeshes.push(m);
    }
    return oppMeshes[k];
  };
  const showOpp = (list, base, mov) => {
    const all = mov ? [...list, mov] : list;
    all.forEach((b, k) => {
      const m = oppMesh(k), i = base + k;
      m.visible = true;
      m.scale.set(b[2], H, b[3]);
      m.position.set(b[0], i * H, b[1]);
      m.material.color.copy(color(i));
    });
    for (let k = all.length; k < oppMeshes.length; k++) oppMeshes[k].visible = false;
  };

  const tower = [{ x: 0, z: 0, w: SIZE, d: SIZE }];
  const towerMeshes = [block(tower[0], 0)];
  const st = { combo: 0 };
  let cur = null, curMesh = null, dead = false, done = false, over = false, sentTimeout = false;
  let camY = 0, bob = 0, phase = 0, watch = 0, time = 0, shake = 0, rest = 0;
  const focus = new THREE.Vector3();
  const debris = [], rings = [], sparks = [], crumbleQ = [];
  const floors = () => tower.length - 1;

  function spawn() {
    cur = moving(tower);
    cur[cur.axis] = -RANGE;
    phase = 0;
    curMesh = block(cur, tower.length);
  }

  function drop() {
    if (!cur || dead || over) return;
    const i = tower.length, res = settle(tower, cur, st);
    if (res.miss) {
      const wp = curMesh.getWorldPosition(new THREE.Vector3());
      towerG.remove(curMesh);
      fall({ ...cur, x: wp.x, z: wp.z }, i, 4);
      cur = null;
      rest = 0.7;
      sfx("crash");
      lose();
      return;
    }
    if (res.piece) {
      fall(res.piece, i);
      sfx("cut", { vol: 0.8 });
    }
    curMesh.scale.set(cur.w, H, cur.d);
    curMesh.position.set(cur.x, i * H, cur.z);
    towerMeshes.push(curMesh);
    if (i > 60) towerMeshes[i - 60].visible = false; // pastda qolib ko'rinmaydigan qavatlar chizilmaydi
    sfx("place", { pitch: 1 + Math.min(1.5, floors() * 0.03) });
    if (res.perfect) perfectFx(cur, i);
    bob = 1;
    bg();
    spawn();
  }

  function fall(b, i, life = 3) {
    const m = block(b, i, scene);
    debris.push({ m, vy: 0, vx: (b.x - tower.at(-1).x) * 0.8, vz: (b.z - tower.at(-1).z) * 0.8, rx: (Math.random() - 0.5) * 4, rz: (Math.random() - 0.5) * 4, life });
  }

  // xato: tepadagi qavatlar qulaydi, keng plita qo'yiladi
  function lose() {
    const n = repair(tower), i = floors(), top = tower[i];
    towerMeshes.splice(i + 1).reverse().forEach((m, k) => crumbleQ.push({ m, at: time + k * 0.07 }));
    towerMeshes[i].scale.set(top.w, H, top.d);
    towerMeshes[i].position.set(top.x, i * H, top.z);
    ring(top, i);
    shake = 0.6;
    pop(n ? `−${n} qavat` : "Chetga tushdi!", "#ff8c9e");
    navigator.vibrate?.(120);
  }
  function pop(text, color = "#ffd23f") {
    popEl.textContent = text;
    popEl.style.color = color;
    popEl.classList.remove("pop");
    void popEl.offsetWidth;
    popEl.classList.add("pop");
    popEl.style.opacity = 1;
    clearTimeout(popEl.t);
    popEl.t = setTimeout(() => (popEl.style.opacity = 0), 900);
  }

  function burst(x, y, z, n, hex, up = 3, size = 0.12) {
    const mat = new THREE.MeshBasicMaterial({ color: hex, transparent: true });
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(geo, mat);
      m.scale.setScalar(size * (0.6 + Math.random()));
      m.position.set(x, y, z);
      scene.add(m);
      const a = Math.random() * 6.28, sp = 1 + Math.random() * 3;
      sparks.push({ m, vx: Math.cos(a) * sp, vy: up * (0.5 + Math.random()), vz: Math.sin(a) * sp, life: 0.6 + Math.random() * 0.5, t: 0 });
    }
    while (sparks.length > 160) scene.remove(sparks.shift().m);
  }

  function perfectFx(b, i) {
    ring(b, i);
    burst(b.x, i * H + H / 2, b.z, 14, st.combo >= 3 ? 0xffd23f : 0xffffff, 4, 0.1);
    sfx("perfect", { pitch: 1 + Math.min(1, st.combo * 0.08) });
    flashEl.style.transition = "none";
    flashEl.style.opacity = st.combo >= 3 ? 0.28 : 0.16;
    requestAnimationFrame(() => { flashEl.style.transition = "opacity .35s"; flashEl.style.opacity = 0; });
    if (st.combo >= 2) pop(`×${st.combo} Aniq!`);
    navigator.vibrate?.(15);
  }

  function ring(b, i) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    m.position.set(b.x, i * H - H / 2 + 0.01, b.z);
    m.scale.set(b.w * 0.75, 1, b.d * 0.75);
    towerG.add(m);
    rings.push({ m, t: 0, w: b.w, d: b.d });
  }

  // ── robot (kompyuter bilan mashq): xuddi shu qoidalar, tushirish vaqti tasodifiy xatoli ──
  const bot = ctx.bot ? { tower: [{ x: 0, z: 0, w: SIZE, d: SIZE }], cur: null, phase: 0, wait: 0, st: { combo: 0 } } : null;
  function botStep(dt, playing) {
    if (!playing) return;
    const f = bot.tower.length - 1;
    if (!bot.cur) {
      bot.cur = moving(bot.tower);
      bot.phase = 0;
      bot.wait = 1.5 + Math.random() * 1.6; // daqiqasiga ~25 qavat — o'rtacha o'yinchi tezligi
    }
    bot.phase += dt * speedAt(f);
    slide(bot.cur, bot.phase);
    if ((bot.wait -= dt) > 0) return;
    const a = bot.cur.axis;
    bot.cur[a] = bot.tower.at(-1)[a] + gauss() * (0.18 + Math.min(f, 40) * 0.004); // xato balandlik oshgani sari biroz kattalashadi
    const res = settle(bot.tower, bot.cur, bot.st);
    if (watch > 0.5) sfx(res.miss ? "crash" : "place", { vol: 0.35, pitch: 1 + Math.min(1.5, f * 0.03) });
    bot.cur = null;
    if (res.miss) repair(bot.tower);
  }
  const botRt = () => ({ f: bot.tower.length - 1, dead: false, b: bot.tower.slice(-40).map(pack), m: bot.cur ? pack(bot.cur) : null });

  // HUD va raqib ustunchasi
  const hud = document.createElement("div");
  hud.className = "hud";
  hud.innerHTML = `<div class="tl"></div><div class="tr"></div><div class="center"></div><div class="bottom"></div>
    <div style="position:absolute;right:14px;top:64px;bottom:64px;display:flex;gap:6px;align-items:flex-end">
      ${[me, other].map((k) => `<div style="width:6px;height:100%;border-radius:3px;background:#ffffff14;display:flex;align-items:flex-end">
        <div data-bar="${k}" style="width:100%;height:0;border-radius:3px;background:${PCOL[k]};transition:height .3s"></div></div>`).join("")}
    </div>
    <div style="position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none"></div>
    <div style="position:absolute;left:0;right:0;top:24%;text-align:center;font-size:clamp(26px,6vw,40px);font-weight:800;color:#ffd23f;text-shadow:0 3px 16px #0009;opacity:0;transition:opacity .3s"></div>`;
  el.append(hud);
  const [tl, tr, center, bottom, , flashEl, popEl] = hud.children;
  const bars = [...hud.querySelectorAll("[data-bar]")];
  const opp = { f: 0, dead: false }, ghost = player({ steps: [0, 3] });
  let oppRt = null;
  const r2 = (v) => Math.round(v * 100) / 100;
  const pack = (b) => [r2(b.x), r2(b.z), r2(b.w), r2(b.d)];
  function applyOpp(r) {
    Object.assign(opp, { f: r.f | 0, dead: !!r.dead });
    const ok = (b) => Array.isArray(b) && b.length === 4 && b.every(Number.isFinite);
    const list = Array.isArray(r.b) ? r.b.filter(ok).slice(-40) : [];
    showOpp(list, Math.max(0, opp.f + 1 - list.length), ok(r.m) ? r.m : null);
  }

  const onKey = (e) => {
    if (/INPUT|TEXTAREA/.test(e.target?.tagName)) return;
    if (["Space", "Enter", "ArrowDown"].includes(e.code)) { e.preventDefault(); if (!e.repeat) tap(); }
  };
  const tap = () => { if (ctx.now() >= ctx.t0) drop(); };
  addEventListener("keydown", onKey);
  renderer.domElement.addEventListener("pointerdown", tap);

  const resize = () => {
    const w = el.clientWidth || 1, h = el.clientHeight || 1, v = 7;
    renderer.setSize(w, h, false);
    Object.assign(camera, { left: (-v * w) / h, right: (v * w) / h, top: v, bottom: -v });
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  resize();
  bg();

  let raf = 0, last = performance.now(), acc = 0, lastCount = "", botSent = false;
  const STEP = 1 / 120;
  function update(dt, playing) {
    time += dt;
    rest -= dt;
    if (cur && !dead && !over) {
      phase += dt * speedAt(floors()); // tezlik qavat sayin asta oshadi
      slide(cur, phase);
      curMesh.position.set(cur.x, tower.length * H, cur.z);
    }
    if (bot) botStep(dt, playing && !over);
    const amp = Math.min(0.012, floors() * 0.0003) * Math.min(1, 40 / (floors() || 1)); // baland minorada ham tepasi bir xil tebranadi
    towerG.rotation.z = Math.sin(time * 1.3) * amp;
    towerG.rotation.x = Math.cos(time * 1.1) * amp * 0.7;
    for (let i = crumbleQ.length - 1; i >= 0; i--) {
      const q = crumbleQ[i];
      if (time < q.at) continue;
      const wp = q.m.getWorldPosition(new THREE.Vector3());
      towerG.remove(q.m);
      q.m.position.copy(wp);
      scene.add(q.m);
      const a = Math.random() * 6.28, sp = 1 + Math.random() * 3;
      debris.push({ m: q.m, vy: Math.random() * 3, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, rx: (Math.random() - 0.5) * 6, rz: (Math.random() - 0.5) * 6, life: 4 });
      if (i % 4 === 0) burst(wp.x, wp.y, wp.z, 3, 0x9a948b, 1.5, 0.18);
      crumbleQ.splice(i, 1);
    }
    for (const d of debris) {
      d.vy -= 18 * dt;
      d.m.position.x += d.vx * dt;
      d.m.position.z += d.vz * dt;
      d.m.position.y += d.vy * dt;
      d.m.rotation.x += d.rx * dt;
      d.m.rotation.z += d.rz * dt;
      d.life -= dt;
    }
    for (let i = debris.length - 1; i >= 0; i--) if (debris[i].life < 0) { scene.remove(debris[i].m); debris.splice(i, 1); }
    for (const s of sparks) {
      s.t += dt;
      s.vy -= 6 * dt;
      s.m.position.x += s.vx * dt;
      s.m.position.y += s.vy * dt;
      s.m.position.z += s.vz * dt;
      s.m.material.opacity = Math.max(0, 1 - s.t / s.life);
    }
    for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].t > sparks[i].life) { scene.remove(sparks[i].m); sparks.splice(i, 1); }
    for (const r of rings) {
      r.t += dt;
      const k = 0.75 + r.t * 1.4;
      r.m.scale.set(r.w * k, 1, r.d * k);
      r.m.material.opacity = Math.max(0, 0.9 - r.t * 1.8);
    }
    for (let i = rings.length - 1; i >= 0; i--) if (rings[i].t > 0.5) { towerG.remove(rings[i].m); rings.splice(i, 1); }
    bob = Math.max(0, bob - dt * 4);
    shake = Math.max(0, shake - dt);
    camY += (tower.length * H - camY) * Math.min(1, dt * 3);
    // tugatgach kamera raqib minorasiga silliq o'tadi va u bilan birga ko'tariladi
    watch += ((done && !over ? 1 : 0) - watch) * Math.min(1, dt * 2);
    const oy = (opp.f + 1) * H;
    focus.set(OFF.x * watch, camY + (oy - camY) * watch, OFF.z * watch);
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    acc += Math.min(0.1, (t - last) / 1000);
    last = t;
    const now = ctx.now(), left = ctx.t0 - now;
    if (left <= 0 && !cur && !dead && rest <= 0) spawn();
    while (acc >= STEP) { update(STEP, left <= 0 && now - ctx.t0 < LEN); acc -= STEP; }
    const gp = !bot && oppRt && ghost.at(now, 1 / 60);
    if (gp) { // qavatlar va suzayotgan blok yozib olingan yo'l bo'yicha: blok tushgan payt minora ham o'sadi
      const f = Math.min(gp[0], oppRt.f), base = oppRt.f + 1 - oppRt.b.length, b = oppRt.b.slice(0, Math.max(1, f + 1 - base)), top = b.at(-1);
      const end = oppRt.dead && f === oppRt.f && gp[3] === 1;
      applyOpp({ f, dead: end, b, m: end ? null : [gp[1], gp[2], top[2], top[3]] });
    }
    if (bot) {
      applyOpp(botRt());
      if (!botSent && now - ctx.t0 >= LEN) { botSent = true; ctx.finishBot?.(bot.tower.length - 1); }
    }

    if (now - ctx.t0 >= LEN && !done) {
      done = dead = true;
      if (cur) towerG.remove(curMesh);
      cur = null;
      ctx.finish(floors());
      sfx("horn");
    }
    if (done && !over && !sentTimeout && !ctx.bot && now > ctx.t0 + LEN + 25) { sentTimeout = true; ctx.timeout(); }

    const sh = shake * 0.25;
    const y = focus.y - 2 - Math.sin(bob * Math.PI) * 0.12 + (Math.random() - 0.5) * sh;
    camera.position.set(focus.x + 10 + (Math.random() - 0.5) * sh, y + 10, focus.z + 10);
    camera.lookAt(focus.x, y, focus.z);
    sun.position.set(focus.x + 6, y + 12, focus.z + 4);
    sun.target.position.set(focus.x, y, focus.z);
    renderer.render(scene, camera);

    const f = floors(), who = ctx.coop ? "Sherik" : "Raqib";
    tl.textContent = `🧱 ${f} qavat${st.combo >= 2 ? `  ✨×${st.combo}` : ""}`;
    tr.textContent = ctx.coop ? `Jami: ${f + opp.f} / ${ctx.target}` : `Siz: ${f} · ${who}: ${opp.f}${opp.dead ? " ✓" : ""}`;
    const top = Math.max(20, f, opp.f);
    bars[0].style.height = `${(f / top) * 100}%`;
    bars[1].style.height = `${(opp.f / top) * 100}%`;
    bottom.textContent = done && !over ? `👀 ${ctx.coop ? "Sherigingizni" : "Raqibni"} kuzatyapsiz · Siz: ${f} qavat · Natijani kutamiz...` : left < 0 && left > -4 && f === 0 ? "Bosing — blokni tushiring" : `⏱ ${clock(Math.max(0, Math.ceil(LEN + Math.min(0, left))))}`;
    bottom.style.display = bottom.textContent ? "" : "none";
    const count = over ? "" : left > 3 ? "Tayyorlaning..." : left > 0 ? String(Math.ceil(left)) : left > -1 ? "GO!" : "";
    if (count !== lastCount) {
      if (/^[123]$/.test(count)) sfx("beep");
      if (count === "GO!") sfx("go");
      center.textContent = count;
      center.className = `center pop${count.length > 4 ? " small" : ""}`;
      center.style.whiteSpace = "pre-line";
      lastCount = count;
    }
  }
  raf = requestAnimationFrame(frame);

  return {
    fast: true,
    // b — oxirgi 40 blok [x,z,w,d], m — suzayotgan blok: raqib minorani ko'rib turishi uchun
    get pose() { return cur || dead ? [floors(), cur ? r2(cur.x) : 0, cur ? r2(cur.z) : 0, dead ? 1 : 0] : null; },
    get rt() { return { f: floors(), dead, b: tower.slice(-40).map(pack), m: cur && !dead ? pack(cur) : null }; },
    update(s) {
      over = s.over;
      if (ctx.bot) return; // mashqda raqib — mahalliy robot
      const r = s.rt?.[other];
      if (!r || !Array.isArray(r.b) || !r.b.length) return;
      oppRt = { f: r.f | 0, dead: !!r.dead, b: r.b };
      ghost.push(r.tr);
    },
    destroy() {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      ro.disconnect();
      renderer.dispose();
      el.innerHTML = "";
    },
  };
}
