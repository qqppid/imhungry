"use client";
import { ArrowUpRight, Info } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Menu } from "@/data/menus";
import { areaName } from "@/lib/areas";
import { GR, dayText } from "@/lib/plan";
import { PriceRows, type Row } from "./Prices";
import { useStore } from "./store";
import { TownDialog } from "./Town";

export const kakao = (q: string) => `https://map.kakao.com/link/search/${encodeURIComponent(q)}`;
export const naver = (q: string) => `https://map.naver.com/p/search/${encodeURIComponent(q)}`;

/** 메뉴마다 몇 개의 AI가 말했는지. 뽑기 점수와 전체 메뉴에 쓰는 값의 출처 */
export function SignalSource() {
  const { signals } = useStore();
  if (!signals.week) return null;
  return <p className="src">AI 언급 수는 아임헝그리가 답변에서 직접 센 값이에요. 출처 GenRank.com <a href={GR.category("places-dining")} target="_blank" rel="noopener">식당</a> · <a href={GR.category("services-restaurant-brands")} target="_blank" rel="noopener">외식 프랜차이즈</a> 카테고리 · {dayText(signals.week)} 주 측정</p>;
}

/** 고른 동네에 이 메뉴를 파는 가게가 있으면 값과 함께 보여 준다 */
function Near({ menu, town, onTown }: { menu: Menu; town: string; onTown: () => void }) {
  const [got, setGot] = useState<{ week: string | null; rows: Row[] } | "asking" | "failed">("asking"), [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true; setGot("asking");
    fetch(`/api/near/${town}/${menu.id}`).then((r) => (r.ok ? r.json() : Promise.reject(r))).then((x) => live && setGot(x), () => live && setGot("failed"));
    return () => { live = false; };
  }, [town, menu.id, turn]);
  const name = areaName(town);
  return (
    <div className="block" style={{ gap: 12 }} aria-live="polite">
      <div className="between"><h3>{name}에서 {menu.name} 파는 곳</h3><button type="button" className="btn small" onClick={onTown}>동네 바꾸기</button></div>
      {got === "asking" ? <p className="mute">{name} 답변에서 찾고 있어요.</p>
        : got === "failed" ? <p className="mute">가게를 불러오지 못했어요. <button type="button" className="btn small" onClick={() => setTurn(turn + 1)}>다시 찾기</button></p>
        : got.rows.length ? <PriceRows rows={got.rows} />
        : <p className="mute">{got.week ? `이번 ${name} 답변에는 나오지 않았어요. 지도에서 찾아 보세요.` : `${name} 답변을 아직 받지 못했어요. 지도에서 찾아 보세요.`} <Link href={`/menu/${menu.id}`}>다른 동네 값 보기</Link></p>}
    </div>
  );
}

/** 외식·배달: 동네 가게와 지도 검색 */
export function Places({ menu }: { menu: Menu }) {
  const { profile, updateProfile, signals, town } = useStore();
  const [area, setArea] = useState<string | null>(null), [choosing, setChoosing] = useState(false);
  const value = area ?? (profile.area || (town ? areaName(town) : "")), spot = value.trim();
  const commit = () => { if (area !== null && spot !== profile.area) updateProfile({ area: spot }); };
  const q = [spot, menu.name].filter(Boolean).join(" ");
  const places = signals.places[menu.id] ?? [], ask = signals.asks[menu.id];
  return (
    <div className="block">
      <h2>식당 찾기</h2>
      {town ? <Near menu={menu} town={town} onTown={() => setChoosing(true)} /> : <button type="button" className="btn wide" onClick={() => setChoosing(true)}>동네를 골라 {menu.name} 파는 가게와 값 보기</button>}
      {choosing && <TownDialog stay now={town} onClose={() => setChoosing(false)} />}
      <div className="field"><label htmlFor="area">지도에서 찾을 동네</label>
        <input id="area" className="input" value={value} maxLength={30} placeholder="예: 역삼동, 홍대입구역" onChange={(e) => setArea(e.target.value)} onBlur={commit} enterKeyHint="done" /></div>
      <div className="maps">
        <a className="btn" href={kakao(q)} target="_blank" rel="noopener" onClick={commit}>카카오맵<ArrowUpRight size={20} aria-hidden /></a>
        <a className="btn" href={naver(q)} target="_blank" rel="noopener" onClick={commit}>네이버지도<ArrowUpRight size={20} aria-hidden /></a>
      </div>
      <p className="mute small">지도에서 “{q}” 검색 결과를 열어요.</p>
      {places.length > 0 && <>
        <h3>AI가 많이 말한 {menu.name} 프랜차이즈</h3>
        <ul className="chips">{places.map((b) => <li key={b.name}><a className="chip" href={kakao([spot, b.name].filter(Boolean).join(" "))} target="_blank" rel="noopener">{b.name}<span className="mute">AI {b.count}개</span><ArrowUpRight size={16} aria-hidden /></a></li>)}</ul>
        <p className="src">전국 답변이라 가까운 지점은 지도에서 확인하세요. 출처 GenRank.com {ask ? <a href={GR.question({ slug: ask.slug, kind: null })} target="_blank" rel="noopener">“{ask.text}” 질문</a> : <a href={GR.category("services-restaurant-brands")} target="_blank" rel="noopener">외식 프랜차이즈 카테고리</a>}{signals.week && ` · ${dayText(signals.week)} 주 측정`}</p>
      </>}
      {menu.allergens.length > 0 && <p className="note"><Info size={20} aria-hidden /><span>알레르기 유발 재료: <b>{menu.allergens.join(", ")}</b><br />매장마다 다를 수 있으니 주문 전에 확인하세요.</span></p>}
    </div>
  );
}

/** 집밥: 재료 체크와 조리 순서 */
export function Recipe({ menu }: { menu: Menu }) {
  if (!menu.recipe) return (
    <div className="block"><h2>조리법이 없는 메뉴예요</h2><p className="mute">집에서 만들기 어려운 메뉴라 조리법을 제공하지 않아요.</p></div>
  );
  return (
    <div className="two">
      <div className="block">
        <h2>재료 (1인분)</h2>
        <ul className="ings">{menu.ingredients.map((i) => <li key={i.name}><label><input type="checkbox" /><span>{i.name}</span><span>{i.amount}</span></label></li>)}</ul>
      </div>
      <div className="block">
        <h2>조리법 <small className="mute">약 {menu.recipe.minutes}분</small></h2>
        <ol className="steps">{menu.recipe.steps.map((s) => <li key={s}><span>{s}</span></li>)}</ol>
        {menu.allergens.length > 0 && <p className="note"><Info size={20} aria-hidden /><span>알레르기 유발 재료: <b>{menu.allergens.join(", ")}</b><br />소스와 가공 재료는 포장지 표시를 확인하세요.</span></p>}
        <p className="mute small">조리법 초안은 AI 도구로 작성했어요. 고기, 해산물, 달걀은 완전히 익혀 드세요.</p>
      </div>
    </div>
  );
}
