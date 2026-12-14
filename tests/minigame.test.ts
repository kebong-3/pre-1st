import { describe, expect, it } from "vitest";
import { minigames, quests } from "@/lib/content";
import { pickMiniGames, nativeNumber, timeLabel, weekdayLabel } from "@/lib/minigame";
import { adaptiveMaxLevel, buildRound, ROUND_MIX, roundItemId } from "@/lib/quest";
import { DEFAULT_PROFILE } from "@/lib/profile";
import { MINIGAME_KINDS } from "@/lib/schema";

/** 결정적 난수 */
function seeded(seed = 1) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

describe("미니게임 콘텐츠 양", () => {
  it.each(["math", "korean", "life"] as const)("%s 30개 이상", (area) => {
    expect(minigames.filter((g) => g.area === area).length).toBeGreaterThanOrEqual(30);
  });
  it("영어 미니게임 10개 이상(문항 30개와 함께)", () => {
    expect(minigames.filter((g) => g.area === "english").length).toBeGreaterThanOrEqual(10);
  });
  it("13종 모두 공부 놀이 어딘가에서 나온다", () => {
    const kinds = new Set(minigames.filter((g) => ["math", "korean", "life", "english"].includes(g.area)).map((g) => g.kind));
    for (const k of MINIGAME_KINDS) expect(kinds.has(k), k).toBe(true);
  });
});

describe("pickMiniGames", () => {
  it("요청한 수만큼, 중복 없이, 쉬운 순으로, 종류를 섞어 고른다", () => {
    const picked = pickMiniGames(minigames, "math", 6, 3, seeded(7));
    expect(picked).toHaveLength(6);
    expect(new Set(picked.map((g) => g.id)).size).toBe(6);
    expect(picked.map((g) => g.level)).toEqual([...picked.map((g) => g.level)].sort());
    expect(new Set(picked.map((g) => g.kind)).size).toBeGreaterThanOrEqual(4);
  });
  it("최고 레벨 1이면 레벨 1만 나온다(충분할 때)", () => {
    for (let seed = 1; seed < 20; seed++) {
      const picked = pickMiniGames(minigames, "life", 5, 1, seeded(seed));
      expect(picked.every((g) => g.level === 1)).toBe(true);
    }
  });
});

describe("난이도 조절", () => {
  const last = (c: number, t: number) => ({ correct: 0, total: 0, lastPlayedAt: "", lastCorrect: c, lastTotal: t });
  it("기록이 없으면 아이 설정 기준", () => {
    expect(adaptiveMaxLevel("math", null)).toBe(3);
    expect(adaptiveMaxLevel("korean", { ...DEFAULT_PROFILE, readingLevel: "pre-reader" })).toBe(2);
  });
  it("지난 판 정답률이 낮으면 쉬워지고, 높으면 다시 오른다", () => {
    expect(adaptiveMaxLevel("math", null, last(3, 10))).toBe(1);
    expect(adaptiveMaxLevel("math", null, last(6, 10))).toBe(2);
    expect(adaptiveMaxLevel("math", null, last(9, 10))).toBe(3);
  });
});

describe("buildRound", () => {
  it.each(Object.entries(ROUND_MIX))("%s: 문항·미니게임 수가 구성과 같다", (subject, mix) => {
    const round = buildRound(quests, minigames, subject as keyof typeof ROUND_MIX, null, undefined, seeded(3));
    expect(round.filter((r) => r.type === "quiz")).toHaveLength(mix.quiz);
    expect(round.filter((r) => r.type === "game")).toHaveLength(mix.games);
    expect(new Set(round.map(roundItemId)).size).toBe(round.length);
  });
  it("문항과 미니게임이 번갈아 나온다", () => {
    const round = buildRound(quests, minigames, "math", null, undefined, seeded(5));
    expect(round.slice(0, 4).map((r) => r.type)).toEqual(["quiz", "game", "quiz", "game"]);
  });
});

describe("표시 도우미", () => {
  it("우리말 수·시각·요일", () => {
    expect(nativeNumber(3)).toBe("셋");
    expect(nativeNumber(12)).toBe("열둘");
    expect(timeLabel({ hour: 9, minute: 30 })).toBe("9시 30분");
    expect(weekdayLabel(2)).toBe("화요일");
  });
});
