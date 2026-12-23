import { describe, expect, test } from "vitest";
import { MENU_BY_ID } from "@/data/menus";
import { jajangSurvey } from "@/data/survey";
import { AREAS, KINDS, TILES } from "@/lib/areas";
import { buildBoard, type Board } from "@/lib/board";
import { buildFound, isLunchPrice, median, priceStep } from "@/lib/found";
import { marks } from "@/lib/marks";
import { headlines, heads, newsOf, standing } from "@/lib/news";
import { bill, dayCount, each, lunches, sameDish } from "@/lib/plan";
import { result } from "../scripts/mock-answers.mjs";

// 지어낸 가게와 답변. 두 주 치를 만들어 지난주와도 견준다
const [LAST, WEEK, TODAY] = ["2027-01-10", "2027-01-17", "2027-01-20"];
const boardOf = (area: string, week: string) => buildBoard(area, KINDS.flatMap((k) => result(`places-dining-${k.key}--${area}`, week) ?? []));
const boards = new Map<string, Board>(AREAS.map((a) => [a.slug, boardOf(a.slug, WEEK)]));
const { found, menus } = buildFound([...boards.values()]);

describe("문장에 형광펜 긋기", () => {
  const lit = (q: string, name: string, ...prices: number[]) => { const p = marks(q, name, prices); expect(p.map((x) => x.text).join("")).toBe(q); return p.filter((x) => x.on).map((x) => x.text); };
  test("메뉴 이름은 띄어쓰기가 달라도, 값은 적는 방법이 달라도 찾는다", () => {
    expect(lit("들깨 칼국수는 12,000원이에요.", "들깨칼국수", 12000)).toEqual(["들깨 칼국수", "12,000원"]);
    expect(lit("보리밥은 대략 1만 5천 원대예요.", "보리밥", 15000)).toEqual(["보리밥", "1만 5천 원"]);
    expect(lit("보리밥 1.5만원, 국수 9천 원", "보리밥", 15000)).toEqual(["보리밥", "1.5만원"]);
    expect(lit("국수는 12,000~18,000원.", "국수", 12000, 18000)).toEqual(["국수", "12,000~18,000원"]);
  });
  test("다른 값의 일부에는 긋지 않고, 못 찾으면 문장을 그대로 둔다", () => {
    expect(lit("보쌈 대자는 115,000원, 정식은 15,000원", "보쌈정식", 15000)).toEqual(["15,000원"]);
    expect(lit("점심에 줄이 긴 편", "국수", 9000)).toEqual([]);
    expect(lit("(가)[나] a.b*c", "a.b*c")).toEqual(["a.b*c"]);
  });
});

describe("동네 점심 소식", () => {
  const area = "seoul-gangnam", now = boards.get(area)!, before = boardOf(area, LAST), news = newsOf(area, now, before, found, TODAY);
  test("다른 동네와 견줘 몇 번째인지 말한다", () => {
    const at = (n: number, ...mids: number[]) => standing(mids.map((mid) => ({ mid })), n), line = Array.from({ length: 31 }, (_, i) => 10000 + i * 100);
    expect(at(2, 9000, 10000, 12000)).toEqual({ head: "3곳 가운데 가장 비싸요", down: 2, up: 0 });
    expect(at(0, 9000, 9000, 12000)).toEqual({ head: "3곳 가운데 가장 싸요", down: 0, up: 1 }); // 같은 값이면 같은 자리
    expect(at(29, ...line).head).toBe("31곳 가운데 두 번째로 비싸요"); expect(at(1, ...line).head).toBe("31곳 가운데 두 번째로 싸요");
    expect([11, 15, 19].map((n) => at(n, ...line).head)).toEqual(["31곳 가운데 싼 편이에요", "31곳 가운데 중간쯤이에요", "31곳 가운데 비싼 편이에요"]);
  });
  test("값, 겹친 가게, 만 원 점심은 그 동네 답변에서 센 것과 같다", () => {
    expect(news.price.list[news.price.at].area).toBe(area);
    expect(news.agree!.total).toBe(now.shops.length); expect(news.agree!.one).toBe(now.shops.filter((s) => s.ais.length === 1).length);
    expect(news.agree!.shops.every((s) => s.ais.length === news.agree!.n)).toBe(true); expect(now.shops.every((s) => s.ais.length <= news.agree!.n)).toBe(true);
    for (const b of boards.values()) { const { cheap } = newsOf(b.area, b, null, found, TODAY); expect(cheap.every((c) => each(c.dish)! <= 10000)).toBe(true); expect(new Set(cheap.map((c) => c.shop.slug)).size).toBe(cheap.length); }
  });
  test("지난주와 견줄 것이 있을 때만 달라진 것을 말한다", () => {
    expect(newsOf(area, now, null, found, TODAY).change).toBeNull(); expect(newsOf(area, now, now, found, TODAY).change).toBeNull();
    const s = now.shops.find((x) => x.dishes.some((d) => d.price && !d.per && !d.upto))!, d = s.dishes.find((x) => x.price && !x.per && !x.upto)!;
    const old: Board = { ...now, week: LAST, shops: now.shops.slice(1).map((x) => (x === s ? { ...s, dishes: s.dishes.map((y) => (y === d ? { ...d, price: d.price! - 1000 } : y)) } : x)) };
    const { change } = newsOf(area, now, s === now.shops[0] ? { ...old, shops: old.shops } : old, found, TODAY);
    expect(change).toMatchObject({ week: LAST, shops: [{ slug: now.shops[0].slug }] });
    if (s !== now.shops[0]) expect(change!.moved).toMatchObject([{ dish: { id: d.id }, from: d.price! - 1000, to: d.price }]);
    expect(news.change!.shops.every((x) => !before.shops.some((y) => y.slug === x.slug))).toBe(true);
  });
});

