"use client";
import { Copy, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Dishes } from "./Home";
import { RequestError, api, useStore, type Account } from "./store";

function Page({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return <><div className="band"><h1>{title}</h1>{lead && <p style={{ color: "var(--on-y)", fontWeight: 600 }}>{lead}</p>}</div><div className="sheet auth"><div className="form">{children}</div><Dishes /></div></>;
}
function Password({ id, name, label, hint, fresh, bad }: { id: string; name: string; label: string; hint?: string; fresh?: boolean; bad?: boolean }) {
  const [see, setSee] = useState(false);
  return <div className="field"><label htmlFor={id}>{label}</label><div className="pickrow"><input id={id} name={name} className="input" type={see ? "text" : "password"} autoComplete={fresh ? "new-password" : "current-password"} minLength={fresh ? 8 : undefined} maxLength={128} required aria-invalid={bad} aria-describedby={hint && `${id}-h`} />
    <button type="button" className="icon" style={{ height: 52 }} aria-label={see ? "비밀번호 숨기기" : "비밀번호 보기"} onClick={() => setSee(!see)}>{see ? <EyeOff /> : <Eye />}</button></div>{hint && <span className="mute small" id={`${id}-h`}>{hint}</span>}</div>;
}
function Username({ hint, bad }: { hint?: string; bad?: boolean }) {
  return <div className="field"><label htmlFor="username">아이디</label><input id="username" name="username" className="input" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={20} required aria-invalid={bad} aria-describedby={hint && "username-h"} />{hint && <span className="mute small" id="username-h">{hint}</span>}</div>;
}
function Code({ code, onDone, done }: { code: string; onDone: () => void; done: string }) {
  const { say } = useStore();
  const [ok, setOk] = useState(false);
  // 중괄호 필수: 최신 브라우저의 scrollTo는 Promise를 돌려줘서, 그대로 반환하면 React가 정리 함수로 착각한다
  useEffect(() => { scrollTo({ top: 0, behavior: "instant" }); }, []);
  return <>
    <p>비밀번호를 재설정할 때 필요해요. <b>이 화면을 닫으면 다시 볼 수 없으니 꼭 저장해두세요.</b></p>
    <p className="code">{code}</p>
    <button type="button" className="btn" onClick={() => navigator.clipboard.writeText(code).then(() => say("복구 코드를 복사했어요"), () => say("복사하지 못했어요. 직접 적어주세요"))}><Copy size={19} aria-hidden />복사하기</button>
    <label className="check"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /><span><b>복구 코드를 저장했어요</b></span></label>
    <button type="button" className="btn dark wide" disabled={!ok} onClick={onDone}>{done}</button>
  </>;
}
const text = (e: unknown) => (e instanceof RequestError ? e.message : "잠시 후 다시 시도해주세요");

export function Login() {
  const { enter, say, user } = useStore();
  const router = useRouter();
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { if (user && !busy) router.replace("/"); }, [user, busy, router]);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError("");
    try {
      const r = await api<{ user: Account }>("/api/auth/login", "POST", { username: f.get("username"), password: f.get("password") });
      await enter(r.user); say("로그인했어요"); router.replace("/");
    } catch (x) { setError(text(x)); setBusy(false); }
  };
  return <Page title="로그인">
    <form onSubmit={submit}><Username bad={!!error} /><Password id="password" name="password" label="비밀번호" bad={!!error} />
      {error && <p className="err" role="alert">{error}</p>}<button className="btn dark wide" disabled={busy}>{busy ? "로그인 중" : "로그인"}</button></form>
    <div className="between"><Link className="btn small" href="/signup">회원가입</Link><Link className="small tap" href="/reset">비밀번호 재설정</Link></div>
  </Page>;
}

