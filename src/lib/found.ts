import { MENUS } from "@/data/menus";
import { jajangSurvey } from "@/data/survey";
import { AREAS, KINDS, NATION, type Kind } from "./areas";
import type { Board, Dish, Shop } from "./board";

/** 메뉴 하나와 그 근거 */
export interface Ref {
  area: string;
  /** 가게 */
  shop: string; name: string;
  dish: string; id: string; menu: string;
  price: number; upto?: number; per?: string;
  /** 근거가 된 GenRank 질문과 잰 주 */
  ask: string; week: string;
  ai: string; quote: string;
  /** 저녁에만 먹을 수 있는 메뉴 */
  night?: boolean;
}
export interface AreaPrice { area: string; /** 값이 나온 점심 메뉴 수 */ n: number; mid: number; low: Ref; /** 만 원 이하 메뉴 수 */ ten: number; /** 가장 싼 다섯 집의 평균. 다섯 집이 안 되거나 중간값보다 싸지 않으면 null */ five: number | null }
export interface Signature { area: string; menu: string; shops: number; /** 이 메뉴가 나온 가게가 이 동네에서 차지하는 비율 ÷ 전체 비율 */ times: number; ref: Ref }
export interface Gap { menu: string; n: number; mid: number; low: Ref; high: Ref }
/** AI가 적은 짜장면 값을 국가 조사 평균과 맞춰 본 것 */
export interface Jajang {
  /** 그냥 짜장면 값의 수와 평균 */
  n: number; mean: number;
  /** 그 가게들이 있는 시·도의 조사 평균을 가게 수대로 섞은 값 */
  survey: number;
  /** 제 고장 조사 평균보다 비싼 가게 수 */
  over: number;
  all: number[]; low: Ref; high: Ref;
  /** 간짜장, 쟁반짜장처럼 이름이 더 붙은 짜장 */
  fancy: { n: number; mid: number };
}
/** AI 하나가 말한 가게 수와 그중 값까지 적은 가게 수 */
export interface Told { ai: string; shops: number; priced: number }

export interface Found {
  week: string; measured: string;
  areas: number; asks: number; answers: number; shops: number; dishes: number; priced: number;
  prices: AreaPrice[];
  /** 만 원 이하 점심. 메뉴마다 가장 싼 곳이 먼저 온다 */
  ten: Ref[];
  signatures: Signature[];
  gaps: Gap[];
  /** 흔한 음식인데 답변에는 드문 메뉴와 나온 가게 수 */
  rare: { menu: string; shops: number }[];
  /** AI들이 얼마나 입을 모으는지. by[n]은 AI n개가 말한 가게 수(0번은 비워 둔다), full은 질문에 답한 AI가 모두 말한 가게 */
  agree: { by: number[]; full: Ref[] };
  /** 값이 열 개는 모여야 셈한다 */
  jajang: Jajang | null;
  /** 값을 잘 적는 AI부터 */
  told: Told[];
  /** 평일 하루 넘게 점심에 쉰다고 적힌 가게 수와, 그 가운데 그날 쉬는 수. by[1]이 월요일, by[5]가 금요일 */
  rest: { shops: number; by: number[] };
}
/** 셈하는 방법을 고치면 올린다. 저장해 둔 답변으로 다시 셈하고, GenRank는 부르지 않는다. */
export const SUMS = 4;
/** 업종 하나를 동네끼리 견준 것 */
export interface KindFound { kind: Kind; week: string; rows: { area: string; ask: string; week: string; shops: number; mid: number | null; best: Ref }[] }
export interface MenuFound { menu: string; week: string; shops: number; areas: number; mid: number | null; /** 중간값을 셈한 값의 수 */ n: number; /** 그 값들. 싼 것부터 */ all: number[]; refs: Ref[]; /** 값 없이 나온 곳 */ more: Omit<Ref, "price">[] }

/** 지도 타일의 색이 바뀌는 값. 2천 원마다 한 단계씩 짙어진다. */
const STEPS = [12000, 14000, 16000, 18000];
export const priceStep = (mid: number) => STEPS.filter((s) => mid >= s).length;

/** 끼니보다 곁들임이나 간식으로 파는 일이 많은 메뉴. 만 원 점심 목록에서 뺀다. */
export const LIGHT = new Set(["mandu", "dimsum", "chicken-salad"]);
/** 혼자 먹는 값도 있고 여럿이 나눠 먹는 값도 있는 이름. 흔한 값보다 꽤 비싸면 여럿 몫으로 본다. */
const PLATE = /쟁반|돌판|철판|돌짜장|돌짬뽕|짬뽕탕|산더미|점보/;
/** 한 접시 값이 두세 명 몫인 요리. 한 끼 값을 셈할 때 뺀다. */
export const SHARED = new Set(["tangsuyuk", "kkanpunggi", "bossam", "jjimdak", "dakgalbi", "gamjatang", "chicken", "pizza", "jeongol", "maeuntang", "galbijjim", "galbi", "shabu", "budae-jjigae"]);
export const median = (list: number[]) => { const a = [...list].sort((x, y) => x - y), h = a.length >> 1; return a.length % 2 ? a[h] : Math.round((a[h - 1] + a[h]) / 200) * 100; };

