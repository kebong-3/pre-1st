/**
 * 별 잇기: 바닷가 망원경으로 밤하늘을 보고, 번호 순서대로 별을 톡톡 이어 별자리를 만든다.
 * - 별 5~7개(수 세기 연습). 톡 할 때마다 "하나, 둘, 셋…" 하고 세어 준다
 * - 순서가 틀려도 실패 없음: "다음은 ○번 별이야" 하고 다음 별이 반짝인다
 * - 낮에도 볼 수 있다(망원경 속 하늘). 시간에 따라 놀이가 막히지 않게
 * 별자리 모양은 이 앱에서 새로 그린 것.
 */

export type Constellation = {
  id: string;
  name: string;
  emoji: string;
  /** 0~100 하늘 좌표, 번호 순서 */
  stars: [number, number][];
  /** 마지막 별에서 첫 별로 이어 닫는지 */
  close: boolean;
};

export const CONSTELLATIONS: Constellation[] = [
  {
    id: "star",
    name: "반짝이",
    emoji: "⭐",
    // 오각형 꼭짓점을 하나 건너 이으면 별 모양
    stars: [
      [50, 12],
      [74, 84],
      [12, 39],
      [88, 39],
      [26, 84],
    ],
    close: true,
  },
  {
    id: "house",
    name: "우리 집",
    emoji: "🏠",
    stars: [
      [24, 86],
      [24, 50],
      [50, 20],
      [76, 50],
      [76, 86],
    ],
    close: true,
  },
  {
    id: "heart",
    name: "하트",
    emoji: "💗",
    stars: [
      [50, 86],
      [16, 50],
      [24, 24],
      [50, 36],
      [76, 24],
      [84, 50],
    ],
    close: true,
  },
  {
    id: "fish",
    name: "물고기",
    emoji: "🐟",
    stars: [
      [12, 28],
      [12, 72],
      [36, 59],
      [60, 74],
      [88, 50],
      [60, 26],
      [36, 41],
    ],
    close: true,
  },
];

export const CONSTELLATION_BY_ID = new Map(CONSTELLATIONS.map((c) => [c.id, c]));

const COUNT = ["하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
/** 몇 번째 별을 이었을 때 세는 말(1부터) */
export function countWord(n: number): string {
  return COUNT[n - 1] ?? String(n);
}

/** 처음 볼 별자리: 아직 못 찾은 것부터, 다 찾았으면 날마다 돌아가며 */
export function firstConstellation(found: string[], daySalt: number): Constellation {
  const fresh = CONSTELLATIONS.find((c) => !found.includes(c.id));
  return fresh ?? CONSTELLATIONS[Math.abs(daySalt) % CONSTELLATIONS.length];
}

/** "다른 별자리": 다음 것으로 */
export function nextConstellation(id: string): Constellation {
  const i = CONSTELLATIONS.findIndex((c) => c.id === id);
  return CONSTELLATIONS[(i + 1) % CONSTELLATIONS.length];
}

export type StarTap = { ok: boolean; next: number; done: boolean; line: string };

/** next: 다음에 이을 별 번호(0부터). i: 누른 별 */
export function starTap(c: Constellation, next: number, i: number): StarTap {
  const n = c.stars.length;
  if (next >= n) return { ok: false, next, done: true, line: doneLine(c) };
  if (i !== next) return { ok: false, next, done: false, line: `다음은 ${next + 1}번 별이야. 반짝이는 별을 찾아봐!` };
  const k = next + 1;
  if (k === n) return { ok: true, next: k, done: true, line: `${countWord(k)}! ${doneLine(c)}` };
  return { ok: true, next: k, done: false, line: countWord(k) };
}

export function doneLine(c: Constellation): string {
  return `와, ${c.name} 별자리를 찾았어!`;
}

export const STAR_INTRO = "1번 별부터 순서대로 톡톡 이어 봐! 무슨 모양이 나올까?";
export const DAY_TELESCOPE = "낮에도 별은 하늘에 있어. 햇빛이 밝아서 안 보일 뿐이야. 망원경으로 보자!";
