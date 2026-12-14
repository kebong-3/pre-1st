import { beforeEach, describe, expect, it } from "vitest";
import { CLASS_OBJECTS } from "@/lib/classroom";
import { DECOR, isEarned, lookOf, needHint, newlyEarnedAtStage, type DecorSnapshot } from "@/lib/decor";
import { sanitizePersisted, useAppStore } from "@/lib/store";
import { FORBIDDEN_WORDS } from "@/lib/schema";

const zero: DecorSnapshot = { stage: 0, books: 0, radio: 0, days: 0, schoolBadges: 0, stars: 0, checkins: 0 };
const st = () => useAppStore.getState();
beforeEach(() => st().resetAll());

describe("꾸미기 구성", () => {
  it("모자 3·가방 3·이름표 6", () => {
    const count = (p: string) => DECOR.filter((d) => d.part === p).length;
    expect([count("hat"), count("bag"), count("sticker")]).toEqual([3, 3, 6]);
  });
  it("알일 때는 아무것도 없고, 조건을 채우면 얻는다", () => {
    expect(DECOR.filter((d) => isEarned(d, zero))).toHaveLength(0);
    const all: DecorSnapshot = { stage: 4, books: 9, radio: 9, days: 9, schoolBadges: 9, stars: 999, checkins: 99 };
    expect(DECOR.every((d) => isEarned(d, all))).toBe(true);
  });
  it("안내 문구에 조사가 맞게 붙는다", () => {
    const hat = DECOR.find((d) => d.id === "hat-pink")!;
    expect(needHint(hat, "말랑이")).toBe("말랑이가 '꼬마'로 자라면 받을 수 있어.");
    expect(needHint(hat, "콩콩")).toContain("콩콩이 ");
  });
  it("단계가 오르면 새로 생긴 꾸미기", () => {
    expect(newlyEarnedAtStage(1).map((d) => d.id)).toEqual(["hat-sky", "bag-dots", "st-flower"]);
  });
});

describe("모습 계산과 저장 검증", () => {
  it("아직 못 받은 것·모르는 id는 그리지 않는다", () => {
    const look = lookOf({ hat: "hat-mint", bag: "bag-dots", sticker: "nope" }, { ...zero, stage: 1 });
    expect(look).toEqual({ hat: undefined, bag: "dots", sticker: undefined });
  });
  it("저장된 꾸미기: 모르는 id·다른 칸 id는 비운다", () => {
    const s = sanitizePersisted({ outfit: { hat: "bag-dots", bag: "bag-stars", sticker: "x" } });
    expect(s.outfit).toEqual({ hat: null, bag: "bag-stars", sticker: null });
  });
  it("setOutfit도 같은 검증을 거친다", () => {
    st().setOutfit("hat", "st-flower");
    expect(st().outfit.hat).toBeNull();
    st().setOutfit("sticker", "st-flower");
    expect(st().outfit.sticker).toBe("st-flower");
  });
});

describe("자유 교실", () => {
  it("사물 8개 이상, 대사에 금지어 없음, 위치는 화면 안", () => {
    expect(CLASS_OBJECTS.length).toBeGreaterThanOrEqual(8);
    for (const o of CLASS_OBJECTS) {
      expect(o.x).toBeGreaterThanOrEqual(8);
      expect(o.x).toBeLessThanOrEqual(92);
      for (const l of o.lines) for (const w of FORBIDDEN_WORDS) expect(l).not.toContain(w);
    }
  });
});
