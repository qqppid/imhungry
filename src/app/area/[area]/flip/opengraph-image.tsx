import { AREA_BY_SLUG, FIRST_AREA, areaName } from "@/lib/areas";
import { seoulToday } from "@/lib/plan";
import { flipImage } from "@/lib/server/og";
import { plainWeek } from "@/lib/server/weeks";

export { size } from "@/lib/server/og";
export const alt = "둥근 밥상이 뒤집혀 다리가 위로 가고 그릇이 날아가는 그림";
export const contentType = "image/png";
export const revalidate = 3600;
/** 처음 찾을 때 그려 두고, 새 주 답변을 받으면 다시 그린다 */
export const generateStaticParams = () => [];
export default async function Image({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params, slug = AREA_BY_SLUG.has(area) ? area : FIRST_AREA, { cells } = await plainWeek(slug, seoulToday());
  return flipImage({ town: areaName(slug), menus: cells.flatMap((c) => c.menu?.id ?? []) });
}
