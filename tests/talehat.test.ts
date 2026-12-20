import { describe, expect, it } from "vitest";
import { DECOR, isEarned, needText, taleHat, type DecorSnapshot } from "@/lib/decor";
import { TALE } from "@/lib/tale";

const base: DecorSnapshot = { stage: 1, books: 0, radio: 0, days: 0, schoolBadges: 0, stars: 0, checkins: 0 };

describe("꼬깔이의 모자 선물", () => {
  it("이야기 장마다 모자가 하나씩, 겹치지 않는다", () => {
    const hats = TALE.map((t) => taleHat(t.id));
    expect(hats.every(Boolean)).toBe(true);
    expect(new Set(hats.map((h) => h!.id)).size).toBe(TALE.length);
    for (const h of hats) expect(h!.part).toBe("hat");
  });
  it("그 장을 끝내야 받는다(끝낸 장 목록이 없으면 못 받음)", () => {
    const h = taleHat("t1")!;
    expect(isEarned(h, base)).toBe(false);
    expect(isEarned(h, { ...base, tales: ["t2"] })).toBe(false);
    expect(isEarned(h, { ...base, tales: ["t1"] })).toBe(true);
  });
  it("안내 문구에 장 제목과 바른 조사", () => {
    expect(needText({ tale: "t1" }, "토순이")).toBe("이야기 「눈 위의 커다란 발자국」을 끝까지 하면 꼬깔이에게 받을 수 있어.");
    expect(needText({ tale: "t6" }, "토순이")).toBe("이야기 「고마워 편지」를 끝까지 하면 꼬깔이에게 받을 수 있어.");
  });
  it("꾸미기 id가 모두 다르다", () => {
    expect(new Set(DECOR.map((d) => d.id)).size).toBe(DECOR.length);
  });
});
