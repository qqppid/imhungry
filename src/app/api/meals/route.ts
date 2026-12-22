import { body, requireUser, route } from "@/lib/server/http";
import { saveMeals } from "@/lib/server/store";
import { mealSchema } from "@/lib/schema";

export const POST = route(async (req, db) => {
  const user = await requireUser(db);
  await saveMeals(db, user, [await body(req, mealSchema)]);
  return { ok: true };
});
