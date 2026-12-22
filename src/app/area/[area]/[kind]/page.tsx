import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PriceRows, rowsOf } from "@/components/Prices";
import { Source } from "@/components/Tray";
import { AREAS, AREA_BY_SLUG, KINDS, areaName, kindOf } from "@/lib/areas";
import { isLunchPrice, median } from "@/lib/found";
import { priceText, won } from "@/lib/plan";
import { loadBoard } from "@/lib/server/boards";
import { pageMeta } from "@/lib/site";

type Props = { params: Promise<{ area: string; kind: string }> };
export const revalidate = 3600;
export const generateStaticParams = () => [];

async function read({ params }: Props) {
  const { area, kind } = await params, k = kindOf(kind);
  if (!AREA_BY_SLUG.has(area) || !k) return null;
  const board = await loadBoard(area), at = board?.asks.findIndex((a) => a.kind === k.key) ?? -1;
  const rows = board && at >= 0 ? rowsOf(board, at) : [];
  const prices = rows.filter((r) => isLunchPrice(r.d, r.s)).map((r) => r.price!);
  return { area, k, name: areaName(area), board, ask: board?.asks[at], rows, mid: prices.length >= 3 ? median(prices) : null };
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
  const { area, k, name, board, ask, rows, mid } = x;
  const others = KINDS.filter((o) => o.key !== k.key && board?.asks.some((a) => a.kind === o.key)), near = AREAS.filter((a) => a.group === AREA_BY_SLUG.get(area)!.group && a.slug !== area).slice(0, 12);
  return (
    <>
      <div className="band">
        <Link className="back" href={`/area/${area}`}><ChevronLeft size={22} aria-hidden />{name} 식단표</Link>
        <h1>{name} {k.name} 점심값</h1>
        {ask && <p className="lead" style={{ marginTop: 10 }}>“{ask.text}”에 AI {ask.ais}개가 답한 가게에서 메뉴 {rows.length}개를 찾았어요.{mid && ` 한 끼 중간값은 ${won(mid)}이에요.`}</p>}
      </div>
      <div className="sheet stack">
        <section className="block">
          {rows.length > 0 && ask ? <><Source area={area} ask={ask} category /><div className="wide"><PriceRows rows={rows} /></div>
            <p className="mute small">답변에 적힌 값이라 가게에서 바뀌었을 수 있어요. 메뉴를 누르면 어떤 답변에 나왔는지 볼 수 있어요.</p></>
            : <div className="empty"><img src="/food/_custom.svg" width={128} height={128} alt="" /><p>{name}에서는 아직 {k.name} 답변을 찾지 못했어요.</p><Link className="btn dark" href={`/kind/${k.key}`}>{k.name} 있는 동네 보기</Link></div>}
        </section>
        {others.length > 0 && <section className="block"><h2>{name}의 다른 점심</h2><div className="chips">{others.map((o) => <Link key={o.key} className="chip" href={`/area/${area}/${o.key}`} prefetch={false}>{name} {o.name}</Link>)}<Link className="chip dark" href={`/area/${area}`}>이번 주 식단표</Link></div></section>}
        <section className="block"><h2>다른 동네 {k.name}</h2><div className="chips">{near.map((a) => <Link key={a.slug} className="chip" href={`/area/${a.slug}/${k.key}`} prefetch={false}>{a.name}</Link>)}<Link className="chip dark" href={`/kind/${k.key}`}>모든 동네</Link></div></section>
      </div>
    </>
  );
}
