import { body, requireUser, route } from "@/lib/server/http";
import { saveRecs } from "@/lib/server/store";
import { recSchema } from "@/lib/schema";

export const PUT = route(async (req, db) => {
  const user = await requireUser(db);
  await saveRecs(db, user, [await body(req, recSchema)]);
  return { ok: true };
});
