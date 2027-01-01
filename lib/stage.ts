/**
 * 걸어 다니는 3D 공간(건물 안·놀이공원·새 세계)의 공통 규칙. 그리기는 components/stage.
 * 데이터(Stage)만 바꾸면 새 공간이 된다: 벽·가구·발판·탈것·물건 나르기.
 * 떨어져도 다치지 않고, 어디서든 다시 걸을 수 있다(실패·시간 제한 없음).
 */
import type { BgmTrack } from "./bgm";
import type { CastId } from "./cast";
import type { InsideId } from "./inside";
import type { LabId } from "./labs";
import type { LifeId } from "./life";
import type { PetColor } from "./pet";
import type { Sfx } from "./sfx";
import type { Species } from "./species";

/** 모양 하나: [모양, x, y, z, 너비, 높이, 깊이, 색, rx?, ry?, rz?]. 색 앞에 *가 붙으면 스스로 빛난다 */
export type Shape = "b" | "c" | "s" | "k" | "t" | "h";
export type Part = [Shape, number, number, number, number, number, number, string, number?, number?, number?];
export type P3 = [number, number, number];

export type Solid = {
  x: number;
  z: number;
  /** 반 너비·반 깊이(둥글면 r) */
  hw?: number;
  hd?: number;
  r?: number;
  y0?: number;
  top: number;
  /** 밟으면 튕기는 힘 */
  bounce?: number;
  /** 비탈: 이쪽(축) 끝이 높다. low는 낮은 쪽 높이 */
  ramp?: { dir: "x+" | "x-" | "z+" | "z-"; low: number };
  /** 왔다 갔다 움직이는 발판 */
  move?: { dx?: number; dy?: number; dz?: number; period: number; phase?: number };
  /** 도는 발판(초당 라디안) */
  spin?: number;
  parts?: Part[];
};

export type Ride = {
  path: P3[];
  /** 초 */
  dur: number;
  vehicle?: Part[];
  /** 타는 동안 빙글 도는지 */
  twirl?: boolean;
  /** 뒤따라가는 카메라 */
  chase?: boolean;
  /** 타는 동안 제자리의 것은 감춘다(그것을 타고 가는 것이므로) */
  gone?: boolean;
  /** 내릴 때 튀어 오르는 힘 */
  pop?: number;
};

export type Act =
  | { t: "say" }
  | { t: "go"; href: string }
  | { t: "sit"; at: P3; ry?: number; sleep?: boolean }
  | { t: "ride"; ride: Ride }
  | { t: "launch"; v: P3 }
  | { t: "swing" }
  /** 계단: 다른 층으로(학교) */
  | { t: "floor"; to: 1 | 2 | 3 }
  | { t: "lamp" };

export type Thing = {
  id: string;
  label: string;
  emoji: string;
  x: number;
  z: number;
  y?: number;
  ry?: number;
  parts: Part[];
  /** 부딪히는 크기(없으면 지나감) */
  solid?: { hw: number; hd: number; top: number };
  /** 만지러 설 자리(없으면 앞) */
  stand?: [number, number];
  act: Act;
  line: string;
  sfx: Sfx;
  /** 만지면 팡 튀어나오는 그림 */
  burst?: string;
  /** 이름표를 늘 띄울지 */
  tag?: boolean;
  /** 만질 수 있는 거리 */
  reach?: number;
};

