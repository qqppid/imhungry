import { HEADS } from "@/data/dishes";
import { AREAS } from "./areas";

/**
 * AI 답변 원문에서 "어느 가게의 어떤 메뉴가 얼마인지, 점심에 여는지"를 뽑는다.
 * GenRank가 정리해 주는 것은 가게 이름과 순서까지다. 메뉴, 값, 영업시간은 문장 속에만 있다.
 * AI 여섯 곳이 표, 목록, 이어 쓴 문장으로 저마다 다르게 답해서 줄마다 "지금 누구 얘기인가"를 따라간다.
 */
/** 읽는 규칙을 고치면 하나 올린다. 저장해 둔 답변도 새 규칙으로 다시 받는다. */
export const RULES = 6;
export interface Named { slug: string; name: string }
export interface FoundDish {
  name: string; price: number | null; upto: number | null;
  /** 한 사람 몫이 아닌 값에 붙는 말: "2인", "소", "100g", "세트" */
  per: string | null;
  when: "lunch" | "dinner" | "side" | null; quote: string;
}
export interface FoundShop {
  slug: string;
  dishes: FoundDish[];
  /** 메뉴 없이 적힌 1인 값 */
  range: [number, number] | null;
  /** 점심에 문을 연다고 적힌 요일 (0 일요일 ~ 6 토요일). 영업시간이 없으면 null */
  open: number[] | null;
  /** 쉰다고 적힌 요일 */
  closed: number[];
  dinnerOnly: boolean;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const flat = (s: string) => s.replace(/[\s()·・.,'"’‘“”&/-]/g, "").toLowerCase();

/** 마크다운, 링크, 각주 번호를 걷어내고 글자만 남긴다 */
export function clean(raw: string): string {
  return raw.replace(/\r/g, "").replace(/\\(?=[~\-*_.#+!|()[\]])/g, "").replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (_, x: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", "#39": "'" })[x]!).replace(/<br\s*\/?>/gi, ", ").replace(/<[^>\n]+>/g, "").replace(/\[강조 표시 (?:시작|끝)\]/g, "")
    .replace(/!?\[([^\]\n]*)\]\([^)\s]*\)/g, "$1").replace(/https?:\/\/[^\s)]+/g, "")
    .replace(/\(\s*(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[\s,/][^)\n]*)?\)/gi, "")
    .replace(/\[\^?\d+(?:\s*,\s*\d+)*\]/g, "").replace(/【[^】\n]*】/g, "").replace(/\*{1,3}|_{2,3}|`+/g, "").replace(/^\s*#{1,6}\s*/gm, "")
    .replace(/（/g, "(").replace(/）/g, ")").replace(/：/g, ":").replace(/[\u00a0\u3000]/g, " ").replace(/[ ]{2,}/g, " ");
}

// ── 값 ────────────────────────────────────────────
/** 1만 4천, 1만 4,000, 만 2천 5백, 14,000, 14000, 9천 */
const THOUSANDS = String.raw`\d\s?천(?:\s?\d{3}|\s?\d\s?백)?`;
const AMOUNT = String.raw`(?:(?:\d+(?:\.\d+)?|(?<![\d가-힣]))\s?만\s?(?:\d,\d{3}|\d{3,4}|${THOUSANDS}|\d\s?백)|\d+(?:\.\d+)?\s?만|\d{1,3}(?:,\d{3})+|\d{4,6}|${THOUSANDS})`;
const amount = (s: string) => {
  const below = (t: string) => { const m = /^(?:(\d)천)?(?:(\d)백|(\d{3}))?$/.exec(t); return m ? +(m[1] ?? 0) * 1000 + +(m[2] ?? 0) * 100 + +(m[3] ?? 0) : +t; };
  const t = s.replace(/[\s,]/g, ""), man = /^(\d+(?:\.\d+)?)?만(.*)$/.exec(t);
  return man ? Math.round(+(man[1] ?? 1) * 10000) + below(man[2]) : below(t);
};
const span = (a: number, b: number) => (b > a ? `⟦${a}~${b}⟧` : `⟦${a}⟧`);
/** "1만 2천~2만 원대", "13,500원", "만원"을 ⟦낮은값~높은값⟧ 하나로 바꾼다. 리뷰 수나 전화번호와 섞이지 않게 "원"이 붙은 것만 본다. */
export function markPrices(line: string): string {
  return line
    // "1~2만 원", "7~8천 원"은 앞 숫자에 단위가 없다
    .replace(/(?<![\d.,])(\d{1,2})\s?[~\-–—]\s?(\d{1,2})\s?(만|천)\s?원(?:\s?대)?/g, (_, a: string, b: string, unit: string) => span(+a * (unit === "만" ? 10000 : 1000), +b * (unit === "만" ? 10000 : 1000)))
    .replace(new RegExp(`(${AMOUNT})\\s?원?대?\\s?(?:[~\\-–—]|에서|부터)\\s?(${AMOUNT})\\s?원(?:\\s?대)?`, "g"), (_, a: string, b: string) => span(amount(a), amount(b)))
    // "1만 원대"는 만 원이 아니라 만 원에서 만구천 원 사이다
    .replace(new RegExp(`(${AMOUNT})\\s?원\\s?대`, "g"), (_, a: string) => { const n = amount(a), step = n % 10000 === 0 ? 10000 : n < 10000 && n % 1000 === 0 ? 1000 : 0; return span(n, n + step * 0.9); })
    .replace(new RegExp(`(${AMOUNT})\\s?원(?!\\s?(?:할인|추가|적립|이상|상당|쿠폰|이벤트|특가))`, "g"), (_, a: string) => `⟦${amount(a)}⟧`)
    .replace(/(?<![\d가-힣])만\s?원/g, "⟦10000⟧");
}
const TOKEN = /⟦(\d+)(?:~(\d+))?⟧/;
/** "2~3만 원대"처럼 만 단위로만 적힌 것은 메뉴 값이 아니라 그 가게의 값 수준이다 */
const loosely = (lo: number, hi: number | null) => hi !== null && lo % 10000 === 0 && (hi % 10000 === 0 || hi === lo + 9000);
/** 이름과 값 사이에 다른 말이 끼어 그 메뉴의 값이 아닌 경우 */
function notIts(between: string): boolean {
  if (/각각|(?:^|[\s(])각\s?$/.test(between)) return false;
  return /^\s?(?:와|과|이나|나|및|랑|이랑)\s(?!밥|공깃밥|반찬|꽃빵)/.test(between) || /^\s?[·/&+]\s?[가-힣A-Za-z]/.test(between) || /(?:^|\s)등(?:$|[\s을이의은도,()])/.test(between) || /[다요]\s?\(/.test(between)
    || /,\s?(?!(?:가격|값|점심|평일|런치|단품|대략|약|보통|기본|한 그릇|밥|공깃밥|반찬))[가-힣]/.test(between);
}
/** 한 사람 몫 값이 아니면 무엇의 값인지. before: 같은 절에서 이름 앞, after: 값 바로 뒤 */
function perOf(before: string, name: string, between: string, after: string): string | null {
  if (/(?:어린이|키즈|유아)(?!\s?(?:의자|동반|식기|룸|존|놀이))/.test(before + name + between)) return "어린이";
  if (/100\s?g/.test(between)) return "100g";
  const people = /(\d)(?:\s?[~\-–]\s?(\d))?\s?인(?!\s?(?:이상|부터|분부터|까지))/;
  // 값 뒤에 붙은 "(2인)"이나 "으로, 2인 메뉴"도 몇 사람 몫인지 말한 것이다
  const m = people.exec(between) ?? people.exec(/[^,.·]{0,18}$/.exec(before)![0]) ?? /^\s?[(/]\s?(\d)(?:\s?[~\-–]\s?(\d))?\s?인(?!\s?(?:이상|부터))/.exec(after) ?? /^(?:으로|이며|이라|이고|인)?,?\s?(?:둘 다\s|모두\s)?(\d)(?:\s?[~\-–]\s?(\d))?\s?인(?:분|용)?\s?(?:메뉴|기준|분량)/.exec(after);
  if (m && +(m[2] ?? m[1]) >= 2) return m[2] ? `${m[1]}~${m[2]}인` : `${m[1]}인`;
  const size = /(?:^|[\s(,/])(특대|소|중|대)(?:자|짜|\s?사이즈)?\)?\s?(?:는|은|가|이|기준)?\s?$/.exec(between);
  if (size) return size[1];
  if (/크기|사이즈/.test(between)) return "크기별";
  if (/^(?:으로|이라|이며|이고|이어서|이니)?,?\s?(?:여럿이|여러\s?(?:명|사람)|둘이|셋이)/.test(after)) return "여럿";
  // "깐풍기+짬뽕 27,600원", "돈까스와 우동 세트는 16,400원"은 뒤엣것 하나의 값이 아니다
  return /\+\s?$/.test(before) || /세트/.test(between) || (/(?:와\s|과\s|&\s?)$/.test(before) && /세트/.test(name)) ? "세트" : null;
}

// ── 영업시간과 쉬는 날 ────────────────────────────────────
const WEEK = "일월화수목금토";
function daysOf(label: string): number[] {
  if (/매일|연중|평일.*주말/.test(label)) return [0, 1, 2, 3, 4, 5, 6];
  if (/평일/.test(label)) return [1, 2, 3, 4, 5];
  if (/주말/.test(label)) return [0, 6];
  const out = new Set<number>(), s = label.replace(/요일|\s/g, "");
  for (const m of s.matchAll(/([일월화수목금토])(?:[~\-–—]([일월화수목금토]))?/g)) {
    let a = WEEK.indexOf(m[1]); const b = m[2] ? WEEK.indexOf(m[2]) : a;
    for (;;) { out.add(a); if (a === b) break; a = (a + 1) % 7; }
  }
  return [...out];
}
const DAY = "[일월화수목금토](?:요일)?";
const DAYS = `(?:매일|연중무휴|평일\\s?[·,/]\\s?주말|평일|주말|(?<![가-힣])${DAY}(?:\\s?[~\\-–—·,/]\\s?${DAY})*)`;
/** "11:30", "오전 11시 30분", "오후 9시 반" */
const CLOCK = "(오전|오후|낮|저녁|밤|새벽)?\\s?(\\d{1,2})(?::(\\d{2})|시(?:\\s?(\\d{1,2})분|\\s?(반))?)";
const HOURS = new RegExp(`(?:(${DAYS})(?:은|는|에는|에)?\\s?:?\\s?)?${CLOCK}\\s?(?:[~\\-–—]|부터)\\s?${CLOCK}`, "g");
const clock = ([half, hour, min, min2, and]: (string | undefined)[]) => (+hour! % 12 === 0 && half === "밤" ? 24 : +hour! < 12 && /오후|저녁|밤/.test(half ?? "") ? +hour! + 12 : +hour!) + (and ? 0.5 : +(min ?? min2 ?? 0) / 60);
const REST = new RegExp(`(?:매주|매달|매월|첫째|둘째|셋째|넷째|[·,\\s\\d])*(${DAY}(?:\\s?[·,/]\\s?${DAY})*)(?:은|는|에|에는|마다)?\\s?(?:정기\\s?)?(?:휴무|휴일|휴점|쉬|쉰|쉽)(?!\\s?(?:가|는|은|일이|일은|일)?\\s?(?:아니|아닌|없|않))`, "g");

function readHours(raw: string, s: FoundShop, line = raw) {
  const text = raw.replace(new RegExp(`(${DAY})부터\\s?(${DAY})까지`, "g"), "$1~$2").replace(/나머지\s?(?:요일|날)/g, "매일"); // "월요일부터 토요일까지는", "나머지 요일은"
  // 답은 일요일에 받는다. "오늘(일요일) 방문한다면"이나 "일요일 12:00~21:00"만 보고는 평일에 여는지 알 수 없다.
  let label = "";
  if (!/오늘\s?(?:\(|은|방문|가)/.test(line)) for (const m of text.matchAll(HOURS)) {
    label = m[1] ?? label;
    const from = clock(m.slice(2, 7)); let to = clock(m.slice(7, 12));
    if (from > 24 || to > 26) continue;
    if (to <= from) to += !m[9] && to + 12 > from ? 12 : 24; // "오후 3시부터 5시", "17:00~02:00"
    const before = text.slice(0, m.index + m[0].search(/\d/)), after = text.slice(m.index + m[0].length);
    // "오후 3시부터 5시까지는 쉬는 시간". 이름 없이 적혀도 낮에 두세 시간만 여는 식당은 없다.
    if (from >= 13.5 && to <= 18.5) continue;
    if (/(?:브레이크|쉬는\s?시간|준비\s?시간)[^.\d]{0,10}$/.test(before) || /^(?:까지)?(?:은|는|이)?\s?(?:브레이크|쉬|준비)/.test(after)) continue;
    if (+m[3] >= 13 && /(?:저녁|디너)[^.,\d]{0,6}$/.test(before)) continue; // "디너 17:30~21:00"은 점심에 닫는다는 말이 아니다
    const days = label ? daysOf(label) : [0, 1, 2, 3, 4, 5, 6];
    if (!days.some((d) => d >= 1 && d <= 5)) continue;
    s.open ??= [];
    if (from <= 12 && to >= 13) s.open = [...new Set([...s.open, ...days])];
  }
  for (const m of text.matchAll(REST)) s.closed = [...new Set([...s.closed, ...daysOf(m[1])])];
  if (/정기\s?휴무\s?:?\s?[일월화수목금토]/.test(text)) s.closed = [...new Set([...s.closed, ...daysOf(/정기\s?휴무\s?:?\s?([일월화수목금토](?:요일)?(?:\s?[·,/]\s?[일월화수목금토](?:요일)?)*)/.exec(text)![1])])];
  // "평일 저녁 35,000원"은 저녁에만 연다는 말이 아니다
  if (/저녁\s?(?:위주|영업만|장사)|저녁(?:에만|만)[^.]{0,6}(?:영업|운영|문을|열|여는|엽)|저녁부터\s?(?:영업|운영)|평일(?:은|에는)?\s?저녁(?:만|에만|부터)/.test(text)) s.dinnerOnly = true;
}

// ── 메뉴 이름 ──────────────────────────────────────────
const HEAD = new Map(HEADS);
const TOWN = new Set(AREAS.flatMap((a) => [a.name, ...a.near]));
/** 메뉴 앞에 붙어 이름의 일부가 되는 말. 여기 없는 말에서 이름이 끊긴다. */
const MOD = new RegExp(`^(?:${("산청 제주 평양 함흥 이북식 서울식 부산 안동 춘천 언양 횡성 전주 담양 통영 남도 초당 일본식 중국식 광동식 홍콩식 사천 이탈리안 미국식 옛날식 옛날 전통 수제 즉석 직화 숯불 화덕 돌솥 뚝배기 냄비 모둠 모듬 특선 명품 프리미엄 시그니처 스페셜 매운 매콤 얼큰 고추장 간장 강된장 된장 쌈장 청양 고추 마늘 대파 양파 미나리 부추 깻잎 곤드레 시래기 우거지 묵은지 김치 열무 버섯 송이 표고 트러플 감자 고구마 호박 가지 토마토 바질 루꼴라 아보카도 감태 고사리 참나물 흑식초 한방 " +
  "한우 소고기 고기 차돌박이 차돌 우삼겹 양지 사태 소갈비 등갈비 갈비찜 갈비 안심 등심 채끝살 채끝 부채살 살치살 스테이크 육회 대창 곱창 막창 흑돼지 돼지고기 돼지 한돈 목살 통삼겹 삼겹 항정살 베이컨 순대 닭고기 닭가슴살 닭 오리 해물 해산물 통새우 새우 게살 꽃게 대게 전복 낙지 문어 오징어 쭈꾸미 주꾸미 꼬막 바지락 홍합 굴 관자 가리비 성게알 성게 우니 연어 참치 민물장어 장어 고등어 갈치 가자미 대구 동태 코다리 황태 명란 날치알 멸치 대방어 방어 회 " +
  "모차렐라 치즈 크림 로제 오일 봉골레 까르보나라 라구 버터 계란 달걀 에그 순두부 두부 콩 들깨 들기름 참깨 땅콩 메밀 보리 찹쌀 흑미 영양 계절채소 계절 채소 야채 산채 나물 통밀 쌀 떡 만두 마라 탄탄 쯔란 유니 삼선 간 쟁반 돌 백 동죽 매생이 톳 유부 어묵 튀김 미니 한마리 반마리 사시미 숙성 자가제면 냉 온 카레 카츠 돈카츠 돈까스 돈가스 치킨 양념 후라이드 마르게리타 페퍼로니 고르곤졸라 프로슈토 잠봉 비프 포크 클래식 더블 런치 점심 닭육수 소불고기 불고기 제육 짬뽕 순살 명동 나주 궁중 하얀 해장 콩나물 뼈 왕 생 꼬치 돈코츠 시오 쇼유 미소 카라 토리 쇠고기 광양 마산 여수 목포 서산 영광 법성포 진주 밀양 경주 포항 속초 강릉 초계 비빔 물 회전 모찌 우나 네기 부타 에비 규 히레 로스 " +
  "쉬림프 딱새우 갑오징어 통오징어 단새우 크랩 랍스터 씨푸드 시푸드 모시조개 광어 한치 은대구 옥돔 바다장어 우렁 전복내장 내장 어란 갈치속젓 돌게장 황태구이 더덕구이 와규 이베리코 우대갈비 립아이 티본 토마호크 플랫 아이언 가슴살 닭다리살 갈비살 오겹 통베이컨 하몽 초리조 모르타델라 풀드포크 미트볼 " +
  "리코타 부라타 마스카포네 블루치즈 콰트로치즈 페스토 바질페스토 먹물 오징어먹물 비스큐 비스크 투움바 빠네 알리오 포모도로 뽀모도로 마르게리따 감베리 엔초비 앤초비 데미그라스 칠리 할라피뇨 올리브 레몬 갈릭 흑마늘 유자 매실 스파이시 화이트 소스 풍기 포르치니 머쉬룸 머시룸 양송이 " +
  "단호박 옥수수 초당옥수수 시금치 케일 알배추 배추 갓김치 땡초 누룽지 수란 반숙 서리태 산나물 메밀싹 감자옹심이 가마솥 부뚜막 돌판 철판 석쇠 장작 참나무 화로 그릴 그릴드 수비드 훈연 저온 생면 수타 불맛 불향 바싹 산더미 점보 자이언트 큐브 하프 반반 페스츄리 패스츄리 페이스트리 프렌치 콥 시저 붓카케 붓가케 사누키 나가사키 나폴리 나폴리식 사천식 광양식 언양식 전주식 순천식 대구식 나고야식 상하이 벌교 국내산 제주산 홈메이드 특제").split(" ").sort((a, b) => b.length - a.length).join("|")})+$`);
const PARTICLE = /(?:이에요|예요|입니다|으로는|에서는|으로도|이라는|으로|에서|이며|이고|이나|까지|부터|처럼|이랑|하고|에는|라는|뿐|은|는|이|가|을|를|과|와|의|에|도|로|나|만|랑|류)$/;
const SET = /^(?:세트|정식|반상|한상|백반|특선)$/;

/** 낱말이 음식 이름으로 끝나는지. 한 글자(죽, 회)는 그 낱말 전체일 때만 본다. */
function headOf(word: string): { word: string; menu: string | null } | null {
  for (const w of [word, word.replace(PARTICLE, "")]) {
    if (w.length < 2) continue;
    for (let i = 0; i < w.length - 1; i++) {
      const id = HEAD.get(w.slice(i));
      if (id === undefined) continue;
      // "맛있다면", "…이라면"의 "라면"은 음식이 아니다
      if (w.slice(i) === "라면" && i > 0 && !MOD.test(w.slice(0, i))) continue;
      return { word: w, menu: id };
    }
  }
  return null;
}
/** 이름의 일부일 수 없는 말. 처음 보는 말은 이것과 어미로 거른다. */
const NOT_NAME = new Set(("대표 추천 인기 메뉴 각종 정통 유명 특히 그리고 또한 또는 및 등 점심 저녁 평일 주말 디너 본점 매장 전문 전문점 위주 중심 가성비 스타일 단품 포장 배달 예약 주차 혼밥 데이트 회식 모임 가족 맛집 인근 근처 부근 일식 한식 중식 양식 경양식 분식 일본 한국 중국 이탈리아 이탈리안 프랑스 퓨전 다이닝코드 식신 캐치테이블 망고플레이트 네이버 구글 카카오맵 블루리본 미쉐린 미슐랭 " +
  "식당 가게 레스토랑 코스 세트 정식 식사 요리 음식 가격 후기 기준 리뷰 평점 추가 주문 선택 구성 이상 정도 여러 모두 함께 직접 바로 매일 오늘 요즘 특별 이곳 여기 이외 외에 대 중 소 기본 일반 대신 없이 계열 공휴일 저녁특선 사전예약 테이블 소셜타입 캐주얼 대형 쪽 내 이 그 저").split(" "));
const ENDING = /(?:은|는|을|를|의|와|과|도|에|서|한|운|된|할|던|고|며|면|지만|니라|인|든|간|진|낸|린|용|나|까지|부터|처럼|보다|로|다|요|게|히|니|듯)$/;
/** 혼자서는 메뉴 이름이 아니라 묶음 이름인 말 */
const VAGUE = /^(?:정식|반상|코스|뷔페|갈비|곱창|대창|막창|회|스시|꼬치)$/;
const NOT_DISH_AFTER = /^\s?(?:스타일|느낌|보다|대신|전문가|(?:을|를)\s?(?:좋아|즐기지|싫어|선호)|(?:이|가)\s?(?:아니|아닌))/;

interface Hit { name: string; menu: string | null; at: number; end: number }
/** 문장에서 음식 이름을 앞에서부터 찾는다 */
function dishesIn(text: string): Hit[] {
  const words = [...text.matchAll(/[가-힣A-Za-z]+/g)].map((m) => ({ s: m[0], at: m.index, end: m.index + m[0].length }));
  const out: Hit[] = [];
  for (let j = words.length - 1; j >= 0; j--) {
    const h = headOf(words[j].s);
    if (!h) continue;
    const end = words[j].at + h.word.length;
    if (NOT_DISH_AFTER.test(text.slice(end))) continue;
    // 바로 앞에 붙은 꾸밈말까지 이름으로 본다: "미나리 한우 육회비빔밥"
    let i = j;
    const next = (k: number) => k > 0 && text.slice(words[k - 1].end, words[k].at) === " " && !/\d/.test(text[words[k - 1].at - 1] ?? "") ? words[k - 1].s : null;
    const known = (w: string) => MOD.test(w) || HEAD.has(w) || (SET.test(h.word) && headOf(w)?.word === w);
    for (let w = next(i); w && known(w); w = next(i)) i--;
    // ", 토마호크 스테이크,"처럼 앞뒤가 끊긴 자리에서는 처음 보는 말도 두 낱말까지 이름으로 본다
    let k = i, odd = 0;
    for (let w = next(k); w && odd < 3; w = next(k)) { if (!known(w)) { if (NOT_NAME.has(w) || TOWN.has(w) || ENDING.test(w) || headOf(w)) { odd = 3; break; } odd++; } k--; }
    if (odd < 3 && /(?:^|[,·/:|(“"‘'⟧+&])\s*$/.test(text.slice(0, words[k].at)) && /^\s*(?:$|[,·/|)(’”"'⟦+&]|(?:은|는|이|가)\s[^.]{0,12}⟦|(?:세트|정식|반상|한상)(?:은|는|이|가)?\s?[,·/(⟦])/.test(text.slice(end))) i = k;
    let name = [...words.slice(i, j).map((w) => w.s), h.word].join(" ");
    let tail = end;
    if (h.word === words[j].s && words[j + 1] && text.slice(end, words[j + 1].at) === " ") {
      const set = words[j + 1].s.replace(PARTICLE, "");
      if (SET.test(set) && !SET.test(h.word)) { name += ` ${set}`; tail = words[j + 1].at + set.length; }
    }
    if (out.length && out[out.length - 1].at < tail) { j = i; continue; } // 이미 뒤쪽 이름에 들어간 낱말
    out.push({ name, menu: h.menu, at: words[i].at, end: tail });
    j = i;
  }
  return out.reverse();
}

const LUNCH = /점심|런치|평일/, DINNER = /저녁|디너/;
/** sentence: 그 문장의 앞부분, before: 같은 절의 앞부분, between: 이름과 값 사이 */
function timeOf(sentence: string, before: string, between: string): FoundDish["when"] {
  if (/곁들임|곁들일|사이드|추가로|(?:^|\s)밥 대신 솥밥/.test(sentence)) return "side";
  if (LUNCH.test(between)) return "lunch";
  if (DINNER.test(between)) return "dinner";
  const l = Math.max(before.lastIndexOf("점심"), before.lastIndexOf("런치")), d = Math.max(before.lastIndexOf("저녁"), before.lastIndexOf("디너"));
  // "저녁에는 낙지전골 42,000원과 아귀찜 48,000원도"의 뒤엣것도 저녁 메뉴다
  if (l < 0 && d < 0) return /저녁(?:에는|엔)\s(?!.*(?:점심|런치|낮))/.test(sentence) ? "dinner" : null;
  return l > d ? "lunch" : "dinner";
}

/** 원문에서 이 메뉴와 값을 말한 문장. 길면 앞뒤를 줄인다. */
function quoteOf(line: string, name: string, price: number | null): string {
  const key = flat(name), text = line.replace(/^[\s\-•*>]+|^\d+[.)]\s*/g, "").replace(/\s*[|\t]\s*/g, " · ");
  const parts = text.split(/(?<=[.!?])\s+/).map((s) => s.trim());
  const said = parts.filter((p) => flat(p).includes(key)), s = (price !== null && said.find((p) => markPrices(p).includes(`⟦${price}`))) || said[0] || parts[0] || "";
  if (s.length <= 90) return s;
  const last = name.split(" ").at(-1)!, at = Math.max(0, s.indexOf(last) - name.length);
  const from = Math.max(0, Math.max(s.lastIndexOf(", ", at), s.lastIndexOf(". ", at), s.lastIndexOf(": ", at)) + 2);
  const start = from <= 2 ? 0 : from, cut = s.slice(start, start + 86);
  return `${start ? "…" : ""}${cut.trim()}${start + 86 < s.length ? "…" : ""}`;
}

/** 한 가게를 말한 글에서 메뉴와 값을 짝짓는다. listed: "대표 메뉴:"나 표의 메뉴 칸처럼 이름만 늘어놓은 글 */
function readDishes(raw: string, s: FoundShop, listed: boolean, line = raw) {
  const text = markPrices(raw).replace(/(?<![가-힣])(두|세|네)\s?(?:명(?=이|은|의|기준|분|[\s,.)]|$)|사람)/g, (_, n: string) => `${"두세네".indexOf(n) + 2}인`);
  // "장어·고등어 등 솥밥"의 앞말은 메뉴가 아니라 재료다
  const body = text.replace(/((?:[가-힣]{2,}\s?[·,]\s?)+[가-힣]{2,})\s?등\s(?=[가-힣]+)/g, (all, list: string) => (list.split(/[·,]/).every((x) => headOf(x.trim())) ? all : " ".repeat(all.length)));
  const hits = dishesIn(body);
  let rest = body;
  // "A와 B는 각각 12,400원과 8,600원", "A와 B는 각각 9,900원"
  const own = new Map<number, [price: number | null, after: string]>();
  for (const m of body.matchAll(/(?:각각|(?<=\s)각)\s?(⟦\d+⟧(?:\s?(?:,|·|\/|과|와|및)\s?⟦\d+⟧)*)/g)) {
    const values = [...m[1].matchAll(/\d+/g)].map((x) => +x[0]), run: number[] = [];
    let until = m.index;
    for (let i = hits.length - 1; i >= 0; i--) {
      if (hits[i].end > until) continue;
      const gap = body.slice(hits[i].end, until);
      if (!(run.length ? /^\s?(?:과|와|,|·|및|\/)\s?(?:[가-힣\d]*[^와과\s]\s)?$/ : /^[은는이가도을를]?\s?$/).test(gap)) break;
      run.unshift(i); until = hits[i].at;
    }
    // 모르는 이름이 앞에 섞였을 수 있어 뒤에서부터 짝짓고, 값이 모자라면 비워 둔다
    const skip = values.length - run.length, after = body.slice(m.index + m[0].length);
    run.forEach((i, k) => own.set(i, [values.length === 1 ? values[0] : skip < 0 ? null : values[k + skip], after]));
    rest = rest.replace(m[0], "");
  }
  let added = false;
  hits.forEach((h, i) => {
    const next = hits[i + 1]?.at ?? body.length, last = hits[i - 1], link = last ? body.slice(last.end, h.at) : "";
    // "추가 두부·만두 각 3,000원"
    added = /(?:^|[\s,(·])추가\s$/.test(body.slice(0, h.at)) || (added && /^\s?[·,/]\s?$/.test(link));
    const gap = body.slice(h.end, next), token = TOKEN.exec(gap), from = Math.max(body.lastIndexOf(". ", h.at), body.lastIndexOf(", ", h.at), hits[i - 1]?.end ?? 0);
    let price: number | null = null, upto: number | null = null, per: string | null = null, between = "";
    // "불고기를 곁들인 메뉴", "군만두도 4,500원에 추가할 수"
    const beside = /^(?:을|를|도)?\s?(?:함께\s?)?(?:곁들|추가|더하)/.test(gap);
    let side = added || beside || /^(?:초?미니|한입|맛보기)(?=\s|[가-힣]{2})/.test(h.name) || /^\s?\(?초?미니\)?\s?⟦/.test(gap);
    const sentence = body.slice(body.lastIndexOf(". ", h.at) + 1, h.at), led = /⟦(\d+)⟧\s?짜리\s(?:[가-힣]{1,6}\s)?$/.exec(sentence), listedPrice = own.get(i);
    // "한 리뷰에서는 …원"은 누가 언제 낸 값인지 몰라서 메뉴 값으로 쓰지 않는다
    const hearsay = /(?<![가-힣])(?:한|어느|일부|어떤)\s?(?:리뷰|후기|방문자|손님)(?:에서는|에서|에\s?따르면|는|은)\s/.test(sentence);
    if (hearsay) rest = token ? rest.replace(token[0], "") : rest;
    else if (led) price = +led[1]; // "7,400원짜리 새우튀김덮밥"
    else if (listedPrice) { price = listedPrice[0]; per = perOf("", h.name, "", listedPrice[1]); }
    else if (token && !beside) {
      between = gap.slice(0, token.index);
      // 값은 같은 문장 안, 이름 가까이에 있을 때만 이 메뉴 것으로 본다
      const after = gap.slice(token.index + token[0].length);
      if (!/[.!?]\s/.test(between) && between.replace(/[\s()]/g, "").length <= 16 && !notIts(between) && !/^\s?짜리/.test(after)) {
        const lo = +token[1], hi = token[2] ? +token[2] : null;
        if (!loosely(lo, hi)) {
          // "만둣국과 녹두전은 14,300원", "김밥과 우동 조합이 9,200원"은 둘을 합친 값이다
          const both = !!last && (/조합/.test(between) || (/^(?:와|과)\s(?:[가-힣]+\s)?$/.test(link) && /^(?:은|는|이|가)\s?$/.test(between)));
          rest = rest.replace(token[0], ""); price = lo; upto = hi;
          per = perOf(body.slice(both ? Math.max(0, last.at - 8) : from, h.at), h.name, between, after) ?? (both ? "세트" : null);
          side ||= /^(?:에|씩|으로)?\s?(?:추가|따로|더\s)/.test(after);
        }
      }
    }
    // "둘이서 나눠 먹을 메뉴로는 만두전골이 …"
    const crowd = /(여럿이|여러\s?(?:명|사람)이|둘이|셋이)서?\s(?:함께\s|같이\s)?(?:나눠\s?)?먹[^.⟦]{0,24}$/.exec(sentence)?.[1];
    if (crowd && (!per || per === "세트")) per = crowd === "둘이" ? "2인" : crowd === "셋이" ? "3인" : "여럿";
    if (price !== null && (price < 3000 || price > 500_000)) price = upto = null;
    if (VAGUE.test(h.name) && price === null && !listed) return;
    if (h.menu === null && price === null && !listed) return;
    const kid = per === "어린이";
    s.dishes.push({ name: kid && !/어린이|키즈|유아/.test(h.name) ? `어린이 ${h.name}` : h.name, price, upto, per: kid || price === null ? null : per, when: side || kid ? "side" : timeOf(sentence, body.slice(from, h.end), between), quote: quoteOf(line, h.name, price) });
  });
  for (const m of rest.matchAll(new RegExp(TOKEN, "g"))) {
    const lo = +m[1], hi = +(m[2] ?? m[1]), before = rest.slice(0, m.index).split(/[.·|]/).at(-1)!;
    if (lo < 5000 || lo > 60_000 || /저녁|디너|코스|오마카세|\d\s?인(?<!1\s?인)|추가|할인/.test(before)) continue;
    if (loosely(lo, m[2] ? hi : null) || ((!hits.length || !listed) && /1인|인당|대략|가격|예산/.test(before))) { s.range ??= [lo, hi]; break; }
  }
}

// ── 누구 얘기인가 ────────────────────────────────────────
const AFTER = /^(?:은|는|이|가|을|를|의|에|에서|에는|에선|과|와|도|로|으로|이나|나|이며|이고|이에요|예요|처럼|만|부터|까지|랑|이랑|하고|입니다|이라|이라면|라면|점|쪽|등)?$/;
/** 답변은 "가나식당 성수점"을 "가나식당은"이라고 줄여 부른다. 지점과 동네 이름을 뗀 짧은 이름도 만든다. */
export function aliases(name: string): string[] {
  const full = name.replace(/[()[\]]/g, " ").replace(/\s+/g, " ").trim();
  const out = new Set([full, name.replace(/\s*\([^)]*\)/g, "").trim()]);
  const words = full.split(" ");
  if (words.length > 1 && /점$/.test(words.at(-1)!)) words.pop();
  out.add(words.join(" "));
  if (words.length > 1 && TOWN.has(words.at(-1)!)) out.add(words.slice(0, -1).join(" "));
  if (words.length > 1 && TOWN.has(words[0])) out.add(words.slice(1).join(" "));
  return [...out].filter((s) => s.replace(/\s/g, "").length >= 2 && (s === full || (!HEAD.has(s.replace(/\s/g, "")) && !TOWN.has(s))));
}
interface Mention { slug: string; at: number; end: number }
function finder(names: Named[]) {
  const all = names.flatMap((n) => aliases(n.name).map((a) => ({ slug: n.slug, len: a.length, re: new RegExp([...a.replace(/\s+/g, "")].map(esc).join("\\s?"), "gi") }))).sort((a, b) => b.len - a.len);
  return (line: string): Mention[] => {
    const out: Mention[] = [];
    for (const { slug, re } of all) for (const m of line.matchAll(re)) {
      const at = m.index, end = at + m[0].length;
      if (/[가-힣A-Za-z0-9]/.test(line[at - 1] ?? " ") || !AFTER.test(/^[가-힣]*/.exec(line.slice(end))![0])) continue;
      if (!out.some((o) => at < o.end && end > o.at)) out.push({ slug, at, end });
    }
    return out.sort((a, b) => a.at - b.at);
  };
}

const LABEL = /(?:대표|추천|주요|인기|시그니처|주|점심)?\s?(?:메뉴|음식)(?:\s?[/&·]\s?가격대?)?\s?:\s?/;
const SKIP = /^[\s\-•*\d.)]*(?:특징|팁|추천|위치|주소|주차|예약|분위기|평점|전화|링크)\s?:/;
const END = /^[\s\-•>]*(?:정리(?:하면)?$|정리하(?:면|자면)|참고\s?사항|참고로|선택 가이드|요약|하나만|한 곳만|딱 한|방문 전|원하시는|누구와|혹시|취향이나|💡|📌|⚠️)/u;
const heading = (line: string) => line.length <= 30 && !/[.!?:⟦]|\d원|[요다음함]\)?$/.test(line);

export function readAnswer(answer: string, names: Named[]): FoundShop[] {
  const shops = new Map<string, FoundShop>(), find = finder(names);
  const of = (slug: string) => { let s = shops.get(slug); if (!s) shops.set(slug, s = { slug, dishes: [], range: null, open: null, closed: [], dinnerOnly: false }); return s; };
  const listed = new Set<string>(), about = new Map<string, [text: string, line: string]>();
  const list = (slug: string, text: string, line: string) => { const s = of(slug), n = s.dishes.length; readDishes(text, s, true, line); if (s.dishes.length > n) listed.add(slug); };
  const take = (slug: string, all: string, line: string) => {
    // 이름 바로 뒤 괄호는 "(솥밥·반상)" 같은 업종 설명이다. 다른 메뉴가 없을 때만 쓴다.
    const kind = /^\s?\(([^)]*)\)/.exec(all);
    if (kind && !/메뉴/.test(kind[1])) about.set(slug, [kind[1], line]);
    const text = kind && !/메뉴/.test(kind[1]) ? all.slice(kind[0].length) : all;
    if (!text.trim()) return;
    const s = of(slug);
    readHours(text, s, line);
    const label = LABEL.exec(text);
    if (label) { const inside = text.slice(label.index + label[0].length); list(slug, text[label.index - 1] === "(" ? inside.split(")")[0] : inside, line); }
    else if (!SKIP.test(text)) readDishes(text, s, false, line);
  };

  let current: string | null = null, blank = true, ended = false, headers: string[] | null = null;
  for (const line of clean(answer).split("\n").map((l) => l.trim())) {
    if (!line || /^[|\s:-]+$/.test(line)) { blank = true; continue; }
    const cells = /\t|\|/.test(line) ? line.replace(/^\||\|$/g, "").split(/\t|\|/).map((c) => c.trim()) : [];
    if (cells.length > 1) {
      const who = [...new Set(find(cells.join(" ￨ ")).map((m) => m.slug))];
      if (!who.length) headers = cells;
      else if (who.length === 1) cells.forEach((c, i) => {
        const h = headers?.length === cells.length ? headers[i] : "", own = find(c).at(-1);
        const text = own ? c.slice(own.end).replace(/^의\s/, "") : c;
        if (/영업|시간|휴무/.test(h)) readHours(c, of(who[0]));
        else if (/가격/.test(h) && !/메뉴/.test(h)) { const t = TOKEN.exec(markPrices(c)); if (t) of(who[0]).range ??= [+t[1], +(t[2] ?? t[1])]; }
        else if (/메뉴|음식|요리/.test(h) || (!headers && !own)) list(who[0], text, line);
      });
      blank = false; current = null; continue;
    }
    headers = null;
    if (END.test(line)) ended = true;
    if (ended) continue;
    const ms = find(line);
    if (!ms.length) {
      if ((blank && heading(line)) || /^\d+[.)]\s/.test(line)) current = null; // 다음 묶음의 소제목
      else if (current) take(current, line, line);
    } else {
      const same = ms.every((m) => m.slug === ms[0].slug);
      // 한 줄에 여러 가게가 나오면 그 문장이 끝나는 데까지만 그 가게 얘기다
      ms.forEach((m, i) => { const part = line.slice(m.end, ms[i + 1]?.at); take(m.slug, same ? part : part.split(/(?<=[.!?])\s/)[0], line); });
      current = same ? ms[0].slug : null;
    }
    blank = false;
  }

  const own = new Set(names.map((n) => flat(n.name)));
  for (const [slug, [text, line]] of about) if (!of(slug).dishes.length) readDishes(text, of(slug), false, line);
  for (const s of shops.values()) {
    const best = new Map<string, FoundDish>();
    for (const d of s.dishes) {
      const k = flat(d.name), old = best.get(k);
      if (own.has(k)) continue;
      if (!old || (old.price === null && d.price !== null)) best.set(k, { ...d, when: d.when ?? (old?.when === "side" ? null : old?.when ?? null) });
    }
    s.dishes = dropVague([...best.values()]);
  }
  return [...shops.values()];
}

/** "솥밥"과 "갈치 곤드레솥밥"이 같이 나오면 값이 없는 두루뭉술한 쪽을 뺀다 */
export function dropVague<T extends { name: string; price: number | null }>(list: T[]): T[] {
  return list.filter((d) => d.price !== null || !list.some((o) => o !== d && flat(o.name).length > flat(d.name).length && (flat(o.name).endsWith(flat(d.name)) || flat(o.name).startsWith(flat(d.name)))));
}
