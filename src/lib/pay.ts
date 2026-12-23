import { SURVEY, type Survey } from "@/data/survey";
import { addDays, fromKey } from "./date";
import { cheapFive, fiveMean, isLunchPrice } from "./found";
import { holiday } from "./holidays";
import { COUNT, eun, iga } from "./ko";
import { canEat, dayText, won, type Cand, type Want } from "./plan";

/**
 * 식대 달력. AI 답변에 적힌 점심값으로 한 달 식대가 며칠까지 가는지 셈한다.
 * 식사를 주지 않는 회사의 식대는 한 달 20만 원까지 세금이 없어서, 처음 값을 그 금액으로 둔다.
 */
export const TAX_FREE = 200_000;
export const LAW = { name: "소득세법 제12조제3호러목", url: "https://www.law.go.kr/법령/소득세법/제12조" };
/** 고를 수 있는 식대 */
export const PAY = { min: 50_000, max: 500_000, step: 10_000 };
export const isPay = (n: unknown): n is number => typeof n === "number" && n >= PAY.min && n <= PAY.max && n % PAY.step === 0;
export const manwon = (n: number) => `${n / 10_000}만 원`;

const opens = (date: string) => { const day = fromKey(date).getDay(); return day > 0 && day < 6 && !holiday(date); };
/** 셈할 달("2026-12"). 이달에 남은 평일이 없으면 다음 달 */
export function payMonth(today: string) { let d = today; while (!opens(d)) d = addDays(d, 1); return d.slice(0, 7); }
/** 그달의 평일. 쉬는 날은 뺀다 */
export function workdays(month: string): string[] {
  const out: string[] = [];
  for (let d = `${month}-01`; d.startsWith(month); d = addDays(d, 1)) if (opens(d)) out.push(d);
  return out;
}
/** 달력에 그릴 줄. 월요일부터 금요일까지이고, 그달이 아닌 칸은 null */
export function weeksOf(month: string): (string | null)[][] {
  const out: (string | null)[][] = [];
  for (let d = `${month}-01`; d.startsWith(month); d = addDays(d, 1)) {
    const day = fromKey(d).getDay();
    if (!day || day > 5) continue;
    if (!out.length || day === 1) out.push(Array.from({ length: 5 }, () => null));
    out[out.length - 1][day - 1] = d;
  }
  return out;
}
export const monthName = (month: string) => `${Number(month.slice(5))}월`;

/** 그달 첫 평일부터 하루 한 끼씩 이 값으로 먹었을 때 */
export interface Lasts {
  /** 식대로 먹는 날 수. 그달 평일 수를 넘지 않는다 */ times: number;
  /** 식대로 먹는 마지막 날. 한 끼 값도 안 되면 null */ last: string | null;
  /** 그달을 다 채우는지 */ full: boolean;
  /** 그달을 다 먹는 데 드는 돈 */ need: number;
  /** 식대가 모자라 내 돈으로 내는 값 */ own: number;
  /** 다 먹고 남는 식대 */ rest: number;
}
export function lasts(pay: number, price: number, days: string[]): Lasts {
  const times = Math.min(Math.floor(pay / price), days.length), need = price * days.length;
  return { times, last: days[times - 1] ?? null, full: times === days.length, need, own: Math.max(0, need - pay), rest: Math.max(0, pay - need) };
}
/** 건의서에 적을 식대. 모자라지 않게 만 원 단위로 올린다 */
export const enoughPay = (price: number, days: number) => Math.ceil((price * days) / PAY.step) * PAY.step;

/** 못 먹는 것을 뺀 가장 싼 점심 다섯 집과 그 평균 */
export function cheapest(cands: Cand[], want: Pick<Want, "allergies" | "dislikes">): { list: Cand[]; price: number | null } {
  const five = cheapFive(cands.filter((c) => isLunchPrice(c.dish, c.shop) && canEat(c, want)).map((c) => ({ c, d: c.dish, s: c.shop })));
  return { list: five.map((x) => x.c), price: fiveMean(five) };
}
/** 고른 점심을 그날 여는 집끼리 맞춰 날마다 하나씩 앉힌다. 다 못 앉히면 가장 많이 앉힌 쪽을 쓴다 */
export function seat(dates: string[], list: Cand[]): Record<string, string> {
  let best: [string, string][] = [];
  const put = (i: number, used: [string, string][]) => {
    if (used.length > best.length) best = used;
    if (i === dates.length || used.length + dates.length - i <= best.length) return;
    for (const c of list) if (!c.shop.closed?.includes(fromKey(dates[i]).getDay()) && !used.some(([, id]) => id === c.id)) put(i + 1, [...used, [dates[i], c.id]]);
    put(i + 1, used);
  };
  put(0, []);
  return Object.fromEntries(best);
}
/** 조사한 외식 메뉴 가운데 값이 가장 가까운 것. gap은 그보다 비싼 만큼(100원 단위)이고, 5% 안이면 비슷하다고 보고 0으로 둔다 */
export function nearFood(price: number, s: Survey): { name: string; won: number; gap: number } {
  const [name, cost] = Object.entries(s.won).sort(([, a], [, b]) => Math.abs(a - price) - Math.abs(b - price))[0];
  return { name, won: cost, gap: Math.abs(price - cost) <= cost * 0.05 ? 0 : Math.round((price - cost) / 100) * 100 };
}

