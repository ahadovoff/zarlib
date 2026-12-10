import { getAllBooks, toSummary } from "@/lib/kitoblar"

/** GET /api/ai/kitoblar — AI javobidagi [[kitob-id]] belgilarini kartochkaga aylantirish uchun qisqa katalog (ochiq ma'lumot). */
export async function GET() {
  const books = (await getAllBooks()).map(toSummary)
  return Response.json(books, { headers: { "Cache-Control": "private, max-age=300" } })
}
