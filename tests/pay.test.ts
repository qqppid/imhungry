import { describe, expect, test } from "vitest";
import { jajangSurvey, surveyOf } from "@/data/survey";
import { AREAS, KINDS } from "@/lib/areas";
import { buildBoard } from "@/lib/board";
import { buildFound } from "@/lib/found";
import { PAY, TAX_FREE, cheapest, enoughPay, isPay, lasts, nearFood, payHead, payMonth, petition, petitionText, runOut, seat, weeksOf, workdays } from "@/lib/pay";
import { NO_WANT, lunches } from "@/lib/plan";
import { result } from "../scripts/mock-answers.mjs";

// 지어낸 가게와 답변. scripts/mock-answers.mjs 참고
const boardOf = (area: string) => buildBoard(area, KINDS.flatMap((k) => result(`places-dining-${k.key}--${area}`, "2027-01-17") ?? []));
const boards = AREAS.map((a) => boardOf(a.slug)), { found } = buildFound(boards), DEC = workdays("2026-12");

describe("그달의 평일", () => {
  test("주말과 쉬는 날을 뺀다", () => {
    expect(DEC).toHaveLength(22); expect(DEC[0]).toBe("2026-12-01"); expect(DEC).not.toContain("2026-12-25"); expect(DEC.at(-1)).toBe("2026-12-31");
    expect(workdays("2027-01")).toHaveLength(20); expect(workdays("2027-02")).toHaveLength(18); // 새해 첫날, 설 연휴와 대체공휴일
  });
  test("남은 평일이 없으면 다음 달을 셈한다", () => {
    expect(["2026-12-01", "2026-12-31", "2027-01-01", "2027-01-30", "2027-01-31"].map(payMonth)).toEqual(["2026-12", "2026-12", "2027-01", "2027-02", "2027-02"]);
  });
  test("달력은 월요일부터 닷새씩 놓고, 그달이 아닌 칸은 비운다", () => {
    const w = weeksOf("2026-12"); expect(w).toHaveLength(5); expect(w[0]).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]); expect(w[4]).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", null]);
    expect(weeksOf("2027-05")[0][0]).toBe("2027-05-03"); // 1일이 토요일이면 첫 줄을 비워 두지 않는다
    for (const m of ["2026-12", "2027-01", "2027-02", "2027-03", "2027-08"]) expect(weeksOf(m).flat().filter((d) => d && workdays(m).includes(d))).toEqual(workdays(m));
  });
});

describe("식대가 며칠까지 가는지", () => {
  test("한 끼 값으로 나눠 마지막으로 먹는 날과 모자란 돈을 셈한다", () => {
    expect(lasts(200_000, 17_000, DEC)).toEqual({ times: 11, last: "2026-12-15", full: false, need: 374_000, own: 174_000, rest: 0 });
    expect(lasts(200_000, 12_000, DEC)).toMatchObject({ times: 16, last: "2026-12-22", own: 64_000 });
  });
  test("다 채우면 남는 돈을, 한 끼도 안 되면 날짜 없이 돌려준다", () => {
    expect(lasts(200_000, 9_000, DEC)).toEqual({ times: 22, last: "2026-12-31", full: true, need: 198_000, own: 0, rest: 2_000 });
    expect(lasts(50_000, 60_000, DEC)).toMatchObject({ times: 0, last: null, full: false });
  });
  test("건의할 식대는 만 원 단위로 올려서 그달을 다 채운다", () => {
    for (const price of [8_000, 13_000, 19_000, 20_050]) { const want = enoughPay(price, DEC.length); expect(want % PAY.step).toBe(0); expect(lasts(want, price, DEC).full).toBe(true); expect(lasts(want - PAY.step, price, DEC).full).toBe(false); }
  });
  test("저장해 둔 식대가 고를 수 없는 값이면 쓰지 않는다", () => { expect([200_000, 50_000, 500_000, 510_000, 40_000, 123_456, "200000", null, Number.NaN].map(isPay)).toEqual([true, true, true, false, false, false, false, false, false]); });
});

