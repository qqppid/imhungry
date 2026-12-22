"use client";
import { useState } from "react";
import { ALLERGENS, type Allergen } from "@/data/ingredients";
import { addDays } from "@/lib/date";
import { MealPicker } from "./MealPicker";
import { useStore } from "./store";
import { Dialog, Food } from "./ui";

export const DAY_NAMES = ["", "어제", "그제", "그끄제"];
type Picked = { name: string; menuId: string | null };

/** 처음 한 번: 알레르기 → 최근 3일. 둘 다 건너뛸 수 있다. */
export function Onboarding({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { profile, meals, today, updateProfile, addMeals } = useStore();
  const [step, setStep] = useState(0);
  const [al, setAl] = useState<Allergen[]>(profile.allergies);
  const missing = [1, 2, 3].filter((n) => !meals.some((m) => m.date === addDays(today, -n)));
  const [eaten, setEaten] = useState<Record<number, Picked>>({});
  const [at, setAt] = useState<number | null>(missing[0] ?? null);
  const finish = (save: boolean) => {
    if (save) addMeals(Object.entries(eaten).map(([n, m]) => ({ ...m, date: addDays(today, -n), slot: "점심", source: "self", mode: profile.mode, place: profile.place })));
    updateProfile({ allergies: al, onboarded: true });
    onDone();
  };
  if (step === 0) return (
    <Dialog key="a" title="못 먹는 거 있어?" onClose={onClose}>
      <p className="mute">고른 재료가 들어간 메뉴는 추천에서 빼줄게.</p>
      <div className="chips" role="group" aria-label="알레르기">
        {ALLERGENS.map((a) => <button key={a} type="button" className="chip" aria-pressed={al.includes(a)} onClick={() => setAl(al.includes(a) ? al.filter((x) => x !== a) : [...al, a])}>{a}</button>)}
      </div>
      <p className="mute small">일반적인 재료 기준이야. 가게마다 다르니까 주문 전에 꼭 확인해줘.</p>
      <footer style={{ gridTemplateColumns: "1fr" }}><button type="button" className="btn dark" onClick={() => (missing.length ? setStep(1) : finish(false))}>{al.length ? `${al.length}개 빼고 다음` : "없어, 다음"}</button></footer>
    </Dialog>
  );
  return (
    <Dialog key="b" title="최근에 뭐 먹었어?" onClose={onClose}>
      <p className="mute">비슷한 메뉴가 겹치지 않게 골라줄게. 기억나는 것만 적어도 돼.</p>
      <div className="days" style={{ gridTemplateColumns: "1fr" }}>
        {missing.map((n) => eaten[n]
          ? <div className="day" key={n} style={{ gridTemplateColumns: "58px 1fr auto", minHeight: 76 }}><b>{DAY_NAMES[n]}</b><ul style={{ gridRow: "auto", gridColumn: "auto" }}><li><Food id={eaten[n].menuId} size={52} />{eaten[n].name}</li></ul>
              <button type="button" className="btn small white" onClick={() => { const { [n]: _, ...rest } = eaten; setEaten(rest); setAt(n); }}>바꾸기</button></div>
          : at === n ? <div key={n} className="block" style={{ gap: 10 }}><b className="label">{DAY_NAMES[n]} 점심</b><MealPicker id={`ago-${n}`} onPick={(name, menuId) => { const next = { ...eaten, [n]: { name, menuId } }; setEaten(next); setAt(missing.find((x) => !next[x]) ?? null); }} /></div>
          : <button key={n} type="button" className="btn wide" style={{ justifyContent: "flex-start" }} onClick={() => setAt(n)}>{DAY_NAMES[n]} 점심 적기</button>)}
      </div>
      <footer><button type="button" className="btn" onClick={() => setStep(0)}>이전</button><button type="button" className="btn red" onClick={() => finish(true)}>{Object.keys(eaten).length ? "이제 골라줘" : "건너뛰고 골라줘"}</button></footer>
    </Dialog>
  );
}