export function Signup() {
  const { enter, say, user, kind, meals } = useStore();
  const router = useRouter();
  const [error, setError] = useState<{ text: string; field?: string } | null>(null), [busy, setBusy] = useState(false), [code, setCode] = useState("");
  useEffect(() => { if (user && !busy && !code) router.replace("/"); }, [user, busy, code, router]);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError(null);
    try {
      const r = await api<{ user: Account; recoveryCode: string }>("/api/auth/signup", "POST", { username: f.get("username"), password: f.get("password"), agreeTerms: f.get("terms") === "on", agreeHealth: f.get("health") === "on" });
      setCode(r.recoveryCode); // 기록을 옮기다 끊겨도 복구 코드는 반드시 보여준다
      await enter(r.user).catch(() => say("가입은 완료됐지만 기록을 옮기지 못했어요. 새로고침 후 다시 로그인해주세요"));
    } catch (x) { setError({ text: text(x), field: x instanceof RequestError ? x.field : undefined }); setBusy(false); }
  };
  if (code) return <Page title="복구 코드" lead="가입이 완료됐어요."><Code code={code} done="시작하기" onDone={() => router.replace("/")} /></Page>;
  return <Page title="회원가입" lead="이메일과 전화번호 없이 가입할 수 있어요.">
    <form onSubmit={submit}>
      <Username hint="영문 소문자로 시작, 영문·숫자·밑줄 4~20자" bad={error?.field === "username"} />
      <Password id="password" name="password" label="비밀번호" hint="8자 이상" fresh bad={error?.field === "password"} />
      <div>
        <label className="check"><input type="checkbox" name="terms" required /><span><b>[필수] 만 14세 이상이며, 이용약관과 개인정보 수집에 동의합니다</b><br /><span className="mute small">아이디, 암호화한 비밀번호, 식사 기록을 탈퇴할 때까지 보관합니다. <Link href="/terms" target="_blank">이용약관</Link> · <Link href="/privacy" target="_blank">개인정보 처리방침</Link></span></span></label>
        <label className="check"><input type="checkbox" name="health" /><span><b>[선택] 알레르기 정보를 계정에 저장하는 데 동의합니다</b><br /><span className="mute small">건강에 관한 민감정보입니다. 동의하지 않으면 이 기기에만 저장되며, 추천 기능은 그대로 이용할 수 있습니다.</span></span></label>
      </div>
      {error && <p className="err" role="alert">{error.text}</p>}
      <button className="btn dark wide" disabled={busy}>{busy ? "가입 중" : "가입하기"}</button>
    </form>
    {kind === "guest" && meals.length > 0 && <p className="note"><span>이 브라우저의 식사 기록 {meals.length}개를 새 계정으로 옮겨요.</span></p>}
    <Link className="small tap" href="/login">로그인</Link>
  </Page>;
}

export function Reset() {
  const router = useRouter();
  const [error, setError] = useState(""), [busy, setBusy] = useState(false), [code, setCode] = useState("");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError("");
    try { setCode((await api<{ recoveryCode: string }>("/api/auth/reset", "POST", { username: f.get("username"), code: f.get("code"), password: f.get("password") })).recoveryCode); }
    catch (x) { setError(text(x)); setBusy(false); }
  };
  if (code) return <Page title="새 복구 코드" lead="비밀번호를 변경했어요. 이전 복구 코드는 사용할 수 없어요."><Code code={code} done="로그인하기" onDone={() => router.replace("/login")} /></Page>;
  return <Page title="비밀번호 재설정" lead="가입할 때 받은 복구 코드가 필요해요.">
    <form onSubmit={submit}><Username /><div className="field"><label htmlFor="code">복구 코드</label><input id="code" name="code" className="input" placeholder="XXXX-XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={40} required /></div>
      <Password id="password" name="password" label="새 비밀번호" hint="8자 이상" fresh />{error && <p className="err" role="alert">{error}</p>}<button className="btn dark wide" disabled={busy}>비밀번호 변경</button></form>
    <p className="mute small">복구 코드가 없으면 본인 확인이 불가능해 계정을 복구할 수 없어요.</p>
  </Page>;
}
