import type { Metadata } from "next";
import Link from "next/link";
import { Bowls } from "@/components/Bowls";
import { Slats } from "@/components/Carte";
import { MyTown, TownLink } from "@/components/Mine";
import { askOf, kindOfAsk, refRow, shopPath } from "@/components/Prices";
import { TileMap } from "@/components/TileMap";
import { Food, Out } from "@/components/ui";
import { menuName } from "@/data/menus";
import { SURVEY } from "@/data/survey";
import { AREAS, GROUPS, KINDS, areaName } from "@/lib/areas";
import type { Found, Ref } from "@/lib/found";
import { eun } from "@/lib/ko";
import { heads } from "@/lib/news";
import { DAYS, GR, dayText, won } from "@/lib/plan";
import { loadFound } from "@/lib/server/boards";
import { pageMeta } from "@/lib/site";

export const revalidate = 3600;
export async function generateMetadata(): Promise<Metadata> {
  const f = await loadFound(), title = "전국 점심값 지도, 동네별 한 끼 값";
  const lo = f?.prices[0], hi = f?.prices.at(-1);
  const description = lo && hi ? `점심 한 끼 중간값은 ${areaName(lo.area)} ${won(lo.mid)}, ${areaName(hi.area)} ${won(hi.mid)}. AI 답변 ${f!.answers.toLocaleString("ko-KR")}개에서 찾은 만 원 이하 점심과 동네마다 유독 많이 나온 메뉴.` : "동네마다 점심 한 끼에 얼마나 드는지, 어떤 메뉴가 유독 많이 나오는지 AI 답변에서 찾아 견줘요.";
  return pageMeta("/towns", title, description, { image: null });
}

/** 그 말의 근거가 된 GenRank 질문 */
const Ask = ({ r }: { r: Ref }) => <Out href={GR.question(r.ask)}>{areaName(r.area)} {kindOfAsk(r.ask)?.name} 질문</Out>;
const Category = () => <Out href={GR.category("places-dining")}>식당 카테고리</Out>;
const n = (x: number) => x.toLocaleString("ko-KR");

export default async function Page() {
  const f = await loadFound();
  return (
    <>
      <div className="band">
        <h1>전국 점심값 지도</h1>
        <p className="lead" style={{ marginTop: 12, maxWidth: "40em" }}>{f ? <>AI 여섯이 답한 동네 {f.areas}곳, 가게 {n(f.shops)}곳의 메뉴와 값을 한데 모았어요. 타일을 누르면 그 동네의 이번 주 식단표가 열려요.</> : <>AI 여섯이 답한 동네 가게와 값을 견주는 곳이에요.</>}</p>
        {f && <p className="src from">출처 <Out href={GR.category("places-dining")}>GenRank.com 식당 카테고리</Out>의 동네 맛집 질문 {f.asks}개 · <span className="nb">{dayText(f.week)} 주 측정</span></p>}
      </div>
      {f && <Facts f={f} />}
      <div className={f ? "sheet plain stack" : "sheet stack"}>
        {f ? <More f={f} /> : <div className="empty"><img src="/food/_custom.svg" width={128} height={128} alt="" /><p>동네 답변을 모으는 중이에요. 식단표는 지금도 볼 수 있어요.</p><Link className="btn dark" href="/">식단표 보기</Link></div>}
        <section className="block" id="all">
          <h2>동네 {AREAS.length}곳의 식단표</h2>
          <div className="groups">{GROUPS.map((g) => <div key={g}><h3>{g}</h3><div className="chips">{AREAS.filter((a) => a.group === g).map((a) => <TownLink key={a.slug} slug={a.slug}>{a.name}</TownLink>)}</div></div>)}
            <div><h3>업종</h3><div className="chips">{KINDS.map((k) => <Link key={k.key} className={`chip sign-${k.key}`} href={`/kind/${k.key}`}>{k.name}</Link>)}</div></div></div>
        </section>
      </div>
    </>
  );
}

