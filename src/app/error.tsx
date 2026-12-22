"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <><div className="band"><h1>문제가 생겼어</h1></div><div className="sheet"><div className="empty"><p>화면을 보여주다가 멈췄어. 적어둔 기록은 그대로 있어.</p><button type="button" className="btn dark" onClick={reset}>다시 열기</button></div></div></>;
}
