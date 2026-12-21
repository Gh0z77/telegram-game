// Vercel har deploy qilganda shu skriptni ishga tushiradi: botni saytga ulaydi (webhook, menyu tugmasi, buyruqlar).
import { createHash } from "node:crypto";

const token = process.env.BOT_TOKEN;
const host = process.env.SITE_URL?.replace(/^https?:\/\//, "") || process.env.VERCEL_PROJECT_PRODUCTION_URL;

// _store.py bilan bir xil qidiruv: Vercel nomga prefiks qo'shishi mumkin
const hasDb = Object.entries(process.env).some(([k, v]) => v && (/(KV_REST_API_URL|REDIS_REST_URL)$/.test(k) || (/(REDIS_URL|KV_URL)$/.test(k) && v.includes("upstash.io"))));
console.log(hasDb ? "setup: baza → OK" : "setup: ⚠️ BAZA ULANMAGAN — Storage → Upstash for Redis → Connect, keyin Redeploy. Bazasiz xonalar yo'qoladi!");

if (process.env.VERCEL_ENV !== "production") {
  console.log("setup: production emas — bot ulanmadi (preview deploy).");
} else if (!token || !host) {
  console.log("setup: BOT_TOKEN yoki sayt manzili yo'q — bot ulanmadi. README.md ga qarang.");
} else {
  const site = `https://${host}`;
  const tg = (method, body) =>
    fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then((r) => r.json());

  const steps = {
    setWebhook: {
      url: `${site}/api/bot`,
      secret_token: createHash("sha256").update(token).digest("hex").slice(0, 32),
      allowed_updates: ["message", "callback_query", "inline_query"],
      drop_pending_updates: true,
    },
    setChatMenuButton: { menu_button: { type: "web_app", text: "🎮 O'yinlar", web_app: { url: site } } },
    setMyCommands: {
      commands: [
        { command: "start", description: "👋 Boshlash" },
        { command: "play", description: "🎮 Bot o'yinlari" },
        { command: "top", description: "🏆 Reyting" },
      ],
    },
  };
  // sayt bot nomini bilsin: taklif havolasi t.me/<bot>?start=r<xona> — do'st Telegram akkaunti bilan kiradi
  const me = await tg("getMe", {});
  if (me.ok) {
    const { writeFileSync } = await import("node:fs");
    // app: BotFather'da "Main Mini App" yoqilgan — taklif havolasi (?startapp=) o'yinni darrov ochadi, /start'siz
    const app = !!me.result.has_main_web_app;
    writeFileSync("public/config.json", JSON.stringify({ bot: me.result.username, app }));
    console.log("setup: bot →", me.result.username);
    console.log(app ? "setup: Main Mini App → OK (havola o'yinni darrov ochadi)"
      : "setup: Main Mini App yoqilmagan — taklif havolasi avval botni ochadi. README: «Havola o'yinni darrov ochsin»");
  }
  for (const [method, body] of Object.entries(steps)) {
    const r = await tg(method, body);
    console.log(`setup: ${method} →`, r.ok ? "OK" : r.description);
  }
}
