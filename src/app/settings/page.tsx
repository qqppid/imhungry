import type { Metadata } from "next";
import { Settings } from "@/components/Settings";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta("/settings", "설정", "알레르기, 못 먹는 음식, 기본 모드를 정하고 기록을 내려받거나 지워요.", { index: false });
export default function Page() { return <Settings />; }
