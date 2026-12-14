function hasBatchim(word: string): boolean {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

/** 을/를 */
export const eul = (w: string) => `${w}${hasBatchim(w) ? "을" : "를"}`;
/** 은/는 */
export const eun = (w: string) => `${w}${hasBatchim(w) ? "은" : "는"}`;
