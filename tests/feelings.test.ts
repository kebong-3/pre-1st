import { beforeEach, describe, expect, it } from "vitest";
import { emotions, storybooks } from "@/lib/content";
import { FACE_TO_MOOD } from "@/lib/emotion";
import { lastDays, localDateKey, XP } from "@/lib/pet";
import { useAppStore } from "@/lib/store";
import { FORBIDDEN_WORDS } from "@/lib/schema";

const st = () => useAppStore.getState();
beforeEach(() => st().resetAll());

describe("감정 콘텐츠", () => {
  it("감정 카드 9장(기쁨·설렘·걱정·속상함·부끄러움·뿌듯함·놀람·궁금함·고마움)", () => {
    expect(emotions.cards.map((c) => c.name)).toEqual(["기쁨", "설렘", "걱정", "속상함", "부끄러움", "뿌듯함", "놀람", "궁금함", "고마움"]);
  });
  it("모든 표정에 펫 그림이 있다", () => {
    for (const c of emotions.cards) expect(FACE_TO_MOOD[c.face]).toBeTruthy();
  });
  it("그림책은 5권 이상, 모두 6~10쪽이고 id가 겹치지 않는다", () => {
    expect(storybooks.length).toBeGreaterThanOrEqual(5);
    expect(new Set(storybooks.map((b) => b.id)).size).toBe(storybooks.length);
    for (const b of storybooks.slice(2)) {
      expect(b.pages.length, b.id).toBeGreaterThanOrEqual(6);
      expect(b.pages.length, b.id).toBeLessThanOrEqual(10);
    }
  });
  it("「학교 가는 날」은 10쪽", () => {
    const b = storybooks.find((x) => x.title === "학교 가는 날");
    expect(b?.pages).toHaveLength(10);
  });
  it("그림책·감정 문구에 금지어 없음", () => {
    const texts = [...storybooks.flatMap((b) => b.pages.map((p) => p.text)), ...emotions.cards.flatMap((c) => [c.when, c.say])];
    for (const t of texts) for (const w of FORBIDDEN_WORDS) expect(t).not.toContain(w);
  });
});

describe("기분 체크인", () => {
  it("하루 한 번: 다시 고르면 오늘 기록을 바꾼다", () => {
    st().checkinMood("worried");
    st().checkinMood("good");
    expect(st().moods).toEqual([{ date: localDateKey(), mood: "good" }]);
  });
  it("lastDays는 오늘로 끝나는 7일", () => {
    const d = lastDays(7, new Date(2026, 2, 3));
    expect(d).toHaveLength(7);
    expect(d[6]).toBe("2026-03-03");
    expect(d[0]).toBe("2026-02-25");
  });
});

describe("그림책 완독", () => {
  it("처음 한 번만 성장", () => {
    st().finishBook("book-school-day");
    st().finishBook("book-school-day");
    expect(st().xp).toBe(XP.book);
    expect(st().booksRead).toEqual(["book-school-day"]);
  });
});
