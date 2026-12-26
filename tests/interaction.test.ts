import { beforeEach, describe, expect, it } from "vitest";
import { ALL_MOODS } from "@/components/game/Pet";
import { allReactionLines, nextTickleCount, nightGreeting, REACTION_MOOD, REACTION_MS, reactionLine, sleepAfterMs, zoneOf } from "@/lib/petTalk";
import { FORBIDDEN_WORDS } from "@/lib/schema";
import { useAppStore } from "@/lib/store";

const st = () => useAppStore.getState();
beforeEach(() => st().resetAll());

describe("펫 상호작용", () => {
  it("표정 16종, 모든 반응 표정이 그릴 수 있는 표정", () => {
    expect(ALL_MOODS).toHaveLength(16);
    for (const m of Object.values(REACTION_MOOD)) expect(ALL_MOODS).toContain(m);
  });
  it("대사: 금지어·죄책감 표현 없음, 조사 자리표시 없음", () => {
    const guilt = ["배고파", "심심해 죽", "왜 안 놀아", "슬퍼", "외로워", "보고 싶었"];
    for (const l of allReactionLines()) {
      for (const w of [...FORBIDDEN_WORDS, ...guilt]) expect(l).not.toContain(w);
      expect(l).not.toMatch(/[(（]?(을|를|이|가)\/(을|를|이|가)/);
    }
  });
  it("간식 대사는 동물마다 좋아하는 간식, 조사가 맞다", () => {
    expect(reactionLine("snack", "bunny", 0)).toBe("당근 냠냠! 맛있다! 고마워!");
    expect(reactionLine("snack", "bunny", 1)).toBe("당근을 꼭꼭 씹어 먹었어!");
    expect(reactionLine("snack", "puppy", 1)).toBe("뼈 과자를 꼭꼭 씹어 먹었어!");
  });
  it("머리/배 구분, 1.2초 안 연속 톡톡만 이어 센다", () => {
    expect(zoneOf(0.2)).toBe("head");
    expect(zoneOf(0.8)).toBe("belly");
    expect(nextTickleCount(2, 1000, 2000)).toBe(3);
    expect(nextTickleCount(2, 1000, 2300)).toBe(1);
  });
  it("잠은 깨울 때까지, 밤에는 빨리 졸려한다", () => {
    expect(REACTION_MS.sleep).toBe(Number.POSITIVE_INFINITY);
    expect(sleepAfterMs(22)).toBeLessThan(sleepAfterMs(14));
    expect(nightGreeting(14)).toBeNull();
    expect(nightGreeting(22)).toContain("일찍 자면");
  });
  it("놀아 주기는 성장치를 주지 않고, 하트는 하루 5개 그대로", () => {
    const xp = st().xp;
    for (let i = 0; i < 10; i++) st().cuddle();
    expect(st().xp).toBe(xp);
    expect(st().hearts).toBe(5);
  });
});

describe("한 방향 밀기", () => {
  it("조금만 밀어도, 비스듬히 밀어도 되고 반대로 밀면 음수", async () => {
    const { swipeAmount, SWIPE_END, SWIPE_NOW } = await import("@/lib/pointer");
    expect(swipeAmount("left", 60, { dx: -30, dy: 25 })).toBeGreaterThan(SWIPE_END);
    expect(swipeAmount("left", 60, { dx: -200, dy: 0 })).toBeGreaterThan(SWIPE_NOW);
    expect(swipeAmount("up", 80, { dx: 10, dy: -40 })).toBeGreaterThan(SWIPE_END);
    expect(swipeAmount("right", 60, { dx: -40, dy: 0 })).toBeLessThan(0);
    expect(swipeAmount("down", 60, { dx: 0, dy: 60 })).toBe(1);
  });
});
