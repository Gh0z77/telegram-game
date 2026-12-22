# 🎮 O'yinlar Markazi — sayt + Telegram bot (Vercel)

Bitta loyiha: Vercel'ga deploy qilsangiz, **sayt ham, Telegram bot ham** birga ishga tushadi.

**15 ta o'yin, har biri ikki xil — ⚔️ raqib bo'lib yoki 🤝 sherik bo'lib (jami 30 ta). Hammasida chat bor 💬.**

| O'yin | ⚔️ Raqib bo'lib | 🤝 Sherik bo'lib |
|---|---|---|
| 🏎️ 3D Poyga | kim tez 3 aylana | 🚓 ikkalangiz ham «oltin vaqt»dan tez |
| 💥 3D Tanklar | bir-biringizni otasiz | 🪖 birga dushman tanklari to'lqinlariga qarshi |
| 🧱 3D Minora | kim baland | 🏗️ jami 50 qavat |
| 🏃 Parkur poyga (2D) | kim uzoq | 🧗 jami 400 m |
| 🚀 Kosmik jang (2D) | kim ko'p ochko | 🛸 jami 400 ochko |
| 🏰 Baza mudofaasi (2D) | raqibga dushman yuborasiz | 🛡️ bir-biringizga oltin, ta'mir |
| ❌ X-O, 🔴 To'rtlik, 🔥 Gugurt | bir-biringizga qarshi | 🤖 navbat bilan, birga robotga qarshi |
| ✊ Tosh-qaychi, 🎲 Zar | bir-biringizga qarshi | 🦾 🎰 jamoa robotga qarshi |
| 🧠 Viktorina, ➕ Matematika | kim tez topadi | 🎓 🧮 birga, 3 ta jon bilan |
| ⚔️ Jang | duel | 🐉 birga Ajdarga qarshi |
| 🃏 Juftlik | kim ko'p juft | 🧩 birga, cheklangan urinishda |

Jonli o'yinlarda (3D/2D) siz tugatib, natija kutayotganda **raqibingiz yoki sherigingizni kuzatib turasiz**: kamera uning mashinasi, tanki, minorasi yoki bazasiga o'tadi.

**🤖 Kompyuter bilan:** o'yin oynasida "Kompyuter bilan"ni tanlasangiz, do'st kutmasdan robotga qarshi yoki robot bilan bir jamoada o'ynaysiz (6 ta 3D/2D o'yinda). Bu mashq rejimi: natijasi reytingga yozilmaydi.

**🔊 Ovozlar:** portlash, o'q, dvigatel, tanga va boshqa ovozlar kodning o'zida yasaladi (fayl yuklanmaydi). Ovozni o'yin oynasining tepasidagi 🔈 tugmasi bilan o'chirasiz.

**Botda:** 9 ta oddiy o'yin (ikki xili bilan) to'g'ridan-to'g'ri chatda (inline rejim va guruhlar), 🏆 reyting va saytni ochadigan «🎮 O'yinlar» tugmasi.

## Deploy (bir marta, ~10 daqiqa)

**1. Bot yarating.** Telegram'da **@BotFather** → `/newbot` → **token**ni oling.
So'ng `/setinline` → botingizni tanlang → `O'yin tanlang...` deb yozing (do'st bilan chatda o'ynash uchun).

**2. Kodni Vercel'ga yuklang.** Bu papkani GitHub'ga yuklang, keyin [vercel.com/new](https://vercel.com/new) → repozitoriyni tanlang → **Deploy**.
*(Framework: Other. Boshqa sozlama shart emas: `vercel.json` hammasini aytib turibdi.)*

**3. Ombor qo'shing (bepul).** Vercel'da loyihangiz → **Storage** → **Create Database** → **Upstash for Redis** → loyihaga ulang.
O'yinlar va chat shu yerda saqlanadi (Vercel funksiyalari har so'rovda yangidan ishga tushadi, xotirasi yo'q).
**Bu qadamsiz do'st bilan o'ynash ishlamaydi:** xonalar "topilmadi" bo'lib yo'qoladi. Tekshirish: `https://SAYTINGIZ/api/bot` ochilganda «🗄 Baza ulangan» chiqishi kerak.

**4. Tokenni qo'ying.** **Settings → Environment Variables** → nomi `BOT_TOKEN`, qiymati — BotFather bergan token.

**5. Qayta deploy qiling.** **Deployments** → oxirgisi → **⋯ → Redeploy**.
Build paytida `scripts/setup.mjs` botni saytga o'zi ulaydi. Build logida shuni ko'rasiz:
```
setup: bot → sizning_botingiz
setup: setWebhook → OK
setup: setChatMenuButton → OK
setup: setMyCommands → OK
```
Tayyor! Botga `/start` yozing. Botni sayt menyusidan ochsangiz, **Telegram akkauntingiz bilan** kirasiz: ism yozish shart emas, g'alabalar umumiy reytingga tushadi. Tekshirish: `https://SAYTINGIZ/api/bot` ochilsa «🤖 Bot ishlayapti» chiqadi.

