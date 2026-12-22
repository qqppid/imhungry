import { HEADS } from "@/data/dishes";
import { AREAS } from "./areas";

/**
 * AI 답변 원문에서 "어느 가게의 어떤 메뉴가 얼마인지, 점심에 여는지"를 뽑는다.
 * GenRank가 정리해 주는 것은 가게 이름과 순서까지다. 메뉴, 값, 영업시간은 문장 속에만 있다.
 * AI 여섯 곳이 표, 목록, 이어 쓴 문장으로 저마다 다르게 답해서 줄마다 "지금 누구 얘기인가"를 따라간다.
 */
export interface Named { slug: string; name: string }
export interface FoundDish { name: string; price: number | null; upto: number | null; when: "lunch" | "dinner" | "side" | null; quote: string }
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
  return raw.replace(/\r/g, "").replace(/<br\s*\/?>/gi, ", ").replace(/<[^>\n]+>/g, "").replace(/\[강조 표시 (?:시작|끝)\]/g, "")
    .replace(/!?\[([^\]\n]*)\]\([^)\s]*\)/g, "$1").replace(/https?:\/\/[^\s)]+/g, "")
    .replace(/\(\s*(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[\s,/][^)\n]*)?\)/gi, "")
    .replace(/\[\^?\d+(?:\s*,\s*\d+)*\]/g, "").replace(/【[^】\n]*】/g, "").replace(/\*{1,3}|_{2,3}|`+/g, "").replace(/^\s*#{1,6}\s*/gm, "")
    .replace(/（/g, "(").replace(/）/g, ")").replace(/：/g, ":").replace(/[\u00a0\u3000]/g, " ").replace(/[ ]{2,}/g, " ");
}

// ── 값 ────────────────────────────────────────────
const AMOUNT = String.raw`(?:\d{1,3}(?:,\d{3})+|\d{4,6}|\d+(?:\.\d+)?\s?만(?:\s?\d\s?천)?|\d\s?천)`;
const amount = (s: string) => {
  const man = /(\d+(?:\.\d+)?)\s?만(?:\s?(\d)\s?천)?/.exec(s);
  if (man) return Math.round(+man[1] * 10000) + (man[2] ? +man[2] * 1000 : 0);
  const chun = /^(\d)\s?천/.exec(s);
  return chun ? +chun[1] * 1000 : +s.replace(/,/g, "");
};
/** "1만 2천~2만 원대", "13,500원", "만원"을 ⟦낮은값~높은값⟧ 하나로 바꾼다. 리뷰 수나 전화번호와 섞이지 않게 "원"이 붙은 것만 본다. */
export function markPrices(line: string): string {
  return line
    .replace(new RegExp(`(${AMOUNT})\\s?원?대?\\s?[~\\-–—]\\s?(${AMOUNT})\\s?원`, "g"), (_, a: string, b: string) => `⟦${amount(a)}~${amount(b)}⟧`)
    .replace(new RegExp(`(${AMOUNT})\\s?원(?!\\s?(?:할인|추가|적립|이상 주문))`, "g"), (_, a: string) => `⟦${amount(a)}⟧`)
    .replace(/(?<![\d가-힣])만\s?원/g, "⟦10000⟧");
}
const TOKEN = /⟦(\d+)(?:~(\d+))?⟧/;

// ── 영업시간과 쉬는 날 ────────────────────────────────────
const WEEK = "일월화수목금토";
function daysOf(label: string): number[] {
  if (/매일|연중/.test(label)) return [0, 1, 2, 3, 4, 5, 6];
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
const DAYS = `(?:매일|연중무휴|평일|주말|${DAY}(?:\\s?[~\\-–—·,/]\\s?${DAY})*)`;
const HOURS = new RegExp(`(?:(${DAYS})\\s?:?\\s?)?(\\d{1,2})(?::(\\d{2})|시)\\s?(?:[~\\-–—]|부터)\\s?(\\d{1,2})(?::(\\d{2})|시)`, "g");
const REST = new RegExp(`(?:매주|매달|매월|첫째|둘째|셋째|넷째|[·,\\s\\d])*(${DAY}(?:\\s?[·,/]\\s?${DAY})*)(?:은|는|에|에는|마다)?\\s?(?:정기\\s?)?(?:휴무|휴일|휴점|쉬|쉰|쉽)`, "g");

function readHours(line: string, s: FoundShop) {
  const text = line.replace(/\d{1,2}(?::\d{2}|시)\s?[~\-–—]\s?\d{1,2}(?::\d{2}|시)(?:은|는|이|까지)?\s?브레이크\s?타임/g, "")
    .replace(/(?:평일\s?|주말\s?)?(?:브레이크\s?타임|라스트\s?오더)[^가-힣\n]*(?:\d{1,2}:\d{2}[^가-힣\n]*)?/g, "");
  let label = "";
  for (const m of text.matchAll(HOURS)) {
    label = m[1] ?? label;
    const from = +m[2] + +(m[3] ?? 0) / 60; let to = +m[4] + +(m[5] ?? 0) / 60;
    if (from > 24 || to > 26) continue;
    if (to <= from) to += 24;
    s.open ??= [];
    if (from <= 12 && to >= 13) s.open = [...new Set([...s.open, ...(label ? daysOf(label) : [0, 1, 2, 3, 4, 5, 6])])];
  }
  for (const m of text.matchAll(REST)) s.closed = [...new Set([...s.closed, ...daysOf(m[1])])];
  if (/정기\s?휴무\s?:?\s?[일월화수목금토]/.test(text)) s.closed = [...new Set([...s.closed, ...daysOf(/정기\s?휴무\s?:?\s?([일월화수목금토](?:요일)?(?:\s?[·,/]\s?[일월화수목금토](?:요일)?)*)/.exec(text)![1])])];
  if (/저녁\s?(?:위주|에만|영업만|장사)|저녁부터\s?(?:영업|운영)|평일은?\s?저녁/.test(text)) s.dinnerOnly = true;
}

// ── 메뉴 이름 ──────────────────────────────────────────
const HEAD = new Map(HEADS);
/** 메뉴 앞에 붙어 이름의 일부가 되는 말. 여기 없는 말에서 이름이 끊긴다. */
const MOD = new RegExp(`^(?:${("산청 제주 평양 함흥 이북식 서울식 부산 안동 춘천 언양 횡성 전주 담양 통영 남도 초당 일본식 중국식 광동식 홍콩식 사천 이탈리안 미국식 옛날식 옛날 전통 수제 즉석 직화 숯불 화덕 돌솥 뚝배기 냄비 모둠 모듬 특선 명품 프리미엄 시그니처 스페셜 매운 매콤 얼큰 고추장 간장 강된장 된장 쌈장 청양 고추 마늘 대파 양파 미나리 부추 깻잎 곤드레 시래기 우거지 묵은지 김치 열무 버섯 송이 표고 트러플 감자 고구마 호박 가지 토마토 바질 루꼴라 아보카도 감태 고사리 참나물 흑식초 한방 " +
  "한우 소고기 고기 차돌박이 차돌 우삼겹 양지 사태 소갈비 등갈비 갈비찜 갈비 안심 등심 채끝살 채끝 부채살 살치살 스테이크 육회 대창 곱창 막창 흑돼지 돼지고기 돼지 한돈 목살 통삼겹 삼겹 항정살 베이컨 순대 닭고기 닭가슴살 닭 오리 해물 해산물 통새우 새우 게살 꽃게 대게 전복 낙지 문어 오징어 쭈꾸미 주꾸미 꼬막 바지락 홍합 굴 관자 가리비 성게알 성게 우니 연어 참치 민물장어 장어 고등어 갈치 가자미 대구 동태 코다리 황태 명란 날치알 멸치 대방어 방어 회 " +
  "모차렐라 치즈 크림 로제 오일 봉골레 까르보나라 라구 버터 계란 달걀 에그 순두부 두부 콩 들깨 들기름 참깨 땅콩 메밀 보리 찹쌀 흑미 영양 계절채소 계절 채소 야채 산채 나물 통밀 쌀 떡 만두 마라 탄탄 쯔란 유니 삼선 간 쟁반 돌 백 동죽 매생이 톳 유부 어묵 튀김 미니 한마리 반마리 사시미 숙성 자가제면 냉 온 카레 카츠 돈카츠 돈까스 돈가스 치킨 양념 후라이드 마르게리타 페퍼로니 고르곤졸라 프로슈토 잠봉 비프 포크 클래식 더블 런치 점심 닭육수 소불고기 불고기 제육 짬뽕 순살 명동 나주 궁중 하얀 해장 콩나물 뼈 왕 생 꼬치 돈코츠 시오 쇼유 미소 카라 토리 쇠고기 광양 마산 여수 목포 서산 영광 법성포 진주 밀양 경주 포항 속초 강릉 초계 비빔 물 회전 모찌 우나 네기 부타 에비 규 히레 로스").split(" ").sort((a, b) => b.length - a.length).join("|")})+$`);
const PARTICLE = /(?:이에요|예요|입니다|으로는|에서는|으로도|이라는|으로|에서|이며|이고|이나|까지|부터|처럼|이랑|하고|에는|라는|은|는|이|가|을|를|과|와|의|에|도|로|나|만|랑|류)$/;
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
    while (i > 0 && text.slice(words[i - 1].end, words[i].at) === " " && (MOD.test(words[i - 1].s) || HEAD.has(words[i - 1].s))) i--;
    let name = [...words.slice(i, j).map((w) => w.s), h.word].join(" ");
    let tail = end;
    if (h.word === words[j].s && words[j + 1] && text.slice(end, words[j + 1].at) === " ") {
      const next = words[j + 1].s.replace(PARTICLE, "");
      if (SET.test(next) && !SET.test(h.word)) { name += ` ${next}`; tail = words[j + 1].at + next.length; }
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
  if (/곁들임|곁들일|사이드|추가로/.test(sentence)) return "side";
  if (LUNCH.test(between)) return "lunch";
  if (DINNER.test(between)) return "dinner";
  const l = Math.max(before.lastIndexOf("점심"), before.lastIndexOf("런치")), d = Math.max(before.lastIndexOf("저녁"), before.lastIndexOf("디너"));
  return l < 0 && d < 0 ? null : l > d ? "lunch" : "dinner";
}

/** 원문에서 이 메뉴를 말한 문장. 길면 앞뒤를 줄인다. */
function quoteOf(line: string, name: string): string {
  const key = flat(name), text = line.replace(/^[\s\-•*>]+|^\d+[.)]\s*/g, "").replace(/\s*[|\t]\s*/g, " · ");
  const parts = text.split(/(?<=[.!?])\s+/).map((s) => s.trim());
  const s = parts.find((p) => flat(p).includes(key)) ?? parts[0] ?? "";
  if (s.length <= 90) return s;
  const last = name.split(" ").at(-1)!, at = Math.max(0, s.indexOf(last) - name.length);
  const from = Math.max(0, Math.max(s.lastIndexOf(", ", at), s.lastIndexOf(". ", at), s.lastIndexOf(": ", at)) + 2);
  const start = from <= 2 ? 0 : from, cut = s.slice(start, start + 86);
  return `${start ? "…" : ""}${cut.trim()}${start + 86 < s.length ? "…" : ""}`;
}

/** 한 가게를 말한 글에서 메뉴와 값을 짝짓는다. listed: "대표 메뉴:"나 표의 메뉴 칸처럼 이름만 늘어놓은 글 */
function readDishes(raw: string, s: FoundShop, listed: boolean, line = raw) {
  const text = markPrices(raw);
  // "장어·고등어 등 솥밥"의 앞말은 메뉴가 아니라 재료다
  const body = text.replace(/((?:[가-힣]{2,}\s?[·,]\s?)+[가-힣]{2,})\s?등\s(?=[가-힣]+)/g, (all, list: string) => (list.split(/[·,]/).every((x) => headOf(x.trim())) ? all : " ".repeat(all.length)));
  const hits = dishesIn(body);
  let rest = body;
  hits.forEach((h, i) => {
    const next = hits[i + 1]?.at ?? body.length;
    const gap = body.slice(h.end, next), token = TOKEN.exec(gap);
    let price: number | null = null, upto: number | null = null, between = "";
    if (token) {
      between = gap.slice(0, token.index);
      // 값은 같은 문장 안, 이름 가까이에 있을 때만 이 메뉴 것으로 본다
      if (!/[.!?]\s/.test(between) && between.replace(/[\s()]/g, "").length <= 16) { price = +token[1]; upto = token[2] ? +token[2] : null; rest = rest.replace(token[0], ""); }
    } else if (/^\s?(?:과|와)\s?[가-힣]{0,6}\s?$/.test(gap) && hits[i + 1]) {
      // "A와 B는 각각 23,000원"
      const both = /^[^.⟦]{0,8}각각\s?⟦(\d+)⟧/.exec(body.slice(hits[i + 1].end));
      if (both) price = +both[1];
    }
    if (price !== null && (price < 2500 || price > 500_000)) price = upto = null;
    if (VAGUE.test(h.name) && price === null && !listed) return;
    if (h.menu === null && price === null && !listed) return;
    const from = Math.max(body.lastIndexOf(". ", h.at), body.lastIndexOf(", ", h.at), hits[i - 1]?.end ?? 0);
    s.dishes.push({ name: h.name, price, upto, when: timeOf(body.slice(body.lastIndexOf(". ", h.at) + 1, h.at), body.slice(from, h.end), between), quote: quoteOf(line, h.name) });
  });
  if (!hits.length || !listed) {
    const one = TOKEN.exec(rest);
    if (one && /1인|대략|가격|예산|선이|원대|⟧대|정도|내외/.test(rest) && +one[1] >= 4000 && +one[1] <= 60_000) s.range ??= [+one[1], +(one[2] ?? one[1])];
  }
}

// ── 누구 얘기인가 ────────────────────────────────────────
const TOWN = new Set(AREAS.flatMap((a) => [a.name, ...a.near]));
const AFTER = /^(?:은|는|이|가|을|를|의|에|에서|에는|에선|과|와|도|로|으로|이나|나|이며|이고|이에요|예요|처럼|만|부터|까지|랑|이랑|하고|입니다|이라|이라면|라면|점|쪽|등)?$/;
/** 답변은 "금금 성수점"을 "금금은"이라고 줄여 부른다. 지점과 동네 이름을 뗀 짧은 이름도 만든다. */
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
    readHours(text, s);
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
      if (!old || (old.price === null && d.price !== null)) best.set(k, { ...d, when: d.when ?? old?.when ?? null });
    }
    s.dishes = dropVague([...best.values()]);
  }
  return [...shops.values()];
}

/** "솥밥"과 "갈치 곤드레솥밥"이 같이 나오면 값이 없는 두루뭉술한 쪽을 뺀다 */
export function dropVague<T extends { name: string; price: number | null }>(list: T[]): T[] {
  return list.filter((d) => d.price !== null || !list.some((o) => o !== d && flat(o.name).length > flat(d.name).length && (flat(o.name).endsWith(flat(d.name)) || flat(o.name).startsWith(flat(d.name)))));
}
