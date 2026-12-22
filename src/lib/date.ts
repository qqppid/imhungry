import type { Slot } from "./types";

/** 기기 시간 기준 YYYY-MM-DD. toISOString은 UTC라 쓰지 않는다. */
export const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const fromKey = (k: string) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k: string, n: number) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d); };
/** GenRank가 그 주를 재기 시작한 일요일 */
export const measureDay = (k: string) => addDays(k, -fromKey(k).getDay());
/** 그 주 월요일 */
export const weekStart = (k: string) => addDays(k, -((fromKey(k).getDay() + 6) % 7));
export const label = (k: string) => fromKey(k).toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "short" });

export function slotAt(d: Date): Slot {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 4 && h < 10.5) return "아침";
  if (h >= 10.5 && h < 16) return "점심";
  if (h >= 16 && h < 21.5) return "저녁";
  return "야식";
}
