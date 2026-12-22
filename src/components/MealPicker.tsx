"use client";
import { useMemo, useState } from "react";
import { MENUS, matchMenu } from "@/data/menus";
import { fromKey, label } from "@/lib/date";
import { SLOTS, type Slot } from "@/lib/types";
import { useStore } from "./store";
import { Dialog, Food, Seg, menuIdOf } from "./ui";

const flat = (s: string) => s.replace(/\s+/g, "").toLowerCase();
const POPULAR = ["kimchi-jjigae", "jeyuk", "bibimbap", "donkatsu", "gimbap", "ramyeon", "jajangmyeon", "burger"];

/** 음식 이름을 치거나 그림을 골라 하나 정한다. 목록에 없는 음식도 적을 수 있다. */
export function MealPicker({ onPick, id = "meal" }: { onPick: (name: string, menuId: string | null) => void; id?: string }) {
  const { meals } = useStore();
  const [q, setQ] = useState("");
  const often = useMemo(() => {
    const n = new Map<string, number>();
    for (const m of meals.slice(-60)) { const k = menuIdOf(m); if (k) n.set(k, (n.get(k) ?? 0) + 1); }
    return [...new Set([...[...n].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 4), ...POPULAR])].slice(0, 8);
  }, [meals]);
  const key = flat(q);
  const found = key ? MENUS.filter((m) => [m.name, ...m.aliases].some((n) => flat(n).includes(key))).slice(0, 8) : often.map((x) => MENUS.find((m) => m.id === x)!);
  const text = q.trim();
  const done = (name: string, menuId: string | null) => { onPick(name, menuId); setQ(""); };
  return (
    <div className="block">
      <form className="pickrow" onSubmit={(e) => { e.preventDefault(); if (text) done(text, matchMenu(text)?.id ?? null); }}>
        <input id={id} className="input" value={q} onChange={(e) => setQ(e.target.value)} maxLength={30} placeholder="예: 김치볶음밥" aria-label="먹은 음식 이름" autoComplete="off" enterKeyHint="done" />
        <button className="btn dark" disabled={!text}>적기</button>
      </form>
      {found.length ? <div className="sugg">{found.map((m) => <button key={m.id} type="button" onClick={() => done(m.name, m.id)}><Food id={m.id} size={74} />{m.name}</button>)}</div>
        : <p className="mute small">목록에 없는 음식이야. 그대로 적으면 이름만 기록돼.</p>}
    </div>
  );
}

export function MealDialog({ date, slot, onClose, instead }: { date: string; slot?: Slot; onClose: () => void; /** 이 기록을 지우고 새로 적는다 */ instead?: string }) {
  const { addMeal, removeMeal, say, profile, setCurrent } = useStore();
  const [s, setS] = useState<Slot>(slot ?? "점심");
  const d = fromKey(date);
  return (
    <Dialog title={`${d.getMonth() + 1}월 ${d.getDate()}일에 뭐 먹었어?`} onClose={onClose}>
      <Seg label="끼니" className="light" value={s} onChange={setS} options={SLOTS.map((x) => [x, x] as const)} />
      <MealPicker onPick={(name, menuId) => {
        if (instead) removeMeal(instead);
        const id = addMeal({ date, slot: s, menuId, name, source: "self", mode: profile.mode, place: profile.place });
        setCurrent((c) => (c && c.date === date && c.slot === s ? { ...c, mealId: id } : c));
        say(`${label(date)} ${s}: ${name}`, { label: "취소", run: () => removeMeal(id) });
        onClose();
      }} />
    </Dialog>
  );
}
