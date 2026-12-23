"use client";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Ref } from "react";
import { allergyText } from "@/data/dishes";
import { areaName, kindOf } from "@/lib/areas";
import { tie } from "@/lib/ko";
import { dateText, each, won, type Cell } from "@/lib/plan";
import { kakao, naver } from "./Eat";
import { Marked } from "./Quote";
import { Source } from "./Tray";

/** 고른 요일의 식권: 어느 가게의 무엇을 얼마에, 누가 뭐라고 했는지, 이제 무엇을 할지 */
export function Slip({ ref, area, cell, days, today, ate, over, usual, onDay, onSwap, onAte, onUndo, onWant }: { ref?: Ref<HTMLElement>; area: string; cell: Cell; /** 이 식판의 닷새 */ days: string[]; today: string; ate: boolean; over: boolean; /** 이 메뉴의 [중간값, 셈한 값의 수] */ usual?: [number, number]; onDay: (date: string) => void; onSwap: () => void; onAte: () => void; onUndo: () => void; onWant: () => void }) {
  const p = cell.pick, town = areaName(area), at = days.indexOf(cell.date);
  const one = p && each(p.dish), gap = usual && one ? usual[0] - one : 0;
  const what = p?.shop.name ?? cell.menu?.name ?? "점심", q = what.includes(town) ? what : `${town} ${what}`;
  return (
    <article className="slip" aria-live="polite" ref={ref}><div>
      {ate && <b className="stamp" key={cell.date} aria-hidden="true">완식</b>}
      <header><b>식권</b><div className="turn">
        <button type="button" aria-label="앞날 식권" disabled={at < 1} onClick={() => onDay(days[at - 1])}><ChevronLeft size={22} aria-hidden /></button>
        <span>{dateText(cell.date)} 점심</span>
        <button type="button" aria-label="다음 날 식권" disabled={at === days.length - 1} onClick={() => onDay(days[at + 1])}><ChevronRight size={22} aria-hidden /></button>
      </div></header>
      <div className="cost"><h2>{cell.title}</h2>{p && <b className="num">{cell.note}</b>}</div>
      {p ? <>
        <p className="where">{p.shop.name}<span> {p.area !== area ? "전국 프랜차이즈" : p.ask.kind && kindOf(p.ask.kind)?.name}{p.dish.fresh && " · 이번 주에 새로 나온 메뉴"}{over && " · 고른 한 끼 값보다 비싸요"}</span></p>
        <blockquote>“<Marked d={p.dish} />”<cite>{p.by}{p.ais.length > 1 && ` 외 ${p.ais.length - 1}개도 이 메뉴를 말했어요`}</cite></blockquote>
        {usual && one && <p className="vs"><Link href={`/menu/${p.menu.id}`} prefetch={false}>{p.menu.name} 중간값 {won(usual[0])}</Link>{usual[1] > 0 && `(${usual[1]}곳)`}{gap ? <>보다 <b className="nb">{won(Math.abs(gap))} {gap > 0 ? "싸요" : "비싸요"}</b></> : <>과 <b>같아요</b></>}</p>}
        <div className="acts3">
          <a className="btn dark" href={kakao(q)} target="_blank" rel="noopener">지도 보기</a>
          <button type="button" className="btn" onClick={onSwap}>바꾸기</button>
          {ate ? <button type="button" className="btn" onClick={onUndo} aria-label="먹었어요 취소"><Check size={19} aria-hidden />기록됨</button>
            : <button type="button" className="btn" disabled={cell.date > today} onClick={onAte}>먹었어요</button>}
        </div>
        <Source area={p.area} ask={p.ask} shop={p.shop} />
        <p className="src">{p.allergens.length > 0 && <>알레르기 {tie(allergyText(p.allergens))}<br /></>}값과 여는 시간은 바뀔 수 있어요. <a href={naver(q)} target="_blank" rel="noopener">네이버지도</a>에서도 확인해 보세요.</p>
      </> : cell.off ? <>
        <p className="where">{cell.off}<span> 쉬는 날이라 집에서 먹는 메뉴를 넣었어요</span></p>
        {cell.menu && <div className="acts3 one"><Link className="btn dark" href={`/menu/${cell.menu.id}`}>{cell.menu.name} 조리법{cell.menu.recipe && ` (${cell.menu.recipe.minutes}분)`}</Link></div>}
      </> : cell.menu ? <>
        <p className="where"><span>{town} 답변이 들어오면 가게와 값을 붙여 드려요.</span></p>
        <div className="acts3 one"><a className="btn dark" href={kakao(q)} target="_blank" rel="noopener">지도에서 {q} 찾기</a></div>
      </> : <>
        <p className="where"><span>고른 조건에 맞는 {town} 메뉴가 없어요. 한 끼 값을 올리거나 못 먹는 것을 줄여 보세요.</span></p>
        <div className="acts3 one"><button type="button" className="btn dark" onClick={onWant}>못 먹는 것 바꾸기</button></div>
      </>}
    </div></article>
  );
}
