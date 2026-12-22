import { MENU_BY_ID, matchMenu, type Menu } from "@/data/menus";
import { addDays } from "./date";
import type { Meal, Rec } from "./types";

export interface Report {
  from: string; to: string;
  meals: number;
  /** 추천을 받고, 그 끼니에 뭘 먹었는지도 적은 횟수 */
  answered: number;
  matched: number;
  /** 0~100. 비교할 끼니가 없으면 null */
  rate: number | null;
  known: number;
  avg: { kcal: number; protein: number; sodium: number } | null;
  bars: { key: string; label: string; value: number; total: number; hint: string }[];
  tip: string;
}
const menuOf = (m: Meal) => (m.menuId ? MENU_BY_ID.get(m.menuId) : undefined) ?? matchMenu(m.name);

export function buildReport(allMeals: Meal[], allRecs: Rec[], from: string): Report {
  const to = addDays(from, 6);
  const inWeek = <T extends { date: string }>(x: T) => x.date >= from && x.date <= to;
  const meals = allMeals.filter(inWeek);
  let answered = 0, matched = 0;
  for (const r of allRecs.filter(inWeek)) {
    const eaten = meals.filter((m) => m.date === r.date && m.slot === r.slot);
    if (!eaten.length) continue;
    answered++;
    if (eaten.some((m) => { const id = menuOf(m)?.id; return !!id && r.menuIds.includes(id); })) matched++;
  }
  const known = meals.map(menuOf).filter((m): m is Menu => !!m);
  const n = known.length;
  const mean = (f: (m: Menu) => number) => Math.round(known.reduce((s, m) => s + f(m), 0) / n);
  const count = (f: (m: Menu) => boolean) => known.filter(f).length;
  const bars = [
    { key: "protein", label: "단백질 25g 이상", value: count((m) => m.protein >= 25), total: n, hint: "근육과 포만감" },
    { key: "veg", label: "채소가 넉넉한 끼니", value: count((m) => m.veg >= 2), total: n, hint: "식이섬유" },
    { key: "salt", label: "덜 짠 끼니", value: count((m) => m.sodium <= 1300), total: n, hint: "나트륨 1,300mg 이하" },
    { key: "variety", label: "서로 다른 메뉴", value: new Set(known.map((m) => m.id)).size, total: n, hint: "다양하게 먹기" },
  ];
  const tips: Record<string, string> = {
    protein: "다음 주엔 닭가슴살 덮밥이나 샤브샤브로 단백질을 한 번 챙겨보자.",
    veg: "다음 주엔 비빔밥이나 월남쌈으로 채소를 채워보자.",
    salt: "국물은 반만 먹어도 나트륨이 꽤 줄어. 포케나 김밥도 좋은 선택이야.",
    variety: "같은 메뉴가 겹쳤네. 다음 주엔 안 먹어본 종류를 하나 골라보자.",
  };
  const low = n ? [...bars].sort((a, b) => a.value / a.total - b.value / b.total)[0] : null;
  const tip = !low ? "한 끼만 적어도 리포트가 시작돼." : low.value / low.total >= 0.7 ? "골고루 잘 먹은 한 주야. 이대로 가자." : tips[low.key];
  return {
    from, to, meals: meals.length, answered, matched, rate: answered ? Math.round((matched / answered) * 100) : null, known: n,
    avg: n ? { kcal: mean((m) => m.kcal), protein: mean((m) => m.protein), sodium: mean((m) => m.sodium) } : null, bars, tip,
  };
}
