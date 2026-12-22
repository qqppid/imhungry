import type { Metadata } from "next";
import { Reset } from "@/components/Auth";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta("/reset", "비밀번호 재설정", "가입할 때 받은 복구 코드로 비밀번호를 다시 정해요.", { index: false });
export default function Page() { return <Reset />; }
