/** 받침이 있는지. 한글로 끝나지 않으면 없는 것으로 본다. */
const tail = (w: string) => { const c = w.trim().charCodeAt(w.trim().length - 1) - 0xac00; return c >= 0 && c < 11172 ? c % 28 : 0; };
/** 짬뽕은, 라면은, 피자는 */
export const eun = (w: string) => `${w}${tail(w) ? "은" : "는"}`;
/** 브리핑이, 개요가 */
export const iga = (w: string) => `${w}${tail(w) ? "이" : "가"}`;
/** 사람처럼 세는 수: AI 여섯이 */
export const COUNT = ["", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟"];
/** 짬뽕을, 국수를 */
export const eul = (w: string) => `${w}${tail(w) ? "을" : "를"}`;
/** 강남이에요, 종로예요 */
export const ida = (w: string) => `${w}${tail(w) ? "이에요" : "예요"}`;
/** 성탄절이라, 설 연휴라 */
export const ira = (w: string) => `${w}${tail(w) ? "이라" : "라"}`;
/** 비빔밥으로, 돈가스로. ㄹ 받침은 "로"를 쓴다 */
export const ro = (w: string) => `${w}${tail(w) && tail(w) !== 8 ? "으로" : "로"}`;
/** "12.토마토"가 "12." 뒤에서 줄이 바뀌지 않게 묶는다 */
export const tie = (s: string) => s.replace(/(\d\.)(?=[가-힣])/g, "$1\u2060");
