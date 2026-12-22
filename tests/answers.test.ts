import { describe, expect, test } from "vitest";
import { HEADS, allergyText, baseMenu, numbersOf, wordAllergens } from "@/data/dishes";
import { MENUS } from "@/data/menus";
import { NATION, areaOfShop, findAreas } from "@/lib/areas";
import { aiName, buildBoard, isTown, type GrResult } from "@/lib/board";
import { markPrices, readAnswer } from "@/lib/extract";
import { GR } from "@/lib/plan";
import { result } from "../scripts/mock-answers.mjs";

// 가게 이름은 모두 지어냈고, 문장의 꼴만 AI마다 실제로 답하는 방식을 따랐다
const read = (text: string, ...names: string[]) => Object.fromEntries(readAnswer(text, names.map((name) => ({ slug: name, name }))).map((s) => [s.slug, s]));
const menu = (s: { dishes: { name: string; price: number | null; upto: number | null }[] }) => s.dishes.map((d) => [d.name, d.price, ...(d.upto ? [d.upto] : [])]);

describe("AI마다 다른 답에서 가게, 메뉴, 값을 짝짓는다", () => {
  test("표로 답한 뒤 문장으로 값을 붙이는 답", () => {
    const r = read(`강남에서 찾는 분이 많은 곳을 정리했습니다.

식당 이름 | 주요 메뉴 | 특징
가나식당 | 곤드레솥밥, 보리된장국수 | 점심에 줄이 긴 편
다라반점 | 삼선짬뽕, 찹쌀탕수육 | 넓은 홀

가나식당은 곤드레솥밥이 14,000원입니다.[4]`, "가나식당", "다라반점");
    expect(menu(r["가나식당"])).toEqual(expect.arrayContaining([["곤드레솥밥", 14000], ["보리된장국수", null]]));
    expect(menu(r["다라반점"])).toEqual([["삼선짬뽕", null], ["찹쌀탕수육", null]]);
  });
  test("값을 말로 풀어 쓰는 답", () => {
    const r = read(`마바솥밥 — 솥밥 한 끼
소불고기 솥밥이 대략 1만 2천~2만 원대예요. (example.com)

사아파스타 — 평일 점심
봉골레파스타가 만 원 정도예요.

하나만 고르자면 마바솥밥이에요. 전복죽도 5천원이면 돼요.`, "마바솥밥", "사아파스타");
    expect(menu(r["마바솥밥"])).toEqual([["소불고기 솥밥", 12000, 20000]]); // 맺음말의 전복죽은 이 가게 메뉴가 아니다
    expect(menu(r["사아파스타"])).toEqual([["봉골레파스타", 10000]]);
  });
  test("번호를 매겨 소개하고 평점과 리뷰 수를 섞는 답", () => {
    const r = read(`1. 자차국밥: 역에서 걸어서 5분 거리예요. 순대국밥과 돼지국밥이 대표 메뉴이며 평점 4.5, 리뷰 1,234건.
2. 카타회관: 02-1234-5678, 서초대로 1500. 떡갈비정식 16,000원.

참고 사항
방문 전에 영업시간을 확인하세요.`, "자차국밥", "카타회관");
    expect(menu(r["자차국밥"])).toEqual([["순대국밥", null], ["돼지국밥", null]]);
    expect(menu(r["카타회관"])).toEqual([["떡갈비정식", 16000]]);
  });
  test("표에 값과 영업시간을 함께 적는 답", () => {
    const r = read(`[강조 표시 시작]성수[강조 표시 끝]에서 자주 언급되는 곳이에요.

식당명 | 지역 | 대표 메뉴 & 가격대 | 영업시간(참고) | 특징
파하칼국수 | 성수 | 들깨칼국수(12,700원), 바지락칼국수(9,900원) | 월~토 11:00~20:00 (일요일 휴무) | 조용함
거너스시 | 성수 | 모둠초밥 18,000원 | 화~일 11:30~21:00 | 바 자리`, "파하칼국수", "거너스시");
    expect(menu(r["파하칼국수"])).toEqual([["들깨칼국수", 12700], ["바지락칼국수", 9900]]);
    expect([...r["파하칼국수"].open!].sort()).toEqual([1, 2, 3, 4, 5, 6]);
    expect([...r["거너스시"].open!].sort()).toEqual([0, 2, 3, 4, 5, 6]);
  });
  test("특징, 대표 메뉴, 팁으로 나눠 적는 답", () => {
    const r = read(`1. 더러키친
특징: 고기 대신 채소가 많은 집
대표 메뉴: 봉골레 파스타, 마르게리타 피자
팁: 12시 전에 가면 덜 기다려요.

2. 머버다이닝
대표 메뉴: 안심스테이크
영업시간: 17:00~23:00`, "더러키친", "머버다이닝");
    expect(menu(r["더러키친"])).toEqual([["봉골레 파스타", null], ["마르게리타 피자", null]]);
    expect(r["머버다이닝"].open).toEqual([]); // 점심에 여는 날이 없다
  });
  test("가게 이름을 두 번 적고 값을 이어 쓰는 답", () => {
    const r = read(`서어카츠
서어카츠
등심돈카츠는 13,000원이고, 냉모밀은 10,000원이에요. [9]

저처동
저처동
연어덮밥과 카이센동은 각각 19,000원이에요.

누구와 함께 가시나요?`, "서어카츠", "저처동");
    expect(menu(r["서어카츠"])).toEqual([["등심돈카츠", 13000], ["냉모밀", 10000]]);
    expect(menu(r["저처동"])).toEqual([["연어덮밥", 19000], ["카이센동", 19000]]);
  });
  test("메뉴가 아닌 말과 다른 가게의 값을 끌어오지 않는다", () => {
    const r = read(`가나식당은 점심이라면 가볍게 들르기 좋아요. 주차 2,000원.
다라식당은 제육정식이 11,000원이에요.
마바식당은 순대국밥(곱빼기 1,000원)으로 이름났어요.`, "가나식당", "다라식당", "마바식당");
    expect(r["가나식당"]?.dishes ?? []).toEqual([]);
    expect(menu(r["다라식당"])).toEqual([["제육정식", 11000]]);
    expect(menu(r["마바식당"])).toEqual([["순대국밥", null]]); // 천 원은 밥값이 아니다
  });
  test("인용문은 원문에 있는 문장이고 90자를 넘지 않는다", () => {
    const text = "가나식당은 골목 안쪽에 있어 조용하고, 반찬이 여덟 가지 나오며, 점심에는 근처 회사 사람들이 줄을 서는데 곤드레솥밥이 14,000원이라 자주 이야기되는 곳이고 저녁에는 예약해야 앉을 수 있다고 알려져 있어요.";
    const [d] = read(text, "가나식당")["가나식당"].dishes;
    expect(d.quote.length).toBeLessThanOrEqual(90); expect(d.quote).toContain("곤드레솥밥이 14,000원");
    expect(text).toContain(d.quote.replace(/^…|…$/g, "").trim());
  });
});

