import { createSession, createUser, limit } from "@/lib/server/auth";
import { body, ip, route, setSession } from "@/lib/server/http";
import { signupSchema } from "@/lib/schema";

export const POST = route(async (req, db) => {
  const b = await body(req, signupSchema);
  await limit(db, `signup:${ip(req)}`, 10, 3600);
  const { user, code } = await createUser(db, b.username, b.password, b.agreeHealth);
  await setSession(await createSession(db, user.id));
  return { user: { username: user.username, healthConsent: user.healthConsent }, recoveryCode: code };
});
