import "server-only";
import { CUISINES, MENUS, type Cuisine } from "@/data/menus";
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

const FOOD = /한식|중식|일식|양식|분식|아시안|아시아|음식|맛집|외식|식당|밀키트|간편식|도시락|샐러드|식단|메뉴|국밥|면 요리|치킨|피자|버거/;
/** 음식 카테고리 중 질문이 많은 말단부터 고른다. GENRANK_CATEGORIES로 직접 지정할 수 있다. */
export function chooseCategories(all: GrCategory[], fixed = process.env.GENRANK_CATEGORIES, max = 6) {
  if (fixed) { const keys = fixed.split(",").map((s) => s.trim()); return all.filter((c) => keys.includes(c.key)).slice(0, max); }
  const parents = new Set(all.map((c) => c.parent_key));
  return all.filter((c) => !parents.has(c.key) && c.questions > 0 && FOOD.test(c.name_ko)).sort((a, b) => b.questions - a.questions).slice(0, max);
}
export const cuisineOf = (name: string): Cuisine | null =>
  CUISINES.find((c) => name.includes(c)) ?? (/아시아|베트남|태국/.test(name) ? "아시안" : /샐러드|다이어트|식단/.test(name) ? "가벼운 한 끼" : /피자|버거|치킨|파스타/.test(name) ? "양식" : null);

/** 답변 원문에 메뉴 이름이 나오는지. "…이라면"의 "라면" 같은 오탐을 막으려고 두 글자는 앞 글자를 확인한다. */
export function mentions(text: string, names: string[]) {
  return names.some((raw) => {
    const n = raw.replace(/\s+/g, "");
    if (n.length < 2) return false;
    const src = [...n].map((ch) => ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s?");
    return new RegExp(n.length === 2 ? `(?<![가-힣])${src}` : src).test(text);
  });
}

export function toSignals(results: GrResult[], cats: Pick<GrCategory, "key" | "name_ko">[]): Signals {
  const byMenu = new Map<string, Set<string>>(), models = new Set<string>();
  const brands = new Map<Cuisine, Map<string, Set<string>>>();
  const menuNames = new Set(MENUS.flatMap((m) => [m.name, ...m.aliases]).map((n) => n.replace(/\s+/g, "")));
  let week: string | null = null;
  for (const r of results) {
    if (!week || r.week_start > week) week = r.week_start;
    const cuisines = new Set(cats.filter((c) => r.question.categories.includes(c.key)).map((c) => cuisineOf(c.name_ko)).filter((c): c is Cuisine => !!c));
    for (const a of r.responses) {
      if (a.status !== "ok" || !a.response_text) continue;
      models.add(a.model_id);
      for (const m of MENUS) if (mentions(a.response_text, [m.name, ...m.aliases])) (byMenu.get(m.id) ?? byMenu.set(m.id, new Set()).get(m.id)!).add(a.model_id);
      for (const c of cuisines) for (const e of a.entities) {
        if (menuNames.has(e.name.replace(/\s+/g, ""))) continue;
        const list = brands.get(c) ?? brands.set(c, new Map()).get(c)!;
        (list.get(e.name) ?? list.set(e.name, new Set()).get(e.name)!).add(a.model_id);
      }
    }
  }
  return {
    week, total: models.size,
    counts: Object.fromEntries([...byMenu].map(([k, v]) => [k, v.size])),
    brands: Object.fromEntries([...brands].map(([c, list]) => [c, [...list].map(([name, s]) => ({ name, count: s.size })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 5)])),
  };
}

/** 한 번에 최대 8번 호출하고 질문은 40개까지만 읽는다. 기본 키 한도(분당 10, 하루 100) 안이다. */
export async function syncGenRank(db: Db) {
  const { categories } = await get<{ categories: GrCategory[] }>("/categories", { limit: "1000" });
  const cats = chooseCategories(categories);
  if (!cats.length) throw new Error("음식 카테고리를 찾지 못함. npm run genrank:check로 확인하고 GENRANK_CATEGORIES를 지정");
  const per = Math.floor(40 / cats.length);
  const slugs = new Set<string>();
  for (const c of cats) {
    const q = await get<{ questions: { slug: string; status: string }[] }>(`/categories/${encodeURIComponent(c.key)}/questions`, { limit: String(per * 2) });
    q.questions.filter((x) => x.status === "active").slice(0, per).forEach((x) => slugs.add(x.slug));
  }
  if (!slugs.size) throw new Error("읽을 수 있는 질문이 없음");
  const { results } = await get<{ results: GrResult[] }>("/questions/results", { slugs: [...slugs].join(",") });
  const signals = toSignals(results, cats);
  if (!signals.total) throw new Error("답변이 비어 있음. 이전 데이터를 유지함");
  await db.query("INSERT INTO ai_signals (id, data) VALUES (1, $1::jsonb) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()", [JSON.stringify(signals)]);
  return { week: signals.week, ai: signals.total, menus: Object.keys(signals.counts).length, questions: results.length, categories: cats.map((c) => c.name_ko) };
}
