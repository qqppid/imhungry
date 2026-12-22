import { AREA_BY_SLUG, areaName } from "@/lib/areas";
import { addDays } from "@/lib/date";
import { seoulToday } from "@/lib/plan";
import { plainWeek } from "@/lib/server/weeks";
import { calendar } from "@/lib/share";

export const revalidate = 3600;
export const generateStaticParams = () => [];

/** 캘린더 앱이 구독하는 주소. 지난주와 이번 주 점심을 준다. */
export async function GET(_req: Request, { params }: { params: Promise<{ area: string }> }) {
  const { area } = await params;
  if (!AREA_BY_SLUG.has(area)) return new Response("없는 동네예요", { status: 404 });
  const today = seoulToday(), weeks = [];
  for (const day of [addDays(today, -7), today]) { const w = await plainWeek(area, day); if (w.week) weeks.push({ cells: w.cells, week: w.week }); }
  return new Response(calendar(area, `${areaName(area)} 점심 식단표`, weeks), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `inline; filename="lunch-${area}.ics"`, "Cache-Control": "public, max-age=3600" } });
}
