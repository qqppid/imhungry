"use client";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fromKey, label, toKey } from "@/lib/date";
import { SLOTS, type Meal } from "@/lib/types";
import { MealDialog } from "./MealPicker";
import { useStore } from "./store";
import { Food, menuIdOf } from "./ui";

const order = (a: Meal, b: Meal) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot);

export function Log() {
  const { meals, today, ready, kind, removeMeal, addMeal, say } = useStore();
  const [month, setMonth] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  if (!ready || !today) return <><div className="band"><h1>식사 기록</h1></div><div className="sheet" style={{ minHeight: 640 }} aria-busy="true" /></>;

  const ym = month ?? today.slice(0, 7), day = sel ?? today;
  const [y, m] = ym.split("-").map(Number);
  const shift = (n: number) => { const d = new Date(y, m - 1 + n, 1, 12); const next = toKey(d).slice(0, 7); setMonth(next); setSel(next === today.slice(0, 7) ? today : null); };
  const lead = new Date(y, m - 1, 1).getDay(), size = new Date(y, m, 0).getDate();
  const keys = Array.from({ length: size }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`);
  const of = (k: string) => meals.filter((x) => x.date === k).sort(order);
  const inMonth = meals.filter((x) => x.date.startsWith(ym));
  const list = of(day);
  const remove = (x: Meal) => { const { id, ...rest } = x; removeMeal(id); say(`${x.name} 기록을 삭제했어요`, { label: "실행 취소", run: () => addMeal(rest) }); };
  return (
    <>
      <div className="band"><h1>식사 기록</h1><p style={{ color: "var(--on-y)", fontWeight: 600 }}>{inMonth.length ? `${m}월 ${inMonth.length}끼 · 메뉴 ${new Set(inMonth.map((x) => x.name)).size}가지` : `${m}월 기록 없음`}</p></div>
      <div className="sheet logs">
        <section className="block">
          <div className="month"><button type="button" className="icon" aria-label="이전 달" onClick={() => shift(-1)}><ChevronLeft /></button>
            <h2 aria-live="polite">{y}년 {m}월</h2>
            <button type="button" className="icon" aria-label="다음 달" disabled={ym >= today.slice(0, 7)} onClick={() => shift(1)}><ChevronRight /></button></div>
          <div className="cal num">
            {"일월화수목금토".split("").map((d) => <div key={d} className="wd" aria-hidden="true">{d}</div>)}
            {keys.map((k, i) => {
              const l = of(k), main = l.find((x) => x.slot === "점심") ?? l[0];
              return <button key={k} type="button" style={i ? undefined : { gridColumnStart: lead + 1 }} disabled={k > today} aria-pressed={k === day} aria-current={k === today ? "date" : undefined}
                aria-label={`${label(k)}, ${l.length ? l.map((x) => x.name).join(", ") : "기록 없음"}`} onClick={() => setSel(k)}>
                <em>{i + 1}</em>{main && <Food id={menuIdOf(main)} size={66} />}{l.length > 1 && <i>{l.length}</i>}</button>;
            })}
          </div>
        </section>
        <section className="block" aria-live="polite">
          <div className="between"><h2>{label(day)}</h2><button type="button" className="btn dark small" onClick={() => setAdding(true)}>기록 추가</button></div>
          {list.length ? <ul className="rows">{list.map((x) => (
            <li key={x.id}><Food id={menuIdOf(x)} size={68} /><div><strong>{x.name}</strong><span className="mute small">{x.slot} · {x.source === "rec" ? "추천 메뉴" : "직접 입력"}</span></div>
              <button type="button" className="icon" aria-label={`${x.name} 기록 삭제`} onClick={() => remove(x)}><Trash2 size={21} /></button></li>))}</ul>
            : <div className="empty"><Food id={null} size={128} /><p>{"기록이 없어요."}</p></div>}
          <p><Link className="btn small" href="/report">주간 리포트 보기</Link></p>
          {kind === "guest" && meals.length > 0 && <p className="mute small">이 브라우저에만 저장돼요. 가입하면 다른 기기에서도 볼 수 있어요.</p>}
        </section>
      </div>
      {adding && <MealDialog date={day} onClose={() => setAdding(false)} />}
    </>
  );
}
