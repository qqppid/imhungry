import { areaName } from "@/lib/areas";
import { won } from "@/lib/plan";
import { loadFound } from "@/lib/server/boards";
import { listImage } from "@/lib/server/og";

export { size } from "@/lib/server/og";
export const alt = "동네마다 다른 점심 한 끼 값";
export const contentType = "image/png";
export const revalidate = 3600;
export default async function Image() {
  const p = (await loadFound())?.prices ?? [], at = [0, 1, Math.floor(p.length / 2), p.length - 2, p.length - 1];
  return listImage({ lines: ["동네마다", "점심이", "달라요"], note: "점심 한 끼 중간값", rows: p.length > 5 ? at.map((i) => ({ name: areaName(p[i].area), sub: `${p[i].low.name} ${p[i].low.dish} ${won(p[i].low.price)}부터`, value: won(p[i].mid) })) : [], menu: "baekban" });
}
