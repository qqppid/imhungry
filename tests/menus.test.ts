import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { ALLERGENS } from "@/data/ingredients";
import { MENUS, matchMenu } from "@/data/menus";

test("메뉴마다 그림이 있고 id와 이름이 겹치지 않는다", () => {
  expect(MENUS.length).toBeGreaterThanOrEqual(60);
  expect(new Set(MENUS.map((m) => m.id)).size).toBe(MENUS.length);
  const names = MENUS.flatMap((m) => [m.name, ...m.aliases]).map((n) => n.replace(/\s/g, ""));
  const dup = names.filter((n, i) => names.indexOf(n) !== i && !MENUS.some((m) => m.name.replace(/\s/g, "") === n));
  expect(dup).toEqual([]);
  for (const m of MENUS) expect(existsSync(`public/food/${m.id}.svg`), m.id).toBe(true);
});
test("알레르기 정보는 표에 있는 이름만 쓴다", () => {
  for (const m of MENUS) for (const a of m.allergens) expect(ALLERGENS).toContain(a);
  const has = (id: string) => MENUS.find((m) => m.id === id)!.allergens;
  expect(has("sundubu")).toEqual(expect.arrayContaining(["대두", "조개류", "달걀", "밀"]));
  expect(has("wolnamssam")).toEqual(expect.arrayContaining(["땅콩", "새우"]));
  expect(has("kimchi-jjigae")).toEqual(expect.arrayContaining(["새우", "생선", "돼지고기"]));
});
test("조리법에 나온 주요 재료는 재료 목록에도 있다", () => {
  const watch = ["달걀", "새우", "땅콩", "우유", "치즈", "버터", "두부", "오징어", "닭고기", "소고기", "돼지고기", "참기름", "간장", "고추장", "된장", "마요네즈", "식용유"];
  for (const m of MENUS) for (const s of m.recipe?.steps ?? []) for (const w of watch) {
    if (s.includes(w)) expect(m.ingredients.some((i) => i.name.includes(w) || (w === "두부" && i.name === "순두부")), `${m.name}: ${w}`).toBe(true);
  }
});
test("직접 적은 이름을 메뉴에 연결한다", () => {
  expect(matchMenu("돈까스")?.id).toBe("donkatsu");
  expect(matchMenu("매운 김치찌개")?.id).toBe("kimchi-jjigae");
  expect(matchMenu("참치 김치찌개")?.id).toBe("kimchi-jjigae");
  expect(matchMenu("엄마 손맛")).toBeNull();
  expect(matchMenu(" ")).toBeNull();
});
