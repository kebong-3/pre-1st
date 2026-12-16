import { describe, expect, it } from "vitest";
import { EMPTY_ERRAND } from "@/lib/errand";
import { EMPTY_GARDEN } from "@/lib/garden";
import { EMPTY_NATURE } from "@/lib/nature";
import { SHELF_ORDER, shelfIntro, shelfItems, type ShelfSource } from "@/lib/shelf";

const empty: ShelfSource = { garden: EMPTY_GARDEN, nature: EMPTY_NATURE, errand: EMPTY_ERRAND, starsFound: [], lettersRead: [] };

describe("펫 방 선반", () => {
  it("처음엔 8칸 모두 비어 있고, 빈 칸은 어디서 얻는지 알려 준다", () => {
    const items = shelfItems(empty);
    expect(items.map((i) => i.slot)).toEqual(SHELF_ORDER);
    expect(items.every((i) => !i.filled)).toBe(true);
    for (const i of items) expect(i.line).toMatch(/여기에/);
    expect(shelfIntro(items, "콩콩")).toContain("콩콩의 선반이 비어 있어");
  });

  it("마을에서 모은 것이 저절로 놓인다", () => {
    const items = shelfItems({
      garden: { ...EMPTY_GARDEN, bloomed: 3 },
      nature: { day: "", taken: [], found: { conch: 1, scallop: 2, ladybug: 1, crab: 4, acorn: 1 } },
      errand: { ...EMPTY_ERRAND, total: 2 },
      starsFound: ["star", "heart"],
      lettersRead: ["bori-1", "popo-1"],
    });
    const by = Object.fromEntries(items.map((i) => [i.slot, i]));
    expect(items.every((i) => i.filled)).toBe(true);
    expect(by.sunflower.label).toBe("해바라기 3송이");
    expect(by.stars.label).toContain("하트");
    expect(by.letter.line).toContain("포포의 편지야");
    expect(by.shell.label).toBe("가리비 껍데기");
    expect(by.bug.line).toBe("돋보기로 본 무당벌레를 그림으로 그려 뒀어. 무당벌레는 식물을 아프게 하는 진딧물을 먹어 줘.");
    expect(by.fish.line).toContain("물가에서 본 꽃게를");
    expect(by.errand.label).toBe("고마워 카드 2장");
    expect(shelfIntro(items, "콩콩")).toContain("꽉 찼어");
  });

  it("과일만 있으면 선반은 비어 있다(과일은 선물·씨앗용)", () => {
    const items = shelfItems({ ...empty, nature: { day: "", taken: [], found: { apple: 5 } } });
    expect(items.filter((i) => i.filled)).toEqual([]);
    expect(shelfIntro(shelfItems({ ...empty, starsFound: ["fish"] }), "콩콩")).toContain("1가지");
  });
});
