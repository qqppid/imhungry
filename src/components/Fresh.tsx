"use client";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { measureDay } from "@/lib/date";
import { dayText } from "@/lib/plan";
import { api } from "./store";

interface Got { state: "done" | "partial" | "busy" | "wait"; left: number; saved: boolean; failed: boolean; /** 이때부터 다시 받을 수 있다 */ next: string | null }
const ASKED = "ih:asked";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clock = (d: Date) => d.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });

/**
 * 답변이 없거나 지난주 것이면 서버에 새로 받아 달라고 하고, 그동안 무슨 일이 벌어지는지 알려 준다.
 * 최신이면 아무것도 보이지 않는다.
 */
export function Fresh({ area, name, week, today, brands }: { area: string; name: string; week: string | null; today: string; /** 동네 답변 대신 프랜차이즈로 채웠는지 */ brands: boolean }) {
  const router = useRouter(), [drawing, draw] = useTransition();
  const [state, setState] = useState<"idle" | "asking" | "failed" | "later">("idle");
  const [next, setNext] = useState<Date | null>(null);
  /** 저장했다는데 화면이 그대로면 몇 번 더 그려 본다. 미리 만든 화면이 바뀌는 데 잠깐 걸린다. */
  const [again, setAgain] = useState(0);
  const old = !!today && (!week || week < measureDay(today));
  const ask = async (run = { on: true }) => {
    setState("asking"); setNext(null);
    try {
      for (let i = 0; i < 12 && run.on; i++) {
        const r = await api<Got>("/api/refresh", "POST", { area, week });
        if (!run.on) return;
        if (r.saved) { draw(() => router.refresh()); setAgain(3); }
        if (r.failed && r.state !== "busy") { const at = r.next ? new Date(r.next) : null; setNext(at && at.getTime() - Date.now() > 90_000 ? at : null); setState("failed"); return; }
        if (r.state === "done" || (r.state === "wait" && !r.left)) { setState("later"); return; }
        await sleep(r.state === "partial" ? 21_000 : 6000);
      }
      if (run.on) setState("later");
    } catch { if (run.on) setState("failed"); }
  };
  useEffect(() => {
    if (!old || !again || drawing) return;
    const t = setTimeout(() => { setAgain(again - 1); draw(() => router.refresh()); }, 2000);
    return () => clearTimeout(t);
  }, [old, again, drawing, router]);
  useEffect(() => {
    if (!old) { setState("idle"); setAgain(0); return; }
    const run = { on: true };
    // 화면을 옮겨 다닐 때마다 묻지 않는다
    let last = 0; try { last = Number(sessionStorage.getItem(ASKED)); sessionStorage.setItem(ASKED, String(Date.now())); } catch { /* 저장이 막힌 브라우저 */ }
    if (week && Date.now() - last < 10 * 60_000) setState("later"); else void ask(run);
    return () => { run.on = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [old, week, area]);
  if (!old || state === "idle") return null;
  const now = week ? `지금 식단은 ${dayText(week)} 주 답변으로 짰어요.` : brands ? "그동안은 어디에나 있는 프랜차이즈로 채워 뒀어요." : "그동안은 가게 없이 메뉴만 골라 뒀어요.";
  return (
    <p className="fresh" role="status">
      {state === "asking" || drawing || (again > 0 && state === "later") ? <><LoaderCircle size={19} aria-hidden /><span>{week ? "새로 나온 답변이 있는지 보고 있어요." : `${name} 답변을 받고 있어요. 1분쯤 걸려요.`} {now}</span></>
        : state === "failed" ? <><span>새 답변을 받지 못했어요. {next && `${clock(next)}부터 다시 받을 수 있어요. `}{now}</span>{!next && <button type="button" onClick={() => void ask()}>다시 받기</button>}</>
        : <span>{week ? "이번 주 답변은 아직 측정 중이에요." : `${name} 답변이 아직 없어요.`} {now}</span>}
    </p>
  );
}
