import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/black-han-sans";
import "./globals.css";
import { Shell } from "@/components/Shell";
import { loadSignals } from "@/lib/server/boards";
import { SITE } from "@/lib/site";

const description = "구내식당 없는 회사의 이번 주 점심을 AI 여섯이 답한 우리 동네 가게와 값으로 짜요. 메뉴가 싫은 사람은 휴대폰을 뒤집어 밥상을 엎고, 정한 점심은 팀 채팅으로 보내요.";
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "아임헝그리 | 싫으면 휴대폰을 뒤집어 엎는 점심 식단표", template: "%s | 아임헝그리" },
  description,
  applicationName: "아임헝그리",
  openGraph: { type: "website", locale: "ko_KR", siteName: "아임헝그리", title: "싫으면 휴대폰을 뒤집어 엎는 점심 식단표", description },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "아임헝그리", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffcf33" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="ko"><body><Shell signals={await loadSignals()}>{children}</Shell></body></html>;
}
