import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "아임헝그리", short_name: "아임헝그리", description: "오늘 점심 뭐 먹지?", lang: "ko", start_url: "/", display: "standalone", background_color: "#ffcf33", theme_color: "#ffcf33",
    icons: [{ src: "/icons/192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/512.png", sizes: "512x512", type: "image/png" }, { src: "/icons/512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] };
}
