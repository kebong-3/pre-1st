import { describe, expect, it } from "vitest";
import { CHARGE_MS, focusStep, GIFT_LINES, LAND_MS, noWingSpeed, rampUp, wingTrip, wingView } from "@/lib/wings";
import { travelSpeed } from "@/lib/minigames-village";
import { WALK_SPEED } from "@/lib/village";

describe("바람의 날개 신발", () => {
  it("신발이 없을 때는 까닭 없이 빨라지지 않는다", () => {
    for (const len of [5, 20, 60, 120]) for (const q of [true, false]) expect(noWingSpeed(travelSpeed(len, WALK_SPEED, q), WALK_SPEED)).toBeLessThanOrEqual(WALK_SPEED * 1.5);
  });
  it("눈에 띄게 빨리 가는 길에는 꼭 날개를 쓴다", () => {
    for (let len = 1; len < 200; len += 1) for (const q of [true, false]) if (travelSpeed(len, WALK_SPEED, q) > WALK_SPEED * 1.5 + 0.01) expect(wingTrip(len, q), `${len} ${q}`).toBe(true);
  });
  it("숨 모으기 → 달리기 → 내려서기 → 쉬기로 이어지고 날개는 그사이 펼쳐졌다 접힌다", () => {
    const trip = { at: 1000, goAt: 1000 + CHARGE_MS };
    expect(wingView(trip, 0, 1001)).toMatchObject({ phase: "charge", open: 0 });
    expect(wingView(trip, 0, trip.goAt - 1).open).toBeGreaterThan(0.95);
    expect(wingView(trip, 0, trip.goAt + 500)).toMatchObject({ phase: "dash", open: 1, k: 0.5 });
    expect(wingView(null, 5000, 5000 + LAND_MS / 2).phase).toBe("land");
    expect(wingView(null, 5000, 5000 + LAND_MS)).toEqual({ phase: "rest", k: 0, open: 0 });
    expect(wingView(null, 0, 10)).toEqual({ phase: "rest", k: 0, open: 0 });
    expect(rampUp(0)).toBeGreaterThan(0);
    expect(rampUp(1)).toBe(1);
  });
  it("숨 모으기는 나눠 눌러도 되고, 잠깐 떼었다고 처음으로 돌아가지 않는다", () => {
    let k = 0;
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 12; j++) k = focusStep(k, true, 1 / 60);
      for (let j = 0; j < 30; j++) k = focusStep(k, false, 1 / 60);
    }
    expect(k).toBeGreaterThan(0.9);
  });
  it("장면 말은 7살이 듣기 좋게 짧다", () => {
    for (const l of Object.values(GIFT_LINES)) expect(l.text.length).toBeLessThanOrEqual(50);
  });
});
