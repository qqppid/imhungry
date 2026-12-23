import Link from "next/link";
import type { ReactNode } from "react";
import { menuName } from "@/data/menus";
import { SURVEY, surveyOf } from "@/data/survey";
import { areaName, kindOf } from "@/lib/areas";
import type { Ask, Board } from "@/lib/board";
import { COUNT, eun, ida } from "@/lib/ko";
import { standing, type News as Facts } from "@/lib/news";
import { nearFood } from "@/lib/pay";
import { GR, dayText, priceText, won } from "@/lib/plan";
import { Bowls } from "./Bowls";
import { askOf, shopPath } from "./Prices";
import { Food, Out } from "./ui";

const Ref = ({ ask }: { ask: Pick<Ask, "slug" | "week" | "kind"> }) => <Out href={GR.question(ask.slug)}>GenRank {kindOf(ask.kind ?? "")?.name ?? ""} 질문</Out>;
/** 적은 가게가 나온 질문을 겹치지 않게 모두 잇는다 */
const Refs = ({ asks }: { asks: Ask[] }) => <>출처 {asks.filter((a, i) => asks.indexOf(a) === i).map((a, i) => <span key={a.slug}>{i > 0 && ", "}<Out href={GR.question(a.slug)}>{i === 0 && "GenRank.com "}{a.kind ? kindOf(a.kind)?.name : "맛집"}</Out></span>)} 질문</>;
const Shop = ({ slug, children }: { slug: string; children: ReactNode }) => <Link href={shopPath(slug)} prefetch={false}>{children}</Link>;

