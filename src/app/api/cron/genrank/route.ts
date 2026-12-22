import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { sha256 } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { syncGenRank } from "@/lib/server/genrank";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** Vercel Cron이 날마다 부른다. 새 주가 안 나왔으면 바로 끝난다. CRON_SECRET이 없으면 아무도 부를 수 없다. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(Buffer.from(sha256(given)), Buffer.from(sha256(`Bearer ${secret}`)))) return new Response("Unauthorized", { status: 401 });
  if (!process.env.GENRANK_API_KEY) return Response.json({ error: "GENRANK_API_KEY 없음" }, { status: 503 });
  try {
    const r = await syncGenRank(await getDb(), { force: true });
    if (r.saved) revalidatePath("/", "layout");
    return Response.json(r, { status: r.error ? 502 : 200 });
  } catch (e) {
    console.error("GenRank 동기화 실패", e);
    return Response.json({ error: e instanceof Error ? e.message : "실패" }, { status: 502 });
  }
}
