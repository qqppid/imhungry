"use client";
import { CalendarDays, ChartColumn, Settings2, Soup, UserRound, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Mark } from "./Logo";
import { StoreProvider, useStore } from "./store";
import { SITE } from "@/lib/site";

const TABS = [["/", "오늘", Soup], ["/menu", "메뉴", UtensilsCrossed], ["/log", "기록", CalendarDays], ["/report", "리포트", ChartColumn], ["/settings", "설정", Settings2]] as const;

function Frame({ children }: { children: ReactNode }) {
  const path = usePathname(), router = useRouter();
  const { kind, user, toast, hush, endDemo } = useStore();
  const on = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`)) || undefined;
  // 첫 화면 맨 위에서는 접시가 헤더 밑까지 깔리게 헤더 바탕을 비운다
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const f = () => setScrolled(scrollY > 4);
    f(); addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  const clear = path === "/" && kind !== "demo";
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(hush, toast.undo ? 6000 : 3500);
    return () => clearTimeout(t);
  }, [toast, hush]);
  return (
    <>
      <header className={`top ${clear && !scrolled ? "clear" : ""}`}><div>
        <Link className="logo" href="/" aria-label="아임헝그리 첫 화면"><Mark />아임헝그리</Link>
        <nav aria-label="주요 화면">{TABS.map(([href, name]) => <Link key={href} href={href} aria-current={on(href) && "page"}>{name}</Link>)}</nav>
        <div className="me">
          {user ? <Link href="/settings#account"><UserRound size={20} aria-hidden />{user.username}</Link>
            : kind === "demo" ? null
            : <><Link className="hide" href="/login">로그인</Link><Link className="join" href="/signup">가입하기</Link></>}
        </div>
      </div></header>
      {kind === "demo" && <div className="demo"><span>체험 중이야. 30일 치 예시 기록이 들어 있고, 창을 닫으면 사라져.</span><button type="button" onClick={async () => { await endDemo(); router.push("/"); }}>체험 끝내기</button></div>}
      <main className={clear ? "under" : ""}>{children}</main>
      <footer className="foot">
        <nav aria-label="안내"><Link href="/about">아임헝그리 소개</Link><Link href="/demo">체험하기</Link><Link href="/about#rules">이용수칙</Link><Link href="/terms">이용약관</Link><Link href="/privacy"><b>개인정보 처리방침</b></Link></nav>
        <p>AI 언급 데이터 <a href="https://www.genrank.com" target="_blank" rel="noopener">Source: GenRank.com</a><br />made by {SITE.maker} · blog : <a href={SITE.blog} target="_blank" rel="noopener">{SITE.blog}</a></p>
      </footer>
      <nav className="tabs" aria-label="주요 화면">{TABS.map(([href, name, Icon]) => <Link key={href} href={href} aria-current={on(href) && "page"}><Icon size={24} aria-hidden />{name}</Link>)}</nav>
      <div role="status" aria-live="polite">{toast && (
        <div className="toast" key={toast.n}><p>{toast.text}</p>{toast.undo && <button type="button" onClick={() => { toast.undo!.run(); hush(); }}>{toast.undo.label}</button>}</div>
      )}</div>
    </>
  );
}
export function Shell({ children }: { children: ReactNode }) { return <StoreProvider><Frame>{children}</Frame></StoreProvider>; }
