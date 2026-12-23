"use client";
import { ArrowUpRight, CalendarPlus, ChevronDown, Copy, Dices, Printer, Send } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { KINDS, areaName } from "@/lib/areas";
import type { Board } from "@/lib/board";
import { addDays, fromKey } from "@/lib/date";
import { tables } from "@/lib/flip";
import type { AreaPrice } from "@/lib/found";
import { ro } from "@/lib/ko";
import { TAX_FREE, isPay } from "@/lib/pay";
import { CAPS, CAP_NAME, GR, capTier, cellsOf, dayText, each, firstCap, inCap, lunches, noteOf, planMonday, planWeek, rankFor, sameDish, spareWeek, weekText, type Cand, type Cell } from "@/lib/plan";
import { calendar, sharePath, shareText } from "@/lib/share";
import { SITE } from "@/lib/site";
import { AirBar, AirRoom } from "./Air";
import { FlipIcon } from "./Bap";
import { FlipGame, FlipRoom, getReady, type Ready } from "./Flip";
import { Fresh } from "./Fresh";
import { How } from "./How";
import { PayBar, PayRoom, type TownPrice } from "./Pay";
import { readSaved, since, writeSaved, type Saved } from "./saved";
import { Slip } from "./Slip";
import { closeSound } from "./sound";
import { useStore } from "./store";
import { TownDialog } from "./Town";
import { Paper, Tray, askName } from "./Tray";
import { Dialog, Food, Out, Seg, menuIdOf } from "./ui";
import { WantDialog } from "./Wants";

/** 지금 보이는 식단을 그대로 여는 주소. 아직 가게가 없으면 동네 주소 */
const pathOf = (area: string, monday: string, cells: Cell[]) => (cells.some((c) => c.pick) ? sharePath(area, monday, cells) : `/area/${area}`);

