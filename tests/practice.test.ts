import { describe, expect, it } from "vitest";
import { checklist, scenarios } from "@/lib/content";
import { LIFE_IDS } from "@/lib/life";
import { LIFE_AREA, PRACTICE, PRACTICE_AREAS, practiceFor, practiceReport } from "@/lib/practice";

const day = "2026-12-21";
const at = "2026-12-21T01:00:00.000Z";
const dayOf = () => day;

describe("놀이 결과 → 보호자 연습 제안", () => {
  it("모든 생활 놀이·체크리스트 연결이 실제 항목을 가리킨다", () => {
    for (const id of LIFE_IDS) expect(PRACTICE_AREAS).toContain(LIFE_AREA[id]);
    const ids = new Set(checklist.map((c) => c.id));
    for (const a of PRACTICE_AREAS) for (const c of PRACTICE[a].checklist) expect(ids.has(c)).toBe(true);
    expect(scenarios.length).toBeGreaterThan(0);
  });

  it("신호가 없으면 아무것도 제안하지 않는다(없는 문제를 만들지 않음)", () => {
    const r = practiceReport([], [{ area: "toilet" }], [day], dayOf);
    expect(r.practice).toEqual([]);
    expect(r.good).toEqual(["toilet"]);
  });

  it("화장실(손 씻기)에서 두 번 막히면 연습 제안과 체크리스트 표시가 나온다", () => {
    const r = practiceReport([{ area: "toilet", kind: "miss", at }], [{ area: "toilet" }, { area: "lunch" }], [day], dayOf);
    expect(r.practice).toEqual(["toilet"]);
    expect(r.good).toEqual(["lunch"]);
    expect(practiceFor("cl-toilet-alone", r.practice)).toBe("toilet");
    expect(practiceFor("cl-sleep-rhythm", r.practice)).toBeNull();
  });

  it("최대 3개, 무거운 순", () => {
    const log = (["toilet", "lunch", "tidy", "help"] as const).flatMap((area, i) => Array.from({ length: i + 1 }, () => ({ area, kind: "help" as const, at })));
    expect(practiceReport(log, [], [day], dayOf).practice).toEqual(["help", "tidy", "lunch"]);
  });
});