export type Npc = {
  who: CastId | "pet";
  x: number;
  z: number;
  y?: number;
  ry?: number;
  lines: string[];
  id?: string;
  /** 말을 삼켜 둥둥 뜬 높이(그림만 뜨고, 만지는 자리는 줄이 닿는 땅) */
  float?: number;
  /** 할 일을 이만큼 하면 뿌우웅 날아다니다 내려앉는다(없으면 계속 떠 있다) */
  land?: number;
  /** 귀가 산책 나간 이: 할 일을 이만큼 하면 돌아온다(크면 이번 교시 내내 없다) */
  bare?: number;
};
export type Pick = {
  id: string;
  emoji: string;
  x: number;
  y: number;
  z: number;
  /** 그림 대신 진짜 친구가 서 있다(y는 발밑보다 0.6 위) */
  who?: { species: Species; color: PetColor };
  /** 나르기(carry): 이 물건의 주인 자리(물건 id 또는 npc:번호)와 이름 */
  to?: string;
  toName?: string;
  /** 줍거나 만났을 때 하는 말 / 건네주었을 때 하는 말 */
  say?: string;
  thanks?: string;
};
/** 차례대로 하는 일: 그곳에 가서 만진다 */
export type Step = {
  to: string;
  emoji: string;
  tip: string;
  who: CastId | "pet";
  text: string;
  /** 이 자리에 닿으면 열리는 손놀이(끝나거나 나오면 그 자리에서 이어진다) */
  play?: LifeId | LabId;
};
/**
 * 이야기마다 노는 법이 다르다.
 * collect 모아서 가져다주기 · line 친구를 만나 한 줄로 데려가기 · chase 도망가는 것 잡기 · carry 하나씩 주인에게 · steps 차례대로 하기
 */
export type QuestKind = "collect" | "line" | "chase" | "carry" | "steps";
export type Quest = {
  kind?: QuestKind;
  steps?: Step[];
  /** 무엇을 모으는지 */
  name: string;
  emoji: string;
  ask: string;
  /** 다 모은 뒤 가져다줄 곳: 물건 id 또는 인물 id */
  to: string;
  toName: string;
  /** 다 모은 뒤 단추에 적을 말(없으면 "가져다주기") */
  go?: string;
  items: Pick[];
  done: { who: CastId | "pet"; text: string }[];
};
/** 이름 있는 구역(교실·복도). 먼저 맞는 것이 이긴다 */
export type Zone = { name: string; emoji: string; x0: number; x1: number; z0: number; z1: number; /** 문 위 간판(복도에서만 보인다) */ sign?: P3 };
/** 두 자리를 오가는 이름 없는 친구 */
export type Kid = { species: Species; color: PetColor; from: [number, number]; to: [number, number]; pace: number };
export type Floor = { x: number; z: number; w: number; d: number; kind: "wood" | "tile" | "carpet" | "grass" | "plain" | "road"; color: string; y?: number };
export type Pitch = { x: number; z: number; hw: number; hd: number; goalW: number; keeper: CastId };
export type Pit = { x: number; z: number; hw: number; hd: number; n: number };

export type Stage = {
  id: string;
  name: string;
  emoji: string;
  mode: "room" | "park" | "sea" | "moon";
  hw: number;
  hd: number;
  round?: boolean;
  start: [number, number];
  gravity?: number;
  jump?: number;
  hello: { who: CastId | "pet"; text: string };
  floors: Floor[];
  /** 움직이지 않는 배경(한 덩어리로 그린다) */
  decor: Part[];
  solids: Solid[];
  things: Thing[];
  npcs: Npc[];
  quest: Quest;
  pitch?: Pitch;
  pit?: Pit;
  /** 버스처럼 바깥 풍경이 흘러가는지 */
  drive?: boolean;
  /** 물속: 공중에서도 폴짝폴짝 헤엄친다 */
  swim?: boolean;
  /** 내가 둥둥 떴다: 가볍게 떨어지고, 공중에서도 "둥실" 떠오른다 */
  air?: boolean;
  /** 내 펫의 귀가 산책 나간 무대: 할 일을 이만큼 하면 돌아온다 */
  bare?: number;
  /** 카메라가 동쪽(+x)을 바라본다(축구장) */
  east?: boolean;
  /** 도는 관람차: 칸들이 매달려 돈다 */
  wheel?: { x: number; y: number; z: number; r: number };
  /** 새 나라 이야기: 들어올 때 하는 말들 */
  intro?: { who: CastId | "pet"; text: string }[];
  /** 찻길: 빨간불에는 기다리고, 초록불이 켜지면 건넌다(건너는 동안은 늘 초록불) */
  light?: { z: number; hd: number };
  /** 처음 별 가로등이 서는 자리 */
  posts?: [number, number][];
  bgm?: BgmTrack;
  /** 밖으로 나가는 문이 없는 층 */
  noExit?: boolean;
  /** 물건을 눌러 다른 활동으로 갔다가 돌아올 건물 */
  home?: InsideId;
  zones?: Zone[];
  kids?: Kid[];
};

