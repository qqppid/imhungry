"use client";
import { LoaderCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * 누른 화면이 바로 열리지 않으면 기다리는 중이라고 알려 준다.
 * loading.tsx를 두면 첫 HTML에 빈 화면이 먼저 담기고 본문은 숨겨져서, 화면을 옮길 때만 여기서 따로 띄운다.
 */
export function Going() {
  const path = usePathname(), [text, setText] = useState("");
  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];
    const stop = () => { timers.forEach(clearTimeout); timers = []; };
    const go = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest("a") : null;
      if (!a || a.target || a.hasAttribute("download") || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.origin !== location.origin || a.pathname === location.pathname) return;
      stop();
      timers = [setTimeout(() => setText("불러오고 있어요"), 350), setTimeout(() => setText("평소보다 오래 걸리네요. 조금만 더 기다려 주세요"), 7000)];
    };
    addEventListener("click", go);
    return () => { stop(); setText(""); removeEventListener("click", go); };
  }, [path]);
  return <div role="status">{text && <p className="toast going"><LoaderCircle size={20} aria-hidden />{text}</p>}</div>;
}
