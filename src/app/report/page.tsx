import type { Metadata } from "next";
import { ReportView } from "@/components/ReportView";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta("/report", "주간 리포트", "한 주 동안 먹은 것으로 단백질, 채소, 나트륨이 고른지, 추천받은 메뉴를 얼마나 먹었는지 봐요.", { index: false });
export default function Page() { return <ReportView />; }
