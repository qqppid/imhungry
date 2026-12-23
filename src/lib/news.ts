import type { Board, Dish, Shop } from "./board";
import { LIGHT, isLunchPrice, type AreaPrice, type Found, type Signature } from "./found";
import { COUNT } from "./ko";
import { payHead, payMonth } from "./pay";
import { DAYS, each, lunches, won, type Cand } from "./plan";

/** 값이 바뀐 메뉴 */
export interface Moved { shop: Shop; dish: Dish; from: number; to: number }
/** 한 동네의 답변을 다른 동네, 지난주와 견줘 찾은 것. 없는 이야기는 null이나 빈 목록으로 두고 지어내지 않는다. */
export interface News {
  /** 동네 점심값을 싼 곳부터 늘어놓은 것과 이 동네의 자리. 값이 모자라 셈하지 않은 동네면 at이 -1 */
  price: { list: AreaPrice[]; at: number };
  /** 다른 동네보다 유독 여러 가게에서 나온 메뉴 */
  sign: Signature | null;
  /** 가장 여러 AI가 똑같이 말한 가게. n은 그 AI 수, one은 AI 하나만 말한 가게 수 */
  agree: { n: number; shops: Shop[]; one: number; total: number } | null;
  /** 만 원으로 되는 점심 */
  cheap: Cand[];
  /** 지난주 답변과 달라진 것. 지난주 것이 없으면 null */
  change: { week: string; shops: Shop[]; moved: Moved[] } | null;
  /** 동네를 다 모아 본 이야기의 제목과 그 화면의 주소 */
  nation: { text: string; to: string }[];
}

export function newsOf(area: string, board: Board, before: Board | null, found: Found | null, today: string): News {
  const list = found?.prices ?? [], most = Math.max(0, ...board.shops.map((s) => s.ais.length));
  const seen = new Set<string>();
  const cheap = lunches([board]).filter((c) => isLunchPrice(c.dish, c.shop) && (each(c.dish) ?? 1e9) <= 10000 && !LIGHT.has(c.menu.id))
    .sort((a, b) => a.dish.price! - b.dish.price! || b.ais.length - a.ais.length).filter((c) => !seen.has(c.shop.slug) && seen.add(c.shop.slug));
  return {
    price: { list, at: list.findIndex((p) => p.area === area) },
    sign: found?.signatures.find((s) => s.area === area) ?? null,
    agree: most > 1 ? { n: most, shops: board.shops.filter((s) => s.ais.length === most), one: board.shops.filter((s) => s.ais.length === 1).length, total: board.shops.length } : null,
    cheap,
    change: before && before.week < board.week ? { week: before.week, ...changes(board, before) } : null,
    nation: found ? headlines(found, today) : [],
  };
}

/** 지난주에 없던 가게와, 같은 가게 같은 메뉴인데 값이 달라진 것 */
function changes(now: Board, old: Board) {
  const had = new Set(old.shops.map((s) => s.slug)), was = new Map(old.shops.flatMap((s) => s.dishes.map((d) => [d.id, each(d)] as const)));
  const moved = now.shops.flatMap((shop) => shop.dishes.flatMap((dish): Moved[] => { const to = each(dish), from = was.get(dish.id); return to && from && to !== from ? [{ shop, dish, from, to }] : []; }));
  return { shops: now.shops.filter((s) => !had.has(s.slug)), moved: moved.sort((a, b) => b.dish.ais.length - a.dish.ais.length || Math.abs(b.to - b.from) - Math.abs(a.to - a.from)) };
}

/** 다섯 곳 가운데 한 곳 넘게 값을 적으면 값까지 적어 주는 AI로 친다 */
const TELLS = 0.2;
/** 동네를 다 모아야 보이는 이야기의 제목. 숫자에서 만들어 내므로 답변이 바뀌면 말도 바뀐다. */
export const heads = {
  jajang({ mean, survey }: NonNullable<Found["jajang"]>) {
    const gap = Math.round(Math.abs(mean - survey) / 100) * 100;
    return `AI가 적은 짜장면 값, 국가 조사${!gap ? "와 같아요" : gap <= survey / 10 ? `와 ${won(gap)} 차이` : `보다 ${won(gap)} ${mean > survey ? "비싸요" : "싸요"}`}`;
  },
  told(list: Found["told"]) {
    const n = list.filter((t) => t.priced / t.shops > TELLS).length;
    return n === 0 ? "가게는 말해도 값은 잘 안 적어요" : n <= list.length / 2 ? `값까지 적어 주는 AI는 ${COUNT[list.length]} 가운데 ${COUNT[n]}뿐` : `AI ${COUNT[list.length]} 가운데 ${COUNT[n]}은 값까지 적어요`;
  },
  rest({ shops, by }: Found["rest"]) {
    const top = by.indexOf(Math.max(...by)), share = by[top] / shops;
    return `평일에 쉬는 집, ${share >= 0.45 && share <= 0.55 ? "절반은" : "가장 많은 날은"} ${DAYS[top - 1]}요일`;
  },
};
/** 첫 화면의 동네 소식 밑에 거는 전국 소식 제목 */
export const headlines = (f: Found, today: string): { text: string; to: string }[] => [
  ...(f.prices.length >= 10 ? [{ text: payHead(f.prices, payMonth(today)), to: "/pay" }] : []),
  ...(f.jajang ? [{ text: heads.jajang(f.jajang), to: "/towns#jajang" }] : []),
  ...(f.told.length ? [{ text: heads.told(f.told), to: "/towns#told" }] : []),
  ...(f.rest.shops >= 20 ? [{ text: heads.rest(f.rest), to: "/towns#rest" }] : []),
  ...(f.agree.full.length ? [{ text: `AI 여섯이 모두 말한 가게는 ${f.shops.toLocaleString("ko-KR")}곳 가운데 ${f.agree.full.length}곳`, to: "/towns#agree" }] : []),
];

const ORDER = ["", "가장", "두 번째로", "세 번째로", "네 번째로", "다섯 번째로", "여섯 번째로", "일곱 번째로", "여덟 번째로", "아홉 번째로", "열 번째로"];
/** "55곳 가운데 세 번째로 비싸요". 어느 쪽 끝에서도 멀면 비싼 편, 싼 편이라고 한다. 값이 같은 동네는 같은 자리로 친다. */
export function standing(list: Pick<AreaPrice, "mid">[], at: number): { head: string; down: number; up: number } {
  const mid = list[at].mid, up = list.filter((p) => p.mid > mid).length, down = list.filter((p) => p.mid < mid).length, share = down / (up + down || 1);
  const near = Math.min(up, down) < 10 ? `${ORDER[Math.min(up, down) + 1]} ${up <= down ? "비싸요" : "싸요"}` : share < 0.4 ? "싼 편이에요" : share > 0.6 ? "비싼 편이에요" : "중간쯤이에요";
  return { head: `${list.length}곳 가운데 ${near}`, down, up };
}
