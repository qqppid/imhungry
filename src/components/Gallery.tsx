"use client";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CUISINES, MENUS, type Cuisine, type Menu } from "@/data/menus";
import { addDays } from "@/lib/date";
import { isBlocked } from "@/lib/recommend";
import { Places, Recipe } from "./Eat";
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
      <div className="band"><h1>메뉴 {MENUS.length}가지</h1></div>
      <div className="sheet stack" style={{ gap: 32 }}>
        <div className="block">
          <input id="q" type="search" className="input" aria-label="메뉴나 재료 찾기" placeholder="메뉴나 재료 이름, 예: 두부" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="chips" role="group" aria-label="종류"><button type="button" className="chip" aria-pressed={!c} onClick={() => setC(null)}>전체</button>{CUISINES.map((x) => <button key={x} type="button" className="chip" aria-pressed={c === x} onClick={() => setC(x)}>{x}</button>)}
            <button type="button" className="chip" aria-pressed={home} onClick={() => setHome(!home)}>조리법 있는 것만</button></div>
          <p className="mute small" role="status">{list.length}개</p>
        </div>
        {list.length ? <div className="menus">{list.map((m) => {
          const no = isBlocked(m, profile), n = signals.counts[m.id];
          return <Link key={m.id} href={`/menu/${m.id}`} className={no ? "blocked" : ""}><Food id={m.id} size={220} /><strong>{m.name}</strong>
            <span className={no ? "no" : ""}>{no ? "못 먹는 재료가 들어 있어" : `${m.kcal}kcal · 단백질 ${m.protein}g`}</span>{n && !no ? <span>AI {signals.total}개 중 {n}개가 언급</span> : null}</Link>;
        })}</div> : <div className="empty"><Food id={null} size={128} /><p>“{q}”에 맞는 메뉴가 없어.</p><button type="button" className="btn" onClick={() => { setQ(""); setC(null); setHome(false); }}>전체 보기</button></div>}
      </div>
    </>
  );
}

export function MenuPage({ menu }: { menu: Menu }) {
  const { profile, today, slot, addMeal, removeMeal, say, meals } = useStore();
  const [place, setPlace] = useState<"out" | "home">(menu.recipe ? "home" : "out");
  const mine = menu.allergens.filter((a) => profile.allergies.includes(a));
  const last = meals.filter((m) => m.menuId === menu.id && m.date > addDays(today || "2026-01-01", -90)).map((m) => m.date).sort().at(-1);
  return (
    <>
      <section className="result">
        <div className="plate"><Food id={menu.id} size={520} eager alt={`${menu.name} 그림`} /></div>
        <div className="tell stack" style={{ gap: 16 }}>
          <div><Link className="back" href="/menu"><ChevronLeft size={22} aria-hidden />전체 메뉴</Link><h1>{menu.name}</h1><p className="tag">{menu.line}</p></div>
          <ul className="tags">{menu.allergens.map((a) => <li key={a} className={mine.includes(a) ? "mine" : ""}>{a}</li>)}</ul>
          {mine.length > 0 && <p className="err" style={{ fontSize: 16 }}>네가 등록한 알레르기 재료({mine.join(", ")})가 보통 들어가.</p>}
          <Facts menu={menu} />
          <div className="acts" style={{ gridTemplateColumns: "1fr" }}><button type="button" className="btn dark" disabled={!today} onClick={() => {
            const id = addMeal({ date: today, slot, menuId: menu.id, name: menu.name, source: "self", mode: profile.mode, place: profile.place });
            say(`오늘 ${slot}으로 기록했어`, { label: "취소", run: () => removeMeal(id) });
          }}>오늘 {slot}에 먹었어</button></div>
          {last && <p className="small" style={{ color: "var(--on-y)" }}>마지막으로 먹은 날: {last.replaceAll("-", ". ")}</p>}
        </div>
      </section>
      <div className="sheet stack" style={{ gap: 32 }}>
        <Seg label="어디서 먹을까" className="light" value={place} onChange={setPlace} options={PLACES} disabled={(p) => p === "home" && !menu.recipe} />
        {place === "home" ? <Recipe menu={menu} /> : <Places menu={menu} />}
        <p className="mute small">영양 정보와 재료는 흔한 1인분 기준 대략값이야. 조리법과 가게에 따라 달라져.</p>
      </div>
    </>
  );
}