/** 평일 점심에 하루라도 여는지. 저녁에만 여는 가게는 식단표와 점심값에서 뺀다. */
export const servesLunch = (s: Pick<Shop, "closed">) => (s.closed?.length ?? 0) < 5;
export const atNight = (d: Dish, s: Shop) => d.when === "dinner" || !servesLunch(s);
const toRef = (b: Board, s: Shop, d: Dish): Ref => {
  const ask = b.asks[s.ask];
  return { area: b.area, shop: s.slug, name: s.name, dish: d.name, id: d.id, menu: d.menu!, price: d.price ?? 0, ...(d.upto && { upto: d.upto }), ...(d.per && { per: d.per }), ask: ask.slug, week: ask.week, ai: b.ais[d.by], quote: d.quote, ...(atNight(d, s) && { night: true }) };
};
/** 점심 한 끼 값으로 볼 수 있는 메뉴. 두 사람 몫이나 100g 값, 폭이 넓은 값은 뺀다. */
export const isLunchPrice = (d: Dish, s: Shop) => !!d.menu && !!d.price && !d.per && (d.upto ?? 0) <= d.price * 1.3 && d.price >= 3000 && d.price <= 60000 && !atNight(d, s) && d.when !== "side" && !SHARED.has(d.menu);

/** 가장 싼 점심을 가게마다 하나씩, 다섯 집. 곁들임으로도 파는 메뉴는 빼고, 다섯 집이 안 되면 빈 목록 */
export function cheapFive<T extends { d: Dish; s: Shop }>(lunch: T[]): T[] {
  const seen = new Set<string>(), cost = (x: T) => x.d.upto ?? x.d.price!;
  const out = lunch.filter((x) => !LIGHT.has(x.d.menu!)).sort((a, b) => cost(a) - cost(b) || b.d.ais.length - a.d.ais.length || a.d.id.localeCompare(b.d.id)).filter((x) => !seen.has(x.s.slug) && seen.add(x.s.slug)).slice(0, 5);
  return out.length < 5 ? [] : out;
}
/** 다섯 집 값의 평균. 100원 단위 */
export const fiveMean = (five: { d: Dish }[]) => (five.length ? Math.round(five.reduce((n, x) => n + (x.d.upto ?? x.d.price!), 0) / five.length / 100) * 100 : null);

/** 간짜장이나 쟁반짜장이 아닌 그냥 짜장면. 국가 조사가 재는 것과 같은 한 그릇이다. */
const PLAIN_JAJANG = /^(?:옛날|수제|손|수타)?[짜자]장면?$/;
const bare = (name: string) => name.replace(/\([^)]*\)|\s/g, "");
function jajangOf(list: { b: Board; s: Shop; d: Dish }[]): Jajang | null {
  const all = list.filter((x) => /[짜자]장면?$/.test(bare(x.d.name))).sort((x, y) => x.d.price! - y.d.price!);
  const plain = all.flatMap((x) => { const survey = PLAIN_JAJANG.test(bare(x.d.name)) ? jajangSurvey(x.b.area) : null; return survey ? [{ ...x, price: x.d.price!, survey }] : []; });
  if (plain.length < 10) return null;
  const mean = (n: number[]) => Math.round(n.reduce((a, b) => a + b, 0) / n.length), fancy = all.filter((x) => !PLAIN_JAJANG.test(bare(x.d.name))).map((x) => x.d.price!), lo = plain[0], hi = plain[plain.length - 1];
  return {
    n: plain.length, mean: mean(plain.map((x) => x.price)), survey: mean(plain.map((x) => x.survey)), over: plain.filter((x) => x.price > x.survey).length,
    all: plain.map((x) => x.price), low: toRef(lo.b, lo.s, lo.d), high: toRef(hi.b, hi.s, hi.d), fancy: { n: fancy.length, mid: fancy.length ? median(fancy) : 0 },
  };
}
function toldOf(boards: Board[]): Told[] {
  const sum = new Map<string, Told>();
  for (const b of boards) b.told?.forEach((t, i) => { const ai = b.ais[i], x = sum.get(ai) ?? { ai, shops: 0, priced: 0 }; sum.set(ai, { ai, shops: x.shops + t.shops, priced: x.priced + t.priced }); });
  return [...sum.values()].filter((t) => t.shops > 0).sort((a, b) => b.priced / b.shops - a.priced / a.shops || b.shops - a.shops);
}

