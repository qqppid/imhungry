import type { ReactNode } from "react";
import { areaName, kindOf } from "@/lib/areas";
import { fromKey } from "@/lib/date";
import { tie } from "@/lib/ko";
import { GR, dayText, weekText, type Cell } from "@/lib/plan";
import { Qr } from "./Qr";
import { Food, Out } from "./ui";

/** 좁은 칸에서 "12,000~18,000원"의 숫자가 잘리지 않게, 줄은 ~ 뒤에서만 바꾼다 */
function Cost({ text }: { text: string }) {
  const [from, to] = text.split("~");
  return to ? <><span className="nb">{from}~</span><wbr /><span className="nb">{to}</span></> : text;
}

/** 다섯 칸 식판. 윗줄은 월·화·수, 아랫줄은 목·금. 아랫줄 끝의 수저 칸에는 밥상 엎기를 꽂는다 */
export function Tray({ cells, today, value, onPick, spoon }: { cells: Cell[]; today: string; value?: string; onPick?: (date: string) => void; spoon?: ReactNode }) {
  return (
    <div className={spoon ? "tray six" : "tray"} role={onPick ? "group" : undefined} aria-label={onPick ? "요일별 점심" : undefined}>
      {cells.map((c) => {
        const well = c.note.includes("~") && c.note.length > 10 ? "well tight" : "well"; // 값이 두 줄이 되는 칸
        const inside = <>
          <em>{c.day}{c.date === today ? <i>오늘</i> : fromKey(c.date).getDay() === 3 && !c.off ? <i className="treat">수다날</i> : null}</em>
          <Food key={c.title} id={c.menu?.id} size={200} eager />
          <strong>{c.title}</strong><small><Cost text={c.note} /></small>
        </>;
        return onPick
          ? <button key={c.date} type="button" className={well} aria-pressed={c.date === value} onClick={() => onPick(c.date)}>{inside}</button>
          : <div key={c.date} className={well}>{inside}</div>;
      })}
      {spoon}
    </div>
  );
}

/** 벽에 붙이는 식단표. 화면에도 보이고 인쇄하면 이것만 나온다. 그림과 QR, 같이 갈 사람을 적는 줄은 종이에만 있다. */
export function Paper({ area, cells, office, url }: { area: string; cells: Cell[]; office?: string; /** 인쇄한 종이의 QR로 열 주소 */ url: string }) {
  const asks = [...new Map(cells.flatMap((c) => (c.pick ? [[c.pick.ask.slug, c.pick] as const] : []))).values()];
  return (
    <section className="paper" aria-label="이번 주 식단표">
      <header><h2>{office || areaName(area)} 점심 식단표</h2><p className="num">{weekText(cells)}</p><Qr url={url} /></header>
      <ol>{cells.map((c) => (
        <li key={c.date}>
          <b>{c.day}<span className="num">{dayText(c.date)}</span></b>
          <div>
            <Food id={c.menu?.id} size={150} className="print" />
            <strong>{c.title}</strong>
            {c.pick ? <>
              <b className="fee num"><Cost text={c.note} /></b>
              <p>{c.pick.shop.name}{c.pick.area !== area && " (전국)"}{c.pick.numbers.length > 0 && <span className="num"> ({c.pick.numbers.join(".")})</span>}</p>
              <p className="names">같이 갈 사람<i /><i /><i /></p>
            </> : <p>{c.note}</p>}
          </div>
        </li>))}
      </ol>
      <footer>
        <p>괄호 안은 급식과 같은 알레르기 번호예요. {ALLERGY_LEGEND} (가게마다 재료가 다르니 주문 전에 확인)</p>
        {asks.length > 0 && <p>가게·메뉴·값은 GenRank.com이 잰 AI 답변에서 옮겼어요. {asks.map((p, i) => <span key={p.ask.slug}>{i > 0 && " · "}<Out href={GR.question(p.ask.slug)}>{askName(p.area, p.ask)} 질문</Out> <span className="nb">{dayText(p.ask.week)} 주</span></span>)}</p>}
      </footer>
    </section>
  );
}
const ALLERGY_LEGEND = tie("1.난류 2.우유 3.메밀 4.땅콩 5.대두 6.밀 7.고등어 8.게 9.새우 10.돼지고기 11.복숭아 12.토마토 13.아황산류 14.호두 15.닭고기 16.쇠고기 17.오징어 18.조개류 19.잣");

/** "강남 한식". 업종이 없는 전국 질문은 질문 글을 그대로 쓴다. */
export const askName = (area: string, ask: { kind: string | null; text: string }) => { const k = ask.kind && kindOf(ask.kind); return k ? `${areaName(area)} ${k.name}` : `“${ask.text}”`; };

/** 데이터 옆에 늘 붙이는 줄: 어느 GenRank 페이지에서 왔고 언제 쟀는지 */
export function Source({ area, ask, shop, category }: { area: string; ask: { slug: string; kind: string | null; text: string; week: string }; shop?: { slug: string; name: string }; /** 그 동네 그 업종의 GenRank 카테고리도 잇는다 */ category?: boolean }) {
  const page = shop && GR.shop(shop.slug);
  return (
    <p className="src">출처 <Out href={GR.question(ask.slug)}>GenRank.com {askName(area, ask)} 질문</Out>
      {page && <>{"\u00a0· "}<Out href={page}>{shop.name}</Out></>}
      {category && <>{"\u00a0· "}<Out href={GR.category(ask.slug.split("--")[0], area)}>{askName(area, ask)}당 순위</Out></>}{"\u00a0· "}<span className="nb">{dayText(ask.week)} 주 측정</span></p>
  );
}
