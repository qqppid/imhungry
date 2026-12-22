/** GenRank 지역 지수가 재는 동네. slug는 GenRank와 같아서 /ko-kr/r/{slug} 로 바로 이어진다. */
export interface Area { slug: string; name: string; group: string; /** 이 이름으로도 찾을 수 있게 */ near: string[] }

type Row = [slug: string, name: string, near?: string];
const groups: [string, Row[]][] = [
  ["서울", [
    ["seoul-gangnam", "강남", "역삼 선릉 삼성 논현 신논현 신사 압구정 청담 테헤란로"], ["seoul-yeongdeungpo", "영등포", "여의도 문래 당산 신길"],
    ["seoul-jongno", "종로", "광화문 종각 안국 익선동 서촌 혜화"], ["seoul-jung", "을지로", "명동 시청 충무로 서울역 회현 중구"],
    ["seoul-mapo", "마포", "홍대 합정 상암 공덕 망원 연남"], ["seoul-seongdong", "성수", "서울숲 뚝섬 왕십리 성동"],
    ["seoul-songpa", "송파", "잠실 문정 가락 석촌 방이"], ["seoul-yongsan", "용산", "이태원 한남 삼각지 신용산"],
    ["seoul-seodaemun", "신촌", "이대 서대문 연희동"], ["seoul-gwangjin", "건대", "구의 군자 광진 화양동"],
    ["seoul-dongjak", "사당", "이수 노량진 동작"], ["seoul-nowon", "노원", "상계 공릉 중계"],
  ]],
  ["경기·인천", [
    ["gg-bundang", "분당", "판교 정자 서현 야탑 성남"], ["gg-suwon", "수원", "인계동 광교 영통"], ["gg-yongin", "용인", "수지 기흥 죽전"],
    ["gg-dongtan", "동탄", "화성"], ["gg-pyeongtaek", "평택", "송탄 고덕"], ["gg-ilsan", "일산", "고양 백석 정발산 킨텍스"], ["gg-paju", "파주", "운정 문산"],
    ["gg-gimpo", "김포", "구래 장기"], ["gg-bucheon", "부천", "중동 상동"], ["gg-gwangmyeong", "광명", "철산"], ["gg-siheung", "시흥", "배곧 정왕"], ["gg-ansan", "안산", "중앙동 고잔"],
    ["gg-hanam", "하남", "미사"], ["gg-guri", "구리", "인창"], ["gg-namyangju", "다산", "남양주 별내"], ["gg-uijeongbu", "의정부", "민락"],
    ["incheon", "인천", "구월동 주안"], ["incheon-songdo", "송도", "연수구"], ["incheon-bupyeong", "부평", "부평역"],
  ]],
  ["강원·충청", [
    ["gangneung", "강릉", "경포 초당"], ["wonju", "원주"], ["chuncheon", "춘천"], ["sejong", "세종", "나성동 어진동"], ["daejeon", "대전", "둔산 유성 은행동"],
    ["cheongju", "청주"], ["cheonan", "천안", "불당 두정"], ["asan", "아산", "온양 탕정"],
  ]],
  ["전라·제주", [
    ["gwangju", "광주"], ["gwangju-sangmu", "상무지구", "치평동"], ["jeonju", "전주", "한옥마을"], ["iksan", "익산"], ["mokpo", "목포"], ["suncheon", "순천"], ["yeosu", "여수"], ["jeju", "제주", "제주시 노형동"],
  ]],
  ["경상", [
    ["busan", "부산"], ["busan-seomyeon", "서면", "부산진 전포"], ["busan-haeundae", "해운대", "센텀 우동"], ["daegu", "대구", "동성로"], ["daegu-suseong", "수성구", "범어 수성못"], ["ulsan", "울산", "삼산동"],
    ["changwon", "창원", "상남동 마산"], ["gimhae", "김해"], ["yangsan", "양산"], ["jinju", "진주"], ["pohang", "포항"], ["gumi", "구미"],
  ]],
];

export const AREAS: Area[] = groups.flatMap(([group, rows]) => rows.map(([slug, name, near]) => ({ slug, name, group, near: near ? near.split(" ") : [] })));
export const GROUPS = groups.map(([g]) => g);
export const AREA_BY_SLUG = new Map(AREAS.map((a) => [a.slug, a]));
/** 가로 일곱 칸 벽에 동네를 타일 한 장씩 붙인 지도. 실제 방향에 가깝게 놓고, 빈 칸은 점으로 적는다. */
const WALL = `
  .        파주  .      .      의정부  .      춘천
  김포     일산  신촌   종로   노원    다산   강릉
  부평     .     마포   을지로 성수    구리   원주
  인천     부천  영등포 용산   건대    하남   .
  송도     시흥  광명   사당   강남    송파   .
  .        안산  .      수원   분당    .      .
  .        .     평택   동탄   용인    .      .
  .        .     아산   천안   청주    .      .
  .        .     세종   대전   구미    .      포항
  .        익산  전주   .      대구    수성구 .
  상무지구 광주  .      진주   창원    양산   울산
  목포     순천  여수   .      김해    서면   해운대
  제주     .     .      .      .       부산   .`;
export const TILES = WALL.trim().split("\n").flatMap((line, y) => line.trim().split(/\s+/).flatMap((name, x) => (name === "." ? [] : [{ slug: AREAS.find((a) => a.name === name)?.slug ?? name, name, x: x + 1, y: y + 1 }])));
/** 처음 온 사람에게 보여줄 동네 */
export const FIRST_AREA = "seoul-gangnam";
/** 전국 질문에서 나온 것. 동네 답변이 모자랄 때 채운다. */
export const NATION = "kr";
export const areaName = (slug: string) => (slug === NATION ? "전국" : AREA_BY_SLUG.get(slug)?.name ?? slug);

/** 업종. key는 주소에, leaf는 GenRank 카테고리와 질문 주소에 쓴다. */
export const KINDS = [
  { key: "korean", name: "한식", leaf: "places-dining-korean" }, { key: "chinese", name: "중식", leaf: "places-dining-chinese" },
  { key: "japanese", name: "일식", leaf: "places-dining-japanese" }, { key: "western", name: "양식", leaf: "places-dining-western" },
] as const;
export type Kind = (typeof KINDS)[number]["key"];
export const kindOf = (key: string) => KINDS.find((k) => k.key === key);
export const questionSlug = (kind: Kind, area: string) => `${kindOf(kind)!.leaf}--${area}`;

/** 지역 가게의 slug는 "가게-동네slug" 꼴이다. 겹치는 이름(busan, busan-seomyeon)은 긴 쪽이 맞다. */
export function areaOfShop(slug: string): string {
  let best = "";
  for (const a of AREAS) if (slug.endsWith(`-${a.slug}`) && a.slug.length > best.length) best = a.slug;
  return best || NATION;
}

const trim = (s: string) => s.replace(/\s+/g, "").replace(/(.{2,})(역|동|구|시)$/, "$1");
export function findAreas(q: string): Area[] {
  const k = trim(q);
  if (!k) return AREAS;
  // "홍대입구역"처럼 더 길게 적어도 "홍대"로 찾는다
  const hit = (s: string) => { const n = trim(s); return n.includes(k) || (n.length > 1 && k.includes(n)); };
  return AREAS.filter((a) => hit(a.name) || a.near.some(hit)).sort((a, b) => Number(hit(b.name)) - Number(hit(a.name)));
}
