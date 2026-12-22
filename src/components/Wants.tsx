"use client";
import { X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ALLERGENS } from "@/data/ingredients";
import { useStore } from "./store";
import { Dialog } from "./ui";

/** 알레르기 재료 고르기. 설정과 식단표에서 같이 쓴다. */
export function Allergies() {
  const { profile, updateProfile } = useStore();
  return (
    <div className="chips" role="group" aria-label="알레르기">{ALLERGENS.map((a) => {
      const on = profile.allergies.includes(a);
      return <button key={a} type="button" className="chip" aria-pressed={on} onClick={() => updateProfile({ allergies: on ? profile.allergies.filter((x) => x !== a) : [...profile.allergies, a] })}>{a}</button>;
    })}</div>
  );
}

export function Dislikes({ id }: { id: string }) {
  const { profile, updateProfile, say } = useStore();
  const [word, setWord] = useState("");
  const add = (e: FormEvent) => {
    e.preventDefault();
    const w = word.trim();
    if (!w) return;
    if (profile.dislikes.length >= 30) return say("30개까지 추가할 수 있어요");
    if (!profile.dislikes.includes(w)) updateProfile({ dislikes: [...profile.dislikes, w] });
    setWord("");
  };
  return <>
    <form className="pickrow" onSubmit={add}><input id={id} className="input" aria-label="못 먹는 음식" placeholder="예: 오이, 고수" maxLength={20} value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" enterKeyHint="done" /><button className="btn dark" disabled={!word.trim()}>추가</button></form>
    {profile.dislikes.length > 0 && <div className="chips">{profile.dislikes.map((d) => <button key={d} type="button" className="chip" aria-label={`${d} 삭제`} onClick={() => updateProfile({ dislikes: profile.dislikes.filter((x) => x !== d) })}>{d}<X size={17} aria-hidden /></button>)}</div>}
  </>;
}

export function WantDialog({ onClose }: { onClose: () => void }) {
  const { profile } = useStore(), n = profile.allergies.length + profile.dislikes.length;
  return (
    <Dialog title="못 먹는 것이 있나요?" onClose={onClose}>
      <p className="mute">고른 재료가 든 메뉴는 식단표와 뽑기에서 모두 빼요.</p>
      <h3>알레르기</h3><Allergies />
      <h3>안 먹는 음식</h3><Dislikes id="want-dislike" />
      <p className="mute small">흔히 들어가는 재료로 가려내요. 가게마다 다를 수 있으니 주문 전에 확인하세요.</p>
      <footer style={{ gridTemplateColumns: "1fr" }}><button type="button" className="btn dark" onClick={onClose}>{n ? `${n}개 빼고 보기` : "없음"}</button></footer>
    </Dialog>
  );
}
