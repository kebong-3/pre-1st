/**
 * 마을 놀이 소품(점수·보상 없이 그냥 재미): 놀이터(그네·미끄럼틀·트램펄린), 무지개 실로폰, 공, 낮잠 고양이, 분수 물쇼.
 * 자리와 몸짓(펫 자세)·공 굴리기 계산만 여기에(그리기와 분리, 테스트 가능).
 */

import { blocked, dist, GOAL, PLAY, type Vec2 } from "./village";

export type ActKind = "swing" | "slide" | "bounce";
export type Act = { kind: ActKind; start: number; dur: number; exit: Vec2 };
export type Pose = { x: number; y: number; z: number; ry: number; rx: number };

export const ACT_MS: Record<ActKind, number> = { swing: 4800, slide: 3200, bounce: 3400 };

/** 펫이 걸어가서 설 자리 */
export const PLAY_STAND: Record<ActKind, Vec2> = {
  swing: [PLAY.swing[0], PLAY.swing[1] + 1.5],
  slide: [PLAY.slide[0], PLAY.slide[1] + 2.4],
  bounce: [PLAY.trampoline[0] - 0.4, PLAY.trampoline[1] + 1.7],
};

export const PLAY_LINE: Record<ActKind, string> = {
  swing: "슝, 슝! 그네 타니까 바람이 시원해!",
  slide: "미끄럼틀 슈우웅! 한 번 더 탈까?",
  bounce: "퐁! 퐁! 하늘까지 닿겠다!",
};

const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** 그네 흔들림 각도(그네 의자도 같이 쓴다) */
export function swingAngle(t: number) {
  const env = Math.min(1, t / 0.18, (1 - t) / 0.15);
  return Math.sin(t * Math.PI * 7) * 0.62 * Math.max(0, env);
}
export const SWING_PIVOT_Y = 2.6;
export const SWING_LEN = 2.05;

/** t: 0~1 사이 몸짓에서 펫 자세 */
export function actPose(kind: ActKind, t: number): Pose {
  const k = Math.max(0, Math.min(1, t));
  if (kind === "swing") {
    const [sx, sz] = PLAY.swing;
    const a = swingAngle(k);
    return { x: sx, y: SWING_PIVOT_Y - SWING_LEN * Math.cos(a) + 0.15, z: sz + SWING_LEN * Math.sin(a), ry: 0, rx: -a * 0.6 };
  }
  if (kind === "bounce") {
    const [bx, bz] = PLAY.trampoline;
    const hops = 5;
    const h = Math.abs(Math.sin(k * Math.PI * hops));
    const last = k > (hops - 1) / hops;
    // 마지막 한 번은 데굴 공중제비
    const flip = last ? ease((k - (hops - 1) / hops) * hops) * Math.PI * 2 : 0;
    return { x: bx, y: 0.5 + h * (last ? 2.2 : 1.5), z: bz, ry: 0, rx: flip };
  }
  // 미끄럼틀: 뒤로 돌아가서 → 사다리 오르고 → 슈웅 → 깡총
  const [lx, lz] = PLAY.slide;
  const bottom: Vec2 = [lx, lz + 2.4];
  const back: Vec2 = [lx, lz - 1.6];
  const top: Vec2 = [lx, lz - 1.05];
  if (k < 0.3) {
    const u = ease(k / 0.3);
    // 미끄럼틀 옆으로 돌아간다
    const side = Math.sin(u * Math.PI) * 1.3;
    return { x: bottom[0] + side, y: 0, z: lerp(bottom[1], back[1], u), ry: Math.PI, rx: 0 };
  }
  if (k < 0.5) {
    const u = ease((k - 0.3) / 0.2);
    return { x: back[0], y: u * 1.75, z: lerp(back[1], top[1], u), ry: Math.PI, rx: 0 };
  }
  if (k < 0.85) {
    const u = (k - 0.5) / 0.35;
    const uu = u * u;
    return { x: top[0], y: lerp(1.75, 0.25, uu), z: lerp(top[1], lz + 1.85, uu), ry: 0, rx: 0.35 };
  }
  const u = (k - 0.85) / 0.15;
  return { x: bottom[0], y: Math.sin(u * Math.PI) * 0.5, z: lerp(lz + 1.85, bottom[1], u), ry: 0, rx: 0 };
}

/* ---------- 무지개 실로폰 ---------- */

export const XYLO_COLORS = ["#FF6B6B", "#FFA94D", "#FFE066", "#8CE99A", "#74C0FC", "#5C7CFA", "#B197FC", "#FF8FB1"];
export const XYLO_NAMES = ["도", "레", "미", "파", "솔", "라", "시", "도"];
export const XYLO_COLOR_NAMES = ["빨강", "주황", "노랑", "초록", "파랑", "남색", "보라", "분홍"];
export const XYLO_SONG_LINE = "도레미파솔라시도! 무지개 노래 완성!";

