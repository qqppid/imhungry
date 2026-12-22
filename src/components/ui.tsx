"use client";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { MENU_BY_ID, matchMenu } from "@/data/menus";
import type { Meal } from "@/lib/types";

export function Food({ id, size = 200, eager, className, alt = "" }: { id: string | null | undefined; size?: number; eager?: boolean; className?: string; alt?: string }) {
  return <img src={`/food/${id && MENU_BY_ID.has(id) ? id : "_custom"}.svg`} width={size} height={size} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" className={className} />;
}
/** GenRank처럼 바깥으로 나가는 링크. 화살표 앞뒤에서 줄이 바뀌지 않게 붙임 글자(U+2060)로 묶는다 */
export const Out = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noopener">{children}<span aria-hidden="true">{"\u2060↗\u2060"}</span></a>;
export const menuIdOf = (m: Pick<Meal, "menuId" | "name">) => m.menuId ?? matchMenu(m.name)?.id ?? null;

export function Seg<T extends string>({ label, value, options, onChange, className = "", disabled }: {
  label: string; value: T | null; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; className?: string; disabled?: (v: T) => boolean;
}) {
  return (
    <div className={`seg ${className}`} role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} type="button" aria-pressed={v === value} disabled={disabled?.(v)} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  );
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = overflow; d.close(); };
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="dlg-title" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dlg">
        <header>
          <h2 id="dlg-title" tabIndex={-1} autoFocus>{title}</h2>
          <button type="button" className="icon" aria-label="닫기" onClick={onClose}><X /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
