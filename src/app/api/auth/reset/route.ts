import { limit, resetPassword } from "@/lib/server/auth";
import { body, clearSession, ip, route } from "@/lib/server/http";
import { resetSchema } from "@/lib/schema";

export const POST = route(async (req, db) => {
  const b = await body(req, resetSchema);
  await limit(db, `reset:${ip(req)}`, 10, 3600);
  await limit(db, `reset-user:${b.username}`, 20, 3600);
  const recoveryCode = await resetPassword(db, b.username, b.code, b.password);
  await clearSession();
  return { recoveryCode };
});
