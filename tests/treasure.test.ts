import { describe, expect, it } from "vitest";
import { regionAt } from "@/lib/regions";
import { TREASURES, TREASURE_TOTAL, treasureNear } from "@/lib/treasure";
import { blocked, dist, findPath, setDreamOpen, SPAWN } from "@/lib/village";

describe("지역마다 숨은 보물", () => {
  it("지역마다 하나, 이름이 겹치지 않는다", () => {
    expect(TREASURE_TOTAL).toBe(18);
    expect(new Set(TREASURES.map((t) => t.name)).size).toBe(18);
    expect(new Set(TREASURES.map((t) => t.region)).size).toBe(18);
    for (const t of TREASURES) expect(t.line.length, t.id).toBeGreaterThan(5);
  });
  it("보물은 그 지역 안, 막히지 않은 자리에 있고 집 앞에서 걸어갈 수 있다", () => {
    setDreamOpen(true);
    for (const t of TREASURES) {
      expect(blocked(...t.pos), t.id).toBe(false);
      expect(regionAt(t.pos)?.id, t.id).toBe(t.region);
      const p = findPath(SPAWN, t.pos);
      expect(dist(p[p.length - 1], t.pos), t.id).toBeLessThan(1.2);
    }
    setDreamOpen(false);
  });
  it("가까이 가야 보이고, 찾은 보물은 다시 안 보인다", () => {
    const t = TREASURES[2];
    expect(treasureNear([t.pos[0] + 1, t.pos[1]], [])?.id).toBe(t.id);
    expect(treasureNear([t.pos[0] + 1, t.pos[1]], [t.id])?.id ?? null).not.toBe(t.id);
    expect(treasureNear([500, 500], [])).toBeNull();
  });
});
