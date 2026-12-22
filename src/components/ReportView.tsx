"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { addDays, fromKey, weekStart } from "@/lib/date";
import { buildReport } from "@/lib/report";
import { useStore } from "./store";
import { Food, menuIdOf } from "./ui";

const md = (k: string) => { const d = fromKey(k); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };

export function ReportView() {
  const { meals, recs, today, ready } = useStore();
  const [picked, setBack] = useState<number | null>(null);
  if (!ready || !today) return <><div className="band"><h1>주간 리포트</h1></div><div className="sheet" style={{ minHeight: 640 }} aria-busy="true" /></>;
  const thisWeek = weekStart(today), inWeek = (k: string) => meals.filter((m) => m.date >= k && m.date <= addDays(k, 6)).length;
  // 주초라 이번 주 기록이 거의 없으면 지난주부터 보여준다
  const back = picked ?? (inWeek(thisWeek) < 3 && inWeek(addDays(thisWeek, -7)) >= 3 ? 1 : 0);
  const from = addDays(thisWeek, -7 * back);
  const r = buildReport(meals, recs, from);
  const lunchOnly = meals.filter((m) => m.date >= r.from && m.date <= r.to).every((m) => m.slot === "점심");
  const oldest = meals.length ? meals.reduce((a, m) => (m.date < a ? m.date : a), today) : today;
  return (
    <>
      <div className="band">
        <div className="between"><h1>주간 리포트</h1>
          <div className="month num"><button type="button" className="icon" aria-label="이전 주" disabled={from <= oldest} onClick={() => setBack(back + 1)}><ChevronLeft /></button>
            <b aria-live="polite">{back === 0 ? "이번 주" : back === 1 ? "지난주" : `${back}주 전`} {md(r.from)}~{fromKey(r.to).getDate()}일</b>
            <button type="button" className="icon" aria-label="다음 주" disabled={!back} onClick={() => setBack(back - 1)}><ChevronRight /></button></div></div>
        {r.rate !== null ? <div className="score" style={{ marginTop: 20 }}><div className="huge num">{r.rate}<small>%</small></div>
          <p>추천 일치율 · 추천받은 {r.answered}끼 중 {r.matched}끼를 추천 메뉴로 먹었어요.</p></div>
          : r.meals > 0 && <p className="tag" style={{ marginTop: 14, fontWeight: 600 }}>추천받은 메뉴를 기록하면 추천 일치율을 볼 수 있어요.</p>}
      </div>
      <div className="sheet stack">
        {!r.meals ? <div className="empty"><Food id={null} size={128} /><h2>{back ? "기록이 없는 주예요" : "이번 주 기록이 없어요"}</h2><p className="mute">한 끼만 기록해도 리포트를 볼 수 있어요.</p>
          <div className="chips"><Link className="btn dark" href="/log">기록 추가</Link>{!meals.length && <Link className="btn" href="/demo">예시 보기</Link>}</div></div> : <>
          <section className="block"><h2>요일별 식사</h2>
            <ol className="week">{Array.from({ length: 7 }, (_, i) => {
              const k = addDays(r.from, i), day = meals.filter((m) => m.date === k), main = day.find((m) => m.slot === "점심") ?? day[0];
              const rec = recs.find((x) => x.date === k && x.slot === main?.slot);
              const hit = !!main && !!rec && rec.menuIds.includes(menuIdOf(main) ?? "");
              return <li key={k}><span className="mute">{"월화수목금토일"[i]}</span>{main ? <Food id={menuIdOf(main)} size={96} alt={main.name} /> : <span className="none" />}
                <span className={hit ? "hit" : "miss"}>{!main ? <span className="sr">기록 없음</span> : !rec ? "직접" : hit ? "추천" : "변경"}</span></li>;
            })}</ol></section>
          <div className="two even">
            <section className="block" style={{ gap: 24 }}><div><h2>{lunchOnly ? "점심 균형" : "식단 균형"}</h2><p className="mute">{r.known ? `영양 정보가 있는 ${r.known}끼 기준` : "목록에 있는 메뉴를 기록하면 계산돼요."}</p></div>
              {r.known > 0 && r.bars.map((b) => <div className="meter" key={b.key}><div><span>{b.label}</span><span className="num">{b.total}끼 중 {b.value}{b.key === "variety" ? "가지" : "끼"}</span></div>
                <i><b style={{ width: `${(b.value / b.total) * 100}%` }} /></i></div>)}</section>
            <section className="block" style={{ gap: 28 }}>
              {r.avg && <><h2>한 끼 평균</h2><dl className="tri num"><div><dt>열량</dt><dd>{r.avg.kcal}<small>kcal</small></dd></div><div><dt>단백질</dt><dd>{r.avg.protein}<small>g</small></dd></div><div><dt>나트륨</dt><dd>{r.avg.sodium.toLocaleString("ko-KR")}<small>mg</small></dd></div></dl></>}
              <div className="tip"><h2>다음 주 제안</h2><p>{r.tip}</p></div>
            </section></div>
          <p className="mute small">1인분 추정치로 계산한 참고용 정보예요. 의료·영양 상담을 대신하지 않아요.{lunchOnly && " 점심 기록만 반영했어요."}</p>
        </>}
      </div>
    </>
  );
}
