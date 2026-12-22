import { endSession } from "@/lib/server/auth";
import { clearSession, route, sessionToken } from "@/lib/server/http";

export const POST = route(async (_req, db) => {
  const token = await sessionToken();
  if (token) await endSession(db, token);
  await clearSession();
  return { ok: true };
});
