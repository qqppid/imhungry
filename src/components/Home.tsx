"use client";
import { Check, ChevronLeft, Plus, RotateCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { MENUS, MENU_BY_ID, type Menu } from "@/data/menus";
import { addDays, fromKey } from "@/lib/date";
import { WEIGHTS, isBlocked, pick, rank, type Scored } from "@/lib/recommend";
import { MODES, type Mode, type Place } from "@/lib/types";
import { Places, Recipe } from "./Eat";
import { MealDialog } from "./MealPicker";
import { DAY_NAMES, Onboarding } from "./Onboarding";
import { useStore } from "./store";
import { Food, Seg, menuIdOf } from "./ui";

const TABLE = ["bibimbap", "ramen", "sushi", "tteokbokki", "poke", "pizza", "jajangmyeon"];
export const PLACES = [["out", "사먹기"], ["home", "집에서"]] as const;
export const MODE_NOTE: Record<Mode, string> = {
  일반: "겹치지 않고 골고루", 다이어트: "650kcal 이하로 가볍게", 프로틴: "단백질 30g 이상", 치팅: "오늘은 맛이 먼저", 속편한: "안 맵고 안 기름지게",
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
      <div><dt>채소</dt><dd>{["거의 없음", "조금", "넉넉", "듬뿍"][menu.veg]}</dd></div>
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
    if (!list.length) return say("남는 메뉴가 없어. 설정에서 못 먹는 재료를 확인해줘");
    let used = seen, to = pick(list, used);
    if (!to) { say("한 바퀴 다 돌았어. 처음부터 다시 보여줄게"); used = []; to = pick(list, used)!; }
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
              <button type="button" className="back" onClick={() => setCurrent(null)}><ChevronLeft size={22} aria-hidden />조건 바꾸기</button>
              <h1 ref={title} tabIndex={-1}>{menu.name}</h1>
              <p className="tag">{menu.line}</p>
            </div>
            <ul className="why" aria-label="고른 이유">{live.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            {live.relaxed && <p className="small" style={{ color: "var(--on-y)" }}>{live.mode} 조건에 맞는 메뉴가 거의 없어서 범위를 조금 넓혔어.</p>}
            <Facts menu={menu} />
            {saved ? (
              <div className="done"><span><Check size={22} aria-hidden />{live.slot}: {saved.name}</span>
                <span><button type="button" className="btn small" onClick={() => setOther(true)}>딴 거 먹었어</button><button type="button" className="btn small" onClick={() => s.removeMeal(saved.id)}>취소</button></span></div>
            ) : (
              <div className="acts">
                <button type="button" className="btn dark" onClick={() => {
                  const mealId = s.addMeal({ date: today, slot, menuId: menu.id, name: menu.name, source: "rec", mode, place });
                  setCurrent({ ...live, mealId }); say(`${slot}으로 기록했어. 맛있게 먹어!`);
                }}>이거 먹을게</button>
                <button type="button" className="btn white" onClick={() => roll(live.seen)}><RotateCw size={20} aria-hidden />다시</button>
              </div>
            )}
          </div>
        </section>
        <div className="sheet stack">
          <section className="block" style={{ gap: 28 }}>
            <Seg label="어디서 먹을까" className="light" value={eatAt} onChange={(p) => choose(mode, p)} options={PLACES} disabled={(p) => p === "home" && !menu.recipe} />
            {eatAt === "out" ? <div className="two even"><Places key={menu.id} menu={menu} /><Inside /></div> : <Recipe key={menu.id} menu={menu} />}
          </section>
          {live.alts.length > 0 && <section className="block"><h2>이건 어때?</h2>
            <div className="menus">{live.alts.map((id) => { const x = list.find((o) => o.menu.id === id); const m = MENU_BY_ID.get(id)!; return x && (
              <button key={id} type="button" onClick={() => { show(x, live.seen); scrollTo({ top: 0 }); }}><Food id={id} size={220} /><strong>{m.name}</strong><span>{x.plain ? x.menu.line : x.reasons[0]}</span></button>); })}</div>
          </section>}
          <p className="mute small">영양 정보는 흔한 1인분 기준 대략값이야. 조리법과 가게에 따라 달라져.</p>
        </div>
        {other && saved && <MealDialog date={today} slot={live.slot} instead={saved.id} onClose={() => setOther(false)} />}
      </>
    );
  }

  const safe = MENUS.filter((m) => !isBlocked(m, profile)).length;
  const w = { ...WEIGHTS[mode] };
  const reasons = [
    ["최근 3일과 안 겹치게", w.fresh, "밥, 국물, 면처럼 식사 종류까지 비교해"],
    ["이번 주에 모자란 영양", w.balance, "단백질, 채소, 나트륨을 봐"],
    ["AI들이 말한 메뉴", w.ai, signals.total ? `AI ${signals.total}개가 꺼낸 메뉴와 똑같이 꼽은 가게를 세어 반영해` : "데이터를 받기 전이라 지금은 나머지 기준으로 나눠서 골라"],
    ["내가 자주 먹는 스타일", w.taste, "기록이 쌓일수록 정확해져"],
    [`${mode} 모드에 맞게`, w.mode, MODE_NOTE[mode]],
  ] as const;
  return (
    <>
      <section className="hero">
        <div className="say"><h1>오늘 {slot}<br />뭐 먹지?</h1></div>
        <Dishes />
        <div className="controls">
          <Seg label="모드" className="modes" value={mode} onChange={(m) => choose(m, place)} options={MODES.map((m) => [m, m] as const)} />
          <Seg label="어디서 먹을까" value={place} onChange={(p) => choose(mode, p)} options={PLACES} />
          <button type="button" className="go" onClick={start}>배고파!</button>
          <p className="hint">{profile.allergies.length ? <>{profile.allergies.join(", ")} 들어간 메뉴는 뺐어. <Link href="/settings">바꾸기</Link></> : `${MODE_NOTE[mode]} 골라줄게.`}</p>
        </div>
      </section>
      <div className="sheet stack">
        <Recent />
        <section className="block">
          <div className="between"><div><h2>지금 후보 {list.length}개</h2>
            <p className="mute">{list.length === MENUS.length ? "알레르기와 최근에 먹은 걸 적으면 딱 맞게 줄어들어." : `${safe < MENUS.length ? `못 먹는 재료가 든 ${MENUS.length - safe}개를 빼고 ` : ""}${mode} 모드와 ${place === "home" ? "집에서 할 수 있는지로" : "최근 기록으로"} 추렸어.`}</p></div>
            <Link className="btn small" href="/menu">전체 메뉴 보기</Link></div>
          <div className="rail menus" tabIndex={0} role="region" aria-label="후보 메뉴">{list.slice(0, 14).map((x) => (
            <button key={x.menu.id} type="button" onClick={() => { show(x, []); scrollTo({ top: 0 }); }}><Food id={x.menu.id} size={158} /><strong>{x.menu.name}</strong><span>{x.plain ? x.menu.line : x.reasons[0]}</span></button>))}</div>
          {!list.length && <div className="empty"><Food id={null} size={128} /><p>고른 조건에 맞는 메뉴가 없어.</p><Link className="btn dark" href="/settings">못 먹는 재료 확인하기</Link></div>}
        </section>
        <section className="block" style={{ gap: 28 }}>
          <div><h2>{mode} 모드는 이렇게 골라</h2><p className="mute">100점을 나눠서 점수가 높은 메뉴 중에 하나를 뽑아.</p></div>
          <div className="weights">{reasons.filter(([, v]) => v > 0).map(([name, v, why]) => (
            <div className="meter" key={name}><div><span>{name}</span><span className="num">{v}점</span></div><i><b style={{ width: `${v}%` }} /></i><small>{why}</small></div>))}</div>
          <p><Link className="btn small" href="/about">추천 원리 자세히 보기</Link></p>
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
      <p className="sr" role="status">메뉴를 고르는 중</p>
      <div className="plate roll" aria-hidden="true">{ids.map((id, k) => <Food key={id} id={id} size={520} eager className={k === at ? "on" : ""} />)}</div>
      <div className="tell" aria-hidden="true"><p className="back" style={{ margin: 0 }}>두구두구</p><h1>{MENU_BY_ID.get(ids[at])!.name}</h1></div>
    </section>
  );
}

