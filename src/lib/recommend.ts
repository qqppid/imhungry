import { MENU_BY_ID, MENUS, matchMenu, type Base, type Menu } from "@/data/menus";
import { addDays } from "./date";
import type { Meal, Mode, Place, Profile, Signals } from "./types";

/** 모드별 점수 배분. 합계는 항상 100. */
export const WEIGHTS: Record<Mode, { fresh: number; balance: number; ai: number; taste: number; mode: number }> = {
  일반: { fresh: 35, balance: 25, ai: 25, taste: 15, mode: 0 },
  다이어트: { fresh: 20, balance: 15, ai: 25, taste: 10, mode: 30 },
  프로틴: { fresh: 15, balance: 10, ai: 25, taste: 10, mode: 40 },
  치팅: { fresh: 20, balance: 0, ai: 25, taste: 35, mode: 20 },
  속편한: { fresh: 20, balance: 10, ai: 25, taste: 15, mode: 30 },
};

const modeAllows: Record<Mode, (m: Menu) => boolean> = {
  일반: () => true,
  다이어트: (m) => m.kcal <= 650 && m.oily <= 2,
  프로틴: (m) => m.protein >= 30,
  치팅: (m) => m.kcal >= 600,
  속편한: (m) => m.spicy === 0 && m.oily <= 1,
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const modeFit: Record<Mode, (m: Menu) => number> = {
  일반: () => 0,
  다이어트: (m) => clamp((650 - m.kcal) / 250) * 0.4 + clamp(m.protein / 35) * 0.3 + (m.veg / 3) * 0.3,
  프로틴: (m) => clamp((m.protein - 25) / 25),
  치팅: (m) => clamp((m.kcal - 550) / 350),
  속편한: (m) => 1 - (m.oily * 0.5 + clamp((m.sodium - 1000) / 1500) * 0.5),
};

/** 등록되지 않은 음식도 "최근에 뭘 먹었나"에 반영하려고 이름으로 종류를 짐작한다. */
export function guessBase(name: string): Base | null {
  const n = name.replace(/\s+/g, "");
  if (/(국밥|찌개|전골|탕|국|스프|수프|찜)$/.test(n)) return "국물";
  if (/(면|국수|파스타|스파게티|라멘|우동|소바)$/.test(n)) return "면";
  if (/(밥|죽|리조또|리소토)$/.test(n)) return "밥";
  if (/(빵|버거|샌드위치|토스트|피자|베이글|핫도그)$/.test(n)) return "빵";
  if (/(샐러드|쌈)$/.test(n)) return "채소";
  if (/(고기|갈비|구이|치킨|스테이크|까스|가스|볶음)$/.test(n)) return "고기";
  return null;
}
const resolve = (meal: Meal) => (meal.menuId ? MENU_BY_ID.get(meal.menuId) : undefined) ?? matchMenu(meal.name) ?? undefined;
export const baseOf = (meal: Meal) => resolve(meal)?.base ?? guessBase(meal.name);

/** 알레르기와 못 먹는 음식. 어떤 모드에서도 풀리지 않는다. */
export function isBlocked(menu: Menu, profile: Pick<Profile, "allergies" | "dislikes">) {
  if (menu.allergens.some((a) => profile.allergies.includes(a))) return true;
  return profile.dislikes.some((raw) => {
    const d = raw.replace(/\s+/g, "");
    if (!d) return false;
    return [menu.name, ...menu.ingredients.map((i) => i.name)].some((x) => x.replace(/\s+/g, "").includes(d));
  });
}

export interface Input {
  meals: Meal[];
  profile: Pick<Profile, "allergies" | "dislikes">;
  mode: Mode;
  place: Place;
  signals: Signals;
  today: string;
}
/** plain: 기록이나 모드와 상관없는 일반적인 이유뿐일 때 */
export interface Scored { menu: Menu; score: number; reasons: string[]; plain: boolean }

/** 이 기간 안에 먹은 메뉴는 총점을 깎는다. 방금 먹었으면 절반, 날이 지날수록 회복. AI 점수가 한 주 내내 같아서, 이게 없으면 상위 몇 개만 돌려가며 나온다. */
export const REST_DAYS = 14;
/** 매일 달라지는 운 점수. 기록이 없는 사람에게도 날마다 다른 메뉴가 나오게 한다. */
export const LUCK = 15;
function luck(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32;
}

function context({ meals, today }: Input) {
  const since = (n: number) => meals.filter((m) => m.date > addDays(today, -n) && m.date <= today);
  const last3 = meals.filter((m) => m.date >= addDays(today, -3) && m.date <= today);
  const bases = last3.map(baseOf).filter((b): b is Base => b !== null);
  const week = since(7).map(resolve).filter((m): m is Menu => !!m);
  const avg = (f: (m: Menu) => number) => week.reduce((s, m) => s + f(m), 0) / week.length;
  const need = week.length < 2 ? null : {
    veg: clamp((2 - avg((m) => m.veg)) / 1.5),
    protein: clamp((30 - avg((m) => m.protein)) / 15),
    salt: clamp((avg((m) => m.sodium) - 1300) / 800),
  };
  const history = since(60).map(resolve).filter((m): m is Menu => !!m);
  const byMenu = new Map<string, number>(), byCuisine = new Map<string, number>();
  for (const m of history) {
    byMenu.set(m.id, (byMenu.get(m.id) ?? 0) + 1);
    byCuisine.set(m.cuisine, (byCuisine.get(m.cuisine) ?? 0) + 1);
  }
  const ago = new Map<string, number>();
  for (const m of since(REST_DAYS)) {
    const id = resolve(m)?.id, days = Math.round((Date.parse(today) - Date.parse(m.date)) / 864e5);
    if (id) ago.set(id, Math.min(days, ago.get(id) ?? days));
  }
  const names = new Set(meals.filter((m) => m.date >= addDays(today, -1) && m.date <= today).map((m) => resolve(m)?.id));
  return { last3, bases, need, byMenu, byCuisine, historySize: history.length, justAte: names, ago };
}

/** 점수 순으로 정렬한 추천 후보 */
export function rank(input: Input): { list: Scored[]; relaxed: boolean } {
  const { profile, mode, place, signals } = input;
  const c = context(input);
  const safe = MENUS.filter((m) => !isBlocked(m, profile) && (place === "out" || m.recipe));
  const notJustAte = safe.filter((m) => !c.justAte.has(m.id));
  let pool = notJustAte.filter(modeAllows[mode]);
  let relaxed = false;
  if (pool.length < 3) { pool = notJustAte.length ? notJustAte : safe; relaxed = mode !== "일반" && pool.length > 0; }

  const w = { ...WEIGHTS[mode] };
  if (!signals.total) { // AI 데이터가 없으면 그 몫을 나머지에 비례해서 나눈다
    const rest = 100 - w.ai, k = 100 / rest;
    w.ai = 0; w.fresh *= k; w.balance *= k; w.taste *= k; w.mode *= k;
  }
  const list = pool.map((menu): Scored => {
    const same = c.bases.filter((b) => b === menu.base).length;
    const fresh = clamp(1 - same / Math.max(2, c.bases.length));
    const n = c.need;
    const balance = !n ? menu.veg / 6 + clamp(menu.protein / 40) / 2 : (() => {
      const sum = n.veg + n.protein + n.salt;
      if (!sum) return 0.5;
      return (n.veg * (menu.veg / 3) + n.protein * clamp((menu.protein - 10) / 30) + n.salt * clamp((2000 - menu.sodium) / 1200)) / sum;
    })();
    const count = signals.counts[menu.id] ?? 0;
    // 사먹을 땐 AI들이 똑같이 꼽은 가게가 있는 것도 근거로 친다
    const spot = place === "out" ? signals.places[menu.id]?.[0]?.count ?? 0 : 0;
    const ai = signals.total ? Math.max(count, spot) / signals.total : 0;
    const taste = c.historySize < 3 ? 0.5 : clamp((c.byMenu.get(menu.id) ?? 0) / 3) * 0.5 + clamp(((c.byCuisine.get(menu.cuisine) ?? 0) / c.historySize) * 2) * 0.5;
    const fit = modeFit[mode](menu);
    const rested = 0.5 + 0.5 * ((c.ago.get(menu.id) ?? REST_DAYS) / REST_DAYS);
    const score = rested * (w.fresh * fresh + w.balance * balance + w.ai * ai + w.taste * taste + w.mode * fit + LUCK * luck(input.today + menu.id));

    const reasons: string[] = [];
    if (mode === "다이어트") reasons.push(`${menu.kcal}kcal로 가벼워`);
    if (mode === "프로틴") reasons.push(`단백질 ${menu.protein}g`);
    if (mode === "치팅") reasons.push("오늘은 맛이 먼저");
    if (mode === "속편한") reasons.push(menu.oily ? "맵지 않아" : "맵지도 기름지지도 않아");
    if (c.bases.length >= 2 && same === 0) reasons.push(`최근 3일 ${menu.base === "국물" ? "국물 요리" : menu.base === "밥" ? "밥 메뉴" : menu.base === "면" ? "면 요리" : menu.base + " 메뉴"}는 처음`);
    if (n && n.veg > 0.3 && menu.veg >= 2) reasons.push("이번 주 부족했던 채소 보충");
    if (n && n.protein > 0.3 && menu.protein >= 30 && mode !== "프로틴") reasons.push("이번 주 부족했던 단백질 보충");
    if (n && n.salt > 0.4 && menu.sodium <= 1100) reasons.push("요즘보다 덜 짠 메뉴");
    if ((c.byMenu.get(menu.id) ?? 0) >= 2) reasons.push("자주 찾는 메뉴");
    if (spot > count) reasons.push(`AI ${signals.total}개 중 ${spot}개가 같은 가게를 꼽음`);
    else if (count > 0) reasons.push(`AI ${signals.total}개 중 ${count}개가 언급`);
    const plain = !reasons.length;
    if (plain) reasons.push(menu.veg >= 3 ? "채소가 듬뿍" : menu.protein >= 30 ? `단백질 ${menu.protein}g으로 든든` : menu.recipe && menu.recipe.minutes <= 15 && place === "home" ? `${menu.recipe.minutes}분이면 완성` : "누구나 좋아하는 무난한 선택");
    return { menu, score, reasons: reasons.slice(0, 3), plain };
  }).sort((a, b) => b.score - a.score || a.menu.id.localeCompare(b.menu.id));
  return { list, relaxed };
}

/** 상위 후보에서 점수에 비례해 하나 고른다. 이미 본 메뉴는 뺀다. */
export function pick(list: Scored[], seen: string[] = [], random: () => number = Math.random): Scored | null {
  const top = list.filter((x) => !seen.includes(x.menu.id)).slice(0, 5);
  if (!top.length) return null;
  const floor = Math.min(...top.map((x) => x.score)) * 0.8;
  const weights = top.map((x) => Math.max(x.score - floor, 0.01));
  let r = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < top.length; i++) if ((r -= weights[i]) <= 0) return top[i];
  return top[top.length - 1];
}
