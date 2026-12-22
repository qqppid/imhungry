import type { Allergen } from "@/data/ingredients";

export const MODES = ["일반", "다이어트", "프로틴", "치팅", "속편한"] as const;
export type Mode = (typeof MODES)[number];
export const SLOTS = ["아침", "점심", "저녁", "야식"] as const;
export type Slot = (typeof SLOTS)[number];
export type Place = "out" | "home";

export interface Profile {
  allergies: Allergen[];
  dislikes: string[];
  /** 기본 모드. 오늘만 바꾼 모드는 화면 상태로만 들고 있는다. */
  mode: Mode;
  place: Place;
  /** 지도 검색에 붙일 동네 이름. 예: 역삼동 */
  area: string;
  onboarded: boolean;
}

export interface Meal {
  id: string;
  /** YYYY-MM-DD, 사용자 기기의 날짜 */
  date: string;
  slot: Slot;
  menuId: string | null;
  name: string;
  source: "rec" | "self";
  mode: Mode;
  place: Place;
}

/** 한 끼에 보여준 추천. 일치율 계산에 쓴다. */
export interface Rec { date: string; slot: Slot; menuIds: string[] }

export interface Signals {
  week: string | null;
  /** 메뉴 id → 이 메뉴를 말한 AI 수 */
  counts: Record<string, number>;
  /** 답변을 준 AI 수 */
  total: number;
  /** 메뉴 id → 그 메뉴를 물었을 때 AI 두 개 이상이 말한 가게 */
  places: Record<string, { name: string; count: number }[]>;
  /** 메뉴 id → 그 메뉴를 콕 집어 물은 GenRank 질문 */
  asks: Record<string, { slug: string; text: string }>;
}

export const EMPTY_PROFILE: Profile = { allergies: [], dislikes: [], mode: "일반", place: "out", area: "", onboarded: false };
export const EMPTY_SIGNALS: Signals = { week: null, counts: {}, total: 0, places: {}, asks: {} };