/* ---------- 모양 옮기기 ---------- */

/** 부품들을 통째로 옮기고 돌린다(놓을 자리로) */
export function put(parts: Part[], x: number, y: number, z: number, ry = 0, k = 1): Part[] {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return parts.map(([sh, px, py, pz, w, h, d, col, rx = 0, r = 0, rz = 0]) => [sh, x + (px * c + pz * s) * k, y + py * k, z + (-px * s + pz * c) * k, w * k, h * k, d * k, col, rx, r + ry, rz]);
}

/** 길(점들)을 부드럽게 잇는 자리. u는 0~1 */
export function pathAt(path: P3[], u: number): P3 {
  const n = path.length - 1;
  const f = Math.max(0, Math.min(0.99999, u)) * n;
  const i = Math.floor(f);
  const t = f - i;
  const at = (k: number) => path[Math.max(0, Math.min(n, k))];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)) as P3;
}

/* ---------- 걷기·점프 ---------- */

export const SPEED = 5.6;
export const RADIUS = 0.42;
export const STEP = 0.5;
export const GRAVITY = 20;
export const JUMP = 8.2;
/** 배 속 풍선으로 떠 있을 때 */
export const AIR_GRAVITY = 4.2;
export const AIR_JUMP = 4.4;

export type Body = { x: number; y: number; z: number; vy: number; /** 날려 온 속도 */ fx: number; fz: number; ground: boolean; ry: number; moving: boolean };
export const startBody = (st: Stage): Body => ({ x: st.start[0], y: 0, z: st.start[1], vy: 0, fx: 0, fz: 0, ground: true, ry: Math.PI, moving: false });

/** 지금 이 순간 발판이 있는 자리 */
export function solidAt(s: Solid, t: number): { x: number; z: number; dy: number } {
  if (!s.move) return { x: s.x, z: s.z, dy: 0 };
  const k = (1 - Math.cos((t / s.move.period) * Math.PI * 2 + (s.move.phase ?? 0))) / 2;
  return { x: s.x + (s.move.dx ?? 0) * k, z: s.z + (s.move.dz ?? 0) * k, dy: (s.move.dy ?? 0) * k };
}

function inside(s: Solid, x: number, z: number, t: number, pad: number): boolean {
  const c = solidAt(s, t);
  if (s.r !== undefined) return Math.hypot(x - c.x, z - c.z) < s.r + pad;
  return Math.abs(x - c.x) < s.hw! + pad && Math.abs(z - c.z) < s.hd! + pad;
}

export function topOf(s: Solid, x: number, z: number, t: number): number {
  const { dy } = solidAt(s, t);
  if (!s.ramp) return s.top + dy;
  const { dir, low } = s.ramp;
  const k = dir[0] === "x" ? (x - s.x) / s.hw! : (z - s.z) / s.hd!;
  const u = Math.max(0, Math.min(1, ((dir[1] === "+" ? k : -k) + 1) / 2));
  return low + (s.top - low) * u;
}

/** 발밑 높이와 그 발판 */
export function floorUnder(solids: Solid[], x: number, z: number, y: number, t: number): { y: number; s: Solid | null } {
  let best = 0;
  let hit: Solid | null = null;
  for (const s of solids) {
    if (!inside(s, x, z, t, 0.12)) continue;
    const top = topOf(s, x, z, t);
    if (top <= y + STEP && top > best - 1e-6) {
      best = top;
      hit = s;
    }
  }
  return { y: best, s: hit };
}

