import { describe, expect, test } from "vitest";
import { ALLERGENS, type Allergen } from "@/data/ingredients";
import { AREAS, KINDS, NATION } from "@/lib/areas";
import { buildBoard, type Board } from "@/lib/board";
import { addDays, fromKey } from "@/lib/date";
import { SHARED, buildFound, isLunchPrice, median } from "@/lib/found";
import { holiday } from "@/lib/holidays";
import { eul, eun, ida, ro } from "@/lib/ko";
import { CAPS, NO_WANT, capTier, cellsOf, each, exactWeek, firstCap, inCap, lunches, noteOf, planMonday, planWeek, priceText, rankFor, spareWeek, weekText } from "@/lib/plan";
import { calendar, readPicks, sharePath, shareText } from "@/lib/share";
import { result } from "../scripts/mock-answers.mjs";

// 지어낸 가게와 답변으로 만든 동네. scripts/mock-answers.mjs 참고
const WEEK = "2027-01-17", MONDAY = "2027-01-18"; // 쉬는 날이 없는 주
const boardOf = (area: string, week = WEEK) => buildBoard(area, KINDS.flatMap((k) => result(`places-dining-${k.key}--${area}`, week) ?? []));
const boards = new Map<string, Board>(AREAS.map((a) => [a.slug, boardOf(a.slug)]));
const gangnam = lunches([boards.get("seoul-gangnam")]);

