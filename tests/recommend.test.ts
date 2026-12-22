import { expect, test } from "vitest";
import { ALLERGENS } from "@/data/ingredients";
import { MENUS } from "@/data/menus";
import { WEIGHTS, guessBase, pick, rank, type Input } from "@/lib/recommend";
import { buildReport } from "@/lib/report";
import { addDays, slotAt, weekStart } from "@/lib/date";
import { EMPTY_SIGNALS, MODES, type Meal } from "@/lib/types";

const today = "2026-12-22";
const meal = (ago: number, menuId: string | null, name = "x", extra: Partial<Meal> = {}): Meal =>
  ({ id: crypto.randomUUID(), date: addDays(today, -ago), slot: "점심", menuId, name: menuId ? MENUS.find((m) => m.id === menuId)!.name : name, source: "self", mode: "일반", place: "out", ...extra });
const base: Input = { meals: [], profile: { allergies: [], dislikes: [] }, mode: "일반", place: "out", signals: EMPTY_SIGNALS, today };

test("모드 점수 합계는 100", () => { for (const m of MODES) expect(Object.values(WEIGHTS[m]).reduce((a, b) => a + b)).toBe(100); });

test("어떤 모드와 장소에서도 알레르기 메뉴는 나오지 않는다", () => {
  for (const a of ALLERGENS) for (const mode of MODES) for (const place of ["out", "home"] as const) {
    const { list } = rank({ ...base, mode, place, profile: { allergies: [a], dislikes: [] } });
    expect(list.filter((x) => x.menu.allergens.includes(a))).toEqual([]);
  }
});
test("알레르기를 모두 고르면 억지로 추천하지 않는다", () => {
  const { list, relaxed } = rank({ ...base, profile: { allergies: [...ALLERGENS], dislikes: [] } });
  expect(list).toEqual([]); expect(relaxed).toBe(false); expect(pick(list)).toBeNull();
});
test("못 먹는 재료와 어제 먹은 메뉴를 뺀다", () => {
  const { list } = rank({ ...base, meals: [meal(1, "pizza"), meal(0, null, "돈까스")], profile: { allergies: [], dislikes: ["오이", "고수"] } });
  const ids = list.map((x) => x.menu.id);
  expect(ids).not.toContain("pizza"); expect(ids).not.toContain("donkatsu"); expect(ids).not.toContain("pho"); expect(ids).not.toContain("poke");
});
test("집에서 고르면 조리법이 있는 메뉴만", () => { expect(rank({ ...base, place: "home" }).list.every((x) => x.menu.recipe)).toBe(true); });
test("모드 조건을 지키고, 후보가 모자라면 넓혔다고 알린다", () => {
  expect(rank({ ...base, mode: "프로틴" }).list.every((x) => x.menu.protein >= 30)).toBe(true);
  expect(rank({ ...base, mode: "다이어트" }).list.every((x) => x.menu.kcal <= 650)).toBe(true);
  const r = rank({ ...base, mode: "치팅", place: "home", profile: { allergies: ["돼지고기", "닭고기", "소고기", "달걀", "우유"], dislikes: [] } });
  expect(r.relaxed).toBe(true); expect(r.list.length).toBeGreaterThan(0);
});
test("면을 계속 먹었으면 1등은 면이 아니다. 등록 안 된 음식도 반영한다", () => {
  const { list } = rank({ ...base, meals: [meal(1, null, "들기름막국수"), meal(2, "udon"), meal(3, "ramen")] });
  expect(list[0].menu.base).not.toBe("면"); expect(guessBase("들기름막국수")).toBe("면"); expect(guessBase("굴국밥")).toBe("국물");
});
test("AI가 많이 말한 메뉴는 점수가 오른다. 데이터가 없으면 AI 문구도 없다", () => {
  const at = (s: Input["signals"]) => rank({ ...base, signals: s }).list.find((x) => x.menu.id === "burger")!;
  const none = at(EMPTY_SIGNALS), low = at({ ...EMPTY_SIGNALS, total: 6 }), high = at({ ...EMPTY_SIGNALS, total: 6, counts: { burger: 6 } });
  expect(high.score - low.score).toBeCloseTo(25); expect(high.reasons.join()).toContain("AI 6개 중 6개"); expect(none.reasons.join()).not.toContain("AI");
  const spot = { ...EMPTY_SIGNALS, total: 6, week: "2026-12-20", places: { burger: [{ name: "가나버거", count: 5 }] } };
  expect(at(spot).reasons).toContain("AI 6개 중 5개가 같은 가게를 꼽음"); // 사먹기
  const home = rank({ ...base, place: "home", signals: spot }).list.flatMap((x) => x.reasons); expect(home.join()).not.toContain("가게"); // 집에서는 가게가 상관없다
});
test("먹은 메뉴는 2주에 걸쳐 점수가 돌아온다", () => {
  const score = (days: number) => rank({ ...base, meals: [meal(days, "burger")] }).list.find((x) => x.menu.id === "burger")!.score;
  expect(score(5)).toBeLessThan(score(10)); expect(score(10)).toBeLessThan(score(20));
});
test("이미 본 메뉴는 다시 뽑지 않는다", () => {
  const { list } = rank(base); const seen: string[] = [];
  for (let i = 0; i < list.length; i++) { const p = pick(list, seen, () => 0.99)!; expect(seen).not.toContain(p.menu.id); seen.push(p.menu.id); }
  expect(pick(list, seen)).toBeNull();
});
test("일치율은 추천을 받고 기록까지 한 끼니로만 계산한다", () => {
  const from = weekStart(today); // 월요일 12/21
  const recs = [{ date: today, slot: "점심" as const, menuIds: ["pizza", "sushi"] }, { date: from, slot: "점심" as const, menuIds: ["udon"] }, { date: from, slot: "저녁" as const, menuIds: ["pho"] }];
  const r = buildReport([meal(0, "sushi"), meal(1, "bibimbap"), meal(0, "pho", "", { slot: "아침" })], recs, from);
  expect([r.answered, r.matched, r.rate, r.meals]).toEqual([2, 1, 50, 3]);
  expect(buildReport([], [], from).rate).toBeNull();
  expect(buildReport([meal(0, null, "엄마 손맛")], [], from).avg).toBeNull();
});
test("날짜와 끼니", () => {
  expect(weekStart("2026-12-27")).toBe("2026-12-21"); expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(slotAt(new Date(2026, 11, 22, 12))).toBe("점심"); expect(slotAt(new Date(2026, 11, 22, 1))).toBe("야식");
});
test("기록이 없어도 날마다 다른 후보가 나온다", () => {
  const top = (today: string) => rank({ ...base, today }).list.slice(0, 5).map((x) => x.menu.id).join();
  expect(new Set(["2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25"].map(top)).size).toBe(4);
  expect(top(today)).toBe(top(today));
});
