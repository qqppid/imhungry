import { areaName } from "./areas";
import { addDays, fromKey } from "./date";
import { GR, costText, dayText, type Cell, type Day } from "./plan";
import { SITE } from "./site";

/** 공유 주소. 고른 메뉴만 들어가고 알레르기나 한 끼 값은 넣지 않는다. */
export const sharePath = (area: string, monday: string, days: Pick<Day, "pick">[]) => `/s/${area}/${monday}/${days.map((d) => d.pick?.id ?? "-").join(".")}`;
export function readPicks(monday: string, picks: string): Record<string, string> | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(monday) || Number.isNaN(fromKey(monday).getTime()) || fromKey(monday).getDay() !== 1) return null;
  const ids = decodeURIComponent(picks).split(".");
  if (ids.length !== 5 || ids.some((x) => !/^(-|[0-9a-z]{4,12})$/.test(x))) return null;
  return Object.fromEntries(ids.map((id, i) => [addDays(monday, i), id]).filter(([, id]) => id !== "-"));
}

const short = (k: string) => { const [, m, d] = k.split("-").map(Number); return `${m}/${d}`; };
/** 메신저에 붙여 넣을 글 */
export const shareText = (area: string, cells: Cell[], url: string, office = "") => [
  `[${office || areaName(area)} 점심 식단표] ${short(cells[0].date)}~${short(cells[4].date)}`,
  ...cells.map((c) => `${c.day} ${c.off ? `${c.off} 쉼` : c.pick ? `${[c.title, costText(c.pick)].filter(Boolean).join(" ")} · ${c.pick.shop.name}` : c.title}`),
  url,
].join("\n");

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/[;,]/g, "\\$&").replace(/\n/g, "\\n");
/** 한 줄은 75바이트까지. 넘으면 다음 줄을 빈칸으로 시작해 잇는다 (RFC 5545) */
function fold(line: string) {
  const out: string[] = []; let now = "", n = 0;
  for (const ch of line) { const b = new TextEncoder().encode(ch).length; if (n + b > 74) { out.push(now); now = " "; n = 1; } now += ch; n += b; }
  return [...out, now].join("\r\n");
}
/** 점심 직전인 11시 50분에 뜨는 일정 */
export function calendar(area: string, name: string, weeks: { cells: Cell[]; week: string }[]) {
  const events = weeks.flatMap(({ cells, week }) => cells.flatMap((c) => {
    const p = c.pick;
    if (!p) return [];
    const d = c.date.replace(/-/g, "");
    return ["BEGIN:VEVENT", `UID:${c.date}-${area}@imhungry.co.kr`, `DTSTAMP:${week.replace(/-/g, "")}T000000Z`, `DTSTART;TZID=Asia/Seoul:${d}T115000`, `DTEND;TZID=Asia/Seoul:${d}T125000`,
      `SUMMARY:${esc(`${[c.title, costText(p)].filter(Boolean).join(" ")}, ${p.shop.name}`)}`, `LOCATION:${esc(`${areaName(area)} ${p.shop.name}`)}`,
      `DESCRIPTION:${esc(`${p.by}: ${p.dish.quote}\n${p.allergens.length ? `알레르기 ${p.allergens.join(", ")}\n` : ""}출처 GenRank.com, ${dayText(p.ask.week)} 주 측정\n${GR.question(p.ask.slug)}\n값과 영업시간은 가기 전에 확인하세요.`)}`,
      `URL:${SITE.url}/area/${area}`, "TRANSP:TRANSPARENT", "END:VEVENT"];
  }));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//imhungry.co.kr//lunch//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${esc(name)}`, "X-WR-TIMEZONE:Asia/Seoul", "REFRESH-INTERVAL;VALUE=DURATION:PT12H", "X-PUBLISHED-TTL:PT12H",
    "BEGIN:VTIMEZONE", "TZID:Asia/Seoul", "BEGIN:STANDARD", "DTSTART:19700101T000000", "TZOFFSETFROM:+0900", "TZOFFSETTO:+0900", "TZNAME:KST", "END:STANDARD", "END:VTIMEZONE", ...events, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
