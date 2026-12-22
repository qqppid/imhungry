/** 지어낸 가게와 답변. 가짜 GenRank 서버(mock-genrank.mjs)와 테스트가 같이 쓴다. 응답 모양만 GenRank API v2를 따른다. */
import { readFileSync } from "node:fs";

const rows = [...readFileSync(new URL("../src/lib/areas.ts", import.meta.url), "utf8").matchAll(/\["([a-z-]+)", "([가-힣]+)"/g)].map(([, slug, name]) => ({ slug, name }));
const rng = (seed) => { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0; const t = Math.imul(h ^ (h >>> 13), 3266489909); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; }; };
const shuffle = (list, R) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const KIND = {
  korean: { name: "한식", tails: ["식당", "밥상", "국밥", "솥밥", "칼국수", "쌈밥집", "옥", "회관"], menu: { 보리된장국수: 12500, 곤드레솥밥: 14000, 강된장쌈밥: 12000, 순대국밥: 10000, 제육정식: 11000, "미나리 육회비빔밥": 16000, 들기름막국수: 12000, "소불고기 솥밥": 15000, 바지락칼국수: 10000, 김치찌개: 9500, 갈치조림: 16000, 전복죽: 14000, 뚝배기불고기: 12000, 황태해장국: 9800, 닭곰탕: 11000, "간장게장 정식": 19000, 떡갈비정식: 16000, 돼지국밥: 9500, 추어탕: 11000, 가자미미역국: 13000 } },
  chinese: { name: "중식", tails: ["반점", "각", "짬뽕", "루", "성"], menu: { 짜장면: 7500, 간짜장: 8500, 삼선짬뽕: 11000, 차돌짬뽕: 12000, 새우볶음밥: 9500, 우육면: 13000, 마파두부밥: 10000, 찹쌀탕수육: 19000, 유린기: 23000, 샤오롱바오: 9000 } },
  japanese: { name: "일식", tails: ["라멘", "스시", "카츠", "소바", "동"], menu: { "닭육수 라멘": 11000, 등심돈카츠: 13000, 카이센동: 19000, 히츠마부시: 28000, 명란크림우동: 13000, 냉모밀: 10000, "규카츠 정식": 19000, 연어덮밥: 15000, 스테이크덮밥: 14000, 모둠초밥: 18000, 아부라소바: 11000 } },
  western: { name: "양식", tails: ["키친", "다이닝", "파스타", "테이블", "버거"], menu: { 봉골레파스타: 17000, "트러플 크림뇨끼": 21000, 마르게리타피자: 19000, 수제버거: 12900, 버섯리조또: 18000, 라자냐: 19500, 함박스테이크: 14500, 에그베네딕트: 16500, 부라타샐러드: 17000 } },
};
const HEADS = ["가나", "다라", "마바", "사아", "자차", "카타", "파하", "거너", "더러", "머버", "서어", "저처"];
const AIS = [["naver/ai-briefing", "네이버 AI 브리핑", "Naver", 1.2], ["openai/gpt-6-luna", "GPT-6 Luna", "OpenAI", 1], ["anthropic/claude-haiku-5.5", "Claude Haiku 5.5", "Anthropic", .6], ["google/ai-overview", "AI 개요", "Google", 1], ["google/gemini-3.5-flash-lite", "Gemini 3.5 Flash-Lite", "Google", .8], ["naver/ai-tab", "네이버 AI탭", "Naver", .8]];
const MODELS = AIS.map(([model_id, name, provider, weight]) => ({ model_id, name, provider, weight, web_search: true, collection: /ai-/.test(model_id) ? "serp" : "api" }));

const won = (n) => `${n.toLocaleString("ko-KR")}원`;
const man = (n) => (n % 10000 ? `${Math.floor(n / 10000) ? Math.floor(n / 10000) + "만 " : ""}${Math.floor((n % 10000) / 1000)}천 원` : `${n / 10000}만 원`);

