import { beforeEach, describe, expect, it } from "vitest";
import { isWeekId, nextDayIndex, periodKey, periodStage, resumePeriod, SCHOOL_WEEK } from "@/lib/school-week";
import { useAppStore } from "@/lib/store";
import { playTale } from "./helpers/playTale";

describe("학교 한 주(걸어서 보내는 다섯 하루)", () => {
  beforeEach(() => useAppStore.getState().resetAll());
  const all = SCHOOL_WEEK.flatMap((d) => d.periods.map((p, n) => [`${d.day} ${p.title}`, periodStage(d, n)] as const));
  it.each(all)("%s: 화살표를 따라가면 끝까지 간다", (_, st) => {
    const r = playTale(st);
    expect(r.done, `${Math.round(r.sec)}초`).toBe(true);
  });
  it("월~금 다섯 날, 하루 네 교시, 시계는 앞으로만 가고 정각·30분뿐", () => {
    expect(SCHOOL_WEEK.map((d) => d.day)).toEqual(["월요일", "화요일", "수요일", "목요일", "금요일"]);
    for (const d of SCHOOL_WEEK) {
      expect(d.periods.length).toBe(4);
      const t = d.periods.map((p) => p.time.hour * 60 + p.time.minute);
      expect([...t].sort((a, b) => a - b)).toEqual(t);
      for (const p of d.periods) expect([0, 30]).toContain(p.time.minute);
      expect(new Set(d.periods.map((p) => p.quest.kind)).size, `${d.day} 놀이 방식`).toBeGreaterThanOrEqual(2);
      expect(d.home).not.toMatch(/늦|뒤처|큰일|반드시|또래/);
    }
  });
  it("하던 교시부터 잇고, 다음 요일을 권하고, 완주하면 도장", () => {
    const [mon, tue] = SCHOOL_WEEK;
    const s = () => useAppStore.getState();
    expect(nextDayIndex([], null)).toBe(0);
    s().saveDayProgress({ dayId: tue.id, sceneId: periodKey(tue, 2) });
    expect(resumePeriod(tue, s().dayProgress)).toBe(2);
    expect(resumePeriod(mon, s().dayProgress)).toBe(0);
    expect(nextDayIndex([], s().dayProgress)).toBe(1);
    s().completeDay(mon.id);
    expect(s().daysDone).toEqual([mon.id]);
    expect(nextDayIndex(s().daysDone, null)).toBe(1);
    expect(nextDayIndex(SCHOOL_WEEK.map((d) => d.id), null)).toBe(0);
    expect(isWeekId("day-1")).toBe(false);
  });
});
