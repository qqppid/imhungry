"use client";
import { RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { spoken } from "@/lib/air";
import { areaName } from "@/lib/areas";
import { fromKey } from "@/lib/date";
import { FLIPS, START, WAIT, flipText, howMany, lean, nth, play, poseOf, saidBy, serveLine, setLine, type Game, type Pose } from "@/lib/flip";
import { eul, ida } from "@/lib/ko";
import { costText, dateText, noteOf, type Cand, type Cell } from "@/lib/plan";
import { SITE } from "@/lib/site";
import { Bap, FlipIcon, Phone } from "./Bap";
import { kakao } from "./Eat";
import { Qr } from "./Qr";
import { Marked } from "./Quote";
import { NOTES, chime, crash, hush, keepAwake, korean, openSound, read, sleep, thud, tock } from "./sound";
import { Source } from "./Tray";
import { Food } from "./ui";

type Ask = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };
/** 기울기를 읽어도 되는지. 아이폰은 물어보는 창을 띄우고, 다른 기기는 묻지 않는다 */
async function askTilt() {
  try { const E = window.DeviceOrientationEvent as Ask | undefined; return !!E && (E.requestPermission ? (await E.requestPermission()) === "granted" : true); } catch { return false; }
}
/** 단추를 누를 때마다 새로 여는 것. at은 몇 번째 판인지 가리는 데 쓴다 */
export interface Ready { at: number; sound: GainNode; tilt: Promise<boolean> }
/** 단추를 누른 그 순간에 소리와 기울기를 함께 열어 둔다. 아이폰은 나중에 부르면 둘 다 막는다 */
export const getReady = (): Ready => ({ at: Date.now(), sound: openSound(), tilt: askTilt() });
/** 짧게 떤다. 화면을 한 번도 안 만졌으면 브라우저가 막으므로 부르지 않는다 */
const buzz = (ms: number | number[]) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms); } catch { /* 떨림이 없는 기기 */ } };
const DAY = (date: string) => "일월화수목금토"[fromKey(date).getDay()];

