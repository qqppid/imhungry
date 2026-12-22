"use client";
import { AlarmClock, Maximize, Square, Tv, Volume2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ON_AIR, airScript, isAirTime, spoken, type Line } from "@/lib/air";
import { areaName } from "@/lib/areas";
import { dateText, type Cell } from "@/lib/plan";
import { Qr } from "./Qr";
import { Marked } from "./Quote";
import { useStore } from "./store";
import { Source } from "./Tray";
import { Food } from "./ui";

const NOTES = [523.25, 659.25, 783.99, 1046.5]; // 도 미 솔 도
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** 딩동댕동. 소리 파일을 내려받지 않고 그 자리에서 만든다. */
function chime(out: AudioNode, notes: number[]) {
  const ctx = out.context, from = ctx.currentTime + 0.06;
  notes.forEach((hz, i) => [[1, 0.2], [2, 0.07], [3, 0.03]].forEach(([k, loud]) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = from + i * 0.48, end = t + 1.7 / k;
    o.frequency.value = hz * k;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(g).connect(out); o.start(t); o.stop(end);
  }));
  return sleep(notes.length * 480 + 700);
}
const NICE = /natural|google/i;
/** 한국어 목소리를 듣기 좋은 것부터. 목록이 늦게 오는 브라우저가 있어 조금 기다린다. */
async function korean(): Promise<SpeechSynthesisVoice[]> {
  for (let i = 0; i < 12 && "speechSynthesis" in window; i++) {
    const all = speechSynthesis.getVoices().filter((v) => /^ko/i.test(v.lang));
    if (all.length) return all.sort((a, b) => Number(NICE.test(b.name)) - Number(NICE.test(a.name)));
    await sleep(150);
  }
  return [];
}
/** 다 읽기 전에 브라우저가 치워 버리지 않게 붙잡아 둔다 */
let speaking: SpeechSynthesisUtterance | null = null;
/** 한 줄을 읽는다. 읽기 시작하지 못하면 false */
const read = (words: string, voice: SpeechSynthesisVoice) => new Promise<boolean>((done) => {
  const u = (speaking = Object.assign(new SpeechSynthesisUtterance(words), { voice, lang: "ko-KR" }));
  const end = (ok: boolean) => { clearTimeout(t); done(ok); };
  let t = setTimeout(end, 2500, false); // 인터넷으로 읽어 주는 목소리는 아무 말 없이 멈추기도 한다
  u.onstart = () => { clearTimeout(t); t = setTimeout(end, 4000 + words.length * 260, true); }; // 다 읽었다고 알려 주지 않는 브라우저도 있다
  u.onend = () => end(true); u.onerror = () => end(false);
  speechSynthesis.speak(u);
});

/** 종을 치고 한 줄씩 읽는다. at은 지금 읽는 줄이고 종소리가 날 때는 -1, 쉴 때는 null */
function useAir(lines: Line[]) {
  const { say } = useStore();
  const [at, setAt] = useState<number | null>(null);
  const turn = useRef(0), out = useRef<GainNode | null>(null);
  /** 새 종소리 줄을 낸다. 아이폰과 아이패드는 누른 바로 그 순간에 한 번 불러 둬야 나중에도 소리를 낸다. */
  const open = useCallback(async () => {
    window.speechSynthesis?.cancel(); window.speechSynthesis?.speak(new SpeechSynthesisUtterance(""));
    const ctx = out.current?.context as AudioContext | undefined ?? new AudioContext();
    out.current?.disconnect();
    const line = (out.current = new GainNode(ctx)); line.connect(ctx.destination);
    await Promise.race([ctx.resume().catch(() => {}), sleep(300)]);
    return line;
  }, []);
  const stop = useCallback(() => { turn.current++; window.speechSynthesis?.cancel(); out.current?.disconnect(); setAt(null); }, []);
  const play = useCallback(async () => {
    const me = ++turn.current, live = () => turn.current === me;
    setAt(-1);
    const line = await open(), [voices] = await Promise.all([korean(), chime(line, NOTES)]), had = voices.length > 0;
    const mute = () => say(had ? "목소리가 나오지 않아서 글로 보여 드려요" : "이 기기에는 한국어 목소리가 없어서 글로 보여 드려요");
    if (!had && live()) mute();
    for (let i = 0; i < lines.length && live(); i++) {
      setAt(i); const words = spoken(lines[i].text);
      // 소리가 안 나는 목소리는 버리고 다음 목소리로 다시 읽는다. 하나도 없으면 눈으로 읽을 만큼 기다린다
      while (voices.length && !(await read(words, voices[0])) && live()) { speechSynthesis.cancel(); voices.shift(); if (voices.length) await sleep(200); else mute(); }
      if (live()) await sleep(voices.length ? 250 : 900 + words.length * 95);
    }
    if (live()) { setAt(lines.length); await chime(line, [...NOTES].reverse()); }
    if (live()) setAt(null);
  }, [lines, open, say]);
  /** 틀어 두기 전에 소리가 나는지 두 음만 울려 본다 */
  const test = useCallback(async () => void chime(await open(), NOTES.slice(0, 2)), [open]);
  useEffect(() => () => { stop(); void (out.current?.context as AudioContext | undefined)?.close(); out.current = null; }, [stop]);
  return { at, on: at !== null, play, stop, test };
}

