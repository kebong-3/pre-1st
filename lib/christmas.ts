/**
 * 12월 「크리스마스를 기다리며」(docs/WORLD-V2.md 막간).
 * 광장 전나무는 일 년 내내 서 있고, 12월에만 빨간 줄 장식·별·전구 옷을 입는다.
 * 선물을 받는 날이 아니라 "기다리고 나누는 달". 한정 보상·놓치면 사라지는 것 없음.
 */

export type XmasPhase = "none" | "waiting" | "eve" | "day" | "after";

function md(dateKey: string): [number, number] {
  const [, m, d] = dateKey.split("-").map(Number);
  return [m, d];
}

export function xmasPhase(dateKey: string): XmasPhase {
  const [m, d] = md(dateKey);
  if (m !== 12) return "none";
  if (d < 24) return "waiting";
  if (d === 24) return "eve";
  if (d === 25) return "day";
  return "after";
}

/** 크리스마스까지 남은 밤(12월 1~24일만, 그 밖엔 0) */
export function nightsToXmas(dateKey: string): number {
  const [m, d] = md(dateKey);
  return m === 12 && d < 25 ? 25 - d : 0;
}

/** 트리를 톡 했을 때(n: 오늘 몇 번째로 눌렀는지) */
export function treeLine(dateKey: string, n: number): string {
  const phase = xmasPhase(dateKey);
  const shine = ["반짝반짝! 전구가 노래하는 것 같아.", "빨간 줄 장식은 친구들을 이어 주는 실이래.", "별님이 제일 꼭대기에서 마을을 지켜 줘."];
  if (phase === "none") return n % 2 ? "전나무는 겨울에도 초록색이야. 대단하지?" : "초록 전나무야. 12월이 되면 반짝반짝 옷을 입어!";
  if (n > 0) return shine[(n - 1) % shine.length];
  if (phase === "waiting") return `크리스마스까지 밤 ${nightsToXmas(dateKey)}개 남았어! 기다리는 것도 설레지?`;
  if (phase === "eve") return "오늘 밤이 크리스마스이브야! 트리 아래에 선물 상자가 생겼어.";
  if (phase === "day") return "메리 크리스마스! 오늘은 고마운 사람에게 '고마워' 하고 말해 볼까?";
  return "크리스마스는 지났지만 트리는 새해까지 반짝반짝!";
}

/** 꼬깔이가 12월에 먼저 하는 말 */
export function kkokkalXmasLine(dateKey: string): string | null {
  const phase = xmasPhase(dateKey);
  if (phase === "none") return null;
  if (phase === "waiting") return `포항항! 루돌프 머리띠 어때? 크리스마스까지 밤 ${nightsToXmas(dateKey)}개! 나는 기다리는 게 제일 좋아… 아니, 제일 어려워!`;
  if (phase === "eve") return "오늘은 크리스마스이브! 일찍 자면 내일 아침이 더 빨리 온대.";
  if (phase === "day") return "메리 크리스마스! 선물보다 더 좋은 건 같이 노는 거야. 포항항!";
  return "다음엔 설날이야! 떡국 먹으면 한 살 더 먹는대. 그럼 우리 진짜 1학년!";
}
