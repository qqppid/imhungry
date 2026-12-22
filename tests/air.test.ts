import { describe, expect, test } from "vitest";
import { ON_AIR, airScript, isAirTime, sayWon, spoken } from "@/lib/air";
import { KINDS } from "@/lib/areas";
import { buildBoard } from "@/lib/board";
import { NO_WANT, cellsOf, lunches, planWeek } from "@/lib/plan";
import { result } from "../scripts/mock-answers.mjs";

// 지어낸 가게와 답변. scripts/mock-answers.mjs 참고
const AREA = "seoul-gangnam", cands = lunches([buildBoard(AREA, KINDS.flatMap((k) => result(`places-dining-${k.key}--${AREA}`, "2027-01-17") ?? []))]);
const week = (monday: string) => cellsOf(planWeek(monday, cands, NO_WANT, AREA)), cells = week("2027-01-18"); // 쉬는 날이 없는 주
const text = (today: string, list = cells) => airScript(AREA, list, today).map((l) => l.text);

describe("점심 방송 대본", () => {
  test("평일에는 그날 메뉴, 가게, AI가 한 말, 내일 메뉴를 차례로 읽는다", () => {
    const [mon, tue] = cells, p = mon.pick!, lines = text(mon.date);
    expect(lines[0]).toBe("강남 점심 방송입니다."); expect(lines[1]).toBe(`오늘 1월 18일 월요일 점심은 ${mon.title}입니다.`);
    expect(lines[2]).toContain(p.shop.name); expect(lines[3]).toMatch(/이렇게 답했습니다|말한 가게입니다/);
    expect(lines[4]).toBe(`내일은 ${tue.title}입니다.`); expect(lines.at(-1)).toContain("맛있게 드십시오");
  });
  test("금요일에는 다음 식단이 나오는 날을, 주말에는 다음 주 닷새를 알린다", () => {
    expect(text("2027-01-22")).toContain("다음 식단은 1월 25일 월요일에 나옵니다.");
    const lines = airScript(AREA, cells, "2027-01-17"); expect(lines.slice(1, 6).map((l) => l.date)).toEqual(cells.map((c) => c.date)); expect(lines[1].text).toContain(`월요일은 ${cells[0].title}`);
  });
  test("쉬는 날에는 가게를 권하지 않는다", () => {
    const xmas = week("2026-12-21"), lines = text("2026-12-25", xmas);
    expect(lines[1]).toMatch(/^오늘 12월 25일 금요일은 성탄절이라 쉽니다\./); expect(lines.some((l) => l.startsWith("가게는"))).toBe(false); expect(text("2026-12-24", xmas)).toContain("내일은 성탄절이라 쉽니다.");
  });
  test("문장으로 끝나는 답만 그대로 읽고, 줄줄이 적은 답은 몇이 말했는지만 읽는다", () => {
    const say = (quote: string, ais: number[]) => { const p = cells[0].pick!; return text("2027-01-18", [{ ...cells[0], pick: { ...p, by: "네이버 AI 브리핑", dish: { ...p.dish, quote }, shop: { ...p.shop, ais } } }, ...cells.slice(1)])[3]; };
    expect(say("국밥은 9,000원이에요.", [0, 1])).toBe("네이버 AI 브리핑은 이렇게 답했습니다. “국밥은 9,000원이에요.”");
    expect(say("○○길 12 · 4.5 · 국밥 9,000원", [0, 1, 2])).toBe("AI 셋이 말한 가게입니다."); expect(say("대표 메뉴: 국밥, 만두", [0])).toBe("네이버 AI 브리핑이 말한 가게입니다.");
  });
  test("고를 메뉴가 없어도 대본이 비지 않는다", () => {
    const none = cellsOf(planWeek("2027-01-18", [], NO_WANT, AREA)); expect(text("2027-01-18", none)[1]).toContain("아직 정하지 못했습니다"); expect(text("2027-01-18", none)).toContain("내일 점심은 아직 정하지 못했습니다.");
  });
  test("읽는 줄이 가리키는 날은 식판에 있는 날이다", () => {
    for (const today of ["2027-01-17", ...cells.map((c) => c.date)]) for (const l of airScript(AREA, cells, today)) if (l.date) expect(cells.some((c) => c.date === l.date)).toBe(true);
  });
});

test("값을 말로 풀어 읽는다", () => {
  expect([15000, 10000, 9500, 12000, 27900, 110000, 1000].map(sayWon)).toEqual(["만 오천 원", "만 원", "구천오백 원", "만 이천 원", "이만 칠천구백 원", "십일만 원", "천 원"]);
  expect(spoken("값은 15,000원입니다.")).toBe("값은 만 오천 원입니다."); expect(spoken("12,000~18,000원")).toBe("만 이천 원에서 만 팔천 원"); expect(spoken("7,000원대")).toBe("칠천 원대"); expect(spoken("2만~3만 원대")).toBe("2만에서 3만 원대");
  expect(spoken("네이버 AI탭은 “국밥(보통)이 9000원”이라고 했습니다.")).toBe("네이버 에이아이탭은 국밥이 구천 원이라고 했습니다."); expect(spoken("국밥(9,000원), 만두(3개 4,000원…")).toBe("국밥 구천 원, 만두 3개 사천 원"); expect(spoken("ChatGPT와 Claude, Gemini")).toBe("챗지피티와 클로드, 제미나이");
});

test("가게를 고른 평일 11시 50분에만 저절로 방송한다", () => {
  const at = (d: number, h: number, m: number) => new Date(2027, 0, d, h, m, 20), [h, m] = ON_AIR.split(":").map(Number);
  expect(isAirTime(at(18, h, m), cells, "2027-01-18")).toBe(true); expect(isAirTime(at(18, h, m - 1), cells, "2027-01-18")).toBe(false); expect(isAirTime(at(18, h, m + 1), cells, "2027-01-18")).toBe(false);
  expect(isAirTime(at(17, h, m), cells, "2027-01-17")).toBe(false); // 일요일
  expect(isAirTime(new Date(2026, 11, 25, h, m), week("2026-12-21"), "2026-12-25")).toBe(false); // 성탄절
});
