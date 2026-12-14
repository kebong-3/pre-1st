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
