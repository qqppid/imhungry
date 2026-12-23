import { TAX_FREE, manwon, monthName, payMonth, runOut, workdays } from "@/lib/pay";
import { seoulToday } from "@/lib/plan";
import { loadFound } from "@/lib/server/boards";
import { drainImage } from "@/lib/server/og";

export { size } from "@/lib/server/og";
export const alt = "한 달 식대가 바닥나는 날마다 동네 이름을 꽂은 달력";
export const contentType = "image/png";
export const revalidate = 3600;
export default async function Image() {
  const prices = (await loadFound())?.prices ?? [], month = payMonth(seoulToday()), full = runOut(prices, TAX_FREE, workdays(month)).full.length;
  return drainImage({ month, pay: TAX_FREE, prices, note: prices.length ? `${manwon(TAX_FREE)}으로 ${monthName(month)}을 다 채우는 동네, ${prices.length}곳 가운데 ${full ? `${full}곳` : "0곳"}` : `한 달 식대 ${manwon(TAX_FREE)}이 며칠까지 갈까` });
}
