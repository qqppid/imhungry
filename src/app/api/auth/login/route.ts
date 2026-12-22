import { checkLogin, createSession, limit } from "@/lib/server/auth";
import { body, ip, route, setSession } from "@/lib/server/http";
import { loginSchema } from "@/lib/schema";

export const POST = route(async (req, db) => {
  const b = await body(req, loginSchema);
  await limit(db, `login:${ip(req)}`, 50, 900);
  await limit(db, `login:${ip(req)}:${b.username}`, 10, 900);
  await limit(db, `login-user:${b.username}`, 100, 3600);
  const user = await checkLogin(db, b.username, b.password);
  await setSession(await createSession(db, user.id));
  return { user: { username: user.username, healthConsent: user.healthConsent } };
});
