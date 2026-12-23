import { FIRST_AREA } from "@/lib/areas";
import { flipImage } from "@/lib/server/og";
import { plainWeek } from "@/lib/server/weeks";

export { size } from "@/lib/server/og";
export const alt = "둥근 밥상이 뒤집혀 다리가 위로 가고 이번 주 점심이 날아가는 그림";
export const contentType = "image/png";
export const revalidate = 3600;
export default async function Image() {
  const { cells } = await plainWeek(FIRST_AREA);
  return flipImage({ lines: ["싫으면", "엎는 점심", "식단표"], note: "구내식당 없는 회사의 한 주 점심\n싫은 사람은 휴대폰을 뒤집어요", menus: cells.flatMap((c) => c.menu?.id ?? []) });
}
