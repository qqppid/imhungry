import type { Metadata } from "next";
import { AreaView, areaMeta } from "@/components/AreaView";
import { FIRST_AREA } from "@/lib/areas";
import { pageMeta } from "@/lib/site";

export const revalidate = 3600;
export async function generateMetadata(): Promise<Metadata> {
  const { description } = await areaMeta(FIRST_AREA), title = "싫으면 휴대폰을 뒤집어 엎는 점심 식단표";
  return { ...pageMeta("/", title, `싫은 사람은 휴대폰을 뒤집어 밥상을 엎어요. ${description}`, { image: null }), title: { absolute: `아임헝그리 | ${title}` } };
}
/** 전에 고른 동네가 있으면 src/proxy.ts가 그 동네로 연다 */
export default function Page() { return <AreaView area={FIRST_AREA} />; }