function Facts({ f }: { f: Found }) {
  const { prices } = f, lo = prices[0], hi = prices.at(-1), { by, full } = f.agree, named = by.reduce((a, b) => a + b, 0), week = <span className="nb">{dayText(f.week)} 주 측정</span>;
  const Ends = ({ name, list }: { name: string; list: Found["prices"] }) => <div><h3>{name}</h3><ol>{list.map((p) => <li key={p.area}><Link href={`/area/${p.area}`} prefetch={false}>{areaName(p.area)}</Link><b className="num">{won(p.mid)}</b></li>)}</ol></div>;
  return <>
    {prices.length > 1 && <div className="sheet wall map">
      <TileMap prices={prices} />
      <section className="pinned" aria-labelledby="price">
        <h2 id="price">한 끼 {won(lo.mid)}부터 {won(hi!.mid)}까지</h2>
        <p>동네마다 답변에 적힌 점심값을 줄 세웠을 때 한가운데 있는 값(중간값)이에요. 값이 다섯 개 이상 나온 {prices.length}곳만 적었고, 2천 원마다 타일 색이 짙어져요.</p>
        <MyTown prices={prices.map(({ area, mid }) => ({ area, mid }))} />
        <div className="ends"><Ends name="싼 동네" list={prices.slice(0, 5)} /><Ends name="비싼 동네" list={prices.slice(-5).reverse()} /></div>
        <Bowls list={prices.map((p) => ({ key: p.area, name: areaName(p.area), price: p.mid }))} what="동네" counter="곳" />
        <p><Link className="btn dark" href="/pay">동네마다 식대가 바닥나는 날</Link></p>
        <p>중간값이 가장 낮은 {areaName(lo.area)}에서 제일 싼 한 끼는 <Link href={shopPath(lo.low.shop)} prefetch={false}>{lo.low.name}</Link>의 {lo.low.dish}, {won(lo.low.price)}이에요.</p>
        <p className="src">출처 GenRank.com <Ask r={lo.low} />, <Ask r={hi!.low} /> 등 동네 맛집 질문 {f.asks}개 · {week}</p>
      </section>
    </div>}
    {named > 0 && <div className="sheet plain stack"><section className="block split up" id="agree">
      <div className="block"><h2>{full.length ? `여섯이 모두 말한 가게는 ${full.length}곳뿐` : "여섯이 모두 말한 가게는 없었어요"}</h2>
        <p>AI 여섯에게 똑같은 질문을 했는데 가게 {n(named)}곳 가운데 {n(by[1])}곳({Math.round((by[1] / named) * 100)}%)은 AI 하나만 말했어요. 한 AI에게만 물으면 다른 AI가 말한 가게는 모르고 지나가요.</p>
        <ul className="agree" aria-label="몇 개의 AI가 같은 가게를 말했는지">{by.map((count, i) => i > 0 && <li key={i} className={i === by.length - 1 ? "all" : undefined}><span>{["", "하나만", "둘이", "셋이", "넷이", "다섯이", "여섯 모두"][i]}</span><i style={{ width: `calc(4px + (100% - 80px) * ${(count / Math.max(...by)).toFixed(4)})` }} /><b className="num">{n(count)}곳</b></li>)}</ul>
        <p className="src">출처 GenRank.com <Category /> · {week}. 같은 가게로 묶인 이름끼리 셌고, 많이 말했다고 더 맛있다는 뜻은 아니에요.</p></div>
      {full.length > 0 && <ul className="signs">{full.slice(0, 6).map((r) => <li key={r.shop}><Link className={`sign ${kindOfAsk(r.ask)?.key ?? "nation"}`} href={shopPath(r.shop)} prefetch={false}><span>{areaName(r.area)}</span><strong>{r.name}</strong><span>{r.dish}{r.price ? ` ${won(r.price)}` : ""}</span></Link><p className="src">GenRank <Ask r={r} /></p></li>)}</ul>}
    </section></div>}
    <Letter f={f} />
    {f.ten.length > 0 && <Slats id="ten" title="만 원으로 되는 점심" lead="메뉴마다 가장 싼 곳부터 골랐어요. 나눠 먹는 요리와 저녁 메뉴는 뺐어요."
      cols={KINDS.map((k) => ({ key: k.key, name: k.name, rows: f.ten.filter((r) => kindOfAsk(r.ask)?.key === k.key).slice(0, 7).map(refRow), source: <p className="src">출처 GenRank.com <Out href={GR.category(k.leaf)}>{k.name} 식당 카테고리</Out> · {week}</p> })).filter((c) => c.rows.length)} />}
  </>;
}

