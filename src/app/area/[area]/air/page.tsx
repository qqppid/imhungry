import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Week } from "@/components/Week";
import { airScript, ON_AIR } from "@/lib/air";
import { AREA_BY_SLUG, areaName } from "@/lib/areas";
import { seoulToday } from "@/lib/plan";
import { loadArea, plainWeek } from "@/lib/server/weeks";
import { pageMeta } from "@/lib/site";

type Props = { params: Promise<{ area: string }> };
export const revalidate = 3600;
export const generateStaticParams = () => [];
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { area } = await params;
  if (!AREA_BY_SLUG.has(area)) return {};
  const { cells } = await plainWeek(area), lines = airScript(area, cells, seoulToday());
  return pageMeta(`/area/${area}/air`, `${areaName(area)} 점심 방송`, `사무실 모니터에 띄워 두면 평일 ${ON_AIR}에 종을 치고 그날 점심을 읽어 줘요. ${lines[1].text}`, { image: null });
}
/** 구내식당 스피커처럼 오늘 점심을 읽어 주는 화면. 식단은 동네 식단표와 같고, 바꾼 메뉴도 그대로 나온다. */
export default async function Page({ params }: Props) {
  const { area } = await params;
  if (!AREA_BY_SLUG.has(area)) notFound();
  const { board, brands } = await loadArea(area);
  return <Week key={area} area={area} board={board} brands={brands} today={seoulToday()} room="air" />;
}
