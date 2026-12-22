import "server-only";
import { MENUS } from "@/data/menus";
import { AREAS, KINDS, NATION, questionSlug } from "@/lib/areas";
import { NOT_PLACE, buildBoard, type Board, type GrResult } from "@/lib/board";
import { addDays, measureDay } from "@/lib/date";
import { RULES } from "@/lib/extract";
import { SUMS, buildFound } from "@/lib/found";
import { seoulToday } from "@/lib/plan";
import type { Signals } from "@/lib/types";
import type { Db } from "./db";

// 문서: https://www.genrank.com/api/v2/docs.md
const BASE = process.env.GENRANK_BASE_URL ?? "https://www.genrank.com/api/v2";

export interface GrCategory { key: string; name_ko: string; level: number; parent_key: string | null; questions: number }
interface GrRegion { slug: string; leaves: { key: string }[] }
interface GrRun { week_start: string; status: "running" | "completed" | "failed" }

export class GrError extends Error {
  code: string;
  /** 다시 불러도 되는 때까지 남은 초 */
  retry: number;
  constructor(message: string, code: string, retry: number) { super(message); this.code = code; this.retry = retry; }
}
/** 왜 못 받았는지. 화면에서 까닭을 나눠 말한다: 빈 답변, 늦음, 한도, 오류 */
export type Why = "empty" | "slow" | "quota" | "down";
const whyOf = (e: unknown): Why => (e instanceof GrError ? (e.code === "EMPTY" ? "empty" : /QUOTA|LIMIT/.test(e.code) ? "quota" : "down") : e instanceof Error && e.name === "TimeoutError" ? "slow" : "down");
/** 오늘과 이번 달에 더 읽을 수 있는 질문 수. 헤더가 없으면 모르는 것으로 둔다. */
const quota = { left: Infinity };

