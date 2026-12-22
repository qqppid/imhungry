import type { Metadata } from "next";
import Link from "next/link";
import { TownLink } from "@/components/Mine";
import { PriceRows, askOf, kindOfAsk, refRow } from "@/components/Prices";
import { Food } from "@/components/ui";
import { MENU_BY_ID } from "@/data/menus";
import { AREAS, GROUPS, KINDS, areaName } from "@/lib/areas";
import type { Found, Ref } from "@/lib/found";
import { eun } from "@/lib/ko";
import { GR, dayText, won } from "@/lib/plan";
import { loadFound } from "@/lib/server/boards";
import { pageMeta } from "@/lib/site";

export const revalidate = 3600;
export async function generateMetadata(): Promise<Metadata> {
  const f = await loadFound(), title = "동네별 점심값";
  const lo = f?.prices[0], hi = f?.prices.at(-1);
  const description = lo && hi ? `점심 한 끼 중간값은 ${areaName(lo.area)} ${won(lo.mid)}, ${areaName(hi.area)} ${won(hi.mid)}. AI 답변 ${f!.answers.toLocaleString("ko-KR")}개에서 찾은 만 원 이하 점심과 동네마다 유독 많이 나온 메뉴.` : "동네마다 점심 한 끼에 얼마나 드는지, 어떤 메뉴가 유독 많이 나오는지 AI 답변에서 찾아 견줘요.";
  return pageMeta("/towns", title, description, { image: null });
}

const menuName = (id: string) => MENU_BY_ID.get(id)?.name ?? id;
/** 그 말의 근거가 된 GenRank 질문 */
const Ask = ({ r }: { r: Ref }) => <a href={GR.question(askOf(r))} target="_blank" rel="noopener">{areaName(r.area)} {kindOfAsk(r.ask)?.name} 질문</a>;

export default async function Page() {
  const f = await loadFound();
  return (
    <>
      <div className="band">
        <h1>동네마다 점심이 달라요</h1>
        <p className="lead" style={{ marginTop: 12, maxWidth: "40em" }}>{f ? <>AI 여섯이 쓴 동네 맛집 답변 {f.answers.toLocaleString("ko-KR")}개에서 가게 {f.shops.toLocaleString("ko-KR")}곳의 메뉴 {f.dishes.toLocaleString("ko-KR")}개를 찾아 견줬어요.</> : <>AI 여섯이 답한 동네 가게와 값을 견주는 곳이에요.</>}</p>
      </div>
      <div className="sheet stack">
        {f ? <><Facts f={f} /><p className="mute small">중간값, 배수, 만 원 이하 목록은 GenRank.com의 순위가 아니라 아임헝그리가 답변 문장에서 값을 찾아 셈한 것이에요. 값은 가게에서 바뀌었을 수 있어요.</p></> : <div className="empty"><img src="/food/_custom.svg" width={128} height={128} alt="" /><p>동네 답변을 모으는 중이에요. 식단표는 지금도 볼 수 있어요.</p><Link className="btn dark" href="/">식단표 보기</Link></div>}
        <section className="block" id="all">
          <h2>동네 {AREAS.length}곳의 식단표</h2>
          {GROUPS.map((g) => <div className="block" style={{ gap: 10 }} key={g}><h3>{g}</h3><div className="chips">{AREAS.filter((a) => a.group === g).map((a) => <TownLink key={a.slug} slug={a.slug}>{a.name}</TownLink>)}</div></div>)}
          <h3>업종으로 보기</h3>
          <div className="chips">{KINDS.map((k) => <Link key={k.key} className="chip" href={`/kind/${k.key}`}>{k.name}</Link>)}</div>
        </section>
      </div>
    </>
  );
}

