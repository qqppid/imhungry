import Link from "next/link";
import type { ReactNode } from "react";
import { areaName, kindOf } from "@/lib/areas";
import type { Board } from "@/lib/board";
import { priceText } from "@/lib/plan";
import { rowsOf, shopPath, type Row } from "./Prices";
import { Source } from "./Tray";

export interface Slat { key: string; name: string; rows: Row[]; /** 밑에 두는 단추와 출처 */ more?: ReactNode; source: ReactNode }
/** 식당 벽의 검은 차림판. 업종마다 한 칸이고, 휴대폰에서는 옆으로 넘긴다. */
export function Slats({ id, title, lead, cols }: { id: string; title: string; lead: ReactNode; cols: Slat[] }) {
  const line = (r: Row) => <li key={r.slug + r.dish}><Link href={shopPath(r.slug)} prefetch={false}><b>{r.dish}</b><em className="num">{r.price ? priceText(r).replace(/원$/, "") : "값 모름"}</em><small>{r.area && `${areaName(r.area)} `}{r.shop}{r.ais && r.ais > 1 ? ` · AI ${r.ais}개` : ""}</small></Link></li>;
  return cols.length ? (
    <section className="carte" id={id} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      <p>{lead}</p>
      <div className="slats" tabIndex={0} role="region" aria-label="업종별 메뉴와 값">{cols.map((c) => <div key={c.key}><h3>{c.name}</h3><ul>{c.rows.map(line)}</ul>{c.more}{c.source}</div>)}</div>
    </section>
  ) : null;
}

/** 한 동네의 차림판 */
export function Carte({ area, board }: { area: string; board: Board }) {
  const name = areaName(area);
  return <Slats id="carte" title={`${name} 차림판`} lead="AI 답변에 적힌 메뉴와 값이에요. 메뉴를 누르면 어느 AI가 뭐라고 했는지 볼 수 있어요."
    cols={board.asks.flatMap((ask, i): Slat[] => {
      const k = ask.kind && kindOf(ask.kind), rows = rowsOf(board, i);
      return k && rows.length ? [{ key: ask.slug, name: k.name, rows: rows.slice(0, 5), more: <Link className="more" href={`/area/${area}/${k.key}`} prefetch={false}>{name} {k.name} {rows.length}개 모두</Link>, source: <Source area={area} ask={ask} /> }] : [];
    })} />;
}
