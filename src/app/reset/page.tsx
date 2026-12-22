import type { Metadata } from "next";
import { Reset } from "@/components/Auth";

export const metadata: Metadata = { title: "비밀번호 재설정" };
export default function Page() { return <Reset />; }