/** 어제, 그제, 그끄제 먹은 것 */
function Recent() {
  const { meals, today, ready } = useStore();
  const [add, setAdd] = useState<string | null>(null);
  if (!ready || !today) return <section className="block" style={{ minHeight: 210 }}><h2>최근에 뭐 먹었어?</h2></section>;
  return (
    <section className="block">
      <div><h2>최근에 뭐 먹었어?</h2><p className="mute">적어두면 비슷한 메뉴를 피해서 골라.</p></div>
      <ul className="days">{[1, 2, 3].map((n) => {
        const date = addDays(today, -n), d = fromKey(date), day = meals.filter((m) => m.date === date);
        return <li className="day" key={n}><b>{DAY_NAMES[n]}<small>{d.getMonth() + 1}/{d.getDate()}</small></b>
          <ul>{day.length ? day.slice(0, 3).map((m) => <li key={m.id}><Food id={menuIdOf(m)} size={64} />{m.name}</li>) : <li className="mute">아직 안 적었어</li>}</ul>
          <button type="button" className="icon" aria-label={`${DAY_NAMES[n]} 먹은 음식 적기`} onClick={() => setAdd(date)}><Plus /></button></li>;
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
      <h2>들어가는 재료</h2>
      <ul className="tags">{m.ingredients.map((i) => <li key={i.name}>{i.name}</li>)}</ul>
      <p className="mute small">{m.recipe ? `집에서 하면 ${m.recipe.minutes}분 정도 걸려. 위에서 ‘집에서’를 누르면 조리법이 나와.` : "집에서 하기엔 손이 많이 가는 메뉴야."}{profile.dislikes.length > 0 && ` 못 먹는 음식(${profile.dislikes.join(", ")})은 이름으로 걸러냈어.`}</p>
    </div>
  );
}
