import { describe, expect, it } from "vitest";
import { EMPTY_ERRAND } from "@/lib/errand";
import { EMPTY_GARDEN } from "@/lib/garden";
import { neighborCards, neighborLine, NEIGHBORS, sunflowerRow, villageIntro, villageReport } from "@/lib/villageBook";
import { CHARACTERS } from "@/lib/cast";

describe("마을 살이 기록", () => {
  it("이웃 6명 모두 나오고, 선물한 이웃만 좋아하는 과일을 안다", () => {
    expect([...NEIGHBORS].sort()).toEqual(Object.keys(CHARACTERS).sort());
    const cards = neighborCards({ ...EMPTY_GARDEN, gifts: { tori: 2 } });
    const tori = cards.find((c) => c.id === "tori")!;
    expect(tori.favorite).toBeTruthy();
    expect(neighborLine(tori)).toContain("2번");
    const bori = cards.find((c) => c.id === "bori")!;
    expect(bori.favorite).toBeNull();
    expect(neighborLine(bori)).toContain("선물해 볼까");
  });

  it("해바라기 줄은 10송이까지", () => {
    expect(sunflowerRow(0)).toBe(0);
    expect(sunflowerRow(4)).toBe(4);
    expect(sunflowerRow(37)).toBe(10);
  });

  it("첫 줄: 아무것도 없으면 방법을, 있으면 한 일을", () => {
    expect(villageIntro(EMPTY_GARDEN, EMPTY_ERRAND)).toContain("선물하고");
    const one = villageIntro({ ...EMPTY_GARDEN, bloomed: 2 }, EMPTY_ERRAND);
    expect(one).toContain("해바라기 2송이를 피웠어.");
    const all = villageIntro({ ...EMPTY_GARDEN, bloomed: 1, gifts: { nabi: 1, nuri: 3 } }, { ...EMPTY_ERRAND, total: 4 });
    expect(all).toBe("해바라기 1송이를 피웠고, 이웃 2명에게 선물했고, 부탁을 4번 들어줬어. 멋진 마을 친구야!");
    expect(villageIntro({ ...EMPTY_GARDEN, gifts: { nabi: 1 } }, EMPTY_ERRAND)).toContain("이웃 1명에게 선물했어.");
  });
});

describe("보호자 리포트 마을 살이", () => {
  it("기록이 없으면 비어 있고, 있으면 한 줄씩 + 최근 편지 질문", () => {
    expect(villageReport({ garden: EMPTY_GARDEN, errand: EMPTY_ERRAND, starsFound: [], lettersRead: [] })).toEqual({ lines: [], ask: null });
    const r = villageReport({ garden: { ...EMPTY_GARDEN, bloomed: 1, gifts: { tori: 2 } }, errand: { ...EMPTY_ERRAND, total: 3 }, starsFound: ["heart"], lettersRead: ["bori-1", "popo-2"] });
    expect(r.lines).toHaveLength(5);
    expect(r.lines.join(" ")).not.toMatch(/평균|친구들보다|순위|점수/);
    expect(r.ask).toEqual({ from: "포포", text: "우유갑은 어떻게 여는 거야? 보여 줄래?" });
  });
});