/** 가정통신문처럼 한 장에 모은 동네 소식. 다른 동네, 지난주와 견줘야 나오는 것만 적고 문장마다 근거를 잇는다. */
export function News({ area, board, facts }: { area: string; board: Board; facts: Facts }) {
  const name = areaName(area), { price, sign, agree, cheap, change, nation } = facts, here = price.at >= 0 ? price.list[price.at] : null, rank = here && standing(price.list, price.at), week = `${dayText(board.week)} 주`;
  const askAt = (i: number) => board.asks[i];
  const survey = surveyOf(area), near = here && survey ? nearFood(here.mid, survey) : null;
  const asks = <Refs asks={board.asks} />;
  const when = <>{"\u00a0· "}<span className="nb">{week} 측정</span></>; // 가운뎃점이 줄 앞에 오지 않게 앞말에 붙인다
  return (
    <section className="news" id="news" aria-label={`${name} 점심 소식`}>
      <header><span>{week} 답변</span><h2>{name} 점심 소식</h2><span>동네 {price.list.length || 1}곳과 견줌</span></header>
      <div className="cols">
        <article className="big">
          {here ? <>
            <h3><span>한 끼 {won(here.mid)}.</span> <span>{rank!.head.replace(" 번째", "\u00a0번째")}</span></h3>
            <p>{name} 답변에 적힌 점심값 {here.n}개를 줄 세웠을 때 한가운데 값이에요.{near && <> 국가가 조사한 {survey!.place} {near.name} 평균(<span className="num">{won(near.won)}</span>){near.gap ? `보다 ${won(Math.abs(near.gap))} ${near.gap > 0 ? "비싸요" : "싸요"}` : "과 비슷해요"}.</>} {!rank!.down ? "더 싼 동네는 없어요." : !rank!.up ? "더 비싼 동네는 없어요." : `더 싼 동네가 ${rank!.down}곳, 더 비싼 동네가 ${rank!.up}곳이에요.`}{!cheap.length && <> 가장 싼 것은 <Shop slug={here.low.shop}>{here.low.name}</Shop>의 {here.low.dish} {priceText(here.low)}이에요.</>}</p>
          </> : price.list.length > 0 && <>
            <h3>다른 동네는 한 끼 {won(price.list[0].mid)}부터 {won(price.list.at(-1)!.mid)}까지</h3>
            <p>{eun(name)} 값이 적힌 점심이 다섯 개가 안 돼서 한 끼 값을 셈하지 않았어요.</p>
          </>}
          {price.list.length > 0 && <><Bowls list={price.list.map((p) => ({ key: p.area, name: areaName(p.area), price: p.mid }))} mine={area} what="동네" counter="곳" />
            <p className="src">{asks}{when}{near && <>{"\u00a0· "}<span className="nb"><Out href={SURVEY.url}>참가격 외식비</Out> {SURVEY.month}</span></>}</p>
            <p><Link className="btn small" href="/towns">동네끼리 견줘 보기</Link></p></>}
        </article>
        {change && (change.moved.length > 0 || change.shops.length > 0) && <article>
          <h3>지난주와 달라진 것</h3>
          <ul className="moved">{change.moved.slice(0, 3).map((m) => <li key={m.dish.id}><Shop slug={m.shop.slug}>{m.shop.name}</Shop> {m.dish.name} <span className="nb num">{won(m.from)} → <b>{won(m.to)}</b></span></li>)}
            {change.shops.length > 0 && <li>새로 나온 가게 {change.shops.length}곳. {change.shops.slice(0, 3).map((s, i) => <span key={s.slug}>{i > 0 && ", "}<Shop slug={s.slug}>{s.name}</Shop></span>)}</li>}</ul>
          <p className="src">{asks}{"\u00a0· "}<span className="nb">{dayText(change.week)} 주와</span> <span className="nb">{week} 측정</span></p>
        </article>}
        {sign && <article className="with">
          <Food id={sign.menu} size={150} eager />
          <div><h3>유독 {menuName(sign.menu)}</h3>
            <p>가게 {sign.shops}곳에서 나왔어요. 가게 수로 견주면 다른 동네의 {sign.times}배예요. <Link href={`/menu/${sign.menu}`} prefetch={false}>{menuName(sign.menu)} 값 보기</Link></p>
            <p className="src"><Shop slug={sign.ref.shop}>{sign.ref.name}</Shop> 등 · <Ref ask={askOf(sign.ref)} />{when}</p></div>
        </article>}
        {agree && <article>
          <h3>AI {COUNT[agree.n]}{agree.n >= board.ais.length ? "이 모두" : "이"} 말한 {agree.shops.length > 1 ? `가게 ${agree.shops.length}곳` : agree.shops[0].name}</h3>
          <p>{agree.shops.length > 1 && <>{agree.shops.slice(0, 3).map((s, i) => <span key={s.slug}>{i > 0 && ", "}<Shop slug={s.slug}>{s.name}</Shop></span>)}{agree.shops.length > 3 ? " 등이에요" : ida(agree.shops.at(-1)!.name).slice(agree.shops.at(-1)!.name.length)}. </>}{name}에서 이보다 많이 겹친 가게는 없어요. 가게 {agree.total}곳 가운데 {agree.one}곳은 AI 하나만 말했어요.</p>
          <p className="src">{agree.shops.length === 1 && <><Shop slug={agree.shops[0].slug}>문장 보기</Shop> · </>}<Refs asks={agree.shops.slice(0, 3).map((s) => askAt(s.ask))} />{when} · 맛 순위가 아니에요</p>
        </article>}
        <article>
          {cheap.length > 0 ? <>
            <h3>만 원으로 되는 점심 {cheap.length}곳</h3>
            <ul className="moved">{cheap.slice(0, 3).map((c) => <li key={c.id}><Shop slug={c.shop.slug}>{c.shop.name}</Shop> {c.dish.name} <b className="nb num">{priceText(c.dish)}</b></li>)}</ul>
          </> : <><h3>만 원 아래 점심은 없었어요</h3><p>값이 적힌 {name} 메뉴 가운데 한 사람이 만 원으로 먹을 것은 찾지 못했어요. <Link href="/towns#ten">다른 동네의 만 원 점심</Link></p></>}
          <p className="src">{cheap.length ? <Refs asks={cheap.slice(0, 3).map((c) => askAt(c.shop.ask))} /> : asks}{when}</p>
        </article>
      </div>
      {nation.length > 0 && <div className="nation"><h3>전국 소식</h3><ul>{nation.map((h) => <li key={h.to}><Link href={h.to} prefetch={false}>{h.text}</Link></li>)}</ul></div>}
    </section>
  );
}
