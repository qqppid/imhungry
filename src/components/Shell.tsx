"use client";
import { CalendarDays, Dices, MapPin, Settings2, Ticket, UserRound, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { FlipIcon } from "./Bap";
import { Going } from "./Going";
import { Mark, TrayIcon } from "./Logo";
import { StoreProvider, useStore } from "./store";
import { Out } from "./ui";
import { SITE } from "@/lib/site";
import type { Signals } from "@/lib/types";

/** 밥상 엎기와 식대는 넓은 화면의 머리에만 둔다. 휴대폰에서는 첫 화면의 식판 안과 바로 밑에 있다. */
const WIDE = ["/flip", "/pay"];
const TABS = [["/", "식단표", TrayIcon], ["/flip", "밥상 엎기", FlipIcon], ["/pay", "식대", Ticket], ["/towns", "동네별", MapPin], ["/pick", "뽑기", Dices], ["/menu", "메뉴", UtensilsCrossed], ["/log", "기록", CalendarDays]] as const;
/** 가게, 업종, 리포트처럼 탭에 없는 화면이 어느 탭에 속하는지. Vercel이 첫 화면을 다시 만들 때는 주소가 /가 아니라 /index로 들어온다. */
const UNDER: Record<string, string> = { index: "/", area: "/", s: "/", shop: "/towns", kind: "/towns", report: "/log" };

function Frame({ children }: { children: ReactNode }) {
  const path = usePathname(), router = useRouter();
  const { kind, user, town, toast, hush, endDemo } = useStore();
  const top = path.split("/")[1], room = WIDE.find((r) => path.endsWith(r)), here = room ?? UNDER[top] ?? `/${top}`;
  /** 휴대폰 탭에 없는 화면에서 대신 켤 탭 */
  const under = room === "/pay" && top !== "area" ? "/towns" : "/";
  const home = town ? `/area/${town}` : "/";
  // 뽑기 화면 맨 위에서는 접시가 헤더 밑까지 깔리게 헤더 바탕을 비운다
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const f = () => setScrolled(scrollY > 4);
    f(); addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  const clear = path === "/pick" && kind !== "demo";
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(hush, toast.undo ? 6000 : 3500);
    return () => clearTimeout(t);
  }, [toast, hush]);
  const links = TABS.map(([href, name, Icon]) => ({ href: href === "/" ? home : href, name, Icon, on: here === href || (room && href === under) ? ("page" as const) : undefined }));
  return (
    <>
      <header className={`top ${clear && !scrolled ? "clear" : ""}`}><div>
        <Link className="logo" href={home} aria-label="아임헝그리 첫 화면"><Mark />아임헝그리</Link>
        <nav aria-label="주요 화면">{links.map((l) => <Link key={l.name} href={l.href} aria-current={room && l.href !== room ? undefined : l.on}>{l.name}</Link>)}</nav>
        <div className="me">
          <Link className="gear" href="/settings" aria-label="설정"><Settings2 size={23} aria-hidden /></Link>
          {user ? <Link href="/settings#account"><UserRound size={20} aria-hidden />{user.username}</Link>
            : kind === "demo" ? null
            : <><Link href="/login">로그인</Link><Link className="join" href="/signup">회원가입</Link></>}
        </div>
      </div></header>
      {kind === "demo" && <div className="demo"><span>체험 모드 · 30일 예시 기록이에요. 창을 닫으면 삭제돼요.</span><button type="button" onClick={async () => { await endDemo(); router.push(home); }}>체험 종료</button></div>}
      <main className={clear ? "under" : ""}>{children}</main>
      <footer className="foot">
        <nav aria-label="안내"><Link href="/about">서비스 소개</Link><Link href="/demo">체험하기</Link><Link href="/about#rules">이용수칙</Link><Link href="/terms">이용약관</Link><Link href="/privacy"><b>개인정보 처리방침</b></Link></nav>
        <p>가게·메뉴·값은 AI 답변에서 옮겼어요. <Out href="https://www.genrank.com">출처: GenRank.com</Out><br />made by {SITE.maker} · blog : <a href={SITE.blog} target="_blank" rel="noopener">{SITE.blog}</a></p>
      </footer>
      <nav className="tabs" aria-label="주요 화면">{links.filter((l) => !WIDE.includes(l.href)).map((l) => <Link key={l.name} href={l.href} aria-current={l.on}><l.Icon size={24} aria-hidden />{l.name}</Link>)}</nav>
      <Going />
      <div role="status" aria-live="polite">{toast && (
        <div className="toast" key={toast.n}><p>{toast.text}</p>{toast.undo && <button type="button" onClick={() => { toast.undo!.run(); hush(); }}>{toast.undo.label}</button>}</div>
      )}</div>
    </>
  );
}
export function Shell({ signals, children }: { signals: Signals; children: ReactNode }) { return <StoreProvider signals={signals}><Frame>{children}</Frame></StoreProvider>; }
