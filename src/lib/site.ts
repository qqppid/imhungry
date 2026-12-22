export const SITE = {
  maker: "qqppid",
  blog: "https://qqppid.xyz",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://imhungry.co.kr",
  /** 개인정보 문의를 받을 주소. 공개되는 값이라 개인 메일 대신 전용 메일을 권한다. */
  contact: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
};
