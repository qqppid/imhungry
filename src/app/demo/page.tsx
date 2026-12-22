import type { Metadata } from "next";
import { Demo } from "@/components/Demo";

export const metadata: Metadata = { title: "체험하기" };
export default function Page() { return <Demo />; }