/** 밥상을 차려 놓고 엎는 화면. 휴대폰을 뒤집거나 단추를 누르면 엎어진다. 기울기는 이 화면이 켜져 있는 동안에만 읽고 어디로도 보내지 않는다. */
export function FlipGame({ area, date, list, ready, next, url, home, onSet, onAgain, onClose }: {
  area: string; date: string; /** 차례로 차릴 상. 마지막이 막상 */ list: Cand[]; ready: Ready; /** 다음에 차릴 날 */ next?: Cell; /** 정해진 식단을 여는 주소 */ url: string; /** 다 하고 갈 식단표. 식단표에서 열었으면 비운다 */ home?: string;
  /** 정해진 점심을 식단표에 넣고 되돌리는 함수를 돌려준다. 쉬는 날이라 넣을 칸이 없으면 null */ onSet: (c: Cand, gone: Cand[]) => (() => void) | null; onAgain: () => void; onClose: () => void;
}) {
  const [g, move] = useReducer((now: Game, m: Parameters<typeof play>[1]) => play(now, m, list.length), START);
  const [pose, setPose] = useState<Pose | null>(null), [able, setAble] = useState<"asking" | "yes" | "no">("asking"), [loud, setLoud] = useState(true), [undo, setUndo] = useState<(() => void) | null>(null);
  const box = useRef<HTMLDialogElement>(null), bap = useRef<HTMLDivElement>(null), turn = useRef(0), byHand = useRef(false), sound = useRef(loud), voices = useRef<SpeechSynthesisVoice[]>([]);
  const { at, phase, left } = g, c = list[at], town = areaName(area), out = ready.sound;
  sound.current = loud;

  useEffect(() => {
    const d = box.current!, { overflow } = document.documentElement.style, sleepy = keepAwake();
    d.showModal(); document.documentElement.style.overflow = "hidden"; void korean().then((v) => { voices.current = v; });
    return () => { turn.current++; hush(); sleepy(); document.documentElement.style.overflow = overflow; d.close(); };
  }, []);

  // 기울기: 상 위의 그릇을 기운 쪽으로 밀고, 누웠는지 엎어졌는지만 본다. 센서가 없는 컴퓨터는 빈 값을 한 번 보낸다
  useEffect(() => {
    let on = true, seen = false;
    const feel = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      const l = lean(e.beta, e.gamma, screen.orientation?.angle ?? 0), s = bap.current?.style;
      if (!seen) { seen = true; setAble("yes"); }
      s?.setProperty("--tx", l.x.toFixed(3)); s?.setProperty("--ty", l.y.toFixed(3)); setPose(poseOf(l.up));
    };
    void ready.tilt.then((ok) => { if (!on) return; if (ok) addEventListener("deviceorientation", feel); setTimeout(() => { if (on && !seen) setAble("no"); }, ok ? 1200 : 0); });
    return () => { on = false; removeEventListener("deviceorientation", feel); };
  }, [ready]);

  /** 한 줄을 읽는다. 소리를 껐거나 목소리가 없으면 눈으로 읽을 만큼만 기다린다 */
  const tell = useCallback(async (text: string, live: () => boolean) => {
    const words = spoken(text);
    while (sound.current && voices.current.length && live()) { if (await read(words, voices.current[0])) return; hush(); voices.current.shift(); }
    if (live()) await sleep(900 + words.length * 40);
  }, []);
  const flip = (hand: boolean) => { if (phase === "open") { byHand.current = hand; move("flip"); } };

  // 눕히면 시작한다. 기울기를 모르는 기기에서는 바로 차린다
  useEffect(() => {
    if (phase !== "lay" || able === "asking" || (able === "yes" && pose !== "flat")) return;
    const t = setTimeout(() => move("serve"), able === "yes" ? 700 : 250);
    return () => clearTimeout(t);
  }, [phase, able, pose]);
  // 상을 차리고, 읽어 주고, 1초씩 센다
  useEffect(() => {
    if (phase !== "open") return;
    const me = ++turn.current, live = () => turn.current === me;
    void (async () => {
      if (sound.current) { if (at) thud(out); else await chime(out, NOTES.slice(0, 2)); }
      if (live()) await tell(serveLine(town, c, at, list.length), live);
      for (let i = WAIT; i > 0 && live(); i--) { if (sound.current) tock(out, i <= 3); if (i <= 3) buzz(40); await sleep(1000); if (live()) move("tick"); }
    })();
    return () => { turn.current++; hush(); };
  }, [phase, at, c, town, list.length, out, tell]);
  useEffect(() => { if (phase === "open" && pose === "down") { byHand.current = true; move("flip"); } }, [phase, pose]);
  useEffect(() => { if (phase === "over") { buzz([90, 40, 60, 30, 160]); if (sound.current) crash(out); } }, [phase, out]);
  // 바로 놓으면 다음 상. 손으로 엎었으면 화면이 다시 위로 올 때까지 기다리고, 엎어진 모습을 잠깐 보여 준다
  useEffect(() => {
    if (phase !== "over" || (byHand.current && pose === "down")) return;
    const t = setTimeout(() => move("back"), byHand.current && pose !== "side" ? 1000 : 1700);
    return () => clearTimeout(t);
  }, [phase, pose]);
  // 정해졌다
  const done = useRef(false);
  useEffect(() => {
    if (phase !== "set" || done.current) return;
    done.current = true; const back = onSet(c, list.slice(0, at)); setUndo(() => back);
    const me = ++turn.current, live = () => turn.current === me;
    void (async () => {
      if (at && at === list.length - 1) await tell(serveLine(town, c, at, list.length), live);
      if (live() && sound.current) await chime(out);
      if (live()) await tell(setLine(c), live);
    })();
  }, [phase, at, c, list, onSet, out, tell, town]);

  // 막상은 뒤집어도 엎어지지 않는다. 한 번만 알려 준다
  const told = useRef(false);
  useEffect(() => { if (phase === "set" && pose === "down" && at === list.length - 1 && !told.current) { told.current = true; buzz(300); void tell("막상은 못 엎습니다.", () => true); } }, [phase, pose, at, list.length, tell]);

  const mute = () => { if (loud) { hush(); out.gain.value = 0; } else out.gain.value = 1; setLoud(!loud); };
  const cost = costText(c), used = phase === "over" ? at + 1 : at, chances = list.length - 1;
  return (
    <dialog ref={box} className="flip" data-phase={phase} aria-labelledby="flip-title" onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => { if (e.key === " " && !(e.target as Element).closest("a, button")) { e.preventDefault(); flip(false); } }}>
      <header>
        <h2 id="flip-title">{town} {DAY(date)}요일 점심</h2>
        <button type="button" className="icon" aria-pressed={loud} aria-label="소리" onClick={mute}>{loud ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}</button>
        <button type="button" className="icon" aria-label="닫기" onClick={onClose}><X aria-hidden /></button>
      </header>
      {phase === "set" ? <Seat {...{ date, town, list, at, next, url, home, undo, onAgain, onClose }} /> : <>
        <p className="across" aria-hidden="true">{phase === "open" ? <><b>{c.dish.name}</b>{cost || c.shop.name}</> : phase === "over" ? <b>엎었어요</b> : <b>맞은편 자리</b>}</p>
        <div className="floor">
          <Bap ref={bap} menu={c.menu.id} over={phase === "over"} left={phase === "open" ? left : undefined} at={phase === "lay" ? -1 : at}>{phase === "lay" && <Phone />}</Bap>
          {phase === "open" && <b className="secs num" aria-hidden="true">{left}</b>}
        </div>
        <div className="order" aria-live="polite">
          {phase === "lay" ? (able === "asking" ? <><h3>잠깐만요</h3><p>움직임을 읽어도 되는지 물으면 허용을 눌러 주세요.</p></> : <><h3>휴대폰을 탁자 가운데 눕혀 주세요</h3><p>눕히면 첫째 상을 차려요. 싫은 사람은 말없이 뒤집어 엎으세요.</p></>)
            : phase === "over" ? <><h3>{eul(c.dish.name)} 엎었어요</h3><p>{byHand.current ? "바로 놓으면" : "이제"} {nth(at + 1, list.length)}이 나와요.</p></>
            : <><p className="nth"><b>{nth(at, list.length)}</b> {saidBy(c)}</p><h3>{c.dish.name}</h3><p className="where">{c.shop.name}<span className="num"> {cost || "값 모름"}</span></p><Source area={c.area} ask={c.ask} shop={c.shop} /></>}
        </div>
        <footer>
          <p role="img" aria-label={`엎을 기회 ${chances}번 가운데 ${chances - used}번 남음`}>{Array.from({ length: chances }, (_, i) => <i key={i} className={i < used ? "used" : undefined}><FlipIcon size={24} /></i>)}</p>
          {phase === "lay" ? <button type="button" className="go" disabled={able === "asking"} onClick={() => move("serve")}>그냥 들고 하기</button>
            : <button type="button" className="go" autoFocus aria-disabled={phase !== "open"} onClick={() => flip(false)}><FlipIcon size={36} />엎기</button>}
        </footer>
      </>}
    </dialog>
  );
}

