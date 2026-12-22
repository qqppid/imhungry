"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Allergen } from "@/data/ingredients";
import { AREA_BY_SLUG } from "@/lib/areas";
import { slotAt, toKey } from "@/lib/date";
import { demoData } from "@/lib/demo";
import { EMPTY_PROFILE, type Meal, type Mode, type Place, type Profile, type Rec, type Signals, type Slot } from "@/lib/types";

export interface Account { username: string; healthConsent: boolean }
interface Data { profile: Profile; meals: Meal[]; recs: Rec[] }
export interface Current { date: string; slot: Slot; id: string; seen: string[]; reasons: string[]; alts: string[]; relaxed: boolean; mode: Mode; place: Place; mealId: string | null }
export interface Undo { label: string; run: () => void }
export interface Choice { date: string; mode: Mode; place: Place }
type Kind = "guest" | "demo" | "user";

const GUEST = "ih:guest:v1", DEMO = "ih:demo:v1", HINT = "ih:user";
const empty = (): Data => ({ profile: EMPTY_PROFILE, meals: [], recs: [] });
const load = <T,>(s: () => Storage, k: string): T | null => { try { return JSON.parse(s().getItem(k) ?? "null") as T | null; } catch { return null; } };
const save = (s: () => Storage, k: string, v: unknown) => { try { if (v === null) s().removeItem(k); else s().setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const local = () => localStorage, session = () => sessionStorage;
const allergyKey = (u: string) => `ih:allergy:${u}`;
const TOWN = "ih_area", WEEK = "ih:week:v1";

export class RequestError extends Error { constructor(public status: number, message: string, public field?: string) { super(message); } }
export async function api<T>(path: string, method = "GET", data?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { method, headers: data === undefined ? undefined : { "Content-Type": "application/json" }, body: data === undefined ? undefined : JSON.stringify(data) });
  } catch { throw new RequestError(0, "인터넷 연결을 확인해주세요"); }
  const json = (await res.json().catch(() => null)) as (T & { error?: string; field?: string }) | null;
  if (!res.ok || !json) throw new RequestError(res.status, json?.error ?? "서버 오류가 발생했어요. 잠시 후 다시 시도해주세요", json?.field);
  return json;
}

type Me = { user: Account | null; profile: Profile | null; meals: Meal[]; recs: Rec[] };

