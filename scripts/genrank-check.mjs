// GenRank에 음식 데이터가 얼마나 있는지 본다. 1번만 호출한다.  실행: npm run genrank:check
const key = process.env.GENRANK_API_KEY;
if (!key) { console.error("GENRANK_API_KEY가 없어. .env.local에 넣고 다시 실행해줘."); process.exit(1); }
const res = await fetch("https://www.genrank.com/api/v2/categories?language=ko&limit=1000", { headers: { Authorization: `Bearer ${key}` } });
if (!res.ok) { console.error(res.status, await res.text()); process.exit(1); }
const { categories } = await res.json();
const food = categories.filter((c) => /식당|외식|음식|맛집|식품|간편식|레시피|카페|배달/.test(c.name_ko)).sort((a, b) => b.questions - a.questions);
console.table(food.map((c) => ({ key: c.key, 이름: c.name_ko, 질문: c.questions, 지역질문: c.regional_questions, "1위": c.leaders?.[0]?.name ?? "" })));
console.log(`음식 관련 카테고리 ${food.length}개 / 전체 ${categories.length}개`);
console.log("비워두면 places-dining과 services-restaurant-brands를 읽어. 바꾸고 싶을 때만 key를 골라 .env.local에  GENRANK_CATEGORIES=key1,key2  로 넣으면 그것만 읽어.");
