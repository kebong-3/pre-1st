import { describe, expect, it } from "vitest";
import { HIDE_CREW, nearestHider, pickHiders, warmth } from "@/lib/hide";
import { blocked, dist, seeded, SPAWN } from "@/lib/village";

describe("마을 숨바꼭질", () => {
  it("언제나 다섯 친구가 갈 수 있는 자리에 서로 떨어져 숨는다", () => {
    for (let s = 1; s <= 25; s++) {
      const list = pickHiders(SPAWN, seeded(s));
      expect(new Set(list.map((h) => h.who)).size).toBe(HIDE_CREW.length);
      list.forEach((h, i) => {
        expect(blocked(h.pos[0], h.pos[1])).toBe(false);
        for (const o of list.slice(i + 1)) expect(dist(h.pos, o.pos)).toBeGreaterThanOrEqual(6);
      });
      expect(dist(list[0].pos, SPAWN)).toBeLessThan(9.1);
    }
  }, 30_000);
  it("가장 가까운 못 찾은 친구를 알려 주고, 다 찾으면 없다", () => {
    const list = pickHiders(SPAWN, seeded(3));
    const a = nearestHider(list[2].pos, list, []);
    expect(a?.who).toBe(list[2].who);
    expect(nearestHider(list[2].pos, list, [list[2].who])?.who).not.toBe(list[2].who);
    expect(nearestHider(SPAWN, list, list.map((h) => h.who))).toBeNull();
    expect(warmth(2)).not.toBe(warmth(20));
  });
});
