import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { AREAS, NATION } from "@/lib/areas";
import type { Board } from "@/lib/board";
import type { Db } from "@/lib/server/db";
import { newestBoard, readSync, syncGenRank } from "@/lib/server/genrank";
import { SCHEMA } from "@/lib/server/schema-sql";
import { mockApi } from "../scripts/mock-answers.mjs";

let db: Db, api: ReturnType<typeof mockApi>;
beforeAll(async () => { const l = new PGlite(); await l.exec(SCHEMA); db = l as unknown as Db; });
beforeEach(async () => {
  await db.query("DELETE FROM boards"); await db.query("DELETE FROM sync_state"); await db.query("DELETE FROM ai_signals");
  api = mockApi({ week: "2026-12-20" });
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-22T03:00:00Z") });
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (url: string) => { const [status, body, headers] = api.handle(new URL(url)); return Response.json(body, { status, headers }); });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const areas = async (week: string) => (await db.query<{ key: string }>("SELECT key FROM boards WHERE kind = 'area' AND week = $1 AND key <> $2 ORDER BY key", [week, NATION])).rows.map((r) => r.key);
const board = async (area: string) => (await db.query<{ data: Board }>("SELECT data FROM boards WHERE kind = 'area' AND key = $1 ORDER BY week DESC LIMIT 1", [area])).rows[0]?.data;
const reads = () => api.calls.filter((c) => c === "/questions/results").length;
const unlock = () => db.query("UPDATE sync_state SET data = data || '{\"wait\": null}'::jsonb");

test("한 번에 다 받으면 다음 일요일까지 GenRank를 부르지 않는다", async () => {
  expect(await syncGenRank(db)).toMatchObject({ state: "done", week: "2026-12-20", left: 0, error: null });
  expect((await areas("2026-12-20")).length).toBe(AREAS.length);
  expect((await db.query("SELECT 1 FROM boards WHERE kind = 'found'")).rows).toHaveLength(1);
  expect((await db.query("SELECT 1 FROM boards WHERE kind = 'menu'")).rows.length).toBeGreaterThan(50);
  expect((await db.query<{ data: { total: number } }>("SELECT data FROM ai_signals")).rows[0].data.total).toBe(6);
  const n = api.calls.length;
  expect((await syncGenRank(db)).state).toBe("wait"); expect(api.calls.length).toBe(n);
  expect((await readSync(db)).wait).toBe("2026-12-27T03:00:00.000Z"); // 일요일 낮 12시
});
test("하루 한도에 걸리면 받은 데까지 저장하고, 다음에 그 동네부터 이어받는다", async () => {
  api.left = 120;
  const a = await syncGenRank(db), first = await areas("2026-12-20");
  expect(a.state).toBe("partial"); expect(a.error).toContain("다 씀"); expect(first.length).toBeGreaterThan(5); expect(first.length + a.left).toBe(AREAS.length);
  expect(first).toContain(AREAS[0].slug); // 많이 찾는 동네부터 받는다
  expect(api.left).toBeGreaterThanOrEqual(0); expect(api.left).toBeLessThan(4);
  const n = reads(); await syncGenRank(db); expect(reads()).toBe(n); // 기다리는 동안에는 부르지 않는다
  api.left = 1000; await unlock();
  expect(await syncGenRank(db)).toMatchObject({ state: "done", left: 0 }); expect((await areas("2026-12-20")).length).toBe(AREAS.length);
  expect(1000 - api.left).toBeLessThan(AREAS.length * 4 - 90); // 이미 받은 동네는 다시 읽지 않는다
});
test("받는 도중에 서버가 꺼져도 이어받을 수 있게, 한 묶음마다 어디까지 받았는지 적는다", async () => {
  const left: number[] = [], real = globalThis.fetch;
  vi.stubGlobal("fetch", async (url: string) => { if (url.includes("--")) left.push((await readSync(db)).left.length); return real(url); });
  await syncGenRank(db);
  expect(left[0]).toBe(AREAS.length); expect(left.length).toBeGreaterThan(4); expect(left).toEqual([...new Set(left)].sort((a, b) => b - a));
});
test("새 주가 나오면 다시 받고, 지난주 답변은 지난주 식단표를 위해 남긴다", async () => {
  await syncGenRank(db); api.week = "2026-12-27"; vi.setSystemTime(new Date("2026-12-28T03:00:00Z"));
  expect(await syncGenRank(db)).toMatchObject({ state: "done", week: "2026-12-27" });
  expect((await areas("2026-12-27")).length).toBe(AREAS.length); expect((await areas("2026-12-20")).length).toBe(AREAS.length);
  const b = await board("seoul-gangnam"); expect(b?.week).toBe("2026-12-27");
  const fresh = b!.shops.flatMap((s) => s.dishes).filter((d) => d.fresh).length; expect(fresh).toBeGreaterThan(0); expect(fresh).toBeLessThan(b!.shops.flatMap((s) => s.dishes).length / 2);
});
test("답변 읽는 규칙을 고치면 같은 주 것도 다시 받아 읽는다", async () => {
  await syncGenRank(db); const n = reads(); await db.query("UPDATE sync_state SET data = data || '{\"rules\": 1}'::jsonb");
  expect(await syncGenRank(db)).toMatchObject({ state: "done", left: 0, week: "2026-12-20" }); expect(reads()).toBe(n * 2);
  expect((await syncGenRank(db)).state).toBe("wait"); expect(reads()).toBe(n * 2);
});
test("셈하는 방법만 바뀌면 GenRank를 부르지 않고 저장해 둔 답변으로 다시 셈한다", async () => {
  await syncGenRank(db); await db.query("DELETE FROM boards WHERE kind IN ('found', 'menu', 'kind')"); await db.query("UPDATE sync_state SET data = data || '{\"sums\": 0}'::jsonb");
  const n = api.calls.length; expect(await syncGenRank(db)).toMatchObject({ state: "wait", saved: 1, left: 0 }); expect(api.calls.length).toBe(n);
  expect((await db.query("SELECT 1 FROM boards WHERE kind = 'found'")).rows).toHaveLength(1);
  expect(await syncGenRank(db)).toMatchObject({ state: "wait", saved: 0 }); expect(api.calls.length).toBe(n);
});
test("저장해 둔 옛 답변을 셈하지 못해도 새 답변은 받는다", async () => {
  await db.query("INSERT INTO boards (kind, key, week, data) VALUES ('area', 'jeju', '2026-12-13', '{}'::jsonb)");
  expect(await syncGenRank(db)).toMatchObject({ state: "done", left: 0, week: "2026-12-20", error: null }); expect((await board("jeju")).shops.length).toBeGreaterThan(5);
});
test("GenRank가 멈춰도 저장한 답변은 남고, 쉬었다가 다시 부른다", async () => {
  await syncGenRank(db); api.fail = true; vi.setSystemTime(new Date("2026-12-28T03:00:00Z"));
  const r = await syncGenRank(db);
  expect(r).toMatchObject({ state: "partial", saved: 0 }); expect(r.error).toContain("503"); expect((await areas("2026-12-20")).length).toBe(AREAS.length);
  const s = await readSync(db); expect(s.busy).toBe(false); expect(Date.parse(s.wait!)).toBeGreaterThan(Date.now()); expect((await syncGenRank(db)).state).toBe("wait");
});
test("왜 못 받았는지 나눠 알린다: 오류, 빈 답변, 늦음, 한도", async () => {
  const real = globalThis.fetch;
  api.fail = true; expect(await syncGenRank(db)).toMatchObject({ why: "down", next: expect.any(String) }); await unlock();
  api.fail = false; api.empty = true; expect((await syncGenRank(db)).why).toBe("empty"); await unlock();
  api.empty = false; vi.stubGlobal("fetch", async () => { throw new DOMException("늦음", "TimeoutError"); }); expect((await syncGenRank(db)).why).toBe("slow"); await unlock();
  vi.stubGlobal("fetch", real); api.left = 90; expect((await syncGenRank(db)).why).toBe("quota"); await unlock();
  api.left = 1000; expect((await syncGenRank(db)).why).toBeNull();
});
test("동시에 불러도 한 번만 받는다", async () => {
  const all = await Promise.all([1, 2, 3, 4].map(() => syncGenRank(db)));
  expect(all.filter((r) => r.state === "done")).toHaveLength(1); expect(all.filter((r) => r.state === "busy")).toHaveLength(3); expect(api.calls.filter((c) => c === "/regions")).toHaveLength(1);
});
test("아직 이번 주 것이 안 나왔으면 지난주 것을 두고 세 시간 뒤에 다시 본다", async () => {
  await syncGenRank(db); vi.setSystemTime(new Date("2026-12-28T03:00:00Z")); const n = reads();
  expect(await syncGenRank(db)).toMatchObject({ state: "done", saved: 0 }); expect(reads()).toBe(n);
  expect((await readSync(db)).wait).toBe("2026-12-28T06:00:00.000Z");
});
test("누가 보고 있는 동네부터 받는다", async () => {
  api.left = 90; const last = AREAS.at(-1)!.slug;
  await syncGenRank(db, { first: last });
  expect(await areas("2026-12-20")).toContain(last); expect((await areas("2026-12-20")).length).toBeLessThan(AREAS.length);
  expect(await newestBoard(db, last)).toBe("2026-12-20"); expect(await newestBoard(db, "none")).toBeNull();
});
test("답이 너무 늦으면 질문을 나눠서 다시 묻는다", async () => {
  const real = globalThis.fetch, asked: number[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.includes("--")) { const n = decodeURIComponent(url).split(",").length; asked.push(n); if (n > 12) throw new DOMException("늦음", "TimeoutError"); }
    return real(url);
  });
  expect(await syncGenRank(db)).toMatchObject({ state: "done", left: 0, error: null });
  expect(asked.slice(0, 3).map((n) => n > 12)).toEqual([true, true, false]); expect((await areas("2026-12-20")).length).toBe(AREAS.length);
});
test("답변이 통째로 비어 오면 다 받은 것으로 치지 않고 나중에 다시 묻는다", async () => {
  const real = globalThis.fetch;
  vi.stubGlobal("fetch", async (url: string) => (url.includes("--") ? Response.json({ results: [], missing: [] }) : real(url)));
  const r = await syncGenRank(db); expect(r).toMatchObject({ state: "partial", left: AREAS.length }); expect(r.error).toContain("비어 있음"); expect(await areas("2026-12-20")).toEqual([]);
  vi.stubGlobal("fetch", real); await unlock(); expect(await syncGenRank(db)).toMatchObject({ state: "done", left: 0 });
});
test("한 업종이 아직 안 재졌어도 그 동네를 건너뛰지 않는다", async () => {
  const real = globalThis.fetch;
  vi.stubGlobal("fetch", async (url: string) => {
    const res = await real(url); if (!url.includes("--")) return res;
    const body = await res.json(); for (const r of body.results) if (r.question.slug.includes("-korean--")) Object.assign(r, { week_start: null, responses: [] });
    return Response.json(body);
  });
  await syncGenRank(db); const b = await board("seoul-gangnam");
  expect(b.week).toBe("2026-12-20"); expect(b.asks.map((a) => a.kind)).toEqual(["chinese", "japanese", "western"]);
});
test("두 달이 지난 답변은 지운다", async () => {
  await db.query("INSERT INTO boards (kind, key, week, data) VALUES ('area', 'seoul-gangnam', to_char(now() - interval '90 days', 'YYYY-MM-DD'), '{}'::jsonb)");
  await syncGenRank(db);
  expect((await db.query("SELECT 1 FROM boards WHERE week < to_char(now() - interval '60 days', 'YYYY-MM-DD')")).rows).toEqual([]);
});
