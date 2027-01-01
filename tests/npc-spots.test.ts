import { describe, expect, it } from "vitest";
import { VILLAGE_IDS, type VillageId } from "@/lib/cast";
import { spotOf } from "@/lib/npc-spots";
import { CHAPTERS, npcBuilding, storyPos } from "@/lib/story";
import { blocked, BUILDINGS, dist, doorOf, findPath, SPAWN, type Vec2 } from "@/lib/village";

describe("이웃이 서는 자리", () => {
  const done: string[] = [];
  const moments = CHAPTERS.flatMap((c) => {
    const list = c.steps.map((_, i) => ({ name: `${c.id}-${i}`, pos: storyPos([...done], i) }));
    done.push(c.id);
    return list;
  });
  moments.push({ name: "끝", pos: storyPos(done, 0) });

  it("이야기 어느 때나 서로 3걸음 넘게 떨어져 선다", () => {
    for (const m of moments) {
      const at = VILLAGE_IDS.flatMap((id): { id: VillageId; p: Vec2 }[] => {
        const b = npcBuilding(id, m.pos);
        return b ? [{ id, p: spotOf(id, b, false) }] : [];
      });
      for (const a of at) for (const b of at) if (a.id < b.id) expect(dist(a.p, b.p), `${m.name} ${a.id}-${b.id}`).toBeGreaterThan(3.2);
    }
  });
  it("학교 앞에 셋 넘게 모이지 않는다(이야기가 부른 친구까지 넷)", () => {
    const door = doorOf(BUILDINGS.find((b) => b.id === "school")!);
    for (const m of moments) {
      const n = VILLAGE_IDS.filter((id) => {
        const b = npcBuilding(id, m.pos);
        return b && dist(spotOf(id, b, false), door) < 9;
      }).length;
      expect(n, m.name).toBeLessThanOrEqual(4);
    }
  });
  it("서 있는 자리는 막히지 않았고 걸어서 갈 수 있다", () => {
    for (const m of moments)
      for (const id of VILLAGE_IDS) {
        const b = npcBuilding(id, m.pos);
        if (!b) continue;
        const p = spotOf(id, b, false);
        expect(blocked(p[0], p[1]), `${m.name} ${id}`).toBe(false);
      }
    for (const id of ["bori", "nuri", "nabi", "tori"] as const) {
      const p = spotOf(id, "school", false);
      const ends = [[1.3, 0.9], [-1.3, 0.9], [0, 1.4]].map(([x, z]) => {
        const path = findPath(SPAWN, [p[0] + x, p[1] + z]);
        return dist(path[path.length - 1], p);
      });
      expect(Math.min(...ends), id).toBeLessThan(2.4);
    }
  });
});
