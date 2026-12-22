"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <><div className="band"><h1>오류가 발생했어요</h1></div><div className="sheet"><div className="empty"><p>화면을 불러오지 못했어요. 저장된 기록은 그대로 있어요.</p><button type="button" className="btn dark" onClick={reset}>다시 시도</button></div></div></>;
}
