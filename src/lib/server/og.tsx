import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { MENU_BY_ID } from "@/data/menus";
import { TILES, areaName } from "@/lib/areas";
import { priceStep } from "@/lib/found";
import { holiday } from "@/lib/holidays";
import { lasts, runOut, weeksOf, workdays } from "@/lib/pay";
import type { Cell } from "@/lib/plan";

/** 링크를 채팅방에 붙였을 때 뜨는 그림. 화면의 식판과 차림표를 그대로 옮긴다. */
export const size = { width: 1200, height: 630 };
const C = { y: "#ffcf33", ink: "#231a12", red: "#d4321c", mute: "#6b5a45", s0: "#f8f8f5", s1: "#e4e5e1", s2: "#cfd1cc", s3: "#a8aba5", s4: "#74776f" };
/** 동네 값이 비쌀수록 짙은 타일 색. 화면의 .p0~.p4와 같다 */
const PAINT = ["#fff0b8", "#ffd95c", "#ffb347", "#f0803c", "#cb2f1a"];
const read = (path: string) => readFile(join(/* turbopackIgnore: true */ process.cwd(), path));

let ready: Promise<Buffer[]> | undefined;
const fonts = async () => {
  ready ??= Promise.all([
    read("node_modules/@fontsource/black-han-sans/files/black-han-sans-korean-400-normal.woff"),
    read("node_modules/@fontsource/black-han-sans/files/black-han-sans-latin-400-normal.woff"),
    read("node_modules/pretendard/dist/web/static/woff/Pretendard-Bold.woff"),
  ]);
  const [ko, en, body] = await ready;
  return [{ name: "Head", data: ko, weight: 400 as const }, { name: "HeadEn", data: en, weight: 400 as const }, { name: "Body", data: body, weight: 700 as const }];
};
const food = async (id?: string | null) => `data:image/svg+xml;base64,${(await read(`public/food/${id && MENU_BY_ID.has(id) ? id : "_custom"}.svg`)).toString("base64")}`;
const head = "Head, HeadEn, Body";

function Side({ town, lines, note, pic }: { town?: string; lines: string[]; note: string; pic?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 336, height: "100%" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        {town && <div style={{ display: "flex", background: C.ink, color: C.y, borderRadius: 22, padding: "12px 24px 10px", fontSize: town.length > 3 ? 62 : 78, lineHeight: 1.1, marginBottom: 16 }}>{town}</div>}
        {lines.map((l) => <div key={l} style={{ display: "flex", fontSize: l.length > 6 ? 48 : l.length > 4 ? 60 : 78, lineHeight: 1.16 }}>{l}</div>)}
        <div style={{ display: "flex", flexDirection: "column", fontFamily: "Body", fontSize: 27, lineHeight: 1.4, marginTop: 16, color: "#4a3a24", wordBreak: "keep-all" }}>{note.split("\n").map((l) => <div key={l} style={{ display: "flex" }}>{l}</div>)}</div>
      </div>
      {pic && <img src={pic} width={lines.length > 2 ? 150 : 250} height={lines.length > 2 ? 150 : 250} alt="" />}
      <div style={{ display: "flex", alignItems: "center", fontSize: 34 }}>
        <svg width="46" height="46" viewBox="0 0 64 64" style={{ marginRight: 12 }}><path d="M24 5c-6 6 5 8 0 15M39 5c-6 6 5 8 0 15" fill="none" stroke={C.ink} strokeWidth="5" strokeLinecap="round" /><path d="M5 27h54c0 16-10 27-20 30H25C15 54 5 43 5 27Z" fill={C.ink} /><path d="M12 33h40" stroke={C.red} strokeWidth="6" strokeLinecap="round" /></svg>아임헝그리
      </div>
    </div>
  );
}
/** 그림 도구는 <>…</>를 상자 하나로 치므로 배열로 넘긴다 */
const page = async (...children: React.ReactElement[]) => new ImageResponse(<div style={{ display: "flex", width: "100%", height: "100%", padding: "42px 44px", gap: 36, background: C.y, color: C.ink, fontFamily: head }}>{children}</div>, { ...size, fonts: await fonts() });

