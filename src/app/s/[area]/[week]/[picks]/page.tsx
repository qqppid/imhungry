import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TakeAll } from "@/components/PutIn";
import { Paper, Tray } from "@/components/Tray";
import { areaName } from "@/lib/areas";
import { planMonday, seoulToday, weekText } from "@/lib/plan";
import { sharedWeek } from "@/lib/server/weeks";
import { sharePath } from "@/lib/share";
import { SITE, pageMeta } from "@/lib/site";

type Props = { params: Promise<{ area: string; week: string; picks: string }> };
export const revalidate = 86400;
export const generateStaticParams = () => [];

export async function generateMetadata(p: Props): Promise<Metadata> {
  const x = await sharedWeek(p.params);
  if (!x) return {};
  const title = `${areaName(x.area)} 점심 식단표 ${weekText(x.cells)}`, description = x.cells.map((c) => `${c.day} ${c.off ? `${c.off} 쉼` : c.title}`).join(", ");
  return pageMeta(sharePath(x.area, x.monday, x.cells), title, description, { image: null, index: false });
}
export default async function Page(p: Props) {
  const x = await sharedWeek(p.params);
  if (!x) notFound();
  const today = seoulToday(), old = x.monday < planMonday(today), name = areaName(x.area);
  return (
    <>
      <section className="lunch">
        <h1><span className="town">{name}</span>{" "}<span>점심 식단표</span></h1>
        <p className="lead">{x.lost ? `오래된 식단표라 가게 정보가 남아 있지 않아요. 대신 ${weekText(x.cells)} 식단이에요.` : `${weekText(x.cells)} 점심이에요. 팀에서 누가 골라 보냈어요. 가게와 값은 AI 여섯의 답변에서 옮겼어요.`}</p>
        <Tray cells={x.cells} today={today} />
        {!old && !x.lost ? <TakeAll area={x.area} monday={x.monday} picks={x.picks} /> : <Link className="go" href={`/area/${x.area}`}>이번 주 식단표 보기</Link>}
        <p><Link className="btn line wide" href="/towns#all">우리 동네로 새로 짜기</Link></p>
      </section>
      <div className="sheet wall stack"><section className="block post"><Paper area={x.area} cells={x.cells} url={SITE.url + (x.lost ? `/area/${x.area}` : sharePath(x.area, x.monday, x.cells))} /></section></div>
    </>
  );
}
