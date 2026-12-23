import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Week } from "@/components/Week";
import { AREA_BY_SLUG, areaName } from "@/lib/areas";
import { TAX_FREE, lasts, manwon, monthName, payMonth, workdays } from "@/lib/pay";
import { dayText, seoulToday, won } from "@/lib/plan";
import { loadFound } from "@/lib/server/boards";
import { loadArea } from "@/lib/server/weeks";
import { pageMeta } from "@/lib/site";

type Props = { params: Promise<{ area: string }> };
export const revalidate = 3600;
export const generateStaticParams = () => [];
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { area } = await params;
  if (!AREA_BY_SLUG.has(area)) return {};
  const name = areaName(area), price = (await loadFound())?.prices.find((p) => p.area === area), month = payMonth(seoulToday()), days = workdays(month), l = price && lasts(TAX_FREE, price.mid, days);
  return pageMeta(`/area/${area}/pay`, `${name} 식대 달력, ${manwon(TAX_FREE)}이면 ${l?.last && !l.full ? `${dayText(l.last)}까지` : "며칠일까"}`,
    l ? `AI가 맛집으로 말한 ${name} 점심은 한 끼 ${won(price.mid)}. 한 달 식대 ${manwon(TAX_FREE)}이면 ${monthName(month)} 평일 ${days.length}일 가운데 ${l.times}번 먹어요. 회사에 낼 식대 조정 건의서까지 써 드려요.` : `${name} 점심값으로 한 달 식대가 며칠까지 가는지 셈해요.`, { image: null });
}
/** 한 달 식대가 며칠까지 가는지 보여 주는 달력. 식단은 동네 식단표와 같고, 바꾼 메뉴도 그대로 셈한다. */
export default async function Page({ params }: Props) {
  const { area } = await params;
  if (!AREA_BY_SLUG.has(area)) notFound();
  const [{ board, brands }, found] = await Promise.all([loadArea(area), loadFound()]), p = found?.prices.find((x) => x.area === area);
  return <Week key={area} area={area} board={board} brands={brands} today={seoulToday()} price={p ? { mid: p.mid, n: p.n } : null} ends={found?.prices.map(({ area: a, mid }) => ({ area: a, mid }))} room="pay" />;
}