async function get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}?${new URLSearchParams({ language: "ko", ...params })}`, {
    headers: { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` }, cache: "no-store", signal: AbortSignal.timeout(25_000),
  });
  const left = ["X-Quota-Remaining", "X-Quota-Month-Remaining"].map((h) => res.headers.get(h)).filter((v): v is string => v !== null).map(Number).filter(Number.isFinite);
  if (left.length) quota.left = Math.min(...left);
  if (!res.ok) {
    const e = (await res.json().catch(() => ({}))) as { code?: string; retry_after_seconds?: number };
    throw new GrError(`GenRank ${path} ${res.status} ${e.code ?? ""}`.trim(), e.code ?? String(res.status), Number(res.headers.get("Retry-After")) || e.retry_after_seconds || 60);
  }
  return res.json() as Promise<T>;
}
/** 분당 한도에 걸리면 기다렸다가 한 번 더 부른다 */
async function patient<T>(call: () => Promise<T>, until: number): Promise<T> {
  try { return await call(); } catch (e) {
    if (!(e instanceof GrError) || e.code !== "RATE_LIMITED" || Date.now() + e.retry * 1000 > until) throw e;
    await new Promise((r) => setTimeout(r, e.retry * 1000 + 500));
    return call();
  }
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

/** 전국 질문에서 메뉴와 가게를 말한 AI 수를 센다. 뽑기의 점수에 쓴다. */
export function toSignals(results: GrResult[]): Signals {
  const byMenu = new Map<string, Set<string>>(), models = new Set<string>(), byPlace = new Map<string, Map<string, Set<string>>>();
  const add = <K>(map: Map<K, Set<string>>, key: K, model: string) => { (map.get(key) ?? map.set(key, new Set()).get(key)!).add(model); };
  const asks: Signals["asks"] = {};
  let week: string | null = null;
  for (const r of results) {
    const asked = r.question.text, flat = asked.replace(/\s+/g, "");
    if (/창업/.test(asked)) continue; // 먹을 곳이 아니라 차릴 곳을 묻는 질문
    if (r.week_start && (!week || r.week_start > week)) week = r.week_start;
    const dishes = ASKED.filter(([re]) => re.test(asked)).flatMap(([, ids]) => ids);
    for (const id of dishes) asks[id] ??= { slug: r.question.slug, text: asked };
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
  return { week, total: models.size, counts: Object.fromEntries([...byMenu].map(([k, v]) => [k, v.size])), places: Object.fromEntries(places.filter(([, list]) => list.length)), asks };
}

// ── 여기부터 동기화. 질문이 300개쯤이라 한 번에 다 못 받을 수 있어, 어디까지 받았는지 적어 두고 이어서 받는다.

export interface SyncState {
  /** 전국 답변을 담은 주 */
  nation: string | null;
  /** 동네 답변을 담는 주 */
  region: string | null;
  /** 아직 못 받은 동네 */
  left: string[];
  /** 동네 → 물을 수 있는 업종. 사이트에 아직 공개 전이면 앞에 "-" */
  places: Record<string, string[]>;
  /** 한 번에 물을 질문 수. 답이 늦으면 줄인다. */
  size: number;
  /** 이 답변을 읽은 규칙과, 동네끼리 견줄 때 쓴 셈 */
  rules: number; sums: number;
  tried: string | null;
  /** 이때까지는 다시 부르지 않는다 */
  wait: string | null;
  error: string | null; why: Why | null;
}
const FRESH: SyncState = { nation: null, region: null, left: [], places: {}, size: 40, rules: 0, sums: 0, tried: null, wait: null, error: null, why: null };
export interface SyncResult { state: "done" | "partial" | "busy" | "wait"; week: string | null; left: number; error: string | null; why: Why | null; saved: number; next: string | null }

export async function readSync(db: Db): Promise<SyncState & { busy: boolean }> {
  const { rows } = await db.query<{ data: Partial<SyncState>; busy: boolean }>("SELECT data, COALESCE(locked_until > now(), false) AS busy FROM sync_state WHERE id = 1");
  return { ...FRESH, ...rows[0]?.data, busy: rows[0]?.busy ?? false };
}
const store = (db: Db, s: SyncState) => db.query("UPDATE sync_state SET data = $1::jsonb, updated_at = now() WHERE id = 1", [JSON.stringify(s)]);
export const putBoard = (db: Db, kind: string, key: string, week: string, data: unknown) =>
  db.query("INSERT INTO boards (kind, key, week, data) VALUES ($1, $2, $3, $4::jsonb) ON CONFLICT (kind, key, week) DO UPDATE SET data = EXCLUDED.data, updated_at = now()", [kind, key, week, JSON.stringify(data)]);
/** 저장해 둔 그 동네 답변의 가장 최근 주 */
export const newestBoard = async (db: Db, area: string) => (await db.query<{ week: string | null }>("SELECT max(week) AS week FROM boards WHERE kind = 'area' AND key = $1", [area])).rows[0].week;
async function lastBefore(db: Db, area: string, week: string) {
  const { rows } = await db.query<{ data: Board }>("SELECT data FROM boards WHERE kind = 'area' AND key = $1 AND week < $2 ORDER BY week DESC LIMIT 1", [area, week]);
  return rows[0]?.data ?? null;
}

async function newest(scope: "national" | "regional") {
  const { runs } = await get<{ runs: GrRun[] }>("/runs", { scope, weeks: "4" });
  return runs.filter((r) => r.status === "completed").map((r) => r.week_start).sort().at(-1) ?? null;
}

async function syncNation(db: Db, before: number) {
  const { categories } = await get<{ categories: GrCategory[] }>("/categories", { limit: "1000" });
  const cats = chooseCategories(categories);
  if (!cats.length) throw new Error("음식 카테고리를 찾지 못함. npm run genrank:check로 확인하고 GENRANK_CATEGORIES를 지정");
  const lists: string[][] = [];
  for (const c of cats) {
    const q = await patient(() => get<{ questions: { slug: string; status: string }[] }>(`/categories/${encodeURIComponent(c.key)}/questions`, { limit: "200" }), before);
    lists.push(q.questions.filter((x) => x.status === "active").map((x) => x.slug));
  }
  // 카테고리를 번갈아 담아 한쪽이 50개를 다 차지하지 않게 한다
  const slugs = new Set<string>();
  for (let i = 0; i < Math.max(...lists.map((l) => l.length)); i++) for (const l of lists) if (l[i] && slugs.size < 50) slugs.add(l[i]);
  if (!slugs.size) throw new Error("읽을 수 있는 질문이 없음");
  const { results } = await patient(() => get<{ results: GrResult[] }>("/questions/results", { slugs: [...slugs].join(",") }), before);
  const signals = toSignals(results);
  if (!signals.total) throw new GrError("답변이 비어 있음. 이전 데이터를 유지함", "EMPTY", 1800);
  await db.query("INSERT INTO ai_signals (id, data) VALUES (1, $1::jsonb) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()", [JSON.stringify(signals)]);
  const board = buildBoard(NATION, results);
  if (board.shops.length) await putBoard(db, "area", NATION, board.week, board);
}

/** 물을 수 있는 동네와 업종. 우리가 이름을 아는 동네만, 정해 둔 순서(서울부터)로 받는다. */
export function choosePlaces(regions: GrRegion[]): Record<string, string[]> {
  const by = new Map(regions.map((r) => [r.slug, r]));
  return Object.fromEntries(AREAS.map((a) => [a.slug, KINDS.flatMap((k) => {
    return by.get(a.slug)?.leaves.some((l) => l.key === k.leaf) ? [k.key] : [];
  })] as const).filter(([, kinds]) => kinds.length));
}
const weekOf = (list: GrResult[]) => list.map((r) => r.week_start).filter((w) => w !== null).sort().at(-1);
/** 예전에 저장한 상태에는 업종 앞에 -가 붙어 있기도 하다 */
const asksOf = (s: SyncState, area: string) => s.places[area].map((k) => questionSlug(k.replace("-", "") as (typeof KINDS)[number]["key"], area));

/** 받아 둔 동네를 모두 모아 동네끼리 견준 것과 메뉴별 가게 목록을 다시 셈한다. 셈할 답변이 없으면 false */
export async function summarize(db: Db): Promise<boolean> {
  const { rows } = await db.query<{ data: Board }>("SELECT DISTINCT ON (key) data FROM boards WHERE kind = 'area' ORDER BY key, week DESC");
  if (!rows.length) return false;
  const { found, menus, kinds } = buildFound(rows.map((r) => r.data));
  if (!found.week) return false;
  await putBoard(db, "found", NATION, found.week, found);
  for (const k of kinds) if (k.rows.length) await putBoard(db, "kind", k.kind, found.week, k);
  await db.query(`INSERT INTO boards (kind, key, week, data) SELECT 'menu', m->>'menu', $2, m FROM jsonb_array_elements($1::jsonb) m
    ON CONFLICT (kind, key, week) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`, [JSON.stringify(menus), found.week]);
  return true;
}

const MIN = 60_000, HOUR = 60 * MIN;
const later = (ms: number) => new Date(Date.now() + ms).toISOString();
/** 이번 주 것을 다 받았으면 다음 일요일 낮까지 쉬고, 아직 안 나왔으면 세 시간 뒤에 다시 본다 */
function nextCheck(s: SyncState) {
  const sunday = measureDay(seoulToday());
  return (s.nation ?? "") >= sunday && (s.region ?? "") >= sunday ? new Date(`${addDays(sunday, 7)}T12:00:00+09:00`).toISOString() : later(3 * HOUR);
}

/** 새 주가 나왔으면 받아서 저장한다. budget 안에서 받을 수 있는 만큼만 받고, 남으면 다음 호출이 이어받는다. first는 지금 누가 보고 있어서 먼저 받을 동네 */
export async function syncGenRank(db: Db, { budget = 45_000, force = false, first }: { budget?: number; force?: boolean; first?: string } = {}): Promise<SyncResult> {
  const end = Date.now() + budget;
  await db.query("INSERT INTO sync_state (id) VALUES (1) ON CONFLICT DO NOTHING");
  const now = await readSync(db);
  const out = (state: SyncResult["state"], s: SyncState, saved = 0): SyncResult => ({ state, week: s.region ?? s.nation, left: s.left.length, error: s.error, why: s.why, saved, next: s.wait });
  const rest = !force && now.rules === RULES && !!now.wait && Date.parse(now.wait) > Date.now();
  if (rest && now.sums === SUMS) return out(now.busy ? "busy" : "wait", now);
  const { rows } = await db.query<{ data: Partial<SyncState> }>("UPDATE sync_state SET locked_until = now() + interval '90 seconds' WHERE id = 1 AND (locked_until IS NULL OR locked_until < now()) RETURNING data");
  if (!rows.length) return out("busy", now);

  const { busy: _, ...start } = now, s: SyncState = { ...start, ...rows[0].data, tried: new Date().toISOString(), error: null, why: null };
  let saved = 0;
  quota.left = Infinity; // 지난번에 본 값은 날이 바뀌면 틀리다
  try {
    // 셈하는 방법만 바뀌었으면 저장해 둔 답변으로 다시 셈하고, 쉬는 때라면 여기서 끝낸다. 옛 답변을 셈하지 못해도 새 답변은 받아야 하니 멈추지 않는다.
    if (s.sums !== SUMS) {
      if (await summarize(db).catch((e) => { console.error("다시 셈하지 못함", e); return false; })) saved++;
      s.sums = SUMS; await store(db, s); if (rest) return out("wait", s, saved);
    }
    if (s.rules !== RULES) Object.assign(s, { rules: RULES, nation: null, region: null }); // 원문은 저장하지 않으니 같은 주라도 다시 받아 읽는다
    const nation = await newest("national");
    if (nation && nation !== s.nation) { await syncNation(db, end); s.nation = nation; saved++; await store(db, s); }
    const region = await newest("regional");
    if (region && region !== s.region) {
      s.places = choosePlaces((await get<{ regions: GrRegion[] }>("/regions")).regions);
      s.region = region; s.left = Object.keys(s.places); s.size = FRESH.size; await store(db, s);
    }
    if (first && s.left.includes(first)) s.left = [first, ...s.left.filter((a) => a !== first)];
    // 응답 하나를 25초까지 기다리니, 함수 제한 시간(60초)을 넘길 것 같으면 새로 묻지 않는다
    while (s.left.length && Date.now() < end - 20_000) {
      const room = Math.min(s.size, quota.left), take: string[] = [];
      let n = 0;
      for (const a of s.left) { const k = asksOf(s, a).length; if (n + k > room) break; n += k; take.push(a); }
      if (!take.length) throw new GrError("오늘 읽을 수 있는 질문을 다 씀", "QUOTA_EXCEEDED", 3 * 3600);
      const asks = take.flatMap((a) => asksOf(s, a));
      let results: GrResult[];
      try { ({ results } = await patient(() => get<{ results: GrResult[] }>("/questions/results", { slugs: asks.join(",") }), end - 5000)); } catch (e) {
        // 답이 너무 늦으면 절반씩 나눠 묻는다. 한 동네(질문 넷)보다 작게는 나누지 않는다.
        if (!(e instanceof Error && e.name === "TimeoutError") || s.size <= 5) throw e;
        s.size = Math.ceil(s.size / 2); await store(db, s); continue;
      }
      // 여러 동네가 한꺼번에 비었으면 GenRank 쪽 문제다. 다 받은 것으로 치지 않고 나중에 다시 묻는다.
      if (take.length > 1 && !weekOf(results)) throw new GrError(`동네 답변이 비어 있음: ${asks[0]} 등 ${asks.length}개`, "EMPTY", 1800);
      for (const area of take) {
        try {
          const mine = results.filter((r) => r.question.slug.endsWith(`--${area}`));
          const week = weekOf(mine);
          if (!week) continue;
          const board = buildBoard(area, mine, await lastBefore(db, area, week));
          if (board.shops.length) { await putBoard(db, "area", area, week, board); saved++; }
        } catch (e) { console.error(`${area} 답변을 정리하지 못함`, e); }
      }
      s.left = s.left.filter((a) => !take.includes(a)); await store(db, s);
    }
    if (saved) {
      await summarize(db);
      await db.query("DELETE FROM boards WHERE week < to_char(now() - interval '60 days', 'YYYY-MM-DD')");
    }
    s.wait = s.left.length ? later(20_000) : nextCheck(s);
  } catch (e) {
    s.error = e instanceof Error ? e.message : "실패"; s.why = whyOf(e);
    s.wait = later(e instanceof GrError ? Math.min(e.retry * 1000, 6 * HOUR) + MIN : 30 * MIN);
    if (saved) await summarize(db).catch((x) => console.error(x));
    console.error("GenRank 동기화 중단", s.error);
  } finally {
    await db.query("UPDATE sync_state SET data = $1::jsonb, locked_until = NULL, updated_at = now() WHERE id = 1", [JSON.stringify(s)]);
  }
  return out(s.left.length || s.error ? "partial" : "done", s, saved);
}
