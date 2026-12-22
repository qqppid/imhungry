export function Mark() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M24 5c-6 6 5 8 0 15M39 5c-6 6 5 8 0 15" fill="none" stroke="#231a12" strokeWidth="5" strokeLinecap="round" />
      <path d="M5 27h54c0 16-10 27-20 30H25C15 54 5 43 5 27Z" fill="#231a12" />
      <path d="M12 33h40" stroke="#d4321c" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
/** 다섯 칸 식판 */
export function TrayIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="3" width="20" height="18" rx="4" /><path d="M2 11h20M9 3v8M15 3v8M12 11v10" />
    </svg>
  );
}
