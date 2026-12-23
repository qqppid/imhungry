import { areaName, kindOf } from "@/lib/areas";
import type { Board } from "@/lib/board";
import { COUNT, eul } from "@/lib/ko";
import { marks } from "@/lib/marks";
import { GR, dayText, type Cand, type Cell } from "@/lib/plan";
import { Marked } from "./Quote";
import { Food, Out } from "./ui";

/** 메뉴와 값이 둘 다 적힌, 너무 길지 않은 문장을 고른다. 되도록 식권에 이미 보이는 날은 피한다. */
function telling(cells: Cell[], skip: string) {
  const score = (c: Cell) => { const d = c.pick!.dish, n = d.quote.length; return marks(d.quote, d.name, [d.price, d.upto]).filter((p) => p.on).length * 2 + (n >= 18 && n <= 70 ? 2 : 0) + (c.date === skip ? 0 : 1); };
  return cells.filter((c) => c.pick).sort((a, b) => score(b) - score(a) || a.date.localeCompare(b.date))[0];
}

/** 답변 한 문장이 식판 한 칸이 되기까지. 설명 대신 이번 주에 실제로 쓴 문장을 보여 준다. */
export function How({ area, board, cells, skip, found }: { area: string; board: Board | null; cells: Cell[]; /** 식권에 펼쳐 둔 날 */ skip: string; /** 이 동네에서 찾은 점심 메뉴 */ found: Cand[] }) {
  const c = telling(cells, skip), p = c?.pick, name = areaName(area), priced = found.filter((x) => x.dish.price).length;
  return (
    <section className="block how">
      <h2>{p ? `이 한 문장이 ${c.day}요일 점심이 됐어요` : "이렇게 짜요"}</h2>
      {p && <figure>
        <blockquote>“<Marked d={p.dish} />”<cite>{p.by}, <Out href={GR.question(p.ask.slug)}>“{p.ask.text}”</Out>에 답하면서 {eul(p.shop.name)} 두고 한 말</cite></blockquote>
        <svg className="arrow" viewBox="0 0 120 56" aria-hidden="true"><path d="M5 38C34 8 72 6 110 32M92 34l19-1-5-18" /></svg>
        <div className="well"><em>{c.day}</em><Food id={p.menu.id} size={200} eager /><strong>{c.title}</strong><small>{c.note}</small></div>
      </figure>}
      <dl>
        <div><dt>묻기</dt><dd>{board ? <>GenRank.com이 일요일마다 AI {COUNT[board.ais.length]}에게 똑같이 물어요. {board.asks.map((a, i) => <span key={a.slug}>{i > 0 && ", "}<Out href={GR.question(a.slug)}>“{a.text}”</Out></span>)}. 지금 보이는 것은 <span className="nb">{dayText(board.week)} 주에</span> 잰 답변이고, 가게 순위는 <Out href={GR.region(area)}>GenRank.com {name} 페이지</Out>에 있어요.</> : <>GenRank.com이 일요일마다 AI 여섯에게 {name} 맛집을 똑같이 물어요.</>}</dd></div>
        <div><dt>줄 긋기</dt><dd>답변을 한 문장씩 읽으며 가게마다 메뉴, 값, 쉬는 요일을 찾아요.{board && ` ${name} 답변에서는 가게 ${board.shops.length}곳의 점심 메뉴 ${found.length}개를 찾았고, ${priced}개는 값도 적혀 있었어요.`} 안 적힌 값은 지어내지 않아요.</dd></div>
        <div><dt>담기</dt><dd>저녁 메뉴, 그날 쉬는 가게, 못 먹는 재료를 빼고 종류가 겹치지 않게 다섯 칸을 채워요. 수요일에는 급식의 수다날처럼 다들 좋아하는 메뉴를 넣어요.</dd></div>
        <div><dt>늦거나 안 오면</dt><dd>답변이 비어 있으면 어디에나 있는 프랜차이즈로 식판을 먼저 채워요. GenRank.com 답이 늦거나, 오류가 나거나, 하루에 읽을 수 있는 양을 다 쓰면 짜 둔 식단을 그대로 두고 까닭과 다시 받을 시각을 식판 위에 적어요.</dd></div>
        {board && <div className="wide"><dt>근거 페이지</dt><dd><ul className="pages">{[...board.asks.map((a) => [a.kind ? `${name} ${kindOf(a.kind)?.name} 질문과 답변` : `“${a.text}” 답변`, GR.question(a.slug)]), [`${name} 가게 순위`, GR.region(area)]].map(([what, url]) => <li key={url}><a href={url} target="_blank" rel="noopener"><b>{what}</b>{url.replace("https://www.", "")}</a></li>)}</ul></dd></div>}
      </dl>
      <p className="mute small">맛이나 인기 순위가 아니라 아임헝그리가 따로 정리한 식단이에요. 값은 답변에 적힌 그대로라 가게에서 바뀌었을 수 있어요.</p>
    </section>
  );
}
