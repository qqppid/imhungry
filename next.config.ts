import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["pg", "@electric-sql/pglite"],
  // Vercel에서는 외부 Postgres만 쓰므로 내장 DB를 배포본에서 뺀다
  outputFileTracingIncludes: { "/**/opengraph-image*": [
    // 공유 그림을 그릴 때 읽는 글꼴과 음식 그림
    "public/food/*.svg", "node_modules/@fontsource/black-han-sans/files/black-han-sans-{korean,latin}-400-normal.woff", "node_modules/pretendard/dist/web/static/woff/Pretendard-Bold.woff",
  ] },
  outputFileTracingExcludes: process.env.VERCEL ? { "/**": ["node_modules/@electric-sql/**"] } : undefined,
  async headers() {
    return [
      { source: "/(.*)", headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ] },
      { source: "/food/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
};
export default config;
