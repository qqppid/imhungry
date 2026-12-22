import type { Metadata } from "next";
import { Demo } from "@/components/Demo";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta("/demo", "체험하기", "땅콩 알레르기가 있는 직장인의 30일 치 예시 기록으로 식단표, 메뉴 뽑기, 식사 기록, 주간 리포트를 둘러봐요. 가입하지 않아도 돼요.", { image: null });
export default function Page() { return <Demo />; }
