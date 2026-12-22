import { AREA_BY_SLUG, FIRST_AREA, areaName, kindOf } from "@/lib/areas";
import { rowsOf } from "@/components/Prices";
import { dayText, priceText } from "@/lib/plan";
import { listImage } from "@/lib/server/og";
import { loadBoard } from "@/lib/server/boards";

export { size } from "@/lib/server/og";
export const alt = "동네 가게의 점심 메뉴와 값을 적은 차림표";
export const contentType = "image/png";
export const revalidate = 3600;
/** 처음 찾을 때 그려 두고, 새 주 답변을 받으면 다시 그린다 */
export const generateStaticParams = () => [];
export default async function Image({ params }: { params: Promise<{ area: string; kind: string }> }) {
  const { area, kind } = await params, slug = AREA_BY_SLUG.has(area) ? area : FIRST_AREA, k = kindOf(kind), board = await loadBoard(slug), at = board?.asks.findIndex((a) => a.kind === k?.key) ?? -1;
  const rows = board && at >= 0 ? rowsOf(board, at) : [];
  return listImage({ town: areaName(slug), lines: [k?.name ?? "점심", "점심값"], note: rows.length ? `메뉴 ${rows.length}개, ${dayText(board!.week)} 주` : "", rows: rows.map((r) => ({ name: r.dish, sub: r.shop, value: r.price ? priceText(r) : "값 모름" })), menu: "baekban" });
}
