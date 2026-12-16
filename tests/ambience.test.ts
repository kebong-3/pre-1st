import { describe, expect, it } from "vitest";
import { ambienceMix, shoreOf } from "@/lib/ambience";
import { BEACH_Z, ISLAND_R, SPAWN } from "@/lib/village";

describe("마을 소리 섞기", () => {
  it("바다 가까이 갈수록 파도가 커진다", () => {
    const mid = shoreOf(SPAWN, ISLAND_R, BEACH_Z);
    const beach = shoreOf([0, BEACH_Z + 3], ISLAND_R, BEACH_Z);
    const edge = shoreOf([ISLAND_R - 1, 0], ISLAND_R, BEACH_Z);
    expect(beach).toBeGreaterThan(mid);
    expect(edge).toBeGreaterThan(mid);
    expect(beach).toBeLessThanOrEqual(1);
    expect(ambienceMix("day", "spring", null, 1).waves).toBeGreaterThan(ambienceMix("day", "spring", null, 0).waves);
  });

  it("새는 낮에, 풀벌레는 여름·가을 밤에", () => {
    expect(ambienceMix("day", "spring", null, 0).birds).toBe(1);
    expect(ambienceMix("night", "spring", null, 0).birds).toBe(0);
    expect(ambienceMix("night", "summer", null, 0).crickets).toBe(1);
    expect(ambienceMix("night", "autumn", null, 0).crickets).toBe(1);
    expect(ambienceMix("night", "winter", null, 0).crickets).toBe(0);
    expect(ambienceMix("day", "summer", null, 0).crickets).toBe(0);
  });

  it("비 오는 날엔 빗소리, 새는 조용히. 눈은 소리 없이", () => {
    const rain = ambienceMix("day", "summer", "rain", 0);
    expect(rain.rain).toBe(1);
    expect(rain.birds).toBeLessThan(0.5);
    expect(ambienceMix("day", "winter", "snow", 0).rain).toBe(0);
    expect(ambienceMix("day", "winter", null, 0).birds).toBeLessThan(1);
  });
});
