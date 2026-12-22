import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "아임헝그리", short_name: "아임헝그리", description: "구내식당 없는 회사의 이번 주 점심 식단표", lang: "ko", start_url: "/", display: "standalone", background_color: "#ffcf33", theme_color: "#ffcf33",
    shortcuts: [{ name: "메뉴 뽑기", url: "/pick" }, { name: "식사 기록", url: "/log" }],
    icons: [{ src: "/icons/192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/512.png", sizes: "512x512", type: "image/png" }, { src: "/icons/512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] };
}
