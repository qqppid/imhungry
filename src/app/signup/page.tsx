import type { Metadata } from "next";
import { Signup } from "@/components/Auth";

export const metadata: Metadata = { title: "회원가입" };
export default function Page() { return <Signup />; }
