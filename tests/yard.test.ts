import { describe, expect, it } from "vitest";
import { blocked, dist, findPath, PLAYGROUND, SPAWN, type Vec2 } from "@/lib/village";
import { flyFromSwing, inYard, pressYard, startYard, stepYard, toVillage, YARD_R, YARD_WAY, yardBusy, yardOn, type Yard, type YardEvent } from "@/lib/yard";

const run = (y: Yard, dir: Vec2 | ((t: number) => Vec2), sec: number, each?: () => void) => {
  const ev: YardEvent[] = [];
  for (let t = 0; t < sec; t += 1 / 60) {
    each?.();
    ev.push(...stepYard(y, typeof dir === "function" ? dir(t) : dir, 1 / 60));
  }
  return ev;
};
const at = (x: number, z: number, y = 0) => {
  const s = startYard();
  Object.assign(s.b, { x, z, y });
  return s;
};

describe("마을 놀이터 직접 조종", () => {
  it("세 기구 앞까지 집에서 걸어갈 수 있고, 톡 하면 스스로 올라탄다", () => {
    for (const [kind, w] of Object.entries(YARD_WAY)) {
      const stand = toVillage({ x: w.from[0], z: w.from[1] });
      expect(blocked(...stand), kind).toBe(false);
      expect(dist(findPath(SPAWN, stand).at(-1)!, stand)).toBeLessThan(0.6);
      const y = at(...w.from);
      y.auto = w.way.map((p) => [...p] as Vec2);
      const ev = run(y, [0, 0], 4);
      if (kind === "slide") expect(ev).toContain("whee");
      if (kind === "bounce") expect(ev.filter((e) => e === "bounce").length).toBeGreaterThan(2);
      if (kind === "spin") expect(yardOn(y)).toBe("disc");
    }
  });
  it("끌어서 계단을 오르고, 꼭대기에서 앞으로 가면 슈웅 내려와 땅에 선다", () => {
    const y = at(1.8, -5.3);
    const ev = run(y, [0, 1], 3);
    expect(ev).toContain("slide");
    run(y, [0, 0], 1.5);
    expect(yardBusy(y)).toBe(false);
    expect(y.b.z).toBeGreaterThan(1.7);
  });
  it("미끄럼판을 거꾸로 오르면 미끌 내려온다", () => {
    const y = at(1.8, 2.4);
    run(y, [0, -1], 2);
    expect(y.b.y).toBeLessThan(1);
  });
  it("통나무를 폴짝폴짝 밟아 미끄럼틀 꼭대기로 간다", () => {
    const y = at(4.3, 0.6);
    let top = 0;
    const stones: Vec2[] = [[4.3, -1.2], [5.4, -2.8], [4.1, -4], [1.8, -1.7]];
    let k = 0;
    for (let t = 0; t < 12 && top < 1.75; t += 1 / 60) {
      const g = stones[k];
      const d = Math.hypot(g[0] - y.b.x, g[1] - y.b.z);
      if (d < 0.4 && y.b.ground && k < 3) k++;
      if (y.b.ground) pressYard(y);
      stepYard(y, d > 0.2 ? [(g[0] - y.b.x) / d, (g[1] - y.b.z) / d] : [0, 0], 1 / 60);
      if (y.b.ground) top = Math.max(top, y.b.y);
    }
    expect(top).toBeGreaterThan(1.75);
  });
  it("퐁퐁에서 때맞춰 누르면 더 높이, 안 눌러도 계속 퐁퐁", () => {
    const peak = (press: boolean) => {
      const y = at(-1.2, 1.8, 1);
      y.b.ground = false;
      let top = 0;
      run(y, [0, 0], 8, () => {
        top = Math.max(top, y.b.y);
        if (press && y.b.vy < 0 && y.b.y < 1.2) pressYard(y);
      });
      return top;
    };
    expect(peak(false)).toBeGreaterThan(2);
    expect(peak(true)).toBeGreaterThan(peak(false) + 2);
  });
  it("도는 판은 누를수록 빨라지다가 휙 날려 주고, 어질어질은 금방 낫는다", () => {
    const y = at(-5, 1.1, 0.33);
    const ev = run(y, [0, 0], 4, () => {
      if (Math.random() < 0.08) pressYard(y);
    });
    for (let i = 0; i < 12 && !ev.includes("fling"); i++) {
      pressYard(y);
      ev.push(...run(y, [0, 0], 0.2));
    }
    expect(ev).toContain("fling");
    run(y, [0, 0], 4);
    expect(y.dizzy).toBe(0);
    expect(y.b.y).toBeLessThan(0.6);
  });
  it("그네에서 휙 뛰면 앞으로 날아가 땅에 선다", () => {
    const y = startYard();
    flyFromSwing(y, { x: PLAYGROUND[0] - 1.5, y: 2, z: PLAYGROUND[1] - 1 }, 1);
    run(y, [0, 0], 3);
    expect(Math.hypot(y.b.x, y.b.z)).toBeLessThan(YARD_R + 1.4);
  });
  it("아무렇게나 끌고 눌러도 놀이터 밖 막힌 곳에 끼지 않고, 땅으로 돌아온다", () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let r = 0; r < 12; r++) {
      const y = at(0, 3.5);
      let dir: Vec2 = [0, 0];
      let next = 0;
      run(y, (t) => {
        if (t > next) {
          next = t + 0.6;
          const a = rnd() * 6.28;
          dir = [Math.cos(a), Math.sin(a)];
        }
        return dir;
      }, 20, () => rnd() < 0.03 && pressYard(y));
      expect(Number.isFinite(y.b.x + y.b.y + y.b.z)).toBe(true);
      expect(Math.hypot(y.b.x, y.b.z)).toBeLessThan(8.5);
      expect(y.b.y).toBeLessThan(9);
    }
    expect(inYard(PLAYGROUND)).toBe(true);
  });
});
