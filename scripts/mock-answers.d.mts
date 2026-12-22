import type { GrResult } from "../src/lib/board";
export interface MockApi { week: string; left: number; fail: boolean; empty: boolean; /** 불린 경로 */ calls: string[]; handle(url: URL): [status: number, data: unknown, headers: Record<string, string>] }
export function result(slug: string, week: string): GrResult | null;
export function thisWeek(): string;
export function mockApi(options?: { week?: string; quota?: number; fail?: boolean; empty?: boolean }): MockApi;