describe("한 주 식단 짜기", () => {
  test("어느 동네든 닷새를 겹치지 않게 채운다", () => {
    for (const [area, b] of boards) {
      const picks = planWeek(MONDAY, lunches([b]), NO_WANT, area).map((d) => d.pick);
      expect(picks.every(Boolean), area).toBe(true);
      expect(new Set(picks.map((p) => p!.menu.id)).size, area).toBe(5);
      expect(new Set(picks.map((p) => p!.shop.slug)).size, area).toBe(5);
    }
  });
  test("못 먹는 재료가 든 메뉴는 어떤 조건에서도, 직접 고른 날에도 나오지 않는다", () => {
    for (const a of ALLERGENS) for (const cap of CAPS) for (const area of ["seoul-gangnam", "busan-seomyeon", "jeju"]) {
      const cands = lunches([boards.get(area) ?? boards.get("seoul-gangnam")]), bad = cands.find((c) => c.allergens.includes(a));
      const days = planWeek(MONDAY, cands, { ...NO_WANT, allergies: [a], cap }, area, bad ? { [MONDAY]: bad.id } : {});
      expect(days.filter((d) => d.pick?.allergens.includes(a)), `${a} ${cap} ${area}`).toEqual([]);
    }
    const all = planWeek(MONDAY, gangnam, { ...NO_WANT, allergies: [...ALLERGENS] as Allergen[] }, "x");
    expect(all.every((d) => d.pick === null)).toBe(true); expect(cellsOf(all)[0]).toMatchObject({ title: "고를 메뉴 없음", menu: null });
  });
  test("싫어하는 말은 등록 메뉴 이름이 아니라 답변 속 이름에서도 찾는다", () => {
    const only = gangnam.filter((c) => /된장|차돌|명란/.test(c.dish.name) && !/된장|차돌|명란/.test(c.menu.name)); expect(only.length).toBeGreaterThan(0);
    expect(planWeek(MONDAY, only, NO_WANT, "x").some((d) => d.pick)).toBe(true);
    expect(planWeek(MONDAY, only, { ...NO_WANT, dislikes: ["된 장", "차돌", "명란"] }, "x").every((d) => !d.pick)).toBe(true);
  });
  test("한 끼 값을 지키고, 그 값에 먹을 게 없는 날은 비우지 않고 더 비싼 것을 넣는다", () => {
    const cheap = gangnam.filter((c) => c.dish.price && c.dish.price <= 15000);
    expect(new Set(cheap.map((c) => c.shop.slug)).size).toBeGreaterThan(5);
    for (const d of planWeek(MONDAY, gangnam, { ...NO_WANT, cap: 15000 }, "x")) expect(d.pick!.dish.price ?? 0).toBeLessThanOrEqual(15000);
    const few = gangnam.filter((c) => c.dish.price && c.dish.price > 12000);
    expect(planWeek(MONDAY, few, { ...NO_WANT, cap: 10000 }, "x").every((d) => d.pick)).toBe(true);
  });
  test("2인 값은 나눠서, 폭이 있는 값은 비싼 쪽으로, 값이 없으면 가게 값으로 한 끼 값을 가늠한다", () => {
    const base = gangnam.find((c) => c.dish.price)!, with_ = (dish: object, shop: object = {}) => ({ ...base, dish: { ...base.dish, price: undefined, upto: undefined, per: undefined, ...dish }, shop: { ...base.shop, range: undefined, ...shop } });
    const list = [with_({ price: 30000, per: "2인" }), with_({ price: 12000, upto: 20000 }), with_({ price: 14000, per: "소" }), with_({ price: 6000, per: "100g" }), with_({}), with_({}, { range: [20000, 30000] }), with_({}, { range: [10000, 19000] })];
    expect(list.map((c) => each(c.dish))).toEqual([15000, 20000, null, null, null, null, null]);
    expect(list.map((c) => inCap(c, 15000))).toEqual([true, false, true, false, true, false, true]); expect(list.every((c) => inCap(c, null))).toBe(true);
    expect(list.map(noteOf)).toEqual(["2인 30,000원", "12,000~20,000원", "소 14,000원", "100g 6,000원", "값 모름", "2만~3만 원대", "1만 원대"]);
    expect([priceText({ price: 8000, per: "크기별" }), priceText({ price: 7000, upto: 7900 }), priceText({ price: 36500, per: "여럿" }), noteOf(with_({}, { range: [12000, 12000] }))]).toEqual(["8,000원부터", "7,000원대", "36,500원", "1인 12,000원"]);
  });
  test("싸게 고른 식단에는 값이 안 적힌 비싼 메뉴를 앞세우지 않는다", () => {
    const base = gangnam.find((c) => c.menu.id === "jajangmyeon") ?? gangnam[0], bare = (id: string, menu: string) => ({ ...base, id, menu: { ...base.menu, id: menu }, dish: { ...base.dish, id, name: menu, price: undefined, upto: undefined, per: undefined }, shop: { ...base.shop, slug: id, range: undefined } });
    const list = [bare("aaaa", "steak"), bare("bbbb", "kalguksu")], first = (cap: number | null, seed: string) => rankFor(MONDAY, list, { ...NO_WANT, cap }, [], seed)[0].id;
    const seeds = Array.from({ length: 30 }, (_, i) => `s${i}`);
    expect(seeds.every((s) => first(15000, s) === "bbbb")).toBe(true); expect(new Set(seeds.map((s) => first(null, s))).size).toBe(2);
  });
  test("바꿀 메뉴는 고른 값 안의 것, 값을 모르는 것, 더 비싼 것 순서로 늘어놓는다", () => {
    const at = (price?: number, per?: string, range?: [number, number]) => ({ ...gangnam[0], dish: { ...gangnam[0].dish, price, per, upto: undefined }, shop: { ...gangnam[0].shop, range } });
    expect([at(12000), at(26000, "2인"), at(), at(undefined, undefined, [10000, 19000]), at(14000, "소"), at(18000), at(36000, "2인"), at(undefined, undefined, [20000, 29000])].map((c) => capTier(c, 15000))).toEqual([0, 0, 1, 1, 1, 2, 2, 2]);
    expect(capTier(at(), null)).toBe(0);
  });
  test("쉬는 요일이라고 적힌 가게는 그날 넣지 않는다", () => {
    const shut = gangnam.map((c) => ({ ...c, shop: { ...c.shop, closed: [1, 3] } }));
    expect(planWeek(MONDAY, shut, NO_WANT, "x").map((d) => !!d.pick)).toEqual([false, true, false, true, true]);
  });
  test("쉬는 날에는 가게 대신 집에서 해 먹을 메뉴를 넣는다", () => {
    const days = planWeek("2026-12-21", gangnam, NO_WANT, "x"), fri = days[4];
    expect(fri).toMatchObject({ off: "성탄절", pick: null }); expect(fri.home?.recipe).toBeTruthy();
    expect(cellsOf(days)[4]).toMatchObject({ title: "집에서 스테이크", note: "성탄절" });
    const no = planWeek("2026-12-21", gangnam, { ...NO_WANT, allergies: ["소고기"] }, "x")[4];
    expect(no.home?.allergens).not.toContain("소고기");
  });
  test("쉬는 날 집에서 먹는 메뉴는 같은 주 다른 날에 넣지 않는다", () => {
    const xmas = "2026-12-21", home = (days: ReturnType<typeof planWeek>) => days[4].home!.id;
    for (const [area, b] of boards) { const days = planWeek(xmas, lunches([b]), NO_WANT, area); expect(days.filter((d) => d.pick?.menu.id === home(days)), area).toEqual([]); }
    for (let i = 0; i < 40; i++) expect(spareWeek(xmas, NO_WANT, {}, `s${i}`).map((m) => m.id)).not.toContain(home(planWeek(xmas, [], NO_WANT, "x")));
  });
  test("직접 고른 날은 그대로 두고 나머지만 다시 짠다", () => {
    const wed = addDays(MONDAY, 2), mine = gangnam.at(-1)!;
    const days = planWeek(MONDAY, gangnam, NO_WANT, "x", { [wed]: mine.id });
    expect(days[2].pick?.id).toBe(mine.id); expect(days.filter((d) => d.pick?.id === mine.id)).toHaveLength(1);
  });
  test("같은 주에는 누가 열어도 같은 식단이고, 주가 바뀌면 바뀐다", () => {
    const ids = (m: string) => planWeek(m, gangnam, NO_WANT, `seoul-gangnam|${m}`).map((d) => d.pick?.id).join();
    expect(ids(MONDAY)).toBe(ids(MONDAY)); expect(ids(MONDAY)).not.toBe(ids(addDays(MONDAY, 7)));
  });
  test("주말에는 다음 주 것을 보여 준다", () => {
    expect([planMonday("2026-12-22"), planMonday("2026-12-26"), planMonday("2026-12-27"), planMonday("2026-12-28")]).toEqual(["2026-12-21", "2026-12-28", "2026-12-28", "2026-12-28"]);
  });
  test("쉬는 날 목록은 모두 평일이다", () => {
    const all = Array.from({ length: 400 }, (_, i) => addDays("2026-12-01", i)).filter((d) => holiday(d));
    expect(all.length).toBeGreaterThan(12); expect(all.filter((d) => [0, 6].includes(fromKey(d).getDay()))).toEqual([]);
  });
  test("처음 보여 줄 값은 값이 적힌 점심이 나흘 넘게 나오는 가장 낮은 값이다", () => {
    const cap = firstCap(MONDAY, gangnam, "x");
    expect(CAPS).toContain(cap); expect(planWeek(MONDAY, gangnam, { ...NO_WANT, cap }, "x").filter((d) => d.pick?.dish.price).length).toBeGreaterThanOrEqual(4);
  });
  test("답변을 못 받은 동네는 등록 메뉴로 채우되 못 먹는 것은 뺀다", () => {
    const spare = spareWeek(MONDAY, { ...NO_WANT, allergies: ["밀"] }, {}, "x");
    expect(new Set(spare.map((m) => m.id)).size).toBe(5); expect(spare.filter((m) => m.allergens.includes("밀"))).toEqual([]);
    expect(cellsOf(planWeek(MONDAY, [], NO_WANT, "x"), spare)[0]).toMatchObject({ title: spare[0].name, note: "가게 미정", pick: null });
  });
});

