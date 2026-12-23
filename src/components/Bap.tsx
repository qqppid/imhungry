import type { CSSProperties, ReactNode, Ref } from "react";
import { WAIT } from "@/lib/flip";
import { Food } from "./ui";

/** 뒤집혀서 다리가 위로 간 밥상 */
export const FlipIcon = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <g transform="rotate(-16 12 14)"><path d="M2.5 17.5h19M6.5 17.5v-7M17.5 17.5v-7" /></g><path d="M4 6.5l1.6 1.6M10 3.5v2.4M16.4 4.6l-1 2" />
  </svg>
);

/** 위에서 본 둥근 밥상: 옻칠한 상판, 자개 테, 빛이 비친 자리 */
const Top = () => (
  <svg viewBox="0 0 400 400" aria-hidden="true">
    <circle cx="200" cy="200" r="199" fill="#3a1509" /><circle cx="200" cy="200" r="191" fill="#93411f" /><circle cx="200" cy="200" r="177" fill="#722d14" />
    <path d="M60 246c60-22 120-22 176-8s92 10 116-2M48 176c70 14 120 6 170-6s98-14 134-2M92 312c50-14 104-14 146-4s58 6 74 0M96 96c44 10 88 8 122 0s62-8 90 2" fill="none" stroke="#83381a" strokeWidth="4" strokeLinecap="round" />
    <circle cx="200" cy="200" r="163" fill="none" stroke="#f0c258" strokeWidth="5" strokeLinecap="round" strokeDasharray="0.1 15.95" />
    <path d="M44 128A172 172 0 0 1 128 44" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="9" strokeLinecap="round" />
  </svg>
);
/** 엎어진 밥상: 접어 둔 쇠 다리와 품질 표시 */
const Under = () => (
  <svg viewBox="0 0 400 400" aria-hidden="true">
    <circle cx="200" cy="200" r="199" fill="#3a1509" /><circle cx="200" cy="200" r="191" fill="#d39a62" />
    <path d="M72 58v284M136 21v358M200 9v382M264 21v358M328 58v284" stroke="#bd8149" strokeWidth="3" />
    {["M112 92v186q0 14 14 14h148q14 0 14-14V92", "M88 312V136q0-14 14-14h196q14 0 14 14v176"].map((d) => <g key={d} fill="none" strokeLinecap="round"><path d={d} stroke="#231a12" strokeWidth="21" /><path d={d} stroke="#cfd1cc" strokeWidth="13" /><path d={d} stroke="#f8f8f5" strokeWidth="4" /></g>)}
    <g transform="rotate(-8 200 206)"><rect x="138" y="166" width="124" height="80" fill="#fff" stroke="#231a12" strokeWidth="3" /><path d="M138 192h124" stroke="#231a12" strokeWidth="2" /><g fill="#231a12" fontSize="16" fontWeight="700" textAnchor="middle"><text x="200" y="185">품질 표시</text><text x="200" y="213">품명 밥상</text><text x="200" y="235">용도 엎기</text></g></g>
  </svg>
);
const plate = (inside: ReactNode) => <svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38" fill="#a8aba5" /><circle cx="40" cy="38" r="37" fill="#f8f8f5" /><circle cx="40" cy="38" r="28" fill="#e4e5e1" />{inside}</svg>;
/** 상에 늘 따라 나오는 것: 김치, 단무지, 나물, 물. 자리는 상 너비에 대한 비율이고, x와 y는 엎을 때 날아가는 쪽 */
const SIDES: { at: [number, number]; fly: [number, number, number]; art: ReactNode }[] = [
  { at: [22, 23], fly: [-150, -124, -220], art: plate(<><path d="M22 32l14-10 10 8-8 14-14 2z" fill="#d4321c" /><path d="M42 26l14 4 4 14-12 4-10-10z" fill="#e8562f" /><path d="M26 48l14-6 12 8-6 10-16-2z" fill="#c02712" /><path d="M30 30l8 6M46 34l6 6M34 52l8-2" stroke="#ffd9b8" strokeWidth="3" strokeLinecap="round" /></>) },
  { at: [78, 23], fly: [170, -170, 260], art: plate([[30, 26, -20], [46, 24, 12], [26, 42, 30], [44, 40, -8], [36, 52, 16]].map(([x, y, r]) => <path key={`${x}${y}`} d="M-10 0a10 10 0 0 1 20 0z" transform={`translate(${x} ${y + 4}) rotate(${r})`} fill="#ffd83d" stroke="#e0ab12" strokeWidth="2" strokeLinejoin="round" />)) },
  { at: [78, 77], fly: [190, 150, -300], art: plate(<g fill="none" strokeWidth="5" strokeLinecap="round"><path d="M22 34c8-12 20-12 30-6M26 46c10 6 22 6 30-4M30 28c4 12 14 18 26 18" stroke="#3f7d3a" /><path d="M24 40c10-8 22-6 32 2M34 54c8-2 14-6 18-14" stroke="#76ab4c" /></g>) },
  { at: [22, 77], fly: [-180, 170, 200], art: <svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="32" fill="#74776f" /><circle cx="40" cy="39" r="31" fill="#e4e5e1" /><circle cx="40" cy="39" r="25" fill="#a8aba5" /><circle cx="40" cy="40" r="23" fill="#d3e7ee" /><path d="M26 34a16 16 0 0 1 12-10" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" /></svg> },
];
const spoons = (
  <svg viewBox="0 0 170 44" aria-hidden="true"><g strokeLinecap="round"><path d="M38 14h126M10 32h154M10 40h154" stroke="#74776f" strokeWidth="7" /><path d="M38 13h126M10 31h154M10 39h154" stroke="#f0f0ec" strokeWidth="4" /></g><ellipse cx="22" cy="14" rx="20" ry="12" fill="#74776f" /><ellipse cx="22" cy="13" rx="18.5" ry="10.5" fill="#f0f0ec" /><ellipse cx="22" cy="14" rx="12" ry="6.5" fill="#cfd1cc" /></svg>
);
const fly = ([x, y, turn]: [number, number, number]) => ({ "--dx": `${x}%`, "--dy": `${y}%`, "--turn": `${turn}deg` });

/** 상 위에 눕힌 휴대폰 */
export const Phone = () => <svg viewBox="0 0 120 200" aria-hidden="true"><rect x="16" y="8" width="88" height="186" rx="17" fill="#8a8d86" /><rect x="16" y="4" width="88" height="186" rx="17" fill="#231a12" /><rect x="22" y="10" width="76" height="174" rx="12" fill="#ffcf33" /><circle cx="60" cy="97" r="30" fill="#93411f" /><circle cx="60" cy="97" r="25" fill="#722d14" /><circle cx="60" cy="97" r="13" fill="#f8f8f5" /><rect x="48" y="16" width="24" height="7" rx="3.5" fill="#231a12" /></svg>;

/** 한 상. over면 상이 뒤집혀 그릇이 날아가고, 남은 초는 상 둘레의 빨간 테로 줄어든다. 기울기는 --tx, --ty로 받아 그릇이 그쪽으로 미끄러진다 */
export function Bap({ ref, menu, over, left, at = 0, children }: { ref?: Ref<HTMLDivElement>; menu?: string | null; over?: boolean; /** 남은 초. 세지 않을 때는 비운다 */ left?: number; /** 몇 번째 상인지. 바뀌면 그릇을 새로 놓는다 */ at?: number; /** 메뉴 대신 상 가운데에 놓을 것 */ children?: ReactNode }) {
  return (
    <div className={over ? "bap over" : "bap"} ref={ref} aria-hidden="true">
      <div className="board">
        <div><Top /></div>
        <div><Under /></div>
      </div>
      {left !== undefined && <svg className="ring" viewBox="0 0 400 400"><circle cx="200" cy="200" r="194" pathLength={WAIT} style={{ strokeDashoffset: WAIT - left }} /></svg>}
      <div className="laid" key={at}>
        {[0, 1].map((i) => <span key={i} className="spoons" style={{ left: "50%", top: i ? "9%" : "91%", ...fly(i ? [-176, 420, 72] : [176, -390, 104]), "--rot": i ? "180deg" : "0deg" } as CSSProperties}>{spoons}</span>)}
        {SIDES.map((s, i) => <span key={i} style={{ left: `${s.at[0]}%`, top: `${s.at[1]}%`, ...fly(s.fly), "--late": `${60 + i * 45}ms` } as CSSProperties}>{s.art}</span>)}
        <span className={children ? "phone" : "main"} style={{ left: "50%", top: "50%", ...fly([18, -70, 150]) } as CSSProperties}>{children || <Food id={menu} size={320} eager />}</span>
      </div>
    </div>
  );
}
