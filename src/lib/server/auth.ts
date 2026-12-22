import "server-only";
import { createHash, randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import type { Db } from "./db";
import { ApiError } from "./errors";

const N = 2 ** 15, r = 8, p = 3, LEN = 32;
const derive = (secret: string, salt: Buffer, n = N, rr = r, pp = p) => new Promise<Buffer>((ok, no) =>
  scrypt(secret.normalize("NFKC"), salt, LEN, { N: n, r: rr, p: pp, maxmem: 256 * n * rr }, (e, k) => (e ? no(e) : ok(k))));

export async function hashSecret(secret: string) {
  const salt = randomBytes(16);
  return `scrypt$${N}$${r}$${p}$${salt.toString("base64url")}$${(await derive(secret, salt)).toString("base64url")}`;
}
export async function verifySecret(secret: string, stored: string) {
  const [kind, n, rr, pp, salt, key] = stored.split("$");
  if (kind !== "scrypt") return false;
  const want = Buffer.from(key, "base64url");
  const got = await derive(secret, Buffer.from(salt, "base64url"), +n, +rr, +pp);
  return want.length === got.length && timingSafeEqual(want, got);
}
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

const COMMON = new Set(["password", "password1", "12345678", "123456789", "1234567890", "qwertyui", "qwer1234", "asdf1234", "11111111", "00000000", "iloveyou", "abcd1234", "1q2w3e4r", "1q2w3e4r5t", "imhungry"]);
export function assertStrong(password: string, username: string) {
  const low = password.toLowerCase();
  if (COMMON.has(low) || /^(.)\1+$/.test(password)) throw new ApiError(400, "흔한 비밀번호는 사용할 수 없어요", "password");
  if (low.includes(username)) throw new ApiError(400, "비밀번호에 아이디를 포함할 수 없어요", "password");
}

// 헷갈리는 글자(0/O, 1/I/L)를 뺀 31자. 16자리면 약 79비트.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const newRecoveryCode = () =>
  Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")).join("-");
const normCode = (s: string) => s.toUpperCase().replace(/[^0-9A-Z]/g, "");

export interface User { id: string; username: string; healthConsent: boolean }

export async function createUser(db: Db, username: string, password: string, health: boolean) {
  assertStrong(password, username);
  const code = newRecoveryCode();
  const [ph, rh] = await Promise.all([hashSecret(password), hashSecret(normCode(code))]);
  const { rows } = await db.query<{ id: string }>(
    `INSERT INTO users (id, username, password_hash, recovery_hash, health_consent_at)
     VALUES ($1, $2, $3, $4, CASE WHEN $5::boolean THEN now() END) ON CONFLICT (username) DO NOTHING RETURNING id`,
    [randomUUID(), username, ph, rh, health]);
  if (!rows.length) throw new ApiError(409, "이미 사용 중인 아이디예요", "username");
  return { user: { id: rows[0].id, username, healthConsent: health } satisfies User, code };
}

let dummy: Promise<string> | undefined;
export async function checkLogin(db: Db, username: string, password: string): Promise<User> {
  const { rows } = await db.query<{ id: string; password_hash: string; health: boolean }>(
    "SELECT id, password_hash, health_consent_at IS NOT NULL AS health FROM users WHERE username = $1", [username]);
  // 없는 아이디여도 같은 시간이 걸리게 해서 아이디 존재 여부를 숨긴다
  const ok = await verifySecret(password, rows[0]?.password_hash ?? (await (dummy ??= hashSecret("dummy"))));
  if (!rows.length || !ok) throw new ApiError(401, "아이디 또는 비밀번호가 맞지 않아요");
  return { id: rows[0].id, username, healthConsent: rows[0].health };
}

export const SESSION_DAYS = 30;
export async function createSession(db: Db, userId: string) {
  const token = randomBytes(32).toString("base64url");
  // 로그인할 때마다 만료된 세션과 지난 시도 기록을 치운다
  await db.query("DELETE FROM sessions WHERE expires_at < now()");
  await db.query("DELETE FROM rate_limits WHERE reset_at < now()");
  await db.query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3::int))", [sha256(token), userId, SESSION_DAYS]);
  return token;
}
export async function userByToken(db: Db, token: string | undefined): Promise<User | null> {
  if (!token) return null;
  const { rows } = await db.query<{ id: string; username: string; health: boolean }>(
    `SELECT u.id, u.username, u.health_consent_at IS NOT NULL AS health FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`, [sha256(token)]);
  return rows[0] ? { id: rows[0].id, username: rows[0].username, healthConsent: rows[0].health } : null;
}
export const endSession = (db: Db, token: string) => db.query("DELETE FROM sessions WHERE token_hash = $1", [sha256(token)]);

/** 비밀번호를 바꾸면 모든 기기에서 로그아웃된다. */
async function setPassword(db: Db, userId: string, password: string) {
  await db.query("UPDATE users SET password_hash = $2 WHERE id = $1", [userId, await hashSecret(password)]);
  await db.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
}
export async function changePassword(db: Db, user: User, current: string, next: string) {
  await checkLogin(db, user.username, current).catch(() => { throw new ApiError(400, "현재 비밀번호가 맞지 않아요", "current"); });
  assertStrong(next, user.username);
  await setPassword(db, user.id, next);
}
/** 복구 코드는 한 번 쓰면 새 코드로 바뀐다. */
export async function resetPassword(db: Db, username: string, code: string, password: string) {
  assertStrong(password, username || "\0");
  const { rows } = await db.query<{ id: string; recovery_hash: string }>("SELECT id, recovery_hash FROM users WHERE username = $1", [username]);
  const ok = await verifySecret(normCode(code), rows[0]?.recovery_hash ?? (await (dummy ??= hashSecret("dummy"))));
  if (!rows.length || !ok) throw new ApiError(400, "아이디 또는 복구 코드가 맞지 않아요");
  const fresh = newRecoveryCode();
  // 같은 코드를 동시에 두 번 쓰지 못하게 이전 해시가 그대로일 때만 바꾼다
  const used = await db.query("UPDATE users SET recovery_hash = $3 WHERE id = $1 AND recovery_hash = $2 RETURNING id", [rows[0].id, rows[0].recovery_hash, await hashSecret(normCode(fresh))]);
  if (!used.rows.length) throw new ApiError(400, "아이디 또는 복구 코드가 맞지 않아요");
  await setPassword(db, rows[0].id, password);
  return fresh;
}

/** 정해진 시간 안에 max번을 넘으면 429 */
export async function limit(db: Db, key: string, max: number, seconds: number) {
  const { rows } = await db.query<{ count: number; wait: number }>(
    `INSERT INTO rate_limits AS l (key, count, reset_at) VALUES ($1, 1, now() + make_interval(secs => $2::int))
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN l.reset_at < now() THEN 1 ELSE l.count + 1 END,
       reset_at = CASE WHEN l.reset_at < now() THEN now() + make_interval(secs => $2::int) ELSE l.reset_at END
     RETURNING count, ceil(extract(epoch FROM reset_at - now()))::int AS wait`, [sha256(key), seconds]);
  if (rows[0].count > max) throw new ApiError(429, `시도 횟수를 초과했어요. ${Math.max(1, Math.ceil(rows[0].wait / 60))}분 후 다시 시도해주세요`);
}
