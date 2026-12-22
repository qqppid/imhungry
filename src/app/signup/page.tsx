import type { Metadata } from "next";
import { Signup } from "@/components/Auth";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta("/signup", "회원가입", "이메일 없이 아이디와 비밀번호만으로 가입해요. 이 기기에 쌓인 기록은 계정으로 옮겨져요.", { index: false });
export default function Page() { return <Signup />; }