const Play = ({ on, play, stop }: { on: boolean; play: () => Promise<void>; stop: () => void }) => (
  <button type="button" onClick={() => (on ? stop() : void play())}>{on ? <><Square size={18} aria-hidden />멈추기</> : <><Volume2 size={21} aria-hidden />방송 듣기</>}</button>
);

/** 식판 밑의 방송 단추. 읽는 동안 그 줄이 자막으로 나오고 식판에서는 그날 칸이 켜진다. */
export function AirBar({ area, cells, today, onDay }: { area: string; cells: Cell[]; today: string; onDay: (date: string) => void }) {
  const lines = useMemo(() => airScript(area, cells, today), [area, cells, today]), { at, on, play, stop } = useAir(lines);
  const day = at === null ? undefined : lines[at]?.date ?? today; // 끝인사와 종소리에는 오늘로 돌아온다
  useEffect(() => { if (day) onDay(day); }, [day, onDay]);
  return (
    <section className={on ? "air on" : "air"} aria-label="점심 방송">
      <Play on={on} play={play} stop={stop} />
      <p>{at === null ? lines[1].text : lines[at]?.text ?? "딩동댕동"}</p>
      <Link href={`/area/${area}/air`} title="사무실 모니터에 띄우기" prefetch={false}><Tv size={22} aria-hidden />크게 보기</Link>
    </section>
  );
}

