/** 받침이 있는지. 한글로 끝나지 않으면 없는 것으로 본다. */
const tail = (w: string) => { const c = w.trim().charCodeAt(w.trim().length - 1) - 0xac00; return c >= 0 && c < 11172 ? c % 28 : 0; };
/** 짬뽕은, 라면은, 피자는 */
export const eun = (w: string) => `${w}${tail(w) ? "은" : "는"}`;
/** 비빔밥으로, 돈가스로. ㄹ 받침은 "로"를 쓴다 */
export const ro = (w: string) => `${w}${tail(w) && tail(w) !== 8 ? "으로" : "로"}`;
/** "12.토마토"가 "12." 뒤에서 줄이 바뀌지 않게 묶는다 */
export const tie = (s: string) => s.replace(/(\d\.)(?=[가-힣])/g, "$1\u2060");
