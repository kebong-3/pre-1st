/**
 * 손으로 그린 도형 보기(순수 함수). 판정은 아주 너그럽게: 모양이 비슷하면 그 도형으로 본다.
 * 끊어서 그려도, 덜 닫혀도, 비뚤어도 된다. 점 여러 개의 바깥 테두리(볼록 껍질)만 본다.
 */
export type Pt = { x: number; y: number };
export type ShapeKind = "triangle" | "square" | "circle";

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

/** 볼록 껍질(바깥 테두리) */
export function hull(points: Pt[]): Pt[] {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (p.length < 3) return p;
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (list: Pt[]) => {
    const h: Pt[] = [];
    for (const q of list) {
      while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...half(p), ...half([...p].reverse())];
}

export function area(poly: Pt[]): number {
  let s = 0;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    s += a.x * b.y - b.x * a.y;
  });
  return Math.abs(s) / 2;
}

export function perimeter(poly: Pt[]): number {
  return poly.reduce((s, a, i) => s + dist(a, poly[(i + 1) % poly.length]), 0);
}

/** 그은 길이(손가락이 움직인 만큼) */
export function inkLength(strokes: Pt[][]): number {
  return strokes.reduce((s, st) => s + st.reduce((t, p, i) => (i ? t + dist(st[i - 1], p) : 0), 0), 0);
}

/** 어느 방향으로든 가장 꼭 맞는 네모 상자: [긴 쪽, 짧은 쪽] */
export function snugBox(h: Pt[]): [number, number] {
  let best: [number, number] = [0, 0];
  let bestArea = Infinity;
  h.forEach((a, i) => {
    const b = h[(i + 1) % h.length];
    const l = dist(a, b);
    if (l < 1e-6) return;
    const ux = (b.x - a.x) / l;
    const uy = (b.y - a.y) / l;
    const us = h.map((p) => p.x * ux + p.y * uy);
    const vs = h.map((p) => -p.x * uy + p.y * ux);
    const w = Math.max(...us) - Math.min(...us);
    const v = Math.max(...vs) - Math.min(...vs);
    if (w * v < bestArea) {
      bestArea = w * v;
      best = w > v ? [w, v] : [v, w];
    }
  });
  return best;
}

export type Look = {
  /** 긴 쪽·짧은 쪽 길이 */
  long: number;
  short: number;
  /** 꼭 맞는 상자를 얼마나 채우는지: 세모 약 0.5, 동그라미 약 0.79, 네모 약 1 */
  fill: number;
  /** 둥근 정도: 동그라미 1, 네모 0.79, 세모 0.6 */
  round: number;
};

export function lookAt(points: Pt[]): Look {
  const h = hull(points);
  if (h.length < 3) return { long: h.length === 2 ? dist(h[0], h[1]) : 0, short: 0, fill: 0, round: 0 };
  const [long, short] = snugBox(h);
  const a = area(h);
  const p = perimeter(h);
  return { long, short, fill: long * short > 0 ? a / (long * short) : 0, round: p > 0 ? (4 * Math.PI * a) / (p * p) : 0 };
}

/** 너무 작거나(콩알) 한 줄이면 아직 도형이 아니다 */
export const MIN_SIZE = 45;
const tooThin = (k: Look) => k.long < MIN_SIZE || k.short < k.long * 0.16;

/** 이 도형으로 봐 줄 수 있는지(세 도형의 범위가 서로 겹치게 넉넉히) */
export function looksLike(points: Pt[], kind: ShapeKind): boolean {
  const k = lookAt(points);
  if (tooThin(k)) return false;
  if (kind === "triangle") return k.fill <= 0.7;
  if (kind === "square") return k.fill >= 0.8 || (k.fill >= 0.66 && k.round <= 0.88);
  return k.round >= 0.76 && k.fill >= 0.62 && k.fill <= 0.92;
}

/** 무엇처럼 보이는지 한 가지(친구가 "동그라미 같다!" 하고 말할 때). 아직 도형이 아니면 null */
export function guessShape(points: Pt[]): ShapeKind | null {
  const k = lookAt(points);
  if (tooThin(k)) return null;
  if (k.fill <= 0.66) return "triangle";
  if (k.round >= 0.88 && k.fill < 0.9) return "circle";
  return "square";
}

export type Verdict = { ok: boolean; why: "good" | "small" | "other"; guess: ShapeKind | null };

/** 몇 번째로 그린 것부터는 무조건 그대로 받아 주는지 */
export const ACCEPT_AFTER = 2;

/**
 * 그린 것 보기. tries: 이 도형을 이번까지 몇 번 그렸는지(1부터).
 * 두 번째부터는 무엇이든 그 모양 그대로 인정한다(아주 조금만 그은 것만 빼고).
 */
