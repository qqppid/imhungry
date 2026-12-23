import type { Metadata } from "next";
import Link from "next/link";
import { AREAS, AREA_BY_SLUG, areaName } from "@/lib/areas";
import { addDays } from "@/lib/date";
import { newsOf } from "@/lib/news";
import { costText, seoulToday, weekText } from "@/lib/plan";
import { loadBoards, loadFound, loadMids } from "@/lib/server/boards";
import { loadArea, plainWeek } from "@/lib/server/weeks";
import { pageMeta } from "@/lib/site";
import { Carte } from "./Carte";
import { News } from "./News";
import { Week } from "./Week";

export async function areaMeta(area: string): Promise<Metadata> {
  const { cells } = await plainWeek(area), name = areaName(area);
  const menu = cells.map((c) => `${c.day} ${c.off ? `${c.off} 쉼` : `${c.title}${c.pick ? `(${[c.pick.shop.name, costText(c.pick)].filter(Boolean).join(" ")})` : ""}`}`).join(", ");
  const title = `${name} 점심 식단표 ${weekText(cells)}`;
  return pageMeta(`/area/${area}`, title, `구내식당 없는 회사의 ${name} 점심. ${menu}.`, { image: null });
}

export async function AreaView({ area }: { area: string }) {
  const [{ board, brands }, found, mids] = await Promise.all([loadArea(area), loadFound(), loadMids()]);
  const before = board && (await loadBoards(area, addDays(board.week, -1), 1))[0], price = new Map(found?.prices.map((p) => [p.area, p.mid])), here = found?.prices.find((p) => p.area === area);
  const near = AREAS.filter((a) => a.group === AREA_BY_SLUG.get(area)!.group && a.slug !== area);
  return (
    <Week key={area} area={area} board={board} brands={brands} today={seoulToday()} price={here ? { mid: here.mid, n: here.n } : null} mids={mids}
      news={board && <News area={area} board={board} facts={newsOf(area, board, before ?? null, found, seoulToday())} />}
      carte={board && <Carte area={area} board={board} />}>
      <section className="block">
        <h2>가까운 동네 식단표</h2>
        <ul className="near">{near.slice(0, 12).map((a) => <li key={a.slug}><Link href={`/area/${a.slug}`} prefetch={false}><b>{a.name}</b><span className="num">{price.has(a.slug) ? `한 끼 ${price.get(a.slug)!.toLocaleString("ko-KR")}` : "값 적음"}</span></Link></li>)}</ul>
        <p><Link className="btn dark" href="/towns">동네 {AREAS.length}곳 모두 보기</Link></p>
      </section>
    </Week>
  );
}
