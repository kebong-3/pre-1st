import { describe, expect, it } from "vitest";
import { EMPTY_ERRAND, errandOf } from "@/lib/errand";
import { EMPTY_GARDEN } from "@/lib/garden";
import { EMPTY_LETTER, LETTERS } from "@/lib/letters";
import { EMPTY_NATURE } from "@/lib/nature";
import { gardenNews, newsIntro, newsItems, newsLeft, type NewsSource } from "@/lib/news";
import { blocked, findPath, NEWSBOARD, NEWSBOARD_STAND, PLACES, reachablePoint, SPAWN } from "@/lib/village";

const today = "2026-12-16";
const base: NewsSource = {
  today,
  letter: EMPTY_LETTER,
  lettersRead: [],
  errand: errandOf(today, true),
  errandState: { ...EMPTY_ERRAND, day: today },
  errandReady: false,
  garden: EMPTY_GARDEN,
  nature: EMPTY_NATURE,
};

describe("마을 소식판", () => {
  it("세 칸: 편지·부탁·텃밭, 처음엔 모두 할 거리", () => {
    const items = newsItems(base);
    expect(items.map((i) => i.id)).toEqual(["letter", "errand", "garden"]);
    expect(newsLeft(items)).toBe(3);
    expect(items[0].line).toContain(`${"보리 선생님"}의 편지가 왔어`);
    expect(items[0].line).toContain(LETTERS[0].from === "bori" ? "보리 선생님" : "");
    expect(newsIntro(items)).toContain("하고 싶은 걸 골라");
    for (const i of items) expect(i.label.length).toBeLessThanOrEqual(8);
  });

  it("다 한 칸은 ✓, 모두 하면 마음껏 놀자", () => {
    const items = newsItems({
      ...base,
      letter: { day: today, id: LETTERS[0].id, found: true },
      errandState: { ...EMPTY_ERRAND, day: today, done: true, total: 1 },
      garden: { ...EMPTY_GARDEN, plots: [{ planted: "2026-12-15", watered: ["2026-12-15", today] }, null, null, null, null, null] },
    });
    expect(items.every((i) => i.done)).toBe(true);
    expect(newsIntro(items)).toContain("마음껏 놀자");
  });

  it("부탁: 들은 뒤엔 무엇을 할지, 다 하면 알려 주러 가자", () => {
    const asked = newsItems({ ...base, errandState: { ...base.errandState, asked: true } })[1];
    expect(asked.label).toBe("부탁 하는 중");
    const ready = newsItems({ ...base, errandState: { ...base.errandState, asked: true }, errandReady: true })[1];
    expect(ready.line).toContain("알려 주러 가자");
  });

  it("텃밭: 핀 꽃 → 물 줄 칸 → 씨앗 심기 → 씨앗 찾기", () => {
    const plot = (w: string[]) => ({ planted: w[0], watered: w });
    const g = (plots: ({ planted: string; watered: string[] } | null)[], seedsGot = 0) => ({ ...EMPTY_GARDEN, seedsGot, plots: [...plots, ...Array(6 - plots.length).fill(null)] });
    expect(gardenNews(g([plot(["a", "b", "c", "d"])]), EMPTY_NATURE, today).label).toBe("꽃이 폈어");
    expect(gardenNews(g([plot(["a"]), plot(["b"])]), EMPTY_NATURE, today).label).toBe("물 줄 칸 2");
    expect(gardenNews(g([], 1), EMPTY_NATURE, today).label).toBe("씨앗 심기");
    expect(gardenNews(g([]), EMPTY_NATURE, today).label).toBe("씨앗 찾기");
    expect(gardenNews(g([plot([today])]), EMPTY_NATURE, today).done).toBe(true);
  });

  it("소식판은 막혀 있고, 서는 자리는 갈 수 있다", () => {
    expect(blocked(...NEWSBOARD)).toBe(true);
    expect(blocked(...NEWSBOARD_STAND)).toBe(false);
    expect(findPath(reachablePoint(SPAWN, SPAWN), NEWSBOARD_STAND).length).toBeGreaterThan(0);
    expect(PLACES.find((p) => p.id === "news")?.stand).toEqual(NEWSBOARD_STAND);
  });
});