test("한 주 점심값은 값을 아는 날만 더하고 2인 값은 나눈다", () => {
  const c = lunches([boards.get("jeju")])[0], day = (dish: object | null) => ({ pick: dish && { ...c, dish: { ...c.dish, price: undefined, per: undefined, upto: undefined, ...dish } } });
  expect(bill([day({ price: 12000 }), day({ price: 30000, per: "2인" }), day({}), day(null)])).toEqual({ days: 2, open: 3, enough: false, sum: 27000, avg: 13500 });
  const pot = (per?: string) => ({ pick: { ...c, shared: true, dish: { ...c.dish, upto: undefined, price: 36000, per } } }); // 몇 사람 몫인지 모르는 전골은 세지 않는다
  expect([bill([pot()]).days, bill([pot("3인")]).sum]).toEqual([0, 12000]);
  expect(bill([day(null)])).toEqual({ days: 0, open: 0, enough: false, sum: 0, avg: 0 });
  // 사흘은 알아야 한 주 값이라고 한다. 쉬는 날이 많은 주에는 고른 날을 다 알면 된다
  const known = (n: number) => bill([...Array(n).fill(day({ price: 9000 })), day({})]).enough; expect([known(2), known(3), bill([day({ price: 9000 }), day(null)]).enough]).toEqual([false, true, true]); expect([1, 2, 5].map(dayCount)).toEqual(["하루", "이틀", "닷새"]);
});
test("가게의 메뉴 이름에 등록 메뉴 이름이 들어 있을 때만 값을 견준다", () => {
  const m = MENU_BY_ID.get("jjamppong")!; expect([sameDish("해물 짬뽕", m), sameDish("소고기국밥", m)]).toEqual([true, false]);
});
test("AI들이 같은 가게를 얼마나 말했는지 센다", () => {
  const { by, full } = found.agree;
  expect(by.reduce((a, b) => a + b, 0)).toBe(found.shops); expect(by[0]).toBe(0); expect(found.shops).toBe([...boards.values()].reduce((n, b) => n + b.shops.length, 0));
  for (const r of full) { const s = boards.get(r.area)!.shops.find((x) => x.slug === r.shop)!; expect(s.ais.length).toBe(boards.get(r.area)!.ais.length); }
});
describe("동네를 모아 셈한 전국 소식", () => {
  test("짜장면 값은 같은 시·도의 조사 평균과 견준다", () => {
    expect(AREAS.filter((a) => jajangSurvey(a.slug) === null).map((a) => a.slug)).toEqual(["sejong"]); // 조사표에 없는 곳
    const j = found.jajang!, mean = j.all.reduce((a, b) => a + b, 0) / j.n;
    const priced = (name: string) => [...boards.values()].flatMap((b) => b.shops.flatMap((s) => s.dishes.filter((d) => d.name === name && isLunchPrice(d, s)).map((d) => d.price!)));
    expect(j.all).toHaveLength(j.n); expect(j.mean).toBe(Math.round(mean)); expect([j.low.price, j.high.price]).toEqual([j.all[0], j.all.at(-1)]);
    expect(j.over).toBeLessThanOrEqual(j.n); expect(j.fancy).toEqual({ n: priced("간짜장").length, mid: median(priced("간짜장")) }); // 간짜장은 짜장면과 섞지 않는다
    expect(buildFound([...boards.values()].slice(0, 3)).found.jajang).toBeNull(); // 값이 열 개도 안 되면 말하지 않는다
  });
  test("AI마다 말한 가게와 값을 적은 가게를 센다", () => {
    expect(found.told.reduce((n, t) => n + t.shops, 0)).toBe([...boards.values()].reduce((n, b) => n + b.shops.reduce((m, s) => m + s.ais.length, 0), 0));
    expect(found.told.filter((t) => !t.priced).map((t) => t.ai).sort()).toEqual(["Claude", "Gemini"]); // 지어낸 답변에서 이 둘은 값을 적지 않는다
    const share = found.told.map((t) => t.priced / t.shops); expect(share).toEqual([...share].sort((a, b) => b - a)); expect(share.every((s) => s <= 1)).toBe(true);
  });
  test("제목은 숫자에 맞춰 바뀌고, 셈하지 못한 것은 걸지 않는다", () => {
    const j = (mean: number, survey: number) => heads.jajang({ ...found.jajang!, mean, survey }), t = (...n: number[]) => heads.told(n.map((priced, i) => ({ ai: `${i}`, shops: 100, priced })));
    expect([j(7071, 7365), j(7360, 7365), j(9000, 7400), j(6000, 7400)]).toEqual(["AI가 적은 짜장면 값, 국가 조사와 300원 차이", "AI가 적은 짜장면 값, 국가 조사와 같아요", "AI가 적은 짜장면 값, 국가 조사보다 1,600원 비싸요", "AI가 적은 짜장면 값, 국가 조사보다 1,400원 싸요"]);
    expect([t(57, 30, 7, 4, 4, 0), t(50, 40, 30, 30, 5, 5), t(9, 5, 0, 0, 0, 0)]).toEqual(["값까지 적어 주는 AI는 여섯 가운데 둘뿐", "AI 여섯 가운데 넷은 값까지 적어요", "가게는 말해도 값은 잘 안 적어요"]);
    expect([heads.rest({ shops: 200, by: [0, 101, 60, 30, 20, 5] }), heads.rest({ shops: 200, by: [0, 40, 70, 30, 20, 5] })]).toEqual(["평일에 쉬는 집, 절반은 월요일", "평일에 쉬는 집, 가장 많은 날은 화요일"]);
    const list = headlines(found, TODAY); expect(list.map((h) => h.to)).toEqual(expect.arrayContaining(["/pay", "/towns#jajang", "/towns#told"])); expect(list[0].text).toMatch(/^식대 20만 원으로 1월을 다 채우는 동네는 /); expect(newsOf("seoul-gangnam", boards.get("seoul-gangnam")!, null, found, TODAY).nation).toEqual(list);
    expect(headlines({ ...found, prices: found.prices.slice(0, 9), jajang: null, told: [], rest: { shops: 3, by: [0, 3, 0, 0, 0, 0] }, agree: { ...found.agree, full: [] } }, TODAY)).toEqual([]); expect(newsOf("seoul-gangnam", boards.get("seoul-gangnam")!, null, null, TODAY).nation).toEqual([]);
  });
});
test("메뉴의 중간값은 함께 저장한 값들의 한가운데다", () => {
  for (const m of menus) { expect(m.n).toBe(m.all.length); expect(m.all).toEqual([...m.all].sort((a, b) => a - b)); expect(m.mid).toBe(m.n >= 3 ? median(m.all) : null); }
});
test("지도에는 모든 동네가 한 번씩, 서로 겹치지 않게 있다", () => {
  expect(TILES.map((t) => t.slug).sort()).toEqual(AREAS.map((a) => a.slug).sort()); expect(new Set(TILES.map((t) => `${t.x},${t.y}`)).size).toBe(AREAS.length);
  expect(Math.max(...TILES.map((t) => t.x))).toBe(7); expect(Math.max(...TILES.map((t) => t.y))).toBe(13);
  expect([9000, 12000, 13900, 16000, 25000].map(priceStep)).toEqual([0, 1, 1, 3, 4]);
});
