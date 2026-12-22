"use client";
import { useState } from "react";
import { ALLERGENS, type Allergen } from "@/data/ingredients";
import { addDays } from "@/lib/date";
import { MealPicker } from "./MealPicker";
import { useStore } from "./store";
import { Dialog, Food } from "./ui";

export const DAY_NAMES = ["", "어제", "그제", "3일 전"];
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
    <Dialog key="a" title="알레르기가 있나요?" onClose={onClose}>
      <p className="mute">선택한 재료가 들어간 메뉴는 추천하지 않아요.</p>
      <div className="chips" role="group" aria-label="알레르기">
        {ALLERGENS.map((a) => <button key={a} type="button" className="chip" aria-pressed={al.includes(a)} onClick={() => setAl(al.includes(a) ? al.filter((x) => x !== a) : [...al, a])}>{a}</button>)}
      </div>
      <p className="mute small">일반적인 재료 기준이에요. 매장마다 다를 수 있으니 주문 전에 확인하세요.</p>
      <footer style={{ gridTemplateColumns: "1fr" }}><button type="button" className="btn dark" onClick={() => (missing.length ? setStep(1) : finish(false))}>{al.length ? `${al.length}개 선택 완료` : "없음"}</button></footer>
    </Dialog>
  );
  return (
    <Dialog key="b" title="최근 식사를 알려주세요" onClose={onClose}>
      <p className="mute">비슷한 메뉴는 덜 추천해요. 기억나는 것만 입력해도 돼요.</p>
      <div className="days" style={{ gridTemplateColumns: "1fr" }}>
        {missing.map((n) => eaten[n]
          ? <div className="day" key={n} style={{ gridTemplateColumns: "58px 1fr auto", minHeight: 76 }}><b>{DAY_NAMES[n]}</b><ul style={{ gridRow: "auto", gridColumn: "auto" }}><li><Food id={eaten[n].menuId} size={52} />{eaten[n].name}</li></ul>
              <button type="button" className="btn small white" onClick={() => { const { [n]: _, ...rest } = eaten; setEaten(rest); setAt(n); }}>변경</button></div>
          : at === n ? <div key={n} className="block" style={{ gap: 10 }}><b className="label">{DAY_NAMES[n]} 점심</b><MealPicker id={`ago-${n}`} onPick={(name, menuId) => { const next = { ...eaten, [n]: { name, menuId } }; setEaten(next); setAt(missing.find((x) => !next[x]) ?? null); }} /></div>
          : <button key={n} type="button" className="btn wide" style={{ justifyContent: "flex-start" }} onClick={() => setAt(n)}>{DAY_NAMES[n]} 점심 추가</button>)}
      </div>
      <footer><button type="button" className="btn" onClick={() => setStep(0)}>이전</button><button type="button" className="btn red" onClick={() => finish(true)}>{Object.keys(eaten).length ? "추천받기" : "건너뛰기"}</button></footer>
    </Dialog>
  );
}
