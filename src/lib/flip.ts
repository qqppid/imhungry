import { LIGHT } from "./found";
import { COUNT, iga } from "./ko";
import { costText, each, rankFor, type Cand, type Want } from "./plan";

/**
 * 밥상 엎기. 휴대폰을 탁자 가운데 눕혀 두면 점심이 한 상 차려지고, 싫은 사람이 휴대폰을 뒤집으면 그 상이 엎어진다.
 * 여럿이 메뉴를 정할 때 입으로 하기 어려운 "그건 싫은데"를 손이 대신한다. 아무도 안 엎으면 다들 괜찮다는 뜻이다.
 */
/** 엎을 수 있는 횟수. 다 엎으면 막상이 나오고, 막상은 엎지 못한다 */
export const FLIPS = 3;
/** 상 하나를 차려 두고 세는 초 */
export const WAIT = 10;
/** 몇 번째 상인지. 마지막 상은 몇 번째든 막상이다 */
export const nth = (at: number, count: number) => (at === count - 1 ? "막상" : ["첫째 상", "둘째 상", "셋째 상"][at]);

const cos = (deg: number) => Math.cos((deg * Math.PI) / 180), sin = (deg: number) => Math.sin((deg * Math.PI) / 180);
/**
 * 휴대폰이 기운 쪽. x와 y는 상 위의 그릇이 미끄러질 방향(화면의 오른쪽, 아래쪽)이고, up은 화면이 하늘을 보는 정도다.
 * up은 탁자에 바로 누우면 1, 세우면 0, 엎으면 -1이다. 엎은 자세를 베타 180도로 적는 기기와 감마 180도로 적는 기기가 있는데 둘 다 -1이 된다.
 * turn은 휴대폰을 가로로 돌려 화면이 따라 돈 각도다.
 */
export function lean(beta: number, gamma: number, turn = 0) {
  const x = cos(beta) * sin(gamma), y = sin(beta);
  return { x: x * cos(turn) + y * sin(turn), y: y * cos(turn) - x * sin(turn), up: cos(beta) * cos(gamma) };
}
/** flat 탁자에 누움, up 화면이 위로, side 넘어가는 중, down 엎어짐 */
export type Pose = "flat" | "up" | "side" | "down";
export const poseOf = (up: number): Pose => (up > 0.94 ? "flat" : up > 0.35 ? "up" : up > -0.55 ? "side" : "down");

/** lay 눕히기를 기다림, open 차려 놓고 세는 중, over 엎어짐, set 점심이 정해짐 */
export interface Game { at: number; phase: "lay" | "open" | "over" | "set"; /** 남은 초 */ left: number }
export const START: Game = { at: 0, phase: "lay", left: WAIT };
/** serve 상을 차림, tick 1초가 지남, flip 엎음, back 바로 놓음. 때가 아닌 움직임은 무시한다 */
export function play(g: Game, move: "serve" | "tick" | "flip" | "back", count: number): Game {
  const serve = (at: number): Game => ({ at, phase: at >= count - 1 ? "set" : "open", left: WAIT });
  if (g.phase === "lay" && move === "serve") return serve(g.at);
  if (g.phase === "open" && move === "tick") return g.left > 1 ? { ...g, left: g.left - 1 } : { ...g, phase: "set", left: 0 };
  if (g.phase === "open" && move === "flip") return { ...g, phase: "over" };
  if (g.phase === "over" && move === "back") return serve(g.at + 1);
  return g;
}

/** 두 메뉴가 얼마나 다른지: 어느 나라 음식인지, 밥·면·국물 가운데 무엇인지, 업종 */
const unlike = (a: Cand, b: Cand) => Number(a.menu.cuisine !== b.menu.cuisine) + Number(a.menu.base !== b.menu.base) + Number(a.ask.kind !== b.ask.kind);
const light = (c: Cand) => LIGHT.has(c.menu.id) || c.menu.cuisine === "가벼운 한 끼";
/**
 * 차례로 차릴 상. 첫째 상은 식단표의 그날 메뉴다. 다음 상은 엎은 것과 나라도 재료도 다르고 값이 적힌 메뉴로 차린다.
 * 세 번 다 엎으면 사람끼리는 못 정한 것이니, 막상에는 가장 많은 AI가 입을 모은 집을 올린다.
 */
