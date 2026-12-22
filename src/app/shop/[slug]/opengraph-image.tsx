import { NATION, areaName } from "@/lib/areas";
import { priceText } from "@/lib/plan";
import { listImage } from "@/lib/server/og";
import { loadShop } from "@/lib/server/boards";

export { size } from "@/lib/server/og";
export const alt = "가게의 점심 메뉴와 값";
export const contentType = "image/png";
export const revalidate = 3600;
/** 처음 찾을 때 그려 두고, 새 주 답변을 받으면 다시 그린다 */
export const generateStaticParams = () => [];
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const x = await loadShop(decodeURIComponent((await params).slug)), words = x?.shop.name.split(" ") ?? ["아임헝그리"];
  return listImage({ town: x && x.board.area !== NATION ? areaName(x.board.area) : undefined, lines: words.length > 3 ? [words.slice(0, 2).join(" "), words.slice(2).join(" ")] : words, note: "AI 답변에 나온 메뉴와 값", rows: (x?.shop.dishes ?? []).map((d) => ({ name: d.name, value: d.price ? priceText(d) : "값 모름", menu: d.menu })), menu: x?.shop.dishes[0]?.menu ?? "baekban" });
}
