import type { Metadata } from "next";
import Link from "next/link";
import { AREAS, AREA_BY_SLUG, areaName, kindOf } from "@/lib/areas";
import { GR, costText, dayText, lunches, seoulToday, weekText } from "@/lib/plan";
import { loadArea, plainWeek } from "@/lib/server/weeks";
import { pageMeta } from "@/lib/site";
import { PriceRows, rowsOf } from "./Prices";
import { Source } from "./Tray";
import { Week } from "./Week";

export async function areaMeta(area: string): Promise<Metadata> {
  const { cells } = await plainWeek(area), name = areaName(area);
  const menu = cells.map((c) => `${c.day} ${c.off ? `${c.off} 쉼` : `${c.title}${c.pick ? `(${[c.pick.shop.name, costText(c.pick)].filter(Boolean).join(" ")})` : ""}`}`).join(", ");
  const title = `${name} 점심 식단표 ${weekText(cells)}`;
  return pageMeta(`/area/${area}`, title, `구내식당 없는 회사의 ${name} 점심. ${menu}.`, { image: null });
}

export async function AreaView({ area }: { area: string }) {
  const { board, brands } = await loadArea(area), name = areaName(area), near = AREAS.filter((a) => a.group === AREA_BY_SLUG.get(area)!.group && a.slug !== area);
  const cands = lunches([board]), priced = cands.filter((c) => c.dish.price).length;
  return (
    <Week key={area} area={area} board={board} brands={brands} today={seoulToday()}>
      {board && (
        <section className="block" style={{ gap: 30 }}>
          <div><h2>{name} 가게와 값</h2><p className="mute">AI 답변에 적힌 메뉴와 값이에요. 누르면 가게마다 어떤 답변이었는지 볼 수 있어요.</p></div>
          <div className="boards">{board.asks.map((ask, i) => {
            const rows = rowsOf(board, i), k = ask.kind && kindOf(ask.kind);
            return k && rows.length > 0 && (
              <div className="block" style={{ gap: 12 }} key={ask.slug}>
                <h3 className="head">{k.name}</h3>
                <PriceRows rows={rows.slice(0, 5)} />
                <p><Link className="btn small" href={`/area/${area}/${k.key}`} prefetch={false}>{name} {k.name} {rows.length}개 모두 보기</Link></p>
                <Source area={area} ask={ask} />
              </div>);
          })}</div>
        </section>
      )}
      <section className="block">
        <h2>이렇게 짰어요</h2>
        <ol className="steps">
          <li><span>{board ? <>GenRank.com이 AI {board.ais.length}개에 물은 질문 {board.asks.length}개의 답변을 읽었어요. {board.asks.map((a, i) => <span key={a.slug}>{i > 0 && ", "}<a href={GR.question(a)} target="_blank" rel="noopener">{a.text}</a></span>)} ({dayText(board.week)} 주 측정)</> : <>매주 GenRank.com이 AI 여섯에 묻는 {name} 맛집 질문의 답변을 읽어요.</>}</span></li>
          <li><span>{board ? <>답변 속 가게 {board.shops.length}곳에서 점심 메뉴 {cands.length}개를 찾았고, {priced}개는 값도 적혀 있었어요.</> : <>답변 문장 속에서 가게마다 메뉴와 값, 여는 시간을 찾아요.</>}</span></li>
          <li><span>저녁에만 하는 메뉴, 그날 점심에 쉬는 가게, 못 먹는 재료가 든 메뉴를 빼고 종류가 겹치지 않게 다섯 개를 골라요. 수요일은 다들 좋아하는 메뉴를 넣어요. 급식의 수다날(수요일은 다 먹는 날)처럼요.</span></li>
        </ol>
        <p className="mute small">맛이나 인기 순위가 아니라 아임헝그리가 따로 정리한 식단이에요. 값은 답변에 적힌 그대로라 가게에서 바뀌었을 수 있어요.</p>
      </section>
      <section className="block">
        <h2>가까운 동네 식단표</h2>
        <div className="chips">{near.slice(0, 14).map((a) => <Link key={a.slug} className="chip" href={`/area/${a.slug}`} prefetch={false}>{a.name}</Link>)}<Link className="chip dark" href="/towns">동네 {AREAS.length}곳 모두 보기</Link></div>
      </section>
    </Week>
  );
}
