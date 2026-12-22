import { platesImage } from "@/lib/server/og";

export { size } from "@/lib/server/og";
export const alt = "예시 기록에 나오는 메뉴 그림 여덟 개";
export const contentType = "image/png";
export default function Image() {
  return platesImage({ lines: ["30일 치", "기록으로", "체험하기"], note: "가입하지 않고 식단표, 뽑기, 기록, 리포트 둘러보기", menus: ["bibimbap", "jjamppong", "burger", "gimbap", "ramen", "galbitang", "curry", "tteokbokki"] });
}
