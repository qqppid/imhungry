import type { Allergen } from "@/data/ingredients";
import { numbersOf, wordAllergens } from "@/data/dishes";
import { MENUS, MENU_BY_ID, type Menu } from "@/data/menus";
import { NATION } from "./areas";
import type { Ask, Board, Dish, Shop } from "./board";
import { addDays, fromKey, weekStart } from "./date";
import { LIGHT, SHARED, atNight } from "./found";
import { holiday, homeMenu } from "./holidays";
import { isBlocked } from "./recommend";

/** 식단표에 올릴 수 있는 메뉴 하나 */
export interface Cand {
  id: string;
  area: string;
  dish: Dish; shop: Shop; ask: Ask; menu: Menu;
  /** 등록 메뉴의 알레르기 재료에 이름에 드러난 재료를 더한 것 */
  allergens: Allergen[];
  /** 급식 식단표의 알레르기 번호 */
  numbers: number[];
  /** 두세 명이 나눠 먹는 요리 */
  shared: boolean;
  /** 말한 AI 이름 */
  ais: string[];
  /** 인용한 문장의 AI */
  by: string;
}
export interface Want {
  allergies: Allergen[]; dislikes: string[];
  /** 한 끼 값. null이면 상관없음 */
  cap: number | null;
  /** 요즘 먹은 메뉴 id */
  recent: string[];
}
export interface Day { date: string; /** 쉬는 날 이름 */ off: string | null; /** 쉬는 날 집에서 해 먹을 메뉴 */ home: Menu | null; pick: Cand | null }

export const NO_WANT: Want = { allergies: [], dislikes: [], cap: null, recent: [] };
export const CAPS = [10000, 15000, 20000, null] as const;
export const CAP_NAME = (c: number | null) => (c === null ? "값 상관없음" : `한 끼 ${{ 10000: "1만", 15000: "1만 5천", 20000: "2만" }[c] ?? c / 10000} 원까지`);
export const DAYS = ["월", "화", "수", "목", "금"] as const;
/** 수요일은 다 먹는 날. 급식에서 인기 메뉴가 나오던 날이다. */
const TREAT = new Set("donkatsu jeyuk tteokbokki chicken pizza burger steak hambagu gyukatsu sushi kaisendon unadon tomato-pasta cream-pasta omurice bulgogi galbi tteokgalbi jajangmyeon risotto lasagna bibimbap ramen curry".split(" "));

/** 보여 줄 주의 월요일. 주말에는 다음 주 것을 미리 보여 준다. */
export const planMonday = (today: string) => { const d = fromKey(today).getDay(); return addDays(weekStart(today), d === 0 || d === 6 ? 7 : 0); };

export function luck(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32;
}
const flat = (s: string) => s.replace(/\s+/g, "");

/** 답변에 나온 메뉴 가운데 점심에 먹을 수 있는 것 전부. 저녁에만 파는 것과 비슷한 등록 메뉴가 없는 것은 뺀다. 전국 답변에서는 어디에나 있는 프랜차이즈만 쓴다. */
export function lunches(boards: (Board | null | undefined)[]): Cand[] {
  return boards.flatMap((b) => (b?.shops ?? []).flatMap((shop) => shop.dishes.flatMap((dish): Cand[] => {
    const menu = dish.menu ? MENU_BY_ID.get(dish.menu) : undefined;
    if (b!.area === NATION && !b!.asks[shop.ask].slug.startsWith("restaurant-brands")) return [];
    if (!menu || atNight(dish, shop) || dish.when === "side") return [];
    const allergens = [...new Set([...menu.allergens, ...wordAllergens(dish.name)])];
    return [{ id: dish.id, area: b!.area, dish, shop, ask: b!.asks[shop.ask], menu, allergens, numbers: numbersOf(allergens), shared: SHARED.has(menu.id) || /인$|^특?[소중대]$|^여럿$/.test(dish.per ?? ""), ais: dish.ais.map((i) => b!.ais[i]), by: b!.ais[dish.by] }];
  })));
}

/** 못 먹는 것이 들었으면 어떤 경우에도 뺀다 */
export const canEat = (c: Cand, w: Pick<Want, "allergies" | "dislikes">) =>
  !c.allergens.some((a) => w.allergies.includes(a)) && !isBlocked(c.menu, w) && !w.dislikes.some((d) => flat(d) && flat(c.dish.name).includes(flat(d)));
