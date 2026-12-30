/**
 * 마을 숨바꼭질(계산만): 친구 다섯이 덤불·눈사람·선물 상자로 변장하고 숨는다.
 * 찾으면 변장이 휙 날아가고 뒤를 졸졸 따라온다. 술래 바꾸기·시간 제한·점수 없음.
 */
import type { CastId } from "./cast";
import { blocked, dist, findPath, FOUNTAIN, inReserved, RIVER, type Vec2 } from "./village";

export type Disguise = "bush" | "snowman" | "box" | "pot" | "stump";
export type Hider = { who: CastId; pos: Vec2; as: Disguise };

/** 들켰을 때 하는 말 */
export const HIDE_CREW: { who: CastId; as: Disguise; found: string }[] = [
  { who: "hotteok", as: "bush", found: "어흥! 꼬르륵 소리 때문에 들켰네!" },
  { who: "kkokkal", as: "box", found: "포항항! 난 선물이야! 짜잔!" },
  { who: "popo", as: "pot", found: "삐약! 나 꽃인 줄 알았지?" },
  { who: "tori", as: "snowman", found: "깡총! 아이 추워, 빨리 좀 찾지!" },
  { who: "nabi", as: "stump", found: "냐옹! 나무인 척 잘했지?" },
];

/** 숨을 수 있는 자리인지: 걸어갈 수 있고, 다른 놀이·건물 문과 겹치지 않는다 */
export function fits(from: Vec2, p: Vec2): boolean {
  if (blocked(p[0], p[1], 0.5) || inReserved(p[0], p[1], 0.8) || p[1] > RIVER.z0 - 2) return false;
  const path = findPath(from, p);
  const end = path[path.length - 1];
  return Boolean(end) && dist(end, p) < 0.6;
}

/** 다섯 자리 고르기: 서로 6칸 넘게 떨어지고, 첫 자리는 펫 가까이(바로 하나 찾는 재미) */
export function pickHiders(from: Vec2, rand: () => number = Math.random): Hider[] {
  const spots: Vec2[] = [];
  const near = HIDE_CREW.length;
  for (let tries = 0; tries < 900 && spots.length < near; tries++) {
    const first = spots.length === 0;
    const c = first ? from : FOUNTAIN.pos;
    const a = rand() * Math.PI * 2;
    const r = first ? 5 + rand() * 4 : 7 + rand() * 19;
    const p: Vec2 = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
    if (spots.some((q) => dist(q, p) < 6) || dist(from, p) < 4 || !fits(from, p)) continue;
    spots.push(p);
  }
  const crew = [...HIDE_CREW];
  for (let i = crew.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [crew[i], crew[j]] = [crew[j], crew[i]];
  }
  return spots.map((pos, i) => ({ who: crew[i].who, as: crew[i].as, pos }));
}

/** 아직 못 찾은 친구 중 가장 가까운 자리(킥킥 소리·화살표) */
export function nearestHider(from: Vec2, list: Hider[], found: readonly CastId[]): Hider | null {
  let best: Hider | null = null;
  for (const h of list) if (!found.includes(h.who) && (!best || dist(from, h.pos) < dist(from, best.pos))) best = h;
  return best;
}

/** 얼마나 가까운지 말로 */
export function warmth(d: number): string {
  return d < 5 ? "바로 옆이야! 킥킥!" : d < 11 ? "가까워! 킥킥 소리가 나!" : "저쪽에서 킥킥 소리가 나!";
}
