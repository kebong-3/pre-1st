import { beforeEach, describe, expect, it } from "vitest";
import {
  collectSpot,
  EMPTY_NATURE,
  foundLine,
  KIND_ORDER,
  NATURE_BY_ID,
  NATURE_ITEMS,
  REACH,
  spotsFor,
  standPoint,
  takenToday,
  weatherOf,
} from "@/lib/nature";
import { localDateKey } from "@/lib/pet";
import { sanitizePersisted, useAppStore } from "@/lib/store";
import { blocked, BUILDINGS, dist, doorOf, findPath, lineClear, onPier, PIER, SCENERY, SPAWN, type Vec2 } from "@/lib/village";

const DATES = ["2026-12-15", "2026-12-16", "2027-01-01", "2027-03-02", "2027-07-20"];
const PARTS = ["day", "evening", "night"] as const;

const walk = (from: Vec2, to: Vec2) => {
  let cur = from;
  for (const wp of findPath(from, to)) {
    expect(lineClear(cur, wp)).toBe(true);
    cur = wp;
  }
  return cur;
};

describe("자연 도감 아이템", () => {
  it("id가 겹치지 않고, 모든 아이템에 이름·그림·한 줄 이야기가 있다", () => {
    expect(new Set(NATURE_ITEMS.map((i) => i.id)).size).toBe(NATURE_ITEMS.length);
    for (const i of NATURE_ITEMS) {
      expect(i.name.length).toBeGreaterThan(0);
      expect(i.emoji.length).toBeGreaterThan(0);
      expect(i.fact.length).toBeGreaterThan(8);
      expect(i.fact.length).toBeLessThan(60);
    }
    for (const k of KIND_ORDER) expect(NATURE_ITEMS.filter((i) => i.kind === k).length).toBeGreaterThanOrEqual(3);
  });
  it("작은 친구는 모두 낮에도 만날 수 있다(시간 때문에 못 모으는 것 없음)", () => {
    for (const b of NATURE_ITEMS.filter((i) => i.kind === "bug")) expect(b.when?.day ?? 0).toBeGreaterThan(0);
  });
  it("시냇물·연못·바다마다 물속 친구가 있다", () => {
    for (const w of ["river", "pond", "sea"]) expect(NATURE_ITEMS.some((i) => i.kind === "fish" && i.water === w)).toBe(true);
  });
});

describe("날마다 바뀌는 마을", () => {
  it("같은 날·같은 때에는 언제 열어도 같은 자리, 같은 것", () => {
    expect(spotsFor("2026-12-15", "day")).toEqual(spotsFor("2026-12-15", "day"));
  });
  it("날이 바뀌면 조개·보물 자리가 바뀐다", () => {
    const key = (d: string) => JSON.stringify(spotsFor(d, "day").filter((s) => s.kind === "shell" || s.kind === "treasure"));
    expect(new Set(DATES.map(key)).size).toBe(DATES.length);
  });
  it("과일 5그루(3개씩)·조개 4·보물 2·작은 친구 3·물속 친구 4", () => {
    for (const d of DATES) {
      const s = spotsFor(d, "day");
      const n = (k: string) => s.filter((x) => x.kind === k).length;
      expect([n("fruit"), n("shell"), n("treasure"), n("bug"), n("fish")]).toEqual([5, 4, 2, 3, 4]);
      expect(s.filter((x) => x.kind === "fruit").every((x) => x.count === 3)).toBe(true);
      expect(new Set(s.map((x) => x.id)).size).toBe(s.length);
      for (const x of s) expect(NATURE_BY_ID.has(x.item)).toBe(true);
    }
  });
  it("물속 친구는 그 물에 사는 것만", () => {
    for (const d of DATES)
      for (const s of spotsFor(d, "day").filter((x) => x.kind === "fish")) expect(NATURE_BY_ID.get(s.item)?.water).toBe(s.water);
  });
  it("모든 자리는 집 앞에서 걸어가서 닿을 수 있다", () => {
    for (const d of DATES.slice(0, 3))
      for (const p of PARTS)
        for (const s of spotsFor(d, p)) {
          if (s.kind === "shell" || s.kind === "treasure" || s.kind === "bug") expect(blocked(...s.pos)).toBe(false);
          const stand = standPoint(SPAWN, s);
          const end = walk(SPAWN, stand);
          expect(dist(end, s.pos)).toBeLessThan(REACH[s.kind]);
        }
  }, 20_000);
  it("날씨는 맑음·구름·보슬비 가운데 하나이고 맑은 날이 가장 많다", () => {
    const days = Array.from({ length: 120 }, (_, i) => localDateKey(new Date(2027, 0, 1 + i)));
    const w = days.map(weatherOf);
    const c = (x: string) => w.filter((y) => y === x).length;
    expect(c("sunny") + c("cloudy") + c("drizzle")).toBe(120);
    expect(c("sunny")).toBeGreaterThan(c("cloudy"));
    expect(c("sunny")).toBeGreaterThan(c("drizzle"));
  });
});

