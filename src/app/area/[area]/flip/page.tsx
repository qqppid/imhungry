import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Week } from "@/components/Week";
import { AREA_BY_SLUG, areaName } from "@/lib/areas";
import { eul } from "@/lib/ko";
import { costText, seoulToday } from "@/lib/plan";
import { loadArea, plainWeek } from "@/lib/server/weeks";
import { pageMeta } from "@/lib/site";

type Props = { params: Promise<{ area: string }> };
export const revalidate = 3600;
export const generateStaticParams = () => [];
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { area } = await params;
  if (!AREA_BY_SLUG.has(area)) return {};
  const today = seoulToday(), { cells } = await plainWeek(area, today), p = cells.find((c) => c.pick && c.date >= today)?.pick;
  return pageMeta(`/area/${area}/flip`, `${areaName(area)} 밥상 엎기`,
    `${p ? `첫째 상에 ${[costText(p), eul(p.dish.name)].filter(Boolean).join(" ")} 차려 뒀어요. ` : ""}휴대폰을 탁자 가운데 눕혀 두고, 싫은 사람이 뒤집어 엎으세요. 세 번 다 엎으면 가장 많은 AI가 말한 집으로 가요.`, { image: null });
}
/** 휴대폰을 뒤집어 점심을 정하는 화면. 첫째 상은 동네 식단표의 그날 메뉴고, 바꾼 메뉴도 그대로 차린다. */
export default async function Page({ params }: Props) {
  const { area } = await params;
  if (!AREA_BY_SLUG.has(area)) notFound();
  const { board, brands } = await loadArea(area);
  return <Week key={area} area={area} board={board} brands={brands} today={seoulToday()} room="flip" />;
}
