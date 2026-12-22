import { timingSafeEqual } from "node:crypto";
import { sha256 } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { syncGenRank } from "@/lib/server/genrank";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** Vercel Cron이 주 1회 부른다. CRON_SECRET이 없으면 아무도 부를 수 없다. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(Buffer.from(sha256(given)), Buffer.from(sha256(`Bearer ${secret}`)))) return new Response("Unauthorized", { status: 401 });
  if (!process.env.GENRANK_API_KEY) return Response.json({ error: "GENRANK_API_KEY 없음" }, { status: 503 });
  try {
    return Response.json(await syncGenRank(await getDb()));
  } catch (e) {
    console.error("GenRank 동기화 실패", e);
    return Response.json({ error: e instanceof Error ? e.message : "실패" }, { status: 502 });
  }
}
