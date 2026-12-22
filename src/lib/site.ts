import type { Metadata } from "next";

export const SITE = {
  maker: "qqppid",
  blog: "https://qqppid.xyz",
  repo: "https://github.com/qqppid/imhungry",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://imhungry.co.kr",
  /** 개인정보 문의를 받을 주소. 공개되는 값이라 개인 메일 대신 전용 메일을 권한다. */
  contact: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
};

/** 화면마다 제목, 설명, 대표 주소를 검색 결과와 공유 카드에 똑같이 쓴다. 같은 폴더에 opengraph-image가 있으면 image에 null을 준다. */
export const pageMeta = (path: string, title: string, description: string, { image = "/opengraph-image", index = true }: { image?: string | null; index?: boolean } = {}): Metadata => ({
  title, description, alternates: { canonical: path }, ...(!index && { robots: { index: false } }),
  openGraph: { type: "website", locale: "ko_KR", siteName: "아임헝그리", url: path, title, description, ...(image && { images: [{ url: image, width: 1200, height: 630 }] }) },
});
