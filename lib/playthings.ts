/**
 * 마을 놀이 소품(점수·보상 없이 그냥 재미): 놀이터(그네·미끄럼틀·트램펄린·시소·뺑뺑이), 음악 언덕 무지개 실로폰, 운동장 공, 낮잠 고양이, 분수 물쇼.
 * 자리와 몸짓(펫 자세)·공 굴리기 계산만 여기에(그리기와 분리, 테스트 가능).
 */

import { blocked, dist, DREAM, DREAM_PLAY, GOAL, off, PLAY, type Vec2 } from "./village";

export type ActKind = "swing" | "slide" | "bounce" | "tree" | "bigswing" | "sand" | "seesaw" | "spin";
/** 아이가 단추를 눌러 움직이는 탈것(끝은 "그만" 또는 한참 가만히 있으면) */
export const RIDES = ["swing", "seesaw", "spin"] as const;
export type RideKind = (typeof RIDES)[number];
export const isRide = (k: ActKind): k is RideKind => (RIDES as readonly string[]).includes(k);
export type Act = { kind: ActKind; start: number; dur: number; exit: Vec2 };
export type Pose = { x: number; y: number; z: number; ry: number; rx: number };

export const ACT_MS: Record<ActKind, number> = { swing: 4800, slide: 3200, bounce: 3400, tree: 6200, bigswing: 5600, sand: 1800, seesaw: 600000, spin: 600000 };
/** 탈것은 "그만"을 누를 때까지(아주 길게) */
export const RIDE_MS = 600000;

/** 펫이 걸어가서 설 자리 */
export const PLAY_STAND: Record<ActKind, Vec2> = {
  swing: [PLAY.swing[0], PLAY.swing[1] + 1.5],
  slide: [PLAY.slide[0], PLAY.slide[1] + 2.4],
  bounce: [PLAY.trampoline[0] - 0.4, PLAY.trampoline[1] + 1.7],
  tree: off(DREAM.pos, 0, 2),
  bigswing: [DREAM_PLAY.swing[0], DREAM_PLAY.swing[1] - 1.6],
  sand: [DREAM_PLAY.sand[0] - 1.7, DREAM_PLAY.sand[1] - 0.4],
  seesaw: [PLAY.seesaw[0] - 1.9, PLAY.seesaw[1] + 1.3],
  spin: [PLAY.spin[0] + 0.2, PLAY.spin[1] + 2.1],
};

export const PLAY_LINE: Record<ActKind, string> = {
  swing: "슝, 슝! 그네 타니까 바람이 시원해!",
  slide: "미끄럼틀 슈우웅! 한 번 더 탈까?",
  bounce: "퐁! 퐁! 하늘까지 닿겠다!",
  tree: "나무집에서 무지개 미끄럼틀 타고 빙글빙글 슈우웅!",
  bigswing: "높이높이! 구름까지 닿을 것 같아!",
  sand: "영차영차, 모래를 톡톡 다지자!",
  seesaw: "쿵덕쿵덕! 친구랑 시소 타자!",
  spin: "빙글빙글 뺑뺑이 출발!",
};

/* ---------- 꿈 숲 섬: 나무집 + 무지개 굴 미끄럼틀 ---------- */

/** 나무집 발판 높이, 사다리 자리(둥치 서쪽), 미끄럼틀 길(발판 → 빙글 → 땅) */
export const TREE_DECK_Y = 2.7;
export const TREE_LADDER: Vec2 = [DREAM_PLAY.tree[0] - 1.35, DREAM_PLAY.tree[1]];
export const DREAM_SLIDE: [number, number, number][] = [
  [DREAM_PLAY.tree[0], TREE_DECK_Y, DREAM_PLAY.tree[1] + 1.4],
  [DREAM_PLAY.tree[0] + 0.9, 2.2, DREAM_PLAY.tree[1] + 2.5],
  [DREAM_PLAY.tree[0] + 0.3, 1.55, DREAM_PLAY.tree[1] + 3.6],
  [DREAM_PLAY.tree[0] - 0.9, 0.95, DREAM_PLAY.tree[1] + 3.9],
  [DREAM_PLAY.tree[0] - 1.9, 0.5, DREAM_PLAY.tree[1] + 4.3],
  [DREAM_PLAY.tree[0] - 2.3, 0.3, DREAM_PLAY.tree[1] + 4.6],
];

