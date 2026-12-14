import { beforeEach, describe, expect, it } from "vitest";
import { minigameById, radioEpisodes } from "@/lib/content";
import { extraWaitMs, subtitleMs } from "@/lib/radio";
import { XP } from "@/lib/pet";
import { useAppStore } from "@/lib/store";
import { FORBIDDEN_WORDS } from "@/lib/schema";

const st = () => useAppStore.getState();
beforeEach(() => st().resetAll());

describe("펫 라디오 콘텐츠", () => {
  it("8편, 모두 끝 미니게임과 부모 질문 2개", () => {
    expect(radioEpisodes).toHaveLength(8);
    for (const e of radioEpisodes) {
      expect(e.minigameId && minigameById.has(e.minigameId)).toBeTruthy();
      expect(e.parentQuestions).toHaveLength(2);
    }
  });
  it("주제: 첫날·친구·교실 약속·급식·화장실·도와주세요·하교·걱정", () => {
    const titles = radioEpisodes.map((e) => e.title).join(" ");
    for (const k of ["첫날", "같이 놀자", "교실 약속", "급식", "화장실", "도와주세요", "하교", "걱정"]) expect(titles).toContain(k);
  });
  it("자막에 금지어 없음", () => {
    for (const e of radioEpisodes) for (const l of e.lines) for (const w of FORBIDDEN_WORDS) expect(l).not.toContain(w);
  });
});

describe("자막 타이밍", () => {
  it("글자 수에 비례, 2.5~9초", () => {
    expect(subtitleMs("짧아")).toBe(2500);
    expect(subtitleMs("가".repeat(30))).toBe(5400);
    expect(subtitleMs("가".repeat(200))).toBe(9000);
  });
  it("음성이 바로 끝나면 자막 읽을 시간을 더 준다", () => {
    expect(extraWaitMs("가".repeat(30), 50)).toBeGreaterThan(3000);
    expect(extraWaitMs("가".repeat(30), 6000)).toBe(0);
  });
});

describe("라디오 완주", () => {
  it("성장은 처음 한 번, 기록은 매번", () => {
    st().finishRadio("radio-lunch");
    st().finishRadio("radio-lunch");
    expect(st().xp).toBe(XP.radio);
    expect(st().activity.filter((a) => a.kind === "radio")).toHaveLength(2);
  });
});

describe("최근 들은 라디오", () => {
  it("기간 안의 것만, 최근 순, 중복 없이", async () => {
    const { recentRadioIds } = await import("@/lib/radio");
    const a = [
      { kind: "radio", id: "a", at: new Date(2026, 11, 1, 10).toISOString() },
      { kind: "radio", id: "b", at: new Date(2026, 11, 10, 10).toISOString() },
      { kind: "quest", id: "x", at: new Date(2026, 11, 11, 10).toISOString() },
      { kind: "radio", id: "c", at: new Date(2026, 11, 12, 10).toISOString() },
      { kind: "radio", id: "b", at: new Date(2026, 11, 13, 10).toISOString() },
    ];
    expect(recentRadioIds(a, ["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"])).toEqual(["b", "c"]);
  });
});
