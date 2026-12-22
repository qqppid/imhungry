import { ida } from "@/lib/ko";
import { won } from "@/lib/plan";

const label = (n: number) => (n < 10000 ? `${n / 1000}천 원` : `${Math.floor(n / 10000)}만${n % 10000 ? ` ${(n % 10000) / 1000}천` : " 원"}`);
export interface Bowl { key: string; name: string; price: number }

/**
 * 값 그래프. 그릇 하나가 하나(동네, 메뉴, 가게)이고 값이 비슷한 것끼리 한 줄로 쌓는다.
 * 줄이 너무 많으면 2천 원이나 5천 원씩 묶고, 너무 높으면 그릇 하나가 여럿을 뜻하게 한다.
 */
export function Bowls({ list, mine, what, mid, midName = "중간값", counter = "개" }: { list: Bowl[]; /** 빨간 그릇으로 칠할 것 */ mine?: string; /** 그릇 하나가 뜻하는 것 */ what: string; /** 표시할 중간값 */ mid?: number | null; /** 중간값이 아닌 것을 표시할 때 */ midName?: string; counter?: string }) {
  if (!list.length) return null;
  const all = list.map((b) => b.price), min = Math.min(...all), max = Math.max(...all);
  const step = [1000, 2000, 5000, 10000].find((s) => Math.floor(max / s) - Math.floor(min / s) < 14) ?? 20000, at = (n: number) => Math.floor(n / step);
  const bins = Array.from({ length: at(max) - at(min) + 1 }, (_, i) => { const k = at(min) + i; return { k, inside: list.filter((b) => at(b.price) === k) }; });
  const tall = Math.max(...bins.map((b) => b.inside.length)), per = Math.ceil(tall / 14), me = list.find((b) => b.key === mine), here = me ? at(me.price) : mid ? at(mid) : null;
  const shown = (k: number) => k === here || ((k * step) % 5000 === 0 && (here === null || Math.abs(k - here) > 1));
  return (
    <figure className="stacks">
      <div role="img" aria-label={`${what} ${list.length}${counter}의 값. ${won(min)}부터 ${won(max)}까지${me ? `, ${me.name} ${won(me.price)}` : mid ? `, ${midName} ${won(mid)}` : ""}`} style={{ gridTemplateColumns: `repeat(${bins.length}, minmax(0, 1fr))` }}>
        {bins.map(({ k, inside }) => {
          // 우리 동네 그릇이 맨 위에 오게 쌓는다
          const n = Math.ceil(inside.length / per), has = !!me && inside.includes(me);
          return <div key={k}><div>{Array.from({ length: n }, (_, j) => <i key={j} className={has ? (j === n - 1 ? "ours" : undefined) : !me && k === here ? "ours" : undefined} title={per === 1 ? [...inside].sort((a, b) => Number(a.key === mine) - Number(b.key === mine))[j].name : undefined} />)}</div>
            <span className={k === here ? "ours" : undefined}>{shown(k) ? (!me && k === here ? midName : label(k * step)) : ""}</span></div>;
        })}
      </div>
      <figcaption className="src">그릇 하나가 {what} {per > 1 ? `${per}${counter}쯤이에요.` : "하나예요."}{me ? ` 빨간 그릇이 ${ida(me.name)}.` : ""}</figcaption>
    </figure>
  );
}
