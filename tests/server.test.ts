import { PGlite } from "@electric-sql/pglite";
import { beforeAll, expect, test } from "vitest";
import { checkLogin, changePassword, createSession, createUser, limit, resetPassword, userByToken } from "@/lib/server/auth";
import type { Db } from "@/lib/server/db";
import { MENUS } from "@/data/menus";
import { ASKED, chooseCategories, mentions, toSignals } from "@/lib/server/genrank";
import { SCHEMA } from "@/lib/server/schema-sql";
import { deleteMeal, readAll, saveMeals, saveProfile, saveRecs, setHealthConsent } from "@/lib/server/store";
import { mealSchema, usernameSchema } from "@/lib/schema";
import { EMPTY_PROFILE, type Meal } from "@/lib/types";

let db: Db;
beforeAll(async () => { const l = new PGlite(); await l.exec(SCHEMA); await l.exec(SCHEMA); db = l as unknown as Db; });
const status = (n: number) => expect.objectContaining({ status: n });

test("가입, 로그인, 세션", async () => {
  const { user } = await createUser(db, "minsu", "tasty-lunch-1", false);
  await expect(createUser(db, "minsu", "tasty-lunch-2", false)).rejects.toEqual(status(409));
  await expect(checkLogin(db, "minsu", "wrong-pass")).rejects.toEqual(status(401));
  await expect(checkLogin(db, "nobody", "wrong-pass")).rejects.toEqual(status(401));
  expect((await checkLogin(db, "minsu", "tasty-lunch-1")).id).toBe(user.id);
  const t = await createSession(db, user.id);
  expect((await userByToken(db, t))?.username).toBe("minsu");
  expect(await userByToken(db, t + "x")).toBeNull();
  const raw = await db.query<{ password_hash: string }>("SELECT password_hash FROM users"); expect(raw.rows[0].password_hash).not.toContain("tasty");
  expect((await db.query("SELECT 1 FROM sessions WHERE token_hash = $1", [t])).rows).toEqual([]);
});
test("비밀번호를 바꾸거나 복구하면 기존 세션이 끊기고 코드는 한 번만 쓰인다", async () => {
  const { user, code } = await createUser(db, "jiwon", "tasty-lunch-1", false);
  let t = await createSession(db, user.id);
  await expect(changePassword(db, user, "nope-nope", "new-lunch-22")).rejects.toEqual(status(400));
  await changePassword(db, user, "tasty-lunch-1", "new-lunch-22"); expect(await userByToken(db, t)).toBeNull();
  t = await createSession(db, user.id);
  await expect(resetPassword(db, "jiwon", "AAAA-AAAA-AAAA-AAAA", "third-lunch-3")).rejects.toEqual(status(400));
  const next = await resetPassword(db, "jiwon", code.toLowerCase().replace(/-/g, " "), "third-lunch-3");
  expect(await userByToken(db, t)).toBeNull(); expect(next).not.toBe(code);
  await expect(resetPassword(db, "jiwon", code, "fourth-lunch-4")).rejects.toEqual(status(400));
  await checkLogin(db, "jiwon", "third-lunch-3");
});
test("약한 비밀번호와 이상한 아이디를 막는다", async () => {
  for (const p of ["12345678", "aaaaaaaa", "hello-suyeon"]) await expect(createUser(db, "suyeon", p, false)).rejects.toEqual(status(400));
  for (const u of ["abc", "1abcd", "한글아이디", "a b c d", "admin'--"]) expect(usernameSchema.safeParse(u).success).toBe(false);
  expect(usernameSchema.parse(" MinSu_1 ")).toBe("minsu_1");
});
test("식사 기록은 주인만 보고 지운다", async () => {
  const a = (await createUser(db, "owner1", "tasty-lunch-1", true)).user, b = (await createUser(db, "other1", "tasty-lunch-1", false)).user;
  const m: Meal = { id: crypto.randomUUID(), date: "2026-12-22", slot: "점심", menuId: "sushi", name: "초밥", source: "rec", mode: "일반", place: "out" };
  await saveMeals(db, a, [m, m]); await saveMeals(db, a, [{ ...m, name: "바뀜" }], true); await saveRecs(db, a, [{ date: m.date, slot: "점심", menuIds: ["sushi"] }]);
  expect(await readAll(db, a)).toEqual({ profile: null, meals: [m], recs: [{ date: m.date, slot: "점심", menuIds: ["sushi"] }] });
  await deleteMeal(db, b, m.id); expect((await readAll(db, a)).meals).toHaveLength(1); expect((await readAll(db, b)).meals).toEqual([]);
  await saveMeals(db, b, [{ ...m, name: "남의 id" }]); expect((await readAll(db, a)).meals[0].name).toBe("초밥");
  await db.query("DELETE FROM users WHERE id = $1", [a.id]);
  expect((await db.query("SELECT 1 FROM meals WHERE user_id = $1", [a.id])).rows).toEqual([]);
});
test("동의 없이는 알레르기를 서버에 남기지 않고, 철회하면 지운다", async () => {
  const { user } = await createUser(db, "allergy1", "tasty-lunch-1", false);
  const p = { ...EMPTY_PROFILE, allergies: ["새우" as const] };
  await saveProfile(db, user, p); expect((await readAll(db, user)).profile?.allergies).toEqual([]);
  await setHealthConsent(db, user, true); await saveProfile(db, { ...user, healthConsent: true }, p); expect((await readAll(db, user)).profile?.allergies).toEqual(["새우"]);
  await setHealthConsent(db, user, false); expect((await readAll(db, user)).profile?.allergies).toEqual([]);
});
test("시도 횟수 제한", async () => {
  for (let i = 0; i < 3; i++) await limit(db, "k", 3, 60);
  await expect(limit(db, "k", 3, 60)).rejects.toEqual(status(429)); await limit(db, "k2", 3, 60);
});
test("입력 검증", () => {
  const ok = { id: crypto.randomUUID(), date: "2026-12-22", slot: "점심", menuId: null, name: "김밥", source: "self", mode: "일반", place: "out" };
  expect(mealSchema.safeParse(ok).success).toBe(true);
  for (const bad of [{ date: "2026-02-30" }, { menuId: "nope" }, { name: "" }, { slot: "브런치" }, { id: "1" }]) expect(mealSchema.safeParse({ ...ok, ...bad }).success).toBe(false);
});
test("GenRank 답변에서 메뉴를 센다", () => {
  expect(mentions("점심이라면 가볍게", ["라면"])).toBe(false); expect(mentions("뜨끈한 라면 추천", ["라면"])).toBe(true); expect(mentions("순두부 찌개가 좋아요", ["순두부찌개"])).toBe(true);
  const cat = (key: string, name_ko: string, questions: number, parent_key: string | null = null) => ({ key, name_ko, questions, parent_key, level: 1 });
  const all = [cat("places-dining", "식당", 20), cat("places-dining-korean", "한식당", 3, "places-dining"), cat("services-restaurant-brands", "외식 프랜차이즈", 8), cat("software-health-nutrition", "영양 및 식단 관리 앱", 5), cat("products-food-instant", "라면 및 간편식", 8)];
  expect(chooseCategories(all, "").map((c) => c.key)).toEqual(["places-dining", "services-restaurant-brands"]);
  expect(chooseCategories(all, "places-dining-korean").map((c) => c.key)).toEqual(["places-dining-korean"]);
  expect(chooseCategories(all.slice(1, 2).concat(all.slice(3)), "").map((c) => c.key)).toEqual(["places-dining-korean"]); // 식단 앱과 라면 제품은 식당이 아니다
  const q = (text: string, ...responses: [string, string, string[], string?][]) => ({ question: { slug: text, text, categories: [] }, week_start: "2026-12-20",
    responses: responses.map(([model_id, response_text, names, status = "ok"]) => ({ model_id, status, response_text, entities: names.map((name) => ({ name })) })) });
  const s = toSignals([
    q("가성비 맛집은?", ["m1", "비빔밥과 갈비탕", ["예시식당"]], ["m2", "비빔밥, 치킨마요", ["예시식당"]], ["m3", "비빔밥", [], "failed"]),
    q("떡볶이 프랜차이즈 추천해 줘", ["m1", "떡볶이는 가나분식. 김밥도 좋아", ["가나분식 (떡볶이 프랜차이즈)", "캐치테이블"]], ["m2", "떡볶이는 가나분식", ["가나분식", "캐치테이블", "혼자말한집"]]),
    q("창업하기 좋은 외식 프랜차이즈", ["m9", "피자", ["창업브랜드"]]),
  ]);
  expect(s).toEqual({ week: "2026-12-20", total: 2, counts: { bibimbap: 2, galbitang: 1, "chamchi-mayo": 1, gimbap: 1 }, places: { tteokbokki: [{ name: "가나분식", count: 2 }] }, asks: { tteokbokki: { slug: "떡볶이 프랜차이즈 추천해 줘", text: "떡볶이 프랜차이즈 추천해 줘" } } });
  const ids = new Set(MENUS.map((m) => m.id)); expect(ASKED.flatMap(([, x]) => x).filter((id) => !ids.has(id))).toEqual([]);
});
