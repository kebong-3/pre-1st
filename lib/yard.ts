/**
 * 마을 놀이터를 직접 걷고 뛰며 노는 규칙(그리기와 분리, 테스트 가능).
 * 놀이터 안에서는 펫이 기구 위로 올라갈 수 있다: 계단·미끄럼판·퐁퐁·통나무·도는 판. 떨어져도 폭신, 실패가 없다.
 */
import { floorUnder, moveBody, type Body, type Solid, type Stage } from "./stage";
import { blockedOutside, PLAYGROUND, STUMPS, type Vec2 } from "./village";

/** 이 안에서는 폴짝 단추가 나온다 */
export const YARD_R = 7;
const CHUTE: Solid = { x: 1.8, z: 0.2, hw: 0.55, hd: 1.5, top: 1.8, ramp: { dir: "z-", low: 0.1 } };
const PONG: Solid = { x: -1.2, z: 1.8, r: 1, top: 0.5, bounce: 9 };
const DISC: Solid = { x: -5, z: 0.4, r: 1.25, top: 0.33, spin: 0.15 };
const SOLIDS: Solid[] = [
  { x: -2.8, z: -2.1, r: 0.22, top: 2.8 },
  { x: -0.2, z: -2.1, r: 0.22, top: 2.8 },
  { x: 1.8, z: -1.7, hw: 0.6, hd: 0.45, top: 1.8 },
  { x: 1.8, z: -3.3, hw: 0.6, hd: 1.2, top: 1.8, ramp: { dir: "z+", low: 0 } },
  CHUTE,
  PONG,
  { x: 5, z: 1.6, r: 0.3, top: 0.7 },
  DISC,
  ...STUMPS.map(([x, z, r, top]): Solid => ({ x, z, r, top })),
];
/** 움직임 계산에 필요한 만큼만 채운 무대 */
const STAGE = { hw: 8.4, hd: 8.4, round: true } as Stage;

export type YardEvent = "jump" | "bounce" | "high" | "land" | "slide" | "whee" | "fling";
export type Yard = {
  b: Body;
  t: number;
  /** 미끄러지는 빠르기 */
  v: number;
  /** 다음 퐁의 힘 */
  power: number;
  /** 마지막으로 단추를 누른 때 */
  press: number;
  spin: number;
  angle: number;
  /** 공중제비(1 → 0) */
  flip: number;
  /** 어질어질(초) */
  dizzy: number;
  /** 기구를 톡 했을 때 스스로 걸어 올라가는 길 */
  auto: Vec2[];
  slow: number;
};
export const startYard = (): Yard => ({ b: { x: 0, y: 0, z: 0, vy: 0, fx: 0, fz: 0, ground: true, ry: 0, moving: false }, t: 0, v: 0, power: 9, press: -9, spin: 0.15, angle: 0, flip: 0, dizzy: 0, auto: [], slow: 0 });

export const toYard = (p: Vec2): Vec2 => [p[0] - PLAYGROUND[0], p[1] - PLAYGROUND[1]];
export const toVillage = (b: { x: number; z: number }): Vec2 => [b.x + PLAYGROUND[0], b.z + PLAYGROUND[1]];
export const inYard = (p: Vec2) => Math.hypot(...toYard(p)) < YARD_R;

/** 톡 했을 때: 땅으로 걸어갈 자리와, 거기서부터 올라가는 길(놀이터 기준) */
export const YARD_WAY: Record<"slide" | "bounce" | "spin", { from: Vec2; way: Vec2[] }> = {
  slide: { from: [1.8, -5.3], way: [[1.8, -4.4], [1.8, -1.7], [1.8, -0.8]] },
  bounce: { from: [-1.2, 4], way: [[-1.2, 1.8]] },
  spin: { from: [-5, 2.9], way: [[-5, 1.1]] },
};

/** 다른 곳으로 옮겨졌을 때(지도로 이동·놀이 타기): 땅에 선 채로 새로 시작 */
export function resetYard(y: Yard): void {
  Object.assign(y.b, { y: 0, vy: 0, fx: 0, fz: 0, ground: true });
  y.v = 0;
  y.auto = [];
  y.flip = 0;
}

/** 지금 무엇 위에 있는지(단추 이름이 바뀐다) */
export function yardOn(y: Yard): "ground" | "pong" | "disc" | "chute" {
  const near = (s: Solid) => Math.hypot(y.b.x - s.x, y.b.z - s.z) < s.r! + 0.3;
  if (near(PONG)) return "pong";
  if (near(DISC) && y.b.y < 1.2) return "disc";
  return y.v > 0 ? "chute" : "ground";
}
/** 기구 위나 공중에 있으면 true(땅 걷기로 넘기지 않는다) */
export const yardBusy = (y: Yard) => !y.b.ground || y.b.y > 0.02 || y.auto.length > 0 || y.v > 0;

export function pressYard(y: Yard): void {
  y.press = y.t;
}

