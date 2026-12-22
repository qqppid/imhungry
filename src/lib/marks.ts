/** 문장 한 토막. on이면 형광펜을 칠한다 */
export interface Piece { text: string; on: boolean }

const esc = (ch: string) => ch.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");
/** 15000 → "15,000", "15000", "1만 5천", "1만5,000", "1.5만"과 뒤에 붙은 "원"까지 */
function priceWords(n: number): string[] {
  const man = Math.floor(n / 10000), rest = n % 10000, out = [n.toLocaleString("ko-KR"), String(n)];
  if (man && !rest) out.push(`${man}만`);
  if (man && rest) { out.push(`${man}만\\s?${rest.toLocaleString("ko-KR")}`, `${man}만\\s?${rest}`); if (rest % 1000 === 0) out.push(`${man}만\\s?${rest / 1000}천`, `${man}\\.${rest / 1000}만`); }
  if (!man && rest % 1000 === 0) out.push(`${rest / 1000}천`);
  return out;
}

/**
 * AI가 쓴 문장에서 메뉴 이름과 값이 적힌 자리를 찾아 토막 낸다.
 * 식단표의 메뉴와 값이 이 문장의 어디에서 왔는지 눈으로 볼 수 있게 한다.
 */
export function marks(quote: string, name: string, prices: (number | undefined)[] = []): Piece[] {
  const spots: [number, number][] = [];
  const find = (body: string, edge: boolean) => {
    // 앞뒤에 숫자가 더 붙은 값(115,000원 속의 15,000원)은 다른 값이다. 옛 사파리는 뒤돌아보기를 몰라서 앞 글자를 같이 잡아 뺀다.
    const re = new RegExp(edge ? `(^|[^\\d,.])(${body})(?![\\d,.]*\\d)` : `()(${body})`, "g");
    for (let m = re.exec(quote); m; m = re.exec(quote)) { const at = m.index + m[1].length; spots.push([at, at + m[2].length]); if (!m[2]) break; }
  };
  const letters = [...name.replace(/\s+/g, "")];
  if (letters.length > 1) find(letters.map(esc).join("\\s?"), false);
  for (const p of prices) if (p) find(`(?:${priceWords(p).join("|")})(?:\\s?원)?`, true);
  spots.sort((a, b) => a[0] - b[0]);
  const out: Piece[] = []; let at = 0;
  for (const [from, to] of spots) {
    if (from < at) continue; // 겹치는 자리는 앞의 것만
    const last = out.at(-1);
    // "12,000~18,000원"처럼 물결표로 이어진 값은 한 번에 칠한다
    if (last?.on && /^\s?[~∼–-]\s?$/.test(quote.slice(at, from))) last.text += quote.slice(at, to);
    else { if (from > at) out.push({ text: quote.slice(at, from), on: false }); out.push({ text: quote.slice(from, to), on: true }); }
    at = to;
  }
  if (at < quote.length) out.push({ text: quote.slice(at), on: false });
  return out;
}
