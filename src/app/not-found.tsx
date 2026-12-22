import Link from "next/link";
export const metadata = { title: "없는 페이지" };
export default function NotFound() {
  return <><div className="band"><h1>여긴 빈 접시야</h1></div><div className="sheet"><div className="empty"><img src="/food/_custom.svg" width={128} height={128} alt="" /><p>찾는 페이지가 없거나 주소가 바뀌었어.</p><Link className="btn dark" href="/">점심 고르러 가기</Link></div></div></>;
}