/** 정해진 점심. 몇 번 엎었고 무엇이 엎어졌는지, 근거 문장과 GenRank 질문까지 */
function Seat({ date, town, list, at, next, url, home, undo, onAgain, onClose }: { date: string; town: string; list: Cand[]; at: number; next?: Cell; url: string; home?: string; undo: (() => void) | null; onAgain: () => void; onClose: () => void }) {
  const c = list[at], day = DAY(date), q = c.shop.name.includes(town) ? c.shop.name : `${town} ${c.shop.name}`;
  const [back, setBack] = useState(false), [sent, setSent] = useState<"복사했어요" | "복사하지 못했어요" | null>(null);
  const send = async () => {
    const text = flipText(town, day, list, at, url);
    if (typeof navigator.share === "function") { try { await navigator.share({ text }); } catch { /* 보내기 창을 그냥 닫은 경우 */ } return; }
    try { await navigator.clipboard.writeText(text); setSent("복사했어요"); } catch { setSent("복사하지 못했어요"); }
  };
  return (
    <div className="seat">
      <Bap menu={c.menu.id} at={at} />
      <article className="slip"><div>
        <header><b>식권</b><span>{dateText(date)} 점심</span></header>
        <p className="nth"><b>{howMany(at, list.length)}</b></p>
        <div className="cost"><h3 tabIndex={-1} autoFocus>{c.dish.name}</h3><b className="num">{noteOf(c)}</b></div>
        <p className="where">{c.shop.name}{" "}<span>{saidBy(c)}</span></p>
        <blockquote>“<Marked d={c.dish} />”<cite>{c.by}</cite></blockquote>
        <div className="acts3 pair">
          <a className="btn dark" href={kakao(q)} target="_blank" rel="noopener">지도 보기</a>
          <button type="button" className="btn red" onClick={() => void send()} aria-live="polite">{sent ?? "팀 채팅에 보내기"}</button>
        </div>
        <Source area={c.area} ask={c.ask} shop={c.shop} />
        {at > 0 && <p className="gone"><b>엎은 상</b> {list.slice(0, at).map((x) => <s key={x.id}>{x.dish.name}</s>)}</p>}
      </div></article>
      {undo && <p className="kept-in"><span>{back ? "식단표를 처음대로 돌려놨어요." : `식단표의 ${day}요일 칸에 넣었어요.`}</span>{!back && <button type="button" onClick={() => { undo(); setBack(true); }}>되돌리기</button>}</p>}
      <div className="chips">
        <button type="button" className="btn line" onClick={onAgain}><RotateCcw size={19} aria-hidden />다시 차리기</button>
        {home ? <Link className="btn dark" href={home}>식단표 보기</Link> : <button type="button" className="btn dark" onClick={onClose}>식단표 보기</button>}
      </div>
      {next && <p className="soon">{next.day}요일 첫째 상은 {ida(next.title)}. 그날 또 차려 드려요.</p>}
    </div>
  );
}

