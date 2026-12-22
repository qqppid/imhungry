import "server-only";
import { cookies } from "next/headers";
import type { z } from "zod";
import { SESSION_DAYS, userByToken } from "./auth";
import { DbMissing, getDb, type Db } from "./db";
import { ApiError } from "./errors";

const COOKIE = "ih_session";
const MAX_BODY = 600_000;

/** 다른 사이트에서 온 변경 요청을 막는다 (쿠키의 SameSite=Lax와 이중 방어) */
function assertSameOrigin(req: Request) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let ok = false;
  try { ok = !!origin && new URL(origin).host === host; } catch { /* 잘못된 Origin */ }
  if (!ok) throw new ApiError(403, "허용되지 않은 요청이에요");
}

export function route<C = unknown>(fn: (req: Request, db: Db, ctx: C) => Promise<Response | object>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      assertSameOrigin(req);
      const out = await fn(req, await getDb(), ctx);
      return out instanceof Response ? out : Response.json(out, { headers: { "Cache-Control": "no-store" } });
    } catch (e) {
      if (e instanceof ApiError) return Response.json({ error: e.message, field: e.field }, { status: e.status, headers: { "Cache-Control": "no-store" } });
      if (e instanceof DbMissing) return Response.json({ error: "서버 저장소에 연결할 수 없어요. 로그인 없이 이용할 수 있어요" }, { status: 503 });
      console.error(e);
      return Response.json({ error: "서버 오류가 발생했어요. 잠시 후 다시 시도해주세요" }, { status: 500 });
    }
  };
}

export async function body<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) throw new ApiError(413, "요청 내용이 너무 커요");
  const text = await req.text();
  if (text.length > MAX_BODY) throw new ApiError(413, "요청 내용이 너무 커요");
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new ApiError(400, "요청 형식이 올바르지 않아요"); }
  const r = schema.safeParse(json);
  if (!r.success) {
    const i = r.error.issues[0];
    const known = /[가-힣]/.test(i.message);
    throw new ApiError(400, known ? i.message : "입력한 내용을 확인해주세요", i.path.length ? String(i.path[0]) : undefined);
  }
  return r.data;
}

/** Vercel은 x-forwarded-for를 직접 채운다. 다른 서버라면 앞단 프록시가 덮어쓰는지 확인할 것. */
export const ip = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

export async function setSession(token: string) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400,
    secure: process.env.NODE_ENV === "production" && process.env.ALLOW_HTTP !== "1",
  });
}
export const sessionToken = async () => (await cookies()).get(COOKIE)?.value;
export const clearSession = async () => { (await cookies()).delete(COOKIE); };
export async function requireUser(db: Db) {
  const user = await userByToken(db, await sessionToken());
  if (!user) throw new ApiError(401, "로그인이 필요해요");
  return user;
}
