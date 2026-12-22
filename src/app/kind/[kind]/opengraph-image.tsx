import { KINDS, areaName, kindOf } from "@/lib/areas";
import { won } from "@/lib/plan";
import { loadKind } from "@/lib/server/boards";
import { listImage } from "@/lib/server/og";

export { size } from "@/lib/server/og";
export const alt = "동네마다 다른 한 끼 값을 적은 차림표";
export const contentType = "image/png";
export const revalidate = 3600;
export const generateStaticParams = () => KINDS.map((k) => ({ kind: k.key }));
const PIC = { korean: "baekban", chinese: "jajangmyeon", japanese: "sushi", western: "tomato-pasta" };
export default async function Image({ params }: { params: Promise<{ kind: string }> }) {
  const k = kindOf((await params).kind) ?? KINDS[0], rows = ((await loadKind(k.key))?.rows ?? []).filter((r) => r.mid).sort((a, b) => a.mid! - b.mid!);
  return listImage({ lines: ["동네마다", k.name], note: rows.length ? "한 끼 중간값이 낮은 동네부터" : "동네별 점심 메뉴와 값", rows: rows.map((r) => ({ name: areaName(r.area), sub: `${r.best.name} ${r.best.dish}`, value: won(r.mid!) })), menu: PIC[k.key] });
}