/** 꺾은선 위 u(0~1) 자리 */
function along(pts: [number, number, number][], u: number): [number, number, number] {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]));
  let d = Math.max(0, Math.min(1, u)) * seg.reduce((a, b) => a + b, 0);
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const t = seg[i] ? Math.min(1, d / seg[i]) : 0;
      const a = pts[i];
      const b = pts[i + 1];
      return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    }
    d -= seg[i];
  }
  return pts[pts.length - 1];
}

/** 모래성: 톡 할 때마다 한 층(3층이면 깃발 꽂고 완성, 다음엔 새로) */
export const SAND_LEVELS = 3;
export const nextSand = (level: number) => (level >= SAND_LEVELS ? 1 : level + 1);
export const SAND_LINES = ["모래를 톡톡! 1층 완성!", "영차! 2층도 올렸어!", "깃발 꽂고 모래성 완성! 우와, 멋지다!"];

const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** 그네 흔들림 각도(그네 의자도 같이 쓴다) */
export function swingAngle(t: number) {
  const env = Math.min(1, t / 0.18, (1 - t) / 0.15);
  return Math.sin(t * Math.PI * 7) * 0.62 * Math.max(0, env);
}
export const SWING_PIVOT_Y = 2.6;
export const SWING_LEN = 2.05;
/** 꿈 숲 큰 그네(더 높이) */
export const BIG_SWING_PIVOT_Y = 3.3;
export const BIG_SWING_LEN = 2.7;

/** 그네 각도 a일 때 펫 자세(아이가 미는 그네) */
export function swingPoseAt(a: number): Pose {
  const [sx, sz] = PLAY.swing;
  return { x: sx, y: SWING_PIVOT_Y - SWING_LEN * Math.cos(a) + 0.15, z: sz + SWING_LEN * Math.sin(a), ry: 0, rx: -a * 0.6 };
}

/** 시소: 받침 높이·판 반 길이. tilt > 0 이면 펫(서쪽) 쪽이 내려간다 */
export const SEESAW_PIVOT_Y = 0.6;
export const SEESAW_HALF = 1.7;
export function seesawPoseAt(tilt: number): Pose {
  const [cx, cz] = PLAY.seesaw;
  const r = SEESAW_HALF - 0.2;
  return { x: cx - Math.cos(tilt) * r, y: SEESAW_PIVOT_Y - Math.sin(tilt) * r + 0.12, z: cz, ry: Math.PI / 2, rx: 0 };
}
/** 시소 반대편 친구 자리 */
export function seesawFriendAt(tilt: number): [number, number, number] {
  const [cx, cz] = PLAY.seesaw;
  const r = SEESAW_HALF - 0.2;
  return [cx + Math.cos(tilt) * r, SEESAW_PIVOT_Y + Math.sin(tilt) * r + 0.12, cz];
}

/** 뺑뺑이: 판 반지름, 펫이 앉는 자리 반지름 */
export const SPIN_R = 1.25;
export function spinPoseAt(angle: number): Pose {
  const [cx, cz] = PLAY.spin;
  const r = 0.8;
  // 펫은 바깥을 보고 앉는다(빙글 도는 게 잘 보이게)
  return { x: cx + Math.cos(angle) * r, y: 0.42, z: cz + Math.sin(angle) * r, ry: Math.atan2(Math.cos(angle), Math.sin(angle)), rx: 0 };
}

