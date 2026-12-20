import { describe, expect, it } from "vitest";
import { ALL_REGIONS, nextRegion, REGION_SIGNS, REGIONS, regionAt } from "@/lib/regions";
import { blocked, BUILDINGS, dist, doorOf, DREAM, findPath, FOUNTAIN, nearPath, RIVER, SPAWN, setDreamOpen } from "@/lib/village";

describe("마을 지역", () => {
  it("지역 이름은 겹치지 않고, 건물 문 앞은 그 건물의 지역이다", () => {
    expect(new Set(ALL_REGIONS.map((r) => r.id)).size).toBe(ALL_REGIONS.length);
    expect(new Set(ALL_REGIONS.map((r) => r.name)).size).toBe(ALL_REGIONS.length);
    const want: Record<string, string> = { school: "school", library: "library", radio: "radio", quest: "quest", bus: "bus", heart: "heart", home: "home" };
    for (const b of BUILDINGS) expect(regionAt(doorOf(b))?.id, b.id).toBe(want[b.id]);
    expect(regionAt(FOUNTAIN.pos)?.id).toBe("plaza");
    expect(regionAt([0, RIVER.z1 + 4])?.id).toBe("beach");
    expect(regionAt(DREAM.pos)?.id).toBe("dream");
  });
  it("지역끼리는 떨어져 있어서 사이를 걷는 길이 있다(작은 지역 둘이 서로를 덮지 않음)", () => {
    for (const a of REGIONS)
      for (const b of REGIONS) if (a !== b) expect(dist(a.center, b.center), `${a.id}-${b.id}`).toBeGreaterThan(Math.max(a.r, b.r) * 0.9);
  });
  it("모든 지역 한가운데 가까이까지 집 앞에서 걸어갈 수 있다", () => {
    setDreamOpen(true);
    for (const r of ALL_REGIONS) {
      const p = findPath(SPAWN, r.center);
      expect(regionAt(p[p.length - 1])?.id, r.id).toBe(r.id);
    }
    setDreamOpen(false);
  });
  it("경계에서 깜빡이지 않고, 길로 나와도 마지막 지역을 기억한다", () => {
    const s = REGIONS.find((r) => r.id === "school")!;
    const edge: [number, number] = [s.center[0] + s.r * 1.1, s.center[1]];
    expect(nextRegion("school", edge)).toBe("school");
    expect(nextRegion(null, edge)).toBe(regionAt(edge)?.id ?? null);
    expect(nextRegion("school", FOUNTAIN.pos)).toBe("plaza");
    expect(nextRegion("plaza", [0, -24])).toBe(regionAt([0, -24])?.id ?? "plaza");
  });
  it("팻말은 길을 막지 않고 건물·나무와 겹치지 않는다", () => {
    expect(REGION_SIGNS.length).toBeGreaterThan(6);
    for (const s of REGION_SIGNS) {
      expect(blocked(...s.pos), s.id).toBe(false);
      expect(nearPath(s.pos[0], s.pos[1], 0.9), s.id).toBe(false);
      expect(regionAt(s.pos)?.id ?? s.id, s.id).toBe(s.id);
    }
  });
});
