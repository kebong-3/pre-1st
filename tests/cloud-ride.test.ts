import { describe, expect, it } from "vitest";
import { BABIES, CLOUD_SPOT, FLY_Y, landing, nearestBaby, pickBabies, puff, SKY_R, stepFly, takeOff, type Fly } from "@/lib/cloud-ride";
import { blocked, dist, DREAM, findPath, inReserved, ISLAND_R, seeded, SPAWN, type Vec2 } from "@/lib/village";

const run = (f: Fly, x: number, z: number, sec: number) => {
  for (let t = 0; t < sec; t += 1 / 60) f = stepFly(f, x, z, 1 / 60);
  return f;
};

describe("구름 타기", () => {
  it("깜빡이는 걸어서 닿는 빈 풀밭에서 기다린다", () => {
    expect(blocked(...CLOUD_SPOT)).toBe(false);
    expect(inReserved(...CLOUD_SPOT, 1)).toBe(false);
    const p: Vec2 = [CLOUD_SPOT[0], CLOUD_SPOT[1] + 1.4];
    expect(dist(findPath(SPAWN, p).at(-1)!, p)).toBeLessThan(1);
  });
  it("떠오르고, 끄는 쪽으로 날고, 손을 놓으면 살살 멈춘다", () => {
    const up = run(takeOff([0, 0]), 0, 0, 2);
    expect(up.phase).toBe("fly");
    expect(up.y).toBe(FLY_Y);
    const go = run(up, 1, 0, 2);
    expect(go.x).toBeGreaterThan(12);
    expect(Math.abs(go.z)).toBeLessThan(0.5);
    const rest = run(go, 0, 0, 4);
    expect(Math.hypot(rest.vx, rest.vz)).toBeLessThan(0.1);
  });
  it("뿌웅은 손을 놓고 있어도 보던 쪽으로 슝 나간다", () => {
    const f = { ...run(takeOff([0, 0]), 0, 0, 2), ry: Math.PI / 2 };
    expect(run(puff(f), 0, 0, 1).x).toBeGreaterThan(9);
    expect(puff(takeOff([0, 0])).puff).toBe(0);
  });
  it("아무리 멀리 가도 하늘 끝에서 멈춘다", () => {
    const f = run(run(takeOff([0, 0]), 0, 0, 2), 1, 1, 60);
    expect(Math.hypot(f.x, f.z)).toBeLessThanOrEqual(SKY_R + 0.01);
  });
  it("땅 위에서는 바로 아래에 내린다", () => {
    for (const p of [[-20, 3], [6, 14], [-12, -8], [24, -2], [0, 6]] as Vec2[]) expect(dist(landing(p, SPAWN), p), `${p}`).toBeLessThan(6);
    expect(dist(landing([SKY_R, 10], SPAWN), SPAWN)).toBeGreaterThan(12);
  });
  it("어디서 내려도 마을로 걸어올 수 있는 땅에 내린다", () => {
    const rand = seeded(5);
    const spots: Vec2[] = [[SKY_R, 0], [0, -SKY_R], [0, SKY_R], DREAM.pos, ...Array.from({ length: 24 }, (): Vec2 => [(rand() - 0.5) * SKY_R * 2, (rand() - 0.5) * SKY_R * 2])];
    for (const p of spots) {
      const q = landing(p, SPAWN);
      expect(blocked(...q), `${p}`).toBe(false);
      expect(dist(findPath(q, SPAWN).at(-1)!, SPAWN), `${p}`).toBeLessThan(1);
      const down = run({ ...takeOff(p), y: FLY_Y, phase: "down", land: q }, 0, 0, 14);
      expect(down.y).toBe(0);
      expect(dist([down.x, down.z], q)).toBeLessThan(0.6);
    }
  }, 30_000);
  it("아기 구름 일곱이 섬 위에 서로 떨어져 있고, 첫째는 가깝다", () => {
    for (let s = 1; s <= 25; s++) {
      const list = pickBabies(CLOUD_SPOT, seeded(s));
      expect(list).toHaveLength(BABIES.length);
      expect(dist(list[0], CLOUD_SPOT)).toBeLessThan(12.1);
      list.forEach((a, i) => {
        expect(Math.hypot(...a)).toBeLessThanOrEqual(ISLAND_R);
        for (const b of list.slice(i + 1)) expect(dist(a, b)).toBeGreaterThanOrEqual(6);
      });
      expect(nearestBaby(list[3], list, [])).toBe(3);
      expect(nearestBaby(list[3], list, [0, 1, 2, 3, 4, 5, 6])).toBe(-1);
    }
  });
});
