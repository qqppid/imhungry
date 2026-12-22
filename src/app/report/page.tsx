import type { Metadata } from "next";
import { ReportView } from "@/components/ReportView";

export const metadata: Metadata = { title: "주간 리포트" };
export default function Page() { return <ReportView />; }