export async function trayImage({ town, lines = ["점심", "식단표"], note, cells }: { town?: string; lines?: string[]; note: string; cells: Cell[] }) {
  const pics = await Promise.all(cells.map((c) => food(c.menu?.id)));
  const well = (c: Cell, i: number) => (
    <div key={c.date} style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", flex: 1, paddingBottom: 12, borderRadius: 34, background: C.s2, borderTop: `8px solid ${C.s3}`, borderBottom: `4px solid ${C.s0}` }}>
      <div style={{ position: "absolute", left: 16, top: 8, fontSize: 32, display: "flex" }}>{c.day}</div>
      <img src={pics[i]} width={i < 3 ? 134 : 146} height={i < 3 ? 134 : 146} alt="" />
      <div style={{ display: "flex", fontFamily: "Body", fontSize: c.title.length > 8 ? 23 : 28, lineHeight: 1.25, marginTop: 4, textAlign: "center" }}>{c.title.length > 13 ? `${c.title.slice(0, 12)}…` : c.title}</div>
      <div style={{ display: "flex", fontFamily: "Body", fontSize: 23, lineHeight: 1.25, color: "#3a3b35" }}>{c.note}</div>
    </div>
  );
  return page(
    <Side key="side" town={town} lines={lines} note={note} />,
    <div key="tray" style={{ display: "flex", flexDirection: "column", flex: 1, gap: 14, padding: 20, borderRadius: 54, background: C.s1, border: `5px solid ${C.s4}`, boxShadow: `inset 0 0 0 5px ${C.s0}` }}>
      <div style={{ display: "flex", flex: 1, gap: 14 }}>{cells.slice(0, 3).map(well)}</div>
      <div style={{ display: "flex", flex: 1, gap: 14 }}>{cells.slice(3).map((c, i) => well(c, i + 3))}</div>
    </div>,
  );
}

/** 점심 방송: 벽에 건 모니터에 그날 메뉴와 자막 */
export async function airImage({ town, cell }: { town: string; cell: Cell }) {
  const pic = await food(cell.menu?.id), body = { display: "flex", fontFamily: "Body" };
  return page(
    <Side key="side" town={town} lines={["점심", "방송"]} note="평일 11시 50분에 종을 치고 읽어 줘요" />,
    <div key="tv" style={{ display: "flex", flexDirection: "column", flex: 1, padding: "18px 18px 0", borderRadius: 44, background: C.ink }}>
      <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 26, padding: "0 26px", borderRadius: 28, background: "#fff3c9" }}>
        <img src={pic} width={300} height={300} alt="" />
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ ...body, fontSize: 28 }}>{cell.day}요일 점심</div>
          <div style={{ display: "flex", fontSize: cell.title.length > 7 ? 50 : 66, lineHeight: 1.14, margin: "8px 0 10px", wordBreak: "keep-all" }}>{cell.title}</div>
          <div style={{ ...body, fontSize: 32 }}>{cell.note}</div>
        </div>
      </div>
      <div style={{ ...body, justifyContent: "center", padding: "24px 24px 30px", color: "#fff", fontSize: 30 }}>딩동댕동, {town} 점심 방송입니다.</div>
    </div>,
  );
}

/** 밥상 엎기: 다리가 위로 간 밥상과 날아가는 그릇 */
export async function flipImage({ town, lines = ["밥상", "엎기"], note = "싫으면 말없이 휴대폰을 뒤집어요. 다음 상이 나와요", menus }: { town?: string; lines?: string[]; note?: string; menus: string[] }) {
  const pics = await Promise.all([0, 1, 2, 3].map((i) => food(menus[i % Math.max(1, menus.length)])));
  const leg = (d: string) => <g key={d} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={C.ink} strokeWidth="25" /><path d={d} stroke={C.s2} strokeWidth="15" /><path d={d} stroke={C.s0} strokeWidth="5" /></g>;
  return page(
    <Side key="side" town={town} lines={lines} note={note} />,
    <div key="mess" style={{ position: "relative", display: "flex", flex: 1 }}>
      <svg width="740" height="546" viewBox="0 0 740 546" style={{ position: "absolute", left: 0, top: 0 }}>
        <ellipse cx="372" cy="468" rx="270" ry="40" fill={C.ink} fillOpacity=".17" />
        <g transform="rotate(-13 370 360)">
          {leg("M196 356V218q0-16 16-16h44q16 0 16 16v126")}{leg("M468 344V218q0-16 16-16h44q16 0 16 16v138")}
          <ellipse cx="370" cy="396" rx="286" ry="86" fill="#3a1509" /><ellipse cx="370" cy="368" rx="286" ry="86" fill="#d39a62" /><ellipse cx="370" cy="368" rx="286" ry="86" fill="none" stroke="#93411f" strokeWidth="11" />
          <path d="M150 332h440M104 368h532M150 404h440" stroke="#bd8149" strokeWidth="4" />
          {leg("M150 384V240q0-16 16-16h54q16 0 16 16v150")}{leg("M504 390V240q0-16 16-16h54q16 0 16 16v144")}
        </g>
        <path d="M40 330l-34 16M58 408l-34 30M690 214l36-20M700 300l36 4" stroke={C.red} strokeWidth="11" strokeLinecap="round" />
      </svg>
      {[[12, 34, 196, -28], [246, -14, 214, 14], [486, 18, 186, 34], [318, 176, 128, -50]].map(([left, top, w, turn], i) => <img key={i} src={pics[i]} width={w} height={w} alt="" style={{ position: "absolute", left, top, transform: `rotate(${turn}deg)` }} />)}
      <div style={{ position: "absolute", right: 0, bottom: -12, display: "flex", fontSize: 88, lineHeight: 1.1, color: C.red, transform: "rotate(-5deg)" }}>와장창!</div>
    </div>,
  );
}