describe("공유와 캘린더", () => {
  const days = planWeek("2026-12-21", gangnam, NO_WANT, "x"), cells = cellsOf(days), path = sharePath("seoul-gangnam", "2026-12-21", cells);
  test("공유 주소를 열면 보낸 식단이 그대로 나온다", () => {
    const [, , area, monday, picks] = path.split("/"), back = exactWeek(monday, gangnam, readPicks(monday, picks)!);
    expect(area).toBe("seoul-gangnam"); expect(back.map((d) => d.pick?.id)).toEqual(days.map((d) => d.pick?.id));
    expect(path).toMatch(/^\/s\/seoul-gangnam\/2026-12-21\/([0-9a-z]+\.){4}-$/); // 금요일은 성탄절
  });
  test("손으로 고친 주소는 받지 않는다", () => {
    for (const [m, p] of [["2026-12-22", "aaaa.bbbb.cccc.dddd.-"], ["2026-13-40", "aaaa.bbbb.cccc.dddd.-"], ["2026-12-21", "aaaa.bbbb"], ["2026-12-21", "aaaa.bbbb.cccc.dddd.<b>"], ["어제", "-.-.-.-.-"]]) expect(readPicks(m, p), `${m} ${p}`).toBeNull();
  });
  test("보낼 글에는 요일마다 메뉴, 값, 가게가 있다", () => {
    const lines = shareText("seoul-gangnam", cells, "https://imhungry.co.kr/x").split("\n");
    expect(lines).toHaveLength(7); expect(lines[0]).toBe("[강남 점심 식단표] 12/21~12/25"); expect(lines[5]).toBe("금 성탄절 쉼"); expect(lines[1]).toContain(cells[0].pick!.shop.name);
    expect(shareText("seoul-gangnam", cells, "x", "가나상사")).toContain("[가나상사 점심 식단표]");
  });
  test("캘린더 일정은 쉬는 날을 빼고, 한 줄이 75바이트를 넘지 않는다", () => {
    const ics = calendar("seoul-gangnam", "강남 점심", [{ cells, week: "2026-12-20" }]), lines = ics.split("\r\n");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(4); expect(ics).toContain("DTSTART;TZID=Asia/Seoul:20261221T115000"); expect(ics).not.toContain("성탄절");
    expect(ics.replace(/\r\n/g, "")).not.toContain("\n"); expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    for (const l of lines) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(ics.replace(/\r\n /g, "")).toContain(`${cells[0].pick!.shop.name}`);
  });
  test("해가 바뀌는 주도 날짜를 바르게 적는다", () => {
    expect(weekText(cells)).toBe("12월 21일~25일");
    expect(weekText(cellsOf(planWeek("2026-12-28", gangnam, NO_WANT, "x")))).toBe("12월 28일~1월 1일");
  });
});

