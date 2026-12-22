import type { Metadata } from "next";
import { Signup } from "@/components/Auth";

export const metadata: Metadata = { title: "가입하기" };
export default function Page() { return <Signup />; }
