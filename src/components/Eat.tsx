"use client";
import { ArrowUpRight, Info } from "lucide-react";
import { useState } from "react";
import type { Menu } from "@/data/menus";
import { useStore } from "./store";

const kakao = (q: string) => `https://map.kakao.com/link/search/${encodeURIComponent(q)}`;
const naver = (q: string) => `https://map.naver.com/p/search/${encodeURIComponent(q)}`;

/** 외식·배달: 동네와 메뉴 이름으로 지도 검색을 연다 */
export function Places({ menu }: { menu: Menu }) {
  const { profile, updateProfile, signals } = useStore();
  const [area, setArea] = useState<string | null>(null);
  const value = area ?? profile.area, spot = value.trim();
  const commit = () => { if (area !== null && spot !== profile.area) updateProfile({ area: spot }); };
  const q = [spot, menu.name].filter(Boolean).join(" ");
  const places = signals.places[menu.id] ?? [];
  return (
    <div className="block">
      <h2>식당 찾기</h2>
      <div className="field"><label htmlFor="area">동네</label>
        <input id="area" className="input" value={value} maxLength={30} placeholder="예: 역삼동, 홍대입구역" onChange={(e) => setArea(e.target.value)} onBlur={commit} enterKeyHint="done" /></div>
      <div className="maps">
        <a className="btn" href={kakao(q)} target="_blank" rel="noopener" onClick={commit}>카카오맵<ArrowUpRight size={20} aria-hidden /></a>
        <a className="btn" href={naver(q)} target="_blank" rel="noopener" onClick={commit}>네이버지도<ArrowUpRight size={20} aria-hidden /></a>
      </div>
      <p className="mute small">지도에서 “{q}”를 검색해요.</p>
      {places.length > 0 && <>
        <h3>AI가 많이 언급한 곳</h3>
        <ul className="chips">{places.map((b) => <li key={b.name}><a className="chip" href={kakao([spot, b.name].filter(Boolean).join(" "))} target="_blank" rel="noopener">{b.name}<span className="mute">AI {b.count}개</span><ArrowUpRight size={16} aria-hidden /></a></li>)}</ul>
        <p className="mute small">{signals.week} 주 AI {signals.total}개 답변 집계. 전국 기준이라 가까운 지점은 지도에서 확인하세요. <a href="https://www.genrank.com" target="_blank" rel="noopener">Source: GenRank.com</a></p>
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
