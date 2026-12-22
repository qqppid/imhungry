import { baseMenu } from "@/data/dishes";
import { AREAS, KINDS, NATION, type Kind } from "./areas";
import { dropVague, readAnswer, type FoundDish } from "./extract";

/** GenRank /questions/results 응답에서 쓰는 부분 */
export interface GrResult {
  question: { slug: string; text: string; categories?: string[] };
  /** 아직 재지 않은 질문은 null */
  week_start: string | null;
  models?: { model_id: string; name?: string; provider?: string }[];
  responses: { model_id: string; status: string; measured_at?: string; response_text: string | null; entities: { id?: string; /** 막 찾은 가게는 아직 없을 수 있다 */ slug?: string | null; name: string }[] }[];
}

/** 한 동네의 한 주. 답변에 나온 가게와 메뉴를 모은 것이고, 가게 순위나 점수는 담지 않는다. */
export interface Board {
  area: string;
  /** GenRank 주(일요일) */
  week: string;
  /** 답변을 받은 날 */
  measured: string;
  ais: string[];
  /** ais와 같은 차례로, 그 AI가 말한 가게 수와 그중 값까지 적은 가게 수. 예전에 읽은 답변에는 없다 */
  told?: { shops: number; priced: number }[];
  asks: Ask[];
  shops: Shop[];
}
export interface Ask {
  slug: string; text: string; kind: Kind | null;
  /** 이 질문을 잰 주 */
  week: string;
  /** 답한 AI 수 */
  ais: number;
  /** 답변에 나온 가게 수 */
  named: number;
}
export interface Shop {
  slug: string; name: string;
  /** asks의 몇 번째 질문에서 나왔는지 */
  ask: number;
  /** 이 가게를 말한 AI (ais의 번호) */
  ais: number[];
  dishes: Dish[];
  /** 메뉴 없이 적힌 1인 값 */
  range?: [number, number];
  /** 점심에 갈 수 없는 평일 (1 월 ~ 5 금) */
  closed?: number[];
}
export interface Dish {
  id: string;
  /** 답변에 적힌 이름 그대로 */
  name: string;
  /** 그림, 열량, 알레르기 정보를 빌려 올 등록 메뉴. 식단에 넣지 않는 음식은 null */
  menu: string | null;
  price?: number; upto?: number;
  /** 한 사람 몫이 아닌 값에 붙는 말: "2인", "소", "100g", "세트" */
  per?: string;
  /** side: 곁들임으로 소개한 메뉴 */
  when?: "lunch" | "dinner" | "side";
  ais: number[];
  quote: string;
  /** 인용한 문장의 AI */
  by: number;
  /** 지난주 답변에는 없던 메뉴 */
  fresh?: boolean;
}

const AI_NAMES: [RegExp, string][] = [
  [/brief|브리핑/i, "네이버 AI 브리핑"], [/(naver|네이버).*(tab|탭)|ai\s?탭/i, "네이버 AI탭"], [/overview|개요/i, "구글 AI 개요"],
  [/gemini/i, "Gemini"], [/claude|anthropic/i, "Claude"], [/gpt|openai/i, "ChatGPT"],
];
export function aiName(id: string, name = "", provider = ""): string {
  const all = `${id} ${name} ${provider}`;
  return AI_NAMES.find(([re]) => re.test(all))?.[1] ?? (name || id);
}

/** 가게가 아니라 예약, 지도, 배달 서비스 */
export const NOT_PLACE = /^(캐치테이블|다이닝코드|망고플레이트|식신|테이블링|네이버.*|카카오.*|구글.*|배달의\s?민족|쿠팡.*|요기요|인스타그램|유튜브|블루리본.*|미쉐린.*|트립어드바이저)$/;
const TOWNS = new Set([...AREAS.flatMap((a) => [a.name, ...a.near]), "서울", "경주", "청량리", "홍대입구", "가로수길", "제주도", "속초", "통영", "안동"]);
/** 전국 질문에는 "홍대", "경동시장"처럼 동네 이름이 가게로 잡혀 온다 */
export const isTown = (name: string) => TOWNS.has(name.trim()) || /(?:역|시장|거리|골목|맛집로|\d가)$/.test(name.trim());

/** 메뉴를 콕 집어 물은 전국 질문. 답에 메뉴가 따로 적히지 않으므로 물은 메뉴를 그대로 쓴다. */
const ASKED: [RegExp, string][] = [
  [/치킨/, "치킨"], [/피자/, "피자"], [/버거/, "햄버거"], [/떡볶이/, "떡볶이"], [/족발|보쌈/, "보쌈"], [/마라탕/, "마라탕"], [/샐러드/, "샐러드"], [/국밥/, "국밥"], [/짜장면|중국집/, "짜장면"], [/돈까스|돈가스|돈카츠/, "돈까스"], [/라멘/, "라멘"], [/초밥|스시/, "초밥"], [/스테이크/, "스테이크"], [/파스타/, "파스타"],
];

