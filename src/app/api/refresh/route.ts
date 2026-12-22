import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AREA_BY_SLUG } from "@/lib/areas";
import { limit } from "@/lib/server/auth";
import { ApiError } from "@/lib/server/errors";
import { newestBoard, syncGenRank } from "@/lib/server/genrank";
import { body, route } from "@/lib/server/http";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const seen = z.object({ area: z.string().max(40).optional(), week: z.string().max(10).nullish() });

/**
 * 화면에 지난주 답변이 보이거나 아직 못 받은 동네를 열었을 때 화면이 부른다.
 * 한 번에 하나만 돌고, 다시 확인할 때가 안 됐으면 GenRank를 부르지 않고 바로 답한다.
 */
export const POST = route(async (req, db) => {
  const { area, week } = await body(req, seen), first = area && AREA_BY_SLUG.has(area) ? area : undefined;
  // 이미 더 새로운 답변을 저장해 뒀으면 GenRank를 부르지 않고 미리 만든 화면만 버린다. 1분에 한 번이면 충분하다.
  const have = first ? await newestBoard(db, first) : null;
  if (have && have > (week ?? "")) {
    await limit(db, "stale", 1, 60).then(() => revalidatePath("/", "layout"), () => {});
    return { state: "done", left: 0, saved: true, failed: false, why: null, next: null };
  }
  if (!process.env.GENRANK_API_KEY) throw new ApiError(503, "지금은 새 답변을 받을 수 없어요");
  const r = await syncGenRank(db, { first });
  if (r.saved) revalidatePath("/", "layout");
  return { state: r.state, left: r.left, saved: r.saved > 0, failed: !!r.error, why: r.why, next: r.next };
});
