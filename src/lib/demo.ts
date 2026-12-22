import { MENU_BY_ID } from "@/data/menus";
import { addDays } from "./date";
import type { Meal, Profile, Rec } from "./types";

// 체험용 샘플. 30일 치 점심과 저녁 일부.
const LUNCH = "bibimbap jeyuk poke ramyeon kimchi-jjigae tomato-pasta - donkatsu sushi gimbap dakgaseum-deopbap jajangmyeon shabu pizza doenjang-jjigae pho burger - galbitang salmon-don tteokbokki chicken-salad kalguksu bulgogi curry malatang wolnamssam - sundubu gyudon".split(" ");
const DINNER: Record<number, string> = { 2: "chicken", 5: "samgyetang", 9: "steak", 12: "bossam", 16: "mandu", 19: "dakjuk", 23: "burrito-bowl", 26: "udon" };

export function demoData(today: string): { profile: Profile; meals: Meal[]; recs: Rec[] } {
  const meals: Meal[] = [], recs: Rec[] = [];
  const add = (ago: number, slot: Meal["slot"], id: string, rec: boolean) => {
    const date = addDays(today, -ago), other = id === "bibimbap" ? "sushi" : "bibimbap";
    meals.push({ id: crypto.randomUUID(), date, slot, menuId: id, name: MENU_BY_ID.get(id)!.name, source: rec ? "rec" : "self", mode: "일반", place: ago % 3 ? "out" : "home" });
    recs.push({ date, slot, menuIds: rec ? [other, id] : [other] });
  };
  LUNCH.forEach((id, i) => { if (id !== "-") add(30 - i, "점심", id, i % 4 !== 1); });
  for (const [ago, id] of Object.entries(DINNER)) add(+ago, "저녁", id, +ago % 2 === 0);
  return { profile: { allergies: ["땅콩"], dislikes: ["고수"], mode: "일반", place: "out", area: "", onboarded: true }, meals, recs };
}
