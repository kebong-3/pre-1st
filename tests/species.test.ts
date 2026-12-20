import { beforeEach, describe, expect, it } from "vitest";
import { COLOR_NEED, COLOR_ORDER, meetsNeed, needText, type DecorSnapshot } from "@/lib/decor";
import { PALETTES, PetColorSchema, STARTER_COLORS } from "@/lib/pet";
import { FORBIDDEN_WORDS } from "@/lib/schema";
import { SPECIES, SPECIES_ORDER, SpeciesSchema } from "@/lib/species";
import { sanitizePersisted, useAppStore } from "@/lib/store";

const st = () => useAppStore.getState();
beforeEach(() => st().resetAll());
const zero: DecorSnapshot = { stage: 0, books: 0, radio: 0, days: 0, schoolBadges: 0, stars: 0, checkins: 0 };

describe("동물 친구", () => {
  it("15종 + 말랑이, 고르기 순서에 모두 한 번씩", () => {
    expect(SPECIES_ORDER).toHaveLength(16);
    expect(new Set(SPECIES_ORDER)).toEqual(new Set(SpeciesSchema.options));
  });
  it("이름 후보 3개씩, 서로 다르고 12자 이하, 금지어 없음", () => {
    for (const sp of SPECIES_ORDER) {
      const m = SPECIES[sp];
      expect(new Set(m.names).size).toBe(3);
      for (const n of m.names) expect(n.length).toBeLessThanOrEqual(12);
      for (const t of [m.intro, m.label, m.snack.label, ...m.names]) for (const w of FORBIDDEN_WORDS) expect(t).not.toContain(w);
    }
  });
  it("동물을 골라 만들고, 나중에 동물·색을 바꿔도 성장은 그대로", () => {
    st().createPet("야옹이", "mint", "cat");
    expect(st().pet?.species).toBe("cat");
    useAppStore.setState({ xp: 120 });
    st().setPetForm("dino", "lavender");
    expect(st().pet).toMatchObject({ name: "야옹이", species: "dino", color: "lavender" });
    expect(st().xp).toBe(120);
  });
  it("모르는 동물·색으로는 바뀌지 않는다", () => {
    st().createPet("콩콩이", "peach");
    // @ts-expect-error 잘못된 값 시험
    st().setPetForm("dragon", "peach");
    // @ts-expect-error 잘못된 값 시험
    st().setPetForm("cat", "gold");
    expect(st().pet).toMatchObject({ species: "mochi", color: "peach" });
  });
});

describe("이전 저장값 호환", () => {
  it("동물 없이 저장된 펫은 말랑이로", () => {
    const s = sanitizePersisted({ pet: { name: "말랑이", color: "mint", hatchedAt: "2026-01-01T00:00:00Z" } });
    expect(s.pet).toEqual({ name: "말랑이", color: "mint", species: "mochi", hatchedAt: "2026-01-01T00:00:00Z" });
  });
  it("모르는 동물이어도 펫을 잃지 않고 말랑이로", () => {
    const s = sanitizePersisted({ pet: { name: "말랑이", color: "mint", species: "dragon", hatchedAt: "x" } });
    expect(s.pet?.species).toBe("mochi");
    expect(s.pet?.name).toBe("말랑이");
  });
});

describe("몸 색", () => {
  it("색 8가지, 처음 3색은 바로, 나머지는 조건", () => {
    expect(PetColorSchema.options).toHaveLength(8);
    expect(COLOR_ORDER).toHaveLength(8);
    for (const c of COLOR_ORDER) expect(PALETTES[c]).toBeDefined();
    for (const c of STARTER_COLORS) expect(meetsNeed(COLOR_NEED[c], zero)).toBe(true);
    const locked = COLOR_ORDER.filter((c) => !meetsNeed(COLOR_NEED[c], zero));
    expect(locked).toEqual(["sky", "lemon", "cocoa", "snow", "tangerine"]);
    for (const c of locked) expect(needText(COLOR_NEED[c], "토순이")).toMatch(/받을 수 있어\.$/);
  });
});
