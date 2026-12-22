import { body, requireUser, route } from "@/lib/server/http";
import { saveProfile } from "@/lib/server/store";
import { profileSchema } from "@/lib/schema";

export const PUT = route(async (req, db) => {
  const user = await requireUser(db);
  await saveProfile(db, user, await body(req, profileSchema));
  return { ok: true };
});
