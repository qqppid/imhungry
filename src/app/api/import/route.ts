import { body, requireUser, route } from "@/lib/server/http";
import { readAll, saveMeals, saveProfile, saveRecs } from "@/lib/server/store";
import { importSchema } from "@/lib/schema";

/** 로그인 전에 이 기기에 쌓인 기록을 계정으로 옮긴다. 이미 있는 기록은 건드리지 않는다. */
export const POST = route(async (req, db) => {
  const user = await requireUser(db);
  const b = await body(req, importSchema);
  if (b.profile) await saveProfile(db, user, b.profile, true);
  await saveMeals(db, user, b.meals, true);
  await saveRecs(db, user, b.recs, true);
  return readAll(db, user);
});
