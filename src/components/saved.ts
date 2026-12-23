"use client";
import { useEffect, useState } from "react";
import { TAX_FREE, isPay } from "@/lib/pay";

const KEY = "ih:week:v1";
/** 이 브라우저에만 두는 것. weeks는 "동네|월요일" → 날짜별로 고른 메뉴, gone은 그 주에 엎은 메뉴, pay는 우리 회사 한 달 식대 */
export interface Saved { cap?: number | null; pay?: number; office?: string; weeks: Record<string, Record<string, string>>; gone?: Record<string, string[]> }
/** 지난주 것은 버린다 */
export const since = <T,>(monday: string, all: Record<string, T> = {}) => Object.fromEntries(Object.entries(all).filter(([k]) => k.split("|")[1] >= monday));
export const readSaved = (): Saved => { try { return { weeks: {}, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>) }; } catch { return { weeks: {} }; } };
export const writeSaved = (s: Saved) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장이 막힌 브라우저에서는 이번에만 적용된다 */ } };
/** 다른 화면(가게, 공유받은 식단표)에서 고른 메뉴를 식단표에 넣는다 */
export function keepPicks(area: string, monday: string, picks: Record<string, string>) {
  const s = readSaved(), k = `${area}|${monday}`;
  writeSaved({ ...s, weeks: { ...since(monday, s.weeks), [k]: { ...s.weeks[k], ...picks } } });
}
/** 식단표 밖에서 쓰는 우리 회사 식대. 식단표에서 고른 값과 같은 자리에 둔다 */
export function usePay(): [number, (n: number) => void] {
  const [pay, set] = useState(TAX_FREE);
  useEffect(() => { const { pay: p } = readSaved(); if (isPay(p)) set(p); }, []);
  return [pay, (n) => { set(n); writeSaved({ ...readSaved(), pay: n }); }];
}
