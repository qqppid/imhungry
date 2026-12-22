import "server-only";
import { AREA_BY_SLUG, NATION } from "@/lib/areas";
import type { Board } from "@/lib/board";
import { addDays } from "@/lib/date";
import { NO_WANT, cellsOf, exactWeek, firstCap, lunches, planMonday, planWeek, seoulToday, spareWeek, type Cell } from "@/lib/plan";
import { readPicks } from "@/lib/share";
import { loadBoard, loadBoards, loadNation } from "./boards";

/** 동네 답변. 점심 메뉴가 몇 개 없는 동네에만 어디에나 있는 프랜차이즈를 섞는다. */
export async function loadArea(area: string, until?: string): Promise<{ board: Board | null; brands: Board | null }> {
  const board = until ? (await loadBoards(area, until, 1))[0] ?? null : await loadBoard(area);
  const kr = lunches([board]).length < 15 ? await loadNation() : null;
  return { board, brands: kr && { ...kr, shops: kr.shops.filter((s) => kr.asks[s.ask].slug.startsWith("restaurant-brands")) } };
}
/** 아무 조건도 고르지 않은 그 주 식단. 제목, 공유 그림, 캘린더 구독이 같은 것을 쓴다. */
export async function plainWeek(area: string, today = seoulToday()): Promise<{ cells: Cell[]; week: string | null }> {
  const monday = planMonday(today), { board, brands } = await loadArea(area, monday), seed = `${area}|${monday}`, cands = lunches([board, brands]);
  return { cells: cellsOf(planWeek(monday, cands, { ...NO_WANT, cap: firstCap(monday, cands, seed) }, seed), cands.length ? [] : spareWeek(monday, NO_WANT, {}, seed)), week: board?.week ?? null };
}
/** 공유 주소에 적힌 메뉴를 그 주에 있던 답변에서 찾아 그대로 다시 차린다 */
export async function sharedWeek(params: Promise<{ area: string; week: string; picks: string }>) {
  const { area, week, picks } = await params, chosen = AREA_BY_SLUG.has(area) ? readPicks(week, picks) : null;
  if (!chosen) return null;
  const until = addDays(week, 6), boards = [...(await loadBoards(area, until)), ...(await loadBoards(NATION, until, 1))];
  const cells = cellsOf(exactWeek(week, lunches(boards), chosen), [], ["비어 있어요", "가게 정보 없음"]), lost = !cells.some((c) => c.pick);
  // 두 달이 지나 답변을 지운 식단표에는 이번 주 것을 대신 보여 준다
  return { area, monday: week, picks: chosen, cells: lost ? (await plainWeek(area)).cells : cells, lost };
}
