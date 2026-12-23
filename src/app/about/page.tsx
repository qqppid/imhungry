import type { Metadata } from "next";
import Link from "next/link";
import { MENUS } from "@/data/menus";
import { SURVEY } from "@/data/survey";
import { ON_AIR } from "@/lib/air";
import { AREAS } from "@/lib/areas";
import { FLIPS, WAIT } from "@/lib/flip";
import { LAW, TAX_FREE, manwon } from "@/lib/pay";
import { GR } from "@/lib/plan";
import { LUCK, WEIGHTS, REST_DAYS } from "@/lib/recommend";
import { SITE, pageMeta } from "@/lib/site";
import { MODES } from "@/lib/types";
import { Out } from "@/components/ui";

export const metadata: Metadata = pageMeta("/about", "서비스 소개", "구내식당 없는 회사의 점심 식단표를 짜는 방법. AI 답변에서 가게와 메뉴와 값을 찾는 법, 밥상 엎기 규칙, 뽑기 점수, 이용수칙.", { image: null });
const RULES = [
  ["답변에서 찾기", "답변 문장에서 가게마다 메뉴 이름, 값, 점심에 쉬는 요일을 찾아요. 적혀 있지 않은 값은 지어내지 않고 “값 모름”으로 남겨요. 메뉴 대신 가게에 “1만~2만 원대”라고만 적혀 있으면 그것을 보여 줘요. AI마다 값이 다르면 여럿이 말한 쪽을, 그래도 갈리면 비싼 쪽을 적어요."],
  ["못 먹는 것 빼기", "못 먹는 것이 든 메뉴, 저녁 메뉴, 그날 점심에 쉬는 가게를 빼요."],
  ["요일마다 담기", "고른 한 끼 값 안에서 요일마다 하나씩 넣어요. 여러 AI가 말하고 값이 적힌 메뉴가 먼저 들어가고, 한 주에 같은 가게나 비슷한 메뉴가 겹치지 않게 해요."],
  ["수요일은 수다날", "급식의 ‘수다날’처럼 돈까스나 짜장면 같은 인기 메뉴를 앞세우고, 나눠 먹는 요리는 금요일로 미뤄요. 공휴일에는 집에서 해 먹을 메뉴를 넣어요."],
] as const;
export default function About() {
  return <><div className="band"><h1>구내식당 없는 회사의<br />점심 식단표</h1>
    <p className="lead" style={{ marginTop: 14, maxWidth: "40em" }}>아임헝그리에서 동네를 고르면 월요일부터 금요일까지 어디서 무엇을 얼마에 먹을지 식판 한 장에 짜 드려요. 그날 메뉴가 싫은 사람은 휴대폰을 뒤집어 밥상을 엎으면 돼요. 로그인 없이 쓸 수 있고, 가입하면 여러 기기에서 식사 기록을 볼 수 있어요.</p></div>
  <div className="sheet"><div className="doc">
    <section><h2>식단표를 짜는 방법</h2><div>
      <p><Out href="https://www.genrank.com">GenRank.com</Out>은 AI 여섯(ChatGPT, Claude, Gemini, 네이버 AI 브리핑, 네이버 AI탭, 구글 AI 개요)에게 “강남 한식 맛집 추천해 줘” 같은 질문을 매주 하고 답변을 기록하는 곳이에요. 아임헝그리는 동네 {AREAS.length}곳의 한식, 중식, 일식, 양식 답변을 받아 이렇게 써요.</p>
      <ol className="steps">{RULES.map(([name, text]) => <li key={name}><div><h3>{name}</h3><p>{text}</p></div></li>)}</ol>
      <p>새 답변이 나왔는지는 날마다 확인해요. 가게 화면에는 어느 AI가 뭐라고 했는지 문장을 그대로 옮기고, 그 질문의 GenRank.com 페이지를 이어 두었어요.</p>
      <p>식판 아래 “방송 듣기”를 누르면 그날 점심을 구내방송처럼 읽어 줘요. “크게 보기”를 사무실 모니터에 띄워 두면 평일 {ON_AIR}에 종을 치고 읽어요. 목소리는 쓰고 있는 기기에 들어 있는 것이에요.</p></div></section>
    <section><h2>밥상 엎기</h2><div>
      <p>여럿이 점심을 정할 때 “그건 싫은데”라고 말하기는 어려워요. 휴대폰을 탁자 가운데 눕혀 두면 오늘 메뉴로 상을 차리고, 싫은 사람이 휴대폰을 뒤집으면 상이 엎어져요. {WAIT}초 동안 아무도 안 엎으면 그 점심으로 정해요.</p>
      <ul>
        <li>엎을 기회는 {FLIPS}번이에요. 다음 상은 엎은 것과 되도록 다른 메뉴로 차려요.</li>
        <li>다 엎으면 막상이 나와요. 남은 가게 가운데 가장 많은 AI가 말한 집이고, 막상은 못 엎어요.</li>
        <li>휴대폰 기울기는 상이 차려진 동안 기기 안에서만 읽어요. 저장하거나 보내지 않아요. 기울기를 모르는 컴퓨터에서는 단추로 엎어요.</li>
      </ul>
      <p className="chips"><Link className="btn red" href="/flip">밥상 엎으러 가기</Link></p></div></section>
    <section><h2>값과 셈</h2><div>
      <p>한 끼 중간값, “다른 동네의 몇 배”, 만 원 이하 목록, 몇 개의 AI가 말했는지 센 수는 아임헝그리가 답변 문장에서 직접 셈한 것이고 GenRank.com의 순위나 점수가 아니에요. “2인 30,000원”이나 “소 19,000원”처럼 한 사람 몫이 아닌 값과, 같은 메뉴 중간값의 두 배(쟁반이나 돌판 요리는 1.4배)가 넘는 값은 셈에서 빼요. AI가 많이 말했다고 더 맛있거나 잘 팔린다는 뜻도 아니에요.</p>
      <p>식대 달력은 동네 중간값, 이번 주 식단, 가장 싼 다섯 집 가운데 고른 값으로 그달 첫 평일부터 하루 한 끼씩 먹는다고 치고 셈해요. 처음 값 {manwon(TAX_FREE)}은 식사를 주지 않는 회사의 식대에 소득세가 붙지 않는 한도예요(<Out href={LAW.url}>{LAW.name}</Out>). AI가 맛집으로 꼽은 가게의 값이라 보통 점심보다 비쌀 수 있어요.</p>
      <p>전국 점심 소식과 식대 달력에서 견준 국가 조사는 한국소비자원 <Out href={SURVEY.url}>참가격 외식비</Out>에 실린 국가데이터처의 시·도별 평균({SURVEY.month})이에요.</p>
      <p className="chips"><Link className="btn" href="/pay">식대 바닥나는 날 보기</Link><Link className="btn" href="/towns">전국 점심값 지도 보기</Link></p></div></section>
    <section><h2>뽑기 점수</h2><div>
      <ul>
        <li>메뉴 {MENUS.length}개 중 알레르기, 못 먹는 음식, 어제와 오늘 먹은 메뉴를 제외해요. 모든 모드에 똑같이 적용돼요.</li>
        <li>남은 메뉴를 모드별 배점에 따라 100점 만점으로 계산해요.</li>
        <li>최근 {REST_DAYS}일 안에 먹은 메뉴는 감점하고, 매일 결과가 달라지도록 최대 {LUCK}점을 무작위로 더해요.</li>
        <li>상위 5개 중 하나를 추천해요. 점수가 높을수록 추천될 확률이 높아요.</li>
      </ul>
      <div style={{ overflowX: "auto" }}><table className="num"><thead><tr><th scope="col">구분</th><th scope="col">최근 식사</th><th scope="col">영양</th><th scope="col">AI 언급</th><th scope="col">취향</th><th scope="col">모드</th></tr></thead>
        <tbody>{MODES.map((m) => <tr key={m}><th scope="row">{m}</th><td>{WEIGHTS[m].fresh}</td><td>{WEIGHTS[m].balance}</td><td>{WEIGHTS[m].ai}</td><td>{WEIGHTS[m].taste}</td><td>{WEIGHTS[m].mode}</td></tr>)}</tbody></table></div>
      <p>AI 언급은 GenRank.com의 <Out href={GR.category("places-dining")}>식당</Out>과 <Out href={GR.category("services-restaurant-brands")}>외식 프랜차이즈</Out> 질문에서 그 메뉴를 말한 AI 수예요. 질문에 이미 나온 메뉴는 세지 않아요. “떡볶이 프랜차이즈 추천해 줘”처럼 메뉴를 콕 집은 질문은 AI 2개 이상이 똑같이 말한 가게를 보여 주는 데 써요. 데이터가 없는 주에는 AI 점수를 빼고 계산해요.</p></div></section>
    <section><h2>유의사항</h2><div><ul>
      <li>AI 답변에 적힌 가게, 값, 쉬는 날은 실제와 다를 수 있어요. 가기 전에 지도에서 확인하세요.</li>
      <li>식단표의 알레르기 번호는 그 음식의 흔한 재료로 어림한 거예요. 가게와 제품마다 다르니 주문 전에 꼭 물어보세요.</li>
      <li>영양 정보와 재료는 1인분 추정치예요. 의료·영양 상담을 대신하지 않아요.</li>
      <li>조리법과 음식 그림의 초안은 AI 코딩 도구 Claude Code로 만들었어요.</li>
    </ul></div></section>
    <section id="rules"><h2>이용수칙</h2><div><ul>
      <li>만 14세 이상만 가입할 수 있어요.</li>
      <li>계정은 본인만 사용하고, 복구 코드는 따로 보관하세요. 비밀번호와 복구 코드를 모두 잃어버리면 계정을 복구할 수 없어요.</li>
      <li>다른 사람의 계정 사용, 자동화된 대량 요청, 보안 우회 시도는 금지해요.</li>
      <li>알레르기가 있다면 추천 메뉴도 먹기 전에 재료를 확인하세요.</li>
    </ul>
    <p>자세한 내용은 <Link href="/terms">이용약관</Link>과 <Link href="/privacy">개인정보 처리방침</Link>을 확인하세요.</p></div></section>
    <section><h2>만든 사람</h2><div><p>made by {SITE.maker}<br />blog : <a href={SITE.blog} target="_blank" rel="noopener">{SITE.blog}</a><br />code : <a href={SITE.repo} target="_blank" rel="noopener">{SITE.repo}</a></p></div></section>
  </div></div></>;
}