const Bar = ({ name, share, text, on }: { name: string; share: number; text: string; on?: boolean }) => <li className={on ? "all" : undefined}><span>{name}</span><i style={{ width: `calc(4px + (100% - var(--side)) * ${share.toFixed(4)})` }} /><b className="num">{text}</b></li>;
/** 동네별 화면의 소식지. 답변을 다 모아 세거나 국가 조사와 맞대야 나오는 것만 적는다. */
function Letter({ f }: { f: Found }) {
  const { jajang: j, told, rest } = f, week = <span className="nb">{dayText(f.week)} 주 측정</span>, most = told[0] ? told[0].priced / told[0].shops : 0, none = told.filter((t) => !t.priced), top = Math.max(...rest.by), shut = rest.shops >= 20;
  if (!j && !told.length && !shut) return null;
  return (
    <div className="sheet wall stack"><section className="news" aria-label="전국 점심 소식">
      <header><span>{dayText(f.week)} 주 답변</span><h2>전국 점심 소식</h2><span>가게 {n(f.shops)}곳을 셈</span></header>
      <div className="cols">
        {j && <article className="big" id="jajang">
          <h3>{heads.jajang(j).split(", ").map((s, i) => <span key={s}>{s}{!i && ","}</span>)}</h3>
          <p>답변에 적힌 그냥 짜장면 {j.n}그릇의 평균은 <b className="nb">{won(j.mean)}</b>이에요. 국가데이터처가 같은 <span className="nb">시·도</span>에서 조사한 평균은 <b className="nb">{won(j.survey)}</b>이고, 지역 평균보다 비싼 집이 {j.over}곳, 같거나 싼 집이 {j.n - j.over}곳이었어요.</p>
          <Bowls list={j.all.map((price, i) => ({ key: `${i}`, name: "짜장면", price }))} mid={j.survey} midName="국가 조사" what="짜장면집" counter="곳" />
          {j.fancy.n > j.n && j.fancy.mid > j.survey && <p>그런데 값까지 적힌 짜장은 간짜장, 쟁반짜장 같은 쪽이 {j.fancy.n}그릇으로 더 많아요. 이쪽 중간값은 {won(j.fancy.mid)}이라, 그대로 시키면 조사한 짜장면보다 {won(Math.round((j.fancy.mid - j.survey) / 100) * 100)}쯤 더 내는 셈이에요.</p>}
          <p className="src">가장 싼 곳은 <Link href={shopPath(j.low.shop)} prefetch={false}>{j.low.name}</Link> {won(j.low.price)}, 가장 비싼 곳은 <Link href={shopPath(j.high.shop)} prefetch={false}>{j.high.name}</Link> {won(j.high.price)}. 출처 GenRank.com <Ask r={j.low} />, <Ask r={j.high} /> 등 <Out href={GR.category("places-dining-chinese")}>중식 식당 카테고리</Out> · {week}. 조사 평균은 한국소비자원 <Out href={SURVEY.url}>참가격 외식비</Out>(국가데이터처, {SURVEY.month})</p>
        </article>}
        {told.length > 0 && <article id="told">
          <h3>{heads.told(told)}</h3>
          <p>똑같이 맛집을 물었을 때 가게를 말하면서 값도 적은 비율이에요.{none.length > 0 && ` ${none.map((t) => eun(t.ai)).join(" ")} 가게 ${n(none.reduce((a, t) => a + t.shops, 0))}곳을 말했지만 값은 찾지 못했어요.`} 점심값이 궁금하면 위쪽 AI에게 묻는 게 빨라요.</p>
          <ul className="agree wide">{told.map((t) => <Bar key={t.ai} name={t.ai} share={most ? t.priced / t.shops / most : 0} text={`${Math.round((t.priced / t.shops) * 100)}%`} on={t.priced / t.shops > 0.2} />)}</ul>
          <p className="src">출처 GenRank.com <Category /> · {week}. 답변에서 찾은 값만 셌고, 답이 더 정확하다는 뜻은 아니에요.</p>
        </article>}
        {shut && <article id="rest">
          <h3>{heads.rest(rest)}</h3>
          <p>평일에 하루 이상 점심을 쉰다고 적힌 가게 {n(rest.shops)}곳을 요일마다 셌어요. 식단표는 그날 쉬는 집을 그 요일 칸에 넣지 않아요.</p>
          <ul className="agree days5">{DAYS.map((d, i) => <Bar key={d} name={d} share={rest.by[i + 1] / top} text={`${rest.by[i + 1]}곳`} on={rest.by[i + 1] === top} />)}</ul>
          <p className="src">출처 GenRank.com <Category /> · {week}</p>
        </article>}
      </div>
    </section></div>
  );
}