export function wallAt(solids: Solid[], x: number, z: number, y: number, t: number): boolean {
  return solids.some((s) => (s.y0 ?? 0) + solidAt(s, t).dy < y + 1.1 && inside(s, x, z, t, RADIUS) && topOf(s, x, z, t) > y + STEP);
}

export function inBounds(st: Stage, x: number, z: number): boolean {
  return st.round ? Math.hypot(x / st.hw, z / st.hd) < 1 - RADIUS / st.hw : Math.abs(x) < st.hw - RADIUS && Math.abs(z) < st.hd - RADIUS;
}

export type Input = { x: number; z: number; jump: boolean };
export type BodyEvent = "jump" | "bounce" | "land";

/** 한 걸음. dt는 0.034초 이하로 나눠 부른다 */
export function moveBody(b: Body, st: Stage, solids: Solid[], input: Input, dt: number, t: number): BodyEvent | null {
  const len = Math.hypot(input.x, input.z);
  const k = len > 1 ? 1 / len : 1;
  let ev: BodyEvent | null = null;
  const under = floorUnder(solids, b.x, b.z, b.y, t).s;
  // 움직이는·도는 발판은 위에 선 펫을 함께 데려간다
  if (b.ground && under?.move) {
    const a = solidAt(under, t - dt);
    const c = solidAt(under, t);
    b.x += c.x - a.x;
    b.z += c.z - a.z;
    b.y += c.dy - a.dy;
  }
  if (b.ground && under?.spin) {
    const a = under.spin * dt;
    const dx = b.x - under.x;
    const dz = b.z - under.z;
    b.x = under.x + dx * Math.cos(a) + dz * Math.sin(a);
    b.z = under.z - dx * Math.sin(a) + dz * Math.cos(a);
    b.ry += a;
  }
  const mx = (input.x * k * SPEED + b.fx) * dt;
  const mz = (input.z * k * SPEED + b.fz) * dt;
  // 이미 벽 속이면(발판에 끼면) 나갈 수 있게 막지 않는다
  const stuck = wallAt(solids, b.x, b.z, b.y, t);
  if (inBounds(st, b.x + mx, b.z) && (stuck || !wallAt(solids, b.x + mx, b.z, b.y, t))) b.x += mx;
  else b.fx = 0;
  if (inBounds(st, b.x, b.z + mz) && (stuck || !wallAt(solids, b.x, b.z + mz, b.y, t))) b.z += mz;
  else b.fz = 0;
  b.moving = len > 0.12;
  if (b.moving) {
    const want = Math.atan2(input.x, input.z);
    b.ry += Math.atan2(Math.sin(want - b.ry), Math.cos(want - b.ry)) * Math.min(1, dt * 14);
  }
  if (input.jump && (b.ground || ((st.swim || st.air) && b.y < 9))) {
    b.vy = st.jump ?? (st.air ? AIR_JUMP : JUMP);
    b.ground = false;
    ev = "jump";
  }
  const f = floorUnder(solids, b.x, b.z, b.y, t);
  if (b.ground) {
    if (b.y - f.y > STEP) b.ground = false;
    else b.y = f.y;
  }
  if (!b.ground) {
    b.vy -= (st.gravity ?? (st.air ? AIR_GRAVITY : GRAVITY)) * dt;
    b.y += b.vy * dt;
    if (b.vy <= 0 && b.y <= f.y) {
      b.y = f.y;
      b.fx = 0;
      b.fz = 0;
      b.vy = 0;
      b.ground = true;
      ev = "land";
    }
  }
  if (b.ground && f.s?.bounce && b.y > 0.05) {
    b.vy = f.s.bounce;
    b.ground = false;
    ev = "bounce";
  }
  return ev;
}

