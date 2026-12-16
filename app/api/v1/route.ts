import { apiJson, apiOptions } from "@/lib/api-v1"
import { saytManzili } from "@/lib/sayt"

/** GET /api/v1 — ochiq API haqida qisqa ma'lumot va barcha yo'llar ro'yxati */
export function GET() {
  const b = `${saytManzili()}/api/v1`
  return apiJson({
    nomi: "ZARLIB ochiq API",
    versiya: "1.0",
    tavsif: "O'zbek adabiyoti onlayn kutubxonasi ma'lumotlari. Kirish talab qilinmaydi, faqat o'qish (GET).",
    hujjat: `${saytManzili()}/api-hujjat`,
    yollar: {
      kitoblar: `${b}/kitoblar?q=&janr=&muallif=&til=uz|ru|en&sahifa=1&soni=20`,
      kitob: `${b}/kitoblar/{id}`,
      bob: `${b}/kitoblar/{id}/boblar/{raqam}`,
      mualliflar: `${b}/mualliflar`,
      janrlar: `${b}/janrlar`,
    },
  })
}

/** Brauzerning oldindan so'rovi (CORS) */
export const OPTIONS = apiOptions
