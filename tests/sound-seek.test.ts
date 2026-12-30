import { describe, expect, it } from "vitest";
import { hearAt, hearWords, HIDDEN_SOUNDS, pickSounds, SEEK_COUNT, SOUND_REACH } from "@/lib/sound-seek";
import { blocked, dist, findPath, seeded, SPAWN, type Vec2 } from "@/lib/village";

describe("톡톡이의 소리 찾기", () => {
  it("언제나 셋이 걸어서 닿는 곳에, 서로 다른 소리로 숨는다", () => {
    for (let s = 1; s <= 25; s++) {
      const list = pickSounds(SPAWN, seeded(s));
      expect(list).toHaveLength(SEEK_COUNT);
      expect(new Set(list.map((q) => q.id)).size).toBe(SEEK_COUNT);
      let at: Vec2 = SPAWN;
      for (const q of list) {
        expect(blocked(q.pos[0], q.pos[1])).toBe(false);
        expect(dist(findPath(at, q.pos).at(-1)!, q.pos)).toBeLessThan(SOUND_REACH);
        expect(dist(at, q.pos)).toBeGreaterThan(SOUND_REACH + 2);
        at = q.pos;
      }
    }
  });
  it("가까울수록 크고 잦게, 오른쪽에 있으면 오른쪽에서 들린다", () => {
    const list = [22, 15, 9, 4].map((d) => hearAt([0, 0], [d, 0]));
    list.slice(1).forEach((h, i) => {
      expect(h.gain).toBeGreaterThan(list[i].gain);
      expect(h.gap).toBeLessThan(list[i].gap);
    });
    expect(hearAt([0, 0], [60, 0]).gain).toBeGreaterThan(0.05);
    expect(hearAt([0, 0], [10, 0]).pan).toBeGreaterThan(0.5);
    expect(hearAt([0, 0], [-10, 0]).pan).toBeLessThan(-0.5);
    expect(Math.abs(hearAt([0, 0], [0, 10]).pan)).toBeLessThan(0.01);
    expect(new Set([0, 0.4, 0.7, 0.95].map((n) => hearWords(n, "둥둥"))).size).toBe(4);
  });
  it("소리마다 그림과 웃긴 한마디가 다르다", () => {
    expect(new Set(HIDDEN_SOUNDS.map((q) => q.emoji)).size).toBe(HIDDEN_SOUNDS.length);
    expect(new Set(HIDDEN_SOUNDS.map((q) => q.sfx)).size).toBe(HIDDEN_SOUNDS.length);
    for (const q of HIDDEN_SOUNDS) expect(q.found.length).toBeLessThanOrEqual(28);
  });
});