function useStoreValue(first: Signals) {
  const [ready, setReady] = useState(false);
  const [kind, setKind] = useState<Kind>("guest");
  const [user, setUser] = useState<Account | null>(null);
  const [data, setData] = useState<Data>(empty);
  const [signals, setSignals] = useState<Signals>(first);
  /** 고른 동네. 첫 화면을 열 때 서버도 봐야 해서 쿠키에 둔다. */
  const [town, setTown] = useState<string | null>(null);
  const [current, setCurrent] = useState<Current | null>(null);
  const [toast, setToast] = useState<{ text: string; n: number; undo?: Undo } | null>(null);
  /** 오늘만 바꾼 모드와 장소. 날이 바뀌면 설정의 기본값으로 돌아간다. */
  const [choice, setChoice] = useState<Choice | null>(null);
  const [today, setToday] = useState("");
  const [slot, setSlot] = useState<Slot>("점심");
  const ref = useRef({ kind, user, data });
  ref.current = { kind, user, data };

  const say = useCallback((text: string, undo?: Undo) => setToast((t) => ({ text, undo, n: (t?.n ?? 0) + 1 })), []);
  const hush = useCallback(() => setToast(null), []);
  const fromServer = useCallback((me: Me) => {
    const u = me.user!;
    const profile = me.profile ?? EMPTY_PROFILE;
    // 서버 저장에 동의하지 않은 알레르기는 이 기기에서만 읽는다
    const allergies = u.healthConsent ? profile.allergies : load<Allergen[]>(local, allergyKey(u.username)) ?? [];
    setUser(u); setKind("user"); setData({ profile: { ...EMPTY_PROFILE, ...profile, allergies }, meals: me.meals, recs: me.recs });
    save(local, HINT, u.username);
  }, []);
  const toGuest = useCallback(() => {
    const g = load<Partial<Data>>(local, GUEST);
    setUser(null); setKind("guest"); setCurrent(null);
    setData(g ? { profile: { ...EMPTY_PROFILE, ...g.profile }, meals: g.meals ?? [], recs: g.recs ?? [] } : empty());
  }, []);

  useEffect(() => {
    const tick = () => { const d = new Date(); setToday(toKey(d)); setSlot(slotAt(d)); };
    tick();
    const timer = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    let off = false;
    const saved = new RegExp(`(?:^|; )${TOWN}=([a-z-]+)`).exec(document.cookie)?.[1];
    if (saved && AREA_BY_SLUG.has(saved)) setTown(saved);
    if (!first.total) api<Signals>("/api/signals").then((s) => { if (!off) setSignals(s); }).catch(() => {});
    const demo = load<Data>(session, DEMO);
    if (demo) { setKind("demo"); setData(demo); setReady(true); }
    else {
      const known = load<string>(local, HINT);
      if (!known) { toGuest(); setReady(true); }
      api<Me>("/api/me").then((me) => {
        if (off || ref.current.kind === "demo") return;
        if (me.user) fromServer(me);
        else if (known) { save(local, HINT, null); toGuest(); say("로그인이 만료됐어요. 다시 로그인해주세요"); }
      }).catch(() => { if (!off && known) { toGuest(); say("서버에 연결할 수 없어 기록을 불러오지 못했어요"); } })
        .finally(() => { if (!off) setReady(true); });
    }
    return () => { off = true; clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, [first, fromServer, say, toGuest]);

  /** 화면을 먼저 바꾸고 저장한다. 서버 저장이 실패하면 서버 상태로 되돌린다. */
  const commit = useCallback((next: Data, remote: () => Promise<unknown>) => {
    const { kind: k } = ref.current;
    ref.current.data = next; setData(next);
    if (k === "guest") { if (!save(local, GUEST, next)) say("이 브라우저에는 저장할 수 없어요. 로그인하면 기록이 저장돼요"); }
    else if (k === "demo") save(session, DEMO, next);
    else remote().catch(async (e: RequestError) => {
      say(`저장하지 못했어요. ${e.message}`);
      if (e.status === 401) { save(local, HINT, null); toGuest(); return; }
      try { const me = await api<Me>("/api/me"); if (me.user) fromServer(me); } catch { /* 연결이 돌아오면 새로고침으로 맞춰진다 */ }
    });
  }, [fromServer, say, toGuest]);

  const actions = useMemo(() => ({
    say, hush, setCurrent, setChoice,
    moveTo(slug: string) { document.cookie = `${TOWN}=${slug}; path=/; max-age=31536000; samesite=lax`; setTown(slug); },
    updateProfile(patch: Partial<Profile>) {
      const d = ref.current.data, profile = { ...d.profile, ...patch }, u = ref.current.user;
      if (u && !u.healthConsent) save(local, allergyKey(u.username), profile.allergies);
      commit({ ...d, profile }, () => api("/api/profile", "PUT", u?.healthConsent ? profile : { ...profile, allergies: [] }));
    },
    addMeal(m: Omit<Meal, "id">) {
      const d = ref.current.data, meal = { ...m, id: crypto.randomUUID() };
      commit({ ...d, meals: [...d.meals, meal] }, () => api("/api/meals", "POST", meal));
      return meal.id;
    },
    addMeals(list: Omit<Meal, "id">[]) {
      const d = ref.current.data, meals = list.map((m) => ({ ...m, id: crypto.randomUUID() }));
      if (meals.length) commit({ ...d, meals: [...d.meals, ...meals] }, () => api("/api/import", "POST", { profile: null, meals, recs: [] }));
    },
    removeMeal(id: string) {
      const d = ref.current.data;
      commit({ ...d, meals: d.meals.filter((x) => x.id !== id) }, () => api(`/api/meals/${id}`, "DELETE"));
      setCurrent((c) => (c?.mealId === id ? { ...c, mealId: null } : c));
    },
    addRec(date: string, s: Slot, menuId: string) {
      const d = ref.current.data, old = d.recs.find((r) => r.date === date && r.slot === s);
      const rec: Rec = { date, slot: s, menuIds: [...new Set([...(old?.menuIds ?? []), menuId])].slice(-30) };
      commit({ ...d, recs: [...d.recs.filter((r) => r !== old), rec] }, () => api("/api/recs", "PUT", rec));
    },
    /** 로그인·가입 직후: 이 기기에 쌓인 기록을 계정으로 옮긴다 */
    async enter(u: Account) {
      save(session, DEMO, null); setCurrent(null);
      const g = load<Data>(local, GUEST);
      let me = { user: u, ...(await api<Omit<Me, "user">>("/api/me")) } as Me;
      if (g && (g.meals.length || g.recs.length || g.profile.onboarded)) {
        const merged = await api<Omit<Me, "user">>("/api/import", "POST", { profile: g.profile.onboarded ? g.profile : null, meals: g.meals.slice(-1000), recs: g.recs.slice(-1000) });
        me = { user: u, ...merged };
        const mine = u.healthConsent ? merged.profile?.allergies ?? [] : load<Allergen[]>(local, allergyKey(u.username)) ?? [];
        const all = [...new Set([...mine, ...g.profile.allergies])]; // 알레르기는 하나라도 잃으면 위험하니 합친다
        if (!u.healthConsent) save(local, allergyKey(u.username), all);
        else if (all.length !== mine.length) { me.profile = { ...(merged.profile ?? EMPTY_PROFILE), allergies: all }; await api("/api/profile", "PUT", me.profile); }
        save(local, GUEST, null);
      }
      fromServer(me);
    },
    async logout() { await api("/api/auth/logout", "POST", {}); save(local, HINT, null); toGuest(); },
    /** 탈퇴한 뒤 이 기기에 남은 것까지 지운다 */
    left(username: string) { save(local, HINT, null); save(local, allergyKey(username), null); save(local, WEEK, null); toGuest(); },
    async setHealthConsent(on: boolean) {
      const u = ref.current.user!, p = ref.current.data.profile;
      await api("/api/account", "PATCH", { healthConsent: on });
      const next = { ...u, healthConsent: on };
      ref.current.user = next; setUser(next);
      if (on) { await api("/api/profile", "PUT", p); save(local, allergyKey(u.username), null); } else save(local, allergyKey(u.username), p.allergies);
    },
    startDemo() { const d = demoData(toKey(new Date())); save(session, DEMO, d); setKind("demo"); setUser(null); setData(d); setCurrent(null); },
    async endDemo() {
      save(session, DEMO, null); ref.current.kind = "guest"; toGuest();
      try { const me = await api<Me>("/api/me"); if (me.user) fromServer(me); } catch { /* 로그인 전이면 그대로 */ }
    },
    clearGuest() { save(local, GUEST, null); save(local, WEEK, null); document.cookie = `${TOWN}=; path=/; max-age=0`; setTown(null); toGuest(); },
  }), [commit, fromServer, hush, say, toGuest]);

  return { ready, kind, user, ...data, signals, town, current, choice, toast, today, slot, ...actions };
}

const Ctx = createContext<ReturnType<typeof useStoreValue> | null>(null);
export function StoreProvider({ signals, children }: { signals: Signals; children: ReactNode }) { return <Ctx.Provider value={useStoreValue(signals)}>{children}</Ctx.Provider>; }
export function useStore() { const s = useContext(Ctx); if (!s) throw new Error("StoreProvider 밖에서 useStore를 호출함"); return s; }
