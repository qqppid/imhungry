import type { Dish } from "@/lib/board";
import { marks } from "@/lib/marks";

/** AI가 쓴 문장. 식단에 옮겨 적은 메뉴 이름과 값에는 형광펜을 칠한다. */
export function Marked({ d }: { d: Pick<Dish, "quote" | "name" | "price" | "upto"> }) {
  return <>{marks(d.quote, d.name, [d.price, d.upto]).map((p, i) => (p.on ? <mark key={i}>{p.text}</mark> : p.text))}</>;
}
