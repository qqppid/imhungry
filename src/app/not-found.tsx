import Link from "next/link";
import { FIRST_AREA, areaName } from "@/lib/areas";

export const metadata = { title: "없는 페이지" };
export default function NotFound() {
  return (
    <>
      <div className="band"><h1>그런 화면은 없어요</h1></div>
      <div className="sheet"><div className="empty">
        <img src="/food/_custom.svg" width={128} height={128} alt="" />
        <p>주소가 잘못됐거나, 이번 주 답변에서 빠진 가게일 수 있어요.</p>
        <div className="chips"><Link className="btn dark" href="/towns#all">동네에서 찾기</Link><Link className="btn" href={`/area/${FIRST_AREA}`}>{areaName(FIRST_AREA)} 식단표</Link></div>
      </div></div>
    </>
  );
}
