import { beforeEach, describe, expect, it } from "vitest";
import { dayflows } from "@/lib/content";
import { resumeIndex, scenesFor } from "@/lib/day";
import { DEFAULT_PROFILE } from "@/lib/profile";
import { sanitizePersisted, useAppStore } from "@/lib/store";
import { XP } from "@/lib/pet";

const flow = dayflows[0];
const st = () => useAppStore.getState();
beforeEach(() => st().resetAll());

describe("1학년의 하루 장면 분기", () => {
  it("설정이 없으면 조건 장면은 빠진다", () => {
    const ids = scenesFor(flow, null).map((s) => s.id);
    expect(ids).not.toContain("d1-aftercare");
    expect(ids[0]).toBe("d1-goodbye");
  });
  it("돌봄교실을 쓰는 아이는 돌봄 장면이 하교 전에 들어간다", () => {
    const ids = scenesFor(flow, { ...DEFAULT_PROFILE, afterSchool: "aftercare" }).map((s) => s.id);
    expect(ids.indexOf("d1-aftercare")).toBeGreaterThan(-1);
    expect(ids.indexOf("d1-aftercare")).toBeLessThan(ids.indexOf("d1-meet"));
  });
  it("하루는 10곳 이하(10분 안쪽)", () => {
    expect(scenesFor(flow, { ...DEFAULT_PROFILE, afterSchool: "aftercare" }).length).toBeLessThanOrEqual(10);
  });
});

describe("이어 하기", () => {
  it("저장된 장면 위치에서 이어 한다", () => {
    expect(resumeIndex(flow, null, "d1-clock")).toBe(3);
  });
  it("지금 설정에 없는 장면이면 처음부터", () => {
    expect(resumeIndex(flow, null, "d1-aftercare")).toBe(0);
    expect(resumeIndex(flow, null, "nope")).toBe(0);
  });
  it("완주하면 도장 +1, 성장, 이어 하기 위치 지움", () => {
    st().saveDayProgress({ dayId: flow.id, sceneId: "d1-lunch" });
    st().completeDay(flow.id);
    expect(st().dayStamps).toBe(1);
    expect(st().xp).toBe(XP.dayComplete);
    expect(st().dayProgress).toBeNull();
  });
});

describe("새 저장 필드 복구", () => {
  it("깨진 값은 기본값으로", () => {
    const s = sanitizePersisted({ dayProgress: { dayId: 1 }, dayStamps: -2, moods: [{ date: "2026-12-14", mood: "angry" }, { date: "2026-12-14", mood: "good" }], radioDone: "x", outfit: { hat: 3 } });
    expect(s.dayProgress).toBeNull();
    expect(s.dayStamps).toBe(0);
    expect(s.moods).toEqual([{ date: "2026-12-14", mood: "good" }]);
    expect(s.radioDone).toEqual([]);
    expect(s.outfit).toEqual({ hat: null, bag: null, sticker: null, glasses: null, neck: null, bg: null });
  });
});

describe("비 오는 날의 하루(두 번째 하루)", () => {
  const rain = dayflows.find((f) => f.id === "day-rain")!;
  it("하루 고르기는 3개 이하, 모든 하루에 그림과 소개가 있다", () => {
    expect(dayflows.length).toBeGreaterThanOrEqual(2);
    expect(dayflows.length).toBeLessThanOrEqual(3);
    for (const f of dayflows) {
      expect(f.emoji, f.id).toBeTruthy();
      expect(f.intro, f.id).toBeTruthy();
    }
  });
  it("비 오는 날이고, 우산·교실 놀이·급식·하교가 들어 있다", () => {
    expect(rain.weather).toBe("rain");
    const acts = rain.scenes.map((s) => s.activity.id);
    expect(acts).toEqual(expect.arrayContaining(["mg-order-umbrella", "friends-join-play", "lunch-new-food", "after-meet-spot"]));
  });
  it("설정과 상관없이 10곳 이하, 돌봄 장면은 하교 전", () => {
    expect(scenesFor(rain, { ...DEFAULT_PROFILE, afterSchool: "aftercare" }).length).toBeLessThanOrEqual(10);
    const ids = scenesFor(rain, { ...DEFAULT_PROFILE, afterSchool: "aftercare" }).map((s) => s.id);
    expect(ids.indexOf("d2-aftercare")).toBeLessThan(ids.indexOf("d2-meet"));
    expect(scenesFor(rain, null).map((s) => s.id)).not.toContain("d2-aftercare");
  });
  it("다른 하루의 이어 하기 위치는 이 하루에서 처음부터", () => {
    expect(resumeIndex(rain, null, "d1-lunch")).toBe(0);
    expect(resumeIndex(rain, null, "d2-lunch")).toBe(5);
  });
  it("완주한 하루를 기억하고, 같은 하루를 또 해도 한 번만 적힌다", () => {
    st().completeDay("day-rain");
    st().completeDay("day-rain");
    st().completeDay(flow.id);
    expect(st().daysDone).toEqual(["day-rain", flow.id]);
    expect(st().dayStamps).toBe(3);
  });
  it("깨진 완주 기록은 비우고 중복은 하나로", () => {
    expect(sanitizePersisted({ daysDone: "day-1" }).daysDone).toEqual([]);
    expect(sanitizePersisted({ daysDone: ["day-1", "day-1", 3] }).daysDone).toEqual([]);
    expect(sanitizePersisted({ daysDone: ["day-1", "day-1"] }).daysDone).toEqual(["day-1"]);
  });
});
