import { userByToken } from "@/lib/server/auth";
import { route, sessionToken } from "@/lib/server/http";
import { readAll } from "@/lib/server/store";

/** 로그인 상태와 저장된 데이터 전부. 로그인 전이면 user가 null */
export const GET = route(async (_req, db) => {
  const user = await userByToken(db, await sessionToken());
  if (!user) return { user: null };
  return { user: { username: user.username, healthConsent: user.healthConsent }, ...(await readAll(db, user)) };
});