/** 가구·문짝 등 만질 수 있는 물건의 몸통까지 합친 부딪힘 목록 */
export function allSolids(st: Stage): Solid[] {
  return [
    ...st.solids,
    ...st.things.filter((g) => g.solid).map((g): Solid => ({ x: g.x, z: g.z, hw: g.solid!.hw, hd: g.solid!.hd, y0: g.y ?? 0, top: (g.y ?? 0) + g.solid!.top })),
    ...st.npcs.map((n): Solid => ({ x: n.x, z: n.z, r: 0.45, y0: n.y ?? 0, top: (n.y ?? 0) + 1.6 })),
  ];
}

/** 물건 앞에 서는 자리 */
export function standOf(g: Thing): [number, number] {
  if (g.stand) return g.stand;
  const d = (g.solid?.hd ?? 0.3) + 0.75;
  return [g.x, g.z + d];
}
export const reachOf = (g: Thing) => g.reach ?? 1.6;

/* ---------- 길찾기(땅에서) ---------- */

const CELL = 0.5;
/** 톡 한 곳까지 땅으로 걷는 길. 못 가면 가장 가까운 곳까지 */
export function route(st: Stage, solids: Solid[], from: [number, number], to: [number, number], y = 0): [number, number][] {
  const nx = Math.ceil((st.hw * 2) / CELL) + 1;
  const nz = Math.ceil((st.hd * 2) / CELL) + 1;
  const ix = (x: number) => Math.max(0, Math.min(nx - 1, Math.round((x + st.hw) / CELL)));
  const iz = (z: number) => Math.max(0, Math.min(nz - 1, Math.round((z + st.hd) / CELL)));
  const px = (i: number): [number, number] => [(i % nx) * CELL - st.hw, Math.floor(i / nx) * CELL - st.hd];
  const still = solids.filter((s) => !s.move);
  const free = (i: number) => {
    const [x, z] = px(i);
    return inBounds(st, x, z) && !wallAt(still, x, z, y, 0);
  };
  const start = ix(from[0]) + iz(from[1]) * nx;
  const prev = new Int32Array(nx * nz).fill(-2);
  prev[start] = -1;
  const queue = [start];
  let best = start;
  let bestD = Infinity;
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    const [x, z] = px(i);
    const d = Math.hypot(x - to[0], z - to[1]);
    if (d < bestD) {
      bestD = d;
      best = i;
      if (d < CELL * 0.75) break;
    }
    const cx = i % nx;
    const cz = Math.floor(i / nx);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const jx = cx + dx;
      const jz = cz + dz;
      if (jx < 0 || jz < 0 || jx >= nx || jz >= nz) continue;
      const j = jx + jz * nx;
      if (prev[j] !== -2 || !free(j)) continue;
      if (dx && dz && (!free(cx + dx + cz * nx) || !free(cx + (cz + dz) * nx))) continue;
      prev[j] = i;
      queue.push(j);
    }
  }
  const out: [number, number][] = [];
  for (let i = best; i >= 0; i = prev[i]) out.push(px(i));
  out.reverse();
  // 물건이나 친구 몸에 바짝 붙어 서 있으면 첫 칸이 그 몸 안이다. 그리로 걸으면 걸려서 멈추니 건너뛴다
  if (out.length > 1 && !free(start)) out.shift();
  if (bestD < CELL && inBounds(st, ...to) && !wallAt(still, to[0], to[1], y, 0)) out.push(to);
  return out;
}

/* ---------- 축구 ---------- */

/** 방향(dx,dz)을 목표(tx,tz) 쪽으로 k만큼 돌린다 */
function lean(dx: number, dz: number, tx: number, tz: number, k: number): [number, number] {
  const a = Math.atan2(dx, dz);
  const g = Math.atan2(tx, tz);
  const w = a + Math.atan2(Math.sin(g - a), Math.cos(g - a)) * k;
  return [Math.sin(w), Math.cos(w)];
}

