/**
 * 국가데이터처가 조사한 자장면 한 그릇(1인분)의 시·도 평균값.
 * 한국소비자원 참가격의 외식비 표에서 2026년 10월 것을 옮겼다. AI가 적은 값이 터무니없지 않은지 맞춰 볼 때만 쓴다.
 * 표에 없는 곳(세종)은 견주지 않는다.
 */
export const SURVEY = { month: "2026년 10월", url: "https://www.price.go.kr/tprice/portal/servicepriceinfo/dineoutprice/dineOutPriceList.do" };

/** 동네 주소의 첫 마디 → 그 시·도의 평균값 */
const JAJANG = new Map(([
  [7808, "seoul"], [7621, "gg"], [7083, "incheon"], [7167, "gangneung wonju chuncheon"], [7600, "daejeon"], [6857, "cheongju"], [7100, "cheonan asan"],
  [7400, "gwangju"], [7200, "jeonju iksan"], [7167, "mokpo suncheon yeosu"], [7750, "jeju"],
  [7000, "busan"], [7167, "daegu"], [7000, "ulsan"], [6962, "changwon gimhae yangsan jinju"], [6846, "pohang gumi"],
] as [number, string][]).flatMap(([won, places]) => places.split(" ").map((p) => [p, won] as const)));
export const jajangSurvey = (area: string): number | null => JAJANG.get(area.split("-")[0]) ?? null;
