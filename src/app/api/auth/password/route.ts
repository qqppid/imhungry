import { changePassword, createSession, limit } from "@/lib/server/auth";
import { body, requireUser, route, setSession } from "@/lib/server/http";
import { passwordChangeSchema } from "@/lib/schema";

export const POST = route(async (req, db) => {
  const user = await requireUser(db);
  const b = await body(req, passwordChangeSchema);
  await limit(db, `password:${user.id}`, 10, 900);
  await changePassword(db, user, b.current, b.next);
  await setSession(await createSession(db, user.id));
  return { ok: true };
});
