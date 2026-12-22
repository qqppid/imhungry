import { MENUS } from "@/data/menus";
import { platesImage } from "@/lib/server/og";

export { size } from "@/lib/server/og";
export const alt = "점심 메뉴 그림 여덟 개";
export const contentType = "image/png";
export default function Image() {
  return platesImage({ lines: ["점심 메뉴", `${MENUS.length}개`], note: "메뉴마다 동네별 값과 알레르기 재료, 집에서 만드는 법", menus: ["bibimbap", "jajangmyeon", "sushi", "gukbap", "donkatsu", "tteokbokki", "mul-naengmyeon", "brunch"].filter((id) => MENUS.some((m) => m.id === id)) });
}
