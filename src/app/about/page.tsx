import type { Metadata } from "next";
import Link from "next/link";
import { MENUS } from "@/data/menus";
import { LUCK, WEIGHTS, REST_DAYS } from "@/lib/recommend";
import { SITE } from "@/lib/site";
import { MODES } from "@/lib/types";

export const metadata: Metadata = { title: "소개", description: "아임헝그리가 메뉴를 고르는 방법과 쓰는 데이터를 설명해." };
export default function About() {
  return <><div className="band"><h1>이렇게 골라줘</h1></div><div className="sheet"><div className="prose">
    <p>매일 돌아오는 “뭐 먹지?”를 대신 골라주는 서비스야. 로그인 없이 바로 쓸 수 있고, 가입하면 기록이 여러 기기에 이어져.</p>
    <h2>1. 먼저 못 먹는 걸 빼</h2>
    <p>메뉴 {MENUS.length}개의 재료표에서 네가 등록한 알레르기와 못 먹는 음식을 빼. 어제와 오늘 먹은 메뉴도 빼. 이 단계는 어떤 모드에서도 풀리지 않아.</p>
    <h2>2. 남은 메뉴에 점수를 매겨</h2>
    <p>모드마다 100점을 다르게 나눠.</p>
    <div style={{ overflowX: "auto" }}><table className="num"><thead><tr><th scope="col">모드</th><th scope="col">안 겹침</th><th scope="col">영양</th><th scope="col">AI 언급</th><th scope="col">취향</th><th scope="col">모드 맞춤</th></tr></thead>
      <tbody>{MODES.map((m) => <tr key={m}><th scope="row">{m}</th><td>{WEIGHTS[m].fresh}</td><td>{WEIGHTS[m].balance}</td><td>{WEIGHTS[m].ai}</td><td>{WEIGHTS[m].taste}</td><td>{WEIGHTS[m].mode}</td></tr>)}</tbody></table></div>
    <h2>3. 상위 5개 중에서 하나를 뽑아</h2>
    <p>점수가 높을수록 잘 뽑혀. 최근 {REST_DAYS}일 안에 먹은 메뉴는 점수를 깎았다가 날이 지나면 돌려줘. 매일 똑같지 않게 메뉴마다 날마다 바뀌는 운 점수를 최대 {LUCK}점 더해. ‘다시’를 누르면 이미 본 메뉴는 빼고 골라.</p>
    <h2>AI 언급은 어디서 와?</h2>
    <p>GenRank는 여러 AI에 한국어 질문을 하고 답변을 매주 기록하는 서비스야. 아임헝그리는 식당과 프랜차이즈 질문의 답변에서 메뉴 이름을 꺼낸 AI 수를 세어 점수에 반영해. 질문에 이미 들어 있는 메뉴는 답에 나오는 게 당연하니 그 질문에선 세지 않아. “떡볶이 프랜차이즈 추천해 줘”처럼 메뉴를 콕 집은 질문에선 AI 두 개 이상이 똑같이 말한 가게를 보여주고, 사먹기일 땐 그것도 점수에 넣어. 세는 방식과 점수는 아임헝그리가 정한 것이고 GenRank의 공식 순위가 아니야. 데이터가 아직 없는 주에는 AI 점수를 빼고 나머지 기준으로만 골라.</p>
    <p><a href="https://www.genrank.com" target="_blank" rel="noopener">Source: GenRank.com</a></p>
    <h2>믿어도 되는 만큼만</h2>
    <ul><li>영양 정보와 재료는 흔한 1인분 기준 대략값이야.</li><li>알레르기는 우리 재료표로만 걸러. 가게와 제품마다 다르니 먹기 전에 확인해줘.</li><li>조리법과 그림은 AI 코딩 도구 Claude Code로 초안을 만들었어.</li><li>의료나 영양 상담을 대신하지 않아.</li></ul>
    <h2 id="rules">이용수칙</h2>
    <ul>
      <li>알레르기가 있으면 설정에 먼저 등록해. 등록했더라도 먹기 전에 가게나 포장지에서 한 번 더 확인해.</li>
      <li>추천은 참고만 해. 몸이 안 좋거나 식단을 관리받고 있다면 의사나 영양사 말이 먼저야.</li>
      <li>계정은 본인만 쓰고 복구 코드는 따로 적어둬. 이메일을 받지 않아서 비밀번호와 복구 코드를 모두 잃으면 되찾을 수 없어.</li>
      <li>다른 사람 계정을 쓰거나, 자동 프로그램으로 요청을 쏟아붓거나, 보안을 뚫으려고 하지 마.</li>
      <li>가입은 만 14세 이상만 할 수 있어.</li>
    </ul>
    <p>정식 내용은 <Link href="/terms">이용약관</Link>과 <Link href="/privacy">개인정보 처리방침</Link>에 있어.</p>
    <h2>만든 사람</h2>
    <p>made by {SITE.maker}<br />blog : <a href={SITE.blog} target="_blank" rel="noopener">{SITE.blog}</a></p>
    <p><Link className="btn dark" href="/">점심 고르러 가기</Link></p>
  </div></div></>;
}
