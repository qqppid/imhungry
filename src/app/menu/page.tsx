import type { Metadata } from "next";
import { Gallery } from "@/components/Gallery";
import { MENUS } from "@/data/menus";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta("/menu", `점심 메뉴 ${MENUS.length}개`, `${MENUS.slice(0, 8).map((m) => m.name).join(", ")} 등 점심 메뉴 ${MENUS.length}개를 종류와 재료로 찾아요. 메뉴마다 동네별 값과 알레르기 재료, 집에서 만드는 법이 있어요.`, { image: null });
export default function Page() { return <Gallery />; }
