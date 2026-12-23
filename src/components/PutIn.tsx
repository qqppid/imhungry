"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { fromKey } from "@/lib/date";
import { planMonday } from "@/lib/plan";
import { holiday } from "@/lib/holidays";
import { useStore } from "./store";
import { Dialog } from "./ui";
import { keepPicks } from "./saved";
import { weekDays } from "./Week";

/** 가게에서 본 메뉴를 그 동네 식단표의 원하는 요일에 넣는다 */
export function PutIn({ area, id, dish, closed = [] }: { area: string; id: string; dish: string; /** 점심에 쉬는 평일 */ closed?: number[] }) {
  const { today, say, moveTo } = useStore(), router = useRouter();
  const [open, setOpen] = useState(false);
  const put = (date: string, day: string) => { keepPicks(area, planMonday(today), { [date]: id }); moveTo(area); setOpen(false); say(`${day}요일에 넣었어요`); router.push(`/area/${area}`); };
  return <>
    <button type="button" className="btn small" disabled={!today} onClick={() => setOpen(true)}>식단표에 넣기</button>
    {open && <Dialog title={`${dish}, 언제 먹을까요?`} onClose={() => setOpen(false)}>
      <div className="maps">{weekDays(today).map((d) => { const off = holiday(d.date) ?? (closed.includes(fromKey(d.date).getDay()) ? "점심 쉼" : null); return <button key={d.date} type="button" className="btn" disabled={!!off} onClick={() => put(d.date, d.name)}>{d.name}요일<span className="mute small">{off ?? `${Number(d.date.slice(5, 7))}월 ${Number(d.date.slice(8))}일`}</span></button>; })}</div>
    </Dialog>}
  </>;
}

/** 공유받은 식단표를 내 것으로 가져온다 */
export function TakeAll({ area, monday, picks }: { area: string; monday: string; picks: Record<string, string> }) {
  const { say, moveTo } = useStore(), router = useRouter();
  return <button type="button" className="go" onClick={() => { keepPicks(area, monday, picks); moveTo(area); say("이 식단표를 가져왔어요. 이제 바꿔도 돼요"); router.push(`/area/${area}`); }}>내 식단표로 가져오기</button>;
}
