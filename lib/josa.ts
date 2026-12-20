export function hasBatchim(word: string): boolean {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

/** 을/를 */
export const eul = (w: string) => `${w}${hasBatchim(w) ? "을" : "를"}`;
/** 은/는 */
export const eun = (w: string) => `${w}${hasBatchim(w) ? "은" : "는"}`;
/** 와/과 */
export const wa = (w: string) => `${w}${hasBatchim(w) ? "과" : "와"}`;
/** 이/가 */
export const iGa = (w: string) => `${w}${hasBatchim(w) ? "이" : "가"}`;
/** 으로/로 (ㄹ 받침은 로) */
export const euro = (w: string) => {
  const code = w.trim().slice(-1).charCodeAt(0) - 0xac00;
  const jong = code >= 0 && code <= 11171 ? code % 28 : 0;
  return `${w}${jong === 0 || jong === 8 ? "로" : "으로"}`;
};
