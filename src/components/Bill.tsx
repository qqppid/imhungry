import { fromKey } from "@/lib/date";
import { eun } from "@/lib/ko";
import { bill, dateText, dayCount, won, type Cell } from "@/lib/plan";

/** 식판 밑의 계산: 한 주 점심값과 하루 꼴, 그리고 다음 식단이 나오는 날 */
export function Bill({ cells, town, mid, next }: { cells: Cell[]; town: string; /** 이 동네 한 끼 중간값 */ mid: number | null; /** 다음 식단의 월요일 */ next: string }) {
  const { days, open, enough, sum, avg } = bill(cells), gap = mid ? mid - avg : 0, d = fromKey(next);
  return (
    <div className="bill">
      {enough ? <div>
        <p className="head">{dayCount(days)} 점심값 <b className="num">{won(sum)}</b></p>
        <p>{days > 1 && `하루 ${won(avg)}꼴이에요.`}{mid && Math.abs(gap) >= 500 ? ` ${town} 한 끼 중간값 ${won(mid)}보다 ${won(Math.abs(gap))} ${gap > 0 ? "싸요" : "비싸요"}.` : ""}{days < open && ` 메뉴 값이 없는 ${eun(dayCount(open - days))} 뺐어요.`}</p>
      </div> : open > 0 ? <div>
        <p className="head">합계는 비워 뒀어요</p>
        <p>메뉴 값이 적힌 날이 {days ? `${dayCount(days)}뿐이에요` : "없어요"}. <span className="nb">“1만~2만 원대”</span>처럼 가게에 붙은 값은 더하지 않아요.</p>
      </div> : <div><p className="head">값은 가게가 정해지면 더해요</p></div>}
      <p className="tear" aria-label={`다음 식단은 ${dateText(next)}에 나와요`}><span aria-hidden="true">다음 식단</span><b aria-hidden="true">{d.getDate()}</b><span aria-hidden="true">{d.getMonth() + 1}월 월요일</span></p>
    </div>
  );
}
