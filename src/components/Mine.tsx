"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useStore } from "./store";

/** 동네로 가는 칩. 내가 고른 동네면 눈에 띄게 한다. */
export function TownLink({ slug, children }: { slug: string; children: ReactNode }) {
  const { town } = useStore();
  return <Link className={`chip ${town === slug ? "mine" : ""}`} href={`/area/${slug}`} prefetch={false}>{children}</Link>;
}
