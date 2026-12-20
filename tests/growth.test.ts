import { beforeEach, describe, expect, it } from "vitest";
import { gainsBetween } from "@/lib/growth";
import { lookOf } from "@/lib/decor";
import { sanitizePersisted, useAppStore } from "@/lib/store";
import { SPECIES_ORDER } from "@/lib/species";
import { FORBIDDEN_WORDS } from "@/lib/schema";

const st = () => useAppStore.getState();
beforeEach(() => st().resetAll());

describe("성장하면 새로 생긴 것", () => {
  it("꼬마가 되면 새싹과 동물마다 다른 모습이 생긴다", () => {
    expect(gainsBetween(1, 2, "dino").map((g) => g.label)).toEqual(expect.arrayContaining(["머리 위 새싹", "등 뿔"]));
    expect(gainsBetween(1, 2, "chick").map((g) => g.label)).toContain("작은 날개");
  });
  it("꾸미기 선물도 함께, 두 단계를 한 번에 올라도 빠짐없이·겹침 없이", () => {
    const labels = gainsBetween(0, 2, "cat").map((g) => g.label);
    expect(labels).toEqual(expect.arrayContaining(["반짝이는 눈", "하늘색 모자", "머리 위 새싹", "분홍 모자"]));
    expect(new Set(labels).size).toBe(labels.length);
    expect(gainsBetween(3, 4, "bear").map((g) => g.label)).toContain("반짝 왕관");
  });
  it("모든 동물·단계 안내에 금지어가 없다", () => {
    for (const sp of SPECIES_ORDER)
      for (const g of gainsBetween(0, 4, sp)) for (const w of FORBIDDEN_WORDS) expect(g.label).not.toContain(w);
  });
});

describe("성장 앨범", () => {
  it("성장 화면을 닫으면 그때 모습으로 기념 사진이 생긴다(같은 단계는 한 번만)", () => {
    st().createPet("토순이", "mint", "bunny");
    // 알을 고르면 바로 깨어나 첫 사진(아기)이 생긴다
    expect(st().album).toHaveLength(1);
    expect(st().album[0]).toMatchObject({ stage: 1, species: "bunny", color: "mint" });
    st().setOutfit("hat", "hat-sky");
    useAppStore.setState({ levelUp: { from: 1, to: 2 } });
    st().dismissLevelUp();
    expect(st().levelUp).toBeNull();
    expect(st().album).toHaveLength(2);
    expect(st().album[1]).toMatchObject({ stage: 2, species: "bunny", color: "mint", outfit: { hat: "hat-sky" } });
    useAppStore.setState({ levelUp: { from: 1, to: 2 } });
    st().dismissLevelUp();
    expect(st().album).toHaveLength(2);
  });
  it("앨범 사진은 받았는지 다시 따지지 않고 그때 꾸민 그대로 그린다", () => {
    expect(lookOf({ hat: "hat-crown", bag: null, sticker: null, glasses: null, neck: null, bg: "bg-night" }).hat?.shape).toBe("crown");
  });
  it("저장값 복구: 깨진 사진은 빼고, 같은 단계 겹침 제거, 모르는 동물은 말랑이", () => {
    const s = sanitizePersisted({
      album: [
        { stage: 1, at: "2026-12-01T00:00:00Z", species: "bunny", color: "mint", outfit: { hat: "nope", bag: null, sticker: null } },
        { stage: 1, at: "2026-12-02T00:00:00Z", species: "cat", color: "mint", outfit: {} },
        { stage: 9, at: "x", species: "cat", color: "mint", outfit: {} },
        { stage: 2, at: "2026-12-03T00:00:00Z", species: "dragon", color: "peach", outfit: null },
        "사진",
      ],
    });
    expect(s.album.map((a) => [a.stage, a.species])).toEqual([
      [1, "bunny"],
      [2, "mochi"],
    ]);
    expect(s.album[0].outfit.hat).toBeNull();
    expect(sanitizePersisted({ album: "많이" }).album).toEqual([]);
  });
});

describe("기념 사진 꾸미기", () => {
  it("넘긴 꾸미기(받은 것만)로 찍고, 모르는 id는 빈 칸", () => {
    st().createPet("콩이", "peach", "chick");
    st().setOutfit("hat", "hat-crown");
    useAppStore.setState({ levelUp: { from: 1, to: 2 } });
    st().dismissLevelUp({ hat: null, neck: "nk-scarf", bg: "없는거" });
    expect(st().album[1].outfit).toEqual({ hat: null, bag: null, sticker: null, glasses: null, neck: "nk-scarf", bg: null });
  });
});
