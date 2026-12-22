"use client";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { areaName } from "@/lib/areas";
import type { AreaPrice } from "@/lib/found";
import { eun } from "@/lib/ko";
import { standing } from "@/lib/news";
import { won } from "@/lib/plan";
import { useStore } from "./store";

/** 동네로 가는 링크. 내가 고른 동네면 눈에 띄게 한다. */
export function TownLink({ slug, className = "chip", style, children }: { slug: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  const { town } = useStore();
  return <Link className={town === slug ? `${className} mine` : className} style={style} href={`/area/${slug}`} prefetch={false}>{children}</Link>;
}

/** 내가 고른 동네가 다른 동네에 견줘 어디쯤인지 */
export function MyTown({ prices }: { prices: Pick<AreaPrice, "area" | "mid">[] }) {
  const { town } = useStore(), at = prices.findIndex((p) => p.area === town);
  return at < 0 ? null : <p className="note"><span>고르신 {eun(areaName(town!))} 한 끼 <b>{won(prices[at].mid)}</b>, {standing(prices, at).head}. <Link href={`/area/${town}#news`}>{areaName(town!)} 점심 소식</Link></span></p>;
}