describe("찾기와 도감 기록", () => {
  const spot = { id: "shell:0", item: "conch", count: 1 };
  it("같은 자리는 하루 한 번, 다음 날 다시", () => {
    const a = collectSpot(EMPTY_NATURE, "2026-12-15", spot);
    expect(a).toMatchObject({ ok: true, first: true });
    const b = collectSpot(a.next, "2026-12-15", spot);
    expect(b.ok).toBe(false);
    const c = collectSpot(a.next, "2026-12-16", spot);
    expect(c).toMatchObject({ ok: true, first: false });
    expect(c.next.found.conch).toBe(2);
    expect([...takenToday(c.next, "2026-12-16")]).toEqual(["shell:0"]);
  });
  it("과일은 떨어진 개수만큼 센다", () => {
    const r = collectSpot(EMPTY_NATURE, "2026-12-15", { id: "fruit:t", item: "apple", count: 3 });
    expect(r.next.found.apple).toBe(3);
  });
  it("모르는 아이템은 적지 않는다", () => {
    expect(collectSpot(EMPTY_NATURE, "2026-12-15", { id: "x", item: "dragon", count: 1 }).ok).toBe(false);
  });
  it("펫의 말: 조사가 맞고, 과일은 하나, 둘, 셋 세기", () => {
    expect(foundLine({ kind: "fruit", count: 3 }, NATURE_BY_ID.get("apple")!)).toContain("사과 3개가 떨어졌어! 하나, 둘, 셋!");
    expect(foundLine({ kind: "shell", count: 1 }, NATURE_BY_ID.get("pebble")!)).toContain("동글 조약돌을 주웠어");
    expect(foundLine({ kind: "shell", count: 1 }, NATURE_BY_ID.get("seaglass")!)).toContain("바다 유리를 주웠어");
    expect(foundLine({ kind: "treasure", count: 1 }, NATURE_BY_ID.get("acorn")!)).toContain("도토리가 나왔어");
    expect(foundLine({ kind: "treasure", count: 1 }, NATURE_BY_ID.get("seed")!)).toContain("씨앗이 나왔어");
    expect(foundLine({ kind: "fish", count: 1 }, NATURE_BY_ID.get("crab")!)).toContain("꽃게가");
  });
});

describe("저장값과 성장", () => {
  beforeEach(() => useAppStore.getState().resetAll());
  it("처음 찾은 것만 성장(다시 찾으면 기록만)", () => {
    const today = localDateKey();
    const xp0 = useAppStore.getState().xp;
    expect(useAppStore.getState().collectNature({ id: "shell:0", item: "conch", count: 1 })).toEqual({ ok: true, first: true });
    const xp1 = useAppStore.getState().xp;
    expect(xp1).toBeGreaterThan(xp0);
    expect(useAppStore.getState().collectNature({ id: "shell:0", item: "conch", count: 1 }).ok).toBe(false);
    expect(useAppStore.getState().collectNature({ id: "shell:1", item: "conch", count: 1 })).toEqual({ ok: true, first: false });
    expect(useAppStore.getState().xp).toBe(xp1);
    expect(useAppStore.getState().nature).toMatchObject({ day: today, found: { conch: 2 } });
  });
  it("손상된 저장값은 빈 도감, 모르는 아이템은 버린다", () => {
    expect(sanitizePersisted({ nature: "망가짐" }).nature).toEqual(EMPTY_NATURE);
    expect(sanitizePersisted({}).nature).toEqual(EMPTY_NATURE);
    const r = sanitizePersisted({ nature: { day: "2026-12-15", taken: ["a", "a", 3], found: { apple: 2, ghost: 9, conch: -1 } } });
    expect(r.nature.day).toBe("2026-12-15");
    expect(r.nature.found).toEqual({});
    const ok = sanitizePersisted({ nature: { day: "2026-12-15", taken: ["a", "a"], found: { apple: 2, ghost: 9 } } });
    expect(ok.nature).toEqual({ day: "2026-12-15", taken: ["a"], found: { apple: 2 } });
  });
});

describe("마을 풍경", () => {
  it("풍경은 문 앞·처음 자리를 막지 않고, 모든 건물로 가는 길이 그대로 열려 있다", () => {
    for (const o of SCENERY) {
      expect(dist(o.pos, SPAWN)).toBeGreaterThan(1.5);
      for (const b of BUILDINGS) expect(dist(o.pos, doorOf(b))).toBeGreaterThan(2.2);
    }
  });
  it("부두는 걸을 수 있고, 다리 건너 부두 끝까지 간다", () => {
    const end: Vec2 = [(PIER.x0 + PIER.x1) / 2, PIER.z1 - 1];
    expect(onPier(...end)).toBe(true);
    expect(blocked(...end)).toBe(false);
    expect(dist(walk(SPAWN, end), end)).toBeLessThan(0.6);
  });
});
