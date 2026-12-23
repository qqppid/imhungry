"use client";
import { ChevronDown, Copy, Minus, Plus, Printer, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { SURVEY, surveyOf } from "@/data/survey";
import { areaName, kindOf } from "@/lib/areas";
import type { Board } from "@/lib/board";
import { addDays, fromKey } from "@/lib/date";
import type { AreaPrice } from "@/lib/found";
import { holiday } from "@/lib/holidays";
import { eul } from "@/lib/ko";
import { LAW, PAY, TAX_FREE, cheapest, lasts, manwon, monthName, nearFood, payMonth, petition, petitionText, seat, weeksOf, workdays, type Way } from "@/lib/pay";
import { GR, bill, dateText, dayCount, dayText, planMonday, won, type Cand, type Cell, type Want } from "@/lib/plan";
import { SITE } from "@/lib/site";
import { PriceRows } from "./Prices";
import { useStore } from "./store";
import { Out } from "./ui";

/** 이 동네 한 끼 값: 중간값, 그 값을 셈한 메뉴 수 */
export type TownPrice = Pick<AreaPrice, "mid" | "n">;

/** 식권 한 줄. 평일마다 한 장이고 식대로 먹는 날만 칠한다. base를 넘긴 날은 식단 덕에 더 먹는 날 */
export function Tix({ month, times, base = times }: { month: string; times: number; base?: number }) {
  const weeks = weeksOf(month).map((w) => w.filter((d) => d !== null && !holiday(d)).length).filter(Boolean);
  return <span className="tix" aria-hidden="true">{weeks.map((len, w) => {
    const from = weeks.slice(0, w).reduce((a, b) => a + b, 0);
    return <span key={w} style={{ flexGrow: len }}>{Array.from({ length: len }, (_, i) => { const n = from + i + 1; return <i key={i} className={n > times ? undefined : n > base ? "on more" : "on"} />; })}</span>;
  })}</span>;
}

/** 고를 수 있는 식대. 달력 화면에서 만 원 단위로 고른 값도 끼워 넣는다 */
const PAYS = [100_000, 120_000, 150_000, 180_000, 200_000, 230_000, 250_000, 300_000, 350_000, 400_000, 500_000];

/** 첫 화면 식판 밑: 이 식단이면 한 달 식대가 며칠까지 가는지 */
export function PayBar({ area, cells, mid, today, pay, onPay }: { area: string; cells: Cell[]; mid: number | null; today: string; pay: number; onPay: (n: number) => void }) {
  const name = areaName(area), month = payMonth(today), days = workdays(month), b = bill(cells), price = b.enough ? b.avg : mid;
  const l = price ? lasts(pay, price, days) : null, base = b.enough && mid ? lasts(pay, mid, days) : null, more = l && base ? l.times - base.times : 0;
  const pick = <span className="amount"><select aria-label="우리 회사 한 달 식대" value={pay} onChange={(e) => onPay(Number(e.target.value))}>{[...new Set([...PAYS, pay])].sort((x, y) => x - y).map((n) => <option key={n} value={n}>{manwon(n)}</option>)}</select><ChevronDown aria-hidden /></span>;
  return (
    <section className="pay" aria-label="식대로 먹는 날">
      <div className="say">
        <p className="head"><span className="nb">식대 {pick}이면</span> <b>{!l ? "점심 몇 번?" : l.full ? "한 달 내내" : `점심 ${l.times}번`}</b></p>
        {l?.last && <p className="tear" role="img" aria-label={`식대로 먹는 마지막 날은 ${dateText(l.last)}`}><span aria-hidden="true">{l.full ? "월말까지" : l.last < today ? "바닥난 날" : "바닥나는 날"}</span><b aria-hidden="true">{fromKey(l.last).getDate()}</b><span aria-hidden="true">{dateText(l.last).replace(/ \d+일/, "")}</span></p>}
      </div>
      {l && <Tix month={month} times={l.times} base={base ? base.times : l.times} />}
      <p className="how-much">{!l ? <>{name} 답변에는 값이 적힌 점심이 모자라서 셈하지 않았어요.</> : b.enough
        ? <>{dayCount(b.days)} 점심값 <b className="nb num">{won(b.sum)}</b>, 하루 {won(b.avg)}꼴로 {monthName(month)} 평일 {days.length}일을 셈했어요.{base && more !== 0 && <> <Out href={GR.region(area)}>GenRank.com {name} 답변</Out>의 중간값 {won(mid!)}으로 먹을 때보다 {more > 0 ? <b className="plus">{more}번 더</b> : <b className="nb">{-more}번 덜</b>} 먹어요.</>}</>
        : <>이번 식단은 값이 적힌 날이 모자라서 <Out href={GR.region(area)}>GenRank.com {name} 답변</Out>의 중간값 {won(mid!)}으로 {monthName(month)} 평일 {days.length}일을 셈했어요.</>}</p>
      <Link className="btn small line" href={l ? `/area/${area}/pay${b.enough ? "#plan" : ""}` : "/pay"} prefetch={false}>{l ? `${name} 식대 달력` : "동네마다 바닥나는 날"}</Link>
    </section>
  );
}

/** 셈한 것을 팀 채팅에 보낸다. 앱으로 보낼 수 없는 기기에서는 글을 복사한다 */
export function SendPay({ text, className = "go", children }: { text: string; className?: string; children: ReactNode }) {
  const { say } = useStore();
  const send = async () => {
    if (typeof navigator.share === "function") { try { await navigator.share({ text }); } catch { /* 보내기 창을 그냥 닫은 경우 */ } return; }
    try { await navigator.clipboard.writeText(text); say("복사했어요. 채팅창에 붙여 넣으세요"); } catch { say("복사하지 못했어요. 주소창의 주소를 복사해 주세요"); }
  };
  return <button type="button" className={className} onClick={() => void send()}>{children}</button>;
}

/** 우리 회사 식대를 고르는 손잡이. 20만 원에 눈금을 둔다 */
export function Dial({ pay, onPay }: { pay: number; onPay: (n: number) => void }) {
  const at = (n: number) => (n - PAY.min) / (PAY.max - PAY.min), move = (n: number) => onPay(Math.min(PAY.max, Math.max(PAY.min, pay + n)));
  return (
    <div className="dial">
      <p><span>우리 회사 한 달 식대</span><b>{manwon(pay)}</b></p>
      <button type="button" aria-label="만 원 내리기" disabled={pay <= PAY.min} onClick={() => move(-PAY.step)}><Minus size={22} aria-hidden /></button>
      <span className="bar" style={{ "--at": at(pay), "--free": at(TAX_FREE) } as CSSProperties}><input type="range" aria-label="우리 회사 한 달 식대" aria-valuetext={manwon(pay)} min={PAY.min} max={PAY.max} step={PAY.step} value={pay} onChange={(e) => onPay(Number(e.target.value))} /><small aria-hidden="true">세금 없는 20만 원</small></span>
      <button type="button" aria-label="만 원 올리기" disabled={pay >= PAY.max} onClick={() => move(PAY.step)}><Plus size={22} aria-hidden /></button>
    </div>
  );
}

/** 한 달 식권 달력. 노란 식권에는 먹고 남은 식대를, 점선 칸에는 내 돈으로 내는 값을 적는다 */
function Month({ month, pay, price, what, today }: { month: string; pay: number; price: number; /** 무엇을 먹는 셈인지 */ what: string; today: string }) {
  const days = workdays(month), l = lasts(pay, price, days);
  return (
    <div className="tickets">
      <header><h2>{l.full ? `${monthName(month)} 끝까지 먹어요` : l.last ? <>{dayText(l.last)}에 <span className="nb">{l.last < today ? "바닥났어요" : "바닥나요"}</span></> : "한 끼도 안 돼요"}</h2><p className="num">{monthName(month)} 평일 {days.length}일, <span className="nb">{what} 하루 {won(price)}</span></p></header>
      <ol>
        {["월", "화", "수", "목", "금"].map((d) => <li key={d} className="wd" aria-hidden="true">{d}</li>)}
        {weeksOf(month).flat().map((d, i) => {
          if (!d) return <li key={i} aria-hidden="true" />;
          const n = days.indexOf(d) + 1, off = holiday(d), date = fromKey(d).getDate(), now = d === today ? " now" : "";
          if (off) return <li key={d} className={`off${now}`}><span className="sr">{dateText(d)} {off}</span><b aria-hidden="true">{date}</b><span aria-hidden="true">{off}</span></li>;
          const left = pay - price * n, mine = Math.min(price, -left);
          return left >= 0 ? <li key={d} className={`tix1${n === l.times && !l.full ? " end" : ""}${now}`}><span className="sr">{dateText(d)}, 먹고 나면 {won(left)} 남음</span><b aria-hidden="true">{date}</b><span className="num" aria-hidden="true">{left.toLocaleString("ko-KR")}</span></li>
            : <li key={d} className={`own${now}`}><span className="sr">{dateText(d)}, 내 돈 {won(mine)}</span><b aria-hidden="true">{date}</b><span className="num" aria-hidden="true">{mine.toLocaleString("ko-KR")}</span></li>;
        })}
      </ol>
      <p className="key"><span><i className="tix1" />먹고 남은 식대</span>{!l.full && <span><i className="own" />내 돈으로 내는 값</span>}</p>
    </div>
  );
}

/** 동네 식대 달력: 며칠까지 가는지, 같은 돈으로 무엇을 몇 번 먹는지, 회사에 낼 건의서까지 */
export function PayRoom({ area, cells, cands, want, board, price, ends, today, pay, onPay, office, officeForm, title, fresh, onSeat }: {
  area: string; cells: Cell[]; /** 이 동네 점심 메뉴 */ cands: Cand[]; want: Want; board: Board | null; price: TownPrice | null; /** 먼저 바닥나는 동네와 오래가는 동네 */ ends: Pick<AreaPrice, "area" | "mid">[];
  today: string; pay: number; onPay: (n: number) => void; office?: string; /** 회사 이름 넣는 단추 */ officeForm: ReactNode; /** 동네를 바꾸는 제목 */ title: ReactNode; fresh: ReactNode; /** 고른 점심을 식단표에 넣는다 */ onSeat: (picks: Record<string, string>) => void;
}) {
  const { say } = useStore(), name = areaName(area), month = payMonth(today), days = workdays(month), m = monthName(month), plan = bill(cells), five = cheapest(cands, want), survey = surveyOf(area);
  const ways = [
    ...(price ? [{ key: "mid" as Way, name: "AI가 말한 값", price: price.mid }] : []),
    ...(plan.enough ? [{ key: "plan" as Way, name: "이번 주 식단", price: plan.avg }] : []),
    ...(five.price && (!price || five.price < price.mid) ? [{ key: "cheap" as Way, name: "싼 다섯 집", price: five.price }] : []),
  ];
  const [way, setWay] = useState<Way | null>(null);
  // 첫 화면과 전국 달력에서 보던 셈으로 연다: /area/seoul-gangnam/pay#plan
  useEffect(() => { const from = location.hash.slice(1); if (from === "mid" || from === "plan" || from === "cheap") setWay(from); }, []);
  const now = ways.find((w) => w.key === way) ?? ways[0], l = now ? lasts(pay, now.price, days) : null;
  const near = price && survey ? nearFood(price.mid, survey) : null;
  const rows = [...ways.map((w) => ({ name: w.key === "mid" ? `AI가 말한 ${name} 점심` : w.name, price: w.price, ai: true })), ...(survey ? Object.entries(survey.won).map(([food, cost]) => ({ name: food, price: cost, ai: false })) : [])].sort((a, b) => a.price - b.price);
  // 건의서는 고른 것이 없으면 이번 주 식단으로 셈한다. 동네 값과 식단 값이 둘 다 적혀서 가장 알차다
  const basis = [way ? now : ways.find((w) => w.key === "plan"), now].find((w) => w && !lasts(pay, w.price, days).full);
  const letter = basis ? petition({ town: name, office, today, month, pay, way: basis.key, price: basis.price, mid: price && { price: price.mid, n: price.n }, ais: board?.ais.length ?? 6, week: board?.week ?? today, survey, url: `${SITE.url}/area/${area}/pay` }) : null;
  const seats = seat(Array.from({ length: 5 }, (_, i) => addDays(planMonday(today), i)).filter((d) => d >= today && !holiday(d)), five.list), seated = Object.keys(seats).length;
  const short = <>{board?.asks.map((a, i) => <span key={a.slug}>{i > 0 && ", "}<Out href={GR.question(a.slug)}>{i ? "" : `GenRank.com ${name} `}{a.kind ? kindOf(a.kind)?.name : "맛집"}</Out></span>)} 질문</>;
  const asks = <>{board?.asks.map((a, i) => <span key={a.slug}>{i > 0 && ", "}<Out href={GR.question(a.slug)}>“{a.text}”</Out></span>)}</>;
  const copy = async () => { try { await navigator.clipboard.writeText(petitionText(letter!)); say("건의서를 복사했어요. 메일이나 채팅에 붙여 넣으세요"); } catch { say("복사하지 못했어요. 인쇄하기로 저장해 주세요"); } };
  return (
    <>
      <section className="lunch payroom">
        {title}
        <p className="lead">구내식당 없는 회사의 한 달 식대가 며칠까지 가는지 봐요. 값은 AI 여섯이 말한 {name} 맛집의 점심값이에요.</p>
        {fresh}
        {l && now ? <>
          <Dial pay={pay} onPay={onPay} />
          {ways.length > 1 && <div className="seg ways" role="group" aria-label="무엇을 먹는 셈으로 할지">{ways.map((w) => <button key={w.key} type="button" aria-pressed={w.key === now.key} onClick={() => setWay(w.key)}>{w.name}<b className="num">{won(w.price)}</b></button>)}</div>}
          <Month month={month} pay={pay} price={now.price} what={now.key === "mid" ? "AI가 말한 점심" : now.name} today={today} />
          <dl className="facts">
            <div><dt>식대로</dt><dd className="num">{l.times}번</dd></div><div><dt>내 돈으로</dt><dd className="num">{days.length - l.times}번</dd></div>
            <div><dt>{l.full ? "남는 식대" : "내가 보태는 돈"}</dt><dd className="num">{won(l.full ? l.rest : l.own)}</dd></div><div><dt>{m}을 다 채우는 식대</dt><dd className="num">{won(l.need)}</dd></div>
          </dl>
          <SendPay text={[`[${name} 식대 달력] ${manwon(pay)}이면 ${l.full ? `${m} 끝까지` : l.last ? `${dayText(l.last)}까지` : "한 끼도 안 돼요"}`, `${now.key === "mid" ? `AI가 말한 ${name} 점심` : now.name} 하루 ${won(now.price)}으로 셈하면 ${m} 평일 ${days.length}일 가운데 ${l.times}번 먹어요.`, `${SITE.url}/area/${area}/pay`].join("\n")}>팀 채팅에 보내기</SendPay>
        </> : <p className="note"><span>{board ? `${name} 답변에는 값이 적힌 점심이 모자라서 달력을 그리지 못했어요. 답변은 일요일마다 새로 나와요.` : `${name} 답변을 받으면 여기에 달력이 나와요.`} <Link href="/pay">다른 동네의 바닥나는 날</Link></span></p>}
      </section>
      {rows.length > 0 && <div className="sheet wall paywall">
        <section className="pinned" aria-labelledby="ladder">
          <h2 id="ladder">{!near ? `${manwon(pay)}으로 몇 번 먹을까` : !near.gap ? <>{name} 점심은 <span className="nb">매일 {near.name} 먹는 값</span></> : <>AI가 말한 {name} 점심, <span className="nb">{near.name}보다 {won(Math.abs(near.gap))} {near.gap > 0 ? "비싸요" : "싸요"}</span></>}</h2>
          <p>{survey ? <>국가데이터처가 조사한 {survey.place} 외식 평균값과 나란히 놓고, {manwon(pay)}으로 {m} 평일 {days.length}일 가운데 몇 번 먹는지 셌어요. 식권 한 장이 하루예요.</> : <>{manwon(pay)}으로 {m} 평일 {days.length}일 가운데 몇 번 먹는지 셌어요. 식권 한 장이 하루예요.</>}</p>
          <ul className="ladder">{rows.map((r) => { const t = lasts(pay, r.price, days).times; return <li key={r.name} className={r.ai ? "ai" : undefined}><b>{r.name}</b><span className="num">{won(r.price)}</span><em className="num">{t}번</em><Tix month={month} times={t} /></li>; })}</ul>
          <p className="src">{ways.length > 0 && <>노란 식권은 {short}의 답변에서 셈한 값(<span className="nb">{board && `${dayText(board.week)} 주 측정`}</span>)</>}{ways.length > 0 && survey && ", "}{survey && <>회색 식권은 한국소비자원 <Out href={SURVEY.url}>참가격 외식비</Out>(국가데이터처, {SURVEY.month} {survey.place} 평균)</>}</p>
        </section>
        {five.price && five.list.length === 5 && <section className="pinned" aria-labelledby="five">
          <h2 id="five">{lasts(pay, five.price, days).full ? <>싼 다섯 집만 돌면 <span className="nb">{m}을 다 채워요</span></> : <>싼 다섯 집만 돌아도 <span className="nb">{dayText(lasts(pay, five.price, days).last ?? days[0])}까지</span></>}</h2>
          <p>{name} 답변에 적힌 점심 가운데 가장 싼 것을 가게마다 하나씩 골랐어요. 평균 {won(five.price)}이에요.</p>
          <PriceRows pic rows={five.list.map((c) => ({ slug: c.shop.slug, shop: c.shop.name, dish: c.dish.name, menu: c.menu.id, price: c.dish.price, upto: c.dish.upto, ais: c.ais.length, ask: c.ask }))} />
          {seated > 0 && <button type="button" className="btn dark" onClick={() => onSeat(seats)}>{seated > 1 ? `남은 ${dayCount(seated)}을` : `${"일월화수목금토"[fromKey(Object.keys(seats)[0]).getDay()]}요일을`} 이 가게로 채우기</button>}
        </section>}
        {letter && <section className="block post" aria-labelledby="letter">
          <div className="block"><h2 id="letter">회사에 낼 건의서도 써 뒀어요</h2><p>{basis!.key === "mid" ? "AI가 말한 값" : basis!.name}(하루 {won(basis!.price)})으로 셈했어요. 위에서 식대나 먹는 방법을 바꾸면 숫자도 바뀌어요. 이름만 적어서 내거나, 글로 복사해 메일에 붙여 넣으세요.</p>
          <div className="chips"><button type="button" className="btn dark" onClick={() => void copy()}><Copy size={20} aria-hidden />글 복사</button><button type="button" className="btn" onClick={() => print()}><Printer size={20} aria-hidden />인쇄하기</button>{officeForm}</div></div>
          <article className="letter" aria-label="식대 조정 건의서">
            <h2>{letter.title}</h2>
            <p className="meta">{letter.meta}</p>
            <p className="to"><span>받는 분<i /></span><span>보내는 사람<i /></span></p>
            <p className="want-pay">{letter.ask}</p>
            <h3>까닭</h3><ol>{letter.why.map((w) => <li key={w}>{w}</li>)}</ol>
            <h3>필요한 돈</h3><p className="num">{letter.sum}</p>
            <h3>참고</h3><ul>{letter.notes.map((x) => <li key={x}>{x}</li>)}<li>근거 {letter.url.replace(/^https?:\/\//, "")}</li></ul>
          </article>
        </section>}
      </div>}
      <div className="sheet plain stack">
        {ends.length > 5 && <section className="block">
          <h2>다른 동네는 언제 바닥날까</h2>
          <div className="ends">{([["먼저 바닥나는 동네", ends.slice(-4).reverse()], ["오래가는 동네", ends.slice(0, 4)]] as const).map(([head, list]) => <div key={head}><h3>{head}</h3><ol>{list.map((p) => { const x = lasts(pay, p.mid, days); return <li key={p.area}><Link href={`/area/${p.area}/pay`} prefetch={false}>{areaName(p.area)}</Link><b className="num">{x.last ? dayText(x.last) : "한 끼도 안 됨"}</b></li>; })}</ol></div>)}</div>
          <p><Link className="btn dark" href="/pay">동네 {ends.length}곳의 바닥나는 날</Link></p>
        </section>}
        <section className="block how">
          <h2>이렇게 셈했어요</h2>
          <dl>
            <div><dt>점심값</dt><dd>{price && board ? <>{asks}에 AI가 답한 글에서 한 사람 점심값 {price.n}개를 찾아 줄 세운 한가운데 값이에요. 여럿이 나눠 먹는 값과 저녁 메뉴는 뺐어요. {eul(`${name} 답변`)} 모아 둔 곳은 <Out href={GR.region(area)}>GenRank.com {name} 페이지</Out>예요.</> : <>GenRank.com이 일요일마다 AI 여섯에게 {name} 맛집을 묻고 받은 답에서 찾아요.</>}</dd></div>
            <div><dt>날짜</dt><dd>{m} 첫 평일부터 하루 한 끼씩 먹는 셈이에요. 주말과 쉬는 날은 빼고 {days.length}일이에요.</dd></div>
            <div><dt>식대</dt><dd>식사를 주지 않는 회사가 주는 식대는 한 달 20만 원까지 소득세가 없어요(<Out href={LAW.url}>{LAW.name}</Out>). 그래서 20만 원부터 보여 드려요. 넘는 돈에는 월급처럼 세금이 붙어요.</dd></div>
            <div><dt>알아 둘 것</dt><dd>AI가 맛집으로 꼽은 가게의 값이라 보통 점심보다 비쌀 수 있어요. GenRank.com의 지수나 순위가 아니라 아임헝그리가 답변에 적힌 값으로 따로 셈한 것이에요.</dd></div>
          </dl>
        </section>
      </div>
    </>
  );
}