/** 실로폰 판 자리(x, z)와 길이 */
export function xyloBars(): { pos: Vec2; len: number }[] {
  return XYLO_COLORS.map((_, i) => ({ pos: [PLAY.xylo[0] - 1.75 + i * 0.5, PLAY.xylo[1]] as Vec2, len: 1.6 - i * 0.08 }));
}

/** 이 자리 위에 있는 실로폰 판(없으면 -1) */
export function xyloBarAt(p: Vec2): number {
  const bars = xyloBars();
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (Math.abs(p[0] - b.pos[0]) < 0.24 && Math.abs(p[1] - b.pos[1]) < b.len / 2) return i;
  }
  return -1;
}

/** 지금까지 친 순서 끝이 도레미파솔라시도이면 true */
export function songDone(history: number[]): boolean {
  const n = XYLO_COLORS.length;
  if (history.length < n) return false;
  const tail = history.slice(-n);
  return tail.every((v, i) => v === i);
}

/* ---------- 공 ---------- */

export type Ball = { pos: Vec2; vel: Vec2 };
export const BALL_R = 0.38;

/** 한 프레임 굴리기: 마찰로 느려지고, 막힌 곳(물·건물·나무)에 부딪히면 튕긴다 */
export function stepBall(b: Ball, dt: number): Ball {
  let [vx, vz] = b.vel;
  const [x, z] = b.pos;
  const nx = x + vx * dt;
  const nz = z + vz * dt;
  let pos: Vec2 = [nx, nz];
  if (blocked(nx, nz)) {
    const bx = blocked(nx, z);
    const bz = blocked(x, nz);
    if (bx || !bz) vx = -vx * 0.7;
    if (bz || !bx) vz = -vz * 0.7;
    pos = [x, z];
  }
  const f = Math.exp(-1.3 * dt);
  vx *= f;
  vz *= f;
  if (Math.hypot(vx, vz) < 0.05) {
    vx = 0;
    vz = 0;
  }
  return { pos, vel: [vx, vz] };
}

/** 펫이 공을 찬다(from: 펫 자리) */
export function kickBall(b: Ball, from: Vec2, power = 7): Ball {
  const d = dist(b.pos, from) || 1;
  return { pos: b.pos, vel: [((b.pos[0] - from[0]) / d) * power, ((b.pos[1] - from[1]) / d) * power] };
}

/* ---------- 공 골대 ---------- */

/** 골대 안(골라인을 넘어 그물 쪽)에 공이 들어갔는지 */
export function inGoal(p: Vec2): boolean {
  const [gx, gz] = GOAL.pos;
  return p[0] > gx + 0.1 && p[0] < gx + GOAL.depth && Math.abs(p[1] - gz) < GOAL.w / 2;
}

/** 골대 안쪽 겨냥점 */
export const GOAL_AIM: Vec2 = [GOAL.pos[0] + GOAL.depth * 0.55, GOAL.pos[1]];
/** 이만큼 가까우면 골대 쪽으로 차 준다(도움 차기) */
export const AIM_RANGE = 14;

/**
 * 공을 톡 했을 때: 펫이 설 자리와 찰 방향.
 * 골대가 가까우면 공 뒤(골대 반대편)에 서서 골대로, 멀면 펫 쪽에서 반대로.
 */
export function kickPlan(ballPos: Vec2, petPos: Vec2): { stand: Vec2; dir: Vec2; power: number } {
  const g = dist(ballPos, GOAL_AIM);
  if (g < AIM_RANGE && g > 0.01 && ballPos[0] < GOAL.pos[0]) {
    const dir: Vec2 = [(GOAL_AIM[0] - ballPos[0]) / g, (GOAL_AIM[1] - ballPos[1]) / g];
    // 마찰 exp(-1.3t)로 v0/1.3만큼 굴러간다: 골대 안까지 닿을 만큼
    const power = Math.max(4.5, Math.min(12, 1.3 * (g + 1.2)));
    return { stand: [ballPos[0] - dir[0] * 1.1, ballPos[1] - dir[1] * 1.1], dir, power };
  }
  const d = dist(ballPos, petPos) || 1;
  const dir: Vec2 = [(ballPos[0] - petPos[0]) / d, (ballPos[1] - petPos[1]) / d];
  return { stand: [ballPos[0] - dir[0] * 1.1, ballPos[1] - dir[1] * 1.1], dir, power: 7.5 };
}

export function kickToward(b: Ball, dir: Vec2, power: number): Ball {
  return { pos: b.pos, vel: [dir[0] * power, dir[1] * power] };
}

export const GOAL_LINES = ["골인! 공이 그물에 쏙 들어갔어!", "골인! 우와, 멋진 슛이야!", "골인! 한 번 더 차 볼까?"];