const flat = (s: string) => s.replace(/\([^)]*\)/g, "").replace(/[\s·・.,'"’‘“”&/-]/g, "").toLowerCase();
const key = (name: string) => flat(name).replace(/^(?:점심특선|점심|런치|평일)(?=.{2})/, "").replace(/(?<=.{2})(?:정식|세트|반상|한상|단품|특선)$/, "");
export function shortId(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36).padStart(7, "0").slice(-6);
}
const uniq = <T,>(a: T[]) => [...new Set(a)];
/** "가나식당 (역삼점)" → "가나식당 역삼점", "다라각(Dara)" → "다라각" */
const placeName = (name: string) => name.replace(/\s*\(([^)]*)\)?/g, (_, inside: string) => (/^[가-힣\s\d]+점$/.test(inside.trim()) ? ` ${inside.trim()}` : "")).replace(/\s+/g, " ").trim() || name;

type Said = FoundDish & { ai: number };
/** 그림과 알레르기를 가져올 등록 메뉴. 일식집의 "회정식"이나 "정식"은 무엇이 나오는지 몰라서 백반으로 치지 않는다. */
function menuOf(name: string, kind: Kind | null): string | null {
  const id = baseMenu(name) ?? null;
  return id === "baekban" && kind !== "korean" && !/가정식|백반|집밥|한정식|한식/.test(name) ? null : id;
}
/** AI마다 조금씩 다르게 적은 같은 메뉴를 하나로 묶는다 */
function mergeDishes(shop: string, said: Said[], kind: Kind | null): Dish[] {
  const groups = new Map<string, Said[]>();
  for (const d of said) { const k = key(d.name); const g = groups.get(k); if (g) g.push(d); else groups.set(k, [d]); }
  const list = [...groups].map(([k, g]) => {
    // 한 사람 값을 먼저 쓰고, 없을 때만 "2인"이나 "소"가 붙은 값을 쓴다
    const all = g.filter((d) => d.price !== null), one = all.filter((d) => !d.per), priced = one.length ? one : all;
    // 값이 AI마다 다르면 많이 나온 쪽, 같으면 비싼 쪽을 적는다. 가서 더 비싸면 곤란하니까.
    const votes = new Map<number, number>();
    for (const d of priced) votes.set(d.price!, (votes.get(d.price!) ?? 0) + 1);
    const price = [...votes].sort((a, b) => b[1] - a[1] || (one.length ? b[0] - a[0] : a[0] - b[0]))[0]?.[0] ?? null;
    const best = (priced.length ? priced.filter((d) => d.price === price) : g).sort((a, b) => a.quote.length - b.quote.length)[0];
    return { k, name: best.name, price, upto: best.upto, per: best.per, when: g.find((d) => d.when && d.when !== "side")?.when ?? (g.every((d) => d.when === "side") ? "side" : null), ais: uniq(g.map((d) => d.ai)), quote: best.quote, by: best.ai };
  });
  const kept = dropVague(list.map((d) => ({ ...d, name: d.k, label: d.name })));
  for (const gone of list.filter((d) => !kept.some((x) => x.k === d.k))) {
    const to = kept.filter((x) => x.k.endsWith(gone.k) || x.k.startsWith(gone.k)).sort((a, b) => Number(b.price !== null) - Number(a.price !== null))[0];
    if (to) to.ais = uniq([...to.ais, ...gone.ais]);
  }
  return kept.map((d): Dish => ({
    id: shortId(`${shop}|${d.k}`), name: d.label, menu: menuOf(d.label, kind), ...(d.price !== null && { price: d.price }), ...(d.upto && { upto: d.upto }), ...(d.per && { per: d.per }), ...(d.when && { when: d.when }), ais: d.ais.sort((a, b) => a - b), quote: d.quote, by: d.by,
  })).sort((a, b) => Number(!!b.price) - Number(!!a.price) || b.ais.length - a.ais.length).slice(0, 8);
}

export const kindOfQuestion = (r: GrResult["question"]): Kind | null =>
  KINDS.find((k) => r.slug.startsWith(k.leaf) || r.categories?.includes(k.leaf) || r.slug.startsWith(`${k.key}-dining`))?.key ?? null;

