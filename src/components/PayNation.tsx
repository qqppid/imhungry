"use client";
import { Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { areaName } from "@/lib/areas";
import { fromKey } from "@/lib/date";
import { priceStep, type AreaPrice } from "@/lib/found";
import { holiday } from "@/lib/holidays";
import { iga } from "@/lib/ko";
import { lasts, manwon, monthName, runOut, weeksOf, workdays } from "@/lib/pay";
import { GR, dateText, dayText, won } from "@/lib/plan";
import { SITE } from "@/lib/site";
import { Dial, SendPay } from "./Pay";
import { usePay } from "./saved";
import { useStore } from "./store";
import { Out } from "./ui";

export type PayTown = Pick<AreaPrice, "area" | "mid" | "n" | "five">;

/** 달력 한 장에 동네를 꽂는다. 동네는 식대로 마지막 점심을 먹는 날에 놓이고, 식대나 먹는 방법을 바꾸면 자리를 옮긴다. */
export function PayNation({ towns, month, today, week }: { towns: PayTown[]; month: string; today: string; /** 답변을 잰 주 */ week: string }) {
  const { town } = useStore(), [pay, onPay] = usePay(), [cheap, setCheap] = useState(false), [day, setDay] = useState<string | null>(null);
  const days = workdays(month), m = monthName(month), rows = towns.map((t) => ({ ...t, mid: cheap ? t.five ?? t.mid : t.mid, usual: t.mid })), { on, full, none } = runOut(rows, pay, days);
  const mine = [...on].find(([, l]) => l.some((t) => t.area === town))?.[0], most = [...on].sort(([a, x], [b, y]) => y.length - x.length || a.localeCompare(b))[0]?.[0], sel = day && on.has(day) ? day : mine ?? most ?? null;
  const dear = Math.max(...rows.map((t) => t.mid)), first = [...on.keys()].sort()[0], head = first ? on.get(first)!.map((t) => areaName(t.area)) : [], here = sel ? on.get(sel)! : [];
  const tile = (t: PayTown) => <span key={t.area} className={`tile p${priceStep(t.mid)}${t.area === town ? " mine" : ""}`}>{areaName(t.area)}</span>;
  return <>
    <Dial pay={pay} onPay={onPay} />
    <div className="seg ways" role="group" aria-label="무엇을 먹는 셈으로 할지"><button type="button" aria-pressed={!cheap} onClick={() => setCheap(false)}>AI가 말한 값<b>동네 중간값</b></button><button type="button" aria-pressed={cheap} onClick={() => setCheap(true)}>싼 집만 돌면<b>다섯 집 평균</b></button></div>
    <section className="drain" aria-labelledby="drain">
      <header><h2 id="drain">{full.length === rows.length ? `${rows.length}곳 모두 ${m}을 다 채워요` : <>{m}을 다 채우는 동네는 <span className="nb">{full.length ? `${rows.length}곳 가운데 ${full.length}곳` : "한 곳도 없어요"}</span></>}</h2>
        <p>{first && `${dayText(first)}에 ${head.length > 2 ? `${head.slice(0, 2).join(", ")} 등 ${head.length}곳이` : iga(head.join(", "))} 가장 먼저 바닥나요. `}평일 {days.length}일을 다 채우려면 한 끼가 {won(Math.floor(pay / days.length / 10) * 10)}을 넘으면 안 돼요.</p></header>
      <ol aria-label={`${m} 달력. 날짜를 누르면 그날 식대가 바닥나는 동네가 나와요`}>
        {["월", "화", "수", "목", "금"].map((d) => <li key={d} className="wd" aria-hidden="true">{d}</li>)}
        {weeksOf(month).flat().map((d, i) => {
          if (!d) return <li key={i} aria-hidden="true" />;
          const list = on.get(d) ?? [], date = fromKey(d).getDate(), off = holiday(d);
          return <li key={d} className={off ? "off" : d === today ? "now" : undefined}>{list.length
            ? <button type="button" aria-pressed={d === sel} aria-label={`${dateText(d)}, 동네 ${list.length}곳`} onClick={() => setDay(d)}><b>{date}</b>{list.map(tile)}</button>
            : <div><b>{date}</b>{off && <small>{off}</small>}</div>}</li>;
        })}
      </ol>
      {full.length > 0 && <div className="kept"><h3>월말까지 가는 동네 {full.length}곳</h3><p>{full.map(tile)}</p></div>}
      {none.length > 0 && <div className="kept"><h3>한 끼도 안 되는 동네 {none.length}곳</h3><p>{none.map(tile)}</p></div>}
      <footer className="src">색은 동네 한 끼 값이에요. 2천 원마다 짙어져요. {rows.length}곳이 모두 {m}을 다 채우려면 한 달 식대가 {manwon(Math.ceil((dear * days.length) / 10_000) * 10_000)}은 있어야 해요. 출처 <Out href={GR.category("places-dining")}>GenRank.com 식당 카테고리</Out> · <span className="nb">{dayText(week)} 주 측정</span></footer>
    </section>
    {sel && <section className="pinned day-list" aria-live="polite">
      <h2>{dayText(sel)}에 바닥나는 {here.length > 1 ? `동네 ${here.length}곳` : "동네"}</h2>
      <p>{manwon(pay)}이면 점심 {lasts(pay, here[0].mid, days).times}번이에요. 동네를 누르면 근거가 된 질문과 가게를 볼 수 있어요.</p>
      <ul>{here.map((t) => <li key={t.area}><Link href={`/area/${t.area}/pay${cheap ? "#cheap" : ""}`} prefetch={false}><b>{areaName(t.area)}</b><span className="num">{won(t.mid)}</span></Link></li>)}</ul>
    </section>}
    <SendPay className="btn dark" text={[`[식대 바닥나는 날] ${manwon(pay)}으로 ${m}을 다 채우는 동네는 ${full.length ? `${rows.length}곳 가운데 ${full.length}곳` : "한 곳도 없어요"}`, ...(first ? [`${dayText(first)}에 ${iga(head.slice(0, 3).join(", "))} 가장 먼저 바닥나요.`] : []), `${SITE.url}/pay`].join("\n")}><Send size={20} aria-hidden />이 달력 보내기</SendPay>
    <details className="all"><summary className="btn">동네 {rows.length}곳을 표로 보기</summary>
      <table><thead><tr><th scope="col">동네</th><th scope="col">한 끼</th><th scope="col">{manwon(pay)}이면</th><th scope="col">근거</th></tr></thead>
        <tbody>{rows.map((t) => { const l = lasts(pay, t.mid, days); return <tr key={t.area}><th scope="row"><Link href={`/area/${t.area}/pay`} prefetch={false}>{areaName(t.area)}</Link></th><td className="num">{won(t.mid)}</td><td className="num">{l.full ? "월말까지" : l.last ? `${l.times}번, ${dayText(l.last)}` : "0번"}</td><td><Out href={GR.region(t.area)}>GenRank</Out></td></tr>; })}</tbody></table>
    </details>
  </>;
}
