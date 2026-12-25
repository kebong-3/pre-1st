import { describe, expect, it } from "vitest";
import { blocked, BUILDINGS, buildingAtDoor, dist, doorOf, findPath, GATES, gateStand, lineClear, PLACES, reachablePoint, RIVER, SPAWN, at, stepToward, TREES, type Vec2 } from "@/lib/village";

const walk = (from: Vec2, path: Vec2[]) => {
  let cur = from;
  for (const wp of path) {
    expect(lineClear(cur, wp)).toBe(true);
    cur = wp;
  }
  return cur;
};

describe("새싹 마을 지도", () => {
  it("처음 자리와 모든 문 앞은 걸을 수 있고, 문 앞에 서면 그 건물", () => {
    expect(blocked(...SPAWN)).toBe(false);
    for (const b of BUILDINGS) {
      expect(blocked(...doorOf(b))).toBe(false);
      expect(buildingAtDoor(doorOf(b))?.id).toBe(b.id);
    }
  });
  it("건물마다 들어가기 버튼은 1~2개(그만 포함 3개 이하)", () => {
    for (const b of BUILDINGS) {
      expect(b.actions.length).toBeGreaterThanOrEqual(1);
      expect(b.actions.length).toBeLessThanOrEqual(2);
    }
  });
  it("나무는 건물·문 앞을 막지 않는다", () => {
    for (const t of TREES) for (const b of BUILDINGS) expect(dist(t.pos, doorOf(b))).toBeGreaterThan(2);
  });
  it("시냇물은 다리로만 건넌다", () => {
    expect(blocked(-8, (RIVER.z0 + RIVER.z1) / 2)).toBe(true);
    expect(blocked(0, (RIVER.z0 + RIVER.z1) / 2)).toBe(false);
  });
  it("집 앞에서 모든 건물 문 앞까지 길을 찾아 걸어갈 수 있다", () => {
    for (const b of BUILDINGS) {
      const path = findPath(SPAWN, doorOf(b));
      const end = walk(SPAWN, path);
      expect(dist(end, doorOf(b))).toBeLessThan(0.6);
    }
  });
  it("바닷가 건너편으로도 다리를 건너 간다", () => {
    const to: Vec2 = at(-10, 24);
    const from = reachablePoint(SPAWN, at(-10, 10));
    const end = walk(from, findPath(from, to));
    expect(dist(end, to)).toBeLessThan(0.6);
  });
  it("바다·건물 안을 톡 하면 가장 가까운 걸을 수 있는 곳까지", () => {
    const p = reachablePoint(SPAWN, [0, -22]);
    expect(blocked(...p)).toBe(false);
    expect(blocked(...reachablePoint(SPAWN, [0, 40]))).toBe(false);
  });
  it("한 걸음씩: 벽에 막히면 미끄러지거나 멈추고, 벽을 뚫지 않는다", () => {
    let pos: Vec2 = SPAWN;
    for (let i = 0; i < 200; i++) {
      const r = stepToward(pos, at(0, -22), 0.1);
      expect(blocked(...r.pos)).toBe(false);
      pos = r.pos;
      if (r.arrived) break;
    }
  });
});

describe("새 나라로 가는 문", () => {
  it("모든 문 앞은 비어 있고 집에서 걸어갈 수 있다", () => {
    for (const g of GATES) {
      const s = gateStand(g);
      expect(blocked(...s), g.id).toBe(false);
      const end = findPath(SPAWN, s).at(-1)!;
      expect(dist(end, s), g.id).toBeLessThan(0.6);
      expect(TREES.every((t) => dist(t.pos, g.pos) > g.r + 0.8), `${g.id} 나무`).toBe(true);
      expect(BUILDINGS.every((b) => dist(doorOf(b), g.pos) > g.r + 2), `${g.id} 문`).toBe(true);
      expect(PLACES.every((p) => dist(p.stand, s) > 2.4), `${g.id} 다른 놀이`).toBe(true);
    }
  });
});