export type BallState = { x: number; z: number; y: number; vx: number; vz: number; vy: number };
export const startBall = (p: Pitch): BallState => ({ x: p.x - p.hw * 0.25, z: p.z, y: 0.35, vx: 0, vz: 0, vy: 0 });
/** 공 한 프레임: 펫이 달려가 밀면 굴러가고(드리블), 골대에 들어가면 true */
export function stepSoccer(o: BallState, p: Pitch, b: { x: number; y: number; z: number; moving: boolean }, keeperZ: number, dt: number): "goal" | "save" | "touch" | null {
  let ev: "goal" | "save" | "touch" | null = null;
  const dx = o.x - b.x;
  const dz = o.z - b.z;
  const d = Math.hypot(dx, dz) || 1;
  if (d < 0.95 && b.y < 1 && o.y < 1.4) {
    const push = b.moving ? 7.2 : 2;
    if (Math.hypot(o.vx, o.vz) < push) {
      // 몰고 가면 골대 쪽으로 살살 휘어 준다
      const [ax, az] = lean(dx / d, dz / d, p.x + p.hw - o.x, p.z - o.z, b.moving ? 0.45 : 0);
      o.vx = ax * push;
      o.vz = az * push;
      ev = "touch";
    }
    o.x = b.x + (dx / d) * 0.95;
    o.z = b.z + (dz / d) * 0.95;
  }
  o.vy -= 18 * dt;
  o.x += o.vx * dt;
  o.z += o.vz * dt;
  o.y += o.vy * dt;
  if (o.y < 0.35) {
    o.y = 0.35;
    o.vy = Math.abs(o.vy) > 1.5 ? Math.abs(o.vy) * 0.55 : 0;
  }
  const drag = Math.exp(-dt * (o.y > 0.5 ? 0.2 : 0.9));
  o.vx *= drag;
  o.vz *= drag;
  const line = p.x + p.hw;
  if (Math.abs(o.x - (line - 0.9)) < 0.6 && Math.abs(o.z - keeperZ) < 0.75 && o.vx > 0 && o.y < 1.5) {
    o.vx = -Math.abs(o.vx) * 0.6 - 3;
    o.vz += (o.z - keeperZ) * 5;
    o.vy = 4;
    return "save";
  }
  if (o.x > line && Math.abs(o.z - p.z) < p.goalW / 2 && o.y < 2.6) return "goal";
  const mouth = Math.abs(o.z - p.z) < p.goalW / 2 && o.y < 2.4;
  if (!mouth && o.x > line - 0.35) {
    // 골대를 비껴가면 가운데 쪽으로 튕겨 나온다(구석에 박히지 않게)
    o.x = line - 0.35;
    o.vx = -Math.max(5, Math.abs(o.vx) * 0.6);
    o.vz = (p.z - o.z) * 0.9;
  }
  if (o.x < p.x - p.hw + 0.35) {
    o.x = p.x - p.hw + 0.35;
    o.vx = Math.abs(o.vx) * 0.7;
  }
  if (Math.abs(o.z - p.z) > p.hd - 0.35) {
    o.vz = -Math.sign(o.z - p.z) * Math.max(4, Math.abs(o.vz) * 0.7);
    o.z = p.z + Math.sign(o.z - p.z) * (p.hd - 0.35);
  }
  return ev;
}
/** 뻥! 차는 쪽을 골대의 빈 곳으로 많이 도와준다(문지기가 선 반대쪽) */
export function shoot(o: BallState, p: Pitch, b: { x: number; z: number; ry: number }, keeperZ = p.z): boolean {
  const dx = o.x - b.x;
  const dz = o.z - b.z;
  const d = Math.hypot(dx, dz) || 1;
  if (d > 2.7) return false;
  const corner = p.z + (keeperZ > p.z ? -1 : 1) * (p.goalW / 2 - 1);
  const [ax, az] = lean(dx / d, dz / d, p.x + p.hw - o.x, corner - o.z, 0.8);
  o.vx = ax * 15;
  o.vz = az * 15;
  o.vy = 4.5;
  return true;
}