describe("동네마다 바닥나는 날", () => {
  test("모든 동네가 꼭 한 번씩, 값이 비쌀수록 먼저 나온다", () => {
    const { on, full, none } = runOut(found.prices, TAX_FREE, DEC), all = [...on.values()].flat();
    expect(all.length + full.length + none.length).toBe(found.prices.length); expect(new Set([...all, ...full, ...none].map((p) => p.area)).size).toBe(found.prices.length);
    const order = [...on].sort(([a], [b]) => a.localeCompare(b)).map(([, l]) => Math.max(...l.map((p) => p.mid))); expect(order).toEqual([...order].sort((a, b) => b - a));
    for (const [day, list] of on) for (const p of list) expect(lasts(TAX_FREE, p.mid, DEC).last).toBe(day);
  });
  test("식대를 올리면 다 채우는 동네가 늘기만 한다", () => {
    const n = [100_000, 200_000, 300_000, 400_000, 500_000].map((pay) => runOut(found.prices, pay, DEC).full.length); expect(n).toEqual([...n].sort((a, b) => a - b));
  });
  test("제목은 셈한 수에 맞춰 바뀐다", () => {
    expect(payHead([{ mid: 12_000 }, { mid: 15_000 }], "2026-12")).toBe("식대 20만 원으로 12월을 다 채우는 동네는 한 곳도 없어요");
    expect(payHead([{ mid: 9_000 }, { mid: 15_000 }], "2026-12")).toBe("식대 20만 원으로 12월을 다 채우는 동네는 2곳 가운데 1곳");
  });
});

describe("싼 다섯 집만 돌기", () => {
  const area = "seoul-gangnam", board = boards.find((b) => b.area === area)!, cands = lunches([board]), five = cheapest(cands, NO_WANT);
  test("서로 다른 다섯 집에서 가장 싼 점심을 고르고, 전국 셈과 같은 값이 나온다", () => {
    expect(five.list).toHaveLength(5); expect(new Set(five.list.map((c) => c.shop.slug)).size).toBe(5);
    const row = found.prices.find((p) => p.area === area)!; expect(row.five).toBe(five.price! < row.mid ? five.price : null);
    for (const p of found.prices) if (p.five !== null) { expect(p.five).toBeLessThan(p.mid); expect(p.five).toBeGreaterThanOrEqual(p.low.price); }
    expect(cheapest(cands, { allergies: ["밀"], dislikes: [] }).list.some((c) => c.allergens.includes("밀"))).toBe(false); expect(cheapest(cands.slice(0, 2), NO_WANT)).toEqual({ list: [], price: null });
  });
  test("식단표에는 그날 쉬는 집을 피해 앉힌다", () => {
    const dates = ["2027-01-18", "2027-01-19", "2027-01-20", "2027-01-21", "2027-01-22"], shut = (i: number, ...closed: number[]) => ({ ...five.list[i], shop: { ...five.list[i].shop, closed } });
    expect(Object.keys(seat(dates, five.list.map((_, i) => shut(i))))).toEqual(dates);
    const tight = [shut(0, 1, 2, 3, 4), shut(1, 1, 2, 3), shut(2, 1, 2), shut(3, 1), shut(4)], got = seat(dates, tight); // 앉힐 방법이 하나뿐인 다섯 집
    expect(dates.map((d) => got[d])).toEqual([4, 3, 2, 1, 0].map((i) => five.list[i].id));
    expect(Object.keys(seat(dates.slice(0, 2), [shut(0, 1, 2), shut(1, 1)]))).toEqual(["2027-01-19"]); expect(seat([], five.list)).toEqual({});
  });
});

