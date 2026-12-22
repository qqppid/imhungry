"use client";
import { Check, X } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { ALLERGENS } from "@/data/ingredients";
import { MODES } from "@/lib/types";
import { MODE_NOTE, PLACES } from "./Home";
import { RequestError, api, useStore } from "./store";
import { Dialog, Seg } from "./ui";

function Row({ id, title, desc, children }: { id?: string; title: string; desc: ReactNode; children: ReactNode }) {
  return <section className="set" id={id}><div><h2>{title}</h2><p className="mute small">{desc}</p></div><div className="block">{children}</div></section>;
}

export function Settings() {
  const s = useStore();
  const { profile, updateProfile, user, kind, say } = s;
  const [word, setWord] = useState("");
  const [area, setArea] = useState<string | null>(null);
  const [open, setOpen] = useState<"password" | "leave" | "clear" | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<unknown>, ok?: string) => { setBusy(true); try { await f(); if (ok) say(ok); } catch (e) { say(e instanceof RequestError ? e.message : "잠시 후 다시 시도해주세요"); } finally { setBusy(false); } };
  const addWord = (e: FormEvent) => {
    e.preventDefault();
    const w = word.trim();
    if (!w) return;
    if (profile.dislikes.length >= 30) return say("30개까지 추가할 수 있어요");
    if (!profile.dislikes.includes(w)) updateProfile({ dislikes: [...profile.dislikes, w] });
    setWord("");
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ profile, meals: s.meals, recs: s.recs }, null, 2)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `imhungry-${s.today}.json` });
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  if (!s.ready) return <><div className="band"><h1>설정</h1></div><div className="sheet" style={{ minHeight: 800 }} aria-busy="true" /></>;
  return (
    <>
      <div className="band"><h1>설정</h1></div>
      <div className="sheet sets">
        <Row title="알레르기" desc="선택한 재료가 들어간 메뉴는 추천하지 않아요.">
          <div className="chips" role="group" aria-label="알레르기">{ALLERGENS.map((a) => {
            const on = profile.allergies.includes(a);
            return <button key={a} type="button" className="chip" aria-pressed={on} onClick={() => updateProfile({ allergies: on ? profile.allergies.filter((x) => x !== a) : [...profile.allergies, a] })}>{a}</button>;
          })}</div>
          <p className="note"><span>일반적인 재료 기준이에요. 매장과 제품마다 다를 수 있으니 <b>먹기 전에 확인하세요.</b></span></p>
        </Row>
        <Row title="못 먹는 음식" desc="입력한 음식이나 재료가 들어간 메뉴는 추천하지 않아요.">
          <form className="pickrow" onSubmit={addWord}><input id="dislike" className="input" aria-label="못 먹는 음식" placeholder="예: 오이, 고수" maxLength={20} value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" /><button className="btn dark" disabled={!word.trim()}>추가</button></form>
          {profile.dislikes.length > 0 && <div className="chips">{profile.dislikes.map((d) => <button key={d} type="button" className="chip" aria-label={`${d} 삭제`} onClick={() => updateProfile({ dislikes: profile.dislikes.filter((x) => x !== d) })}>{d}<X size={17} aria-hidden /></button>)}</div>}
        </Row>
        <Row title="기본 모드" desc="추천 화면에서 바꾼 모드는 그날만 적용돼요.">
          <div className="opts" role="group" aria-label="기본 모드">{MODES.map((m) => <button key={m} type="button" className="opt" aria-pressed={profile.mode === m} onClick={() => { updateProfile({ mode: m }); s.setChoice(null); }}><b>{m}</b><span>{MODE_NOTE[m]}</span>{profile.mode === m && <Check size={22} aria-hidden />}</button>)}</div>
        </Row>
        <Row title="식사 장소" desc="동네는 지도 검색에 사용돼요.">
          <Seg label="기본 장소" className="light" value={profile.place} onChange={(place) => { updateProfile({ place }); s.setChoice(null); }} options={PLACES} />
          <div className="field"><label htmlFor="s-area">동네</label><input id="s-area" className="input" placeholder="예: 역삼동, 홍대입구역" maxLength={30} value={area ?? profile.area} onChange={(e) => setArea(e.target.value)} onBlur={() => { if (area !== null && area.trim() !== profile.area) updateProfile({ area: area.trim() }); }} /></div>
        </Row>
        <Row id="account" title="계정" desc={user ? "기록이 계정에 저장돼요." : kind === "demo" ? "체험 모드에서는 저장되지 않아요." : "기록이 이 브라우저에만 저장돼요."}>
          {user ? <>
            <div className="between"><h3>{user.username}</h3><button type="button" className="btn small" disabled={busy} onClick={() => run(() => s.logout(), "로그아웃했어요")}>로그아웃</button></div>
            <label className="check"><input type="checkbox" checked={user.healthConsent} disabled={busy} onChange={(e) => { const on = e.target.checked; void run(() => s.setHealthConsent(on), on ? "알레르기 정보를 계정에 저장했어요" : "계정에서 알레르기 정보를 삭제했어요"); }} />
              <span><b>알레르기 정보를 계정에 저장</b><br /><span className="mute small">건강에 관한 민감정보예요. 해제하면 서버에서 삭제되고 이 기기에만 남아요.</span></span></label>
            <div className="chips"><button type="button" className="btn small" onClick={() => setOpen("password")}>비밀번호 변경</button><button type="button" className="btn small" onClick={download}>기록 내보내기</button><button type="button" className="btn small" onClick={() => setOpen("leave")}>탈퇴하기</button></div>
          </> : kind === "guest" ? <>
            <div className="chips"><Link className="btn dark" href="/signup">회원가입</Link><Link className="btn" href="/login">로그인</Link></div>
            <p className="mute small">가입하면 이 브라우저의 기록이 계정으로 옮겨져요.</p>
            <div className="chips"><button type="button" className="btn small" onClick={download}>기록 내보내기</button><button type="button" className="btn small" onClick={() => setOpen("clear")}>기록 전체 삭제</button></div>
          </> : <button type="button" className="btn" onClick={() => void s.endDemo()}>체험 종료</button>}
        </Row>
      </div>
      {open === "clear" && <Dialog title="기록을 모두 삭제할까요?" onClose={() => setOpen(null)}><p>이 브라우저의 식사 기록과 설정이 삭제되며, 되돌릴 수 없어요.</p>
        <footer><button type="button" className="btn" onClick={() => setOpen(null)}>취소</button><button type="button" className="btn red" onClick={() => { s.clearGuest(); setOpen(null); say("기록을 삭제했어요"); }}>삭제</button></footer></Dialog>}
      {open === "password" && <PasswordDialog onClose={() => setOpen(null)} />}
      {open === "leave" && user && <LeaveDialog username={user.username} onClose={() => setOpen(null)} />}
    </>
  );
}

