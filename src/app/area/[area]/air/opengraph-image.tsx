import { AREA_BY_SLUG, FIRST_AREA, areaName } from "@/lib/areas";
import { seoulToday } from "@/lib/plan";
import { airImage } from "@/lib/server/og";
import { plainWeek } from "@/lib/server/weeks";

export { size } from "@/lib/server/og";
export const alt = "벽에 건 모니터에 그날 점심과 방송 자막이 나온 그림";
export const contentType = "image/png";
export const revalidate = 3600;
/** 처음 찾을 때 그려 두고, 새 주 답변을 받으면 다시 그린다 */
export const generateStaticParams = () => [];
export default async function Image({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params, slug = AREA_BY_SLUG.has(area) ? area : FIRST_AREA, today = seoulToday(), { cells } = await plainWeek(slug, today);
  return airImage({ town: areaName(slug), cell: cells.find((c) => c.date === today) ?? cells[0] });
}