/** 한 동네, 한 업종의 가게들. 주가 바뀌면 메뉴가 조금 바뀐다. */
function shopsOf(kind, area, week) {
  const R = rng(kind + area.slug), k = KIND[kind], step = .85 + (rng(area.slug)() * .45);
  return shuffle(HEADS, R).slice(0, 9).map((h, i) => {
    const name = `${h}${k.tails[Math.floor(R() * k.tails.length)]}${i % 3 ? "" : ` ${area.name}점`}`, W = rng(name + area.slug + (i % 4 ? "" : week));
    const dishes = shuffle(Object.entries(k.menu), W).slice(0, 2 + Math.floor(R() * 2)).map(([dish, price]) => ({ dish, price: Math.round(price * step * (.94 + R() * .14) / 500) * 500 }));
    return { name, slug: `${name.replace(/\s/g, "")}-${area.slug}`, dishes };
  });
}
const josa = (w, a, b) => (((w.charCodeAt(w.length - 1) - 0xac00) % 28) ? a : b);
const write = {
  "naver/ai-briefing": (list, area) => `${area.name}에서 찾는 분이 많은 곳을 정리했습니다.\n\n식당 이름 | 주요 메뉴 | 특징\n${list.slice(0, 4).map((s) => `${s.name} | ${s.dishes.map((d) => d.dish).join(", ")} | 점심에 줄이 긴 편`).join("\n")}\n\n${list.slice(0, 3).map((s) => `${s.name}${josa(s.name, "은", "는")} ${s.dishes[0].dish}${josa(s.dishes[0].dish, "이", "가")} ${won(s.dishes[0].price)}입니다.[4]`).join("\n")}`,
  "openai/gpt-6-luna": (list) => `점심에 가기 좋은 곳으로 골랐어요.\n\n${list.slice(1, 5).map((s) => `${s.name} — ${s.dishes[0].dish} 한 끼\n${s.dishes[0].dish}${josa(s.dishes[0].dish, "이", "가")} 대략 ${man(s.dishes[0].price)}대예요. ${s.dishes[1].dish}도 많이 찾아요. (example.com)`).join("\n\n")}\n\n하나만 고르자면 ${list[1].name}예요.`,
  "anthropic/claude-haiku-5.5": (list) => `${list.slice(0, 6).map((s, i) => `${i + 1}. ${s.name}: 역에서 걸어서 5분 거리예요. ${s.dishes.slice(0, 2).map((d) => d.dish).join(", ")}${josa(s.dishes[0].dish, "이", "가")} 대표 메뉴예요. 평점 4.5, 리뷰 1,234건.`).join("\n")}\n\n참고 사항\n방문 전에 영업시간을 확인하세요.`,
  "google/ai-overview": (list, area) => `[강조 표시 시작]${area.name}[강조 표시 끝]에서 자주 언급되는 곳이에요.\n\n식당명 | 지역 | 대표 메뉴 & 가격대 | 영업시간(참고) | 핵심 특징\n${list.slice(2, 7).map((s, i) => `${s.name} | ${area.name} | ${s.dishes.map((d) => `${d.dish} ${won(d.price)}`).join(", ")} | ${["매일 11:30~21:00", "월~토 11:00~20:00", "화~일 11:00~21:00", "매일 17:00~23:00", "매일 11:00~15:00"][i]} | 회식보다 점심에 알맞음`).join("\n")}`,
  "google/gemini-3.5-flash-lite": (list) => list.slice(3, 8).map((s, i) => `${i + 1}. ${s.name}\n특징: 재료 손질이 깔끔한 집\n대표 메뉴: ${s.dishes.map((d) => d.dish).join(", ")}\n팁: 12시 전에 가면 덜 기다려요.`).join("\n\n"),
  "naver/ai-tab": (list) => `${list.slice(4, 9).map((s) => `${s.name}\n${s.name}\n${s.dishes[0].dish}${josa(s.dishes[0].dish, "은", "는")} ${won(s.dishes[0].price)}이고, ${s.dishes[1].dish}${josa(s.dishes[1].dish, "은", "는")} ${won(s.dishes[1].price)}이에요. [9]`).join("\n\n")}\n\n누구와 함께 가시나요?\nAI 답변으로 정확하지 않은 정보가 포함될 수 있어요.`,
};
const BRANDS = { "치킨": "best-general", "피자": "2", "버거": "3", "떡볶이": "4", "족발·보쌈": "5", "마라탕": "6", "샐러드": "8" };
const NATION = { slug: "kr", name: "서울" };