function useForm(fn: (f: FormData) => Promise<void>) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError("");
    try { await fn(f); } catch (x) { setError(x instanceof RequestError ? x.message : "잠시 후 다시 시도해주세요"); setBusy(false); }
  };
  return { error, busy, submit };
}

function PasswordDialog({ onClose }: { onClose: () => void }) {
  const { say } = useStore();
  const { error, busy, submit } = useForm(async (f) => {
    await api("/api/auth/password", "POST", { current: f.get("current"), next: f.get("next") });
    say("비밀번호를 변경했어요. 다른 기기에서는 로그아웃돼요"); onClose();
  });
  return <Dialog title="비밀번호 변경" onClose={onClose}><form className="block" onSubmit={submit}>
    <div className="field"><label htmlFor="pw-now">현재 비밀번호</label><input id="pw-now" name="current" type="password" className="input" autoComplete="current-password" required /></div>
    <div className="field"><label htmlFor="pw-next">새 비밀번호</label><input id="pw-next" name="next" type="password" className="input" autoComplete="new-password" minLength={8} required /><span className="mute small">8자 이상</span></div>
    {error && <p className="err" role="alert">{error}</p>}
    <button className="btn dark wide" disabled={busy}>변경</button></form></Dialog>;
}
function LeaveDialog({ username, onClose }: { username: string; onClose: () => void }) {
  const { say, left } = useStore();
  const { error, busy, submit } = useForm(async (f) => {
    await api("/api/account", "DELETE", { password: f.get("password") });
    onClose(); left(username); say("탈퇴가 완료됐어요");
  });
  return <Dialog title="탈퇴할까요?" onClose={onClose}><form className="block" onSubmit={submit}>
    <p>계정, 식사 기록, 설정이 바로 삭제되며 되돌릴 수 없어요.</p>
    <div className="field"><label htmlFor="pw-leave">비밀번호 확인</label><input id="pw-leave" name="password" type="password" className="input" autoComplete="current-password" required /></div>
    {error && <p className="err" role="alert">{error}</p>}
    <footer><button type="button" className="btn" onClick={onClose}>취소</button><button className="btn red" disabled={busy}>탈퇴하기</button></footer></form></Dialog>;
}
