"use client";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CUISINES, MENUS, type Cuisine, type Menu } from "@/data/menus";
import { addDays } from "@/lib/date";
import { isBlocked } from "@/lib/recommend";
import { won } from "@/lib/plan";
import { Places, Recipe } from "./Eat";
import { Facts, Inside, PLACES } from "./Home";
import { useStore } from "./store";
import { Food, Seg } from "./ui";

const flat = (s: string) => s.replace(/\s+/g, "").toLowerCase();

/** mids는 메뉴마다 [점심값의 중간값, 셈한 값의 수] */
export function Gallery({ mids, children }: { mids: Record<string, [number, number]>; children: ReactNode }) {
  const { profile, signals } = useStore();
  const [q, setQ] = useState("");
  const [c, setC] = useState<Cuisine | null>(null);
  const [home, setHome] = useState(false), [cheap, setCheap] = useState(false);
  const k = flat(q);
  const list = MENUS.filter((m) => (!c || m.cuisine === c) && (!home || m.recipe) && (!k || [m.name, ...m.aliases, ...m.ingredients.map((i) => i.name)].some((n) => flat(n).includes(k))));
  if (cheap) list.sort((a, b) => (mids[a.id]?.[0] ?? 1e9) - (mids[b.id]?.[0] ?? 1e9));
  return (
    <>
      <div className="band"><h1>점심 메뉴 {MENUS.length}가지</h1><p className="lead" style={{ marginTop: 12, maxWidth: "40em" }}>메뉴마다 한 끼에 얼마쯤 하는지, 어느 동네가 싼지, 집에서는 어떻게 만드는지 볼 수 있어요.</p></div>
      <div className="sheet stack" style={{ gap: 32 }}>
        <div className="block">
          <input id="q" type="search" className="input" aria-label="메뉴 검색" placeholder="메뉴나 재료 이름" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="chips" role="group" aria-label="종류"><button type="button" className="chip" aria-pressed={!c} onClick={() => setC(null)}>전체</button>{CUISINES.map((x) => <button key={x} type="button" className="chip" aria-pressed={c === x} onClick={() => setC(x)}>{x}</button>)}
            <button type="button" className="chip" aria-pressed={cheap} onClick={() => setCheap(!cheap)}>싼 것부터</button><button type="button" className="chip" aria-pressed={home} onClick={() => setHome(!home)}>조리법 있음</button></div>
          <p className="mute small" role="status">{list.length}개</p>
          {children}
        </div>
        {list.length ? <div className="menus all">{list.map((m) => {
          const no = isBlocked(m, profile), n = signals.counts[m.id], mid = mids[m.id];
          return <Link key={m.id} href={`/menu/${m.id}`} className={no ? "blocked" : ""}><Food id={m.id} size={220} /><strong>{m.name}</strong>
            {no ? <span className="no">제외한 재료 포함</span> : <><b className="num">{mid ? won(mid[0]) : "값 적음"}</b><span className="num">{m.kcal}kcal</span>{n ? <span className="far">전국 질문에서 AI {signals.total}개 중 {n}개가 말함</span> : null}</>}</Link>;
        })}</div> : <div className="empty"><Food id={null} size={128} /><p>“{q}” 검색 결과가 없어요.</p><button type="button" className="btn" onClick={() => { setQ(""); setC(null); setHome(false); }}>전체 보기</button></div>}
      </div>
    </>
  );
}

export function MenuPage({ menu, mid, children }: { menu: Menu; mid?: number | null; children: ReactNode }) {
  const { profile, today, slot, addMeal, removeMeal, say, meals } = useStore();
  const [place, setPlace] = useState<"out" | "home">(menu.recipe ? "home" : "out");
  const mine = menu.allergens.filter((a) => profile.allergies.includes(a));
  const last = meals.filter((m) => m.menuId === menu.id && m.date > addDays(today || "2026-01-01", -90)).map((m) => m.date).sort().at(-1);
  return (
    <>
      <section className="result">
        <div className="plate"><Food id={menu.id} size={520} eager alt={`${menu.name} 그림`} /></div>
        <div className="tell stack" style={{ gap: 16 }}>
          <div><Link className="back" href="/menu"><ChevronLeft size={22} aria-hidden />메뉴 {MENUS.length}가지</Link><h1>{menu.name}</h1><p className="tag num">{menu.cuisine}{mid ? `, 한 끼 ${won(mid)}쯤` : ""}</p></div>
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
        {place === "home" ? <Recipe menu={menu} /> : <div className="two even"><Places menu={menu} /><Inside menu={menu} /></div>}
        <p className="mute small">영양 정보와 재료는 1인분 추정치이며, 매장과 조리법에 따라 달라요.</p>
        </section>
      </div>
    </>
  );
}
