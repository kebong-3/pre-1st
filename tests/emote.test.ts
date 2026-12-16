import { describe, expect, it } from "vitest";
import { EMOTE_COOLDOWN, EMOTE_MS, EMPTY_EMOTE, emoteProgress, nearestTarget, stepEmote, type EmoteTarget } from "@/lib/emote";
import { EMPTY_GARDEN, rainLine, rainWater, tendLine, BLOOM_DAYS, type GardenState } from "@/lib/garden";

const T: EmoteTarget[] = [
  { key: "cat", kind: "heart", pos: [0, 0], r: 3 },
  { key: "bug", kind: "find", pos: [10, 0], r: 2 },
];

describe("펫 말풍선", () => {
  it("가까운 대상만 고른다", () => {
    expect(nearestTarget([1, 0], T)?.key).toBe("cat");
    expect(nearestTarget([9, 0], T)?.key).toBe("bug");
    expect(nearestTarget([5, 0], T)).toBeNull();
  });

  it("들어설 때 한 번 뜨고 머무는 동안 다시 뜨지 않는다", () => {
    const a = stepEmote(EMPTY_EMOTE, [1, 0], T, 1000);
    expect(a.kind).toBe("heart");
    expect(emoteProgress(a, 1000 + EMOTE_MS / 2)).toBeGreaterThan(0);
    expect(emoteProgress(a, 1000 + EMOTE_MS + 1)).toBe(-1);
    const b = stepEmote(a, [1.5, 0], T, 2000);
    expect(b).toBe(a);
  });

  it("경계에서 깜빡이지 않고, 잠깐 떠났다 와도 바로 다시 뜨지 않는다", () => {
    const a = stepEmote(EMPTY_EMOTE, [2.9, 0], T, 0);
    const edge = stepEmote(a, [3.3, 0], T, 100); // 범위 조금 밖: 아직 곁
    expect(edge.inside).toBe("cat");
    const away = stepEmote(edge, [5, 0], T, 200);
    expect(away.inside).toBeNull();
    const back = stepEmote(away, [1, 0], T, 3000);
    expect(back.at).toBe(0);
    const later = stepEmote(stepEmote(back, [5, 0], T, 4000), [1, 0], T, EMOTE_COOLDOWN + 10);
    expect(later.at).toBe(EMOTE_COOLDOWN + 10);
  });

  it("다른 대상으로 옮기면 그 대상 것이 뜬다", () => {
    const a = stepEmote(EMPTY_EMOTE, [1, 0], T, 0);
    const b = stepEmote(a, [9, 0], T, 500);
    expect(b.kind).toBe("find");
  });
});

describe("비·눈 오는 날 텃밭", () => {
  const g: GardenState = {
    ...EMPTY_GARDEN,
    plots: [
      { planted: "2026-12-10", watered: ["2026-12-10"] },
      { planted: "2026-12-15", watered: ["2026-12-15", "2026-12-16"] },
      { planted: "2026-12-01", watered: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"] },
      null,
      null,
      null,
    ],
  };

  it("아직 안 핀, 오늘 물 안 준 칸만 물을 준다", () => {
    const r = rainWater(g, "2026-12-16");
    expect(r.n).toBe(1);
    expect(r.next.plots[0]?.watered).toContain("2026-12-16");
    expect(r.next.plots[2]?.watered).toHaveLength(BLOOM_DAYS);
    expect(r.next.plots[3]).toBeNull();
  });

  it("하루에 한 번: 두 번째는 그대로", () => {
    const once = rainWater(g, "2026-12-16").next;
    const twice = rainWater(once, "2026-12-16");
    expect(twice.n).toBe(0);
    expect(twice.next).toBe(once);
  });

  it("비와 눈은 말이 다르다", () => {
    expect(rainLine("rain", 2)).toContain("비");
    expect(rainLine("snow", 1)).toContain("눈");
    expect(tendLine("rested", 2, "rain")).toContain("비");
    expect(tendLine("rested", 2, null)).toContain("물을 충분히");
  });
});