function Facts({ f }: { f: Found }) {
  // 천 원 단위로 묶어 줄기-잎처럼 세운다
  const bands = [...new Set(f.prices.map((p) => Math.floor(p.mid / 1000)))].map((k) => ({ k, list: f.prices.filter((p) => Math.floor(p.mid / 1000) === k) }));
  const lo = f.prices[0], hi = f.prices.at(-1), top = Math.max(...f.gaps.map((g) => g.high.price), 1), few = f.rare.find((r) => r.shops > 0 && r.shops < 10), week = `${dayText(f.week)} 주 측정`;
  return <>
    {f.prices.length > 1 && <section className="block">
      <h2>점심 한 끼, {areaName(lo.area)} {won(lo.mid)}부터 {areaName(hi!.area)} {won(hi!.mid)}까지</h2>
      <p className="mute">동네마다 답변에 적힌 점심값을 싼 것부터 줄 세웠을 때 한가운데 있는 값(중간값)이에요. 값이 다섯 개 이상 나온 동네만 넣었어요.</p>
      <div className="stems">{bands.map(({ k, list }) => <div key={k}><b className="num">{k >= 10 ? `${Math.floor(k / 10)}만${k % 10 ? ` ${k % 10}천` : ""}` : `${k}천`} 원대</b>
        <div className="chips">{list.map((p) => <TownLink key={p.area} slug={p.area}>{areaName(p.area)}<span className="num">{p.mid.toLocaleString("ko-KR")}</span></TownLink>)}</div></div>)}</div>
      <p className="src">가장 싼 메뉴는 {areaName(lo.area)} {lo.low.name}의 {lo.low.dish} {won(lo.low.price)}. 출처 GenRank.com <Ask r={lo.low} /> 등 동네 맛집 질문 {f.asks}개 · {week}</p>
    </section>}
    {f.ten.length > 0 && <section className="block">
      <h2>만 원으로 되는 점심</h2>
      <p className="mute">메뉴마다 가장 싼 곳부터예요. 나눠 먹는 요리와 저녁 메뉴는 뺐어요.</p>
      <div className="wide"><PriceRows rows={f.ten.slice(0, 12).map(refRow)} /></div>
      {f.ten.length > 12 && <details><summary className="btn small">{f.ten.length - 12}개 더 보기</summary><div className="wide"><PriceRows rows={f.ten.slice(12).map(refRow)} /></div></details>}
    </section>}
    {f.signatures.length > 0 && <section className="block">
      <h2>이 동네는 이 메뉴</h2>
      <p className="mute">다른 동네에 견줘 유독 여러 가게에서 나온 메뉴예요.</p>
      <ul className="menus">{f.signatures.slice(0, 10).map((s) => <li key={s.area}><Link href={`/area/${s.area}`} prefetch={false}><Food id={s.menu} size={220} eager /><strong>{eun(areaName(s.area))} {menuName(s.menu)}</strong><span>가게 {s.shops}곳, 다른 동네의 {s.times}배</span></Link>
        <p className="src">{s.ref.name} {s.ref.dish} · GenRank <Ask r={s.ref} /></p></li>)}</ul>
      <p className="src">출처 GenRank.com · {week}</p>
    </section>}
    {f.gaps.length > 0 && <section className="block">
      <h2>같은 메뉴인데 값은 이만큼</h2>
      <p className="mute">노란 막대는 가장 싼 곳부터 비싼 곳까지, 검은 눈금은 중간값이에요.</p>
      <ul className="gaps">{f.gaps.slice(0, 8).map((g) => <li key={g.menu}>
        <Link href={`/menu/${g.menu}`}><Food id={g.menu} size={72} eager /><strong>{menuName(g.menu)}<small className="num">{g.n}곳, 중간값 {won(g.mid)}</small></strong></Link>
        <i aria-hidden="true"><b style={{ left: `${(g.low.price / top) * 100}%`, right: `${100 - (g.high.price / top) * 100}%` }} /><u style={{ left: `${(g.mid / top) * 100}%` }} /></i>
        <p className="src"><span className="num">{won(g.low.price)}</span> {g.low.name}(<Ask r={g.low} />) <br /><span className="num">{won(g.high.price)}</span> {g.high.name}(<Ask r={g.high} />)</p></li>)}</ul>
      <p className="src">출처 GenRank.com · {week}</p>
    </section>}
    {f.rare.length > 0 && f.areas >= 10 && <section className="block">
      <h2>{few ? `AI가 말한 ${menuName(few.menu)} 가게는 ${few.shops}곳뿐` : "맛집 답변에는 드문 메뉴"}</h2>
      <p className="mute">흔히 먹는데 한식, 중식, 일식, 양식 맛집을 물었을 때는 드물게 나온 메뉴예요. 답변에 나온 가게 {f.shops.toLocaleString("ko-KR")}곳을 통틀어 센 수예요.</p>
      <div className="chips">{f.rare.map((r) => <Link key={r.menu} className="chip" href={`/menu/${r.menu}`} prefetch={false}>{menuName(r.menu)}<span className="num mute">{r.shops ? `${r.shops}곳` : "없음"}</span></Link>)}</div>
      <p className="src">출처 GenRank.com <a href={GR.category("places-dining")} target="_blank" rel="noopener">식당 카테고리</a> · {week}</p>
    </section>}
  </>;
}
