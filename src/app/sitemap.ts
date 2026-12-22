import type { MetadataRoute } from "next";
import { MENUS } from "@/data/menus";
import { SITE } from "@/lib/site";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/menu", "/demo", "/about", "/terms", "/privacy", ...MENUS.map((m) => `/menu/${m.id}`)].map((p) => ({ url: `${SITE.url}${p}` }));
}
