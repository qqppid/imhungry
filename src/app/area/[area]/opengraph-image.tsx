import { AREA_BY_SLUG, FIRST_AREA, areaName } from "@/lib/areas";
import { weekText } from "@/lib/plan";
import { trayImage } from "@/lib/server/og";
import { plainWeek } from "@/lib/server/weeks";

export { size } from "@/lib/server/og";
export const alt = "이번 주 점심이 담긴 다섯 칸 식판";
export const contentType = "image/png";
export const revalidate = 3600;
/** 처음 찾을 때 그려 두고, 새 주 답변을 받으면 다시 그린다 */
export const generateStaticParams = () => [];
export default async function Image({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params, slug = AREA_BY_SLUG.has(area) ? area : FIRST_AREA, { cells } = await plainWeek(slug);
  return trayImage({ town: areaName(slug), note: weekText(cells), cells });
}
