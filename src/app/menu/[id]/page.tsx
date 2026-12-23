import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bowls } from "@/components/Bowls";
import { MenuPage } from "@/components/Gallery";
import { PriceRows, refRow, shopPath } from "@/components/Prices";
import { Out } from "@/components/ui";
import { MENUS, MENU_BY_ID, type Menu } from "@/data/menus";
import { areaName } from "@/lib/areas";
import { eun } from "@/lib/ko";
import { GR, dayText, priceText, won } from "@/lib/plan";
import { loadMenuFound } from "@/lib/server/boards";
import { pageMeta } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };
export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => MENUS.map((m) => ({ id: m.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = MENU_BY_ID.get((await params).id);
  if (!m) return {};
  const f = await loadMenuFound(m.id), home = m.recipe ? "재료와 조리법" : "재료와 영양 정보";
  if (!f?.refs.length) return pageMeta(`/menu/${m.id}`, m.recipe ? `${m.name} 재료와 조리법` : `${m.name} 재료와 열량`, `${m.name} 1인분 약 ${m.kcal}kcal, 단백질 ${m.protein}g. ${home}, 가까운 식당 찾기.`, { image: null });
  return pageMeta(`/menu/${m.id}`, `${m.name} 동네별 값`, `${f.mid ? `${m.name} 중간값 ${won(f.mid)}. ` : ""}${f.refs.slice(0, 4).map((r) => `${areaName(r.area)} ${r.name} ${priceText(r)}`).join(", ")}. 1인분 약 ${m.kcal}kcal, ${home}.`, { image: null });
}
export default async function Page({ params }: Props) {
  const m = MENU_BY_ID.get((await params).id);
  if (!m) notFound();
  return <MenuPage menu={m} mid={(await loadMenuFound(m.id))?.mid}><Where menu={m} /></MenuPage>;
}

/** 어느 동네에서 얼마인지. AI 답변에 이 메뉴가 나온 가게만 있다. */
async function Where({ menu }: { menu: Menu }) {
  const f = await loadMenuFound(menu.id);
  if (!f) return null;
  if (!f.refs.length && !f.more.length) return (
    <section className="block"><h2>AI가 꺼내지 않은 메뉴</h2><p className="mute">이번 주 동네 맛집 답변에는 {menu.name} 파는 가게가 한 곳도 없었어요. <Link href="/towns">다른 동네 이야기 보기</Link></p></section>
  );
  const source = <p className="src">출처 <Out href={GR.category("places-dining")}>GenRank.com 식당 카테고리</Out> · <span className="nb">{dayText(f.week)} 주 측정.</span> 답변에 적힌 값이라 가게에서 바뀌었을 수 있어요.</p>;
  return <>
    {f.mid && f.all.length > 2 && <section className="block split">
      <div className="block"><h2>{eun(menu.name)} {won(f.mid)}쯤이에요</h2>
        <p>동네 {f.areas}곳의 가게 {f.shops}곳에서 나왔고, 값이 적힌 {f.n}개를 줄 세웠을 때 한가운데 값이에요. 가장 싼 것은 {won(f.all[0])}, 가장 비싼 것은 {won(f.all.at(-1)!)}이었어요.</p>{source}</div>
      <Bowls list={f.all.map((price, i) => ({ key: `${i}`, name: menu.name, price }))} mid={f.mid} what="메뉴" />
    </section>}
    <section className="block">
      <h2>{menu.name} 파는 가게</h2>
      <p className="mute">{f.refs.length ? "동네를 섞어 싼 곳부터 적었어요. 이름을 누르면 AI가 뭐라고 했는지 볼 수 있어요." : f.shops > 0 && `동네 ${f.areas}곳의 가게 ${f.shops}곳에서 나왔어요.`}</p>
      {f.refs.length > 0 && <div className="wide"><PriceRows rows={f.refs.slice(0, 10).map(refRow)} /></div>}
      {f.refs.length > 10 && <details><summary className="btn small">{f.refs.length - 10}곳 더 보기</summary><div className="wide"><PriceRows rows={f.refs.slice(10).map(refRow)} /></div></details>}
      {f.more.length > 0 && <><h3>{f.refs.length ? "값은 없지만 나온 가게" : "답변에 나온 가게"}</h3>
        <div className="chips">{f.more.slice(0, 12).map((r) => <Link key={r.shop + r.dish} className="chip" href={shopPath(r.shop)} prefetch={false}>{r.name}<span className="mute">{areaName(r.area)}</span></Link>)}</div></>}
      {(!f.mid || f.all.length < 3) && source}
    </section>
  </>;
}
