import type { Metadata } from "next";
import { Home } from "@/components/Home";
import { MENUS } from "@/data/menus";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta("/pick", "메뉴 뽑기", `오늘 뭐 먹을지 못 정했을 때 메뉴 ${MENUS.length}개 가운데 하나를 뽑아요. 못 먹는 것과 요즘 먹은 것은 빼고, 다이어트나 치팅처럼 오늘 기분에 맞춰 골라요.`, { image: null });
export default function Page() { return <Home />; }
