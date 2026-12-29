import { beforeEach, describe, expect, it } from "vitest";
import type { VillageId } from "@/lib/cast";
import {
  basketItems,
  basketLine,
  BLOOM_DAYS,
  canGift,
  EMPTY_GARDEN,
  FAVORITE,
  fruitLeft,
  giftLines,
  giveFruit,
  pickGift,
  plotStage,
  PLOTS,
  seedsLeft,
  tendLine,
  tendPlot,
  type GardenState,
} from "@/lib/garden";
import { EMPTY_NATURE, type NatureState } from "@/lib/nature";
import { localDateKey } from "@/lib/pet";
import { GOAL_AIM, inGoal, kickPlan, kickToward, stepBall, type Ball } from "@/lib/playthings";
import { sanitizePersisted, useAppStore } from "@/lib/store";
import { blocked, BUILDINGS, dist, findPath, GARDEN, lineClear, PLACES, PLAY, plotPos, plotStand, SPAWN, type Vec2 } from "@/lib/village";

const nat = (found: Record<string, number>): NatureState => ({ ...EMPTY_NATURE, found });
const D1 = "2026-12-01";
const D2 = "2026-12-02";

describe("이웃에게 과일 선물", () => {
  it("과일이 없으면 줄 수 없고, 있으면 좋아하는 과일부터 준다", () => {
    expect(pickGift(nat({}), EMPTY_GARDEN, "bori")).toBeNull();
    expect(giveFruit(nat({ acorn: 3 }), EMPTY_GARDEN, D1, "bori")).toBeNull();
    const n = nat({ apple: 1, orange: 5 });
    expect(pickGift(n, EMPTY_GARDEN, "bori")).toBe(FAVORITE.bori);
    // 좋아하는 게 없으면 가장 많은 것
    expect(pickGift(n, EMPTY_GARDEN, "tori")).toBe("orange");
  });

  it("이웃마다 하루 한 번, 답례로 씨앗 하나. 다음 날 또 줄 수 있다", () => {
    const n = nat({ apple: 2, peach: 2, orange: 2 });
    const r = giveFruit(n, EMPTY_GARDEN, D1, "nabi")!;
    expect(r).toMatchObject({ fruit: "peach", favorite: true, firstEver: true });
    expect(r.next.seedsGot).toBe(1);
    expect(fruitLeft(n, r.next, "peach")).toBe(1);
    expect(seedsLeft(n, r.next)).toBe(1);
    expect(canGift(n, r.next, D1, "nabi")).toBe(false);
    expect(giveFruit(n, r.next, D1, "nabi")).toBeNull();
    // 다른 이웃은 오늘도 된다
    const r2 = giveFruit(n, r.next, D1, "popo")!;
    expect(r2.firstEver).toBe(false);
    expect(r2.next.giftedToday).toEqual(["nabi", "popo"]);
    // 다음 날은 다시
    expect(canGift(n, r2.next, D2, "nabi")).toBe(true);
    const r3 = giveFruit(n, r2.next, D2, "nabi")!;
    expect(r3.next.giftedToday).toEqual(["nabi"]);
    expect(fruitLeft(n, r3.next, "peach")).toBe(0);
  });

  it("바구니가 비면 더 줄 수 없다(찾은 것보다 많이 주지 않는다)", () => {
    const n = nat({ apple: 1 });
    let g: GardenState = EMPTY_GARDEN;
    const ids: VillageId[] = ["bori", "popo", "tori"];
    const given = ids.map((id) => {
      const r = giveFruit(n, g, D1, id);
      if (r) g = r.next;
      return !!r;
    });
    expect(given).toEqual([true, false, false]);
    expect(fruitLeft(n, g, "apple")).toBe(0);
  });

  it("고맙다는 말은 조사가 맞고, 펫이 텃밭으로 이끈다", () => {
    expect(giftLines("popo", "orange", true)[0].text).toContain("귤! 내가 제일 좋아하는");
    expect(giftLines("bori", "orange", false)[0].text).toContain("귤을 나한테");
    expect(giftLines("bori", "apple", false)[0].text).toContain("사과를 나한테");
    expect(giftLines("bori", "apple", true).at(-1)).toMatchObject({ who: "pet" });
  });
});