**6. Havola o'yinni darrov ochsin (muhim).** Bu sozlamasiz do'stingiz taklif havolasini bossa, avval bot ochiladi va START bosishi kerak bo'ladi.
**@BotFather** → `/mybots` → botingiz → **Bot Settings** → **Configure Mini App** → **Enable Mini App** → saytingiz manzilini yuboring (`https://SAYTINGIZ.vercel.app`).
Keyin Vercel'da yana **Redeploy** qiling. Build logida `setup: Main Mini App → OK` chiqadi: endi havola o'yin xonasini to'g'ridan-to'g'ri ochadi.

**Tezlik uchun (ixtiyoriy).** Upstash bazasini yaratayotganda **Frankfurt (eu-central-1)** ni tanlang, Vercel'da esa **Settings → Functions → Function Region → Frankfurt (fra1)**. Ikkalasi bir joyda va O'zbekistonga yaqin bo'lsa, o'yin va bot sezilarli tezroq ishlaydi. Bittasini o'zgartirib, ikkinchisini boshqa joyda qoldirmang, aks holda sekinlashadi.

> O'z domeningiz bo'lsa, `SITE_URL` o'zgaruvchisiga yozing (masalan `https://games.uz`) va qayta deploy qiling.

## Qanday o'ynaladi
- **Sayt:** botdagi «🎮 O'yinlar» tugmasi orqali oching (yoki oddiy brauzerda ismingizni yozing) → o'yinni tanlang → «Telegram orqali yuborish». Do'stingizga `t.me/botingiz?start=r…` havola boradi: u bosishi bilan bot o'yinga kirish tugmasini beradi va do'stingiz ham Telegram akkaunti bilan kiradi.
- **Bot, do'st bilan:** do'stingiz chatida `@botingiz` deb yozing → o'yinni tanlang → ikkalangiz «✅ Qo'shilish».
- **Bot, guruhda:** botni guruhga qo'shing → `/play`.
- **Boshqaruv:**
  - poyga — strelkalar/WASD yoki ekrandagi tugmalar (telefonda gaz o'zi bosiladi), tormoz ■;
  - tanklar — strelkalar/WASD, Space — o'q (telefonda chapda joystik, o'ngda o'q tugmasi);
  - minora — Space yoki ekranga bosish; parkur — Space/↑ sakrash (ikki marta — qo'sh sakrash), ↓ tez tushish;
  - baza — bo'sh joyga bosib minora quring, minorani bosib kuchaytiring; pastdagi tugmalar — qal'ani kuchaytirish va raqibga dushman yuborish;
  - kosmik jang — kemani barmoq yoki sichqoncha bilan sudrang, o'q o'zi uziladi.

## Kompyuterda sinash
```powershell
py scripts/dev.py
```
→ http://localhost:8000 (Redis shart emas, xotirada ishlaydi). Ikki o'yinchini sinash uchun ikkinchi varaq oching: har bir varaq alohida o'yinchi.

Testlar:
```powershell
$env:PYTHONIOENCODING="utf-8"; py test_games.py; py test_bot.py; node test_net.mjs
```

## Fayllar
| Fayl | Nima qiladi |
|---|---|
| `api/_games.py` | Hamma o'yinlar mantiqi (bot va sayt bir xil kodni ishlatadi) |
| `api/bot.py` | Telegram webhook — `/api/bot` |
| `api/room.py` | Sayt API: xonalar, yurishlar, chat — `/api/room` |
| `api/_store.py` | Upstash Redis (kompyuterda — oddiy xotira) |
| `public/` | Sayt: `app.js` (lobbi, chat, Telegram kirish), `classic.js` (klassik o'yinlar taxtasi va animatsiyalari), `net.js` (raqibni silliq ko'rsatish), 3D: `race.js`, `tank.js`, `stack.js`; 2D: `base.js`, `runner.js`, `space.js`; `sfx.js` — ovozlar |
| `public/vendor/pixelfx/` | [pixelfx](https://github.com/patch-gg/pixelfx) effektlari (MIT litsenziya, `LICENSE` va `NOTICE.md` ichida) |
| `scripts/setup.mjs` | Deploy paytida botni ulaydi va bot nomini `public/config.json`ga yozadi (taklif havolalari uchun) |

## Bilish kerak
- **Bepul limitlar:** jonli o'yinlar (3D/2D o'yinlar) sekundiga ~6 marta serverga murojaat qiladi. Upstash'ning bepul limiti oyiga taxminan 100–150 ta jonli o'yinga yetadi, oddiy o'yinlar va chatga undan ancha ko'p. Ko'proq kerak bo'lsa, Upstash tarifini oshirasiz.
- **Kechikish:** raqibning mashinasi yoki kemasi ~0.2 soniya kechikib ko'rinadi (serverga so'rov orqali ishlaydi, WebSocket emas). Natijaga ta'sir qilmaydi: har kim o'z o'yinini o'zi hisoblaydi.
- **Halollik:** jonli o'yinlarda natijani brauzer yuboradi, ya'ni dasturchi odam natijani soxtalashtirishi mumkin. Do'stlar o'rtasida o'ynash uchun bu yetarli.
- **Reyting:** bot va saytdagi Telegram o'yinchilar bitta umumiy reytingda. Oddiy brauzerda ism bilan o'ynaganlar (mehmonlar) reytingga tushmaydi.
- **Telegram kirish xavfsizligi:** server Telegram yuborgan `initData` imzosini `BOT_TOKEN` bilan tekshiradi — birovning akkauntidan o'ynab bo'lmaydi.
