import type { Metadata } from "next";
import { Log } from "@/components/Log";

export const metadata: Metadata = { title: "식사 기록" };
export default function Page() { return <Log />; }
