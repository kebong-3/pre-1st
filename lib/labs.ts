/** 학교 특별실에서 여는 손놀이(components/school/plays). 생활 놀이(lib/life.ts)와 달리 도감·스티커가 없는 순전한 놀이다 */
export const LAB_IDS = ["volcano", "paint", "band", "riceball", "tower", "flick"] as const;
export type LabId = (typeof LAB_IDS)[number];
export const isLabId = (x: string): x is LabId => (LAB_IDS as readonly string[]).includes(x);

/* ---------- 부글부글 화산 ---------- */
export type Foam = { x: number; y: number; vx: number; vy: number; r: number; c: string; life: number };
/** 넣은 가루 숟갈 수가 많을수록 크게 터진다 */
export const eruption = (spoons: number, pour: number): number => 26 + spoons * 14 + pour * 30;

/* ---------- 물감 섞기 ---------- */
export type Rgb = [number, number, number];
/** 물감은 빛과 달리 섞으면 진해진다: 빨강+노랑=주황, 노랑+파랑=초록, 빨강+파랑=보라 */
export function mixPaint(r: number, y: number, b: number): { rgb: Rgb; name: string } {
  const sum = r + y + b;
  if (!sum) return { rgb: [255, 255, 255], name: "하양" };
  const [a, c, d] = [r / sum, y / sum, b / sum];
  const has = [a > 0.18, c > 0.18, d > 0.18];
  const n = has.filter(Boolean).length;
  if (n === 3) return { rgb: [122, 86, 62], name: "똥색" };
  if (has[0] && has[1]) return { rgb: [255, Math.round(80 + 110 * c), 40], name: "주황" };
  if (has[1] && has[2]) return { rgb: [Math.round(40 + 120 * c), Math.round(170 + 30 * c), 80], name: "초록" };
  if (has[0] && has[2]) return { rgb: [Math.round(110 + 80 * a), 70, Math.round(150 + 70 * d)], name: "보라" };
  if (has[0]) return { rgb: [250, 82, 82], name: "빨강" };
  return has[1] ? { rgb: [255, 212, 59], name: "노랑" } : { rgb: [51, 124, 240], name: "파랑" };
}

/* ---------- 블록 쌓기 ---------- */
export const BLOCK_W = 92;
/** 떨어뜨린 블록이 아래 블록에 걸치는지: 반 넘게 벗어나면 데굴데굴 굴러간다(다시 하나 더 준다) */
export const lands = (x: number, below: number): boolean => Math.abs(x - below) < BLOCK_W * 0.55;
export const TOWER_GOAL = 6;

/* ---------- 알까기 ---------- */
export type Stone = { x: number; y: number; vx: number; vy: number; r: number; mine: boolean };
/** 돌들을 dt초만큼 민다: 미끄러지다 서고, 부딪치면 힘을 나눈다(큰 돌은 무겁다). 가장 세게 부딪친 빠르기를 돌려준다 */
export function flickStep(stones: Stone[], dt: number): number {
  let hit = 0;
  const n = Math.max(1, Math.ceil(dt / 0.008));
  const h = dt / n;
  for (let k = 0; k < n; k++) {
    for (const p of stones) {
      const v = Math.hypot(p.vx, p.vy);
      const left = Math.max(0, v - (260 + v * 1.1) * h);
      p.vx = v ? (p.vx / v) * left : 0;
      p.vy = v ? (p.vy / v) * left : 0;
      p.x += p.vx * h;
      p.y += p.vy * h;
    }
    for (let i = 0; i < stones.length; i++)
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i];
        const b = stones[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const over = a.r + b.r - d;
        if (over <= 0) continue;
        const nx = dx / d;
        const ny = dy / d;
        const ma = a.r ** 1.5;
        const mb = b.r ** 1.5;
        a.x -= (nx * over * mb) / (ma + mb);
        a.y -= (ny * over * mb) / (ma + mb);
        b.x += (nx * over * ma) / (ma + mb);
        b.y += (ny * over * ma) / (ma + mb);
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel <= 0) continue;
        hit = Math.max(hit, rel);
        const jn = (1.92 * rel) / (1 / ma + 1 / mb);
        a.vx -= (jn / ma) * nx;
        a.vy -= (jn / ma) * ny;
        b.vx += (jn / mb) * nx;
        b.vy += (jn / mb) * ny;
      }
  }
  return hit;
}
