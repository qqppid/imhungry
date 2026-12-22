import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
  const found = await loadKind(k.key), rows = [...(found?.rows ?? [])].sort((a, b) => (a.mid ?? 1e9) - (b.mid ?? 1e9) || b.shops - a.shops);
  return (
    <>
      <div className="band"><Link className="back" href="/towns"><ChevronLeft size={22} aria-hidden />동네별 점심</Link><h1>동네마다 {k.name}</h1>
        {found && <p className="lead" style={{ marginTop: 10 }}>한 끼 중간값이 낮은 동네부터예요. 이름 아래는 그 동네에서 가장 여러 AI가 말한 메뉴예요.</p>}</div>
      <div className="sheet stack">
        <section className="block">
          {found ? <>
            <p className="src">출처 GenRank.com <a href={GR.category(k.leaf)} target="_blank" rel="noopener">{k.name} 식당 카테고리</a> · {dayText(found.week)} 주 측정</p>
            <div className="wide"><ul className="price">{rows.map((r) => (
              <li key={r.area}><Link href={`/area/${r.area}/${k.key}`} prefetch={false}><b>{areaName(r.area)}</b><i /><em className="num">{r.mid ? won(r.mid) : "값 적음"}</em></Link>
                <small>{r.best.dish}, {r.best.name} · 가게 {r.shops}곳 · <a href={GR.question({ slug: r.ask, hidden: r.hidden, kind: k.key })} target="_blank" rel="noopener">GenRank 질문</a></small></li>))}</ul></div>
            <p className="mute small">적힌 것은 중간값이에요. 값이 세 개 이상 나온 동네만 셈했어요.</p></>
            : <div className="empty"><img src="/food/_custom.svg" width={128} height={128} alt="" /><p>아직 {k.name} 답변을 받지 못했어요.</p><Link className="btn dark" href="/">식단표 보기</Link></div>}
        </section>
        <section className="block"><h2>다른 업종</h2><div className="chips">{KINDS.filter((o) => o.key !== k.key).map((o) => <Link key={o.key} className="chip" href={`/kind/${o.key}`}>{o.name}</Link>)}</div></section>
      </div>
    </>
  );
}
