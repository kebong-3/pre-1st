import { describe, expect, it } from "vitest";
import { makeMenu, menuLine, nextMenu, SIDES, SOUPS, vegCheer, VEGS } from "@/lib/lunchMenu";
import { seeded } from "@/lib/village";

describe("급식 놀이: 판마다 바뀌는 메뉴", () => {
  it("국·반찬·채소 모두 여러 가지가 나온다", () => {
    const rnd = seeded(3);
    const menus = Array.from({ length: 80 }, () => makeMenu(rnd));
    expect(new Set(menus.map((m) => m.soup.id)).size).toBe(SOUPS.length);
    expect(new Set(menus.map((m) => m.side.id)).size).toBe(SIDES.length);
    expect(new Set(menus.map((m) => m.veg.id)).size).toBe(VEGS.length);
  });
  it("한 번 더 하면 국·반찬·채소가 바로 전 판과 다르다", () => {
    const rnd = seeded(9);
    let prev = nextMenu(rnd);
    for (let i = 0; i < 30; i++) {
      const m = nextMenu(rnd);
      expect(m.soup.id).not.toBe(prev.soup.id);
      expect(m.side.id).not.toBe(prev.side.id);
      expect(m.veg.id).not.toBe(prev.veg.id);
      prev = m;
    }
  });
  it("식단표 말: 조사가 맞다(당근이야 / 가지야)", () => {
    const base = { soup: SOUPS[0], side: SIDES[0] };
    expect(menuLine({ ...base, veg: VEGS.find((v) => v.id === "carrot")! })).toBe("오늘 급식은 밥, 미역국, 닭고기 구이, 그리고 한 입 도전 당근이야.");
    expect(menuLine({ ...base, veg: VEGS.find((v) => v.id === "eggplant")! })).toContain("한 입 도전 가지야.");
    expect(vegCheer({ ...base, veg: VEGS[0] })).toContain("브로콜리 한 입 도전!");
  });
  it("모든 음식에 이름과 그림이 있고 id가 겹치지 않는다", () => {
    for (const list of [SIDES, VEGS]) {
      expect(new Set(list.map((f) => f.id)).size).toBe(list.length);
      for (const f of list) expect(f.name && f.emoji).toBeTruthy();
    }
    for (const s of SOUPS) expect(s.bits.length).toBe(2);
  });
});
