import type { Area, MiniGame, MiniGameKind } from "./schema";

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;
export const weekdayLabel = (d: number) => `${WEEKDAYS[d]}요일`;
export const timeLabel = (t: { hour: number; minute: number }) => `${t.hour}시${t.minute ? " 30분" : ""}`;

/** 세기할 때 읽어 주는 우리말 수 */
const NATIVE = ["하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
export function nativeNumber(n: number): string {
  if (n <= 10) return NATIVE[n - 1] ?? String(n);
  if (n < 20) return `열${NATIVE[n - 11]}`;
  if (n === 20) return "스물";
  return String(n);
}

export const SKILL_LABEL: Record<MiniGameKind, string> = {
  count: "수 세기",
  combine: "모으기",
  split: "가르기",
  clock: "시계 보기",
  calendar: "요일 알기",
  listenPick: "듣고 고르기",
  trace: "따라 쓰기",
  match: "짝 맞추기",
  order: "순서 맞추기",
  odd: "다른 것 찾기",
  shadow: "그림자 맞추기",
  sort: "나눠 담기",
  pattern: "규칙 찾기",
};

export const skillOf = (g: MiniGame) => (g.kind === "listenPick" && g.area === "english" ? "영어 소리 듣기" : SKILL_LABEL[g.kind]);

export function shuffle<T>(arr: readonly T[], rand: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 영역에서 n개를 고른다: 종류를 번갈아(골고루), maxLevel 이하를 먼저, 쉬운 순.
 */
/** 2부 이야기 장면 전용 놀이(호떡이·할머니가 나오는 문제)는 일반 놀이에 섞지 않는다 */
export const isTaleGame = (g: MiniGame) => g.id.startsWith("mg-tale-");

export function pickMiniGames(all: MiniGame[], area: Area, n: number, maxLevel: number, rand: () => number = Math.random): MiniGame[] {
  const pool = all.filter((g) => g.area === area && !isTaleGame(g));
  const kinds = shuffle([...new Set(pool.map((g) => g.kind))], rand);
  const want = Math.min(n, pool.length);
  const picked: MiniGame[] = [];
  // 1) maxLevel 이하에서 종류를 번갈아 → 2) 모자라면 더 어려운 것으로 채움
  for (const keep of [(g: MiniGame) => g.level <= maxLevel, (g: MiniGame) => g.level > maxLevel]) {
    const byKind = kinds.map((k) => shuffle(pool.filter((g) => g.kind === k && keep(g)), rand));
    const longest = Math.max(0, ...byKind.map((l) => l.length));
    for (let round = 0; round < longest && picked.length < want; round++) {
      for (const list of byKind) {
        if (picked.length >= want) break;
        if (list[round]) picked.push(list[round]);
      }
    }
  }
  return picked.sort((a, b) => a.level - b.level);
}
