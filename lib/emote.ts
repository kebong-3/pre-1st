/**
 * 펫 머리 위 작은 말풍선: 마을을 걷다 무언가 가까이 가면 한 번 퐁.
 * - find: 오늘 찾을 수 있는 작은 친구·보물(느낌표)
 * - heart: 낮잠 고양이
 * - note: 무지개 실로폰
 * - snow: 겨울 눈 더미(눈사람을 다 만들기 전)
 * 들어설 때 한 번만 뜨고, 같은 것은 잠깐 멀어졌다 와도 바로 다시 뜨지 않는다.
 */

import type { Vec2 } from "./village";

/** ready: 이웃 머리 위, 부탁을 다 해서 알려 주러 갈 때(초록 체크) */
export type Emote = "find" | "heart" | "note" | "snow" | "ready";
export type EmoteTarget = { key: string; kind: Emote; pos: Vec2; r: number };

/** 말풍선이 떠 있는 시간(ms) */
export const EMOTE_MS = 2400;
/** 같은 대상이 다시 뜨기까지 기다리는 시간(ms) */
export const EMOTE_COOLDOWN = 20000;
/** 범위 밖으로 이만큼 더 나가야 "떠났다"로 본다(경계에서 깜빡이지 않게) */
const LEAVE = 0.8;

export type EmoteState = {
  /** 지금 곁에 있는 대상 */
  inside: string | null;
  /** 대상별 마지막으로 뜬 때 */
  shown: Record<string, number>;
  /** 지금 떠 있는 말풍선 */
  kind: Emote | null;
  at: number;
};

export const EMPTY_EMOTE: EmoteState = { inside: null, shown: {}, kind: null, at: -1 };

function d(a: Vec2, b: Vec2) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/** 가장 가까운, 범위 안 대상 */
export function nearestTarget(pos: Vec2, targets: EmoteTarget[]): EmoteTarget | null {
  let best: EmoteTarget | null = null;
  let bd = Infinity;
  for (const t of targets) {
    const k = d(pos, t.pos);
    if (k <= t.r && k < bd) {
      best = t;
      bd = k;
    }
  }
  return best;
}

/** 한 걸음 진행: 새로 들어선 대상이 있으면 말풍선을 띄운다. 바뀐 게 없으면 같은 객체 */
export function stepEmote(s: EmoteState, pos: Vec2, targets: EmoteTarget[], now: number): EmoteState {
  // 지금 곁의 대상에서 충분히 멀어졌는지
  let inside = s.inside;
  if (inside) {
    const cur = targets.find((t) => t.key === inside);
    if (!cur || d(pos, cur.pos) > cur.r + LEAVE) inside = null;
  }
  const hit = nearestTarget(pos, targets);
  if (!hit || hit.key === inside) return inside === s.inside ? s : { ...s, inside };
  const last = s.shown[hit.key];
  if (last !== undefined && now - last < EMOTE_COOLDOWN) return { ...s, inside: hit.key };
  return { inside: hit.key, shown: { ...s.shown, [hit.key]: now }, kind: hit.kind, at: now };
}

/** 0~1 진행(떠 있지 않으면 -1) */
export function emoteProgress(s: EmoteState, now: number): number {
  if (!s.kind || s.at < 0) return -1;
  const k = (now - s.at) / EMOTE_MS;
  return k >= 0 && k < 1 ? k : -1;
}
