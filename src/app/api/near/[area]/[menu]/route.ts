import { rowsOf, type Row } from "@/components/Prices";
import { MENU_BY_ID } from "@/data/menus";
import { AREA_BY_SLUG } from "@/lib/areas";
import { loadBoard } from "@/lib/server/boards";

export const revalidate = 3600;
export const generateStaticParams = () => [];

/** 고른 동네의 답변에서 이 메뉴를 파는 가게. 뽑기와 메뉴 화면이 부른다. */
export async function GET(_req: Request, { params }: { params: Promise<{ area: string; menu: string }> }) {
  const { area, menu } = await params;
  if (!AREA_BY_SLUG.has(area) || !MENU_BY_ID.has(menu)) return Response.json({ error: "없는 동네나 메뉴예요" }, { status: 404 });
  const board = await loadBoard(area);
  const rows = (board?.asks ?? []).flatMap(({ slug, week, hidden, kind }, i) => rowsOf(board!, i).filter((r) => r.d.menu === menu).map(({ d: _, s: __, ...r }): Row => ({ ...r, ask: { slug, week, hidden, kind } })));
  return Response.json({ week: board?.week ?? null, rows: rows.slice(0, 8) });
}
