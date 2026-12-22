import { ArrowUpRight, ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PutIn } from "@/components/PutIn";
import { Source, askName } from "@/components/Tray";
import { Food } from "@/components/ui";
import { allergyText, wordAllergens } from "@/data/dishes";
import { MENU_BY_ID } from "@/data/menus";
import { NATION, areaName, kindOf } from "@/lib/areas";
import { atNight, servesLunch } from "@/lib/found";
import { tie } from "@/lib/ko";
import { priceText, rangeText } from "@/lib/plan";
import { loadShop } from "@/lib/server/boards";
import { pageMeta } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };
export const revalidate = 3600;
export const generateStaticParams = () => [];
const read = async (p: Props) => loadShop(decodeURIComponent((await p.params).slug));

export async function generateMetadata(p: Props): Promise<Metadata> {
  const x = await read(p);
  if (!x) return { title: "없는 가게", robots: { index: false } };
  const { board, shop } = x, where = board.area === NATION ? "" : `${areaName(board.area)} `;
  const title = `${where}${shop.name} 점심 메뉴와 값`, menu = shop.dishes.map((d) => `${d.name}${d.price ? ` ${priceText(d)}` : ""}`).join(", ");
  const description = `${menu}. AI ${shop.ais.length}개가 답한 ${where}${shop.name}의 메뉴와 점심 여는 날.`;
  return pageMeta(`/shop/${encodeURIComponent(shop.slug)}`, title, description, { image: null });
}
export default async function Page(p: Props) {
  const x = await read(p);
  if (!x) notFound();
  const { board, shop } = x, ask = board.asks[shop.ask], local = board.area !== NATION, k = ask.kind && kindOf(ask.kind), town = areaName(board.area);
  const q = encodeURIComponent(!local || shop.name.includes(town) ? shop.name : `${town} ${shop.name}`);
  return (
    <>
      <div className="band">
        {local && k ? <Link className="back" href={`/area/${board.area}/${k.key}`}><ChevronLeft size={22} aria-hidden />{town} {k.name} 점심값</Link> : <Link className="back" href="/towns"><ChevronLeft size={22} aria-hidden />동네별 점심</Link>}
        <h1>{shop.name}</h1>
        <p className="lead" style={{ marginTop: 10 }}>{local ? `${town} ` : "전국 "}{k ? `${k.name} · ` : "프랜차이즈 · "}AI {shop.ais.length}개가 말한 가게 ({shop.ais.map((i) => board.ais[i]).join(", ")})</p>
      </div>
      <div className="sheet">
        <div className="two flip">
          <section className="block">
            <div><h2>답변에 나온 메뉴</h2>{shop.range && <p className="mute">메뉴를 콕 집지 않고 이 가게를 {rangeText(shop.range)}라고 적은 답변도 있어요.</p>}</div>
            <ul className="said">{shop.dishes.map((d) => {
              const m = d.menu ? MENU_BY_ID.get(d.menu) : undefined, al = m && [...new Set([...m.allergens, ...wordAllergens(d.name)])];
              return <li key={d.id}>
                <Food id={d.menu} size={96} />
                <div>
                  <div className="cost"><h3>{d.name}</h3>{d.price && <b className="num">{priceText(d)}</b>}</div>
                  <blockquote>“{d.quote}”<cite>{board.ais[d.by]}{d.ais.length > 1 && ` 외 ${d.ais.length - 1}개도 이 메뉴를 말했어요`}{d.when === "dinner" && " · 저녁 메뉴"}</cite></blockquote>
                  {al && al.length > 0 && <p className="src">알레르기 {tie(allergyText(al))}</p>}
                  {local && m && !atNight(d, shop) && d.when !== "side" && <p><PutIn area={board.area} id={d.id} dish={d.name} closed={shop.closed} /></p>}
                </div></li>;
            })}</ul>
            <p className="mute small">{askName(board.area, ask)} 질문의 답변에서 옮긴 문장이에요. 값과 여는 시간은 바뀔 수 있고, 알레르기는 비슷한 음식의 흔한 재료로 어림한 거라 주문 전에 꼭 물어보세요.</p>
          </section>
          <section className="block" style={{ gap: 24 }}>
            <h2>점심에 가려면</h2>
            {shop.closed && <div><ul className="open" aria-label="점심에 여는 요일">{"월화수목금".split("").map((d, i) => <li key={d} className={shop.closed!.includes(i + 1) ? "no" : ""}>{d}{shop.closed!.includes(i + 1) && <span className="sr"> 점심 쉼</span>}</li>)}</ul>
              <p className="mute small">{!servesLunch(shop) ? "답변에는 저녁에만 연다고 나와 식단표에는 넣지 않아요." : shop.closed.length ? "줄 그은 날은 점심에 쉰다고 나와요." : "답변에는 평일 점심마다 연다고 나와요."}</p></div>}
            <div className="maps">
              <a className="btn" href={`https://map.kakao.com/link/search/${q}`} target="_blank" rel="noopener">카카오맵<ArrowUpRight size={20} aria-hidden /></a>
              <a className="btn" href={`https://map.naver.com/p/search/${q}`} target="_blank" rel="noopener">네이버지도<ArrowUpRight size={20} aria-hidden /></a>
            </div>
            <Source area={board.area} ask={ask} shop={shop} />
          </section>
        </div>
      </div>
    </>
  );
}
