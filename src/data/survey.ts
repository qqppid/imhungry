/**
 * 국가데이터처가 조사한 외식 한 그릇(1인분)의 시·도 평균값.
 * 한국소비자원 참가격의 외식비 표에서 2026년 10월 것을 옮겼다. AI가 적은 값과 맞춰 볼 때만 쓴다.
 * 표에 없는 곳(세종)은 견주지 않는다.
 */
export const SURVEY = { month: "2026년 10월", url: "https://www.price.go.kr/tprice/portal/servicepriceinfo/dineoutprice/dineOutPriceList.do" };

const FOODS = ["냉면", "비빔밥", "김치찌개 백반", "짜장면", "칼국수", "김밥", "삼계탕"] as const;
/** 시·도, 동네 주소의 첫 마디, FOODS 차례로 적은 값 */
const TABLE: [place: string, towns: string, won: number[]][] = [
  ["서울", "seoul", [12692, 12077, 8846, 7808, 10038, 3923, 18192]],
  ["경기", "gg", [10931, 9979, 8841, 7621, 9845, 3786, 17690]],
  ["인천", "incheon", [11917, 9000, 8667, 7083, 9000, 3667, 17000]],
  ["강원", "gangneung wonju chuncheon", [10667, 10444, 9000, 7167, 9500, 3389, 16556]],
  ["대전", "daejeon", [11000, 10700, 10600, 7600, 8800, 3300, 16800]],
  ["충북", "cheongju", [9714, 9429, 9714, 6857, 9000, 3286, 15714]],
  ["충남", "cheonan asan", [10500, 10150, 9600, 7100, 9200, 3380, 16400]],
  ["광주", "gwangju", [10600, 10800, 9100, 7400, 9400, 3860, 16800]],
  ["전북", "jeonju iksan", [10500, 12100, 9550, 7200, 9450, 3550, 17600]],
  ["전남", "mokpo suncheon yeosu", [9778, 9556, 8278, 7167, 9333, 2944, 16667]],
  ["제주", "jeju", [9750, 10500, 9625, 7750, 10375, 3625, 17000]],
  ["부산", "busan", [12000, 9686, 8429, 7000, 8071, 3571, 17429]],
  ["대구", "daegu", [11750, 10467, 8583, 7167, 7583, 3250, 17167]],
  ["울산", "ulsan", [10800, 11200, 9000, 7000, 9500, 3700, 15800]],
  ["경남", "changwon gimhae yangsan jinju", [10808, 9231, 8885, 6962, 8154, 3731, 17231]],
  ["경북", "pohang gumi", [10346, 9985, 9000, 6846, 8462, 3538, 16231]],
];
export interface Survey { /** 시·도 */ place: string; won: Record<(typeof FOODS)[number], number> }
const BY_TOWN = new Map(TABLE.flatMap(([place, towns, won]) => { const s: Survey = { place, won: Object.fromEntries(FOODS.map((f, i) => [f, won[i]])) as Survey["won"] }; return towns.split(" ").map((t) => [t, s] as const); }));
/** 그 동네가 있는 시·도의 조사값 */
export const surveyOf = (area: string): Survey | null => BY_TOWN.get(area.split("-")[0]) ?? null;
export const jajangSurvey = (area: string): number | null => surveyOf(area)?.won.짜장면 ?? null;