/** 메뉴와 값을 적은 차림표. 줄이 적으면 음식 그림을 크게 곁들인다. */
export async function listImage({ town, lines, note, rows, menu }: { town?: string; lines: string[]; note: string; rows: { name: string; sub?: string; value: string; menu?: string | null }[]; menu?: string | null }) {
  const few = rows.slice(0, 5), roomy = few.length > 0 && few.length < 4, pics = roomy ? await Promise.all(few.map((r) => food(r.menu ?? menu))) : [], one = menu ? await food(menu) : null;
  return page(
    <Side key="side" town={town} lines={lines} note={note} pic={one && few.length > 3 && !town ? one : undefined} />,
    <div key="list" style={{ display: "flex", flexDirection: "column", justifyContent: few.length > 3 ? "space-between" : "center", flex: 1, padding: "30px 40px", gap: roomy ? 18 : 10, background: "#fff", border: `4px solid ${C.ink}` }}>
      {one && !few.length && <div style={{ display: "flex", justifyContent: "center" }}><img src={one} width={420} height={420} alt="" /></div>}
      {few.map((r, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center" }}>
          {roomy && <img src={pics[i]} width={132} height={132} alt="" style={{ marginRight: 26 }} />}
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", fontFamily: "Body", fontSize: 36, lineHeight: 1.25 }}>
              <div style={{ display: "flex" }}>{r.name.length > (roomy ? 10 : 14) ? `${r.name.slice(0, roomy ? 9 : 13)}…` : r.name}</div>
              <div style={{ display: "flex", flex: 1, height: 6, margin: "0 16px", overflow: "hidden" }}><svg width="700" height="6" viewBox="0 0 700 6" style={{ flexShrink: 0 }}><path d="M3 3H700" stroke="#cdbf9f" strokeWidth="5" strokeLinecap="round" strokeDasharray="0 12" /></svg></div>
              <div style={{ display: "flex" }}>{r.value}</div>
            </div>
            {r.sub && <div style={{ display: "flex", fontFamily: "Body", fontSize: 24, color: C.mute }}>{r.sub}</div>}
          </div>
        </div>))}
    </div>,
  );
}

/** 동네별 화면의 타일 지도 */
export async function mapImage({ lines, note, mids }: { lines: string[]; note: string; mids: Map<string, number> }) {
  const w = 98, h = 40;
  return page(
    <Side key="side" lines={lines} note={note} />,
    <div key="map" style={{ position: "relative", display: "flex", flex: 1, background: "#fdfdfa", border: `4px solid ${C.ink}` }}>
      {TILES.map((t) => { const mid = mids.get(t.slug), step = mid ? priceStep(mid) : -1; return (
        <div key={t.slug} style={{ position: "absolute", left: 12 + (t.x - 1) * w, top: 9 + (t.y - 1) * h, width: w - 3, height: h - 3, display: "flex", alignItems: "center", justifyContent: "center", background: PAINT[step] ?? "#efece2", color: step === 4 ? "#fff" : mid ? C.ink : C.mute, fontFamily: "Body", fontSize: 21 }}>{t.name}</div>); })}
    </div>,
  );
}

