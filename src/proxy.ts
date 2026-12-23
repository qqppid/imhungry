import { NextResponse, type NextRequest } from "next/server";
import { AREA_BY_SLUG } from "@/lib/areas";

/** 전에 고른 동네가 있으면 첫 화면을 그 동네 식단표로, 밥상 엎기를 그 동네 밥상으로 연다 */
export function proxy(req: NextRequest) {
  const area = req.cookies.get("ih_area")?.value;
  if (area && AREA_BY_SLUG.has(area)) return NextResponse.rewrite(new URL(`/area/${area}${req.nextUrl.pathname === "/flip" ? "/flip" : ""}`, req.url));
}
export const config = { matcher: [{ source: "/", has: [{ type: "cookie", key: "ih_area" }] }, { source: "/flip", has: [{ type: "cookie", key: "ih_area" }] }] };
