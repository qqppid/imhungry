import { platesImage } from "@/lib/server/og";

export { size } from "@/lib/server/og";
export const alt = "점심 식단표에 들어가는 메뉴 그림 여덟 개";
export const contentType = "image/png";
export default function Image() {
  return platesImage({ lines: ["식단표", "짜는 방법"], note: "AI 답변 문장에서 가게와 메뉴와 값을 찾아 요일마다 담는 법", menus: ["gukbap", "jajangmyeon", "donkatsu", "tomato-pasta", "sundubu", "sushi", "jeyuk", "udon"] });
}
