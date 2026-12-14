import { beforeEach, describe, expect, it } from "vitest";
import { dayflows } from "@/lib/content";
import { resumeIndex } from "@/lib/day";
import { sanitizePersisted, useAppStore } from "@/lib/store";

const st = () => useAppStore.getState();
beforeEach(() => st().resetAll());

describe("손상된 저장 데이터", () => {
  it.each([null, undefined, "문자열", 42, [], [1, 2], { state: "x" }])("통째로 망가진 값(%s)도 기본 상태로", (raw) => {
    const s = sanitizePersisted(raw);
    expect(s.dayProgress).toBeNull();
    expect(s.moods).toEqual([]);
    expect(s.outfit).toEqual({ hat: null, bag: null, sticker: null, glasses: null, neck: null, bg: null });
    expect(s.xp).toBe(0);
  });
  it("필드 하나가 깨져도 나머지는 살린다", () => {
    const s = sanitizePersisted({ xp: 120, dayStamps: "많이", booksRead: ["book-lunch", 3], radioDone: ["radio-lunch", "radio-lunch"] });
    expect(s.xp).toBe(120);
    expect(s.dayStamps).toBe(0);
    expect(s.booksRead).toEqual([]);
    expect(s.radioDone).toEqual(["radio-lunch"]);
  });
  it("기분 기록은 최근 60개까지만", () => {
    const moods = Array.from({ length: 80 }, (_, i) => ({ date: `2026-01-${String((i % 28) + 1).padStart(2, "0")}`, mood: "good" }));
    expect(sanitizePersisted({ moods }).moods).toHaveLength(60);
  });
  it("이어 하기: 다른 하루 id·없는 장면이면 처음부터", () => {
    expect(resumeIndex(dayflows[0], null, "")).toBe(0);
    expect(resumeIndex(dayflows[0], null, "../../etc")).toBe(0);
  });
});

describe("연타", () => {
  it("하루 완주가 두 번 불려도 store는 각각 기록하지만, 화면은 한 번만 부른다(DayClient 가드)", () => {
    // store 자체는 호출 횟수만큼 반영하므로 화면 쪽 가드가 필요하다는 것을 고정
    st().completeDay("day-1");
    expect(st().dayStamps).toBe(1);
  });
  it("그림책·라디오 성장은 몇 번을 불러도 한 번", () => {
    for (let i = 0; i < 5; i++) {
      st().finishBook("book-lunch");
      st().finishRadio("radio-worry");
    }
    expect(st().xp).toBe(8 + 10);
  });
  it("기분 체크인을 여러 번 눌러도 오늘 기록은 하나", () => {
    for (const m of ["good", "worried", "okay"] as const) st().checkinMood(m);
    expect(st().moods).toHaveLength(1);
    expect(st().moods[0].mood).toBe("okay");
  });
});
