"use client";
import { Check, ChevronLeft, Plus, RotateCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { MENUS, MENU_BY_ID, type Menu } from "@/data/menus";
import { addDays, fromKey } from "@/lib/date";
import { WEIGHTS, isBlocked, pick, rank, type Scored } from "@/lib/recommend";
import { MODES, type Mode, type Place } from "@/lib/types";
import { Places, Recipe, SignalSource } from "./Eat";
import { MealDialog } from "./MealPicker";
import { DAY_NAMES, Onboarding } from "./Onboarding";
import { useStore } from "./store";
import { Food, Seg, menuIdOf } from "./ui";

const TABLE = ["bibimbap", "ramen", "sushi", "tteokbokki", "poke", "pizza", "jajangmyeon"];
export const PLACES = [["out", "외식·배달"], ["home", "집밥"]] as const;
export const MODE_NOTE: Record<Mode, string> = {
  일반: "최근 식사와 겹치지 않는 메뉴", 다이어트: "650kcal 이하", 프로틴: "단백질 30g 이상", 치팅: "600kcal 이상", 속편한: "맵지 않고 기름기 적은 메뉴",
};
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Dishes() {
  return <div className="dishes" aria-hidden="true">{TABLE.map((id, i) => <Food key={id} id={id} size={440} eager className={`d${i + 1}`} />)}</div>;
}

export function Facts({ menu }: { menu: Menu }) {
  return (
    <dl className="facts num">
      <div><dt>열량</dt><dd>{menu.kcal}<small>kcal</small></dd></div>
      <div><dt>단백질</dt><dd>{menu.protein}<small>g</small></dd></div>
      <div><dt>나트륨</dt><dd>{menu.sodium.toLocaleString("ko-KR")}<small>mg</small></dd></div>
      <div><dt>채소</dt><dd>{["없음", "적음", "보통", "많음"][menu.veg]}</dd></div>
    </dl>
  );
}

export function Home() {
  const s = useStore();
  const { profile, meals, signals, today, slot, current, setCurrent, say } = s;
  const mode = s.choice?.date === today ? s.choice.mode : profile.mode;
  const place = s.choice?.date === today ? s.choice.place : profile.place;
  const { list, relaxed } = useMemo(() => rank({ meals, profile, mode, place, signals, today: today || "2026-01-01" }), [meals, profile, mode, place, signals, today]);
  const [rolling, setRolling] = useState<{ ids: string[]; to: Scored; seen: string[] } | null>(null);
  const [intro, setIntro] = useState(false);
  const [want, setWant] = useState(false);
  const [other, setOther] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const live = current && current.date === today && current.slot === slot ? current : null;

  const show = (x: Scored, seen: string[]) => {
    const alts = list.filter((o) => o.menu.id !== x.menu.id && !seen.includes(o.menu.id));
    const mixed = [...alts.filter((o, i) => o.menu.base !== x.menu.base && alts.findIndex((p) => p.menu.base === o.menu.base) === i), ...alts];
    setCurrent({ date: today, slot, id: x.menu.id, seen: [...new Set([...seen, x.menu.id])], reasons: x.reasons, alts: [...new Set(mixed.map((o) => o.menu.id))].slice(0, 5), relaxed, mode, place, mealId: null });
    s.addRec(today, slot, x.menu.id);
  };
  const roll = (seen: string[]) => {
    if (!list.length) return say("추천할 메뉴가 없어요. 설정에서 제외한 재료를 확인해주세요");
    let used = seen, to = pick(list, used);
    if (!to) { say("모든 메뉴를 확인했어요. 처음부터 다시 추천할게요"); used = []; to = pick(list, used)!; }
    scrollTo({ top: 0, behavior: "instant" });
    if (calm()) return show(to, used);
    setRolling({ ids: [...list.filter((x) => x !== to).slice(0, 7).map((x) => x.menu.id), to.menu.id], to, seen: used });
  };
  const start = () => { if (!s.ready) return; if (profile.onboarded) roll([]); else setIntro(true); };

  // 온보딩에서 저장한 값이 반영된 다음 순간에 고른다
  useEffect(() => { if (want && profile.onboarded) { setWant(false); roll([]); } });
  // 돌림판이 안 끊기게 후보 그림을 미리 받는다
  const ahead = list.slice(0, 8).map((x) => x.menu.id).join();
  useEffect(() => { if (s.ready) for (const id of ahead.split(",")) if (id) new Image().src = `/food/${id}.svg`; }, [s.ready, ahead]);
  const landed = live?.id;
  useEffect(() => { if (landed) title.current?.focus({ preventScroll: true }); }, [landed]);

  if (rolling) return <Rolling ids={rolling.ids} onEnd={() => { show(rolling.to, rolling.seen); setRolling(null); }} />;

  const choose = (m: Mode, p: Place) => s.setChoice({ date: today, mode: m, place: p });
  if (live) {
    const menu = MENU_BY_ID.get(live.id)!;
    const saved = live.mealId ? meals.find((m) => m.id === live.mealId) : undefined;
    const eatAt = menu.recipe ? place : "out";
    return (
      <>
        <section className="result">
          <div className="plate land" key={menu.id}><Food id={menu.id} size={520} eager alt={`${menu.name} 그림`} /></div>
          <div className="tell stack" style={{ gap: 16 }}>
            <div>
              <button type="button" className="back" onClick={() => setCurrent(null)}><ChevronLeft size={22} aria-hidden />조건 변경</button>
              <h1 ref={title} tabIndex={-1}>{menu.name}</h1>
              <p className="tag">{menu.cuisine}</p>
            </div>
            <ul className="why" aria-label="추천 이유">{live.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            {live.relaxed && <p className="small" style={{ color: "var(--on-y)" }}>{live.mode} 조건에 맞는 메뉴가 부족해서 다른 메뉴도 포함했어요.</p>}
            <Facts menu={menu} />
            {saved ? (
              <div className="done"><span><Check size={22} aria-hidden />{live.slot}: {saved.name}</span>
                <span><button type="button" className="btn small" onClick={() => setOther(true)}>다른 메뉴로 변경</button><button type="button" className="btn small" onClick={() => s.removeMeal(saved.id)}>취소</button></span></div>
            ) : (
              <div className="acts">
                <button type="button" className="btn dark" onClick={() => {
                  const mealId = s.addMeal({ date: today, slot, menuId: menu.id, name: menu.name, source: "rec", mode, place });
                  setCurrent({ ...live, mealId }); say(`${slot} 기록에 추가했어요`);
                }}>이 메뉴로 결정</button>
                <button type="button" className="btn white" onClick={() => roll(live.seen)}><RotateCw size={20} aria-hidden />다시 추천</button>
              </div>
            )}
          </div>
        </section>
        <div className="sheet stack">
          <section className="block" style={{ gap: 28 }}>
            <Seg label="식사 장소" className="light" value={eatAt} onChange={(p) => choose(mode, p)} options={PLACES} disabled={(p) => p === "home" && !menu.recipe} />
            {eatAt === "out" ? <div className="two even"><Places key={menu.id} menu={menu} /><Inside /></div> : <Recipe key={menu.id} menu={menu} />}
          </section>
          {live.alts.length > 0 && <section className="block"><h2>다른 추천 메뉴</h2>
            <div className="menus">{live.alts.map((id) => { const x = list.find((o) => o.menu.id === id); const m = MENU_BY_ID.get(id)!; return x && (
              <button key={id} type="button" onClick={() => { show(x, live.seen); scrollTo({ top: 0 }); }}><Food id={id} size={220} /><strong>{m.name}</strong><span>{x.plain ? x.menu.cuisine : x.reasons[0]}</span></button>); })}</div>
          </section>}
          <p className="mute small">영양 정보는 1인분 추정치이며, 매장과 조리법에 따라 달라요.</p>
        </div>
        {other && saved && <MealDialog date={today} slot={live.slot} instead={saved.id} onClose={() => setOther(false)} />}
      </>
    );
  }

  const safe = MENUS.filter((m) => !isBlocked(m, profile)).length;
  const w = { ...WEIGHTS[mode] };
  const reasons = [
    ["최근 식사와 겹치지 않음", w.fresh, "최근 3일 메뉴와 종류(밥, 면, 국물) 비교"],
    ["영양 균형", w.balance, "이번 주 단백질, 채소, 나트륨"],
    ["AI 언급", w.ai, signals.total ? `전국 외식 질문에 답한 AI ${signals.total}개 가운데 몇 개가 말했는지` : "답변을 받는 중이라 나머지 기준으로 계산해요"],
    ["내 취향", w.taste, "자주 먹은 메뉴와 종류"],
    [`${mode} 모드`, w.mode, MODE_NOTE[mode]],
  ] as const;
  return (
    <>
      <section className="hero">
        <div className="say"><h1>오늘 {slot}<br />뭐 먹지?</h1></div>
        <Dishes />
        <div className="controls">
          <Seg label="모드" className="modes" value={mode} onChange={(m) => choose(m, place)} options={MODES.map((m) => [m, m] as const)} />
          <Seg label="식사 장소" value={place} onChange={(p) => choose(mode, p)} options={PLACES} />
          <button type="button" className="go" onClick={start}>메뉴 뽑기</button>
          <p className="hint">{profile.allergies.length ? <>{profile.allergies.join(", ")} 제외 중 <Link href="/settings">변경</Link></> : MODE_NOTE[mode]}</p>
        </div>
      </section>
      <div className="sheet stack">
        <Recent />
        <section className="block">
          <div className="between"><div><h2>추천 후보 {list.length}개</h2>
            <p className="mute">{list.length === MENUS.length ? "알레르기와 최근 식사를 입력하면 후보에서 제외돼요." : [safe < MENUS.length && `알레르기·못 먹는 음식 ${MENUS.length - safe}개 제외`, `${mode} 모드`, place === "home" && "조리법 있음"].filter(Boolean).join(" · ")}</p></div>
            <Link className="btn small" href="/menu">전체 메뉴</Link></div>
          <div className="rail menus" tabIndex={0} role="region" aria-label="후보 메뉴">{list.slice(0, 14).map((x) => (
            <button key={x.menu.id} type="button" onClick={() => { show(x, []); scrollTo({ top: 0 }); }}><Food id={x.menu.id} size={158} /><strong>{x.menu.name}</strong><span>{x.plain ? x.menu.cuisine : x.reasons[0]}</span></button>))}</div>
          {!list.length && <div className="empty"><Food id={null} size={128} /><p>조건에 맞는 메뉴가 없어요.</p><Link className="btn dark" href="/settings">제외한 재료 확인</Link></div>}
        </section>
        <section className="block" style={{ gap: 28 }}>
          <div><h2>{mode} 모드 추천 기준</h2><p className="mute">100점 만점으로 계산해 점수가 높은 메뉴를 추천해요.</p></div>
          <div className="weights">{reasons.filter(([, v]) => v > 0).map(([name, v, why]) => (
            <div className="meter" key={name}><div><span>{name}</span><span className="num">{v}점</span></div><i><b style={{ width: `${v}%` }} /></i><small>{why}</small></div>))}</div>
          <SignalSource />
          <p><Link className="btn small" href="/about">추천 방식 자세히</Link></p>
        </section>
      </div>
      {intro && <Onboarding onClose={() => setIntro(false)} onDone={() => { setIntro(false); setWant(true); }} />}
    </>
  );
}

function Rolling({ ids, onEnd }: { ids: string[]; onEnd: () => void }) {
  const [i, setI] = useState(0);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    // 처음엔 빠르게, 끝으로 갈수록 천천히
    const waits = [70, 70, 70, 80, 90, 110, 140, 180, 230, 300];
    let n = 0, t: ReturnType<typeof setTimeout>;
    const next = () => { if (n >= waits.length) return end.current(); setI(n + 1); t = setTimeout(next, waits[n++]); };
    t = setTimeout(next, 60);
    return () => clearTimeout(t);
  }, []);
  // 마지막 칸이 정답이 되도록 뒤에서부터 센다
  const at = (((ids.length - 1 - (10 - i)) % ids.length) + ids.length) % ids.length;
  return (
    <section className="result rolling">
      <p className="sr" role="status">메뉴 추천 중</p>
      <div className="plate roll" aria-hidden="true">{ids.map((id, k) => <Food key={id} id={id} size={520} eager className={k === at ? "on" : ""} />)}</div>
      <div className="tell" aria-hidden="true"><p className="back" style={{ margin: 0 }}>추천 중</p><h1>{MENU_BY_ID.get(ids[at])!.name}</h1></div>
    </section>
  );
}

