import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bowls } from "@/components/Bowls";
import { Bands, rowsOf } from "@/components/Prices";
import { Sign } from "@/components/Sign";
import { Source } from "@/components/Tray";
import { AREAS, AREA_BY_SLUG, KINDS, areaName, kindOf } from "@/lib/areas";
import { isLunchPrice, median } from "@/lib/found";
import { eun } from "@/lib/ko";
import { priceText, won } from "@/lib/plan";
import { loadBoard, loadKind } from "@/lib/server/boards";
import { pageMeta } from "@/lib/site";

type Props = { params: Promise<{ area: string; kind: string }> };
export const revalidate = 3600;
export const generateStaticParams = () => [];

async function read({ params }: Props) {
  const { area, kind } = await params, k = kindOf(kind);
  if (!AREA_BY_SLUG.has(area) || !k) return null;
  const board = await loadBoard(area), at = board?.asks.findIndex((a) => a.kind === k.key) ?? -1;
  const rows = board && at >= 0 ? rowsOf(board, at) : [], paid = rows.filter((r) => isLunchPrice(r.d, r.s));
  return { area, k, name: areaName(area), board, ask: board?.asks[at], rows, paid, mid: paid.length >= 3 ? median(paid.map((r) => r.price!)) : null };
}
export async function generateMetadata(p: Props): Promise<Metadata> {
  const x = await read(p);
  if (!x) return {};
  const title = `${x.name} ${x.k.name} 점심 메뉴와 값`, top = x.rows.slice(0, 5).map((r) => `${r.dish} ${r.price ? priceText(r) : ""}(${r.shop})`.replace(" (", "(")).join(", ");
  const description = x.rows.length ? `${top} 외 ${Math.max(0, x.rows.length - 5)}개. AI ${x.ask!.ais}개가 답한 ${x.name} ${x.k.name} 가게의 점심 메뉴와 값.` : `${x.name} ${x.k.name} 가게의 점심 메뉴와 값.`;
  return pageMeta(`/area/${x.area}/${x.k.key}`, title, description, { image: null, index: x.rows.length > 0 });
}
export default async function Page(p: Props) {
  const x = await read(p);
  if (!x) notFound();
  const { area, k, name, board, ask, rows, paid, mid } = x, shops = new Set(rows.map((r) => r.slug)).size;
  const others = KINDS.filter((o) => o.key !== k.key && board?.asks.some((a) => a.kind === o.key));
  const all = (await loadKind(k.key))?.rows ?? [], mids = new Map(all.map((r) => [r.area, r.mid])), near = AREAS.filter((a) => a.group === AREA_BY_SLUG.get(area)!.group && a.slug !== area && mids.has(a.slug)).slice(0, 12);
  const priced = all.flatMap((r) => (r.mid ? [r.mid] : [])), up = mid ? priced.filter((n) => n > mid).length : 0, down = mid ? priced.filter((n) => n < mid).length : 0;
  return (
    <>
      <Sign kind={k.key} back={{ href: `/area/${area}`, text: `${name} 식단표` }} over="점심 메뉴와 값" title={`${name} ${k.name}`} under={ask && rows.length > 0 ? `가게 ${shops}곳, 메뉴 ${rows.length}개` : undefined} dishes={rows.map((r) => r.menu)} />
      <div className="sheet stack">
        {rows.length > 0 && ask ? <>
          {paid.length > 0 && <section className="block split">
            <div className="block"><h2>{mid ? `한 끼 ${won(mid)}쯤이에요` : `값이 적힌 점심은 ${paid.length}개예요`}</h2>
              <p>{mid ? <>값이 적힌 점심 {paid.length}개를 줄 세웠을 때 한가운데 값이에요. {priced.length > 5 && `동네끼리 ${k.name}만 견주면 더 싼 곳이 ${down}곳, 더 비싼 곳이 ${up}곳이에요.`}</> : "세 개는 있어야 중간값을 말할 수 있어서 셈하지 않았어요."}</p>
              <Source area={area} ask={ask} category /></div>
            <Bowls list={paid.map((r) => ({ key: r.slug + r.dish, name: `${r.shop} ${r.dish}`, price: r.price! }))} mid={mid} what="메뉴" />
          </section>}
          <section className="block"><h2>{name} {k.name} 차림표</h2><p className="mute">AI 여럿이 “{ask.text}”에 답한 글에서 옮겼어요. 메뉴를 누르면 어떤 문장이었는지 볼 수 있어요. 여럿이 먹는 값은 한 사람 몫으로 나눠서 묶었고, 값은 가게에서 바뀌었을 수 있어요.</p>{!paid.length && <Source area={area} ask={ask} category />}<Bands rows={rows} /></section>
        </> : <div className="empty"><img src="/food/_custom.svg" width={128} height={128} alt="" /><p>{name}에서는 아직 {k.name} 답변을 찾지 못했어요.</p><Link className="btn dark" href={`/kind/${k.key}`}>{k.name} 있는 동네 보기</Link></div>}
        {others.length > 0 && <section className="block"><h2>{name}에서 다른 걸 먹는다면</h2><div className="chips">{others.map((o) => <Link key={o.key} className={`chip sign-${o.key}`} href={`/area/${area}/${o.key}`} prefetch={false}>{name} {o.name}</Link>)}<Link className="chip dark" href={`/area/${area}`}>이번 주 식단표</Link></div></section>}
        <section className="block"><h2>다른 동네 {eun(k.name)} 얼마일까요</h2>
          {near.length > 0 && <ul className="near">{near.map((a) => <li key={a.slug}><Link href={`/area/${a.slug}/${k.key}`} prefetch={false}><b>{a.name}</b><span className="num">{mids.get(a.slug) ? `한 끼 ${mids.get(a.slug)!.toLocaleString("ko-KR")}` : "값 적음"}</span></Link></li>)}</ul>}
          <p><Link className="btn dark" href={`/kind/${k.key}`}>모든 동네 {k.name}</Link></p></section>
      </div>
    </>
  );
}