/** /questions/results의 results 한 칸 */
export function result(slug, week) {
  let text, shops, area = NATION, categories;
  const local = /^places-dining-(korean|chinese|japanese|western)--(.+)$/.exec(slug), brand = /^restaurant-brands-(.+)$/.exec(slug), nation = /^places-dining-(korean|chinese|japanese|western)-(\d)$/.exec(slug), plain = /^places-dining-(\d)$/.exec(slug);
  if (local) { area = rows.find((r) => r.slug === local[2]); if (!area) return null; text = `${area.name} ${KIND[local[1]].name} 맛집 추천해 줘`; shops = shopsOf(local[1], area, week); categories = [`places-dining-${local[1]}`]; }
  else if (brand) { const [food] = Object.entries(BRANDS).find(([, v]) => v === brand[1]) ?? []; if (!food) return null; text = `${food} 프랜차이즈 추천해 줘`; shops = HEADS.slice(0, 9).map((h) => ({ name: `${h}${food.split("·")[0]}`, slug: `${h}${food}`, dishes: [{ dish: food.split("·").at(-1), price: 15000 }, { dish: `매운 ${food.split("·").at(-1)}`, price: 16000 }] })); categories = ["services-restaurant-brands"]; }
  else if (nation || plain) { const kind = nation?.[1] ?? Object.keys(KIND)[plain[1] % 4]; text = nation ? `서울에서 ${KIND[kind].name} 잘하는 곳 ${nation[2]}` : `점심 먹기 좋은 식당 추천 ${plain[1]}`; shops = shopsOf(kind, NATION, week).map((s) => ({ ...s, slug: `${s.slug}-${slug}` })); categories = ["places-dining"]; }
  else return null;
  const at = `${week}T03:00:00Z`, R = rng(slug);
  return {
    question: { id: slug, slug, text, status: "active", region_id: local ? area.slug : null, categories }, week_start: week, methodology_version: "7.2", models: MODELS,
    responses: AIS.map(([model_id]) => { if (R() < .06) return { model_id, measured_at: at, status: "empty", response_text: null, entities: [], citations: [] }; const list = shuffle(shops, rng(slug + model_id)); const body = write[model_id](list, area); return { model_id, measured_at: at, status: "ok", response_text: body, entities: list.filter((s) => body.includes(s.name)).map((s, i) => ({ id: s.slug, slug: s.slug, name: s.name, rank: i + 1 })), citations: [] }; }),
    entities: shops.map((s) => ({ id: s.slug, slug: s.slug, name: s.name })),
  };
}

export const thisWeek = () => { const d = new Date(Date.now() + 9 * 36e5); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10); };

/** 주소를 받아 [상태, 본문, 헤더]를 돌려주는 가짜 API. quota는 하루에 읽을 수 있는 질문 수 */
export function mockApi({ week = thisWeek(), quota = 1000, fail = false, empty = false } = {}) {
  const api = { week, left: quota, fail, empty, calls: [] };
  api.handle = (url) => {
    const path = url.pathname.replace(/^\/api\/v2/, ""), q = url.searchParams, head = () => ({ "X-Quota-Remaining": String(api.left), "X-Quota-Month-Remaining": String(api.left * 5) });
    api.calls.push(path);
    if (api.fail) return [503, { error: "mock", code: "UNAVAILABLE" }, { "Retry-After": "60" }];
    const slugs = path === "/questions/results" ? (q.get("slugs") ?? "").split(",") : [""];
    if (slugs.length > api.left) return [429, { error: "mock quota", code: "QUOTA_EXCEEDED" }, { ...head(), "Retry-After": "3600" }];
    api.left -= slugs.length;
    const ok = (data) => [200, data, head()];
    if (path === "/runs") return ok({ runs: [{ week_start: api.week, scope: q.get("scope") ?? "national", status: "completed" }] });
    if (path === "/categories") return ok({ categories: [{ key: "places-dining", name_ko: "식당", level: 1, parent_key: null, questions: 20 }, { key: "services-restaurant-brands", name_ko: "외식 프랜차이즈", level: 1, parent_key: null, questions: 8 }] });
    const list = /^\/categories\/([^/]+)\/questions$/.exec(path);
    if (list) return ok({ questions: (list[1] === "places-dining" ? [...[1, 2, 3, 4].map((n) => `places-dining-${n}`), ...Object.keys(KIND).flatMap((k) => [1, 2].map((n) => `places-dining-${k}-${n}`))] : Object.values(BRANDS).map((b) => `restaurant-brands-${b}`)).map((slug) => ({ slug, status: "active" })) });
    if (path === "/regions") return ok({ regions: rows.map((r, i) => ({ slug: r.slug, name_ko: r.name, leaves: Object.keys(KIND).filter((k, j) => (i + j * 3) % 7 || i < 6).map((k) => ({ key: `places-dining-${k}`, published: (i + 1) % 9 > 0, weeks_measured: 6 })) })) });
    if (path === "/questions/results") { const all = slugs.map((s) => [s, api.empty ? null : result(s, api.week)]); return ok({ results: all.filter(([, r]) => r).map(([, r]) => r), missing: all.filter(([, r]) => !r).map(([s]) => s) }); }
    return [404, { error: "mock", code: "NOT_FOUND" }, head()];
  };
  return api;
}
