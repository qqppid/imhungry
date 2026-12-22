"use client";
import { CalendarDays, ChartColumn, Soup } from "lucide-react";
import Link from "next/link";
import { useStore } from "./store";
import { Dishes } from "./Home";

export function Demo() {
  const { kind, startDemo, ready } = useStore();
  const go = () => { if (kind !== "demo") startDemo(); };
  return <><div className="band"><h1>30일 써본 것처럼<br />둘러봐</h1><p style={{ color: "var(--on-y)", fontWeight: 600 }}>예시 기록을 채워줄게. 네 기록은 그대로 있어.</p></div>
    <div className="sheet auth"><div className="form">
      <p>땅콩 알레르기가 있고 고수를 못 먹는 사람의 한 달이야. 가입 없이 바로 볼 수 있고, 창을 닫으면 사라져.</p>
      {([["/", "점심 골라보기", Soup], ["/log", "한 달 기록 보기", CalendarDays], ["/report", "주간 리포트 보기", ChartColumn]] as const).map(([href, name, Icon], i) =>
        <Link key={href} href={href} className={`btn wide ${i ? "" : "red"}`} aria-disabled={!ready} onClick={go}><Icon size={22} aria-hidden />{name}</Link>)}
    </div><Dishes /></div></>;
}