test("조사표는 세종을 뺀 모든 동네를 그 시·도에 잇는다", () => {
  expect(AREAS.filter((a) => !surveyOf(a.slug)).map((a) => a.slug)).toEqual(["sejong"]);
  expect([surveyOf("seoul-gangnam")!.place, surveyOf("gg-pangyo")?.place, surveyOf("asan")!.place]).toEqual(["서울", "경기", "충남"]);
  for (const a of AREAS) { const s = surveyOf(a.slug); if (!s) continue; expect(jajangSurvey(a.slug)).toBe(s.won.짜장면); expect(Math.min(...Object.values(s.won))).toBe(s.won.김밥); expect(Math.max(...Object.values(s.won))).toBe(s.won.삼계탕); }
  const seoul = surveyOf("seoul-gangnam")!; expect([nearFood(19_000, seoul), nearFood(9_000, seoul), nearFood(12_400, seoul)].map((f) => f.name)).toEqual(["삼계탕", "김치찌개 백반", "냉면"]);
  expect([19_000, 15_000, 11_300].map((p) => { const f = nearFood(p, seoul); return [f.name, f.gap]; })).toEqual([["삼계탕", 0], ["냉면", 2300], ["비빔밥", -800]]); // 5% 안이면 비슷한 것으로 친다
});

describe("식대 조정 건의서", () => {
  const base = { town: "강남", today: "2026-12-23", month: "2026-12", pay: 200_000, ais: 6, week: "2026-12-20", survey: surveyOf("seoul-gangnam"), url: "https://imhungry.co.kr/area/seoul-gangnam/pay" };
  test("셈한 값과 근거를 차례로 적는다", () => {
    const p = petition({ ...base, office: "헝그리상사", way: "plan", price: 12_000, mid: { price: 17_000, n: 23 } });
    expect(p.meta).toBe("헝그리상사 · 2026년 12월 23일"); expect(p.ask).toBe("한 달 식대를 20만 원에서 27만 원으로 조정해 주십시오.");
    expect(p.why).toEqual([
      "12월 평일은 22일입니다. 20만 원은 하루 9,090원꼴입니다.",
      "AI 여섯이 강남 맛집으로 말한 가게에서 값이 적힌 점심 23개를 줄 세우면 한가운데 값이 17,000원입니다. 이 값이면 11번, 12월 15일 점심까지 먹습니다.",
      "이번 주 식단처럼 하루 12,000원꼴로 먹으면 16번, 12월 22일 점심까지 먹습니다. 남은 6일은 직원이 64,000원을 보탭니다.",
      "국가 조사의 서울 평균값(국가데이터처, 2026년 10월)으로 하루 9,090원 안에서 먹을 수 있는 것은 외식 메뉴 일곱 가운데 김밥, 짜장면, 김치찌개 백반뿐이고, 칼국수는 10,038원, 비빔밥은 12,077원입니다.",
    ]);
    expect(p.sum).toBe("하루 12,000원 × 22일 = 264,000원"); expect(p.notes.join(" ")).toMatch(/GenRank\.com이 12월 20일 주에 잰/); expect(p.notes.join(" ")).toContain("지수나 순위가 아니고");
  });
  test("중간값으로 셈하면 같은 말을 두 번 하지 않고, 조사가 없는 곳은 그 줄을 뺀다", () => {
    const p = petition({ ...base, way: "mid", price: 17_000, mid: { price: 17_000, n: 23 }, survey: null }); expect(p.why).toHaveLength(2); expect(p.why[1]).toContain("남은 11일은 직원이 174,000원을 보탭니다."); expect(p.meta).toBe("2026년 12월 23일");
  });
  test("국가 조사 값은 까닭이 될 때만 적는다", () => {
    const last = (pay: number) => petition({ ...base, pay, way: "mid", price: 30_000, mid: { price: 30_000, n: 9 } }).why.at(-1);
    expect(last(50_000)).toContain("하루 2,270원 안에서 먹을 수 있는 것은 외식 메뉴 일곱 가운데 하나도 없고, 김밥은 3,923원, 짜장면은 7,808원입니다."); expect(last(450_000)).not.toContain("국가 조사");
  });
  test("복사하는 글에 종이와 같은 말이 다 들어 있다", () => {
    const p = petition({ ...base, way: "cheap", price: 10_400, mid: { price: 17_000, n: 23 } }), t = petitionText(p);
    for (const line of [p.title, p.ask, ...p.why, p.sum, ...p.notes, base.url]) expect(t).toContain(line); expect(t).toContain("가장 싼 다섯 집만 돌며 하루 10,400원꼴로 먹어도 19번");
  });
});
