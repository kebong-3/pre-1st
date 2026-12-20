import { beforeEach, describe, expect, it } from "vitest";
import { CLASS_OBJECTS } from "@/lib/classroom";
import { DECOR, earnedIds, isEarned, lookOf, needHint, newlyEarnedAtStage, type DecorSnapshot } from "@/lib/decor";
import { sanitizePersisted, useAppStore } from "@/lib/store";
import { FORBIDDEN_WORDS } from "@/lib/schema";

const zero: DecorSnapshot = { stage: 0, books: 0, radio: 0, days: 0, schoolBadges: 0, stars: 0, checkins: 0 };
const st = () => useAppStore.getState();
beforeEach(() => st().resetAll());

describe("꾸미기 구성", () => {
  it("모자 19(꼬깔이 선물 9 포함)·안경 3·목 3·가방 5·이름표 8·배경 4, id 겹침 없음", () => {
    const count = (p: string) => DECOR.filter((d) => d.part === p).length;
    expect([count("hat"), count("glasses"), count("neck"), count("bag"), count("sticker"), count("bg")]).toEqual([19, 3, 3, 5, 8, 4]);
    expect(new Set(DECOR.map((d) => d.id)).size).toBe(DECOR.length);
  });
  it("칸마다 그 칸의 모양 값이 있다", () => {
    for (const d of DECOR) expect(d[d.part === "bg" ? "bg" : d.part]).toBeTruthy();
  });
  it("조건 안내는 모두 '받을 수 있어.'로 끝나고 숫자가 맞다", () => {
    for (const d of DECOR) expect(needHint(d, "토순이")).toMatch(/받을 수 있어\.$/);
    expect(needHint(DECOR.find((d) => d.id === "hat-flower")!, "x")).toBe("그림책을 2권 끝까지 읽으면 받을 수 있어.");
    expect(needHint(DECOR.find((d) => d.id === "gl-star")!, "x")).toBe("펫 라디오를 2편 끝까지 들으면 받을 수 있어.");
  });
  it("얻을 수 있는 조건만 쓴다(그림책 2권·라디오 8편 안)", () => {
    for (const d of DECOR) {
      expect(d.need.books ?? 0).toBeLessThanOrEqual(2);
      expect(d.need.radio ?? 0).toBeLessThanOrEqual(8);
    }
  });
  it("알일 때는 아무것도 없고, 조건을 채우면 얻는다", () => {
    expect(DECOR.filter((d) => isEarned(d, zero))).toHaveLength(0);
    const all: DecorSnapshot = { stage: 4, books: 9, radio: 9, days: 9, schoolBadges: 9, stars: 999, checkins: 99, tales: ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8", "t9"] };
    expect(DECOR.every((d) => isEarned(d, all))).toBe(true);
  });
  it("안내 문구에 조사가 맞게 붙는다", () => {
    const hat = DECOR.find((d) => d.id === "hat-pink")!;
    expect(needHint(hat, "말랑이")).toBe("말랑이가 '꼬마'로 자라면 받을 수 있어.");
    expect(needHint(hat, "콩콩")).toContain("콩콩이 ");
  });
  it("단계가 오르면 새로 생긴 꾸미기", () => {
    expect(newlyEarnedAtStage(1).map((d) => d.id)).toEqual(["hat-sky", "bag-dots", "st-flower"]);
    expect(newlyEarnedAtStage(4).map((d) => d.id)).toEqual(["hat-crown", "bag-rainbow", "st-rainbow"]);
  });
});

describe("모습 계산과 저장 검증", () => {
  it("아직 못 받은 것·모르는 id는 그리지 않는다", () => {
    const look = lookOf({ hat: "hat-mint", bag: "bag-dots", sticker: "nope" }, { ...zero, stage: 1 });
    expect(look).toEqual({ hat: undefined, bag: "dots", sticker: undefined, glasses: undefined, neck: undefined, bg: undefined });
  });
  it("저장된 꾸미기: 모르는 id·다른 칸 id는 비운다", () => {
    const s = sanitizePersisted({ outfit: { hat: "bag-dots", bag: "bag-stars", sticker: "x" } });
    expect(s.outfit).toEqual({ hat: null, bag: "bag-stars", sticker: null, glasses: null, neck: null, bg: null });
  });
  it("이전 버전 꾸미기(새 칸 없음)는 새 칸을 비워 둔다, 새 칸 id도 검증", () => {
    const s = sanitizePersisted({ outfit: { hat: "hat-sky", bag: null, sticker: null } });
    expect(s.outfit).toEqual({ hat: "hat-sky", bag: null, sticker: null, glasses: null, neck: null, bg: null });
    const t = sanitizePersisted({ outfit: { hat: null, bag: null, sticker: null, glasses: "nk-scarf", neck: 3, bg: "bg-night" } });
    expect(t.outfit).toMatchObject({ glasses: null, neck: null, bg: "bg-night" });
  });
  it("새것 표시: 본 것으로 기록하면 사라지고, 중복 없이 저장", () => {
    const snap = { ...zero, stage: 1 as const };
    const ids = earnedIds(snap);
    expect(ids).toEqual(expect.arrayContaining(["hat-sky", "bag-dots", "st-flower"]));
    st().markDecorSeen(ids);
    st().markDecorSeen(ids);
    expect(st().seenDecor).toEqual(ids);
    expect(earnedIds({ ...snap, stars: 5 })).toContain("color-sky");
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