export function tables(date: string, cands: Cand[], want: Want, { first, others = [], gone = [], seed }: { /** 식단표의 그날 메뉴. 쉬는 날이라 비었으면 새로 고른다 */ first?: Cand | null; /** 같은 주 다른 날의 메뉴 */ others?: Cand[]; /** 이번 주에 이미 엎은 메뉴 */ gone?: string[]; seed: string }): Cand[] {
  const out = [first ?? rankFor(date, cands, want, others, seed)[0]].filter((c) => c);
  /** 고른 값에 맞는 것이 모자라면 비싼 것까지, 그래도 모자라면 엎었던 것까지 본다. 못 먹는 것은 어느 때도 넣지 않는다 */
  const left = () => {
    const near = [...others, ...out], fits = (cap: number | null) => rankFor(date, cands, { ...want, cap }, near, `${seed}|상`).filter((c) => !out.some((o) => o.shop.slug === c.shop.slug || o.menu.id === c.menu.id));
    const all = fits(want.cap).length ? fits(want.cap) : fits(null), fresh = all.filter((c) => !gone.includes(c.id));
    return fresh.length ? fresh : all;
  };
  while (out.length && out.length < FLIPS) {
    const far = (c: Cand) => Math.min(...out.map((o) => unlike(c, o))) + (each(c.dish) ? 1.5 : costText(c) ? 0.5 : 0) - (light(c) ? 1 : 0);
    const next = left().slice(0, 24).map((c) => ({ c, far: far(c) })).reduce<{ c: Cand; far: number } | null>((a, b) => (!a || b.far > a.far ? b : a), null);
    if (!next) break;
    out.push(next.c);
  }
  const main = left().filter((c) => !c.shared && !light(c)), cost = (c: Cand) => (each(c.dish) ? 2 : costText(c) ? 1 : 0);
  const last = [...(main.length ? main : left())].sort((a, b) => b.shop.ais.length - a.shop.ais.length || cost(b) - cost(a) || b.ais.length - a.ais.length)[0];
  return out.length && last ? [...out, last] : out;
}

/** "AI 여섯 가운데 넷이 말한 집". 하나만 말했으면 그 AI 이름을 적는다 */
export function saidBy(c: Cand) {
  const n = c.shop.ais.length, all = COUNT[c.ask.ais] ?? `${c.ask.ais}개`;
  return n < 2 ? `${c.by}만 말한 집` : n >= c.ask.ais ? `AI ${iga(all)} 모두 말한 집` : `AI ${all} 가운데 ${iga(COUNT[n] ?? `${n}개`)} 말한 집`;
}
/** 상을 차리면서 읽는 말 */
export function serveLine(town: string, c: Cand, at: number, count: number) {
  const cost = costText(c), what = `${c.dish.name}${cost ? `, ${cost}` : ""}`;
  if (at === count - 1) return `${count > 1 ? "막상입니다. " : ""}${saidBy(c)}, ${c.shop.name}. ${what}입니다.`;
  return `${at ? "" : `${town} 점심 밥상입니다. `}${nth(at, count)}, ${what}입니다.${at ? "" : " 싫으면 엎으십시오."}`;
}
export const setLine = (c: Cand) => `점심은 ${c.dish.name}, ${c.shop.name}입니다. 맛있게 드십시오.`;

/** 몇 번 엎고 정했는지 */
export const howMany = (n: number, count: number) => (n === 0 ? "한 번에 정했어요" : n === count - 1 ? "다 엎어서 막상으로 정했어요" : `${["", "한", "두", "세"][n]} 번 엎고 정했어요`);
/** 팀 채팅에 보낼 글 */
export const flipText = (town: string, day: string, list: Cand[], at: number, url: string) => [
  `[${town} ${day}요일 점심] ${howMany(at, list.length)}`,
  `${[list[at].dish.name, costText(list[at])].filter(Boolean).join(" ")} · ${list[at].shop.name}`,
  ...(at ? [`엎은 상: ${list.slice(0, at).map((c) => c.dish.name).join(", ")}`] : []),
  url,
].join("\n");