function More({ f }: { f: Found }) {
  const top = Math.max(...f.gaps.map((g) => g.high.price), 1), few = f.rare.find((r) => r.shops > 0 && r.shops < 10), week = <span className="nb">{dayText(f.week)} 주 측정</span>;
  return <>
    {f.signatures.length > 0 && <section className="block">
      <h2>이 동네는 이 메뉴</h2>
      <p className="mute">다른 동네에 견줘 유독 여러 가게에서 나온 메뉴예요.</p>
      <ul className="menus few">{f.signatures.slice(0, 10).map((s) => <li key={s.area}><Link href={`/area/${s.area}`} prefetch={false}><Food id={s.menu} size={220} eager /><strong>{eun(areaName(s.area))} {menuName(s.menu)}</strong><span>가게 {s.shops}곳, 다른 동네의 {s.times}배</span></Link>
        <p className="src">{s.ref.name} {s.ref.dish} · GenRank <Ask r={s.ref} /></p></li>)}</ul>
      <p className="src">출처 GenRank.com · {week}</p>
    </section>}
    {f.gaps.length > 0 && <section className="block">
      <h2>같은 메뉴인데 값은 이만큼</h2>
      <p className="mute">노란 막대는 가장 싼 곳부터 비싼 곳까지, 검은 눈금은 중간값이에요.</p>
      <ul className="gaps few">{f.gaps.slice(0, 8).map((g) => <li key={g.menu}>
        <Link href={`/menu/${g.menu}`}><Food id={g.menu} size={72} eager /><strong>{menuName(g.menu)}<small className="num">{g.n}곳, 중간값 {won(g.mid)}</small></strong></Link>
        <i aria-hidden="true"><b style={{ left: `${(g.low.price / top) * 100}%`, right: `${100 - (g.high.price / top) * 100}%` }} /><u style={{ left: `${(g.mid / top) * 100}%` }} /></i>
        <p className="src"><span className="num">{won(g.low.price)}</span> {g.low.name}(<Ask r={g.low} />) <br /><span className="num">{won(g.high.price)}</span> {g.high.name}(<Ask r={g.high} />)</p></li>)}</ul>
      <p className="src">출처 GenRank.com · {week}</p>
    </section>}
    {f.rare.length > 0 && f.areas >= 10 && <section className="block">
      <h2>{few ? `AI가 말한 ${menuName(few.menu)} 가게는 ${few.shops}곳뿐` : "맛집 답변에는 드문 메뉴"}</h2>
      <p className="mute">흔히 먹는데 한식, 중식, 일식, 양식 맛집을 물었을 때는 드물게 나온 메뉴예요. 답변에 나온 가게 {n(f.shops)}곳을 통틀어 센 수예요.</p>
      <div className="chips">{f.rare.map((r) => <Link key={r.menu} className="chip" href={`/menu/${r.menu}`} prefetch={false}>{menuName(r.menu)}<span className="num mute">{r.shops ? `${r.shops}곳` : "없음"}</span></Link>)}</div>
      <p className="src">출처 GenRank.com <Category /> · {week}. 이 화면의 중간값, 배수, 가게 수는 GenRank.com의 순위가 아니라 아임헝그리가 답변 문장에서 찾아 셈한 것이에요.</p>
    </section>}
  </>;
}
