import { describe, expect, it } from "vitest";
import { collectLine, growLine, growthGaugeText, KID_REWARDS, openRewardPanel, rewardChips, rewardPanelOpen, rewardTitle, subscribeRewardPanel } from "@/lib/rewards";
import { questDoneCount } from "@/lib/quest";

describe("보상 보이기 규칙", () => {
  it("아이가 구분하는 보상은 별·하트 두 가지", () => {
    expect(Object.keys(KID_REWARDS)).toEqual(["star", "heart"]);
  });

  it("칩은 별·하트만, 0이면 빠진다", () => {
    expect(rewardChips({ stars: 1 })).toEqual([{ kind: "star", emoji: "⭐", text: "별 1개" }]);
    expect(rewardChips({ stars: 0, hearts: 3 }).map((c) => c.kind)).toEqual(["heart"]);
    expect(rewardChips({})).toEqual([]);
  });

  it("큰 한 줄: 조사까지 맞게", () => {
    expect(rewardTitle({ stars: 1 })).toBe("별 1개를 받았어!");
    expect(rewardTitle({ stars: 2, hearts: 1 })).toBe("별 2개, 하트 1개를 받았어!");
    expect(rewardTitle({})).toBe("또 해냈어!");
  });

  it("성장은 숫자 없이", () => {
    expect(growLine("콩콩", true)).toBe("콩콩도 쑥 자랐어!");
    expect(growLine(null, true)).toBe("펫도 쑥 자랐어!");
    expect(growLine("콩콩", false)).toBeNull();
    for (const [r, left] of [[0.1, 30], [0.8, 5], [1, 0]] as const) expect(growthGaugeText(r, left)).not.toMatch(/\d/);
  });

  it("모은 것은 한 줄로(수첩·도감)", () => {
    expect(collectLine({ what: "스티커", name: "손 씻기", where: "수첩" })).toBe("수첩에 「손 씻기」 스티커를 붙였어");
    expect(collectLine({ what: "도장", name: "하루 완주", where: "수첩" })).toBe("수첩에 「하루 완주」 도장을 찍었어");
    expect(collectLine({ what: "요정", name: "손 씻기 요정", where: "도감" })).toBe("도감에 「손 씻기 요정」 요정이 들어갔어");
  });

  it("보상 패널이 떠 있는 동안만 열림으로 센다(두 번 닫아도 안전)", () => {
    let calls = 0;
    const off = subscribeRewardPanel(() => calls++);
    expect(rewardPanelOpen()).toBe(false);
    const close = openRewardPanel();
    expect(rewardPanelOpen()).toBe(true);
    close();
    close();
    expect(rewardPanelOpen()).toBe(false);
    expect(calls).toBe(2);
    off();
  });
});

describe("공부 놀이 과목별 해 본 수", () => {
  it("기록에서 문제 수를 읽고, 없거나 깨졌으면 0", () => {
    const at = "2026-01-01T00:00:00.000Z";
    expect(questDoneCount({ math: { correct: 7, total: 20, lastPlayedAt: at } }, "math")).toBe(20);
    expect(questDoneCount({ math: { correct: 7, total: 20, lastPlayedAt: at } }, "korean")).toBe(0);
    expect(questDoneCount(undefined, "english")).toBe(0);
    expect(questDoneCount({ life: { correct: 0, total: Number.NaN, lastPlayedAt: at } }, "life")).toBe(0);
  });
});
