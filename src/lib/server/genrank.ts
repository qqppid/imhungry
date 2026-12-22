import "server-only";
import { MENUS } from "@/data/menus";
import type { Signals } from "@/lib/types";
import type { Db } from "./db";

// 문서: https://www.genrank.com/api/v2/docs.md
const BASE = process.env.GENRANK_BASE_URL ?? "https://www.genrank.com/api/v2";

export interface GrCategory { key: string; name_ko: string; level: number; parent_key: string | null; questions: number }
export interface GrResult {
  question: { slug: string; text: string; categories: string[] };
  week_start: string;
  responses: { model_id: string; status: string; response_text: string | null; entities: { name: string }[] }[];
}

async function get<T>(path: string, params: Record<string, string>): Promise<T> {
  const res = await fetch(`${BASE}${path}?${new URLSearchParams({ language: "ko", ...params })}`, {
    headers: { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` }, cache: "no-store", signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    const e = (await res.json().catch(() => ({}))) as { code?: string };
    throw new Error(`GenRank ${path} ${res.status} ${e.code ?? ""}`.trim());
  }
  return res.json() as Promise<T>;
}

/** 식당(하위에 한식·중식·일식·양식)과 외식 프랜차이즈. 2026년 12월에 실제 목록을 보고 골랐다. */
const KEYS = ["places-dining", "services-restaurant-brands"];
const FOOD = /식당|맛집|외식|한식|중식|일식|양식|분식/;
/** GENRANK_CATEGORIES > 기본 두 곳 > (둘 다 없어졌을 때만) 이름으로 찾기 */
export function chooseCategories(all: GrCategory[], fixed = process.env.GENRANK_CATEGORIES, max = 6) {
  const pick = (keys: string[]) => all.filter((c) => keys.includes(c.key)).slice(0, max);
  if (fixed) return pick(fixed.split(",").map((s) => s.trim()));
  if (pick(KEYS).length) return pick(KEYS);
  const parents = new Set(all.map((c) => c.parent_key));
  return all.filter((c) => !parents.has(c.key) && c.questions > 0 && FOOD.test(c.name_ko)).sort((a, b) => b.questions - a.questions).slice(0, max);
}

/** "치킨 프랜차이즈 순위 알려줘"처럼 메뉴를 콕 집은 질문 → 그 답에 나온 가게를 보여줄 메뉴 */
export const ASKED: [RegExp, string[]][] = [
  [/짜장면|중국집/, ["jajangmyeon", "jjamppong", "tangsuyuk"]], [/마라탕/, ["malatang"]], [/돈카츠|돈가스|돈까스/, ["donkatsu"]],
  [/라멘/, ["ramen"]], [/초밥|스시/, ["sushi"]], [/파스타/, ["tomato-pasta", "cream-pasta", "aglio-olio"]], [/스테이크/, ["steak"]],
  [/피자/, ["pizza"]], [/버거/, ["burger"]], [/치킨/, ["chicken"]], [/떡볶이/, ["tteokbokki"]], [/족발|보쌈/, ["bossam"]], [/샐러드/, ["chicken-salad", "poke"]],
];
/** 가게가 아니라 예약·지도·배달 서비스 */
const NOT_PLACE = /^(캐치테이블|다이닝코드|망고플레이트|식신|테이블링|네이버.*|카카오.*|구글.*|배달의\s?민족|쿠팡.*|요기요|인스타그램|유튜브)$/;
/** 다른 음식이나 상표 이름이라 메뉴를 말한 것으로 치지 않는 표현 */
const NOT_MENU: Record<string, RegExp> = { chicken: /치킨\s?(마요|버거|패티|텐더|너겟|까스)/g, ramyeon: /신라면/g, burger: /맥도날드|버거킹/g, sandwich: /서브웨이/g };

/** 답변 원문에 메뉴 이름이 나오는지. "…이라면"의 "라면" 같은 오탐을 막으려고 두 글자는 앞 글자를 확인한다. */
export function mentions(text: string, names: string[]) {
  return names.some((raw) => {
    const n = raw.replace(/\s+/g, "");
    if (n.length < 2) return false;
    const src = [...n].map((ch) => ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s?");
    return new RegExp(n.length === 2 ? `(?<![가-힣])${src}` : src).test(text);
  });
}

export function toSignals(results: GrResult[]): Signals {
  const byMenu = new Map<string, Set<string>>(), models = new Set<string>(), byPlace = new Map<string, Map<string, Set<string>>>();
  const add = <K>(map: Map<K, Set<string>>, key: K, model: string) => { (map.get(key) ?? map.set(key, new Set()).get(key)!).add(model); };
  let week: string | null = null;
  for (const r of results) {
    const asked = r.question.text, flat = asked.replace(/\s+/g, "");
    if (/창업/.test(asked)) continue; // 먹을 곳이 아니라 차릴 곳을 묻는 질문
    if (!week || r.week_start > week) week = r.week_start;
    const dishes = ASKED.filter(([re]) => re.test(asked)).flatMap(([, ids]) => ids);
    // 질문에 이미 나온 메뉴는 답변에 당연히 나오므로 세지 않는다
    const free = MENUS.filter((m) => ![m.name, ...m.aliases].some((n) => flat.includes(n.replace(/\s+/g, ""))));
    for (const a of r.responses) {
      if (a.status !== "ok" || !a.response_text) continue;
      models.add(a.model_id);
      for (const m of free) if (mentions(NOT_MENU[m.id] ? a.response_text.replace(NOT_MENU[m.id], " ") : a.response_text, [m.name, ...m.aliases])) add(byMenu, m.id, a.model_id);
      for (const id of dishes) for (const e of a.entities) {
        const name = e.name.replace(/\s*\([^)]*\)\s*$/, "").trim();
        if (name && !NOT_PLACE.test(name)) add(byPlace.get(id) ?? byPlace.set(id, new Map()).get(id)!, name, a.model_id);
      }
    }
  }
  // 가게는 AI 두 개 이상이 똑같이 말한 곳만 남긴다
  const places = [...byPlace].map(([id, list]) => [id, [...list].filter(([, s]) => s.size > 1).map(([name, s]) => ({ name, count: s.size })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 5)] as const);
  return { week, total: models.size, counts: Object.fromEntries([...byMenu].map(([k, v]) => [k, v.size])), places: Object.fromEntries(places.filter(([, list]) => list.length)) };
}

/** 목록 1번, 카테고리마다 1번, 답변 1번 호출하고 질문은 50개까지만 읽는다. 기본 키 한도(분당 10, 하루 100) 안이다. */
export async function syncGenRank(db: Db) {
  const { categories } = await get<{ categories: GrCategory[] }>("/categories", { limit: "1000" });
  const cats = chooseCategories(categories);
  if (!cats.length) throw new Error("음식 카테고리를 찾지 못함. npm run genrank:check로 확인하고 GENRANK_CATEGORIES를 지정");
  const lists: string[][] = [];
  for (const c of cats) {
    const q = await get<{ questions: { slug: string; status: string }[] }>(`/categories/${encodeURIComponent(c.key)}/questions`, { limit: "200" });
    lists.push(q.questions.filter((x) => x.status === "active").map((x) => x.slug));
  }
  // 카테고리를 번갈아 담아 한쪽이 50개를 다 차지하지 않게 한다
  const slugs = new Set<string>();
  for (let i = 0; i < Math.max(...lists.map((l) => l.length)); i++) for (const l of lists) if (l[i] && slugs.size < 50) slugs.add(l[i]);
  if (!slugs.size) throw new Error("읽을 수 있는 질문이 없음");
  const { results } = await get<{ results: GrResult[] }>("/questions/results", { slugs: [...slugs].join(",") });
  const signals = toSignals(results);
  if (!signals.total) throw new Error("답변이 비어 있음. 이전 데이터를 유지함");
  await db.query("INSERT INTO ai_signals (id, data) VALUES (1, $1::jsonb) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()", [JSON.stringify(signals)]);
  return { week: signals.week, ai: signals.total, menus: Object.keys(signals.counts).length, places: Object.keys(signals.places).length, questions: results.length, categories: cats.map((c) => c.name_ko) };
}