/** 한 사람이 내는 값. "2인 30,000원"은 나누고, "소 19,000원"이나 "100g 6,000원"처럼 몇 사람 몫인지 모르면 null */
export const each = (d: Pick<Dish, "price" | "upto" | "per">): number | null => {
  if (!d.price) return null;
  const people = /^(\d)(?:~\d)?인$/.exec(d.per ?? "");
  return people ? Math.ceil(d.price / +people[1]) : d.per && d.per !== "세트" ? null : d.upto ?? d.price;
};
/** 값이 없는 메뉴는 "1만~2만 원대"처럼 가게에 붙은 값으로 가늠한다 */
export const inCap = (c: Cand, cap: number | null) => {
  if (cap === null) return true;
  const one = each(c.dish);
  return one !== null ? one <= cap : c.dish.price ? c.dish.per !== "100g" && c.dish.price <= cap : (c.shop.range?.[0] ?? 0) <= cap;
};
/** 바꿀 메뉴를 늘어놓는 순서: 고른 값 안이라고 적힌 것(0), 한 사람 값을 모르는 것(1), 더 비싼 것(2) */
export const capTier = (c: Cand, cap: number | null) => (!inCap(c, cap) ? 2 : cap !== null && each(c.dish) === null ? 1 : 0);
/** 가게의 메뉴 이름에 등록 메뉴 이름이 들어 있는지. "소곱창짬뽕"은 짬뽕값과 견줄 수 있지만, 그림만 빌려 온 "낙지볶음"은 오징어덮밥값과 견주지 않는다. */
export const sameDish = (name: string, menu: Pick<Menu, "name" | "aliases">) => [menu.name, ...menu.aliases].some((n) => flat(n).length > 1 && flat(name).includes(flat(n)));
/** 무엇이 나오는지 알 수 없는 이름. 다른 메뉴가 모자랄 때만 쓴다. */
const PLAIN = /^(?:점심\s?|런치\s?|한식\s?|중식\s?)?(?:정식|한정식|백반|반상|한상|뷔페|특선|세트|코스|브런치)$/;
/** 답변에 적힌 값을 모아 보면 대부분 1만 5천 원을 넘는 메뉴. 값이 안 적힌 곳을 싼 식단에 넣지 않으려고 쓴다. */
const PRICEY = new Set(["steak", "unadon", "kaisendon", "sushi", "gejang", "galbijjim", "samgyetang", "lasagna", "risotto", "pizza"]);
const opens = (c: Cand, date: string) => !c.shop.closed?.includes(fromKey(date).getDay());

/** 그날 고를 수 있는 메뉴를 좋은 순서로. others는 같은 주 다른 날에 이미 넣은 것 */
export function rankFor(date: string, cands: Cand[], want: Want, others: Cand[], seed: string): Cand[] {
  const day = fromKey(date).getDay(), near = others.filter((o) => o);
  const score = (c: Cand) => {
    let s = (each(c.dish) ? 4.5 : c.dish.price || c.shop.range ? 1 : 0) + Math.min(c.dish.ais.length, 4) * 0.9 + (c.dish.when === "lunch" ? 1 : 0) + luck(`${seed}|${date}|${c.id}`) * 2.2;
    if (c.area === NATION) s -= 5; // 동네 답변이 모자랄 때만 전국 체인으로 채운다
    if (c.shared) s += day === 5 ? 1.2 : -3; // 나눠 먹는 요리는 금요일에
    if (day === 3 && TREAT.has(c.menu.id)) s += 2.4;
    if (c.dish.name.length > 13) s -= 0.7;
    if (PLAIN.test(c.dish.name) || LIGHT.has(c.menu.id)) s -= 2.5;
    if (want.recent.includes(c.menu.id)) s -= 3;
    if (want.cap && want.cap <= 15000 && !c.dish.price && !c.shop.range && PRICEY.has(c.menu.id)) s -= 3;
    s -= near.filter((o) => o.menu.base === c.menu.base).length * 1.1 + near.filter((o) => o.ask.kind === c.ask.kind).length * 1.3 + near.filter((o) => o.menu.cuisine === c.menu.cuisine).length * 0.6;
    return s;
  };
  return cands
    .filter((c) => canEat(c, want) && inCap(c, want.cap) && opens(c, date) && !near.some((o) => o.id === c.id))
    .map((c) => ({ c, s: score(c), dup: near.some((o) => o.shop.slug === c.shop.slug || o.menu.id === c.menu.id) }))
    .sort((a, b) => Number(a.dup) - Number(b.dup) || b.s - a.s || a.c.id.localeCompare(b.c.id)).map((x) => x.c);
}