describe("동네끼리 견주기", () => {
  const nation = buildBoard(NATION, [2, 4].flatMap((n) => result(`restaurant-brands-${n}`, WEEK) ?? []));
  const { found, menus, kinds } = buildFound([...boards.values(), nation]);
  test("모든 숫자와 문장에 근거가 붙어 있다", () => {
    expect(found.areas).toBe(AREAS.length); expect(found.prices.length).toBeGreaterThan(50); expect(found.week).toBe(WEEK);
    const refs = [...found.ten, ...found.prices.map((p) => p.low), ...found.gaps.flatMap((g) => [g.low, g.high]), ...found.signatures.map((s) => s.ref), ...menus.flatMap((m) => m.refs), ...kinds.flatMap((k) => k.rows.map((r) => r.best))];
    expect(refs.length).toBeGreaterThan(500);
    for (const r of refs) { expect(r.quote && r.ai && r.shop && r.week === WEEK).toBeTruthy(); expect(r.ask.endsWith(`--${r.area}`)).toBe(true); }
  });
  test("전국 프랜차이즈와 나눠 먹는 요리는 동네 점심값에 섞지 않는다", () => {
    expect(found.prices.some((p) => p.area === NATION)).toBe(false);
    const { dish, shop } = gangnam.find((c) => c.dish.price && isLunchPrice(c.dish, c.shop))!;
    expect([dish, { ...dish, menu: "tangsuyuk" }, { ...dish, when: "dinner" as const }, { ...dish, price: undefined }].map((d) => isLunchPrice(d, shop))).toEqual([true, false, false, false]);
    expect([{ ...dish, per: "2인" }, { ...dish, upto: dish.price! * 2 }].map((d) => isLunchPrice(d, shop))).toEqual([false, false]);
    expect([[1], [1, 2, 3, 4, 5]].map((closed) => isLunchPrice(dish, { ...shop, closed }))).toEqual([true, false]);
    for (const g of found.gaps) { expect(SHARED.has(g.menu)).toBe(false); expect(g.low.price).toBeLessThanOrEqual(g.mid); expect(g.high.price).toBeGreaterThanOrEqual(g.mid); }
    expect(found.prices.map((p) => p.mid)).toEqual(found.prices.map((p) => p.mid).sort((a, b) => a - b));
  });
  test("만 원 아래 점심은 만 원을 넘지 않고 메뉴가 골고루 나온다", () => {
    expect(found.ten.every((r) => r.price <= 10000 && !r.night)).toBe(true);
    const first = found.ten.slice(0, 6).map((r) => r.menu); expect(new Set(first).size).toBe(first.length);
  });
  test("흔하지만 답변에 드문 메뉴는 적게 나온 것부터이고, 묻지 않은 갈래는 뺀다", () => {
    expect(found.rare.map((r) => r.shops)).toEqual(found.rare.map((r) => r.shops).sort((a, b) => a - b)); expect(found.rare.some((r) => ["pad-thai", "poke"].includes(r.menu))).toBe(false);
  });
  test("중간값", () => { expect([median([9000, 11000, 30000]), median([9000, 11000]), median([9500, 10000])]).toEqual([11000, 10000, 9800]); });
});

test("조사", () => {
  expect([eun("짬뽕"), eun("피자"), ro("비빔밥"), ro("돈가스"), ro("한정식"), ro("순대국밥 "), ro("갈비찜"), ro("나물")]).toEqual(["짬뽕은", "피자는", "비빔밥으로", "돈가스로", "한정식으로", "순대국밥 으로", "갈비찜으로", "나물로"]);
  expect([eul("짬뽕"), eul("국수"), ida("강남"), ida("종로")]).toEqual(["짬뽕을", "국수를", "강남이에요", "종로예요"]);
});
