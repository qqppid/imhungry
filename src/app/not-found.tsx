import Link from "next/link";
export const metadata = { title: "없는 페이지" };
export default function NotFound() {
  return <><div className="band"><h1>페이지를 찾을 수 없어요</h1></div><div className="sheet"><div className="empty"><img src="/food/_custom.svg" width={128} height={128} alt="" /><p>주소가 바뀌었거나 삭제된 페이지예요.</p><Link className="btn dark" href="/">홈으로</Link></div></div></>;
}
