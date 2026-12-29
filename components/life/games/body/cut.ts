/** 가위로 세모 오리기: 가위는 늘 위로 가고, 모퉁이마다 종이가 돈다(순수 계산) */
import type { Pt } from "@/lib/shapes";

export const SIDE = 190;
const H = (SIDE * Math.sqrt(3)) / 2;
/** 종이 위 세모의 꼭짓점: 0에서 시작해 1, 2를 지나 0으로 돌아온다 */
export const V: Pt[] = [
  { x: 0, y: 0 },
  { x: 0, y: -SIDE },
  { x: -H, y: -SIDE / 2 },
];
/** 가위가 출발하는 자리와 모퉁이에 닿는 자리(장면 좌표) */
export const START: Pt = { x: 214, y: 356 };
export const CORNER: Pt = { x: START.x, y: START.y - SIDE };

/** 지금 가위(자르는 점)의 y. edge번째 변, turn 종이를 돌린 만큼, cut 자른 만큼 */
export const bladeY = (edge: number, turn: number, cut: number) => (edge === 0 || turn >= 1 ? START.y - SIDE * cut : CORNER.y + SIDE * turn);

/** 종이를 어디에 어떻게 놓을지: 모퉁이를 축으로 120도 돌면서 아래로 내려온다 */
export function paperAt(edge: number, turn: number): { x: number; y: number; rotate: number; pivot: Pt } {
  if (edge === 0) return { ...START, rotate: 0, pivot: V[0] };
  const t = Math.min(1, Math.max(0, turn));
  return { x: START.x, y: CORNER.y + SIDE * t, rotate: 120 * (edge - 1 + t), pivot: V[edge % 3] };
}

/** 종이 위의 점이 장면에서 어디에 있는지(테스트용) */
export function toScene(q: Pt, edge: number, turn: number): Pt {
  const a = paperAt(edge, turn);
  const r = (a.rotate * Math.PI) / 180;
  const dx = q.x - a.pivot.x;
  const dy = q.y - a.pivot.y;
  return { x: a.x + dx * Math.cos(r) - dy * Math.sin(r), y: a.y + dx * Math.sin(r) + dy * Math.cos(r) };
}
