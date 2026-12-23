"use client";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { kindOf } from "@/lib/areas";
import type { Board } from "@/lib/board";
import { addDays, measureDay } from "@/lib/date";
import { GR, dayText } from "@/lib/plan";
import type { Why } from "@/lib/server/genrank";
import { api } from "./store";
import { Out } from "./ui";

interface Got { state: "done" | "partial" | "busy" | "wait"; left: number; saved: boolean; failed: boolean; why: Why | null; /** 이때부터 다시 받을 수 있다 */ next: string | null }
/** 새 답변을 못 받은 까닭 */
const WHY: Record<Why, string> = {
  empty: "GenRank.com에서 빈 답변이 와서 넣지 않았어요.",
  slow: "GenRank.com 답이 너무 늦어서 받다가 멈췄어요.",
  quota: "GenRank.com에서 오늘 받을 수 있는 답변을 다 받았어요.",
  down: "GenRank.com에 오류가 나서 새 답변을 받지 못했어요.",
};
const ASKED = "ih:asked";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clock = (d: Date) => `${d.getDate() === new Date().getDate() ? "" : "내일 "}${d.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" })}`;

/** 이 식단을 짠 답변: GenRank의 어느 질문이고 언제 쟀는지, 다음 답변은 언제 나오는지 */
function From({ name, board, next }: { name: string; board: Board; next: boolean }) {
  return (
    <p className="src from">출처 {board.asks.map((a, i) => <span key={a.slug}>{i > 0 && ", "}<Out href={GR.question(a.slug)}>{i ? "" : `GenRank.com ${name} `}{kindOf(a.kind ?? "")?.name ?? "맛집"}</Out></span>)} 질문{"\u00a0· "}
      <span className="nb">{dayText(board.week)} 주 측정</span>{next && <>{"\u00a0· "}<span className="nb">다음 답변은 {dayText(addDays(board.week, 7))}</span></>}</p>
  );
}

/**
 * 출처와 측정 주는 늘 보이고, 답변이 없거나 지난주 것이면 서버에 새로 받아 달라고 한 뒤 무슨 일이 벌어지는지 알려 준다.
 * 비었는지, 늦는지, 한도를 다 썼는지, 오류인지 까닭을 나눠 말하고 언제 다시 받을 수 있는지 적는다.
 */
export function Fresh({ area, name, board, today, brands, room }: { area: string; name: string; board: Board | null; today: string; /** 동네 답변 대신 프랜차이즈로 채웠는지 */ brands: boolean; /** 식대 달력에서는 식단 대신 값을, 밥상 엎기에서는 상을 얘기한다 */ room?: "air" | "pay" | "flip" }) {
  const week = board?.week ?? null;
  const router = useRouter(), [drawing, draw] = useTransition();
  const [state, setState] = useState<"idle" | "asking" | "failed" | "later">("idle");
  const [next, setNext] = useState<Date | null>(null), [why, setWhy] = useState(""), [slow, setSlow] = useState(false);
  /** 저장했다는데 화면이 그대로면 몇 번 더 그려 본다. 미리 만든 화면이 바뀌는 데 잠깐 걸린다. */
  const [again, setAgain] = useState(0);
  const old = !!today && (!week || week < measureDay(today));
  const ask = async (run = { on: true }) => {
    setState("asking"); setNext(null); setSlow(false);
    const late = setTimeout(() => run.on && setSlow(true), 15_000);
    try {
      for (let i = 0; i < 12 && run.on; i++) {
        const r = await api<Got>("/api/refresh", "POST", { area, week });
        if (!run.on) return;
        if (r.saved) { draw(() => router.refresh()); setAgain(3); }
        if (r.failed && r.state !== "busy") { const at = r.next ? new Date(r.next) : null; setNext(at && at.getTime() - Date.now() > 90_000 ? at : null); setWhy(WHY[r.why ?? "down"]); setState("failed"); return; }
        if (r.state === "done" || (r.state === "wait" && !r.left)) { setState("later"); return; }
        await sleep(r.state === "partial" ? 21_000 : 6000);
      }
      if (run.on) setState("later");
    } catch (e) { if (run.on) { setWhy(`${e instanceof Error ? e.message : "새 답변을 받지 못했어요"}.`); setState("failed"); } } finally { clearTimeout(late); }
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
  const from = board && <From name={name} board={board} next={!old} />;
  if (!old || state === "idle") return from;
  const [what, did] = room === "pay" ? ["값은", "셈했어요"] : room === "flip" ? ["상은", "차렸어요"] : ["식단은", "짰어요"];
  const now = week ? `지금 ${what} ${dayText(week)} 주`.replace(/(\d+월) (\d+일) /, "$1\u00a0$2\u00a0") + ` 답변으로 ${did}.` : room === "pay" ? "" : brands ? "그동안은 어디에나 있는 프랜차이즈로 채워 뒀어요." : room === "flip" ? "" : "그동안은 가게 없이 메뉴만 골라 뒀어요.";
  return <>
    {from}
    <p className="fresh" role="status">
      {state === "asking" || drawing || (again > 0 && state === "later") ? <><LoaderCircle size={19} aria-hidden /><span>{slow ? "답변을 받는 데 시간이 걸리고 있어요. 1분쯤 더 걸릴 수 있어요." : week ? "새로 나온 답변이 있는지 보고 있어요." : `${name} 답변을 받고 있어요. 1분쯤 걸려요.`} {now}</span></>
        : state === "failed" ? <><span>{why} {next && `${clock(next)}부터 다시 받을 수 있어요. `}{now}</span>{!next && <button type="button" onClick={() => void ask()}>다시 받기</button>}</>
        : <span>{week ? "이번 주 답변은 아직 측정 중이에요." : `${name} 답변이 아직 없어요.`} {now}</span>}
    </p>
  </>;
}
