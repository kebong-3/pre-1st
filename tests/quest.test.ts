import { describe, expect, it } from "vitest";
import { quests } from "@/lib/content";
import { pickQuestItems, summarize, QUEST_LENGTH } from "@/lib/quest";
import { DEFAULT_PROFILE } from "@/lib/profile";

describe("pickQuestItems", () => {
  for (const subject of ["korean", "math", "english"] as const) {
    it(`${subject}: 10문항, 중복 없음, 스킬 3종 모두 포함, 쉬운 순`, () => {
      const items = pickQuestItems(quests, subject, null);
      expect(items).toHaveLength(QUEST_LENGTH);
      expect(new Set(items.map((q) => q.id)).size).toBe(QUEST_LENGTH);
      expect(new Set(items.map((q) => q.skill)).size).toBe(3);
      for (let i = 1; i < items.length; i++) expect(items[i].level).toBeGreaterThanOrEqual(items[i - 1].level);
    });
  }
  it("한글 읽기 전 단계면 레벨 3을 피한다", () => {
    const items = pickQuestItems(quests, "korean", { ...DEFAULT_PROFILE, readingLevel: "pre-reader" });
    expect(items.every((q) => q.level <= 2)).toBe(true);
  });
});

describe("summarize", () => {
  it("점수 대신 잘한 것과 연습할 것을 돌려준다", () => {
    const s = summarize("math", [
      { itemId: "a", skill: "덧셈", firstTry: true, tries: 1 },
      { itemId: "b", skill: "비교", firstTry: false, tries: 3 },
    ]);
    expect(s.goodSkills).toContain("덧셈");
    expect(s.practiceSkill).toBe("비교");
    expect(s.parentPraise.length).toBeGreaterThan(0);
  });
  it("같은 스킬이 잘한 것과 연습할 것에 함께 나오지 않는다", () => {
    const s = summarize("math", [
      { itemId: "a", skill: "덧셈", firstTry: true, tries: 1 },
      { itemId: "b", skill: "덧셈", firstTry: true, tries: 1 },
      { itemId: "c", skill: "덧셈", firstTry: false, tries: 2 },
    ]);
    expect(s.practiceSkill).toBe("덧셈");
    expect(s.goodSkills).not.toContain("덧셈");
  });
});