/** 그네에서 휙: 높이 탈수록 멀리 난다. level 0~1 */
export function flyFromSwing(y: Yard, at: { x: number; y: number; z: number }, level: number): void {
  Object.assign(y.b, { x: at.x - PLAYGROUND[0], y: at.y, z: at.z - PLAYGROUND[1], vy: 3 + level * 5, fx: 0, fz: 1.6 + level * 4, ground: false, ry: 0 });
  y.flip = level > 0.5 ? 1 : 0;
  y.v = 0;
  y.auto = [];
}

/** 아무도 안 만져도 도는 판은 천천히 돈다 */
export function idleYard(y: Yard, dt: number): void {
  y.t += dt;
  y.spin += (0.15 - y.spin) * Math.min(1, dt * 0.8);
  y.angle += y.spin * dt;
  y.dizzy = Math.max(0, y.dizzy - dt);
}

/** 한 프레임. dir은 가고 싶은 쪽(-1~1) */
export function stepYard(y: Yard, dir: Vec2, raw: number): YardEvent[] {
  const ev: YardEvent[] = [];
  const total = Math.min(0.12, raw);
  const n = Math.max(1, Math.ceil(total / 0.02));
  for (let i = 0; i < n; i++) sub(y, dir, total / n, ev);
  y.flip = Math.max(0, y.flip - total * 1.3);
  return ev;
}

function sub(y: Yard, dir: Vec2, dt: number, ev: YardEvent[]): void {
  y.t += dt;
  y.dizzy = Math.max(0, y.dizzy - dt);
  const b = y.b;
  let [ix, iz] = dir;
  if (ix || iz) y.auto = [];
  else if (y.auto.length && b.ground) {
    const [gx, gz] = y.auto[0];
    const d = Math.hypot(gx - b.x, gz - b.z);
    if (d < 0.35) y.auto.shift();
    else [ix, iz] = [(gx - b.x) / d, (gz - b.z) / d];
  }
  if (y.dizzy > 0) {
    // 어질어질: 비틀비틀 걷는다
    const a = Math.sin(y.t * 9) * 0.9;
    [ix, iz] = [ix * Math.cos(a) - iz * Math.sin(a), ix * Math.sin(a) + iz * Math.cos(a)];
  }
  const under = b.ground ? floorUnder(SOLIDS, b.x, b.z, b.y, y.t).s : null;
  const pressed = y.t - y.press < dt * 1.5;
  let jump = pressed;

  // 도는 판: 걷거나 "빙글"을 누르면 빨라지고, 아주 빨라지면 휙 날아간다
  const onDisc = under === DISC;
  if (onDisc && pressed) {
    y.spin += 1.3;
    jump = false;
  }
  if (onDisc && (ix || iz)) y.spin += dt * 1.4;
  y.spin += (0.15 - y.spin) * Math.min(1, dt * (onDisc ? 0.12 : 0.8));
  y.angle += y.spin * dt;
  DISC.spin = y.spin;
  if (onDisc && y.spin > 5.2) {
    const dx = b.x - DISC.x;
    const dz = b.z - DISC.z;
    const d = Math.hypot(dx, dz) || 1;
    b.vy = 6.5;
    b.fx = (dx / d) * 4;
    b.fz = (dz / d || 1) * 4;
    b.ground = false;
    y.spin = 2;
    y.flip = 1;
    y.dizzy = 2.2;
    y.auto = [];
    ev.push("fling");
    return;
  }

  // 미끄럼판: 올라서면 슈웅
  if (under === CHUTE || (y.v > 0 && b.ground && b.z < CHUTE.z + CHUTE.hd!)) {
    if (!y.v) ev.push("slide");
    y.v = Math.min(8, y.v + dt * 9);
    b.x += (CHUTE.x - b.x) * Math.min(1, dt * 10);
    b.z += y.v * dt;
    b.ry = 0;
    b.moving = false;
    y.auto = [];
    b.y = Math.max(0, 1.8 - ((b.z - (CHUTE.z - CHUTE.hd!)) / (CHUTE.hd! * 2)) * 1.7);
    if (b.z >= CHUTE.z + CHUTE.hd!) {
      if (y.v > 2.5) {
        b.vy = 3.6;
        b.fz = 3;
        b.ground = false;
        ev.push("whee");
      }
      y.v = 0;
    }
    return;
  }
  y.v = 0;

  const x = b.x;
  const z = b.z;
  const e = moveBody(b, STAGE, SOLIDS, { x: ix, z: iz, jump }, dt, y.t);
  const [vx, vz] = toVillage(b);
  if (blockedOutside(vx, vz)) {
    b.x = x;
    b.z = z;
    b.fx = b.fz = 0;
  }
  if (e === "bounce") {
    const timed = y.t - y.press < 0.9;
    y.power = timed ? Math.min(15, y.power + 2) : Math.max(9, y.power - 1.5);
    b.vy = y.power;
    if (y.power > 11) y.flip = 1;
    ev.push(timed ? "high" : "bounce");
  } else if (e === "jump") ev.push("jump");
  else if (e === "land") ev.push("land");
}

/** 그림자가 놓일 높이 */
export const yardFloor = (y: Yard) => floorUnder(SOLIDS, y.b.x, y.b.z, y.b.y, y.t).y;
