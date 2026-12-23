import { describe, expect, it } from "vitest";
import { CHARACTERS } from "@/lib/cast";
import { COURSES, courseOpen, HALF, hop, sledKey, startSim, steer, step, type Course, type SledEvent } from "@/lib/sled";

/** 끝까지 달려 본다. drive: 매 프레임 조종 */
function run(c: Course, drive: (m: ReturnType<typeof startSim>) => void = () => {}) {
  const m = startSim();
  const ev: SledEvent[] = [];
  for (let i = 0; i < 60 * 180 && !m.done; i++) {
    drive(m);
    ev.push(...step(m, c, 1 / 60));
  }
  return { m, ev };
}

describe("썰매 대소동", () => {
  it.each(COURSES)("$title: 아무것도 안 해도 끝까지 간다(20초~1분)", (c) => {
    const { m } = run(c);
    expect(m.done).toBe(true);
    expect(m.t).toBeGreaterThan(20);
    expect(m.t).toBeLessThan(60);
  });
  it.each(COURSES)("$title: 친구를 따라가면 다 태울 수 있다", (c) => {
    const { m } = run(c, (s) => {
      const next = c.items.find((i) => i.kind === "friend" && i.s > s.s - 1);
      if (next) s.tx = next.x;
    });
    expect(m.riders).toEqual(c.items.filter((i) => i.kind === "friend").map((i) => i.who));
  });
  it.each(COURSES)("$title: 모든 것이 길 안에 있고 눈사람 줄에는 늘 빈틈이 있다", (c) => {
    for (const i of c.items) {
      expect(Math.abs(i.x)).toBeLessThanOrEqual(HALF - 0.4);
      expect(i.s).toBeLessThan(c.length);
    }
    const men = c.items.filter((i) => i.kind === "snowman");
    for (const a of men) {
      const row = men.filter((b) => b.s === a.s);
      const free = [-3.4, -2.6, -1.5, 0, 1.5, 2.6, 3.4].some((x) => row.every((b) => Math.abs(b.x - x) > 0.95));
      expect(free).toBe(true);
    }
    for (const l of [...c.intro, ...c.outro]) if (l.who !== "pet") expect(CHARACTERS[l.who]).toBeTruthy();
  });
  it("눈사람에 부딪히면 머리를 쓰고 느려지지만 멈추지 않고, 폴짝 뛰면 넘어간다", () => {
    const c: Course = { ...COURSES[0], items: [{ kind: "snowman", s: 40, x: 0 }] };
    const hit = run(c);
    expect(hit.ev.filter((e) => e.t === "crash")).toHaveLength(1);
    expect(hit.m.done).toBe(true);
    const over = run(c, (m) => {
      if (m.s > 37.2 && m.s < 38) hop(m);
    });
    expect(over.ev.some((e) => e.t === "crash")).toBe(false);
  });
  it("눈덩이에 잡혀도 앞으로 나와 끝까지 간다", () => {
    const c: Course = { ...COURSES[2], items: Array.from({ length: 14 }, (_, i) => ({ kind: "snowman" as const, s: 30 + i * 14, x: 0 })) };
    const { m, ev } = run(c);
    expect(ev.some((e) => e.t === "caught")).toBe(true);
    expect(m.done).toBe(true);
  });
  it("손가락을 아무리 밀어도 길 밖으로 나가지 않는다", () => {
    const m = startSim();
    steer(m, 99);
    expect(m.tx).toBeLessThan(HALF);
  });
  it("앞 언덕을 타면 다음 언덕이 열린다", () => {
    expect(COURSES.map((c) => courseOpen([], c))).toEqual([true, false, false]);
    expect(courseOpen([sledKey("s1")], COURSES[1])).toBe(true);
  });
});
