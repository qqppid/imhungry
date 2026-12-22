import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MenuPage } from "@/components/Gallery";
import { MENUS, MENU_BY_ID } from "@/data/menus";

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => MENUS.map((m) => ({ id: m.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = MENU_BY_ID.get((await params).id);
  return m ? { title: m.recipe ? `${m.name} 재료와 조리법` : m.name, description: `${m.line}. 1인분 약 ${m.kcal}kcal, 단백질 ${m.protein}g.` } : {};
}
export default async function Page({ params }: Props) {
  const m = MENU_BY_ID.get((await params).id);
  if (!m) notFound();
  return <MenuPage menu={m} />;
}
