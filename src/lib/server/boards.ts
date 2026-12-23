import "server-only";
import { cache } from "react";
import { NATION, areaOfShop } from "@/lib/areas";
import type { Board, Shop } from "@/lib/board";
import type { Found, KindFound, MenuFound } from "@/lib/found";
import { EMPTY_SIGNALS, type Signals } from "@/lib/types";
import { DbMissing, getDb } from "./db";

/** 내 컴퓨터에서 빌드할 때는 내장 DB를 여러 작업이 한꺼번에 열 수 없어 읽지 않는다. 첫 방문 때 채워진다. */
const building = process.env.NEXT_PHASE === "phase-production-build";

async function rows<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  if (building && !process.env.DATABASE_URL) return [];
  try { return (await (await getDb()).query<T>(sql, params)).rows; } catch (e) {
    // 빌드는 DB 때문에 멈추지 않게 하고, 운영 중에는 던져서 먼저 만든 페이지가 계속 보이게 한다
    if (building || e instanceof DbMissing) { console.error("저장된 답변을 읽지 못함", e instanceof Error ? e.message : e); return []; }
    throw e;
  }
}
const latest = async <T,>(kind: string, key: string) => (await rows<{ data: T }>("SELECT data FROM boards WHERE kind = $1 AND key = $2 ORDER BY week DESC LIMIT 1", [kind, key]))[0]?.data ?? null;

/** 한 동네의 가장 최근 답변 */
export const loadBoard = cache((area: string) => latest<Board>("area", area));
export const loadNation = () => loadBoard(NATION);
/** 그날까지 나온 답변을 새것부터. 공유한 식단표와 지난주 일정을 다시 그릴 때 쓴다. */
export const loadBoards = cache(async (area: string, until: string, n = 3) => (await rows<{ data: Board }>("SELECT data FROM boards WHERE kind = 'area' AND key = $1 AND week <= $2 ORDER BY week DESC LIMIT $3", [area, until, n])).map((r) => r.data));
/** 가게 하나와 그 가게가 나온 답변. 주소에 동네가 없는 가게(프랜차이즈 등)는 전체에서 찾는다. */
export const loadShop = cache(async (slug: string): Promise<{ board: Board; shop: Shop } | null> => {
  const area = areaOfShop(slug), near = area ? await loadBoard(area) : null, hit = near?.shops.find((s) => s.slug === slug);
  if (near && hit) return { board: near, shop: hit };
  const board = (await rows<{ data: Board }>("SELECT data FROM boards WHERE kind = 'area' AND data->'shops' @> $1::jsonb ORDER BY week DESC LIMIT 1", [JSON.stringify([{ slug }])]))[0]?.data;
  const shop = board?.shops.find((s) => s.slug === slug);
  return board && shop ? { board, shop } : null;
});
/** 예전에 셈해 둔 것에는 없는 칸이 있다. 다음에 답변을 확인할 때 다시 셈해 채운다. */
type Later = "agree" | "jajang" | "told" | "rest";
export const loadFound = cache(async (): Promise<Found | null> => { const f = await latest<Omit<Found, Later> & Partial<Pick<Found, Later>>>("found", NATION); return f && { ...f, prices: f.prices.map((p) => ({ ...p, five: p.five ?? null })), agree: f.agree ?? { by: [], full: [] }, jajang: f.jajang ?? null, told: f.told ?? [], rest: f.rest ?? { shops: 0, by: [] } }; });
/** 메뉴마다 [중간값, 셈한 값의 수]. 식권에서 그 가게 값과 견준다. 예전에 셈한 것은 수를 몰라서 0으로 둔다. */
export const loadMids = cache(async (): Promise<Record<string, [mid: number, n: number]>> => Object.fromEntries(
  (await rows<{ key: string; mid: number | null; n: number | null; refs: number }>("SELECT DISTINCT ON (key) key, (data->>'mid')::int AS mid, (data->>'n')::int AS n, jsonb_array_length(data->'refs') AS refs FROM boards WHERE kind = 'menu' ORDER BY key, week DESC")).flatMap((r) => (r.mid && (r.n ?? r.refs) >= 5 ? [[r.key, [r.mid, r.n ?? 0]]] : []))));
export const loadMenuFound = cache(async (id: string) => { const f = await latest<Omit<MenuFound, "n" | "all"> & Partial<MenuFound>>("menu", id); return f && { ...f, n: f.n ?? 0, all: f.all ?? [] }; });
export const loadKind = cache((kind: string) => latest<KindFound>("kind", kind));
/** 뽑기 점수에만 쓰므로 읽지 못해도 화면은 그대로 보여 준다 */
export const loadSignals = cache(async (): Promise<Signals> => {
  try { return { ...EMPTY_SIGNALS, ...(await rows<{ data: Signals }>("SELECT data FROM ai_signals WHERE id = 1"))[0]?.data }; } catch { return EMPTY_SIGNALS; }
});

/** 답변이 있는 동네. 목록과 사이트맵에 쓴다. */
export const loadAreas = cache(() => rows<{ area: string; week: string; kinds: string[]; shops: number }>(
  `SELECT DISTINCT ON (key) key AS area, week, jsonb_array_length(data->'shops')::int AS shops, ARRAY(SELECT a->>'kind' FROM jsonb_array_elements(data->'asks') a) AS kinds
   FROM boards WHERE kind = 'area' AND key <> $1 ORDER BY key, week DESC`, [NATION]));
export const loadShops = cache(() => rows<{ slug: string; dishes: number; area: string; week: string }>(
  `SELECT s->>'slug' AS slug, jsonb_array_length(s->'dishes')::int AS dishes, b.key AS area, b.week FROM
   (SELECT DISTINCT ON (key) key, week, data FROM boards WHERE kind = 'area' ORDER BY key, week DESC) b, jsonb_array_elements(b.data->'shops') s`));
