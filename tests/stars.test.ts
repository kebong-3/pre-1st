import { describe, expect, it } from "vitest";
import { CONSTELLATIONS, countWord, firstConstellation, nextConstellation, starTap } from "@/lib/stars";
import { sanitizePersisted } from "@/lib/store";
import { blocked, findPath, PLACES, reachablePoint, SPAWN, TELESCOPE, TELESCOPE_STAND } from "@/lib/village";

describe("별 잇기", () => {
  it("별자리는 별 5~7개, 화면 안, 겹치지 않음", () => {
    for (const c of CONSTELLATIONS) {
      expect(c.stars.length).toBeGreaterThanOrEqual(5);
      expect(c.stars.length).toBeLessThanOrEqual(7);
      for (const [x, y] of c.stars) {
        expect(x).toBeGreaterThanOrEqual(8);
        expect(x).toBeLessThanOrEqual(92);
        expect(y).toBeGreaterThanOrEqual(8);
        expect(y).toBeLessThanOrEqual(92);
      }
      // 손가락으로 누르기 쉽게 별끼리 충분히 떨어져 있다
      c.stars.forEach((a, i) => c.stars.forEach((b, j) => i < j && expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(14)));
    }
  });

  it("순서대로 누르면 하나 둘 셋… 세고, 다 이으면 끝", () => {
    const c = CONSTELLATIONS[1];
    let next = 0;
    const words: string[] = [];
    for (let i = 0; i < c.stars.length; i++) {
      const r = starTap(c, next, i);
      expect(r.ok).toBe(true);
      next = r.next;
      words.push(r.line);
      expect(r.done).toBe(i === c.stars.length - 1);
    }
    expect(words[0]).toBe("하나");
    expect(words.at(-1)).toContain("찾았어");
  });

  it("순서가 틀려도 실패 없이 다음 번호를 알려 준다", () => {
    const r = starTap(CONSTELLATIONS[0], 2, 4);
    expect(r.ok).toBe(false);
    expect(r.next).toBe(2);
    expect(r.line).toContain("3번");
  });

  it("못 찾은 별자리부터, 다른 별자리는 돌아가며", () => {
    expect(firstConstellation([], 0).id).toBe(CONSTELLATIONS[0].id);
    expect(firstConstellation(["star"], 0).id).toBe("house");
    expect(CONSTELLATIONS.map((c) => c.id)).toContain(firstConstellation(CONSTELLATIONS.map((c) => c.id), 7).id);
    expect(nextConstellation(CONSTELLATIONS.at(-1)!.id).id).toBe(CONSTELLATIONS[0].id);
    expect(countWord(3)).toBe("셋");
  });

  it("망원경은 막혀 있고, 서는 자리는 갈 수 있다", () => {
    expect(blocked(...TELESCOPE)).toBe(true);
    expect(blocked(...TELESCOPE_STAND)).toBe(false);
    const start = reachablePoint(SPAWN, SPAWN);
    expect(findPath(start, TELESCOPE_STAND).length).toBeGreaterThan(0);
    expect(PLACES.find((p) => p.id === "stars")?.stand).toEqual(TELESCOPE_STAND);
  });

  it("저장값: 모르는 별자리는 버린다", () => {
    expect(sanitizePersisted({ starsFound: ["heart", "nope", "heart"] }).starsFound).toEqual(["heart"]);
    expect(sanitizePersisted({ starsFound: 3 }).starsFound).toEqual([]);
  });
});
