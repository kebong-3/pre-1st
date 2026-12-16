import { describe, expect, it } from "vitest";
import { NATURE_BY_ID, spotsFor } from "@/lib/nature";
import { inSeason, PALETTE, precipOf, seasonOf, SEASON_LINE, SEASONS, SNOWMAN_PARTS, snowmanTap } from "@/lib/season";
import { blocked, dist, findPath, lineClear, SNOW_SPOT, SNOW_STAND, SPAWN, type Vec2 } from "@/lib/village";

describe("계절", () => {
  it("달로 계절을 정한다(3~5 봄, 6~8 여름, 9~11 가을, 12~2 겨울)", () => {
    const want = ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"];
    for (let m = 1; m <= 12; m++) expect(seasonOf(`2026-${String(m).padStart(2, "0")}-15`)).toBe(want[m - 1]);
  });

  it("계절마다 색이 다 있고, 겨울엔 눈·얼음·꽃 없음, 가을엔 단풍잎이 날린다", () => {
    for (const s of SEASONS) {
      const p = PALETTE[s];
      expect(p.leaves.length).toBe(p.leafTop.length);
      expect(p.patches.length).toBeGreaterThan(0);
      expect(SEASON_LINE[s].length).toBeGreaterThan(5);
    }
    expect(PALETTE.winter).toMatchObject({ snow: true, frozen: true, flowers: false, tuft: null, drift: null });
    expect(PALETTE.autumn.drift?.colors).toContain("#FA5252");
    expect(PALETTE.spring.flowers && !PALETTE.spring.frozen).toBe(true);
  });

  it("겨울엔 흐리거나 비 오는 날 눈, 다른 계절엔 비 오는 날만 비", () => {
    expect(precipOf("winter", "sunny")).toBeNull();
    expect(precipOf("winter", "cloudy")).toBe("snow");
    expect(precipOf("winter", "drizzle")).toBe("snow");
    expect(precipOf("summer", "drizzle")).toBe("rain");
    expect(precipOf("autumn", "cloudy")).toBeNull();
  });
});

describe("계절 따라 만나는 작은 친구", () => {
  const bugsOver = (month: string) => {
    const seen = new Set<string>();
    for (let d = 1; d <= 28; d++)
      for (const part of ["day", "evening", "night"] as const)
        spotsFor(`2026-${month}-${String(d).padStart(2, "0")}`, part)
          .filter((s) => s.kind === "bug")
          .forEach((s) => seen.add(s.item));
    return seen;
  };

  it("겨울엔 나비·꿀벌·반딧불이가 쉬고 참새·무당벌레를 만난다", () => {
    const w = bugsOver("12");
    expect(w.has("butterfly") || w.has("bee") || w.has("firefly") || w.has("cricket")).toBe(false);
    expect(w.has("sparrow")).toBe(true);
    expect(w.has("ladybug")).toBe(true);
    expect(NATURE_BY_ID.get("sparrow")?.fact).toContain("겨울");
  });

  it("여름 밤엔 반딧불이, 봄엔 나비", () => {
    expect(bugsOver("07").has("firefly")).toBe(true);
    expect(bugsOver("04").has("butterfly")).toBe(true);
    expect(inSeason("firefly", "winter")).toBe(false);
    expect(inSeason("sparrow", "winter")).toBe(true);
  });
});

describe("눈사람 만들기", () => {
  it("세 번 톡 하면 몸·가운데·머리로 완성, 그다음은 인사만", () => {
    let st = 0;
    const lines: string[] = [];
    for (let i = 0; i < SNOWMAN_PARTS; i++) {
      const r = snowmanTap(st);
      expect(r.stage).toBe(i + 1);
      expect(r.built).toBe(i === SNOWMAN_PARTS - 1);
      lines.push(r.line);
      st = r.stage;
    }
    expect(lines.at(-1)).toContain("완성");
    const again = snowmanTap(st, 1);
    expect(again).toMatchObject({ stage: SNOWMAN_PARTS, built: false, done: true });
  });

  it("눈사람 자리는 막혀 있고, 설 자리까지 집 앞에서 걸어갈 수 있다", () => {
    expect(blocked(...SNOW_SPOT)).toBe(true);
    expect(blocked(...SNOW_STAND)).toBe(false);
    let cur: Vec2 = SPAWN;
    for (const wp of findPath(SPAWN, SNOW_STAND)) {
      expect(lineClear(cur, wp)).toBe(true);
      cur = wp;
    }
    expect(dist(cur, SNOW_STAND)).toBeLessThan(0.6);
    expect(dist(SNOW_STAND, SNOW_SPOT)).toBeLessThan(2);
  });
});

describe("다른 계절 놀이", () => {
  it("봄·여름·가을마다 말이 돌아가며 나온다", async () => {
    const { SEASON_PLAY, seasonPlayLine } = await import("@/lib/season");
    for (const s of ["spring", "summer", "autumn"] as const) {
      const lines = SEASON_PLAY[s].lines;
      expect(lines.length).toBeGreaterThanOrEqual(3);
      expect(seasonPlayLine(s, 0)).toBe(lines[0]);
      expect(seasonPlayLine(s, lines.length)).toBe(lines[0]);
      expect(seasonPlayLine(s, -1)).toBe(lines[lines.length - 1]);
      expect(SEASON_LINE[s]).toContain(SEASON_PLAY[s].name);
    }
  });
});
