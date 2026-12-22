import { z } from "zod";
import { ALLERGENS } from "@/data/ingredients";
import { MENU_BY_ID } from "@/data/menus";
import { MODES, SLOTS } from "./types";

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((s) => {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s) && d.getUTCFullYear() >= 2020 && d.getUTCFullYear() < 2100;
}, "날짜가 올바르지 않아요");
const menuId = z.string().refine((s) => MENU_BY_ID.has(s), "없는 메뉴예요");

export const profileSchema = z.object({
  allergies: z.array(z.enum(ALLERGENS)).max(ALLERGENS.length),
  dislikes: z.array(z.string().trim().min(1).max(20)).max(30),
  mode: z.enum(MODES),
  place: z.enum(["out", "home"]),
  area: z.string().trim().max(30),
  onboarded: z.boolean(),
});
export const mealSchema = z.object({
  id: z.uuid(),
  date: dateKey,
  slot: z.enum(SLOTS),
  menuId: menuId.nullable(),
  name: z.string().trim().min(1).max(30),
  source: z.enum(["rec", "self"]),
  mode: z.enum(MODES),
  place: z.enum(["out", "home"]),
});
export const recSchema = z.object({ date: dateKey, slot: z.enum(SLOTS), menuIds: z.array(menuId).min(1).max(30) });
export const importSchema = z.object({
  profile: profileSchema.nullable(),
  meals: z.array(mealSchema).max(1000),
  recs: z.array(recSchema).max(1000),
});

export const usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_]{3,19}$/, "아이디는 영문 소문자로 시작하는 4~20자의 영문, 숫자, 밑줄만 사용할 수 있어요");
export const passwordSchema = z.string().min(8, "비밀번호는 8자 이상이어야 해요").max(128, "비밀번호가 너무 길어요");
export const signupSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  agreeTerms: z.literal(true, "필수 항목에 동의해주세요"),
  agreeHealth: z.boolean(),
});
export const loginSchema = z.object({ username: z.string().trim().toLowerCase().max(64), password: z.string().max(256) });
export const resetSchema = z.object({ username: z.string().trim().toLowerCase().max(64), code: z.string().max(64), password: passwordSchema });
export const passwordChangeSchema = z.object({ current: z.string().max(256), next: passwordSchema });
