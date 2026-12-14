import { eul } from "./josa";
import { SPECIES, type Species } from "./species";

/**
 * 홈에서 펫과 노는 상호작용. 성장치·보상과 상관없는 "그냥 노는 시간".
 * 펫은 언제나 반갑고, 안 놀아 준다고 슬퍼하지 않는다.
 */
export type Reaction = "pat" | "tickle" | "giggle" | "hug" | "rub" | "snack" | "ball" | "song" | "wake" | "yawn" | "wave" | "look" | "sleep";

/** 반응할 때 표정 */
export const REACTION_MOOD = {
  pat: "love",
  tickle: "happy",
  giggle: "giggle",
  hug: "shy",
  rub: "sleepy",
  snack: "yummy",
  ball: "cheer",
  song: "wink",
  wake: "surprised",
  yawn: "sleepy",
  wave: "cheer",
  look: "curious",
  sleep: "sleeping",
} as const satisfies Record<Reaction, string>;

/** 표정을 유지하는 시간(ms). 잠은 깨울 때까지 */
export const REACTION_MS: Record<Reaction, number> = {
  pat: 1400,
  tickle: 900,
  giggle: 1800,
  hug: 1800,
  rub: 1600,
  snack: 1800,
  ball: 2000,
  song: 2600,
  wake: 900,
  yawn: 1600,
  wave: 1400,
  look: 2200,
  sleep: Number.POSITIVE_INFINITY,
};

const LINES: Record<Reaction, ((sp: Species) => string)[]> = {
  pat: [(sp) => `${SPECIES[sp].sound}! 기분 좋아!`, () => "머리 쓰다듬어 줘서 고마워!", () => "헤헤, 또 해 줘!"],
  tickle: [() => "히히, 간지러워!", () => "배는 간질간질해!"],
  giggle: [() => "하하하! 간지러워서 웃음이 멈추지 않아!", () => "히히히! 너도 웃고 있지?"],
  hug: [() => "꼭 안아 줘서 따뜻해!", () => "나도 너를 꼭 안아 줄게!", () => "안으니까 마음이 포근해."],
  rub: [() => "스르르… 기분 좋아.", () => "보들보들, 마음이 편해져."],
  snack: [
    (sp) => `${SPECIES[sp].snack.label} 냠냠! 맛있다! 고마워!`,
    (sp) => `${eul(SPECIES[sp].snack.label)} 꼭꼭 씹어 먹었어!`,
    () => "학교 급식도 이렇게 꼭꼭 씹어 먹자!",
  ],
  ball: [() => "공 받았다! 또 던져 줘!", () => "통통! 공놀이 재밌다!", () => "쉬는 시간에도 친구랑 공놀이 하자!"],
  song: [() => "랄라라~ 같이 노래하자!", () => "학교에서도 노래를 배운대!", () => "노래하니까 신난다!"],
  wake: [() => "앗, 깜빡 잠들었어! 다시 놀자!", () => "하암~ 잘 잤다!"],
  yawn: [() => "하암~ 조금 졸리다."],
  wave: [() => "나 여기 있어! 손 흔들흔들!"],
  look: [() => "두리번두리번… 뭐 하고 놀까?", () => "저기 뭐가 있지?"],
  sleep: [() => "쿨쿨… (톡 누르면 깨어나요)"],
};

export function reactionLine(r: Reaction, species: Species, i: number): string {
  const list = LINES[r];
  return list[((i % list.length) + list.length) % list.length](species);
}

export function allReactionLines(): string[] {
  const out: string[] = [];
  for (const r of Object.keys(LINES) as Reaction[]) for (const sp of Object.keys(SPECIES) as Species[]) for (let i = 0; i < LINES[r].length; i++) out.push(reactionLine(r, sp, i));
  return out;
}

/** 혼자 놀기 차례(가만히 있을 때) */
export const IDLE_ROTATION: Reaction[] = ["look", "wave", "yawn", "look"];

/** 몇 초 가만히 있으면 혼자 놀기/잠들기 */
export const IDLE_AFTER_MS = 10_000;
export function sleepAfterMs(hour: number): number {
  return hour >= 21 || hour < 6 ? 15_000 : 45_000;
}

/** 밤 인사(밤 9시~아침 6시) */
export function nightGreeting(hour: number): string | null {
  return hour >= 21 || hour < 6 ? "벌써 밤이네. 일찍 자면 내일 아침이 반짝반짝!" : null;
}

/** 누른 위치(펫 상자 기준 0~1)로 머리/배 구분 */
export function zoneOf(relY: number): "head" | "belly" {
  return relY < 0.5 ? "head" : "belly";
}

/** 연속으로 배를 누른 횟수(1.2초 안) → 3번째부터 깔깔 */
export function nextTickleCount(prevCount: number, prevAt: number, now: number): number {
  return now - prevAt <= 1200 ? prevCount + 1 : 1;
}