const clock = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
/** 사무실 모니터에 띄워 두는 화면. 켜 두면 평일 11시 50분에 저절로 종을 치고 그날 점심을 읽는다. */
export function AirRoom({ area, cells, today, url, fresh }: { area: string; cells: Cell[]; today: string; /** QR로 열 주소 */ url: string; fresh: ReactNode }) {
  const lines = useMemo(() => airScript(area, cells, today), [area, cells, today]), { at, on, play, stop, test } = useAir(lines);
  const router = useRouter(), room = useRef<HTMLDivElement>(null), played = useRef("");
  const [now, setNow] = useState<Date | null>(null), [auto, setAuto] = useState(false), [wide, setWide] = useState(false);
  useEffect(() => { setNow(new Date()); setWide(document.fullscreenEnabled); }, []);
  useEffect(() => {
    const t = setInterval(() => {
      const d = new Date(); setNow(d);
      if (auto && isAirTime(d, cells, today) && played.current !== today) { played.current = today; void play(); }
    }, 1000);
    return () => clearInterval(t);
  }, [auto, cells, today, play]);
  // 며칠씩 켜 두는 화면이라 한 시간마다 새 식단이 나왔는지 본다
  useEffect(() => { const t = setInterval(() => router.refresh(), 3600_000); return () => clearInterval(t); }, [router]);
  // 방송을 기다리는 동안 화면이 꺼지지 않게 한다. 다른 창에 다녀오면 풀리므로 다시 건다
  useEffect(() => {
    if (!auto || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null, off = false;
    const hold = () => { if (document.visibilityState === "visible") navigator.wakeLock.request("screen").then((l) => { if (off) void l.release(); else lock = l; }, () => {}); };
    hold(); document.addEventListener("visibilitychange", hold);
    return () => { off = true; document.removeEventListener("visibilitychange", hold); void lock?.release(); };
  }, [auto]);
  const line = at === null ? null : lines[at], cell = cells.find((c) => c.date === (line?.date ?? today)) ?? cells[0], p = cell.pick, name = areaName(area);
  return (
    <>
      <div className="sheet wall room">
        <div className={on ? "tv on" : "tv"} ref={room}>
          <header><h1>{name} 점심 방송</h1><Play on={on} play={play} stop={stop} /><p>{auto && <span>{ON_AIR} 방송 예약</span>}<time>{now ? clock(now) : ON_AIR}</time></p></header>
          <div className="now" key={cell.date}>
            <Food id={cell.menu?.id} size={560} eager />
            <div>
              <p className="when">{cell.date === today ? "오늘 " : ""}{dateText(cell.date)} 점심</p>
              <h2 className={cell.title.length > 9 ? "long" : undefined}>{cell.title}</h2>
              <p className="fee"><b className="num">{cell.note}</b>{p && <span>{p.shop.name}</span>}</p>
              {p && <blockquote>“<Marked d={p.dish} />”<cite>{p.by}</cite></blockquote>}
            </div>
          </div>
          <p className="sub">{at === null ? lines[1].text : line?.text ?? "딩동댕동"}</p>
          <ol className="five">{cells.map((c) => <li key={c.date} className={c.date === cell.date ? "on" : undefined}><b>{c.day}</b><Food id={c.menu?.id} size={120} eager /><span>{c.title}</span></li>)}</ol>
          <Qr url={url} />
        </div>
        {fresh}
        <div className="remote">
          <button type="button" className={auto ? "btn dark" : "btn white"} aria-pressed={auto} onClick={() => { setAuto(!auto); played.current = ""; if (!auto && !on) void test(); }}><AlarmClock size={21} aria-hidden />{auto ? "11시 50분에 틀어요" : "11시 50분에 틀기"}</button>
          {wide && <button type="button" className="btn white" onClick={() => void room.current?.requestFullscreen().catch(() => {})}><Maximize size={20} aria-hidden />전체 화면</button>}
          <Link className="btn white" href={`/area/${area}`}>식단표로 돌아가기</Link>
        </div>
      </div>
      <div className="sheet plain"><div className="two">
        <section className="block"><h2>오늘 방송 대본</h2>
          <ol className="script">{lines.map((l, i) => <li key={i} className={i === at ? "on" : undefined}>{l.text}</li>)}</ol>
          {p && <Source area={p.area} ask={p.ask} shop={p.shop} />}</section>
        <section className="block"><h2>사무실에 이렇게 틀어요</h2>
          <ol className="steps">
            <li><div><h3>모니터나 태블릿에 이 화면을 띄워요</h3><p>전체 화면을 누르면 오늘 점심이 크게 나와요. QR을 찍으면 각자 휴대폰에서 가게와 지도가 열려요.</p></div></li>
            <li><div><h3>11시 50분에 틀기를 눌러 둬요</h3><p>딩동 소리로 음량을 맞춰 두면 평일 11시 50분에 종을 치고 메뉴, 가게, 값을 읽어요. 쉬는 날에는 울리지 않아요.</p></div></li>
            <li><div><h3>그대로 켜 둬요</h3><p>날이 바뀌면 다음 메뉴로, 월요일에는 새 식단으로 저절로 바뀌어요. 창을 새로 열었다면 한 번 더 눌러 주세요.</p></div></li>
          </ol>
          <p className="mute small">목소리는 기기에 든 한국어 읽어 주기 기능을 써요. 없는 기기에서는 종소리와 자막만 나와요.</p></section>
      </div></div>
    </>
  );
}
