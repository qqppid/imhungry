import type { Metadata } from "next";
import { Login } from "@/components/Auth";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta("/login", "로그인", "아이디와 비밀번호로 로그인하면 다른 기기에서도 식사 기록을 볼 수 있어요.", { index: false });
export default function Page() { return <Login />; }
