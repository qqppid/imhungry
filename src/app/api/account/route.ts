import { z } from "zod";
import { checkLogin, limit } from "@/lib/server/auth";
import { body, clearSession, requireUser, route } from "@/lib/server/http";
import { setHealthConsent } from "@/lib/server/store";

/** 건강 정보(알레르기) 저장 동의를 켜고 끈다 */
export const PATCH = route(async (req, db) => {
  const user = await requireUser(db);
  const { healthConsent } = await body(req, z.object({ healthConsent: z.boolean() }));
  await setHealthConsent(db, user, healthConsent);
  return { user: { username: user.username, healthConsent } };
});

/** 탈퇴. 기록까지 모두 지운다 */
export const DELETE = route(async (req, db) => {
  const user = await requireUser(db);
  const { password } = await body(req, z.object({ password: z.string().max(256) }));
  await limit(db, `password:${user.id}`, 10, 900);
  await checkLogin(db, user.username, password);
  await db.query("DELETE FROM users WHERE id = $1", [user.id]);
  await clearSession();
  return { ok: true };
});
