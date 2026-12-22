"use client";
import { useEffect, useState } from "react";

/** 벽에 붙인 식단표나 모니터를 휴대폰으로 찍으면 가게와 지도가 있는 화면이 열린다. 인쇄한 식단표와 점심 방송 화면에만 나온다. */
export function Qr({ url }: { url: string }) {
  const [qr, setQr] = useState({ size: 0, d: "" });
  useEffect(() => {
    let live = true;
    void import("uqr").then(({ encode }) => { const { size, data } = encode(url, { border: 0 }); if (live) setQr({ size, d: data.map((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : "")).join("")).join("") }); });
    return () => { live = false; };
  }, [url]);
  return <div className="qr"><span>휴대폰으로 찍으면<br />지도와 가게가 열려요</span>{qr.size > 0 && <svg viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges" aria-hidden="true"><path d={qr.d} /></svg>}</div>;
}