/** 어제, 그제, 그끄제 먹은 것 */
function Recent() {
  const { meals, today, ready } = useStore();
  const [add, setAdd] = useState<string | null>(null);
  if (!ready || !today) return <section className="block" style={{ minHeight: 210 }}><h2>최근 식사</h2></section>;
  return (
    <section className="block">
      <div><h2>최근 식사</h2><p className="mute">입력하면 비슷한 메뉴는 덜 추천해요.</p></div>
      <ul className="days">{[1, 2, 3].map((n) => {
        const date = addDays(today, -n), d = fromKey(date), day = meals.filter((m) => m.date === date);
        return <li className="day" key={n}><b>{DAY_NAMES[n]}<small>{d.getMonth() + 1}/{d.getDate()}</small></b>
          <ul>{day.length ? day.slice(0, 3).map((m) => <li key={m.id}><Food id={menuIdOf(m)} size={64} />{m.name}</li>) : <li className="mute">기록 없음</li>}</ul>
          <button type="button" className="icon" aria-label={`${DAY_NAMES[n]} 식사 추가`} onClick={() => setAdd(date)}><Plus /></button></li>;
      })}</ul>
      {add && <MealDialog date={add} onClose={() => setAdd(null)} />}
    </section>
  );
}

/** 데스크톱 오른쪽 칸: 조리법이 있으면 미리보기 */
function Inside() {
  const { current, profile } = useStore();
  const m = MENU_BY_ID.get(current?.id ?? "");
  if (!m) return null;
  return (
    <div className="block" style={{ marginTop: 0 }}>
      <h2>주요 재료</h2>
      <ul className="tags">{m.ingredients.map((i) => <li key={i.name}>{i.name}</li>)}</ul>
      <p className="mute small">{m.recipe ? `조리 시간 약 ${m.recipe.minutes}분. 위에서 ‘집밥’을 누르면 조리법을 볼 수 있어요.` : "조리법은 제공하지 않는 메뉴예요."}{profile.dislikes.length > 0 && ` 못 먹는 음식(${profile.dislikes.join(", ")})은 재료 이름으로만 확인해요.`}</p>
    </div>
  );
}