export function Week({ area, board, brands, today: first, price = null, ends = [], mids = {}, news, carte, room, children }: {
  area: string; board: Board | null; brands: Board | null; today: string; /** 이 동네 한 끼 값 */ price?: TownPrice | null; /** 싼 동네부터 늘어놓은 한 끼 값 */ ends?: Pick<AreaPrice, "area" | "mid">[]; /** 메뉴 → [중간값, 셈한 값의 수] */ mids?: Record<string, [number, number]>;
  /** 타일 벽에 붙이는 동네 소식 */ news?: ReactNode; /** 검은 차림판 */ carte?: ReactNode; /** 같은 식단으로 여는 다른 화면: 점심 방송, 식대 달력, 밥상 엎기 */ room?: "air" | "pay" | "flip"; children?: ReactNode;
}) {
  const s = useStore();
  const { profile, meals, signals, say } = s;
  const today = s.today || first, monday = planMonday(today), seed = `${area}|${monday}`, name = areaName(area);
  const [saved, setSaved] = useState<Saved>({ weeks: {} });
  useEffect(() => setSaved(readSaved()), []);
  const put = (next: Saved) => { setSaved(next); writeSaved(next); };

  const cands = useMemo(() => lunches([board, brands]), [board, brands]);
  const mine = useMemo(() => cands.filter((c) => c.area === area), [cands, area]);
  const auto = useMemo(() => firstCap(monday, cands, seed), [monday, cands, seed]);
  const cap = saved.cap === undefined ? auto : saved.cap;
  const pay = isPay(saved.pay) ? saved.pay : TAX_FREE, setPay = (n: number) => put({ ...saved, pay: n });
  const want = useMemo(() => ({
    allergies: profile.allergies, dislikes: profile.dislikes, cap,
    recent: meals.filter((m) => m.date < monday && m.date >= addDays(monday, -10)).map((m) => menuIdOf(m) ?? ""),
  }), [profile.allergies, profile.dislikes, cap, meals, monday]);
  const fixed = saved.weeks[seed];
  const days = useMemo(() => planWeek(monday, cands, want, seed, fixed), [monday, cands, want, seed, fixed]);
  const spare = useMemo(() => (cands.length ? [] : spareWeek(monday, want, signals.counts, seed)), [cands, monday, want, signals.counts, seed]);
  const cells = useMemo(() => cellsOf(days, spare), [days, spare]);

  const [sel, setSel] = useState<string | null>(null);
  const [open, setOpen] = useState<"town" | "want" | "swap" | "send" | "cal" | null>(null);
  const cell = cells.find((c) => c.date === sel) ?? cells.find((c) => c.date === today) ?? cells[0];
  const close = () => setOpen(null), slip = useRef<HTMLElement>(null);
  /** 식판에서 요일을 누르면 그날 식권이 바뀐다. 휴대폰에서는 식권이 화면 밖에 있어서 그리로 내려간다 */
  const show = (date: string) => {
    setSel(date);
    if (slip.current && slip.current.getBoundingClientRect().top > innerHeight - 180) slip.current.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  /** 한 번 손대거나 남에게 보낸 식단은 설정이 바뀌어도 그대로 둔다 */
  const picked = () => Object.fromEntries(cells.flatMap((c) => (c.pick ? [[c.date, c.pick.id]] : [])));
  const keep = (extra: Record<string, string> = {}, more: Partial<Saved> = {}) => put({ ...saved, weeks: { ...since(monday, saved.weeks), [seed]: { ...picked(), ...extra } }, ...more });
  const swap = (c: Cand) => {
    const before = saved;
    keep({ [cell.date]: c.id }); close();
    say(`${cell.day}요일을 ${ro(c.dish.name)} 바꿨어요`, { label: "되돌리기", run: () => put(before) });
  };
  const setCap = (next: number | null) => {
    const left = Object.fromEntries(Object.entries(fixed ?? {}).filter(([, id]) => { const c = cands.find((x) => x.id === id); return c && inCap(c, next); }));
    put({ ...saved, cap: next, weeks: { ...saved.weeks, [seed]: left } });
  };
  const mealName = (c: Cell) => (c.pick ? `${c.pick.shop.name} ${c.pick.dish.name}`.slice(0, 30) : c.title);
  const eaten = meals.find((m) => m.date === cell.date && m.slot === "점심" && m.name === mealName(cell));
  const ate = () => {
    const menuId = cell.menu!.id;
    const id = s.addMeal({ date: cell.date, slot: "점심", menuId, name: mealName(cell), source: "rec", mode: profile.mode, place: "out" });
    s.addRec(cell.date, "점심", menuId); keep();
    say("점심 기록에 넣었어요", { label: "취소", run: () => s.removeMeal(id) });
  };
  /** 밥상을 차릴 날: 고른 날. 지났거나 쉬는 날이면 그 뒤로 가게가 정해진 첫날, 그것도 없으면 오늘 */
  const at = [cell, ...cells].find((c) => c.pick && c.date >= today) ?? cells.find((c) => c.date === today) ?? cell, gone = saved.gone?.[seed];
  const laid = useMemo(() => tables(at.date, cands, want, { first: at.pick, others: cells.flatMap((c) => (c.pick && c.date !== at.date ? [c.pick] : [])), gone, seed }), [at, cands, want, cells, gone, seed]);
  const [game, setGame] = useState<{ ready: Ready; date: string; list: Cand[] } | null>(null), sound = useRef<GainNode | null>(null);
  const lay = () => { closeSound(sound.current); const ready = getReady(); sound.current = ready.sound; setGame({ ready, date: at.date, list: laid }); };
  const clear = () => { closeSound(sound.current); sound.current = null; setGame(null); };
  useEffect(() => () => closeSound(sound.current), []);
  /** 정해진 점심을 그날 칸에 넣는다. 쉬는 날 칸에는 넣지 않는다 */
  const settle = (c: Cand, off: Cand[]) => {
    if (cells.find((x) => x.date === game?.date)?.off) return null;
    const before = saved;
    keep({ [game!.date]: c.id }, { gone: { ...since(monday, saved.gone), [seed]: [...new Set([...(gone ?? []), ...off.map((x) => x.id)])] } });
    return () => put(before);
  };
  const no = profile.allergies.length + profile.dislikes.length, soon = monday > today, url = SITE.url + pathOf(area, monday, cells);
  const fresh = <Fresh area={area} name={name} board={board} today={s.today} brands={cands.length > 0} room={room} />;

  const head = (what: string) => <h1><button type="button" className="town" onClick={() => setOpen("town")} aria-label={`${name}, 동네 바꾸기`}>{name}<ChevronDown aria-hidden /></button>{" "}<span>{what}</span></h1>;
  const office = <Office value={saved.office ?? ""} onChange={(v) => put({ ...saved, office: v || undefined })} />;

  const table = game && <FlipGame key={game.ready.at} {...game} area={area} next={cells.find((c) => c.pick && c.date > game.date)} url={url} home={room === "flip" ? `/area/${area}` : undefined} onSet={settle} onAgain={lay} onClose={clear} />;

  if (room === "flip") return <>
    <FlipRoom area={area} date={at.date} list={laid} own={!!at.pick} title={head("밥상 엎기")} fresh={fresh} onStart={lay} />
    {table}{open === "town" && <TownDialog now={area} to="/flip" onClose={close} />}
  </>;
  if (room === "air") return <AirRoom area={area} cells={cells} today={today} url={url} fresh={fresh} />;
  if (room === "pay") return <>
    <PayRoom area={area} cells={cells} cands={mine} want={want} board={board} price={price} ends={ends} today={today} pay={pay} onPay={setPay} office={saved.office} officeForm={office} title={head("식대 달력")} fresh={fresh}
      onSeat={(picks) => { const before = saved; keep(picks); say("식단표에 넣었어요", { label: "되돌리기", run: () => put(before) }); }} />
    {open === "town" && <TownDialog now={area} to="/pay" onClose={close} />}
  </>;
  return (
    <>
      <section className="lunch">
        {head("점심 식단표")}
        <p className="lead">AI 여섯의 답변으로 짠 {soon ? "다음 주" : "이번 주"} 점심이에요. 싫으면 휴대폰을 뒤집어 밥상을 엎으세요.</p>
        {fresh}
        <div className="serve">
          <Tray cells={cells} today={today} value={cell.date} onPick={show} spoon={
            <a className="spoon" href={`/area/${area}/flip`} onClick={(e) => { if (!laid.length || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); lay(); }}><FlipIcon size={30} /><span>밥상 엎기</span></a>} />
          <div className="wants">
            <label className="want"><span className="sr">한 끼 값</span><select value={String(cap)} onChange={(e) => setCap(e.target.value === "null" ? null : Number(e.target.value))}>{CAPS.map((c) => <option key={String(c)} value={String(c)}>{CAP_NAME(c)}</option>)}</select><ChevronDown size={17} aria-hidden /></label>
            <button type="button" className="want" aria-haspopup="dialog" onClick={() => setOpen("want")}>{no ? `못 먹는 것 ${no}개 뺌` : "못 먹는 것 고르기"}</button>
          </div>
          <PayBar area={area} cells={cells} mid={price?.mid ?? null} today={today} pay={pay} onPay={setPay} />
        </div>
        <Slip ref={slip} area={area} cell={cell} days={cells.map((c) => c.date)} today={today} onDay={setSel} ate={!!eaten} over={!!cell.pick && !inCap(cell.pick, cap)} usual={cell.pick && sameDish(cell.pick.dish.name, cell.pick.menu) ? mids[cell.pick.menu.id] : undefined} onSwap={() => setOpen("swap")} onAte={ate} onUndo={() => eaten && s.removeMeal(eaten.id)} onWant={() => setOpen("want")} />
        <button type="button" className="go" onClick={() => setOpen("send")}>팀 채팅에 보내기</button>
        <AirBar area={area} cells={cells} today={today} onDay={setSel} />
      </section>
      <div className="sheet wall stack">
        {news}
        <section className="block post">
          <Paper area={area} cells={cells} office={saved.office} url={url} />
          <div className="chips">
            <button type="button" className="btn" onClick={() => setOpen("cal")}><CalendarPlus size={20} aria-hidden />캘린더에 넣기</button>
            <button type="button" className="btn" onClick={() => { keep(); setTimeout(() => print(), 60); }}><Printer size={20} aria-hidden />인쇄하기</button>
            {office}
          </div>
        </section>
      </div>
      {carte}
      <div className="sheet plain stack">
        <How area={area} board={board} cells={cells} skip={cell.date} found={mine} />
        {children}
      </div>
      {table}
      {open === "town" && <TownDialog now={area} onClose={close} />}
      {open === "want" && <WantDialog onClose={close} />}
      {open === "swap" && <SwapDialog cell={cell} list={rankFor(cell.date, cands, { ...want, cap: null }, cells.flatMap((c) => (c.pick && c.date !== cell.date ? [c.pick] : [])), `${seed}|swap`).filter((c) => c.id !== cell.pick?.id)} cap={cap} onPick={swap} onClose={close} />}
      {open === "send" && <SendDialog area={area} monday={monday} cells={cells} office={saved.office} onSent={() => keep()} onClose={close} />}
      {open === "cal" && <CalendarDialog area={area} cells={cells} week={board?.week ?? today} onClose={close} />}
    </>
  );
}

function Office({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [edit, setEdit] = useState<string | null>(null);
  if (edit === null) return <button type="button" className="btn" onClick={() => setEdit(value)}>{value ? "회사 이름 바꾸기" : "회사 이름 넣기"}</button>;
  return <form className="pickrow" onSubmit={(e) => { e.preventDefault(); onChange(edit.trim()); setEdit(null); }}><input className="input" autoFocus aria-label="식단표에 넣을 회사 이름" maxLength={16} value={edit} onChange={(e) => setEdit(e.target.value)} enterKeyHint="done" /><button className="btn dark">넣기</button></form>;
}

function SwapDialog({ cell, list, cap, onPick, onClose }: { cell: Cell; list: Cand[]; cap: number | null; onPick: (c: Cand) => void; onClose: () => void }) {
  const [kind, setKind] = useState("all");
  const [cheap, setCheap] = useState(false);
  const kinds = KINDS.filter((k) => list.some((c) => c.ask.kind === k.key));
  const sorted = [...list].sort((a, b) => capTier(a, cap) - capTier(b, cap)), inside = sorted.filter((c) => capTier(c, cap) < 2);
  const shown = sorted.filter((c) => kind === "all" || c.ask.kind === kind).sort((a, b) => (cheap ? (each(a.dish) ?? 1e9) - (each(b.dish) ?? 1e9) : 0));
  return (
    <Dialog title={`${cell.day}요일을 뭐로 바꿀까요?`} onClose={onClose}>
      {list.length ? <>
        <button type="button" className="btn red wide" onClick={() => { const from = (inside.length ? inside : sorted).slice(0, 8); onPick(from[Math.floor(Math.random() * from.length)]); }}><Dices size={21} aria-hidden />아무거나 골라 줘</button>
        <div className="chips" role="group" aria-label="거르기">
          {[{ key: "all", name: "전체" }, ...kinds].map((k) => <button key={k.key} type="button" className="chip" aria-pressed={kind === k.key} onClick={() => setKind(k.key)}>{k.name}</button>)}
          <button type="button" className="chip" aria-pressed={cheap} onClick={() => setCheap(!cheap)}>싼 것부터</button>
        </div>
        <ul className="swap">{shown.slice(0, 40).map((c) => (
          <li key={c.id}><button type="button" onClick={() => onPick(c)}><Food id={c.menu.id} size={60} /><span><strong>{c.dish.name}</strong>{c.shop.name} · AI {c.ais.length}개</span><b className="num">{noteOf(c)}</b></button></li>))}</ul>
        <p className="src">출처 {[...new Map(list.map((c) => [c.ask.slug, c])).values()].map((c, i) => <span key={c.ask.slug}>{i > 0 && " · "}<Out href={GR.question(c.ask.slug)}>{i === 0 && "GenRank.com "}{askName(c.area, c.ask)} 질문</Out></span>)} · {dayText(list[0].ask.week)} 주 측정</p>
      </> : <p className="mute">이 날 바꿀 수 있는 다른 메뉴가 없어요. 한 끼 값을 올리거나 못 먹는 것을 줄여 보세요.</p>}
    </Dialog>
  );
}

function SendDialog({ area, monday, cells, office, onSent, onClose }: { area: string; monday: string; cells: Cell[]; office?: string; onSent: () => void; onClose: () => void }) {
  const { say } = useStore();
  const path = pathOf(area, monday, cells), url = location.origin + path, [card, setCard] = useState(true);
  const text = shareText(area, cells, url, office);
  const copy = async (what: string, done: string) => { try { await navigator.clipboard.writeText(what); say(done); onSent(); onClose(); } catch { say("복사하지 못했어요. 아래 글을 길게 눌러 복사해 주세요"); } };
  const send = async () => { try { await navigator.share({ text }); onSent(); onClose(); } catch { /* 보내기 창을 그냥 닫은 경우 */ } };
  return (
    <Dialog title="팀 채팅에 보내기" onClose={onClose}>
      <div className="chat">
        <pre>{text}</pre>
        {card && <figure><img src={`${path}/opengraph-image`} width={1200} height={630} alt="글 아래에 함께 뜨는 식판 그림" onError={() => setCard(false)} /><figcaption>{areaName(area)} 점심 식단표 {weekText(cells)}</figcaption></figure>}
      </div>
      <div className="maps">
        <button type="button" className="btn dark" onClick={() => void copy(text, "식단표를 복사했어요. 채팅창에 붙여 넣으세요")}>글 복사<Copy size={20} aria-hidden /></button>
        {typeof navigator.share === "function" ? <button type="button" className="btn red" onClick={() => void send()}>앱으로 보내기<Send size={20} aria-hidden /></button>
          : <button type="button" className="btn" onClick={() => void copy(url, "주소를 복사했어요")}>주소만 복사<Copy size={20} aria-hidden /></button>}
      </div>
      <p className="mute small">받는 사람은 가입하지 않아도 식판 그림과 가게를 볼 수 있어요. 알레르기 설정은 주소에 들어가지 않아요.</p>
    </Dialog>
  );
}

function CalendarDialog({ area, cells, week, onClose }: { area: string; cells: Cell[]; week: string; onClose: () => void }) {
  const { profile } = useStore(), name = `${areaName(area)} 점심 식단표`, feed = `webcal://${location.host}/cal/${area}`;
  const file = () => {
    const url = URL.createObjectURL(new Blob([calendar(area, name, [{ cells, week }])], { type: "text/calendar" }));
    Object.assign(document.createElement("a"), { href: url, download: `lunch-${cells[0].date}.ics` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); onClose();
  };
  return (
    <Dialog title="캘린더에 넣기" onClose={onClose}>
      <p>평일 11시 50분마다 그날의 점심이 떠요. 구독해 두면 월요일마다 새 식단으로 바뀌어요.</p>
      <div className="maps">
        <a className="btn dark" href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(feed)}`} target="_blank" rel="noopener" onClick={onClose}>구글 캘린더 구독<ArrowUpRight size={20} aria-hidden /></a>
        <a className="btn dark" href={feed} onClick={onClose}>아이폰·맥 구독<ArrowUpRight size={20} aria-hidden /></a>
        <button type="button" className="btn" onClick={file}>{weekText(cells)}만 파일로 받기</button>
      </div>
      <p className="mute small">{profile.allergies.length ? "구독 일정에는 알레르기 설정이 반영되지 않아요. 지금 보이는 식단을 넣으려면 파일로 받으세요." : "구독 일정은 이 동네의 기본 식단이에요. 바꾼 메뉴까지 넣으려면 파일로 받으세요."}</p>
    </Dialog>
  );
}
/** 다음 평일. 가게 화면에서 "식단표에 넣기"를 눌렀을 때 고를 수 있는 날 */
export const weekDays = (today: string) => Array.from({ length: 5 }, (_, i) => addDays(planMonday(today), i)).filter((d) => d >= today).map((d) => ({ date: d, name: "일월화수목금토"[fromKey(d).getDay()] }));