/** t: 0~1 사이 몸짓에서 펫 자세 */
export function actPose(kind: ActKind, t: number): Pose {
  const k = Math.max(0, Math.min(1, t));
  if (kind === "seesaw") return seesawPoseAt(0);
  if (kind === "spin") return spinPoseAt(0);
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
  if (kind === "bigswing") {
    const [sx, sz] = DREAM_PLAY.swing;
    const a = swingAngle(k) * 1.25;
    return { x: sx, y: BIG_SWING_PIVOT_Y - BIG_SWING_LEN * Math.cos(a) + 0.15, z: sz + BIG_SWING_LEN * Math.sin(a), ry: 0, rx: -a * 0.6 };
  }
  if (kind === "sand") {
    const [sx, sz] = PLAY_STAND.sand;
    // 쪼그려 톡톡(작게 세 번 콩콩)
    return { x: sx, y: Math.abs(Math.sin(k * Math.PI * 3)) * 0.25, z: sz, ry: Math.atan2(DREAM_PLAY.sand[0] - sx, DREAM_PLAY.sand[1] - sz), rx: Math.sin(k * Math.PI * 6) * 0.12 };
  }
  if (kind === "tree") {
    const stand = PLAY_STAND.tree;
    const [lx, lz] = TREE_LADDER;
    const top = DREAM_SLIDE[0];
    if (k < 0.16) {
      const u = ease(k / 0.16);
      return { x: lerp(stand[0], lx, u), y: Math.abs(Math.sin(u * Math.PI * 4)) * 0.12, z: lerp(stand[1], lz, u), ry: Math.atan2(lx - stand[0], lz - stand[1]), rx: 0 };
    }
    if (k < 0.36) {
      const u = ease((k - 0.16) / 0.2);
      return { x: lx + u * 0.35, y: u * TREE_DECK_Y, z: lz, ry: Math.PI / 2, rx: 0 };
    }
    if (k < 0.5) {
      // 발판 위를 빙 돌아 미끄럼틀 입구로(잠깐 바다 구경)
      const u = ease((k - 0.36) / 0.14);
      const [cx, cz] = DREAM_PLAY.tree;
      const a = lerp(Math.PI, Math.PI / 2, u);
      const r = lerp(1.0, top[2] - cz, u);
      return { x: cx + Math.cos(a) * r, y: TREE_DECK_Y + Math.abs(Math.sin(u * Math.PI * 2)) * 0.1, z: cz + Math.sin(a) * r, ry: Math.atan2(Math.sin(a), -Math.cos(a)), rx: 0 };
    }
    if (k < 0.88) {
      const u = (k - 0.5) / 0.38;
      const p = along(DREAM_SLIDE, u * u * (2 - u) * 0.98 + u * 0.02);
      const q = along(DREAM_SLIDE, Math.min(1, u + 0.04));
      return { x: p[0], y: p[1] + 0.05, z: p[2], ry: Math.atan2(q[0] - p[0], q[2] - p[2]), rx: 0.3 };
    }
    const u = (k - 0.88) / 0.12;
    const end = DREAM_SLIDE[DREAM_SLIDE.length - 1];
    return { x: lerp(end[0], stand[0], u), y: end[1] * (1 - u) + Math.sin(u * Math.PI) * 0.5, z: lerp(end[2], stand[1], u), ry: 0, rx: 0 };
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

/** 음악 언덕 커다란 실로폰: 판 간격·너비(펫이 밟고 걸어 다니는 길) */
export const XYLO_GAP = 1.0;
export const XYLO_W = 0.86;
/** 실로폰 판 자리(x, z)와 길이 */
export function xyloBars(): { pos: Vec2; len: number }[] {
  return XYLO_COLORS.map((_, i) => ({ pos: [PLAY.xylo[0] - XYLO_GAP * 3.5 + i * XYLO_GAP, PLAY.xylo[1]] as Vec2, len: 2.8 - i * 0.1 }));
}

/** 이 자리 위에 있는 실로폰 판(없으면 -1) */
export function xyloBarAt(p: Vec2): number {
  const bars = xyloBars();
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (Math.abs(p[0] - b.pos[0]) < XYLO_W / 2 && Math.abs(p[1] - b.pos[1]) < b.len / 2) return i;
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
export function kickPlan(ballPos: Vec2, petPos: Vec2, wobble = 0): { stand: Vec2; dir: Vec2; power: number } {
  const g = dist(ballPos, GOAL_AIM);
  if (g < AIM_RANGE && g > 0.01 && ballPos[0] < GOAL.pos[0]) {
    // wobble(라디안)만큼 살짝 빗나가게 찰 수도 있다(빗나가면 공이 굴러 돌아온다)
    const a = Math.atan2(GOAL_AIM[1] - ballPos[1], GOAL_AIM[0] - ballPos[0]) + wobble;
    const dir: Vec2 = [Math.cos(a), Math.sin(a)];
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
