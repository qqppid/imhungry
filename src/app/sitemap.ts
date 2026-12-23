import type { MetadataRoute } from "next";
import { MENUS } from "@/data/menus";
import { AREAS, KINDS } from "@/lib/areas";
import { loadAreas, loadShops } from "@/lib/server/boards";
import { SITE } from "@/lib/site";

export const revalidate = 3600;
/** 동네, 동네의 밥상 엎기와 식대 달력과 업종, 가게, 메뉴마다 주소가 따로 있다. 답변이 없는 업종은 빈 화면이라 넣지 않는다. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [areas, shops] = await Promise.all([loadAreas(), loadShops()]), week = new Map(areas.map((a) => [a.area, a.week])), last = [...week.values()].sort().at(-1);
  const at = (path: string, lastModified?: string) => ({ url: `${SITE.url}${path}`, ...(lastModified && { lastModified }) });
  return [
    at("", last), at("/flip", last), at("/towns", last), at("/pay", last), at("/pick"), at("/menu", last), at("/about"), at("/demo"), at("/terms"), at("/privacy"),
    ...AREAS.map((a) => at(`/area/${a.slug}`, week.get(a.slug))),
    ...areas.flatMap((a) => ["flip", "pay"].map((room) => at(`/area/${a.area}/${room}`, a.week))),
    ...areas.flatMap((a) => KINDS.filter((k) => a.kinds.includes(k.key)).map((k) => at(`/area/${a.area}/${k.key}`, a.week))),
    ...KINDS.map((k) => at(`/kind/${k.key}`, last)),
    ...MENUS.map((m) => at(`/menu/${m.id}`, last)),
    ...[...new Map(shops.map((s) => [s.slug, s.week]))].map(([slug, w]) => at(`/shop/${encodeURIComponent(slug)}`, w)),
  ];
}
