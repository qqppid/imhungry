import { describe, expect, test } from "vitest";
import { HEADS, allergyText, baseMenu, numbersOf, wordAllergens } from "@/data/dishes";
import { MENUS } from "@/data/menus";
import { NATION, areaOfShop, findAreas } from "@/lib/areas";
import { aiName, buildBoard, isTown, type GrResult } from "@/lib/board";
import { readAnswer } from "@/lib/extract";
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
파하칼국수 | 성수 | 보리된장국수(13,500원), 바지락칼국수(10,000원) | 월~토 11:00~20:00 (일요일 휴무) | 조용함
거너스시 | 성수 | 모둠초밥 18,000원 | 화~일 11:30~21:00 | 바 자리`, "파하칼국수", "거너스시");
    expect(menu(r["파하칼국수"])).toEqual([["보리된장국수", 13500], ["바지락칼국수", 10000]]);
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
  test("지난주에 없던 메뉴만 새 메뉴로 표시한다", () => {
    const old = buildBoard("seoul-gangnam", [{ ...ask("강남 한식 맛집 추천해 줘", "places-dining-korean--seoul-gangnam", ["openai/gpt", "가나식당은 곤드레솥밥이 14,000원이에요.", ["가나식당"]]), week_start: "2026-12-13" }]);
    const b = buildBoard("seoul-gangnam", [q], old);
    expect(b.shops[0].dishes.map((d) => !!d.fresh)).toEqual([false, true]);
    expect(b.shops[0].dishes[0].id).toBe(old.shops[0].dishes[0].id); // 공유 주소가 다음 주에도 열리려면 같은 메뉴는 같은 id여야 한다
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
