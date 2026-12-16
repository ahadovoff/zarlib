// Xat yuborish (faqat serverda).
//   MAIL_PROVIDER=gmail — Gmail SMTP orqali (GMAIL_USER + GMAIL_APP_PASSWORD; kuniga ~500 xatgacha);
//   aks holda — Resend (RESEND_API_KEY). Kalitlar faqat process.env dan olinadi, logga chiqmaydi.
// Hech biri sozlanmagan bo'lsa: dev rejimda xat yuborilmaydi (kod terminalga chiqadi), production'da xato.

import nodemailer, { type Transporter } from "nodemailer"
import { Resend } from "resend"

import { CODE_TTL_MS } from "@/lib/auth"
import { saytManzili } from "@/lib/sayt"

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)

/** Logda pochtani to'liq ko'rsatmaslik uchun: ali@gmail.com -> a***@gmail.com */
const maskEmail = (email: string) => email.replace(/^(.).*(@.*)$/, "$1***$2")

const wrap = (inner: string) => {
  const sayt = saytManzili()
  const saytNomi = sayt.replace(/^https?:\/\//, "")
  return `<div style="background:#f3efe6;padding:24px 12px">
<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:460px;margin:auto;padding:28px;background:#0b1a33;color:#ece6d6;border-radius:14px;line-height:1.5">
  <p style="margin:0 0 20px;font-family:Georgia,serif;font-size:22px;font-weight:700;letter-spacing:3px">ZAR<span style="color:#d4a24c">LIB</span></p>
  ${inner}
  <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #23365a;color:#9aa5bd;font-size:12px">ZARLIB — o'zbek adabiyoti onlayn kutubxonasi<br><a href="${escapeHtml(sayt)}" style="color:#d4a24c;text-decoration:none">${escapeHtml(saytNomi)}</a></p>
</div>
</div>`
}

/** 6 xonali kod — katta, aniq, nusxalash oson */
const kodBloki = (code: string) =>
  `<p style="margin:0 0 16px;padding:16px 8px;background:#12264a;border:1px solid #d4a24c;border-radius:10px;text-align:center;font-family:'SFMono-Regular',Consolas,monospace;font-size:38px;font-weight:700;letter-spacing:12px;color:#f1c56b">${code}</p>`

type Mail = { to: string; subject: string; text: string; html: string; kind: string; devHint?: string }

type Provayder = "gmail" | "resend"

/** Email yuborish xizmati: Gmail yoki Resend (sozlamalarga qarab) */
function provayder(): Provayder | null {
  if (process.env.MAIL_PROVIDER?.trim().toLowerCase() === "gmail") {
    return process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim() ? "gmail" : null
  }
  return process.env.RESEND_API_KEY?.trim() ? "resend" : null
}

const store = globalThis as unknown as { zarlibGmail?: Transporter }

/** Gmail orqali yuboruvchi (bir marta yaratiladi) */
function gmail(): Transporter {
  store.zarlibGmail ??= nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: process.env.GMAIL_USER!.trim(),
      // Ilova paroli Google'da "abcd efgh ijkl mnop" ko'rinishida beriladi — bo'shliqlarsiz ishlatamiz
      pass: process.env.GMAIL_APP_PASSWORD!.replace(/\s+/g, ""),
    },
  })
  return store.zarlibGmail
}