describe("학교 텃밭 해바라기", () => {
  it("씨앗이 없으면 심을 수 없다고 알려 준다", () => {
    const r = tendPlot(nat({}), EMPTY_GARDEN, D1, 0);
    expect(r.kind).toBe("noSeed");
    expect(r.next).toBe(EMPTY_GARDEN);
    expect(tendLine("noSeed", 0)).toContain("이웃에게");
  });

  it("심으면 싹, 물 준 날마다 한 단계, 하루에 두 번은 안 자란다, 시들지 않는다", () => {
    const n = nat({ seed: 1 });
    let r = tendPlot(n, EMPTY_GARDEN, D1, 2);
    expect(r).toMatchObject({ kind: "plant", stage: 1 });
    expect(seedsLeft(n, r.next)).toBe(0);
    r = tendPlot(n, r.next, D1, 2);
    expect(r).toMatchObject({ kind: "rested", stage: 1 });
    // 며칠 건너뛰어도 그대로 기다린다
    const days = ["2026-12-05", "2026-12-09", "2026-12-20"];
    const stages = days.map((d) => {
      r = tendPlot(n, r.next, d, 2);
      return r.stage;
    });
    expect(stages).toEqual([2, 3, 4]);
    expect(r.kind).toBe("water");
    expect(tendLine("water", 4)).toContain("활짝");
    expect(tendLine("water", 2)).toContain("초록 잎이");
    expect(tendLine("water", 3)).toContain("꽃봉오리가");
    expect(plotStage(r.next.plots[2])).toBe(BLOOM_DAYS);
  });

  it("핀 해바라기를 톡 하면 씨앗 둘을 받고 칸이 빈다", () => {
    const n = nat({ seed: 1 });
    let g = tendPlot(n, EMPTY_GARDEN, D1, 0).next;
    for (const d of ["2026-12-02", "2026-12-03", "2026-12-04"]) g = tendPlot(n, g, d, 0).next;
    const h = tendPlot(n, g, "2026-12-05", 0);
    expect(h).toMatchObject({ kind: "harvest", firstBloom: true });
    expect(h.next.plots[0]).toBeNull();
    expect(seedsLeft(n, h.next)).toBe(2);
    expect(h.next.bloomed).toBe(1);
  });
});

describe("텃밭·골대 자리", () => {
  const walk = (from: Vec2, to: Vec2) => {
    let cur = from;
    for (const wp of findPath(from, to)) {
      expect(lineClear(cur, wp)).toBe(true);
      cur = wp;
    }
    return cur;
  };

  it("텃밭 칸은 밭 안에 있고, 칸마다 돌볼 자리까지 걸어갈 수 있다", () => {
    for (let i = 0; i < PLOTS; i++) {
      const p = plotPos(i);
      expect(Math.abs(p[0] - GARDEN.pos[0])).toBeLessThan(GARDEN.half[0]);
      expect(Math.abs(p[1] - GARDEN.pos[1])).toBeLessThan(GARDEN.half[1]);
      expect(blocked(...p)).toBe(true); // 밭은 밟지 않는다
      const s = plotStand(i);
      expect(blocked(...s)).toBe(false);
      expect(dist(walk(SPAWN, s), s)).toBeLessThan(0.6);
      expect(dist(s, p)).toBeLessThan(1.3 + 1);
    }
  });

  it("공 자리에서 공을 톡톡 차면 몇 번 안에 골인한다", () => {
    expect(blocked(...PLAY.ball)).toBe(false);
    expect(inGoal(PLAY.ball)).toBe(false);
    expect(inGoal(GOAL_AIM)).toBe(true);
    let b: Ball = { pos: [...PLAY.ball] as Vec2, vel: [0, 0] };
    let kicks = 0;
    let scored = false;
    for (; kicks < 4 && !scored; kicks++) {
      const p = kickPlan(b.pos, SPAWN);
      b = kickToward(b, p.dir, p.power);
      for (let t = 0; t < 600; t++) {
        b = stepBall(b, 1 / 60);
        if (inGoal(b.pos)) {
          scored = true;
          break;
        }
        if (b.vel[0] === 0 && b.vel[1] === 0) break;
      }
    }
    expect(scored).toBe(true);
    expect(kicks).toBeLessThanOrEqual(2);
  });

  it("골대가 멀면 펫 반대쪽으로 찬다", () => {
    const far: Vec2 = [-10, 5];
    const p = kickPlan(far, [-11, 5]);
    expect(p.dir[0]).toBeCloseTo(1, 5);
    expect(p.power).toBe(7.5);
  });
});

