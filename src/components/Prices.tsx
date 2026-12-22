import Link from "next/link";
import { areaName, kindOf } from "@/lib/areas";
import type { Ask, Board, Dish, Shop } from "@/lib/board";
import { atNight, type Ref } from "@/lib/found";
import { GR, dayText, each, priceText } from "@/lib/plan";
import { Food } from "./ui";

export interface Row { slug: string; shop: string; dish: string; /** 그림을 빌려 올 등록 메뉴 */ menu?: string | null; price?: number; upto?: number; per?: string; area?: string; ais?: number; night?: boolean; /** 줄마다 다른 질문에서 왔을 때 */ ask?: Pick<Ask, "slug" | "week" | "kind"> }
export const shopPath = (slug: string) => `/shop/${encodeURIComponent(slug)}`;
/** 질문 주소에서 업종을 읽는다: places-dining-korean--seoul-gangnam */
export const kindOfAsk = (slug: string) => { const leaf = slug.split("--")[0]; return ["korean", "chinese", "japanese", "western"].map((k) => kindOf(k)!).find((k) => k.leaf === leaf); };
export const askOf = (r: Pick<Ref, "ask" | "week">) => ({ slug: r.ask, week: r.week, kind: kindOfAsk(r.ask)?.key ?? null });

/** 분식집 벽의 차림표처럼 메뉴와 값을 점선으로 잇는다 */
export function PriceRows({ rows, pic }: { rows: Row[]; /** 줄마다 음식 그림을 둔다 */ pic?: boolean }) {
  return (
    <ul className={pic ? "price pic" : "price"}>{rows.map((r) => (
      <li key={r.slug + r.dish}>
        {pic && <Food id={r.menu} size={60} />}
        <Link href={shopPath(r.slug)} prefetch={false}><b>{r.dish}</b><i /><em className="num">{r.price ? priceText(r) : "값 모름"}</em></Link>
        <small>{r.area && `${areaName(r.area)} `}{r.shop}{r.night && " · 저녁에만"}{r.ais ? ` · AI ${r.ais}개` : ""}
          {r.ask && <> · <a href={GR.question(r.ask.slug)} target="_blank" rel="noopener">GenRank {kindOf(r.ask.kind ?? "")?.name ?? ""} 질문</a> <span className="nb">{dayText(r.ask.week)} 주</span></>}</small>
      </li>))}
    </ul>
  );
}
export const refRow = (r: Ref): Row => ({ slug: r.shop, shop: r.name, dish: r.dish, menu: r.menu, price: r.price || undefined, upto: r.upto, per: r.per, area: r.area, night: r.night, ask: askOf(r) });
/** 한 질문의 답변에 나온 메뉴를 점심에 되는 것, 값이 적힌 것, 여러 AI가 말한 것부터 */
export const rowsOf = (board: Board, ask: number): (Row & { d: Dish; s: Shop })[] => board.shops.filter((s) => s.ask === ask).flatMap((s) => s.dishes.map((d) => ({ slug: s.slug, shop: s.name, dish: d.name, menu: d.menu, price: d.price, upto: d.upto, per: d.per, ais: d.ais.length, night: atNight(d, s), d, s })))
  .sort((a, b) => Number(a.night) - Number(b.night) || Number(!!b.price) - Number(!!a.price) || b.ais - a.ais || (a.price ?? 0) - (b.price ?? 0));

const Bare = ({ rows }: { rows: Row[] }) => <ul className="bare">{rows.map((r) => <li key={r.slug + r.dish}><Link href={shopPath(r.slug)} prefetch={false}><b>{r.dish}</b> {r.shop}{r.night && ", 저녁"}</Link></li>)}</ul>;
const BANDS: [upto: number, name: string][] = [[10000, "만 원까지"], [15000, "1만 5천 원까지"], [20000, "2만 원까지"], [30000, "3만 원까지"], [Infinity, "3만 원 넘게"]];
/** 한 사람이 내는 값으로 묶은 차림표. 여럿이 나눠 먹는 값, 저녁에만 파는 것, 값이 안 적힌 것은 따로 모은다. */
export function Bands({ rows }: { rows: Row[] }) {
  const one = (r: Row) => (r.price ? each({ price: r.price, upto: r.upto, per: r.per }) : null), noon = rows.filter((r) => !r.night);
  const groups = BANDS.map(([upto, name], i) => ({ name, list: noon.filter((r) => { const n = one(r); return n !== null && n <= upto && n > (BANDS[i - 1]?.[0] ?? 0); }).sort((a, b) => one(a)! - one(b)!) }));
  groups.push({ name: "나눠 먹는 값", list: noon.filter((r) => r.price && one(r) === null) }, { name: "저녁에만", list: rows.filter((r) => r.night && r.price) });
  const bare = rows.filter((r) => !r.price);
  return (
    <div className="bands">
      {groups.filter((g) => g.list.length).map((g) => <section key={g.name}><h3>{g.name}<small>{g.list.length}개</small></h3><PriceRows rows={g.list} pic /></section>)}
      {bare.length > 0 && <section><h3>값 모름<small>{bare.length}개</small></h3><div>
        <p className="mute small">답변에 이름만 나오고 값은 없었어요. 지어내지 않고 비워 둬요.</p>
        <Bare rows={bare.slice(0, 8)} />{bare.length > 8 && <details><summary className="btn small">{bare.length - 8}개 더 보기</summary><Bare rows={bare.slice(8)} /></details>}</div></section>}
    </div>
  );
}