describe("값을 잘못 읽기 쉬운 답", () => {
  const one = (text: string) => read(`가나식당\n가나식당\n${text}`, "가나식당")["가나식당"];
  /** 이름, 값, 몇 사람 몫인지, 언제 */
  const said = (text: string) => one(text).dishes.map((d) => [d.name, d.price, d.per, d.when]);
  test("만과 천을 섞어 적은 값", () => {
    const cases: [string, string][] = [["1만 4,000원", "14000"], ["1만 2,500원", "12500"], ["1만 500원", "10500"], ["1만 5000원", "15000"], ["만 2천 원", "12000"], ["1만 2천5백 원", "12500"], ["9천 원", "9000"], ["만원", "10000"],
      ["1~2만 원대", "10000~20000"], ["7~8천 원", "7000~8000"], ["3만5천~5만 원", "35000~50000"], ["18,300~19,400원대", "18300~19400"], ["42,000원부터 68,000원", "42000~68000"], ["1만 원대", "10000~19000"], ["7천 원대", "7000~7900"]];
    expect(cases.map(([s]) => markPrices(s))).toEqual(cases.map(([, v]) => `⟦${v}⟧`));
    expect(markPrices("3,000원 할인, 리뷰 1,234개, 만원역")).toBe("3,000원 할인, 리뷰 1,234개, ⟦10000⟧역");
  });
  test("몇 사람 몫인지, 어느 크기인지를 값과 함께 읽는다", () => {
    expect(said("쟁반막국수 2인은 26,000원, 들깨수제비는 9,700원입니다.")).toEqual([["쟁반막국수", 26000, "2인", null], ["들깨수제비", 9700, null, null]]);
    expect(said("꿔바로우는 소 18,500원, 중 27,500원이고, 2 ~ 3인용 버섯전골은 43,000원입니다.")).toEqual([["꿔바로우", 18500, "소", null], ["버섯전골", 43000, "2~3인", null]]);
    expect(said("양념석갈비는 100g에 7,300원이고, 아귀찜은 크기에 따라 38,000원부터 62,000원까지입니다.")).toEqual([["양념석갈비", 7300, "100g", null], ["아귀찜", 38000, "크기별", null]]);
    expect(said("해물칼국수는 2인부터 4인까지 모두 11,500원이고, 떡갈비정식은 2인 이상 15,800원이에요.")).toEqual([["해물칼국수", 11500, null, null], ["떡갈비정식", 15800, null, null]]);
  });
  test("여러 메뉴를 묶은 값은 하나의 값으로 읽지 않는다", () => {
    expect(said("깐풍기+짬뽕 세트(27,600원)가 있어요.")).toEqual([["깐풍기", null, null, null], ["짬뽕 세트", 27600, "세트", null]]);
    expect(said("돈까스와 우동 세트는 16,400원입니다.").at(-1)).toEqual(["우동 세트", 16400, "세트", null]);
    expect(said("참치초밥·문어초밥·냉우동 등 12,700원 메뉴가 있어요.").every((d) => d[1] === null)).toBe(true);
    expect(said("김치찌개와 계란말이는 11,000원입니다.")).toEqual([["김치찌개", null, null, null]]);
  });
  test("각각이라고 늘어놓은 값은 차례대로 짝짓고, 짝이 맞지 않으면 비워 둔다", () => {
    const pair = (text: string) => said(text).map((d) => [d[0], d[1], d[2]]);
    expect(pair("고추짬뽕과 유니짜장은 각각 12,400원과 8,600원이며, 포장도 됩니다.")).toEqual([["고추짬뽕", 12400, null], ["유니짜장", 8600, null]]);
    expect(pair("물막국수·비빔막국수·들깨칼국수 각 11,200원 · 주차 가능")).toEqual([["물막국수", 11200, null], ["비빔막국수", 11200, null], ["들깨칼국수", 11200, null]]);
    expect(pair("점심에는 연어덮밥과 치즈 돈카츠를 각각 13,300원에 내요.")).toEqual([["연어덮밥", 13300, null], ["치즈 돈카츠", 13300, null]]);
    expect(pair("쟁반짜장과 돌판짬뽕은 각각 23,000원과 28,500원으로, 둘 다 2인 메뉴예요.")).toEqual([["쟁반짜장", 23000, "2인"], ["돌판짬뽕", 28500, "2인"]]);
    expect(pair("김밥, 라면, 떡볶이는 각각 3,500원과 4,200원이에요.").map((d) => d[1])).toEqual([null, null, null]);
  });
  test("여럿 몫이라고 말로 적은 값", () => {
    expect(said("해물쟁반짜장은 23,500원으로, 2인 메뉴입니다.")).toEqual([["해물쟁반짜장", 23500, "2인", null]]);
    expect(said("두 명이 함께 먹는 버섯전골은 31,000원이에요.")).toEqual([["버섯전골", 31000, "2인", null]]);
    expect(said("등갈비찜은 36,500원이라 여럿이 시키는 접시예요.")).toEqual([["등갈비찜", 36500, "여럿", null]]);
    expect(said("크림 소스는 모두 명란 파스타에 쓰고 9,300원이에요.").map((d) => d[0])).toEqual(["명란 파스타"]);
  });
  test("둘을 합친 값과 추가로 시키는 값", () => {
    expect(said("물막국수와 떡갈비는 17,300원이에요.")).toEqual([["물막국수", null, null, null], ["떡갈비", 17300, "세트", null]]);
    expect(said("순두부찌개와 고등어구이 조합이 15,700원입니다.").at(-1)).toEqual(["고등어구이", 15700, "세트", null]);
    expect(said("이 집은 2인 닭볶음탕과 볶음밥 조합이 33,000원입니다.").at(-1)?.slice(0, 3)).toEqual(["볶음밥", 33000, "2인"]);
    expect(said("물막국수와 떡갈비(17,300원)가 있어요.").at(-1)).toEqual(["떡갈비", 17300, null, null]);
    expect(said("둘이서 나눠 먹을 메뉴로는 만두전골과 석갈비가 각각 31,500원이에요.").map((d) => d.slice(0, 3))).toEqual([["만두전골", 31500, "2인"], ["석갈비", 31500, "2인"]]);
    expect(said("여럿이 먹을 메뉴로는 쟁반짜장이 21,500원이에요.")).toEqual([["쟁반짜장", 21500, "여럿", null]]);
    expect(said("칼국수 9,300원, 추가 만두·떡갈비 각 4,700원")).toEqual([["칼국수", 9300, null, null], ["만두", 4700, null, "side"], ["떡갈비", 4700, null, "side"]]);
  });
  test("값이 앞에 온 메뉴와 후기에서 옮긴 값", () => {
    expect(said("우동 외에 곁들일 메뉴로는 7,400원짜리 새우튀김덮밥이 있어요.").map((d) => [d[0], d[1]])).toEqual([["우동", null], ["새우튀김덮밥", 7400]]);
    expect(said("한 리뷰에서는 안심 스테이크 6,900원이라는 말도 있어요.").map((d) => [d[0], d[1]])).toEqual([["안심 스테이크", null]]);
    expect(said("탕수육(미니) 8,800원")).toEqual([["탕수육", 8800, null, "side"]]);
  });
  test("만 단위로만 적힌 값은 메뉴가 아니라 가게의 값 수준이다", () => {
    const s = one("짬뽕·간짜장·탕수육 · 1만~2만원대 · 주차 가능");
    expect(s.range).toEqual([10000, 20000]); expect(menu(s)).toEqual([["짬뽕", null], ["간짜장", null], ["탕수육", null]]);
    expect(one("파스타와 뇨끼가 있고 저녁 코스는 5만 원대예요.").range).toBeNull();
  });
  test("곁들임, 덧붙이는 값, 어린이 메뉴는 점심으로 고르지 않는다", () => {
    expect(said("보리밥은 9,000원이고, 청국장은 4,000원에 따로 주문할 수 있어요.")).toEqual([["보리밥", 9000, null, null], ["청국장", 4000, null, "side"]]);
    expect(said("갈비탕은 14,000원이고, 어린이 돈까스는 7,000원이에요.")).toEqual([["갈비탕", 14000, null, null], ["어린이 돈까스", 7000, null, "side"]]);
    expect(said("고추짜장은 8,700원이고, 미니 탕수육은 11,300원입니다.")).toEqual([["고추짜장", 8700, null, null], ["미니 탕수육", 11300, null, "side"]]);
    expect(said("칼국수에 수육을 곁들이고 싶을 때 좋아요.")).toEqual([["칼국수", null, null, null], ["수육", null, null, "side"]]);
    expect(said("유아의자·단체석 · 까르보나라 12,800원")).toEqual([["까르보나라", 12800, null, null]]);
  });
  test("쉬는 시간, 잰 날인 일요일 시간, 저녁 값을 보고 평일 점심에 닫는다고 하지 않는다", () => {
    const lunch = (text: string) => { const s = one(text); return s.dinnerOnly ? "저녁만" : s.open && [1, 2, 3, 4, 5].filter((d) => s.open!.includes(d) && !s.closed.includes(d)).join(""); };
    expect(lunch("칼국수가 있어요. 매주 수요일은 정기휴무입니다. 나머지 요일은 오전 10시 40분부터 오후 8시 20분까지 열고, 오후 2시 40분부터 4시 10분까지는 쉬는 시간이에요.")).toBe("1245");
    expect(lunch("칼국수가 있어요. 화요일부터 일요일까지는 오전 11시부터 오후 9시 반까지 영업해요.")).toBe("2345");
    expect(lunch("칼국수가 있어요. 브레이크타임은 14:30~16:40이에요.")).toBeNull();
    expect(lunch("칼국수가 있어요. 영업: 일요일 11:40~20:50(요일별 상이)")).toBeNull();
    expect(lunch("칼국수가 있어요. 오늘(일요일) 간다면 오후 4시 반부터 밤 11시까지예요.")).toBeNull();
    expect(lunch("칼국수가 있어요. 평일·주말 11:20~14:40 / 17:10~21:20")).toBe("12345");
    expect(lunch("보쌈 정식은 평일 점심 17,300원, 평일 저녁 26,400원이에요.")).toBeNull();
    expect(lunch("칼국수가 있어요. 디너 17:40~21:10")).toBeNull();
    expect(lunch("칼국수가 있어요. 월~금 17:20~01:00, 토·일 12:00~01:00")).toBe("");
    expect(lunch("칼국수가 있어요. 평일은 저녁에만 문을 열어요.")).toBe("저녁만");
    expect(one("칼국수가 있어요. 월요일은 정기휴무가 아니에요.").closed).toEqual([]);
  });
  test("저녁에는 무엇과 무엇이 있다고 하면 둘 다 저녁 메뉴다", () => {
    expect(said("덮밥은 14,000원입니다. 저녁에는 낙지전골 42,000원과 아귀찜 48,000원도 있어요.").map((d) => d[3])).toEqual([null, "dinner", "dinner"]);
    expect(said("저녁에는 코스만 있고 점심에는 솥밥이 12,000원, 메밀국수가 9,000원이에요.").slice(-2).map((d) => d[3])).toEqual(["lunch", null]);
  });
  test("처음 보는 말이 붙은 이름은 앞뒤가 끊긴 자리에서만 이름으로 본다", () => {
    expect(said("풍미 정식은 14,000원이고, 큰언덕 물회(15,000원)도 있어요.").map((d) => d[0])).toEqual(["풍미 정식", "큰언덕 물회"]);
    expect(said("파스타뿐 아니라 뇨끼도 있고, 부담 없이 짜장면을 먹기 좋으며, 다이닝코드 우동 후기가 많아요.").map((d) => d[0])).toEqual(["파스타", "뇨끼", "짜장면", "우동"]);
    expect(said("7가지 치즈 피자가 있어요.").map((d) => d[0])).toEqual(["치즈 피자"]);
  });
  test("값을 적은 메뉴는 그 값이 적힌 문장을 옮긴다", () => {
    const [d] = one("유린기를 찾는 사람이 많아요. 유린기는 28,000원이고 짬뽕은 9,000원입니다.").dishes;
    expect([d.name, d.price]).toEqual(["유린기", 28000]); expect(d.quote).toBe("유린기는 28,000원이고 짬뽕은 9,000원입니다.");
    expect(one("파스타&amp;피자 가게로 봉골레 파스타가 13,000원\\~15,000원이에요.").dishes[0].quote).toBe("파스타&피자 가게로 봉골레 파스타가 13,000원~15,000원이에요.");
  });
});

