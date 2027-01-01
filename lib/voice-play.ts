/**
 * 목소리 놀이(방송국): 커튼 뒤 목소리 맞히기, 목소리 요술 상자.
 * 틀려도 깎이는 것이 없다. 잘못 고른 친구는 제 목소리로 "나 아니야!" 하고 알려 준다(그 목소리를 배우게 된다).
 */
import { CHARACTERS, type CastId } from "./cast";
import { PULIP_VOICES, type PulipVoice } from "./pulip-voices";
import { voiceOf } from "./voices";

/* ---------- 누구 목소리게? ---------- */

export const GUESS_ROUNDS = 5;
export type GuessRound = { answer: CastId | "pet"; choices: (CastId | "pet")[]; line: string };

/** 누구인지 티 나지 않는 말(입버릇·이름 없이) */
export const GUESS_LINES = [
  "나 누구게? 목소리만 듣고 맞혀 봐!",
  "커튼 뒤는 깜깜해. 내가 여기 있어!",
  "까꿍 할까, 말까? 나를 찾아봐!",
  "오늘 급식은 뭘까? 나는 다 잘 먹어!",
  "학교 가는 길에 너를 봤어. 나 누구게?",
  "여기 아주 비좁아. 얼른 나를 맞혀 줘!",
];
/** 잘못 고른 친구가 제 목소리로 하는 말 */
export const NOT_ME = ["나 아니야! 나는 여기 있잖아.", "땡! 나는 이런 목소리야. 다르지?", "어, 나 불렀어? 커튼 뒤에는 다른 친구야!"];
export const FOUND = ["들켰다! 어떻게 알았어?", "딩동댕! 귀가 정말 밝구나!", "맞아, 나야! 숨어 있느라 혼났네!"];

const baseOf = (id: string) => (PULIP_VOICES as Record<string, PulipVoice>)[id].base;

/** 두 목소리가 얼마나 다르게 들리는지(클수록 가리기 쉽다) */
export function voiceGap(a: string, b: string): number {
  const x = voiceOf(a);
  const y = voiceOf(b);
  return Math.abs(12 * Math.log2(x.pitch / y.pitch)) + Math.abs(x.rate - y.rate) * 12 + (x.gender === y.gender ? 0 : 3) + (x.age === y.age ? 0 : 2) + (baseOf(a) === baseOf(b) ? 0 : 3);
}

