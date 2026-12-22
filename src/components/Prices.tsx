import Link from "next/link";
import { areaName, kindOf } from "@/lib/areas";
import type { Ask, Board, Dish, Shop } from "@/lib/board";
import { atNight, type Ref } from "@/lib/found";
import { GR, dayText, priceText } from "@/lib/plan";

export interface Row { slug: string; shop: string; dish: string; price?: number; upto?: number; per?: string; area?: string; ais?: number; night?: boolean; /** 줄마다 다른 질문에서 왔을 때 */ ask?: Pick<Ask, "slug" | "week" | "hidden" | "kind"> }
export const shopPath = (slug: string) => `/shop/${encodeURIComponent(slug)}`;
/** 질문 주소에서 업종을 읽는다: places-dining-korean--seoul-gangnam */
export const kindOfAsk = (slug: string) => { const leaf = slug.split("--")[0]; return ["korean", "chinese", "japanese", "western"].map((k) => kindOf(k)!).find((k) => k.leaf === leaf); };
export const askOf = (r: Pick<Ref, "ask" | "week" | "hidden">) => ({ slug: r.ask, week: r.week, hidden: r.hidden, kind: kindOfAsk(r.ask)?.key ?? null });

/** 분식집 벽의 차림표처럼 메뉴와 값을 점선으로 잇는다 */
export function PriceRows({ rows }: { rows: Row[] }) {
  return (
    <ul className="price">{rows.map((r) => (
      <li key={r.slug + r.dish}>
        <Link href={shopPath(r.slug)} prefetch={false}><b>{r.dish}</b><i /><em className="num">{r.price ? priceText(r) : "값 모름"}</em></Link>
        <small>{r.area && `${areaName(r.area)} `}{r.shop}{r.night && " · 저녁에만"}{r.ais ? ` · AI ${r.ais}개` : ""}
          {r.ask && <> · <a href={GR.question(r.ask)} target="_blank" rel="noopener">GenRank {kindOf(r.ask.kind ?? "")?.name ?? ""} 질문</a> <span className="nb">{dayText(r.ask.week)} 주</span></>}</small>
      </li>))}
    </ul>
  );
}
export const refRow = (r: Ref): Row => ({ slug: r.shop, shop: r.name, dish: r.dish, price: r.price || undefined, upto: r.upto, per: r.per, area: r.area, night: r.night, ask: askOf(r) });
/** 한 질문의 답변에 나온 메뉴를 점심에 되는 것, 값이 적힌 것, 여러 AI가 말한 것부터 */
export const rowsOf = (board: Board, ask: number): (Row & { d: Dish; s: Shop })[] => board.shops.filter((s) => s.ask === ask).flatMap((s) => s.dishes.map((d) => ({ slug: s.slug, shop: s.name, dish: d.name, price: d.price, upto: d.upto, per: d.per, ais: d.ais.length, night: atNight(d, s), d, s })))
  .sort((a, b) => Number(a.night) - Number(b.night) || Number(!!b.price) - Number(!!a.price) || b.ais - a.ais || (a.price ?? 0) - (b.price ?? 0));