/** before: 지난주 것. 있으면 새로 나온 메뉴를 표시한다. */
export function buildBoard(area: string, results: GrResult[], before?: Board | null): Board {
  const board: Board = { area, week: "", measured: "", ais: [], asks: [], shops: [] };
  const aiAt = (name: string) => { let i = board.ais.indexOf(name); if (i < 0) i = board.ais.push(name) - 1; return i; };
  interface Bag { slug: string; name: string; ask: number; ais: number[]; said: Said[]; range?: [number, number]; open: number[] | null; closed: number[]; dinner: boolean }
  const bags = new Map<string, Bag>(), told: { shops: Set<string>; priced: Set<string> }[] = [];

  for (const r of results) {
    if (!r.week_start || /창업/.test(r.question.text)) continue; // 창업: 먹을 곳이 아니라 차릴 곳을 묻는 질문
    if (r.week_start > board.week) board.week = r.week_start;
    const names = new Map((r.models ?? []).map((m) => [m.model_id, aiName(m.model_id, m.name, m.provider)]));
    const ask = board.asks.push({ slug: r.question.slug, text: r.question.text, kind: kindOfQuestion(r.question), week: r.week_start, ais: 0, named: 0 }) - 1;
    const asked = area === NATION ? ASKED.find(([re]) => re.test(r.question.text))?.[1] : undefined;
    const named = new Set<string>();
    for (const a of r.responses) {
      if (a.status !== "ok" || !a.response_text) continue;
      const ai = aiAt(names.get(a.model_id) ?? aiName(a.model_id));
      board.asks[ask].ais++;
      const day = (a.measured_at ?? "").slice(0, 10);
      if (day > board.measured) board.measured = day;
      const tell = (told[ai] ??= { shops: new Set(), priced: new Set() });
      const people = a.entities.map((e) => ({ slug: e.slug ?? e.id ?? e.name, name: e.name })).filter((e) => !NOT_PLACE.test(e.name) && !isTown(e.name));
      for (const e of people) {
        named.add(e.slug); tell.shops.add(e.slug);
        const bag = bags.get(e.slug) ?? bags.set(e.slug, { slug: e.slug, name: e.name, ask, ais: [], said: [], open: null, closed: [], dinner: false }).get(e.slug)!;
        if (!bag.ais.includes(ai)) bag.ais.push(ai);
      }
      const found = readAnswer(a.response_text, people);
      for (const f of found) {
        const bag = bags.get(f.slug)!;
        bag.said.push(...f.dishes.map((d) => ({ ...d, ai })));
        bag.range ??= f.range ?? undefined;
        if (f.range || f.dishes.some((d) => d.price !== null)) tell.priced.add(f.slug);
        if (f.open) bag.open = uniq([...(bag.open ?? []), ...f.open]);
        bag.closed.push(...f.closed); bag.dinner ||= f.dinnerOnly;
      }
      if (asked) for (const e of people) {
        const bag = bags.get(e.slug)!;
        if (!bag.said.some((d) => baseMenu(d.name) === baseMenu(asked))) bag.said.push({ name: asked, price: null, upto: null, per: null, when: null, quote: `“${r.question.text}”라고 물었을 때 이 이름을 말함`, ai });
      }
    }
    board.asks[ask].named = named.size;
  }

  const old = before && before.week < board.week ? new Set(before.shops.flatMap((s) => s.dishes.map((d) => d.id))) : null;
  for (const b of bags.values()) {
    const dishes = mergeDishes(b.slug, b.said, board.asks[b.ask].kind);
    if (!dishes.length) continue; // 이름만 나오고 메뉴가 없는 가게는 싣지 않는다
    if (old) for (const d of dishes) if (!old.has(d.id)) d.fresh = true;
    const week = [1, 2, 3, 4, 5], shut = week.filter((d) => (b.open && !b.open.includes(d)) || (b.dinner && !b.open?.some((o) => o >= 1 && o <= 5)));
    // 점심 메뉴를 말한 가게가 닷새 내내 점심에 닫는다고 나오면 시간 쪽을 믿지 않는다
    const wrong = shut.length === 5 && b.said.some((d) => d.when === "lunch"), weekdays = week.filter((d) => b.closed.includes(d) || (!wrong && shut.includes(d)));
    board.shops.push({ slug: b.slug, name: placeName(b.name), ask: b.ask, ais: b.ais.sort((x, y) => x - y), dishes, ...(b.range && { range: b.range }), ...((weekdays.length || week.every((d) => b.open?.includes(d))) && { closed: weekdays }) });
  }
  board.told = told.map((t) => ({ shops: t.shops.size, priced: t.priced.size }));
  board.shops.sort((a, b) => b.ais.length - a.ais.length || b.dishes.filter((d) => d.price).length - a.dishes.filter((d) => d.price).length || a.slug.localeCompare(b.slug));
  return board;
}
