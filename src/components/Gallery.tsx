"use client";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CUISINES, MENUS, type Cuisine, type Menu } from "@/data/menus";
import { addDays } from "@/lib/date";
import { isBlocked } from "@/lib/recommend";
import { Places, Recipe, SignalSource } from "./Eat";
import { Facts, PLACES } from "./Home";
import { useStore } from "./store";
import { Food, Seg } from "./ui";

const flat = (s: string) => s.replace(/\s+/g, "").toLowerCase();

export function Gallery() {
  const { profile, signals } = useStore();
  const [q, setQ] = useState("");
  const [c, setC] = useState<Cuisine | null>(null);
  const [home, setHome] = useState(false);
  const k = flat(q);
  const list = MENUS.filter((m) => (!c || m.cuisine === c) && (!home || m.recipe) && (!k || [m.name, ...m.aliases, ...m.ingredients.map((i) => i.name)].some((n) => flat(n).includes(k))));
  return (
    <>
      <div className="band"><h1>전체 메뉴 <small>{MENUS.length}</small></h1></div>
      <div className="sheet stack" style={{ gap: 32 }}>
        <div className="block">
          <input id="q" type="search" className="input" aria-label="메뉴 검색" placeholder="메뉴 또는 재료 검색" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="chips" role="group" aria-label="종류"><button type="button" className="chip" aria-pressed={!c} onClick={() => setC(null)}>전체</button>{CUISINES.map((x) => <button key={x} type="button" className="chip" aria-pressed={c === x} onClick={() => setC(x)}>{x}</button>)}
            <button type="button" className="chip" aria-pressed={home} onClick={() => setHome(!home)}>조리법 있음</button></div>
          <p className="mute small" role="status">{list.length}개</p>
          <SignalSource />
        </div>
        {list.length ? <div className="menus">{list.map((m) => {
          const no = isBlocked(m, profile), n = signals.counts[m.id];
          return <Link key={m.id} href={`/menu/${m.id}`} className={no ? "blocked" : ""}><Food id={m.id} size={220} /><strong>{m.name}</strong>
            <span className={no ? "no" : ""}>{no ? "제외한 재료 포함" : `${m.kcal}kcal · 단백질 ${m.protein}g`}</span>{n && !no ? <span>AI {signals.total}개 중 {n}개가 말함</span> : null}</Link>;
        })}</div> : <div className="empty"><Food id={null} size={128} /><p>“{q}” 검색 결과가 없어요.</p><button type="button" className="btn" onClick={() => { setQ(""); setC(null); setHome(false); }}>전체 보기</button></div>}
      </div>
    </>
  );
}

export function MenuPage({ menu, children }: { menu: Menu; children: ReactNode }) {
  const { profile, today, slot, addMeal, removeMeal, say, meals } = useStore();
  const [place, setPlace] = useState<"out" | "home">(menu.recipe ? "home" : "out");
  const mine = menu.allergens.filter((a) => profile.allergies.includes(a));
  const last = meals.filter((m) => m.menuId === menu.id && m.date > addDays(today || "2026-01-01", -90)).map((m) => m.date).sort().at(-1);
  return (
    <>
      <section className="result">
        <div className="plate"><Food id={menu.id} size={520} eager alt={`${menu.name} 그림`} /></div>
        <div className="tell stack" style={{ gap: 16 }}>
          <div><Link className="back" href="/menu"><ChevronLeft size={22} aria-hidden />전체 메뉴</Link><h1>{menu.name}</h1><p className="tag">{menu.cuisine}</p></div>
          <ul className="tags">{menu.allergens.map((a) => <li key={a} className={mine.includes(a) ? "mine" : ""}>{a}</li>)}</ul>
          {mine.length > 0 && <p className="err" style={{ fontSize: 16 }}>등록한 알레르기 재료 포함: {mine.join(", ")}</p>}
          <Facts menu={menu} />
          <div className="acts" style={{ gridTemplateColumns: "1fr" }}><button type="button" className="btn dark" disabled={!today} onClick={() => {
            const id = addMeal({ date: today, slot, menuId: menu.id, name: menu.name, source: "self", mode: profile.mode, place: profile.place });
            say(`${slot} 기록에 추가했어요`, { label: "취소", run: () => removeMeal(id) });
          }}>{slot} 기록에 추가</button></div>
          {last && <p className="small" style={{ color: "var(--on-y)" }}>마지막 기록 {last.replaceAll("-", ". ")}</p>}
        </div>
      </section>
      <div className="sheet stack">
        {children}
        <section className="block" style={{ gap: 32 }}>
        <Seg label="식사 장소" className="light" value={place} onChange={setPlace} options={PLACES} disabled={(p) => p === "home" && !menu.recipe} />
        {place === "home" ? <Recipe menu={menu} /> : <Places menu={menu} />}
        <p className="mute small">영양 정보와 재료는 1인분 추정치이며, 매장과 조리법에 따라 달라요.</p>
        </section>
      </div>
    </>
  );
}
