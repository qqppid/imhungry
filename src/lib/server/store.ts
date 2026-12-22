import "server-only";
import type { Meal, Profile, Rec } from "@/lib/types";
import type { User } from "./auth";
import type { Db } from "./db";

export async function readAll(db: Db, user: User) {
  const [p, m, r] = await Promise.all([
    db.query<{ data: Profile }>("SELECT data FROM profiles WHERE user_id = $1", [user.id]),
    db.query<Meal>(
      `SELECT id, to_char(eaten_on, 'YYYY-MM-DD') AS date, slot, menu_id AS "menuId", name, source, mode, place
       FROM meals WHERE user_id = $1 ORDER BY eaten_on, created_at`, [user.id]),
    db.query<Rec>(
      `SELECT to_char(rec_on, 'YYYY-MM-DD') AS date, slot, menu_ids AS "menuIds" FROM recs WHERE user_id = $1 ORDER BY rec_on`, [user.id]),
  ]);
  return { profile: p.rows[0]?.data ?? null, meals: m.rows, recs: r.rows };
}

/** 건강 정보 저장에 동의하지 않았으면 알레르기는 서버에 남기지 않는다. */
export async function saveProfile(db: Db, user: User, profile: Profile, onlyIfMissing = false) {
  const data = JSON.stringify({ ...profile, allergies: user.healthConsent ? profile.allergies : [] });
  await db.query(
    `INSERT INTO profiles (user_id, data) VALUES ($1, $2::jsonb)
     ON CONFLICT (user_id) ${onlyIfMissing ? "DO NOTHING" : "DO UPDATE SET data = EXCLUDED.data, updated_at = now()"}`, [user.id, data]);
}
export async function setHealthConsent(db: Db, user: User, on: boolean) {
  await db.query("UPDATE users SET health_consent_at = CASE WHEN $2::boolean THEN now() END WHERE id = $1", [user.id, on]);
  if (!on) await db.query("UPDATE profiles SET data = jsonb_set(data, '{allergies}', '[]'::jsonb) WHERE user_id = $1", [user.id]);
}

export async function saveMeals(db: Db, user: User, meals: Meal[], keepExisting = false) {
  if (!meals.length) return;
  await db.query(
    `INSERT INTO meals (user_id, id, eaten_on, slot, menu_id, name, source, mode, place)
     SELECT DISTINCT ON (x.id) $1::uuid, x.id, x.date, x.slot, x."menuId", x.name, x.source, x.mode, x.place
     FROM jsonb_to_recordset($2::jsonb) AS x(id uuid, date date, slot text, "menuId" text, name text, source text, mode text, place text)
     ON CONFLICT (user_id, id) ${keepExisting ? "DO NOTHING" : `DO UPDATE SET eaten_on = EXCLUDED.eaten_on, slot = EXCLUDED.slot, menu_id = EXCLUDED.menu_id,
       name = EXCLUDED.name, source = EXCLUDED.source, mode = EXCLUDED.mode, place = EXCLUDED.place`}`,
    [user.id, JSON.stringify(meals)]);
}
export const deleteMeal = (db: Db, user: User, id: string) => db.query("DELETE FROM meals WHERE user_id = $1 AND id = $2", [user.id, id]);

export async function saveRecs(db: Db, user: User, recs: Rec[], keepExisting = false) {
  if (!recs.length) return;
  await db.query(
    `INSERT INTO recs (user_id, rec_on, slot, menu_ids)
     SELECT DISTINCT ON (x.date, x.slot) $1::uuid, x.date, x.slot, x."menuIds"
     FROM jsonb_to_recordset($2::jsonb) AS x(date date, slot text, "menuIds" jsonb)
     ON CONFLICT (user_id, rec_on, slot) ${keepExisting ? "DO NOTHING" : "DO UPDATE SET menu_ids = EXCLUDED.menu_ids"}`,
    [user.id, JSON.stringify(recs)]);
}