describe("스토어: 선물·텃밭", () => {
  beforeEach(() => useAppStore.getState().resetAll());

  it("처음 선물하면 성장치, 텃밭 심기와 물 주기가 저장된다", () => {
    useAppStore.setState({ nature: nat({ apple: 2 }) });
    const xp0 = useAppStore.getState().xp;
    expect(useAppStore.getState().giftFruit("bori")).toMatchObject({ fruit: "apple", favorite: true });
    const xp1 = useAppStore.getState().xp;
    expect(xp1).toBeGreaterThan(xp0);
    expect(useAppStore.getState().giftFruit("bori")).toBeNull();
    useAppStore.getState().giftFruit("nuri");
    expect(useAppStore.getState().xp).toBe(xp1);
    // 받은 씨앗 2개로 두 칸 심기
    expect(useAppStore.getState().tendPlot(0).kind).toBe("plant");
    expect(useAppStore.getState().tendPlot(1).kind).toBe("plant");
    expect(useAppStore.getState().tendPlot(2).kind).toBe("noSeed");
    expect(useAppStore.getState().garden.plots[0]).toEqual({ planted: localDateKey(), watered: [localDateKey()] });
  });

  it("망가진 저장 값은 고쳐서 읽는다", () => {
    const s = sanitizePersisted({
      garden: {
        given: { apple: 2, acorn: 9, bad: -1 },
        gifts: { bori: 1, nobody: 3 },
        giftDay: D1,
        giftedToday: ["bori", "bori", "ghost"],
        seedsGot: -5,
        seedsUsed: 2,
        bloomed: "x",
        plots: [{ planted: D1, watered: [D1, D1] }, "junk", null],
      },
    });
    expect(s.garden).toEqual({
      given: { apple: 2 },
      gifts: { bori: 1 },
      giftDay: D1,
      giftedToday: ["bori"],
      seedsGot: 0,
      seedsUsed: 2,
      bloomed: 0,
      plots: [{ planted: D1, watered: [D1] }, null, null, null, null, null],
    });
    expect(sanitizePersisted({}).garden).toEqual(EMPTY_GARDEN);
  });
});

describe("지도 장소·바구니", () => {
  it("지도의 놀이 장소는 모두 걸어갈 수 있고 id가 건물과 겹치지 않는다", () => {
    const ids = new Set(BUILDINGS.map((b) => b.id));
    for (const p of PLACES) {
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      expect(blocked(...p.stand)).toBe(false);
      let cur = SPAWN;
      for (const wp of findPath(SPAWN, p.stand)) {
        expect(lineClear(cur, wp)).toBe(true);
        cur = wp;
      }
      expect(dist(cur, p.stand)).toBeLessThan(0.6);
    }
  });

  it("바구니: 남은 과일과 씨앗을 세고, 쓰는 곳을 알려 준다", () => {
    expect(basketItems(nat({}), EMPTY_GARDEN)).toEqual([]);
    expect(basketLine([])).toContain("비었어");
    const g = giveFruit(nat({ apple: 3, peach: 1 }), EMPTY_GARDEN, D1, "tori")!.next; // 복숭아 하나 선물
    const items = basketItems(nat({ apple: 3, peach: 1 }), g);
    expect(items.map((it) => [it.id, it.n])).toEqual([
      ["apple", 3],
      ["seed", 1],
    ]);
    const line = basketLine(items);
    expect(line).toBe("바구니에 사과 3개, 해바라기 씨앗 1개가 있어. 과일은 이웃에게 선물할 수 있어. 씨앗은 학교 텃밭에 심어 봐!");
  });
});
