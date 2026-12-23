import { AREA_BY_SLUG, FIRST_AREA, areaName } from "@/lib/areas";
import { TAX_FREE, lasts, manwon, monthName, payMonth, workdays } from "@/lib/pay";
import { dayText, seoulToday, won } from "@/lib/plan";
import { loadFound } from "@/lib/server/boards";
import { drainImage, payImage } from "@/lib/server/og";

export { size } from "@/lib/server/og";
export const alt = "한 달 식대가 며칠까지 가는지 식권으로 그린 달력";
export const contentType = "image/png";
export const revalidate = 3600;
export const generateStaticParams = () => [];
export default async function Image({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params, slug = AREA_BY_SLUG.has(area) ? area : FIRST_AREA, prices = (await loadFound())?.prices ?? [], price = prices.find((p) => p.area === slug)?.mid, today = seoulToday(), month = payMonth(today), m = monthName(month);
  if (!price) return drainImage({ month, pay: TAX_FREE, prices, note: `한 달 식대 ${manwon(TAX_FREE)}이 동네마다 며칠까지 갈까` });
  const l = lasts(TAX_FREE, price, workdays(month)), title = l.full ? `${m} 끝까지 먹어요` : l.last ? `${dayText(l.last)}에 ${l.last < today ? "바닥났어요" : "바닥나요"}` : "한 끼도 안 돼요";
  return payImage({ town: areaName(slug), title, note: `한 달 식대 ${manwon(TAX_FREE)}, AI가 말한 한 끼 ${won(price)}`, month, pay: TAX_FREE, price });
}
