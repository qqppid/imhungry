import type { Metadata } from "next";
import { SITE } from "@/lib/site";
export const metadata: Metadata = { title: "이용약관" };
export default function Terms() {
  return <><div className="band"><h1>이용약관</h1></div><div className="sheet"><div className="prose">
    <p className="mute">시행일 2026년 12월 22일</p>
    <h2>서비스</h2><p>아임헝그리는 메뉴 추천, 식사 기록, 주간 리포트를 무료로 제공합니다. 로그인하지 않아도 추천과 기록을 쓸 수 있습니다.</p>
    <h2>계정</h2><ul><li>만 14세 이상이면 가입할 수 있습니다.</li><li>아이디와 비밀번호, 복구 코드는 본인이 관리해야 합니다. 이메일을 받지 않으므로 비밀번호와 복구 코드를 모두 잃으면 계정을 되찾을 수 없습니다.</li><li>설정에서 언제든 탈퇴할 수 있고, 탈퇴하면 기록이 바로 삭제됩니다.</li></ul>
    <h2>알레르기와 건강</h2><ul><li>추천은 일반적인 재료를 기준으로 합니다. 실제 재료는 음식점과 제품마다 다르므로 먹기 전에 직접 확인해야 합니다.</li><li>영양 정보와 리포트는 참고용이며 의료·영양 상담을 대신하지 않습니다.</li></ul>
    <h2>하지 말아야 할 일</h2><ul><li>다른 사람의 계정을 쓰거나 서비스에 무리를 주는 자동 요청을 보내는 일</li><li>서비스의 보안을 우회하거나 방해하는 일</li></ul>
    <h2>외부 서비스</h2><p>지도 버튼은 카카오맵과 네이버지도로 연결됩니다. 그곳의 정보와 이용에는 각 서비스의 약관이 적용됩니다. AI 언급 데이터의 출처는 GenRank.com입니다.</p>
    <h2>변경과 문의</h2><p>약관이 바뀌면 시행 7일 전에 이 페이지에 알립니다.{SITE.contact && <> 문의: <a href={`mailto:${SITE.contact}`}>{SITE.contact}</a></>}</p>
  </div></div></>;
}
