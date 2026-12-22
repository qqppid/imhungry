import { getDb } from "@/lib/server/db";
import { EMPTY_SIGNALS, type Signals } from "@/lib/types";

export const dynamic = "force-dynamic";

/** 이번 주 AI 추천 집계. 아직 없으면 빈 값을 주고, 화면은 AI 표시를 숨긴다. */
export async function GET() {
  try {
    const { rows } = await (await getDb()).query<{ data: Signals }>("SELECT data FROM ai_signals WHERE id = 1");
    return Response.json({ ...EMPTY_SIGNALS, ...rows[0]?.data }, { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } });
  } catch {
    return Response.json(EMPTY_SIGNALS, { headers: { "Cache-Control": "no-store" } });
  }
}
