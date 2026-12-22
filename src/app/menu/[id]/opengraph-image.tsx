import { MENUS, MENU_BY_ID } from "@/data/menus";
import { areaName } from "@/lib/areas";
import { priceText, won } from "@/lib/plan";
import { loadMenuFound } from "@/lib/server/boards";
import { listImage } from "@/lib/server/og";

export { size } from "@/lib/server/og";
export const alt = "메뉴 그림과 동네별 값";
export const contentType = "image/png";
export const revalidate = 86400;
/** 처음 찾을 때 그려 두고, 새 주 답변을 받으면 다시 그린다 */
export const generateStaticParams = () => [];
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const m = MENU_BY_ID.get((await params).id) ?? MENUS[0], f = await loadMenuFound(m.id);
  return listImage({ lines: m.name.length > 7 ? m.name.split(" ") : [m.name], note: f?.mid ? `중간값 ${won(f.mid)}` : `1인분 약 ${m.kcal}kcal`, rows: (f?.refs ?? []).length >= 4 ? f!.refs.slice(0, 5).map((r) => ({ name: `${areaName(r.area)} ${r.name}`, sub: r.dish, value: priceText(r) })) : [], menu: m.id });
}