/** Xatni tanlangan xizmat orqali yuboradi */
async function send(mail: Mail) {
  const p = provayder()
  if (!p) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[zarlib] Pochta sozlanmagan — "${mail.kind}" xati yuborilmadi (${maskEmail(mail.to)}). ${mail.devHint ?? ""}`)
      return
    }
    throw new Error("Pochta sozlanmagan (MAIL_PROVIDER/GMAIL_* yoki RESEND_API_KEY)")
  }
  const started = Date.now()

  if (p === "gmail") {
    try {
      const info = await gmail().sendMail({
        from: { name: "ZARLIB", address: process.env.GMAIL_USER!.trim() },
        to: mail.to,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      })
      console.info(`[zarlib] Gmail: "${mail.kind}" xati yuborildi → ${maskEmail(mail.to)}, ${Date.now() - started} ms (${info.messageId ? "id bor" : "id yo'q"})`)
    } catch (err) {
      // Xato matnida parol bo'lmaydi, lekin baribir faqat kod va qisqa xabarni yozamiz
      const e = err as { code?: string; responseCode?: number; message?: string }
      console.error(`[zarlib] Gmail xatosi ("${mail.kind}", ${maskEmail(mail.to)}): ${e.code ?? ""} ${e.responseCode ?? ""} ${(e.message ?? "").slice(0, 160)}`)
      throw new Error("Gmail orqali xat yuborib bo'lmadi")
    }
    return
  }

  const from = process.env.RESEND_FROM || "ZARLIB <onboarding@resend.dev>"
  const { data, error } = await new Resend(process.env.RESEND_API_KEY!.trim()).emails.send({
    from,
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
  })
  if (error) {
    console.error(`[zarlib] Resend xatosi ("${mail.kind}", ${maskEmail(mail.to)}): ${error.name} — ${error.message}`)
    throw new Error(`Resend xatosi: ${error.message}`)
  }
  console.info(`[zarlib] Resend: "${mail.kind}" xati qabul qilindi → ${maskEmail(mail.to)}, id=${data?.id}, ${Date.now() - started} ms`)
}

/** Xat matni tanlangan tilda (t — lib/til tarjimoni; berilmasa o'zbekcha lotin) */
type Tarjimon = (matn: string, oz?: Record<string, string | number>) => string
const ozbekcha: Tarjimon = (m, oz) => (oz ? m.replace(/\{(\w+)\}/g, (b, k: string) => (k in oz ? String(oz[k]) : b)) : m)

/** Kirish uchun 6 xonali tasdiqlash kodi */
export async function sendLoginCode(to: string, name: string, code: string, t: Tarjimon = ozbekcha) {
  const minutes = CODE_TTL_MS / 60_000
  const salom = t("Salom, {ism}!", { ism: name })
  const sarlavha = t("ZARLIB ga kirish kodingiz:")
  const muddat = t("Kod {n} daqiqa amal qiladi.", { n: minutes })
  const ogoh = t("Agar siz kirmoqchi bo'lmagan bo'lsangiz, bu xatni e'tiborsiz qoldiring va parolingizni almashtiring.")
  await send({
    kind: "kirish kodi",
    to,
    subject: `ZARLIB: ${t("kirish kodi")} ${code}`,
    devHint: `Kod: ${code}`,
    text: `${salom}\n\n${sarlavha} ${code}\n${muddat}\n\n${ogoh}`,
    html: wrap(`<p style="margin:0 0 16px">${escapeHtml(salom)}</p>
  <p style="margin:0 0 8px">${escapeHtml(sarlavha)}</p>
  ${kodBloki(code)}
  <p style="margin:0 0 16px;color:#9aa5bd">${escapeHtml(muddat)}</p>
  <p style="margin:0;color:#9aa5bd;font-size:13px">${escapeHtml(ogoh)}</p>`),
  })
}

/** Parolni tiklash uchun 6 xonali kod */
export async function sendResetCode(to: string, name: string, code: string, t: Tarjimon = ozbekcha) {
  const minutes = CODE_TTL_MS / 60_000
  const salom = t("Salom, {ism}!", { ism: name })
  const sarlavha = t("ZARLIB da parolingizni tiklash kodi:")
  const muddat = t("Kod {n} daqiqa amal qiladi.", { n: minutes })
  const ogoh = t("Agar parolni tiklashni siz so'ramagan bo'lsangiz, bu xatni e'tiborsiz qoldiring — parolingiz o'zgarmaydi.")
  await send({
    kind: "parolni tiklash kodi",
    to,
    subject: `ZARLIB: ${t("parolni tiklash kodi")} ${code}`,
    devHint: `Kod: ${code}`,
    text: `${salom}\n\n${sarlavha} ${code}\n${muddat}\n\n${ogoh}`,
    html: wrap(`<p style="margin:0 0 16px">${escapeHtml(salom)}</p>
  <p style="margin:0 0 8px">${escapeHtml(sarlavha)}</p>
  ${kodBloki(code)}
  <p style="margin:0 0 16px;color:#9aa5bd">${escapeHtml(muddat)}</p>
  <p style="margin:0;color:#9aa5bd;font-size:13px">${escapeHtml(ogoh)}</p>`),
  })
}

/**
 * Kimdir mavjud pochta bilan qayta ro'yxatdan o'tmoqchi bo'lsa — ekranda buni aytmaymiz
 * (pochta ro'yxatda borligi oshkor bo'lmasin), faqat pochta egasiga xabar yuboramiz.
 */
export async function sendAccountExistsNotice(to: string) {
  await send({
    kind: "hisob allaqachon bor",
    to,
    subject: "ZARLIB: hisobingiz allaqachon mavjud",
    text: "Salom!\n\nKimdir (ehtimol, siz) shu pochta bilan ZARLIB da ro'yxatdan o'tmoqchi bo'ldi. Bu pochta bilan hisob allaqachon ochilgan — eski parolingiz bilan kiring.\n\nAgar bu siz bo'lmasangiz, xatni e'tiborsiz qoldiring.",
    html: wrap(`<p style="margin:0 0 12px">Salom!</p>
  <p style="margin:0 0 12px">Kimdir (ehtimol, siz) shu pochta bilan ZARLIB da ro'yxatdan o'tmoqchi bo'ldi. Bu pochta bilan hisob <b>allaqachon ochilgan</b> — eski parolingiz bilan kiring.</p>
  <p style="margin:0;color:#9aa5bd;font-size:13px">Agar bu siz bo'lmasangiz, xatni e'tiborsiz qoldiring.</p>`),
  })
}
