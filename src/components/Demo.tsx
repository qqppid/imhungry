"use client";
import { CalendarDays, ChartColumn, Soup } from "lucide-react";
import Link from "next/link";
import { useStore } from "./store";
import { Dishes } from "./Home";

export function Demo() {
  const { kind, startDemo, ready } = useStore();
  const go = () => { if (kind !== "demo") startDemo(); };
  return <><div className="band"><h1>체험하기</h1><p style={{ color: "var(--on-y)", fontWeight: 600 }}>30일 치 예시 기록으로 둘러볼 수 있어요.</p></div>
    <div className="sheet auth"><div className="form">
      <p>땅콩 알레르기가 있고 고수를 못 먹는 사용자의 기록이에요. 내 기록에는 영향이 없고, 창을 닫으면 삭제돼요.</p>
      {([["/", "메뉴 추천받기", Soup], ["/log", "식사 기록 보기", CalendarDays], ["/report", "주간 리포트 보기", ChartColumn]] as const).map(([href, name, Icon], i) =>
        <Link key={href} href={href} className={`btn wide ${i ? "" : "red"}`} aria-disabled={!ready} onClick={go}><Icon size={22} aria-hidden />{name}</Link>)}
    </div><Dishes /></div></>;
}
