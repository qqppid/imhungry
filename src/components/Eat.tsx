"use client";
import { ArrowUpRight, Info } from "lucide-react";
import { useState } from "react";
import type { Menu } from "@/data/menus";
import { useStore } from "./store";

const kakao = (q: string) => `https://map.kakao.com/link/search/${encodeURIComponent(q)}`;
const naver = (q: string) => `https://map.naver.com/p/search/${encodeURIComponent(q)}`;

/** 사먹기: 동네와 메뉴 이름으로 지도 검색을 연다 */
export function Places({ menu }: { menu: Menu }) {
  const { profile, updateProfile, signals } = useStore();
  const [area, setArea] = useState<string | null>(null);
  const value = area ?? profile.area, spot = value.trim();
  const commit = () => { if (area !== null && spot !== profile.area) updateProfile({ area: spot }); };
  const q = [spot, menu.name].filter(Boolean).join(" ");
  const places = signals.places[menu.id] ?? [];
  return (
    <div className="block">
      <h2>근처에서 먹기</h2>
      <div className="field"><label htmlFor="area">어느 동네야?</label>
        <input id="area" className="input" value={value} maxLength={30} placeholder="예: 역삼동, 홍대입구역" onChange={(e) => setArea(e.target.value)} onBlur={commit} enterKeyHint="done" /></div>
      <div className="maps">
        <a className="btn" href={kakao(q)} target="_blank" rel="noopener" onClick={commit}>카카오맵에서 찾기<ArrowUpRight size={20} aria-hidden /></a>
        <a className="btn" href={naver(q)} target="_blank" rel="noopener" onClick={commit}>네이버지도에서 찾기<ArrowUpRight size={20} aria-hidden /></a>
      </div>
      <p className="mute small">“{q}” 검색 결과로 연결돼.</p>
      {places.length > 0 && <>
        <h3>AI들이 많이 말한 곳</h3>
        <ul className="chips">{places.map((b) => <li key={b.name}><a className="chip" href={kakao([spot, b.name].filter(Boolean).join(" "))} target="_blank" rel="noopener">{b.name}<span className="mute">AI {b.count}개</span><ArrowUpRight size={16} aria-hidden /></a></li>)}</ul>
        <p className="mute small">{signals.week} 주에 AI {signals.total}개에게 물은 답을 셌어. 전국 기준이라 네 동네에 있는지는 지도에서 확인해줘. <a href="https://www.genrank.com" target="_blank" rel="noopener">Source: GenRank.com</a></p>
      </>}
      {menu.allergens.length > 0 && <p className="note"><Info size={20} aria-hidden /><span>보통 <b>{menu.allergens.join(", ")}</b> 성분이 들어가. 가게마다 재료가 다르니 알레르기가 있으면 주문 전에 물어봐.</span></p>}
    </div>
  );
}

/** 집에서: 재료 체크와 조리 순서 */
export function Recipe({ menu }: { menu: Menu }) {
  if (!menu.recipe) return (
    <div className="block"><h2>집에서 하기엔 어려워</h2><p className="mute">장비나 시간이 많이 드는 메뉴라 조리법을 넣지 않았어. 사먹는 걸 추천해.</p></div>
  );
  return (
    <div className="two">
      <div className="block">
        <h2>재료 1인분</h2>
        <ul className="ings">{menu.ingredients.map((i) => <li key={i.name}><label><input type="checkbox" /><span>{i.name}</span><span>{i.amount}</span></label></li>)}</ul>
      </div>
      <div className="block">
        <h2>{menu.recipe.minutes}분 조리법</h2>
        <ol className="steps">{menu.recipe.steps.map((s) => <li key={s}><span>{s}</span></li>)}</ol>
        {menu.allergens.length > 0 && <p className="note"><Info size={20} aria-hidden /><span>보통 <b>{menu.allergens.join(", ")}</b> 성분이 들어가. 소스와 가공 재료는 포장지 표시를 꼭 확인해.</span></p>}
        <p className="mute small">조리법은 AI 도구로 초안을 썼어. 고기, 해산물, 달걀은 속까지 완전히 익혀 먹어.</p>
      </div>
    </div>
  );
}
