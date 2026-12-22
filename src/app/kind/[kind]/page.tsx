import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bowls } from "@/components/Bowls";
import { Sign } from "@/components/Sign";
import { Food } from "@/components/ui";
import { KINDS, areaName, kindOf } from "@/lib/areas";
import { GR, dayText, won } from "@/lib/plan";
import { loadKind } from "@/lib/server/boards";
import { pageMeta } from "@/lib/site";

type Props = { params: Promise<{ kind: string }> };
export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => KINDS.map((k) => ({ kind: k.key }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const k = kindOf((await params).kind)!, found = await loadKind(k.key), title = `${k.name} 점심값, 동네끼리 보기`;
  const description = found ? `${found.rows.slice(0, 6).map((r) => `${areaName(r.area)} ${r.best.dish}(${r.best.name})`).join(", ")} 등 동네 ${found.rows.length}곳의 ${k.name} 점심 메뉴와 한 끼 값.` : `동네마다 다른 ${k.name} 점심 메뉴와 한 끼 값.`;
  return pageMeta(`/kind/${k.key}`, title, description, { image: null });
}
export default async function Page({ params }: Props) {
  const k = kindOf((await params).kind);
  if (!k) notFound();
  const found = await loadKind(k.key), rows = [...(found?.rows ?? [])].sort((a, b) => (a.mid ?? 1e9) - (b.mid ?? 1e9) || b.shops - a.shops), paid = rows.filter((r) => r.mid);
  const source = found && <p className="src">출처 GenRank.com <a href={GR.category(k.leaf)} target="_blank" rel="noopener">{k.name} 식당 카테고리</a> · <span className="nb">{dayText(found.week)} 주 측정</span></p>;
  return (
    <>
      <Sign kind={k.key} back={{ href: "/towns", text: "동네별 점심" }} over="동네끼리 견주는" title={`${k.name} 점심값`} under={found ? `동네 ${found.rows.length}곳, 가게 ${found.rows.reduce((n, r) => n + r.shops, 0).toLocaleString("ko-KR")}곳` : undefined} dishes={rows.map((r) => r.best.menu)} />
      <div className="sheet stack">
        {found ? <>
          {paid.length > 1 && <section className="block split">
            <div className="block"><h2>{areaName(paid[0].area)} {won(paid[0].mid!)}부터 {areaName(paid.at(-1)!.area)} {won(paid.at(-1)!.mid!)}까지</h2>
              <p>동네마다 {k.name} 답변에 적힌 점심값을 줄 세웠을 때 한가운데 값이에요. 값이 세 개 이상 나온 동네 {paid.length}곳만 셈했어요.</p>{source}</div>
            <Bowls list={paid.map((r) => ({ key: r.area, name: areaName(r.area), price: r.mid! }))} what="동네" counter="곳" />
          </section>}
          <section className="block"><h2>싼 동네부터</h2><p className="mute">이름 아래는 그 동네에서 가장 여러 AI가 말한 {k.name} 메뉴예요. 누르면 그 동네 차림표가 열려요.</p>{paid.length < 2 && source}
            <ul className="towns">{rows.map((r) => (
              <li key={r.area}><Food id={r.best.menu} size={64} /><div><Link href={`/area/${r.area}/${k.key}`} prefetch={false}><b>{areaName(r.area)}</b><em className="num">{r.mid ? won(r.mid) : "값 적음"}</em></Link>
                <small>{r.best.dish}, {r.best.name}</small><small><a href={GR.question(r.ask)} target="_blank" rel="noopener">GenRank {areaName(r.area)} {k.name} 질문</a></small></div></li>))}</ul></section>
        </> : <div className="empty"><img src="/food/_custom.svg" width={128} height={128} alt="" /><p>아직 {k.name} 답변을 받지 못했어요.</p><Link className="btn dark" href="/">식단표 보기</Link></div>}
        <section className="block"><h2>다른 업종</h2><div className="chips">{KINDS.filter((o) => o.key !== k.key).map((o) => <Link key={o.key} className={`chip sign-${o.key}`} href={`/kind/${o.key}`}>{o.name}</Link>)}</div></section>
      </div>
    </>
  );
}
