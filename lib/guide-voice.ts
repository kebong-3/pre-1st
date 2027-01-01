/**
 * 안내 목소리(놀이 설명·읽어 주기 버튼): 아이가 셋 가운데 고른다. 빠르기는 보호자가 고른다.
 * 고른 것은 이 기기에만 적어 둔다(lib/pulip.ts의 voice-engine처럼).
 */
import type { PulipVoice } from "./pulip-voices";

export type GuideId = "clear" | "cozy" | "pet";
export type Guide = { id: GuideId; name: string; emoji: string; about: string; voice: PulipVoice; hello: string; picked: string };

/** 셋 다 풀잎TTS의 원래 목소리 그대로(늘이거나 줄이지 않는다). 처음은 바람 */
export const GUIDES: Guide[] = [
  { id: "clear", name: "바람 나팔", emoji: "📣", about: "바람: 시원하고 또렷한 목소리", voice: { base: "baram", size: 1, pitch: 0, range: 1, speed: 1 }, hello: "자, 출발! 나는 나팔이다! 내 목소리에 모자가 날아간다!", picked: "좋았어! 이제부터 내가 시원하게 읽어 줄게!" },
  { id: "cozy", name: "포근 이불", emoji: "🛏️", about: "서리: 차분하고 포근한 목소리", voice: { base: "seori", size: 1, pitch: 0, range: 1, speed: 1 }, hello: "나는 포근한 이불이야. 하암… 앗, 나 안 잤어!", picked: "고마워. 이제부터 내가 포근하게 읽어 줄게." },
  { id: "pet", name: "내 펫", emoji: "🐾", about: "풀잎: 밝고 귀여운 내 펫 목소리", voice: { base: "pulip", size: 1, pitch: 0, range: 1, speed: 1 }, hello: "나도 나도! 너랑 나는 짝꿍이잖아! 내가 읽을래!", picked: "신난다! 이제부터 내가 읽어 줄게! 짝꿍 최고!" },
];
export const guideOf = (id: string | null | undefined): Guide => GUIDES.find((g) => g.id === id) ?? GUIDES[0];

export const PACES = [
  { id: "slow", name: "천천히", k: 0.86 },
  { id: "normal", name: "보통", k: 1 },
  { id: "brisk", name: "조금 빨리", k: 1.12 },
] as const;
export type PaceId = (typeof PACES)[number]["id"];

const GUIDE_KEY = "voice-guide";
const PACE_KEY = "voice-pace";
/** 말할 때마다 저장소를 읽지 않게 들고 있는다(undefined: 아직 안 읽음) */
let guide: GuideId | undefined;
let pace: PaceId | undefined;
const listeners = new Set<() => void>();

function read(key: string): string | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 저장이 막혀도 이번에는 바뀐다
  }
  listeners.forEach((f) => f());
}

export function guideId(): GuideId {
  if (typeof window === "undefined") return "clear";
  return (guide ??= guideOf(read(GUIDE_KEY)).id);
}
export function setGuide(id: GuideId) {
  guide = id;
  write(GUIDE_KEY, id);
}
export function paceId(): PaceId {
  if (typeof window === "undefined") return "normal";
  return (pace ??= PACES.find((p) => p.id === read(PACE_KEY))?.id ?? "normal");
}
export function setPace(id: PaceId) {
  pace = id;
  write(PACE_KEY, id);
}
export const paceK = (): number => PACES.find((p) => p.id === paceId())!.k;
export function subscribeGuide(cb: () => void): () => void {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}