/** 밥상 엎기를 설명하고 시작하는 화면. 차려 둔 상은 접어 둔다. 미리 보면 엎는 재미가 없다 */
export function FlipRoom({ area, date, list, own, title, fresh, onStart }: { area: string; date: string; list: Cand[]; /** 첫째 상이 식단표의 그날 메뉴인지. 쉬는 날에는 식단표에 가게가 없어 새로 고른다 */ own: boolean; /** 동네를 바꾸는 제목 */ title: ReactNode; fresh: ReactNode; onStart: () => void }) {
  const town = areaName(area), first = list[0], last = list[list.length - 1], day = DAY(date), chances = Math.max(1, list.length - 1);
  return (
    <>
      <section className="lunch baproom">
        {title}
        <p className="lead">탁자 가운데 휴대폰을 눕히면 {day}요일 점심을 한 상 차려요. 싫은 사람은 말없이 휴대폰을 뒤집어 엎으세요.</p>
        {fresh}
        <div className="stage"><Bap menu={first?.menu.id} />{first && <p className="nth"><b>첫째 상</b> {first.dish.name} <span className="num">{costText(first)}</span></p>}</div>
        {first ? <button type="button" className="go" onClick={onStart}>밥상 차리기</button> : <p className="note"><span>{town} 답변을 받으면 상을 차려 드려요. <Link href="/towns#all">다른 동네 보기</Link></span></p>}
        <p className="hint">소리가 나요. 컴퓨터에서는 ‘엎기’를 누르거나 스페이스 키를 치면 엎어져요.</p>
        <div className="byphone"><Qr url={`${SITE.url}/area/${area}/flip`} /><p><b>휴대폰으로 열면 진짜로 엎을 수 있어요</b>카메라로 비추면 {town} 밥상이 열려요.</p></div>
      </section>
      <div className="sheet wall stack">
        <section className="pinned rules" aria-labelledby="rules">
          <h2 id="rules">엎을 기회는 {["", "한", "두", "세"][Math.min(FLIPS, chances)]} 번</h2>
          <ol>
            <li><Lying /><h3>눕히면 차려요</h3><p>{own ? `식단표의 ${day}요일 메뉴로 ` : ""}첫째 상을 차리고 소리 내어 읽어요. 맞은편 사람도 읽게 글자를 거꾸로도 적어요.</p></li>
            <li><Turning /><h3>싫으면 뒤집어요</h3><p>와장창 소리가 나고 상이 엎어져요. 싫다는 말도, 까닭도 필요 없어요.</p></li>
            <li><Again /><h3>바로 놓으면 다음 상</h3><p>엎은 것과 되도록 다른 메뉴로 다시 차려요. {WAIT}초 동안 아무도 안 엎으면 그걸로 정해요.</p></li>
            <li><Final /><h3>다 엎으면 막상</h3><p>사람끼리 못 정했으니 {town}에서 가장 많은 AI가 말한 집으로 가요. 막상은 못 엎어요.</p></li>
          </ol>
        </section>
      </div>
      <div className="sheet plain stack">
        {first && <section className="block how">
          <h2>상에 올린 메뉴와 값은 AI가 쓴 문장에서 찾았어요</h2>
          <blockquote>“<Marked d={first.dish} />”<cite>{first.by}. {day}요일 첫째 상에 {eul(first.dish.name)} 올린 문장이에요.</cite></blockquote>
          <Source area={first.area} ask={first.ask} shop={first.shop} />
          <dl>
            <div><dt>첫째 상</dt><dd>{own ? `${town} 식단표의 ${day}요일 메뉴예요. 식단표에서 바꾸면 바꾼 메뉴로 차려요.` : `식단표의 ${day}요일은 쉬는 날이라 비어 있어요. 한 끼 값에 맞는 집으로 새로 차려요.`}</dd></div>
            <div><dt>둘째 상과 셋째 상</dt><dd>방금 엎은 것과 겹치지 않게 골라요. 한식을 엎으면 한식이 아닌 것, 면을 엎으면 면이 아닌 것부터예요. 그날 쉬는 집, 못 먹는 것, 이번 주에 이미 엎은 메뉴는 빼요.</dd></div>
            <div><dt>막상</dt><dd>마지막 상이에요. GenRank.com은 같은 질문을 AI 여럿에 물어서, 한 집을 몇이 말했는지 셀 수 있어요. 지금 막상에 올려 둔 집은 {ida(saidBy(last))}. 품질 순위가 아니라 답변에 그 이름을 적은 AI의 수예요.</dd></div>
            <div><dt>휴대폰 기울기</dt><dd>누웠는지 엎어졌는지만 휴대폰 안에서 보고 어디로도 보내지 않아요. 창을 닫으면 그만 읽어요.</dd></div>
          </dl>
        </section>}
        {list.length > 1 && <details className="peek">
          <summary className="btn">차려 둔 상 미리 보기</summary>
          <section className="block"><h2>{dateText(date)} {town}에 차려 둔 상</h2>
            <ol className="said">{list.map((c, i) => <li key={c.id}><Food id={c.menu.id} size={96} /><div>
              <p className="nth"><b>{nth(i, list.length)}</b> {saidBy(c)}</p>
              <div className="cost"><h3>{c.dish.name}</h3><b className="num">{noteOf(c)}</b></div>
              <p>{c.shop.name}</p><blockquote>“<Marked d={c.dish} />”<cite>{c.by}</cite></blockquote><Source area={c.area} ask={c.ask} shop={c.shop} />
            </div></li>)}</ol></section>
        </details>}
      </div>
    </>
  );
}