describe("음식 이름 사전", () => {
  test("등록 메뉴로만 이어지고 끝말이 겹치지 않는다", () => {
    const ids = new Set(MENUS.map((m) => m.id)), words = HEADS.map(([w]) => w);
    expect(HEADS.filter(([, id]) => id !== null && !ids.has(id))).toEqual([]);
    expect(words.filter((w, i) => words.indexOf(w) !== i)).toEqual([]);
  });
  test("긴 이름에서 바탕 메뉴를 찾는다", () => {
    expect([baseMenu("미나리 육회비빔밥"), baseMenu("차돌짬뽕"), baseMenu("규카츠 정식")]).toEqual(["bibimbap", "jjamppong", "gyukatsu"]);
    expect(baseMenu("오리주물럭") ?? null).toBeNull();
  });
  test("이름에 드러난 재료를 알레르기에 더한다", () => {
    expect(wordAllergens("새우볶음밥")).toContain("새우");
    expect(wordAllergens("명란크림우동")).toEqual(expect.arrayContaining(["우유"]));
    expect(wordAllergens("해물 뚝배기 정식")).toEqual(["새우", "오징어", "조개류"]); expect(wordAllergens("쉬림프 앤초비 오일 파스타")).toEqual(expect.arrayContaining(["새우", "생선", "밀"]));
    expect([wordAllergens("한우 육회"), wordAllergens("숙성 모둠회 정식")].map((a) => a.includes("생선"))).toEqual([false, true]);
    expect(numbersOf(["밀", "달걀", "참깨"])).toEqual([1, 6]);
    expect(allergyText(["참깨", "밀", "달걀"])).toBe("1.달걀 6.밀 참깨");
  });
});

