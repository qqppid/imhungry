import type { Metadata } from "next";
import Link from "next/link";
import { PayNation } from "@/components/PayNation";
import { Out } from "@/components/ui";
import { LAW, TAX_FREE, lasts, manwon, monthName, payHead, payMonth, workdays } from "@/lib/pay";
import { areaName } from "@/lib/areas";
import { GR, dayText, seoulToday } from "@/lib/plan";
import { loadFound } from "@/lib/server/boards";
import { pageMeta } from "@/lib/site";

export const revalidate = 3600;
export async function generateMetadata(): Promise<Metadata> {
  const f = await loadFound(), month = payMonth(seoulToday()), days = workdays(month), hi = f?.prices.at(-1), lo = f?.prices[0], at = (mid: number) => { const l = lasts(TAX_FREE, mid, days); return l.last ? dayText(l.last) : "첫날"; };
  return pageMeta("/pay", `식대 ${manwon(TAX_FREE)}, 동네마다 바닥나는 날`, f && hi && lo ? `${payHead(f.prices, month)}. AI가 말한 점심값으로 먹으면 ${areaName(hi.area)}은 ${at(hi.mid)}, ${areaName(lo.area)}은 ${at(lo.mid)}까지 가요.` : "AI 답변에 적힌 점심값으로 한 달 식대가 동네마다 며칠까지 가는지 셈해요.", { image: null });
}

/** 전국 식대 달력. 동네 하나가 달력의 하루에 꽂힌다. */
export default async function Page() {
  const f = await loadFound(), today = seoulToday(), month = payMonth(today);
  return (
    <>
      <div className="band">
        <h1>식대 바닥나는 날</h1>
        <p className="lead" style={{ marginTop: 12, maxWidth: "40em" }}>구내식당 없는 회사의 한 달 식대가 동네마다 며칠까지 가는지 {monthName(month)} 달력에 꽂았어요. 값은 AI 여섯이 말한 맛집의 점심값이에요.</p>
        {f && <p className="src from">출처 <Out href={GR.category("places-dining")}>GenRank.com 식당 카테고리</Out>의 동네 맛집 질문 {f.asks}개 · <span className="nb">{dayText(f.week)} 주 측정</span></p>}
      </div>
      <div className="sheet wall nation-pay">
        {f && f.prices.length > 0 ? <PayNation towns={f.prices.map(({ area, mid, n, five }) => ({ area, mid, n, five }))} month={month} today={today} week={f.week} />
          : <div className="empty"><img src="/food/_custom.svg" width={128} height={128} alt="" /><p>동네 점심값을 모으는 중이에요. 식단표는 지금도 볼 수 있어요.</p><Link className="btn dark" href="/">식단표 보기</Link></div>}
      </div>
      <div className="sheet plain stack"><section className="block how">
        <h2>이렇게 셈했어요</h2>
        <dl>
          <div><dt>점심값</dt><dd>동네마다 답변에 적힌 한 사람 점심값을 줄 세웠을 때 한가운데 있는 값이에요. 여럿이 나눠 먹는 값과 저녁 메뉴는 뺐고, 값이 다섯 개가 안 되는 동네는 넣지 않았어요.</dd></div>
          <div><dt>날짜</dt><dd>첫 평일부터 하루 한 끼씩 먹고, 식대로 마지막 점심을 먹는 날에 동네를 꽂았어요. 주말과 쉬는 날은 빼요.</dd></div>
          <div><dt>식대</dt><dd>식사를 주지 않는 회사가 주는 식대는 한 달 20만 원까지 소득세가 없어요(<Out href={LAW.url}>{LAW.name}</Out>). 그래서 20만 원부터 보여 드려요.</dd></div>
          <div><dt>알아 둘 것</dt><dd>AI가 맛집으로 꼽은 가게의 값이라 보통 점심보다 비쌀 수 있어요. GenRank.com의 지수나 순위가 아니라 아임헝그리가 답변에 적힌 값으로 따로 셈한 것이에요.</dd></div>
        </dl>
      </section></div>
    </>
  );
}
