import { describe, expect, it } from "vitest";
import { CHARACTERS } from "@/lib/cast";
import { askLines, askText, doneLine, EMPTY_ERRAND, errandIcon, errandMet, errandOf, errandShort, errandToday, thanksLines, type Errand } from "@/lib/errand";
import { EMPTY_GARDEN, FAVORITE } from "@/lib/garden";
import { EMPTY_NATURE } from "@/lib/nature";
import { sanitizePersisted } from "@/lib/store";

const days = Array.from({ length: 60 }, (_, i) => {
  const d = new Date(2026, 0, 1 + i);
  return d.toLocaleDateString("sv-SE");
});

describe("오늘의 부탁 고르기", () => {
  it("같은 날은 늘 같고, 날마다 여러 이웃·여러 부탁이 나온다", () => {
    expect(errandOf("2026-12-16", true)).toEqual(errandOf("2026-12-16", true));
    const whos = new Set(days.map((d) => errandOf(d, true).who));
    const kinds = new Set(days.map((d) => JSON.stringify(errandOf(d, true).want)));
    expect(whos.size).toBeGreaterThanOrEqual(4);
    expect(kinds.size).toBeGreaterThanOrEqual(5);
  });

  it("포포를 만나기 전에는 포포가 부탁하지 않는다", () => {
    for (const d of days) expect(errandOf(d, false).who).not.toBe("popo");
  });

  it("과일 부탁은 그 이웃이 좋아하는 과일", () => {
    for (const d of days) {
      const e = errandOf(d, true);
      if (e.want.kind === "fruit") expect(e.want.item).toBe(FAVORITE[e.who]);
    }
  });
});

describe("다 했는지", () => {
  const today = "2026-12-16";
  it("찾기: 오늘 그 종류를 하나라도 찾았으면", () => {
    const e: Errand = { who: "tori", want: { kind: "find", what: "shell" } };
    expect(errandMet(e, EMPTY_ERRAND, EMPTY_NATURE, EMPTY_GARDEN, today)).toBe(false);
    const n = { day: today, taken: ["bug:day:0", "shell:2"], found: {} };
    expect(errandMet(e, EMPTY_ERRAND, n, EMPTY_GARDEN, today)).toBe(true);
    // 어제 찾은 건 세지 않는다
    expect(errandMet(e, EMPTY_ERRAND, { ...n, day: "2026-12-15" }, EMPTY_GARDEN, today)).toBe(false);
    const dig: Errand = { who: "tori", want: { kind: "find", what: "treasure" } };
    expect(errandMet(dig, EMPTY_ERRAND, { day: today, taken: ["dig:1"], found: {} }, EMPTY_GARDEN, today)).toBe(true);
  });

  it("놀이: 오늘 한 것만", () => {
    const e: Errand = { who: "bori", want: { kind: "play", what: "goal" } };
    const s = { ...EMPTY_ERRAND, day: today, did: ["goal"] };
    expect(errandMet(e, s, EMPTY_NATURE, EMPTY_GARDEN, today)).toBe(true);
    expect(errandMet(e, { ...s, day: "2026-12-15" }, EMPTY_NATURE, EMPTY_GARDEN, today)).toBe(false);
  });

  it("과일: 오늘 그 이웃에게 선물했으면", () => {
    const e: Errand = { who: "nabi", want: { kind: "fruit", item: "peach" } };
    const g = { ...EMPTY_GARDEN, giftDay: today, giftedToday: ["nabi"] };
    expect(errandMet(e, EMPTY_ERRAND, EMPTY_NATURE, g, today)).toBe(true);
    expect(errandMet(e, EMPTY_ERRAND, EMPTY_NATURE, { ...g, giftedToday: ["bori"] }, today)).toBe(false);
  });

  it("날이 바뀌면 새로(들어준 수는 그대로)", () => {
    const s = errandToday({ day: "2026-12-15", did: ["xylo"], asked: true, done: true, total: 3 }, today);
    expect(s).toEqual({ day: today, did: [], asked: false, done: false, total: 3 });
  });
});

describe("말", () => {
  it("보리 선생님은 해요체, 다른 이웃은 반말", () => {
    expect(askText({ who: "bori", want: { kind: "play", what: "xylo" } })).toMatch(/요[.?!]$/);
    expect(askText({ who: "tori", want: { kind: "play", what: "xylo" } })).not.toMatch(/요[.?!]$/);
    expect(doneLine({ who: "bori", want: { kind: "play", what: "xylo" } })).toContain("만나요");
  });

  it("과일 조사가 맞다", () => {
    expect(askText({ who: "tori", want: { kind: "fruit", item: "peach" } })).toContain("복숭아가");
    expect(askText({ who: "nuri", want: { kind: "fruit", item: "apple" } })).toContain("사과가");
  });

  it("처음엔 인사부터, 다시 물으면 짧게", () => {
    const e: Errand = { who: "nuri", want: { kind: "find", what: "bug" } };
    expect(askLines(e, false)).toHaveLength(3);
    expect(askLines(e, true)).toHaveLength(2);
    expect(thanksLines(e).at(-1)?.who).toBe("pet");
    expect(thanksLines(e, 2)[1].text).toContain("두 개");
    expect(thanksLines(e, 1, false)[0].text).toContain("마침");
    expect(thanksLines(e, 1, false)).toHaveLength(4);
    expect(thanksLines({ who: "bori", want: e.want })[1].text).toContain("씨앗이에요");
  });

  it("칩 글자와 아이콘", () => {
    const e: Errand = { who: "ttaeng", want: { kind: "find", what: "shell" } };
    expect(errandShort(e)).toContain(CHARACTERS.ttaeng.name);
    expect(errandIcon(e.want)).toBe("🐚");
    expect(errandIcon({ kind: "fruit", item: "orange" })).toBeTruthy();
  });
});

describe("저장값 검증", () => {
  it("망가진 부탁 기록은 비우고, 모르는 놀이는 뺀다", () => {
    expect(sanitizePersisted({ errand: "x" }).errand).toEqual(EMPTY_ERRAND);
    const s = sanitizePersisted({ errand: { day: "2026-12-16", did: ["goal", "hack", "goal"], asked: true, done: "yes", total: 2 } }).errand;
    expect(s).toEqual({ day: "2026-12-16", did: ["goal"], asked: true, done: false, total: 2 });
  });
});