const RECIPES = MENUS.filter((m) => m.recipe);
/** 쉬는 날 집에서 해 먹을 메뉴. 같은 주 다른 날에는 되도록 넣지 않는다. */
const homesOf = (monday: string, want: Want) => DAYS.flatMap((_, i) => dayOf(addDays(monday, i), null, want).home?.id ?? []);
/** 월요일부터 금요일까지. fixed는 사용자가 직접 고른 날(날짜 → 메뉴 id) */
export function planWeek(monday: string, cands: Cand[], want: Want, seed: string, fixed: Record<string, string> = {}): Day[] {
  const dates = DAYS.map((_, i) => addDays(monday, i)), byId = new Map(cands.map((c) => [c.id, c]));
  const picks = new Map<string, Cand>(), wish = { ...want, recent: [...want.recent, ...homesOf(monday, want)] };
  for (const d of dates) { const c = fixed[d] ? byId.get(fixed[d]) : undefined; if (c && !holiday(d) && canEat(c, want)) picks.set(d, c); }
  // 고를 게 적은 날(수요일 인기 메뉴)부터 채우면 한 주가 고르게 나온다
  for (const i of [2, 0, 4, 1, 3]) {
    const d = dates[i];
    if (picks.has(d) || holiday(d)) continue;
    // 고른 값 안에 먹을 게 없으면 비워 두지 않고 더 비싼 것이라도 넣는다. 못 먹는 것은 끝까지 지킨다.
    const c = rankFor(d, cands, wish, [...picks.values()], seed)[0] ?? rankFor(d, cands, { ...wish, cap: null }, [...picks.values()], seed)[0];
    if (c) picks.set(d, c);
  }
  return dates.map((date) => dayOf(date, picks.get(date) ?? null, want));
}
function dayOf(date: string, pick: Cand | null, want: Want): Day {
  const off = holiday(date);
  const ideas = off ? [...RECIPES].sort((a, b) => Number(b.id === homeMenu(date)) - Number(a.id === homeMenu(date)) || luck(date + b.id) - luck(date + a.id)).filter((m) => !isBlocked(m, want)) : [];
  return { date, off, home: ideas[0] ?? null, pick: off ? null : pick };
}
/** 공유받은 식단표. 보낸 사람이 고른 그대로 보여 준다. */
export function exactWeek(monday: string, cands: Cand[], picks: Record<string, string>): Day[] {
  const byId = new Map<string, Cand>();
  for (const c of cands) if (!byId.has(c.id)) byId.set(c.id, c);
  return DAYS.map((_, i) => { const d = addDays(monday, i); return dayOf(d, byId.get(picks[d]) ?? null, NO_WANT); });
}

/** 처음 보여 줄 한 끼 값. 값이 적힌 점심이 나흘 넘게 채워지는 가장 낮은 값으로 한다. */
export function firstCap(monday: string, cands: Cand[], seed: string): number | null {
  const priced = (cap: number | null) => planWeek(monday, cands, { ...NO_WANT, cap }, seed).filter((d) => d.off || (d.pick && each(d.pick.dish) !== null)).length;
  const tried = CAPS.slice(1).map((cap) => ({ cap, n: priced(cap) }));
  return (tried.find((t) => t.n >= 4) ?? tried.reduce((a, b) => (b.n > a.n ? b : a))).cap;
}

/** 답변을 아직 못 받았을 때. 등록된 메뉴만으로 짠 식단 (가게와 값이 없다) */
export function spareWeek(monday: string, want: Want, counts: Record<string, number>, seed: string): Menu[] {
  const out: Menu[] = [], homes = homesOf(monday, want);
  const list = MENUS.filter((m) => !isBlocked(m, want) && !homes.includes(m.id) && m.cuisine !== "가벼운 한 끼" && !SHARED.has(m.id));
  for (let i = 0; i < 5; i++) {
    const best = list.filter((m) => !out.includes(m)).map((m) => ({ m, s: (counts[m.id] ?? 0) * 0.5 + luck(`${seed}|${monday}|${i}|${m.id}`) * 3 - out.filter((o) => o.base === m.base).length * 1.5 - out.filter((o) => o.cuisine === m.cuisine).length })).sort((a, b) => b.s - a.s)[0];
    if (best) out.push(best.m);
  }
  return out;
}