const WEEKDAYS = ["월", "화", "수", "목", "금"], date = (d: string) => String(Number(d.slice(8)));
/** 동네 식대 달력: 하루가 식권 한 장. 노란 식권에는 남은 식대를, 바닥나는 날은 빨갛게 */
export async function payImage({ town, title, note, month, pay, price }: { town: string; title: string; note: string; month: string; pay: number; price: number }) {
  const days = workdays(month), l = lasts(pay, price, days), weeks = weeksOf(month), h = Math.floor((410 - weeks.length * 9) / weeks.length);
  const hole = (left: number) => <div key={left} style={{ position: "absolute", left, top: h / 2 - 9, width: 18, height: 18, borderRadius: 9, background: "#fff" }} />;
  return page(
    <Side key="side" town={town} lines={["식대", "달력"]} note={note} />,
    <div key="month" style={{ display: "flex", flexDirection: "column", flex: 1, padding: "16px 22px 0", background: "#fff", border: `4px solid ${C.ink}` }}>
      <div style={{ display: "flex", fontSize: 50, lineHeight: 1.2 }}>{title}</div>
      <div style={{ display: "flex", gap: 10, marginBottom: 6 }}>{WEEKDAYS.map((d) => <div key={d} style={{ display: "flex", justifyContent: "center", width: 129, fontSize: 25 }}>{d}</div>)}</div>
      {weeks.map((w, i) => <div key={i} style={{ display: "flex", gap: 10, marginBottom: 9 }}>{w.map((d, j) => {
        const n = d ? days.indexOf(d) + 1 : 0, left = pay - price * n, off = d && holiday(d), paid = !!d && !off && left >= 0, end = paid && n === l.times && !l.full;
        return <div key={j} style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 129, height: h, background: end ? C.red : paid ? C.y : off ? C.s1 : "#fff", color: end ? "#fff" : off ? C.red : paid ? C.ink : C.mute, border: d && !off && !paid ? "2px dashed #b9a684" : "0 solid #fff" }}>
          <div style={{ display: "flex", fontSize: 30, lineHeight: 1.05 }}>{d ? date(d) : ""}</div>
          <div style={{ display: "flex", fontFamily: "Body", fontSize: 19, lineHeight: 1.2 }}>{off || (paid ? left.toLocaleString("ko-KR") : "")}</div>
          {(paid || off) && hole(-9)}{(paid || off) && hole(120)}
        </div>; })}</div>)}
    </div>,
  );
}

/** 전국 식대 달력: 식대가 바닥나는 날에 동네 타일을 꽂는다. 하루에 몰린 동네가 많으면 타일이 낮아진다 */
export async function drainImage({ note, month, pay, prices }: { note: string; month: string; pay: number; prices: { area: string; mid: number }[] }) {
  const weeks = weeksOf(month), { on } = runOut(prices, pay, workdays(month)), rows = weeks.map((w) => Math.max(0, ...w.map((d) => Math.ceil(((d && on.get(d)?.length) || 0) / 2))));
  const h = Math.min(32, Math.floor((500 - weeks.length * 38) / Math.max(1, rows.reduce((a, b) => a + b, 0))));
  return page(
    <Side key="side" lines={["식대", "바닥나는 날"]} note={note} />,
    <div key="month" style={{ display: "flex", flexDirection: "column", flex: 1, background: "#fff", border: `4px solid ${C.ink}` }}>
      <div style={{ display: "flex", background: C.y }}>{WEEKDAYS.map((d) => <div key={d} style={{ display: "flex", flex: 1, justifyContent: "center", fontSize: 26, lineHeight: 1.3 }}>{d}</div>)}</div>
      {weeks.map((w, i) => <div key={i} style={{ display: "flex", flexGrow: 1, height: 38 + rows[i] * h, borderTop: `2px solid ${C.ink}` }}>{w.map((d, j) => (
        <div key={j} style={{ display: "flex", flexDirection: "column", width: 146, padding: "3px 4px 0 6px", borderLeft: j ? `1px solid ${C.ink}` : "0 solid #fff" }}>
          <div style={{ display: "flex", fontSize: 27, lineHeight: 1.15, color: d && holiday(d) ? C.red : C.ink }}>{d ? date(d) : ""}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 3 }}>{((d && on.get(d)) || []).map((p) => { const step = priceStep(p.mid); return <div key={p.area} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 65, height: h - 3, background: PAINT[step], color: step === 4 ? "#fff" : C.ink, fontFamily: "Body", fontSize: Math.min(19, Math.round(h * 0.62)) }}>{areaName(p.area)}</div>; })}</div>
        </div>))}</div>)}
    </div>,
  );
}

/** 노란 식탁 위에 접시만 놓은 그림 */
export async function platesImage({ lines, note, menus }: { lines: string[]; note: string; menus: string[] }) {
  const pics = await Promise.all(menus.map(food));
  return page(
    <Side key="side" lines={lines} note={note} />,
    <div key="plates" style={{ display: "flex", flexWrap: "wrap", alignContent: "center", justifyContent: "center", flex: 1, gap: 18 }}>{pics.map((p, i) => <img key={i} src={p} width={168} height={168} alt="" style={{ marginTop: i % 2 ? 34 : 0 }} />)}</div>,
  );
}
