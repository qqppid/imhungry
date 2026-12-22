import type { Metadata } from "next";
import { Log } from "@/components/Log";

export const metadata: Metadata = { title: "먹은 기록" };
export default function Page() { return <Log />; }
