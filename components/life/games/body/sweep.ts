/** 걸레로 우유 방울을 안으로 모으기(순수 계산) */
import type { Pt } from "@/lib/shapes";

/** 가운데에서 본 방울: 각도 a, 거리 r(0이면 가운데 웅덩이에 합쳐짐) */
export type Drop = { a: number; r: number };
export const MILK: Pt = { x: 200, y: 262 };
export const DROPS: Drop[] = [0.35, 1.4, 2.5, 3.55, 4.6, 5.65].map((a, i) => ({ a, r: 112 + (i % 2) * 14 }));
/** 이만큼 멀리까지만 번진다 */
export const SPREAD = 150;
const RAG = 56;
const MERGE = 42;

export const dropAt = (d: Drop): Pt => ({ x: MILK.x + Math.cos(d.a) * d.r, y: MILK.y + Math.sin(d.a) * d.r * 0.86 });

/** 걸레가 from → to로 움직였다: 안쪽으로 밀면 모이고, 바깥으로 밀면 조금 번진다 */
export function sweep(drops: Drop[], from: Pt, to: Pt): Drop[] {
  const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 14));
  const mx = (to.x - from.x) / n;
  const my = (to.y - from.y) / n;
  let cur = drops;
  for (let k = 1; k <= n; k++) {
    const p = { x: from.x + mx * k, y: from.y + my * k };
    cur = cur.map((d) => {
      if (d.r === 0) return d;
      const q = dropAt(d);
      if (Math.hypot(q.x - p.x, q.y - p.y) > RAG) return d;
      const inward = -(mx * Math.cos(d.a) + my * Math.sin(d.a));
      const r = inward > 0 ? d.r - inward * 1.25 : Math.min(SPREAD, d.r - inward * 0.5);
      return { ...d, r: r < MERGE ? 0 : r };
    });
  }
  return cur;
}

/** 톡: 가장 가까운 방울 하나가 가운데로 쏙 */
export function gather(drops: Drop[], p: Pt): Drop[] {
  let best = -1;
  let bd = Infinity;
  drops.forEach((d, i) => {
    if (d.r === 0) return;
    const q = dropAt(d);
    const dd = Math.hypot(q.x - p.x, q.y - p.y);
    if (dd < bd) {
      bd = dd;
      best = i;
    }
  });
  return drops.map((d, i) => (i === best ? { ...d, r: 0 } : d));
}

export const allIn = (drops: Drop[]) => drops.every((d) => d.r === 0);
