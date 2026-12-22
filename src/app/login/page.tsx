import type { Metadata } from "next";
import { Login } from "@/components/Auth";

export const metadata: Metadata = { title: "로그인" };
export default function Page() { return <Login />; }