function shuffle<T>(list: readonly T[], rand: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 다섯 판: 처음에는 아주 다른 목소리끼리, 갈수록 비슷하게. 마지막 커튼 뒤에는 내 펫이 있다 */
export function makeGuess(rand: () => number = Math.random): GuessRound[] {
  const all = shuffle(Object.keys(CHARACTERS) as CastId[], rand);
  const lines = shuffle(GUESS_LINES, rand);
  return Array.from({ length: GUESS_ROUNDS }, (_, r) => {
    const answer = r === GUESS_ROUNDS - 1 ? ("pet" as const) : all[r];
    const others = all.filter((id) => id !== answer && baseOf(id) !== baseOf(answer)).sort((a, b) => voiceGap(answer, b) - voiceGap(answer, a));
    // 앞쪽일수록 많이 다른 친구들 가운데서 고른다. 녹음이 없는 기기에서도 가릴 수 있게 셋의 바탕 목소리는 늘 다르다
    const band = others.slice(Math.min(r, 3) * 2, Math.min(r, 3) * 2 + 6);
    const first = band[Math.floor(rand() * band.length)];
    // 셋이 서로도 달라야 한 명씩 지워 갈 수 있다
    const second = others.filter((id) => baseOf(id) !== baseOf(first)).sort((a, b) => voiceGap(first, b) - voiceGap(first, a))[Math.floor(rand() * 2)];
    return { answer, choices: shuffle([answer, first, second], rand), line: lines[r % lines.length] };
  });
}

/* ---------- 목소리 요술 상자 ---------- */

export type Tone = "robot" | "plain" | "sing";
export const TONES: { id: Tone; emoji: string; label: string }[] = [
  { id: "robot", emoji: "🤖", label: "로봇처럼" },
  { id: "plain", emoji: "🙂", label: "그냥" },
  { id: "sing", emoji: "🎶", label: "들썩들썩" },
];

/** x: 느릿느릿(-1)~와다다(1), y: 개미만큼(-1)~산만큼(1) */
export type Dial = { x: number; y: number; tone: Tone };

export function dialVoice({ x, y, tone }: Dial): PulipVoice {
  return {
    base: y > 0.35 ? "baram" : "pulip",
    size: y >= 0 ? 1.12 - 0.34 * y : 1.12 - 0.36 * y,
    pitch: y >= 0 ? -5 * y : -2 * y,
    range: tone === "robot" ? 0.4 : tone === "sing" ? 1.75 : 1.05,
    speed: x >= 0 ? 1 + 0.65 * x : 1 + 0.38 * x,
  };
}

export type HiddenVoice = { id: string; emoji: string; name: string; hint: string; cheer: string; at: (d: Dial) => boolean; dial: Dial };
/** 숨은 목소리 여섯: 상자를 이리저리 끌다 보면 나온다 */
export const HIDDEN: HiddenVoice[] = [
  { id: "dino", emoji: "🦕", name: "목 긴 공룡", hint: "아주 크고 느릿느릿", cheer: "쿵… 쿵… 목 긴 공룡 목소리다!", at: (d) => d.y > 0.55 && d.x < -0.45, dial: { x: -0.9, y: 0.95, tone: "plain" } },
  { id: "storm", emoji: "⛈️", name: "천둥 대장", hint: "아주 크고 와다다", cheer: "우르르 쾅! 천둥 대장 목소리다!", at: (d) => d.y > 0.55 && d.x > 0.45, dial: { x: 0.8, y: 0.95, tone: "plain" } },
  { id: "snail", emoji: "🐌", name: "아기 달팽이", hint: "아주 작고 느릿느릿", cheer: "꼬물꼬물… 아기 달팽이 목소리다!", at: (d) => d.y < -0.55 && d.x < -0.45, dial: { x: -0.9, y: -0.9, tone: "plain" } },
  { id: "bug", emoji: "🦟", name: "윙윙 모기", hint: "아주 작고 와다다", cheer: "위이잉! 모기 목소리다! 손뼉은 안 돼!", at: (d) => d.y < -0.55 && d.x > 0.45, dial: { x: 0.95, y: -0.95, tone: "plain" } },
  { id: "robot", emoji: "🤖", name: "삐빅 로봇", hint: "가운데에서 로봇처럼", cheer: "삐빅! 로봇 목소리다!", at: (d) => d.tone === "robot" && Math.abs(d.x) <= 0.45 && Math.abs(d.y) <= 0.55, dial: { x: 0, y: 0.1, tone: "robot" } },
  { id: "opera", emoji: "🎤", name: "꼬마 가수", hint: "가운데에서 들썩들썩", cheer: "랄랄라! 꼬마 가수 목소리다!", at: (d) => d.tone === "sing" && Math.abs(d.x) <= 0.45 && Math.abs(d.y) <= 0.55, dial: { x: -0.1, y: -0.2, tone: "sing" } },
];
export const hiddenAt = (d: Dial): HiddenVoice | undefined => HIDDEN.find((h) => h.at(d));
export const hiddenKey = (id: string) => `voice:${id}`;

export const TOY_LINES = [
  { emoji: "🍱", text: "선생님, 저 배고파요!" },
  { emoji: "🎒", text: "학교 다녀오겠습니다!" },
  { emoji: "💨", text: "방귀가 뿌웅 나왔어요!" },
  { emoji: "🧸", text: "나랑 같이 놀자!" },
  { emoji: "👻", text: "나는 하나도 안 무섭다!" },
  { emoji: "💗", text: "엄마 아빠, 사랑해요!" },
  { emoji: "🥛", text: "우유 뚜껑 좀 열어 주세요!" },
  { emoji: "🚽", text: "화장실에 가고 싶어요!" },
  { emoji: "🙋", text: "저요, 저요! 제가 할래요!" },
];