/** 눕히기, 뒤집기, 다시 놓기, 막상. 옆에서 본 탁자와 휴대폰 */
const Desk = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 120 84" aria-hidden="true"><path d="M8 66h104M22 66v14M98 66v14" fill="none" stroke="#231a12" strokeWidth="6" strokeLinecap="round" />{children}</svg>;
const phone = (screen: string) => <><rect x="-27" y="-5" width="54" height="10" rx="4" fill="#231a12" /><rect x="-22" y="-7" width="44" height="4" rx="1" fill={screen} /></>;
const Lying = () => <Desk><g transform="translate(60 57)">{phone("#ffcf33")}</g><path d="M60 14v22M50 28l10 10 10-10" fill="none" stroke="#d4321c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></Desk>;
const Turning = () => <Desk><g transform="translate(62 34) rotate(-128)">{phone("#ffcf33")}</g><path d="M23 54C14 31 32 14 54 14M44 6l12 8-10 10" fill="none" stroke="#d4321c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></Desk>;
const Again = () => <Desk><g transform="translate(60 57)">{phone("#ffcf33")}</g>{[36, 60, 84].map((x, i) => <circle key={x} cx={x} cy={i === 1 ? 26 : 30} r={i === 1 ? 11 : 7} fill={i === 1 ? "#d4321c" : "#ffcf33"} stroke="#231a12" strokeWidth="4" />)}</Desk>;
const Final = () => <Desk><g transform="translate(60 57)">{phone("#ffcf33")}</g>{[15, 33, 51, 69, 87, 105].map((x, i) => <circle key={x} cx={x} cy="31" r="6.5" fill={i < 5 ? "#d4321c" : "#fff"} stroke="#231a12" strokeWidth="4" />)}</Desk>;
