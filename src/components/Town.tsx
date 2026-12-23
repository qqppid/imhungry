"use client";
import Link from "next/link";
import { useState } from "react";
import { GROUPS, findAreas } from "@/lib/areas";
import { useStore } from "./store";
import { Dialog } from "./ui";

/** 동네 고르기. stay면 그 동네 식단표로 옮겨 가지 않고 지금 화면에서 동네만 바꾼다. to는 식단표 말고 열 화면 */
export function TownDialog({ now, stay, to = "", onClose }: { now?: string | null; stay?: boolean; to?: string; onClose: () => void }) {
  const { moveTo } = useStore(), [q, setQ] = useState(""), list = findAreas(q);
  return (
    <Dialog title="어느 동네에서 일하세요?" onClose={onClose}>
      <input type="search" className="input" aria-label="동네나 역 이름" placeholder="동네나 역 이름" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      {GROUPS.map((g) => { const mine = list.filter((a) => a.group === g); return mine.length > 0 && (
        <div className="block" style={{ gap: 10 }} key={g}><h3>{g}</h3><div className="chips">{mine.map((a) => {
          const go = () => { moveTo(a.slug); onClose(); };
          return stay ? <button key={a.slug} type="button" className="chip" aria-pressed={a.slug === now} onClick={go}>{a.name}</button>
            : <Link key={a.slug} className="chip" href={`/area/${a.slug}${to}`} prefetch={false} aria-current={a.slug === now ? "page" : undefined} onClick={go}>{a.name}</Link>;
        })}</div></div>); })}
      {!list.length && <p className="mute">“{q}”에서는 아직 AI에 물어보지 않아요. 가까운 다른 동네를 찾아 보세요.</p>}
    </Dialog>
  );
}
