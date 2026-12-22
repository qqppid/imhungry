import { areaName } from "./areas";
import { addDays, fromKey } from "./date";
import { COUNT, eun, iga, ira } from "./ko";
import { costText, dateText, type Cell } from "./plan";

/** 점심 방송에서 한 번에 읽는 한 줄. 화면에는 글로도 나온다. */
export interface Line { text: string; /** 이 줄이 말하는 날. 읽는 동안 식판의 그 칸을 켠다 */ date?: string }
/** 방송이 나가는 시각. 캘린더에 넣는 일정과 같다 */
export const ON_AIR = "11:50";

const DIGIT = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
const four = (n: number) => ["천", "백", "십", ""].map((unit, i) => { const d = Math.floor(n / 10 ** (3 - i)) % 10; return d ? (d > 1 || !unit ? DIGIT[d] : "") + unit : ""; }).join("");
/** 15000 → "만 오천 원". 읽어 주는 목소리마다 "15,000원"을 다르게 읽어서 글로 풀어 준다. */
export function sayWon(n: number): string {
  const man = Math.floor(n / 10000);
  return `${[man && `${man > 1 ? four(man) : ""}만`, four(n % 10000)].filter(Boolean).join(" ")} 원`;
}
const NAMES: [RegExp, string][] = [[/ChatGPT/g, "챗지피티"], [/Gemini/g, "제미나이"], [/Claude/g, "클로드"], [/\bAI/g, "에이아이"]];
/** 화면의 글을 귀로 듣기 좋게 고친다 */
export function spoken(text: string): string {
  const price = (s: string) => sayWon(Number(s.replace(/,/g, "")));
  let s = text.replace(/(\d{1,3}(?:,\d{3})+|\d{4,6})\s?[~∼–-]\s?(\d{1,3}(?:,\d{3})+|\d{4,6})\s?원/g, (_, a: string, b: string) => `${price(a)}에서 ${price(b)}`).replace(/(\d{1,3}(?:,\d{3})+|\d{4,6})\s?원/g, (_, a: string) => price(a));
  for (const [re, name] of NAMES) s = s.replace(re, name);
  return s.replace(/\s?[~∼]\s?(?=\d)/g, "에서 ").replace(/[“”"'‘’…]/g, "").replace(/\s?[·|/]\s?/g, ", ").replace(/\(([^)]*원[^)]*)\)/g, " $1").replace(/\([^)]*\)/g, "").replace(/[()]/g, " ").replace(/\s+/g, " ").trim();
}

/** 구내식당 스피커에서 나올 법한 방송 대본. 평일에는 그날 점심과 내일 점심을, 주말에는 다음 주 닷새를 읽는다. */
export function airScript(area: string, cells: Cell[], today: string): Line[] {
  const name = areaName(area), at = cells.findIndex((c) => c.date === today), now = cells[at], next = cells[at + 1];
  const bye = { text: "값과 여는 시간은 바뀔 수 있으니 가기 전에 확인해 주십시오. 맛있게 드십시오." };
  const hello = `${name} 점심 방송입니다.`;
  if (!now) return [{ text: `${hello} 다음 주 식단을 알려 드립니다.` }, ...cells.map((c) => ({ date: c.date, text: c.off ? `${c.day}요일은 ${ira(c.off)} 쉽니다.` : `${c.day}요일은 ${c.title}${c.pick ? `, ${c.pick.shop.name}` : ""}입니다.` })), bye];
  const p = now.pick, cost = p && costText(p), date = now.date;
  const lines: Line[] = [{ text: hello, date }];
  if (now.off) lines.push({ date, text: `오늘 ${dateText(date)}은 ${ira(now.off)} 쉽니다.${now.menu ? ` 집에서 드신다면 ${eun(now.menu.name)} 어떠십니까.` : ""}` });
  else lines.push({ date, text: now.menu ? `오늘 ${dateText(date)} 점심은 ${now.title}입니다.` : `오늘 ${dateText(date)} 점심은 아직 정하지 못했습니다.` });
  if (p) lines.push(
    { date, text: `가게는 ${p.shop.name}${cost ? `, 값은 ${cost}` : ""}입니다.${cost ? "" : " 값은 답변에 없었습니다."}` },
    // 주소와 별점이 줄줄이 붙은 답은 귀로 듣기 어려워서, 문장으로 끝나는 답만 그대로 읽는다
    { date, text: /[요다]\.?$/.test(p.dish.quote) ? `${eun(p.by)} 이렇게 답했습니다. “${p.dish.quote}”` : `${iga(p.shop.ais.length > 1 ? `AI ${COUNT[p.shop.ais.length]}` : p.by)} 말한 가게입니다.` });
  if (next) lines.push({ date: next.date, text: next.off ? `내일은 ${ira(next.off)} 쉽니다.` : next.menu ? `내일은 ${next.title}입니다.` : "내일 점심은 아직 정하지 못했습니다." });
  else lines.push({ text: `다음 식단은 ${dateText(addDays(cells[0].date, 7))}에 나옵니다.` });
  return [...lines, bye];
}
/** 지금이 방송할 때인지. 가게를 고른 평일 11시 50분 */
export const isAirTime = (now: Date, cells: Cell[], today: string) => {
  const c = cells.find((x) => x.date === today);
  return !!c && !c.off && fromKey(today).getDay() === now.getDay() && `${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}` === ON_AIR;
};
