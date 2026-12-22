import type { Metadata } from "next";
import { Log } from "@/components/Log";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta("/log", "식사 기록", "점심에 무엇을 먹었는지 달력에 남겨요. 최근에 먹은 메뉴는 식단표와 뽑기에서 덜 나와요.", { index: false });
export default function Page() { return <Log />; }
