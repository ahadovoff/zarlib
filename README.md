# ZARLIB — o‘zbek adabiyoti onlayn kutubxonasi

**“Zar”** — oltin, **“lib”** — kutubxona. Zar kabi qimmatli kitoblar bir joyda: bepul va hamma uchun.

🌐 **Sayt:** https://zarlib-95m2.vercel.app
📖 **Ochiq API qo‘llanmasi:** https://zarlib-95m2.vercel.app/api-hujjat

Muallif: **Asilbek Ahadov**, DI-314 guruhi, 2026

---

## Loyiha haqida

ZARLIB — o‘zbek adabiyotining mualliflik huquqi muddati tugagan asarlarini bitta zamonaviy onlayn kutubxonaga jamlaydi. Saytda kitobni o‘qish, tinglash, matn ichidan qidirish va sun’iy intellekt yordamida tahlil qilish mumkin.

- **107 ta kitob** to‘liq matni bilan: 76 ta o‘zbek asari va 31 ta jahon klassikasi (ingliz va rus tillarida asl matn)
- **65 muallif**, **14 janr**
- Interfeys **3 tilda**: o‘zbek lotin, o‘zbek kirill, rus
- Matn manbalari: Vikimanba, Project Gutenberg, davlat raqamli kutubxonalari (har kitobda manba va litsenziya ko‘rsatilgan)

## Imkoniyatlar

| Bo‘lim | Nima qila oladi |
|---|---|
| O‘qish | Boblar bo‘yicha o‘qish, shrift / rang / qator oralig‘i sozlamalari, oxirgi o‘qilgan joyni eslab qolish |
| Tinglash | Ovozli o‘qish, ovoz va tezlikni tanlash |
| Qidiruv | Katalog filtrlari (janr, muallif, holat, til) va kitoblar matni ichidan to‘liq matnli qidiruv |
| Shaxsiy kutubxona | O‘qilmoqda / o‘qildi / rejada, yillik o‘qish maqsadi, xatcho‘p va iqtiboslar, baho va sharhlar |
| Tavsiyalar | O‘qish tarixi va baholarga qarab shaxsiy tavsiyalar |
| Sun’iy intellekt | Kitob tanlashga yordam, belgilangan so‘zni tushuntirish, bob bo‘yicha suhbat (mazmun, qahramonlar, voqealar, murakkab so‘zlar) |
| Ro‘yxatdan o‘tish | Email orqali tasdiqlash kodi, kirish, parolni tiklash |
| Admin panel | Kitob qo‘shish va tahrirlash, foydalanuvchilarni bloklash, sharhlar, statistika |
| Ochiq API | Boshqa dasturlar uchun kirishsiz JSON API (`/api/v1`) |
| Yuklab olish | Kitobni EPUB, PDF va TXT ko‘rinishida |

## Texnologiyalar

| Qism | Ishlatilgan |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| Dizayn | Tailwind CSS, shadcn/ui, lucide ikonkalar, kunduzgi/tungi rejim, Canvas jonli fon, SVG muqovalar |
| Backend | Next.js API yo‘llari va server amallari, proxy (kirish va til tekshiruvi), email (Gmail / Resend) |
| Baza | Turso (libSQL, SQLite’ga mos) — 14 jadval; kitob matnlari JSON fayllarda |
| Sun’iy intellekt | Anthropic Claude (javob oqimi, matndan parcha tanlash — RAG, kunlik limit, kesh) |
| Server | Vercel (GitHub’ga push qilinganda avtomatik joylanadi) |

## Papkalar tuzilishi

```
app/                 sahifalar va API
  [til]/(sayt)/      saytning sahifalari: bosh sahifa, katalog, kitob, mening kutubxonam, api-hujjat ...
  [til]/oqish/[id]/  o‘qish oynasi: ovozli o‘qish, xatcho‘plar, AI suhbat
  [til]/admin/       admin panel
  api/               server API yo‘llari (auth, ai, belgilar, v1 — ochiq API)
components/          umumiy komponentlar (menyu, kitob kartochkasi, jonli fon, ui/ ...)
lib/                 mantiq: baza (db.ts, schema.ts), kirish (auth.ts), AI (ai.ts), tavsiya (tavsiya.ts) ...
content/kitoblar/    kitob matnlari (JSON)
public/              muqovalar, fon rasmi, video, QR kodlar
scripts/             yordamchi skriptlar (muqova chizish, bazaga ko‘chirish, QR kod)
proxy.ts             har so‘rovdan oldingi tekshiruv: til, kirish, admin
```

Har bir funksiya ustida uning vazifasi o‘zbekcha izoh bilan yozilgan.

## Baza jadvallari

`users`, `sessions`, `login_codes`, `password_resets`, `kitoblar`, `saved_books`, `reading_progress`, `sharhlar`, `belgilar`, `oqish_maqsad`, `ai_usage`, `ai_kesh`, `rate_limits`, `kitob_urug` — tuzilishi: [`lib/schema.ts`](lib/schema.ts). Jadvallar baza birinchi marta ulanganda avtomatik yaratiladi.

## Xavfsizlik

- Parollar ochiq saqlanmaydi — faqat **bcrypt** xeshi
- Sessiya: cookie’da tasodifiy token (`httpOnly`), bazada uning SHA-256 xeshi
- Ko‘p noto‘g‘ri urinishlar vaqtincha bloklanadi; AI uchun kunlik limit
- Baza va AI kalitlari faqat serverdagi sozlamalarda — kodda va GitHub’da yo‘q

## Ochiq API

Kirish talab qilinmaydi, javob — JSON, istalgan saytdan chaqirish mumkin (CORS).

| Yo‘l | Javob |
|---|---|
| `GET /api/v1/kitoblar?q=&janr=&muallif=&til=&sahifa=&soni=` | kitoblar ro‘yxati |
| `GET /api/v1/kitoblar/{id}` | bitta kitob va boblar ro‘yxati |
| `GET /api/v1/kitoblar/{id}/boblar/{raqam}` | bob matni |
| `GET /api/v1/mualliflar` | mualliflar |
| `GET /api/v1/janrlar` | janrlar |

```js
const data = await fetch("https://zarlib-95m2.vercel.app/api/v1/kitoblar?q=qodiriy").then((r) => r.json())
console.log(data.kitoblar.map((k) => k.nomi))
```

## Kompyuterda ishga tushirish

Node.js 20+ kerak.

```bash
npm install
cp .env.example .env.local   # sozlamalarni to‘ldiring (baza, email, AI kalitlari — ixtiyoriy)
npm run dev                  # http://localhost:3000
```

Baza sozlanmasa, kompyuterda mahalliy fayl (`data/kutubxona.db`) avtomatik yaratiladi. AI kaliti bo‘lmasa, AI tugmalari ko‘rinmaydi — qolgan hammasi ishlaydi.

```bash
npm run build && npm start   # tayyor (production) versiya
```
