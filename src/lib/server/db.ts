import "server-only";
import { SCHEMA } from "./schema-sql";

export interface Db { query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<{ rows: T[] }> }
export class DbMissing extends Error {}

/**
 * DATABASE_URL이 있으면 그 Postgres를 쓰고, 없으면 내 컴퓨터의 .data 폴더에 내장 Postgres(PGlite)를 띄운다.
 * Vercel은 파일이 유지되지 않으므로 반드시 DATABASE_URL이 필요하다.
 */
async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 });
    pool.on("error", (e) => console.error("DB 연결 오류", e.message));
    // 여러 서버가 동시에 처음 켜져도 테이블을 한 번만 만들도록 잠근다
    await pool.query(`BEGIN; SELECT pg_advisory_xact_lock(7272741); ${SCHEMA} COMMIT;`);
    return pool as unknown as Db;
  }
  if (process.env.VERCEL) throw new DbMissing("DATABASE_URL이 없어요");
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdirSync } = await import("node:fs");
  const dir = process.env.PGLITE_DIR ?? ".data/pg";
  mkdirSync(/* turbopackIgnore: true */ dir, { recursive: true });
  const lite = new PGlite(dir);
  await lite.exec(SCHEMA);
  return lite as unknown as Db;
}

const g = globalThis as unknown as { __ihDb?: Promise<Db> };
export function getDb(): Promise<Db> {
  g.__ihDb ??= open().catch((e) => { g.__ihDb = undefined; throw e; });
  return g.__ihDb;
}
