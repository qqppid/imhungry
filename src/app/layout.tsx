import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/black-han-sans";
import "./globals.css";
import { Shell } from "@/components/Shell";
import { SITE } from "@/lib/site";

const description = "알레르기와 최근 식사를 반영한 점심 메뉴 추천. 주변 식당 검색과 조리법도 확인할 수 있어요.";
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "아임헝그리 | 오늘 점심 뭐 먹지?", template: "%s | 아임헝그리" },
  description,
  applicationName: "아임헝그리",
  openGraph: { type: "website", locale: "ko_KR", siteName: "아임헝그리", title: "오늘 점심 뭐 먹지?", description },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "아임헝그리", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffcf33" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="ko"><body><Shell>{children}</Shell></body></html>;
}
