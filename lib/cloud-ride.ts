/**
 * 구름 타기(계산만): 깜빡이를 타고 마을 위를 난다. 하늘에 흩어진 아기 구름 일곱을 만나면 꼬리에 줄줄이 붙는다.
 * 떨어지거나 부딪히는 일이 없고, 시간 제한도 없다. 내릴 때는 늘 걸어 다닐 수 있는 땅에 내린다.
 */
import { blocked, dist, FOUNTAIN, inReserved, ISLAND_R, nearPath, onFoot, RIVER, type Vec2 } from "./village";

/** 나는 높이 */
export const FLY_Y = 9;
const SPEED = 11;
const PUFF_SPEED = 25;
/** 뿌웅 한 번이 이어지는 시간(초) */
export const PUFF_SEC = 0.9;
/** 여기까지 날 수 있다(그 밖은 바람이 살살 돌려보낸다) */
export const SKY_R = ISLAND_R + 24;

export type Fly = { x: number; z: number; y: number; vx: number; vz: number; ry: number; /** 남은 뿌웅 시간 */ puff: number; phase: "up" | "fly" | "down"; land: Vec2 };
export const takeOff = (p: Vec2, ry = 0): Fly => ({ x: p[0], z: p[1], y: 0, vx: 0, vz: 0, ry, puff: 0, phase: "up", land: p });
export const puff = (f: Fly): Fly => (f.phase === "fly" ? { ...f, puff: PUFF_SEC } : f);

export function stepFly(f: Fly, ix: number, iz: number, dt: number): Fly {
  const n = { ...f };
  if (f.phase === "down") {
    // 내릴 자리로 스르르
    const k = 1 - Math.exp(-dt * 3.2);
    n.x += (f.land[0] - f.x) * k;
    n.z += (f.land[1] - f.z) * k;
    const far = Math.hypot(f.land[0] - n.x, f.land[1] - n.z);
    n.y = Math.max(0, f.y - dt * (far > 2 ? 2 : 8));
    n.vx = n.vz = n.puff = 0;
    return n;
  }
  const len = Math.hypot(ix, iz);
  const k = len > 1 ? 1 / len : 1;
  n.puff = Math.max(0, f.puff - dt);
  const top = n.puff > 0 ? PUFF_SPEED : SPEED;
  // 뿌웅은 손을 놓고 있어도 보던 쪽으로 나간다
  const wx = len > 0.05 ? ix * k : n.puff > 0 ? Math.sin(f.ry) : 0;
  const wz = len > 0.05 ? iz * k : n.puff > 0 ? Math.cos(f.ry) : 0;
  const a = 1 - Math.exp(-dt * (n.puff > 0 ? 7 : len > 0.05 ? 3.4 : 1.6));
  n.vx += (wx * top - f.vx) * a;
  n.vz += (wz * top - f.vz) * a;
  n.x += n.vx * dt;
  n.z += n.vz * dt;
  const r = Math.hypot(n.x, n.z);
  if (r > SKY_R) {
    n.x *= SKY_R / r;
    n.z *= SKY_R / r;
  }
  if (Math.hypot(n.vx, n.vz) > 0.6) {
    const d = Math.atan2(n.vx, n.vz) - f.ry;
    n.ry += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 6);
  }
  if (f.phase === "up") {
    n.y = Math.min(FLY_Y, f.y + dt * 7);
    if (n.y >= FLY_Y) n.phase = "fly";
  }
  return n;
}

const walkable = (p: Vec2): boolean => !blocked(p[0], p[1], 0.3) && onFoot(p);
/** 내릴 자리: 바로 아래에서 가장 가까운, 마을로 걸어갈 수 있는 땅 */
export function landing(p: Vec2, back: Vec2): Vec2 {
  for (let r = 0; r < 60; r += r < 6 ? 1 : 2.5)
    for (let i = 0; i < (r ? 12 : 1); i++) {
      const a = (i / 12) * Math.PI * 2;
      const q: Vec2 = [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r];
      if (walkable(q)) return q;
    }
  return back;
}

/** 깜빡이가 기다리는 자리: 광장 가장자리 빈 풀밭(늘 같은 자리) */
export const CLOUD_SPOT: Vec2 = (() => {
  for (let r = 7; r < 20; r += 0.8)
    for (let i = 0; i < 24; i++) {
      // 분수 남쪽부터 좌우로 번갈아 찾는다
      const a = Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12);
      const p: Vec2 = [FOUNTAIN.pos[0] + Math.cos(a) * r, FOUNTAIN.pos[1] + Math.sin(a) * r];
      if (!blocked(p[0], p[1], 1.2) && !nearPath(p[0], p[1], 2) && !inReserved(p[0], p[1], 1.4) && p[1] < RIVER.z0 - 3) return p;
    }
  return [FOUNTAIN.pos[0] + 6, FOUNTAIN.pos[1] + 8];
})();
export const CLOUD_REACH = 2.6;

/** 아기 구름의 색과 소리. 자기가 양인 줄 안다 */
export const BABIES: { color: string; cry: string }[] = [
  { color: "#FF8787", cry: "매애~" }, { color: "#FFA94D", cry: "매애애!" }, { color: "#FFE066", cry: "음매… 아, 매애!" }, { color: "#8CE99A", cry: "매? 매애!" },
  { color: "#74C0FC", cry: "매애~ 메롱!" }, { color: "#748FFC", cry: "나 양이야! 매애!" }, { color: "#B197FC", cry: "매애애앵!" },
];
export const CATCH_R = 3;

/** 아기 구름 일곱 자리: 첫째는 가까이, 나머지는 섬 위 여기저기 */
export function pickBabies(from: Vec2, rand: () => number = Math.random): Vec2[] {
  const out: Vec2[] = [];
  for (let tries = 0; tries < 3000 && out.length < BABIES.length; tries++) {
    const a = rand() * Math.PI * 2;
    const first = out.length === 0;
    const r = first ? 9 + rand() * 3 : 6 + Math.sqrt(rand()) * (ISLAND_R - 8);
    const p: Vec2 = first ? [from[0] + Math.cos(a) * r, from[1] + Math.sin(a) * r] : [Math.cos(a) * r, Math.sin(a) * r];
    const gap = tries > 1500 ? 6 : 13;
    if (Math.hypot(p[0], p[1]) > ISLAND_R || dist(p, from) < 7 || out.some((q) => dist(p, q) < gap)) continue;
    out.push(p);
  }
  return out;
}

export function nearestBaby(p: Vec2, babies: readonly Vec2[], caught: readonly number[]): number {
  let best = -1;
  babies.forEach((b, i) => {
    if (!caught.includes(i) && (best < 0 || dist(p, b) < dist(p, babies[best]))) best = i;
  });
  return best;
}
export const babyWords = (d: number): string => (d < 9 ? "매애~ 바로 저기 있어!" : d < 22 ? "매애~ 소리가 가까워!" : "저쪽에서 매애~ 하고 울어!");
