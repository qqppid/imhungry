import { describe, expect, test } from "vitest";
import { KINDS } from "@/lib/areas";
import { buildBoard } from "@/lib/board";
import { FLIPS, START, WAIT, flipText, howMany, lean, nth, play, poseOf, saidBy, serveLine, setLine, tables, type Game } from "@/lib/flip";
import { NO_WANT, canEat, lunches, planWeek, type Cand } from "@/lib/plan";
import { result } from "../scripts/mock-answers.mjs";

// 지어낸 가게와 답변. scripts/mock-answers.mjs 참고
const AREA = "seoul-gangnam", cands = lunches([buildBoard(AREA, KINDS.flatMap((k) => result(`places-dining-${k.key}--${AREA}`, "2027-01-17") ?? []))]);
const days = planWeek("2027-01-18", cands, NO_WANT, AREA), wed = days[2], first = wed.pick!, others = days.flatMap((d) => (d.pick && d !== wed ? [d.pick] : []));
const lay = (more: Partial<Parameters<typeof tables>[3]> = {}, list = cands, want = NO_WANT) => tables(wed.date, list, want, { first, others, seed: AREA, ...more });

describe("차례로 차릴 상", () => {
  test("첫째 상은 식단표의 그날 메뉴고, 세 번 엎으면 막상이 나온다", () => {
    const t = lay(); expect(t).toHaveLength(FLIPS + 1); expect(t[0]).toBe(first); expect(t.map((_, i) => nth(i, t.length))).toEqual(["첫째 상", "둘째 상", "셋째 상", "막상"]);
    expect(lay()).toEqual(t); // 다시 열어도 같은 상
  });
  test("같은 가게나 같은 메뉴를 두 번 차리지 않고, 다음 상은 앞의 상과 다르게 차린다", () => {
    const t = lay(); expect(new Set(t.map((c) => c.shop.slug)).size).toBe(t.length); expect(new Set(t.map((c) => c.menu.id)).size).toBe(t.length);
    for (const c of t.slice(1, -1)) expect(t.slice(0, t.indexOf(c)).every((o) => o.menu.cuisine !== c.menu.cuisine || o.menu.base !== c.menu.base)).toBe(true);
  });
  test("막상은 남은 가게 가운데 가장 많은 AI가 말한 집이다", () => {
    const t = lay(), last = t.at(-1)!, left = cands.filter((c) => !c.shared && c.shop.closed?.includes(3) !== true && !t.slice(0, -1).some((o) => o.shop.slug === c.shop.slug || o.menu.id === c.menu.id) && !others.some((o) => o.id === c.id));
    expect(last.shop.ais.length).toBe(Math.max(...left.map((c) => c.shop.ais.length)));
  });
  test("못 먹는 것, 쉬는 집, 이번 주에 이미 엎은 메뉴는 올리지 않는다", () => {
    const want = { ...NO_WANT, allergies: ["돼지고기" as const, "밀" as const] }, t = tables(wed.date, cands, want, { seed: AREA }); expect(t.length).toBeGreaterThan(0); expect(t.every((c) => canEat(c, want))).toBe(true);
    const shut = lay()[1].shop.slug; expect(lay({}, cands.map((c) => (c.shop.slug === shut ? { ...c, shop: { ...c.shop, closed: [3] } } : c))).some((c) => c.shop.slug === shut)).toBe(false);
    const gone = lay().slice(1).map((c) => c.id); expect(lay({ gone }).some((c) => gone.includes(c.id))).toBe(false);
  });
  test("고를 메뉴가 적으면 상도 적게 차리고, 하나도 없으면 차리지 않는다", () => {
    const other = cands.find((c) => c.shop.slug !== first.shop.slug && c.menu.id !== first.menu.id && !c.shop.closed?.includes(3))!;
    expect(lay({ others: [] }, [first, other])).toEqual([first, other]); expect(lay({ others: [] }, [first])).toEqual([first]); expect(tables(wed.date, [], NO_WANT, { seed: AREA })).toEqual([]);
    expect(nth(1, 2)).toBe("막상");
  });
  test("쉬는 날처럼 식단표가 비었으면 그날 고를 수 있는 메뉴로 첫째 상을 차린다", () => { expect(lay({ first: null })[0]).toBeDefined(); });
});

