import type { Metadata } from "next";
import Link from "next/link";
import { MENUS } from "@/data/menus";
import { LUCK, WEIGHTS, REST_DAYS } from "@/lib/recommend";
import { SITE } from "@/lib/site";
import { MODES } from "@/lib/types";

export const metadata: Metadata = { title: "서비스 소개", description: "아임헝그리의 메뉴 추천 방식과 사용하는 데이터, 이용수칙." };
export default function About() {
  return <><div className="band"><h1>서비스 소개</h1></div><div className="sheet"><div className="prose">
    <p>아임헝그리는 알레르기, 최근 식사, AI 언급 데이터를 반영해 메뉴를 추천하는 서비스예요. 로그인 없이 쓸 수 있고, 가입하면 여러 기기에서 기록을 볼 수 있어요.</p>
    <h2>추천 방식</h2>
    <ul>
      <li>메뉴 {MENUS.length}개 중 알레르기, 못 먹는 음식, 어제와 오늘 먹은 메뉴를 제외해요. 모든 모드에 똑같이 적용돼요.</li>
      <li>남은 메뉴를 모드별 배점에 따라 100점 만점으로 계산해요.</li>
      <li>최근 {REST_DAYS}일 안에 먹은 메뉴는 감점하고, 매일 결과가 달라지도록 최대 {LUCK}점을 무작위로 더해요.</li>
      <li>상위 5개 중 하나를 추천해요. 점수가 높을수록 추천될 확률이 높아요.</li>
    </ul>
    <div style={{ overflowX: "auto" }}><table className="num"><thead><tr><th scope="col">구분</th><th scope="col">최근 식사</th><th scope="col">영양</th><th scope="col">AI 언급</th><th scope="col">취향</th><th scope="col">모드</th></tr></thead>
      <tbody>{MODES.map((m) => <tr key={m}><th scope="row">{m}</th><td>{WEIGHTS[m].fresh}</td><td>{WEIGHTS[m].balance}</td><td>{WEIGHTS[m].ai}</td><td>{WEIGHTS[m].taste}</td><td>{WEIGHTS[m].mode}</td></tr>)}</tbody></table></div>
    <h2>AI 언급 데이터</h2>
    <p>GenRank는 여러 AI에 한국어로 질문하고 답변을 매주 기록하는 서비스예요. 아임헝그리는 식당과 프랜차이즈 질문의 답변에서 메뉴별로 몇 개의 AI가 언급했는지 집계해요. 질문에 이미 포함된 메뉴는 집계에서 제외해요.</p>
    <p>“떡볶이 프랜차이즈 추천해 줘”처럼 특정 메뉴를 묻는 질문은 AI 2개 이상이 언급한 가게를 보여주고, 외식·배달을 선택하면 점수에도 반영해요. 데이터가 없는 주에는 AI 점수를 제외하고 계산해요.</p>
    <p>집계 방식과 점수는 아임헝그리의 자체 기준이며 GenRank의 공식 순위가 아니에요. <a href="https://www.genrank.com" target="_blank" rel="noopener">Source: GenRank.com</a></p>
    <h2>유의사항</h2>
    <ul><li>영양 정보와 재료는 1인분 추정치예요.</li><li>알레르기는 일반적인 재료를 기준으로 확인해요. 매장과 제품마다 다를 수 있으니 먹기 전에 확인하세요.</li><li>조리법과 음식 그림의 초안은 AI 코딩 도구 Claude Code로 만들었어요.</li><li>의료·영양 상담을 대신하지 않아요.</li></ul>
    <h2 id="rules">이용수칙</h2>
    <ul>
      <li>만 14세 이상만 가입할 수 있어요.</li>
      <li>계정은 본인만 사용하고, 복구 코드는 따로 보관하세요. 비밀번호와 복구 코드를 모두 잃어버리면 계정을 복구할 수 없어요.</li>
      <li>다른 사람의 계정 사용, 자동화된 대량 요청, 보안 우회 시도는 금지해요.</li>
      <li>알레르기가 있다면 추천 메뉴도 먹기 전에 재료를 확인하세요.</li>
    </ul>
    <p>자세한 내용은 <Link href="/terms">이용약관</Link>과 <Link href="/privacy">개인정보 처리방침</Link>을 확인하세요.</p>
    <h2>만든 사람</h2>
    <p>made by {SITE.maker}<br />blog : <a href={SITE.blog} target="_blank" rel="noopener">{SITE.blog}</a></p>
  </div></div></>;
}
