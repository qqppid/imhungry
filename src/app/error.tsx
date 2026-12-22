"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const [off, setOff] = useState(false);
  useEffect(() => { console.error(error); setOff(!navigator.onLine); }, [error]);
  return (
    <>
      <div className="band"><h1>{off ? "인터넷이 끊겼어요" : "이 화면을 못 불러왔어요"}</h1></div>
      <div className="sheet"><div className="empty">
        <img src="/food/_custom.svg" width={128} height={128} alt="" />
        <p>{off ? "연결되면 다시 눌러 주세요." : "서버가 잠깐 답하지 못했어요. 잠시 뒤에 다시 눌러 주세요."} 저장한 기록과 식단은 그대로 있어요.</p>
        <button type="button" className="btn dark" onClick={() => retry()}>다시 불러오기</button>
        <Link className="btn" href="/pick">메뉴 뽑기는 바로 할 수 있어요</Link>
      </div></div>
    </>
  );
}