describe("동네 하나의 답변을 모은다", () => {
  const ask = (text: string, slug: string, ...answers: [model: string, text: string, names: string[], status?: string][]): GrResult => ({
    question: { slug, text }, week_start: "2026-12-20", models: [{ model_id: "naver/ai-tab", name: "네이버 AI탭" }],
    responses: answers.map(([model_id, response_text, names, status = "ok"]) => ({ model_id, status, measured_at: "2026-12-20T03:00:00Z", response_text, entities: names.map((name) => ({ slug: `${name}-seoul-gangnam`, name })) })),
  });
  const q = ask("강남 한식 맛집 추천해 줘", "places-dining-korean--seoul-gangnam",
    ["openai/gpt", "가나식당은 곤드레솥밥이 14,000원이에요. 매주 월요일은 휴무예요.", ["가나식당"]],
    ["naver/ai-tab", "가나식당\n곤드레 솥밥은 14,000원이고, 제육정식은 11,000원이에요.", ["가나식당", "캐치테이블", "역삼"]],
    ["google/gemini", "가나식당\n대표 메뉴: 곤드레솥밥\n가격은 15,000원", ["가나식당"], "failed"]);
  test("여러 AI가 말한 같은 메뉴를 하나로 묶고, 값과 쉬는 날을 붙인다", () => {
    const b = buildBoard("seoul-gangnam", [q]), [s] = b.shops;
    expect(b).toMatchObject({ area: "seoul-gangnam", week: "2026-12-20", measured: "2026-12-20", asks: [{ kind: "korean", ais: 2, named: 1 }] });
    expect(b.ais).toEqual(["ChatGPT", "네이버 AI탭"]);
    expect(b.shops).toHaveLength(1); // 예약 앱과 동네 이름은 가게가 아니다
    expect(s.dishes.map((d) => [d.name.replace(/\s/g, ""), d.price, d.ais.length])).toEqual([["곤드레솥밥", 14000, 2], ["제육정식", 11000, 1]]);
    expect(s.closed).toEqual([1]);
  });
  test("평일 점심에 여는 날을 알면 적고, 점심 메뉴가 있는데 닷새 다 닫는다고 하면 믿지 않는다", () => {
    const closed = (text: string) => buildBoard("seoul-gangnam", [ask("강남 한식 맛집 추천해 줘", "places-dining-korean--seoul-gangnam", ["openai/gpt", `가나식당은 ${text}`, ["가나식당"]])]).shops[0].closed;
    expect(closed("곤드레솥밥이 14,000원이에요. 매일 11:00~21:00 영업해요.")).toEqual([]);
    expect(closed("곤드레솥밥이 14,000원이에요.")).toBeUndefined();
    expect(closed("곤드레솥밥이 14,000원이에요. 매일 17:00~23:00 영업해요.")).toEqual([1, 2, 3, 4, 5]);
    expect(closed("점심 곤드레솥밥이 14,000원이에요. 매일 17:00~23:00 영업해요.")).toBeUndefined();
  });
  test("지난주에 없던 메뉴만 새 메뉴로 표시한다", () => {
    const old = buildBoard("seoul-gangnam", [{ ...ask("강남 한식 맛집 추천해 줘", "places-dining-korean--seoul-gangnam", ["openai/gpt", "가나식당은 곤드레솥밥이 14,000원이에요.", ["가나식당"]]), week_start: "2026-12-13" }]);
    const b = buildBoard("seoul-gangnam", [q], old);
    expect(b.shops[0].dishes.map((d) => !!d.fresh)).toEqual([false, true]);
    expect(b.shops[0].dishes[0].id).toBe(old.shops[0].dishes[0].id); // 공유 주소가 다음 주에도 열리려면 같은 메뉴는 같은 id여야 한다
  });
  test("한 사람 값과 2인 값이 함께 있으면 한 사람 값을 쓰고, 가게 이름의 괄호를 푼다", () => {
    const b = buildBoard("seoul-gangnam", [ask("강남 중식 맛집 추천해 줘", "places-dining-chinese--seoul-gangnam",
      ["openai/gpt", "가나반점은 쟁반짜장이 2인 24,000원이에요.", ["가나반점 (역삼점)"]], ["google/gemini", "가나반점은 쟁반짜장이 13,000원이에요.", ["가나반점 (역삼점)"]], ["naver/ai-tab", "다라각\n탕수육은 소 19,000원입니다.", ["다라각(Dara)"]])]);
    expect(b.shops.map((s) => [s.name, s.dishes[0].price, s.dishes[0].per])).toEqual([["가나반점 역삼점", 13000, undefined], ["다라각", 19000, "소"]]);
  });
  test("일식집의 정식은 무엇이 나오는지 몰라서 백반으로 치지 않는다", () => {
    const of = (kind: string) => buildBoard("seoul-gangnam", [ask("강남 맛집 추천해 줘", `places-dining-${kind}--seoul-gangnam`, ["naver/ai-tab", "가나식당\n모둠 정식은 13,000원이고, 가정식은 11,000원입니다.", ["가나식당"]])]).shops[0].dishes.map((d) => [d.name, d.menu]);
    expect(of("korean")).toEqual([["모둠 정식", "baekban"], ["가정식", "baekban"]]); expect(of("japanese")).toEqual([["모둠 정식", null], ["가정식", "baekban"]]);
  });
  test("메뉴를 콕 집어 물은 전국 질문은 물은 메뉴를 넣고, 창업 질문은 뺀다", () => {
    const b = buildBoard(NATION, [ask("떡볶이 프랜차이즈 추천해 줘", "restaurant-brands-best-general-4", ["openai/gpt", "가나분식이 유명해요.", ["가나분식"]]), ask("창업하기 좋은 외식 프랜차이즈", "restaurant-brands-best-general-7", ["openai/gpt", "다라피자는 피자가 좋아요.", ["다라피자"]])]);
    expect(b.shops.map((s) => [s.name, s.dishes[0].menu])).toEqual([["가나분식", "tteokbokki"]]);
  });
  test("아직 재지 않은 질문은 건너뛰고, slug가 없는 가게는 id로 적는다", () => {
    const id = "0b7e6a52-1c2d-4e3f-8a9b-0c1d2e3f4a5b", fresh = structuredClone(q);
    for (const r of fresh.responses) r.entities = [{ id, slug: null, name: "가나식당" }];
    const b = buildBoard("seoul-gangnam", [{ ...ask("강남 양식 맛집 추천해 줘", "places-dining-western--seoul-gangnam"), week_start: null }, fresh]);
    expect(b).toMatchObject({ week: "2026-12-20", asks: [{ kind: "korean" }] }); expect(b.shops.map((s) => [s.slug, s.ask])).toEqual([[id, 0]]);
    expect([GR.shop(id), GR.shop("가나식당-seoul-gangnam")]).toEqual([null, "https://www.genrank.com/ko-kr/e/%EA%B0%80%EB%82%98%EC%8B%9D%EB%8B%B9-seoul-gangnam"]);
  });
  test("동네와 AI 이름을 알아본다", () => {
    expect([areaOfShop("가나식당-busan-seomyeon"), areaOfShop("가나식당-busan"), areaOfShop("버거킹")]).toEqual(["busan-seomyeon", "busan", NATION]);
    expect([isTown("홍대"), isTown("경동시장"), isTown("가나식당")]).toEqual([true, true, false]);
    expect([aiName("google/ai-overview"), aiName("x/y", "새 AI")]).toEqual(["구글 AI 개요", "새 AI"]);
    expect(findAreas("역삼역")[0]?.slug).toBe("seoul-gangnam"); expect(findAreas("없는동네")).toEqual([]);
  });
  test("여섯 AI의 답이 모두 온 동네에서 가게와 값을 넉넉히 찾는다", () => {
    const b = buildBoard("seoul-mapo", ["korean", "chinese", "japanese", "western"].flatMap((k) => result(`places-dining-${k}--seoul-mapo`, "2026-12-20") ?? []));
    expect(b.asks).toHaveLength(4); expect(b.shops.length).toBeGreaterThan(25);
    const dishes = b.shops.flatMap((s) => s.dishes);
    expect(dishes.filter((d) => d.menu).length / dishes.length).toBeGreaterThan(.95);
    expect(dishes.filter((d) => d.price).length / dishes.length).toBeGreaterThan(.6);
    for (const d of dishes) { expect(d.quote).not.toBe(""); if (d.price) expect(d.price).toBeGreaterThanOrEqual(5000); }
  });
});
