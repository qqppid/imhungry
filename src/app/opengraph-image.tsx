import { FIRST_AREA } from "@/lib/areas";
import { trayImage } from "@/lib/server/og";
import { plainWeek } from "@/lib/server/weeks";

export { size } from "@/lib/server/og";
export const alt = "다섯 칸 식판에 월요일부터 금요일까지 점심이 담긴 식단표";
export const contentType = "image/png";
export const revalidate = 3600;
export default async function Image() {
  return trayImage({ lines: ["구내식당", "없는 회사의", "점심 식단표"], note: "AI가 답한 우리 동네 가게와 값으로 월요일마다 새로 짜요", cells: (await plainWeek(FIRST_AREA)).cells });
}