/** 식판 한 칸에 적을 것 */
export interface Cell { date: string; day: string; title: string; note: string; menu: Menu | null; pick: Cand | null; off: string | null }
export const cellsOf = (days: Day[], spare: Menu[] = [], none = ["고를 메뉴 없음", "조건 확인"]): Cell[] => days.map((d, i) => {
  const at = { date: d.date, day: DAYS[i], pick: d.pick, off: d.off };
  if (d.pick) return { ...at, title: d.pick.dish.name, note: noteOf(d.pick), menu: d.pick.menu };
  if (d.off) return { ...at, title: d.home ? `집에서 ${d.home.name}` : "쉬는 날", note: d.off, menu: d.home };
  return spare[i] ? { ...at, title: spare[i].name, note: "가게 미정", menu: spare[i] } : { ...at, title: none[0], note: none[1], menu: null };
});

/** 값을 아는 날만 더한 한 주 점심값. 전골처럼 몇 사람 몫인지 모르는 값은 뺀다. days는 더한 날, open은 가게를 고른 날. 하루이틀만 알면 한 주 값이라고 하지 않는다(enough) */
export function bill(cells: Pick<Cell, "pick">[]) {
  const paid = cells.flatMap((c) => { const n = c.pick && (!c.pick.shared || c.pick.dish.per) && each(c.pick.dish); return n ? [n] : []; }), sum = paid.reduce((a, b) => a + b, 0);
  const days = paid.length, open = cells.filter((c) => c.pick).length;
  return { days, open, enough: days > 0 && (days > 2 || days === open), sum, avg: days ? Math.round(sum / days / 100) * 100 : 0 };
}
/** 하루, 이틀, 사흘 */
export const dayCount = (n: number) => ["", "하루", "이틀", "사흘", "나흘", "닷새"][n] ?? `${n}일`;

export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
/** "13,500원", "12,000~20,000원", "2인 30,000원", "소 19,000원". 값이 없으면 빈 글 */
export const priceText = (d: Pick<Dish, "price" | "upto" | "per">) => (!d.price ? "" : `${d.per && !["크기별", "여럿"].includes(d.per) ? `${d.per} ` : ""}${d.upto === d.price + 900 ? `${won(d.price)}대` : d.upto ? `${d.price.toLocaleString("ko-KR")}~${won(d.upto)}` : won(d.price)}${d.per === "크기별" && !d.upto ? "부터" : ""}`);
const man = (n: number) => (n % 10000 ? won(n) : `${n / 10000}만 원`);
/** 가게에 붙은 값: "1만~2만 원대", "1만 원대", "1인 12,000원" */
export const rangeText = ([lo, hi]: [number, number]) => (hi === lo + 9000 && lo % 10000 === 0 ? `${lo / 10000}만 원대` : lo % 10000 || hi % 10000 ? `1인 ${lo === hi ? won(lo) : `${lo.toLocaleString("ko-KR")}~${won(hi)}`}` : lo === hi ? `1인 ${man(lo)}` : `${lo / 10000}만~${hi / 10000}만 원대`);
/** 메뉴 값, 없으면 가게에 붙은 값. 둘 다 없으면 빈 글 */
export const costText = (c: Pick<Cand, "dish" | "shop">) => priceText(c.dish) || (c.shop.range ? rangeText(c.shop.range) : "");
export const noteOf = (c: Pick<Cand, "dish" | "shop">) => costText(c) || "값 모름";
/** "12월 20일" */
export const dayText = (k: string) => { const [, m, d] = k.split("-").map(Number); return `${m}월 ${d}일`; };
/** "12월 21일~25일" */
export const weekText = (cells: Pick<Cell, "date">[]) => { const a = cells[0].date, b = cells[4].date; return `${dayText(a)}~${a.slice(0, 7) === b.slice(0, 7) ? `${Number(b.slice(8))}일` : dayText(b)}`; };
/** "12월 21일 월요일" */
export const dateText = (k: string) => `${dayText(k)} ${"일월화수목금토"[fromKey(k).getDay()]}요일`;
/** 한국의 오늘. 서버는 다른 시간대에서 돈다. */
export const seoulToday = (now = new Date()) => new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);

/** GenRank의 해당 페이지 */
export const GR = {
  question: (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`,
  /** slug가 아직 없는 가게는 GenRank id로 적어 두는데, 그 주소의 페이지는 없다 */
  shop: (slug: string) => (/^[0-9a-f]{8}-[0-9a-f]{4}-/.test(slug) ? null : `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`),
  category: (leaf: string, area?: string) => `https://www.genrank.com/ko-kr/c/${leaf}${area ? `/r/${area}` : ""}`,
  region: (area: string) => `https://www.genrank.com/ko-kr/r/${area}`,
};