/** 동네마다 식대가 바닥나는 날. on은 날짜 → 동네, full은 그달을 다 채우는 동네, none은 한 끼도 못 먹는 동네 */
export function runOut<T extends { mid: number }>(prices: T[], pay: number, days: string[]) {
  const on = new Map<string, T[]>(), full: T[] = [], none: T[] = [];
  for (const p of [...prices].sort((a, b) => b.mid - a.mid)) {
    const l = lasts(pay, p.mid, days);
    if (l.full) full.push(p); else if (!l.last) none.push(p); else (on.get(l.last) ?? on.set(l.last, []).get(l.last)!).push(p);
  }
  return { on, full, none };
}
/** 소식지에 거는 말. 달과 값이 바뀌면 말도 바뀐다 */
export function payHead(prices: { mid: number }[], month: string, pay = TAX_FREE) {
  const n = runOut(prices, pay, workdays(month)).full.length;
  return `식대 ${manwon(pay)}으로 ${monthName(month)}을 다 채우는 동네는 ${n ? `${prices.length}곳 가운데 ${n}곳` : "한 곳도 없어요"}`;
}

/** 무엇을 먹는 셈인지: 동네 중간값, 이번 주 식단, 싼 집만 */
export type Way = "mid" | "plan" | "cheap";
export interface Ask {
  town: string; office?: string; today: string; month: string; pay: number;
  way: Way; /** 그렇게 먹는 하루 값 */ price: number;
  /** 동네 중간값과 그 값을 셈한 메뉴 수 */ mid: { price: number; n: number } | null;
  /** 답한 AI 수 */ ais: number; /** 답변을 잰 주 */ week: string; survey: Survey | null; url: string;
}
/** 회사에 내는 식대 조정 건의서. 화면의 종이와 복사하는 글이 같은 것을 쓴다 */
export function petition(a: Ask) {
  const days = workdays(a.month), n = days.length, m = monthName(a.month), mine = lasts(a.pay, a.price, days), want = enoughPay(a.price, n);
  const eats = (l: Lasts) => (l.last ? `${l.times}번, ${dayText(l.last)} 점심까지 먹습니다.` : "한 끼도 먹지 못합니다."), left = mine.full ? "" : ` 남은 ${n - mine.times}일은 직원이 ${won(mine.own)}을 보탭니다.`;
  // 하루 몫으로 사 먹을 수 있는 것과 없는 것을 국가 조사 값에서 가른다. 다 사 먹을 수 있으면 까닭이 아니므로 적지 않는다
  const day = Math.floor(a.pay / n / 10) * 10, foods = Object.entries(a.survey?.won ?? {}).sort(([, x], [, y]) => x - y), cheap = foods.filter(([, cost]) => cost <= day), over = foods.filter(([, cost]) => cost > day);
  const how = { mid: "이 동네 값대로", plan: "이번 주 식단처럼", cheap: "가장 싼 다섯 집만 돌며" }[a.way];
  return {
    title: "식대 조정 건의서",
    meta: [a.office || "", `${a.today.slice(0, 4)}년 ${dayText(a.today)}`].filter(Boolean).join(" · "),
    ask: `한 달 식대를 ${manwon(a.pay)}에서 ${manwon(want)}으로 조정해 주십시오.`,
    why: [
      `${m} 평일은 ${n}일입니다. ${manwon(a.pay)}은 하루 ${won(day)}꼴입니다.`,
      ...(a.mid ? [`AI ${iga(COUNT[a.ais] ?? `${a.ais}개`)} ${a.town} 맛집으로 말한 가게에서 값이 적힌 점심 ${a.mid.n}개를 줄 세우면 한가운데 값이 ${won(a.mid.price)}입니다. 이 값이면 ${eats(lasts(a.pay, a.mid.price, days))}${a.way === "mid" ? left : ""}`] : []),
      ...(a.way === "mid" && a.mid ? [] : [`${how} 하루 ${won(a.price)}꼴로 먹${a.way === "cheap" ? "어도" : "으면"} ${eats(mine)}${left}`]),
      ...(over.length ? [`국가 조사의 ${a.survey!.place} 평균값(국가데이터처, ${SURVEY.month})으로 하루 ${won(day)} 안에서 먹을 수 있는 것은 외식 메뉴 ${COUNT[foods.length]} 가운데 ${cheap.length ? `${cheap.map(([f]) => f).join(", ")}뿐이고` : "하나도 없고"}, ${over.slice(0, 2).map(([f, cost]) => `${eun(f)} ${won(cost)}`).join(", ")}입니다.`] : []),
    ],
    sum: `하루 ${won(a.price)} × ${n}일 = ${won(mine.need)}`,
    notes: [
      `식사를 주지 않는 회사의 식대는 한 달 ${manwon(TAX_FREE)}까지 소득세가 없고, 넘는 돈에는 월급처럼 세금이 붙습니다(${LAW.name}).`,
      `가게와 값은 GenRank.com이 ${dayText(a.week)} 주에 잰 AI 답변에서 옮겨 아임헝그리가 셈했습니다. GenRank.com의 지수나 순위가 아니고, 맛집으로 꼽힌 곳의 값이라 보통 점심보다 비쌀 수 있습니다.`,
    ],
    url: a.url,
  };
}
export type Petition = ReturnType<typeof petition>;
/** 메일이나 메신저에 붙여 넣을 글 */
export const petitionText = (p: Petition) => [p.title, p.meta, "", p.ask, "", "까닭", ...p.why.map((w, i) => `${i + 1}. ${w}`), "", "필요한 돈", p.sum, "", "참고", ...p.notes.map((x) => `- ${x}`), `- 근거: ${p.url}`].join("\n");
