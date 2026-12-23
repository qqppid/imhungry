import { Week } from "@/components/Week";
import { FIRST_AREA } from "@/lib/areas";
import { seoulToday } from "@/lib/plan";
import { loadArea } from "@/lib/server/weeks";
import { pageMeta } from "@/lib/site";

export const revalidate = 3600;
export const metadata = pageMeta("/flip", "밥상 엎기, 싫으면 뒤집는 점심 정하기", "휴대폰을 탁자 가운데 눕혀 두면 동네 점심이 한 상 차려져요. 싫은 사람이 휴대폰을 뒤집으면 상이 엎어지고 다음 상이 나와요. 싫다는 말은 하지 않아도 돼요.", { image: null });
/** 짧은 주소. 전에 고른 동네가 있으면 proxy가 그 동네 밥상으로 바꿔 연다. */
export default async function Page() {
  const { board, brands } = await loadArea(FIRST_AREA);
  return <Week area={FIRST_AREA} board={board} brands={brands} today={seoulToday()} room="flip" />;
}
