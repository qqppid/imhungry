import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/black-han-sans";
import "./globals.css";
import { Shell } from "@/components/Shell";
import { SITE } from "@/lib/site";

const description = "알레르기와 최근에 먹은 음식을 보고 오늘 먹을 메뉴를 골라줘. 사먹을 곳도, 집에서 하는 조리법도 바로 나와.";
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
