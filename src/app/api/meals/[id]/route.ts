import { z } from "zod";
import { ApiError } from "@/lib/server/errors";
import { requireUser, route } from "@/lib/server/http";
import { deleteMeal } from "@/lib/server/store";

export const DELETE = route<{ params: Promise<{ id: string }> }>(async (_req, db, ctx) => {
  const user = await requireUser(db);
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) throw new ApiError(404, "기록을 찾을 수 없어요");
  await deleteMeal(db, user, id);
  return { ok: true };
});
