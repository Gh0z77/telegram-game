// Yashirin Chrome'ni boshqarish (sinov va video yozish uchun). Vaqt sun'iy: har kadr aniq bir xil oraliqda olinadi.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, rmSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BIN = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome"].find((p) => p && existsSync(p));

const CDN = join(tmpdir(), "clips-cdn"); // three.js va shriftlar internetdan bir marta olinadi
mkdirSync(CDN, { recursive: true });
async function get({ url, method, headers, postData }) {
  const file = url.startsWith("https:") && join(CDN, createHash("sha1").update(url).digest("hex"));
  if (file && existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const r = await fetch(url.replace("//localhost:", "//127.0.0.1:"), { method, body: postData, headers: { "user-agent": headers["User-Agent"] || "", "content-type": headers["Content-Type"] || "text/plain" }, signal: AbortSignal.timeout(15000) });
  const out = { responseCode: r.status, responseHeaders: [{ name: "content-type", value: r.headers.get("content-type") || "text/plain" }, { name: "access-control-allow-origin", value: "*" }], body: Buffer.from(await r.arrayBuffer()).toString("base64") };
  if (file && r.ok) writeFileSync(file, JSON.stringify(out));
  return out;
}

export async function chrome() {
  const dir = mkdtempSync(join(tmpdir(), "clips-"));
  const proc = spawn(BIN, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--no-first-run", "--mute-audio", "--hide-scrollbars", "--autoplay-policy=no-user-gesture-required", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const url = await new Promise((ok, no) => {
    let s = "";
    proc.stderr.on("data", (d) => { const m = (s += d).match(/ws:\/\/\S+/); if (m) ok(m[0]); });
    proc.on("exit", () => no(new Error("Chrome ochilmadi")));
  });
  const ws = new WebSocket(url);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const wait = new Map(), subs = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) { const [ok, no] = wait.get(m.id); wait.delete(m.id); m.error ? no(new Error(`${m.error.message} (${JSON.stringify(m.error)})`)) : ok(m.result); } else for (const f of [...subs]) f(m);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++id, [ok, (e) => no(Object.assign(e, { message: `${method}: ${e.message}` }))]); ws.send(JSON.stringify({ id, method, params, sessionId })); });

  return {
    /** Yangi oyna (har biri alohida "odam"). */
    async page(width, height, url = "http://localhost:8000/") {
      const { browserContextId } = await send("Target.createBrowserContext");
      const { targetId } = await send("Target.createTarget", { url: "about:blank", width, height, browserContextId });
      const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
      const s = (m, p) => send(m, p, sessionId), errors = [];
      const once = (method) => new Promise((ok) => { const f = (m) => { if (m.method === method && m.sessionId === sessionId) { subs.splice(subs.indexOf(f), 1); ok(m.params); } }; subs.push(f); });
      subs.push((m) => {
        if (m.sessionId !== sessionId) return;
        if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
        if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
      });
      await s("Page.enable"); await s("Runtime.enable");
      await s("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      // Sahifaning so'rovlarini Node olib beradi: ba'zi Windows himoya dasturlari Chrome ulanishlarining bir qismini rad etadi va sinov osilib qoladi
      subs.push(async ({ sessionId: id, method, params }) => {
        if (id !== sessionId || method !== "Fetch.requestPaused") return;
        const { requestId, request: q } = params;
        const r = await get(q).catch(() => get(q)).catch(() => get(q)).catch(() => null);
        await (r ? s("Fetch.fulfillRequest", { requestId, ...r }) : s("Fetch.failRequest", { requestId, errorReason: "Failed" })).catch(() => {}); // sahifa yopilgan bo'lishi mumkin
      });
      await s("Fetch.enable", { patterns: [{ urlPattern: "http*" }] });
      const loaded = once("Page.loadEventFired");
      await s("Page.navigate", { url });
      await loaded;
      return {
        errors, s,
        on: (method, f) => subs.push((m) => m.sessionId === sessionId && m.method === method && f(m.params)),
        async eval(code) {
          const r = await s("Runtime.evaluate", { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true });
          if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
          return r.result.value;
        },
        /** Sun'iy vaqtni ms ga suradi (tarmoq so'rovi ketayotganda to'xtab turadi). */
        async tick(ms) { const p = once("Emulation.virtualTimeBudgetExpired"); await s("Emulation.setVirtualTimePolicy", { policy: "pauseIfNetworkFetchesPending", budget: ms }); await p; },
        async shot(quality = 92) {
          for (let n = 0; ; n++) {
            try { return Buffer.from((await s("Page.captureScreenshot", { format: "jpeg", quality })).data, "base64"); } catch (e) { if (n > 5) throw e; await new Promise((r) => setTimeout(r, 200)); } // videokarta band bo'lishi mumkin
          }
        },
        mouse: (type, x, y) => s("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 }),
      };
    },
    async close() { send("Browser.close").catch(() => {}); const t = setTimeout(() => proc.kill(), 3000); await new Promise((r) => (proc.exitCode !== null ? r() : proc.once("exit", r))); clearTimeout(t); ws.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); },
  };
}
