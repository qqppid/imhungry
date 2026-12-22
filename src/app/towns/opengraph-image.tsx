import { areaName } from "@/lib/areas";
import { won } from "@/lib/plan";
import { loadFound } from "@/lib/server/boards";
import { mapImage } from "@/lib/server/og";

export { size } from "@/lib/server/og";
export const alt = "동네마다 점심 한 끼 값을 색으로 칠한 전국 지도";
export const contentType = "image/png";
export const revalidate = 3600;
export default async function Image() {
  const p = (await loadFound())?.prices ?? [], lo = p[0], hi = p.at(-1);
  return mapImage({ lines: ["전국", "점심값", "지도"], note: lo && hi ? `한 끼 중간값 ${areaName(lo.area)} ${won(lo.mid)}, ${areaName(hi.area)} ${won(hi.mid)}` : "동네마다 다른 점심 한 끼 값", mids: new Map(p.map((x) => [x.area, x.mid])) });
}
