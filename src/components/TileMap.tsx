import { TILES, areaName } from "@/lib/areas";
import { priceStep, type AreaPrice } from "@/lib/found";
import { TownLink } from "./Mine";

/** 급식실 벽에 타일로 붙인 전국 점심값 지도. 타일 한 장이 동네 하나이고, 누르면 그 동네 식단표가 열린다. 색만으로 읽지 않게 값도 적는다. */
export function TileMap({ prices }: { prices: AreaPrice[] }) {
  const mid = new Map(prices.map((p) => [p.area, p.mid]));
  return (
    <ul className="tiles" aria-label="동네별 점심 한 끼 중간값 지도">{TILES.map((t) => (
      <li key={t.slug} style={{ gridArea: `${t.y} / ${t.x}` }}>
        <TownLink slug={t.slug} className={`tile p${mid.has(t.slug) ? priceStep(mid.get(t.slug)!) : ""}`}><b className={areaName(t.slug).length > 3 ? "long" : undefined}>{areaName(t.slug)}</b><span className="num">{mid.get(t.slug)?.toLocaleString("ko-KR") ?? "값 적음"}</span></TownLink>
      </li>))}
    </ul>
  );
}