export function judgeShape(strokes: Pt[][], kind: ShapeKind | "any", tries = 1): Verdict {
  const pts = strokes.flat();
  const guess = guessShape(pts);
  if (lookAt(pts).long < MIN_SIZE) return { ok: false, why: "small", guess };
  if (kind === "any" || tries >= ACCEPT_AFTER || looksLike(pts, kind)) return { ok: true, why: "good", guess };
  return { ok: false, why: "other", guess };
}

/** 톡톡 찍은 점은 선으로 잇는다: 점 하나짜리 획이 이어지면 한 획으로 */
export function joinDots(strokes: Pt[][]): Pt[][] {
  const out: Pt[][] = [];
  let dots: Pt[] | null = null;
  for (const s of strokes) {
    if (s.length === 1) {
      if (dots) dots.push(s[0]);
      else {
        dots = [s[0]];
        out.push(dots);
      }
    } else if (s.length > 1) {
      dots = null;
      out.push([...s]);
    }
  }
  return out;
}

/** 획들을 상자(x, y, 너비, 높이) 안에 비율 그대로 가운데로 옮긴다 */
export function fitTo(strokes: Pt[][], box: [number, number, number, number], stretch = false): Pt[][] {
  const pts = strokes.flat();
  if (!pts.length) return strokes;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const w = Math.max(1, Math.max(...xs) - x0);
  const h = Math.max(1, Math.max(...ys) - y0);
  const k = Math.min(box[2] / w, box[3] / h);
  // stretch: 비뚤어진 모양은 그대로 두고 가로·세로만 상자에 맞춘다(지붕이 집 위에 얹히게)
  const kx = stretch ? box[2] / w : k;
  const ky = stretch ? box[3] / h : k;
  const ox = box[0] + (box[2] - w * kx) / 2;
  const oy = box[1] + (box[3] - h * ky) / 2;
  return strokes.map((s) => s.map((p) => ({ x: ox + (p.x - x0) * kx, y: oy + (p.y - y0) * ky })));
}

/** SVG path 글자. close면 끝을 이어 색칠할 수 있게 */
export function toPath(points: Pt[], close = false): string {
  if (!points.length) return "";
  const f = (n: number) => Math.round(n * 10) / 10;
  if (points.length === 1) return `M${f(points[0].x)} ${f(points[0].y)}l0.1 0`;
  return points.map((p, i) => `${i ? "L" : "M"}${f(p.x)} ${f(p.y)}`).join("") + (close ? "Z" : "");
}

/* ---------- 따라 그리기 ---------- */

/** 꼭짓점들을 잇는 길을 step 간격의 점으로 나눈다. corners: 꼭짓점이 몇 번째 점인지 */
export function samplePath(corners: Pt[], step = 6): { pts: Pt[]; corners: number[] } {
  const pts: Pt[] = [corners[0]];
  const at = [0];
  for (let i = 1; i < corners.length; i++) {
    const a = corners[i - 1];
    const b = corners[i];
    const n = Math.max(1, Math.round(dist(a, b) / step));
    for (let k = 1; k <= n; k++) pts.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
    at.push(pts.length - 1);
  }
  return { pts, corners: at };
}

/** 위에서 시작해 시계 반대 방향으로 도는 동그라미의 꼭짓점들(끝은 처음 자리) */
export function circlePoints(cx: number, cy: number, r: number, n = 72): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = -Math.PI / 2 - (i / n) * Math.PI * 2;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  });
}

/**
 * 손가락이 from → to로 움직였을 때 길을 어디까지 따라왔는지.
 * 지금 자리(at)에서 바로 앞쪽만 본다: 건너뛰지 않지만, reach 안이면 삐뚤어도 따라간 것으로 친다.
 */
export function follow(pts: Pt[], at: number, from: Pt, to: Pt, reach = 46): number {
  const n = Math.max(1, Math.ceil(dist(from, to) / 8));
  let cur = at;
  for (let k = 0; k <= n; k++) {
    const p = { x: from.x + ((to.x - from.x) * k) / n, y: from.y + ((to.y - from.y) * k) / n };
    // 앞쪽 가까운 점들 가운데 손가락에 가장 가까운 곳까지
    let best = cur;
    let bd = dist(pts[cur], p);
    for (let j = cur + 1; j <= Math.min(pts.length - 1, cur + 9); j++) {
      const d = dist(pts[j], p);
      if (d < bd) {
        bd = d;
        best = j;
      }
    }
    if (bd <= reach) cur = best;
  }
  // 끝에 거의 다 왔으면 끝으로
  return pts.length - 1 - cur <= 3 ? pts.length - 1 : cur;
}