export function buildFound(boards: Board[]): { found: Found; menus: MenuFound[]; kinds: KindFound[] } {
  const local = boards.filter((b) => b.area !== NATION && b.shops.length);
  const order = new Map(AREAS.map((a, i) => [a.slug, i]));
  local.sort((a, b) => (order.get(a.area) ?? 99) - (order.get(b.area) ?? 99));
  const all = local.flatMap((b) => b.shops.flatMap((s) => s.dishes.filter((d) => d.menu).map((d) => ({ b, s, d }))));
  const single = all.filter((x) => isLunchPrice(x.d, x.s)), usual = new Map(MENUS.map((m) => { const p = single.filter((x) => x.d.menu === m.id).map((x) => x.d.price!); return [m.id, p.length >= 5 ? median(p) : 0]; }));
  // 같은 메뉴 중간값의 두 배가 넘으면 여럿이 먹는 접시나 코스여서 한 끼 값으로 치지 않는다
  const lunch = single.filter((x) => { const u = usual.get(x.d.menu!); return !u || x.d.price! <= u * (PLATE.test(x.d.name) ? 1.4 : 2); });

  const prices = local.map((b): AreaPrice | null => {
    const mine = lunch.filter((x) => x.b === b).sort((x, y) => x.d.price! - y.d.price! || y.d.ais.length - x.d.ais.length);
    if (mine.length < 5) return null; // 다섯 개도 안 되면 동네 값이라고 부르기 어렵다
    const first = mine.find((x) => !LIGHT.has(x.d.menu!)) ?? mine[0], mid = median(mine.map((x) => x.d.price!)), five = fiveMean(cheapFive(mine));
    return { area: b.area, n: mine.length, mid, low: toRef(b, first.s, first.d), ten: mine.filter((x) => x.d.price! <= 10000).length, five: five && five < mid ? five : null };
  }).filter((x): x is AreaPrice => !!x).sort((a, b) => a.mid - b.mid || b.n - a.n);

  // 가게 비율로 견줘서, 그 동네에서 유독 자주 나온 메뉴를 찾는다
  const shopsWith = (list: typeof all) => { const m = new Map<string, Set<string>>(); for (const x of list) (m.get(x.d.menu!) ?? m.set(x.d.menu!, new Set()).get(x.d.menu!)!).add(x.s.slug); return m; };
  const everywhere = shopsWith(all), totalShops = new Set(all.map((x) => x.s.slug)).size;
  const signatures = local.map((b): Signature | null => {
    const mine = all.filter((x) => x.b === b), n = new Set(mine.map((x) => x.s.slug)).size;
    const best = [...shopsWith(mine)].filter(([, s]) => s.size >= 3).map(([menu, s]) => ({ menu, shops: s.size, times: (s.size / n) / (everywhere.get(menu)!.size / totalShops) }))
      .sort((x, y) => y.times * Math.sqrt(y.shops) - x.times * Math.sqrt(x.shops))[0];
    if (!best || best.times < 1.5) return null;
    const x = mine.filter((o) => o.d.menu === best.menu).sort((p, q) => q.d.ais.length - p.d.ais.length || Number(!!q.d.price) - Number(!!p.d.price))[0];
    return { area: b.area, ...best, times: best.times < 10 ? Math.round(best.times * 10) / 10 : Math.round(best.times), ref: toRef(b, x.s, x.d) };
  }).filter((x): x is Signature => !!x).sort((a, b) => b.times * Math.sqrt(b.shops) - a.times * Math.sqrt(a.shops));

  /** 한 가지가 목록을 다 차지하지 않게 번갈아 담는다 */
  const spread = <T,>(list: T[], n: number, key: (x: T) => string) => {
    const by = new Map<string, T[]>(); for (const x of list) (by.get(key(x)) ?? by.set(key(x), []).get(key(x))!).push(x);
    const out: T[] = []; for (let i = 0; out.length < Math.min(n, list.length); i++) for (const q of by.values()) if (q[i] && out.length < n) out.push(q[i]);
    return out;
  };
  const menus = MENUS.map((m): MenuFound => {
    const mine = all.filter((x) => x.d.menu === m.id), priced = mine.filter((x) => x.d.price && x.d.when !== "side").sort((x, y) => Number(!!x.d.per) - Number(!!y.d.per) || x.d.price! - y.d.price!);
    // 점심 한 끼 값이 셋은 있어야 중간값을 말한다. 나눠 먹는 요리는 점심값에서 빠지므로 적힌 값 그대로 셈한다.
    const noon = lunch.filter((x) => x.d.menu === m.id), one = noon.length >= 3 ? noon : priced.filter((x) => !x.d.per);
    const kr = boards.find((b) => b.area === NATION);
    const chains = kr ? kr.shops.flatMap((s) => s.dishes.filter((d) => d.menu === m.id).map((d) => toRef(kr, s, d))) : [];
    const strip = ({ price: _, ...r }: Ref) => r;
    return {
      menu: m.id, week: [...mine.map((x) => x.b.week), ...chains.map((c) => c.week)].sort().at(-1) ?? "", shops: new Set(mine.map((x) => x.s.slug)).size, areas: new Set(mine.map((x) => x.b.area)).size,
      mid: one.length >= 3 ? median(one.map((x) => x.d.price!)) : null, n: one.length, all: one.map((x) => x.d.price!).sort((a, b) => a - b),
      refs: spread(priced.map((x) => toRef(x.b, x.s, x.d)), 40, (r) => r.area).sort((a, b) => Number(!!a.per) - Number(!!b.per) || a.price - b.price),
      more: spread([...mine.filter((x) => !x.d.price).sort((x, y) => y.d.ais.length - x.d.ais.length).map((x) => strip(toRef(x.b, x.s, x.d))), ...chains.map(strip)], 24, (r) => r.area),
    };
  });
  const gaps = MENUS.filter((m) => !SHARED.has(m.id)).map((m): Gap | null => {
    const mine = lunch.filter((x) => x.d.menu === m.id).sort((x, y) => x.d.price! - y.d.price!);
    if (mine.length < 4 || new Set(mine.map((x) => x.b.area)).size < 3) return null;
    const lo = mine[0], hi = mine[mine.length - 1];
    return { menu: m.id, n: mine.length, mid: median(mine.map((x) => x.d.price!)), low: toRef(lo.b, lo.s, lo.d), high: toRef(hi.b, hi.s, hi.d) };
  }).filter((x): x is Gap => !!x).sort((a, b) => b.n - a.n);

  const kinds = KINDS.map((k): KindFound => {
    const rows = local.flatMap((b) => {
      const i = b.asks.findIndex((a) => a.kind === k.key), mine = all.filter((x) => x.b === b && x.s.ask === i);
      if (i < 0 || !mine.length) return [];
      const x = [...mine].sort((p, q) => q.d.ais.length - p.d.ais.length || Number(!!q.d.price) - Number(!!p.d.price))[0], priced = mine.filter((o) => isLunchPrice(o.d, o.s)).map((o) => o.d.price!);
      return [{ area: b.area, ask: b.asks[i].slug, week: b.asks[i].week, shops: new Set(mine.map((o) => o.s.slug)).size, mid: priced.length >= 3 ? median(priced) : null, best: toRef(b, x.s, x.d) }];
    });
    return { kind: k.key, week: rows.map((r) => r.week).sort().at(-1) ?? "", rows };
  });
  const weeks = local.map((b) => b.week).sort(), asks = local.flatMap((b) => b.asks), named = local.flatMap((b) => b.shops.map((s) => ({ b, s }))), off = named.filter((x) => x.s.closed?.length && servesLunch(x.s));
  return {
    menus, kinds,
    found: {
      week: weeks.at(-1) ?? "", measured: local.map((b) => b.measured).sort().at(-1) ?? "",
      areas: local.length, asks: asks.length, answers: asks.reduce((n, a) => n + a.ais, 0), shops: named.length, dishes: all.length, priced: all.filter((x) => x.d.price).length,
      prices, signatures, gaps: gaps.slice(0, 12),
      ten: spread(lunch.filter((x) => (x.d.upto ?? x.d.price!) <= 10000 && !LIGHT.has(x.d.menu!)).sort((x, y) => x.d.price! - y.d.price! || y.d.ais.length - x.d.ais.length).map((x) => toRef(x.b, x.s, x.d)), 60, (r) => r.menu),
      // 한식·중식·일식·양식을 물은 답변이라 아시안과 가벼운 한 끼는 드문 게 당연하다
      rare: MENUS.filter((m) => m.cuisine !== "아시안" && m.cuisine !== "가벼운 한 끼").map((m) => ({ menu: m.id, shops: menus.find((x) => x.menu === m.id)!.shops })).sort((a, b) => a.shops - b.shops).slice(0, 9),
      agree: {
        by: named.reduce((n, x) => { n[x.s.ais.length] = (n[x.s.ais.length] ?? 0) + 1; return n; }, Array.from({ length: 7 }, () => 0)),
        full: named.filter((x) => x.s.ais.length > 1 && x.s.ais.length === x.b.asks[x.s.ask].ais && x.b.ais.length === x.s.ais.length).map((x) => { const d = x.s.dishes.find((o) => o.menu) ?? x.s.dishes[0]; return toRef(x.b, x.s, d); }).slice(0, 24),
      },
      jajang: jajangOf(lunch), told: toldOf(local),
      rest: { shops: off.length, by: [0, 1, 2, 3, 4, 5].map((day) => off.filter((x) => day && x.s.closed!.includes(day)).length) },
    },
  };
}
