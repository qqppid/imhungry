import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AreaView, areaMeta } from "@/components/AreaView";
import { AREA_BY_SLUG } from "@/lib/areas";

type Props = { params: Promise<{ area: string }> };
export const revalidate = 3600;
/** 빌드할 때 미리 만들지 않고 처음 열 때 만들어 둔다 */
export const generateStaticParams = () => [];
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { area } = await params;
  return AREA_BY_SLUG.has(area) ? areaMeta(area) : {};
}
export default async function Page({ params }: Props) {
  const { area } = await params;
  if (!AREA_BY_SLUG.has(area)) notFound();
  return <AreaView area={area} />;
}
