import { describe, expect, it } from "vitest";
import { scenarios } from "@/lib/content";
import { localDateKey } from "@/lib/pet";
import { areaCounts } from "@/lib/recommend";
import { playSummary } from "@/lib/report";
import { CHAPTERS } from "@/lib/story";

const dayOf = (iso: string) => localDateKey(new Date(iso));

describe("보호자 리포트 집계(한 기준)", () => {
  const now = new Date(2026, 11, 21, 10, 0);
  const at = now.toISOString();
  const today = localDateKey(now);
  const log = [
    { kind: "story", id: CHAPTERS[0].id, at, stars: 1 },
    { kind: "scenario", id: scenarios[0].id, at, stars: 3 },
    { kind: "quest", id: "math", subject: "math", at, stars: 2 },
    { kind: "life", id: "bag", at, stars: 1 },
    { kind: "life", id: "bag", at, stars: 0 },
    { kind: "checklist", id: "x", at, stars: 0 },
  ];

  it("이야기·생활 놀이·공부 놀이가 빠짐없이, 같은 것은 한 번만 세진다", () => {
    const s = playSummary(log, [today], dayOf);
    expect(s.stories.map((x) => x.kind).sort()).toEqual(["scenario", "story"]);
    expect(s.stories.find((x) => x.kind === "story")?.title).toBe(CHAPTERS[0].title);
    expect(s.life).toEqual([{ id: "bag", title: "책가방 싸기" }]);
    expect(s.quests).toEqual({ math: 1 });
    expect(s.stars).toBe(7);
    expect(s.any).toBe(true);
  });

  it("다른 날 기록은 들어가지 않는다", () => {
    expect(playSummary(log, ["2026-01-01"], dayOf).any).toBe(false);
  });

  it("주간 영역 집계에 생활 놀이·마을 이야기도 들어간다(예전엔 빠져서 '기록 없음')", () => {
    const c = areaCounts([{ kind: "life", id: "bag", at }, { kind: "story", id: "tale-t1", at }], [today]);
    expect(c.life).toBe(1);
    expect(c.emotion).toBe(1);
  });
});
