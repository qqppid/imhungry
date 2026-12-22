import { FIRST_AREA, areaName } from "@/lib/areas";
import { weekText } from "@/lib/plan";
import { trayImage } from "@/lib/server/og";
import { plainWeek, sharedWeek } from "@/lib/server/weeks";

export { size } from "@/lib/server/og";
export const alt = "팀에서 보낸 점심 식단표";
export const contentType = "image/png";
export const revalidate = 86400;
/** 처음 찾을 때 그려 두고, 새 주 답변을 받으면 다시 그린다 */
export const generateStaticParams = () => [];
export default async function Image({ params }: { params: Promise<{ area: string; week: string; picks: string }> }) {
  const x = await sharedWeek(params), cells = x?.cells ?? (await plainWeek(FIRST_AREA)).cells;
  return trayImage({ town: areaName(x?.area ?? FIRST_AREA), note: weekText(cells), cells });
}