describe("엎고 다시 차리기", () => {
  const run = (moves: Parameters<typeof play>[1][], count = 4) => moves.reduce<Game>((g, m) => play(g, m, count), START);
  const calm = Array<"tick">(WAIT).fill("tick");
  test("눕히면 차리고, 아무도 안 엎으면 그 상으로 정한다", () => { expect(run(["serve"])).toEqual({ at: 0, phase: "open", left: WAIT }); expect(run(["serve", ...calm])).toMatchObject({ at: 0, phase: "set" }); });
  test("엎고 바로 놓으면 다음 상을 차리고 처음부터 다시 센다", () => { expect(run(["serve", "tick", "tick", "flip"])).toMatchObject({ at: 0, phase: "over" }); expect(run(["serve", "tick", "flip", "back"])).toEqual({ at: 1, phase: "open", left: WAIT }); });
  test("세 번 다 엎으면 막상으로 정하고, 막상은 엎지 못한다", () => { const last = run(["serve", "flip", "back", "flip", "back", "flip", "back"]); expect(last).toMatchObject({ at: 3, phase: "set" }); expect(play(last, "flip", 4)).toBe(last); });
  test("때가 아닌 움직임은 무시한다", () => { expect(run(["flip", "back", "tick"])).toBe(START); expect(run(["serve", "flip", "flip", "tick"])).toMatchObject({ at: 0, phase: "over" }); expect(run(["serve", "back"])).toMatchObject({ at: 0, phase: "open" }); });
  test("상이 하나뿐이면 바로 정한다", () => { expect(run(["serve"], 1)).toMatchObject({ at: 0, phase: "set" }); });
});

describe("휴대폰이 누웠는지 엎어졌는지", () => {
  const pose = (beta: number, gamma: number) => poseOf(lean(beta, gamma).up);
  test("눕히고, 들고 보고, 세우고, 엎은 자세를 가린다", () => {
    expect([pose(0, 0), pose(8, -10), pose(-6, 4)]).toEqual(["flat", "flat", "flat"]); expect([pose(45, 0), pose(35, 20)]).toEqual(["up", "up"]); expect([pose(90, 0), pose(0, 89)]).toEqual(["side", "side"]);
    expect([pose(180, 0), pose(-172, 5), pose(150, 10)]).toEqual(["down", "down", "down"]);
  });
  test("엎은 자세를 감마로 적는 기기에서도 같다", () => { expect(pose(0, 180)).toBe("down"); expect(pose(5, -176)).toBe("down"); });
  test("그릇은 기운 쪽으로 미끄러지고, 화면이 옆으로 돌아가면 방향도 따라 돈다", () => {
    const near = (a: { x: number; y: number }, x: number, y: number) => { expect(a.x).toBeCloseTo(x, 3); expect(a.y).toBeCloseTo(y, 3); };
    near(lean(30, 0), 0, 0.5); near(lean(0, 30), 0.5, 0); near(lean(-30, 0), 0, -0.5);
    near(lean(0, -30, 90), 0, 0.5); near(lean(0, 30, 270), 0, 0.5); // 옆으로 세워 들면 어느 쪽으로 돌렸든 화면 아래로 미끄러진다
  });
});

describe("읽는 말과 보내는 글", () => {
  const t = lay(), some = (over: Partial<Cand["shop"]>, ais: number): Cand => ({ ...t[1], by: "Gemini", shop: { ...t[1].shop, name: "아무식당", range: undefined, ...over }, ask: { ...t[1].ask, ais }, dish: { ...t[1].dish, name: "국밥", price: 9000, upto: undefined, per: undefined } });
  test("몇 개의 AI가 말한 집인지 세어 말한다", () => { expect(saidBy(some({ ais: [0, 1, 2] }, 6))).toBe("AI 여섯 가운데 셋이 말한 집"); expect(saidBy(some({ ais: [0, 1, 2, 3, 4, 5] }, 6))).toBe("AI 여섯이 모두 말한 집"); expect(saidBy(some({ ais: [2] }, 6))).toBe("Gemini만 말한 집"); });
  test("첫째 상에서만 엎는 법을 알려 주고, 막상에서는 가게까지 읽는다", () => {
    const c = some({ ais: [0, 1] }, 5);
    expect(serveLine("강남", c, 0, 4)).toBe("강남 점심 밥상입니다. 첫째 상, 국밥, 9,000원입니다. 싫으면 엎으십시오."); expect(serveLine("강남", c, 1, 4)).toBe("둘째 상, 국밥, 9,000원입니다.");
    expect(serveLine("강남", c, 3, 4)).toBe("막상입니다. AI 다섯 가운데 둘이 말한 집, 아무식당. 국밥, 9,000원입니다."); expect(setLine(c)).toBe("점심은 국밥, 아무식당입니다. 맛있게 드십시오.");
  });
  test("채팅방에는 정한 메뉴와 엎은 메뉴를 함께 보낸다", () => {
    expect([0, 1, 2, 3].map((n) => howMany(n, 4))).toEqual(["한 번에 정했어요", "한 번 엎고 정했어요", "두 번 엎고 정했어요", "다 엎어서 막상으로 정했어요"]);
    const lines = flipText("강남", "수", t, 2, "https://imhungry.co.kr/s/x").split("\n"); expect(lines[0]).toBe("[강남 수요일 점심] 두 번 엎고 정했어요"); expect(lines[1]).toContain(t[2].shop.name); expect(lines[2]).toBe(`엎은 상: ${t[0].dish.name}, ${t[1].dish.name}`); expect(lines[3]).toBe("https://imhungry.co.kr/s/x");
    expect(flipText("강남", "수", t, 0, "주소")).not.toContain("엎은 상");
  });
});
