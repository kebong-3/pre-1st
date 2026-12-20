/**
 * 숨은 개미 꼬물이 찾기(docs/WORLD-V2.md 2-6).
 * 가족이 보내 준 아이 그림책의 "책 속에 숨겨진 개미 찾았니?"에서 출발한 숨은그림찾기.
 * 시간 제한·못 찾았을 때 불이익 없음. 찾으면 꼬깔이가 함께 기뻐하고 도감에 쌓인다.
 */
import { at, type Vec2 } from "./village";

/** 마을에서 꼬물이가 숨는 자리(하루 한 곳). 모두 걸어갈 수 있는 땅 위 */
export const ANT_SPOTS: Vec2[] = [
  at(2.4, 12.4),
  at(-10.2, -2.6),
  at(7.8, 6.4),
  at(-16.5, -9.4),
  at(8.1, -10.7),
  at(-7.6, 13.2),
  at(13.6, 2.6),
  at(-4.4, -12.6),
  at(-18.6, 4.2),
  at(18.4, -7.8),
];

function hash(s: string): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** 오늘 꼬물이가 숨은 자리 */
export function antSpotOf(dateKey: string): Vec2 {
  return ANT_SPOTS[hash(dateKey) % ANT_SPOTS.length];
}

export const villageAntKey = (dateKey: string) => `v:${dateKey}`;
export const sceneAntKey = (sceneId: string) => `s:${sceneId}`;

/** 장면 그림 속 꼬물이 자리(%): 펫·친구 그림과 위 소품을 피해 바닥 가장자리·하늘 구석에 */
const SCENE_SPOTS: { left: number; top: number }[] = [
  { left: 34, top: 74 },
  { left: 58, top: 80 },
  { left: 88, top: 12 },
  { left: 6, top: 10 },
  { left: 46, top: 64 },
  { left: 70, top: 70 },
];
export function sceneAntSpot(sceneId: string) {
  return SCENE_SPOTS[hash(sceneId) % SCENE_SPOTS.length];
}

/** 찾았을 때 꼬깔이가 하는 말(count: 지금까지 찾은 수, 방금 것 포함) */
export function antFoundLine(count: number): string {
  if (count <= 1) return "포항항! 꼬물이를 찾았어! 꼬물이는 숨바꼭질을 좋아하는 개미야. 마을이랑 그림 속 여기저기에 숨어 있대.";
  if (count % 10 === 0) return `우와, 꼬물이를 벌써 ${count}번이나 찾았어! 눈이 반짝반짝 탐정이네.`;
  const lines = ["찾았다! 꼬물이가 깜짝 놀라서 더듬이를 흔들어.", "꼬물이 발견! 작은 것도 잘 보는구나.", "꼬물이가 \"들켰다!\" 하고 웃어. 포항항!"];
  return `${lines[count % lines.length]} 지금까지 ${count}번 찾았어.`;
}
