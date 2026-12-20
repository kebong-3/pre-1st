import { describe, expect, it } from "vitest";
import { ANT_SPOTS, antFoundLine, antSpotOf, sceneAntKey, sceneAntSpot, villageAntKey } from "@/lib/ants";
import { blocked, dist, SCENERY } from "@/lib/village";
import { useAppStore } from "@/lib/store";

describe("숨은 개미 꼬물이", () => {
  it("마을 숨는 자리는 모두 걸어갈 수 있는 땅이고 풍경과 겹치지 않는다", () => {
    for (const p of ANT_SPOTS) {
      expect(blocked(p[0], p[1]), String(p)).toBe(false);
      for (const o of SCENERY) expect(dist(o.pos, p), `${p} ${o.id}`).toBeGreaterThan(o.r + 0.4);
    }
  });

  it("날마다 정해진 한 곳(같은 날은 늘 같은 곳), 여러 날이면 여러 곳", () => {
    expect(antSpotOf("2026-12-20")).toEqual(antSpotOf("2026-12-20"));
    const days = Array.from({ length: 20 }, (_, i) => `2027-01-${String(i + 1).padStart(2, "0")}`);
    expect(new Set(days.map((d) => String(antSpotOf(d)))).size).toBeGreaterThan(4);
  });

  it("장면 자리는 그림 안(%)", () => {
    for (const id of ["a", "school-1", "lunch-new-food"]) {
      const s = sceneAntSpot(id);
      expect(s.left).toBeGreaterThanOrEqual(0);
      expect(s.left).toBeLessThanOrEqual(92);
      expect(s.top).toBeLessThanOrEqual(84);
    }
  });

  it("찾기 기록: 같은 것은 한 번만", () => {
    useAppStore.setState({ ants: [] });
    expect(useAppStore.getState().findAnt(villageAntKey("2026-12-20"))).toBe(true);
    expect(useAppStore.getState().findAnt(villageAntKey("2026-12-20"))).toBe(false);
    expect(useAppStore.getState().findAnt(sceneAntKey("x"))).toBe(true);
    expect(useAppStore.getState().ants).toHaveLength(2);
  });

  it("찾았을 때 말에 비교·재촉 없음", () => {
    for (let n = 1; n <= 12; n++) expect(antFoundLine(n)).not.toMatch(/빨리|틀렸|못 찾|1등|꼴찌/);
    expect(antFoundLine(10)).toContain("10번");
  });
});
