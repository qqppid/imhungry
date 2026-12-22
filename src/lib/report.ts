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
  bars: { key: string; label: string; value: number; total: number }[];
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
    { key: "protein", label: "단백질 25g 이상", value: count((m) => m.protein >= 25), total: n },
    { key: "veg", label: "채소가 충분한 끼니", value: count((m) => m.veg >= 2), total: n },
    { key: "salt", label: "나트륨 1,300mg 이하", value: count((m) => m.sodium <= 1300), total: n },
    { key: "variety", label: "서로 다른 메뉴", value: new Set(known.map((m) => m.id)).size, total: n },
  ];
  const tips: Record<string, string> = {
    protein: "단백질이 부족했어요. 닭가슴살 덮밥이나 샤브샤브를 추천해요.",
    veg: "채소가 부족했어요. 비빔밥이나 월남쌈을 추천해요.",
    salt: "나트륨이 높았어요. 국물을 남기거나 포케, 김밥을 추천해요.",
    variety: "같은 메뉴가 많았어요. 다른 종류의 메뉴를 추천해요.",
  };
  const low = n ? [...bars].sort((a, b) => a.value / a.total - b.value / b.total)[0] : null;
  const tip = !low ? "한 끼만 기록해도 리포트를 볼 수 있어요." : low.value / low.total >= 0.7 ? "영양 균형이 좋았어요." : tips[low.key];
  return {
    from, to, meals: meals.length, answered, matched, rate: answered ? Math.round((matched / answered) * 100) : null, known: n,
    avg: n ? { kcal: mean((m) => m.kcal), protein: mean((m) => m.protein), sodium: mean((m) => m.sodium) } : null, bars, tip,
  };
}
