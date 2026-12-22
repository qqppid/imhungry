import type { Metadata } from "next";
import { Gallery } from "@/components/Gallery";

export const metadata: Metadata = { title: "전체 메뉴" };
export default function Page() { return <Gallery />; }
