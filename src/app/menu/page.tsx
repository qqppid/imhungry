import type { Metadata } from "next";
import { Gallery } from "@/components/Gallery";
import { MENUS } from "@/data/menus";
import { GR, dayText } from "@/lib/plan";
import { loadFound, loadMids } from "@/lib/server/boards";
import { pageMeta } from "@/lib/site";

export const revalidate = 3600;
export const metadata: Metadata = pageMeta("/menu", `점심 메뉴 ${MENUS.length}가지의 값`, `${MENUS.slice(0, 8).map((m) => m.name).join(", ")} 등 점심 메뉴 ${MENUS.length}가지가 한 끼에 얼마쯤 하는지 종류와 재료로 찾아요. 메뉴마다 동네별 값과 알레르기 재료, 집에서 만드는 법이 있어요.`, { image: null });
export default async function Page() {
  const [mids, f] = await Promise.all([loadMids(), loadFound()]);
  return <Gallery mids={mids}>{f && <p className="src">값은 동네 맛집 답변에 적힌 점심값의 중간값이에요. 다섯 곳 이상에서 나온 메뉴만 셈했어요. 출처 GenRank.com <a href={GR.category("places-dining")} target="_blank" rel="noopener">식당</a> · <a href={GR.category("services-restaurant-brands")} target="_blank" rel="noopener">외식 프랜차이즈</a> 카테고리 · <span className="nb">{dayText(f.week)} 주 측정</span></p>}</Gallery>;
}
