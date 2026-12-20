import { describe, expect, it } from "vitest";
import { minigameById, scenarioById } from "@/lib/content";
import { nextTale, TALE, taleCast, taleInvite, taleNpcVisible, taleOpen } from "@/lib/tale";
import { CHARACTERS } from "@/lib/cast";
import { BANGAH_SPOT, blocked, COTTAGE, HOTTEOK_SPOT, PAW_TRAIL, SCENERY, dist, nearPath } from "@/lib/village";
import { useAppStore } from "@/lib/store";

describe("2부 호떡이 이야기", () => {
  it("모든 조각이 있는 놀이·고르기·등장인물을 가리킨다", () => {
    for (const c of TALE) {
      expect(c.beats.length).toBeGreaterThan(3);
      for (const b of c.beats) {
        if (b.kind === "mini") expect(minigameById.has(b.id), b.id).toBe(true);
        if (b.kind === "scenario") expect(scenarioById.has(b.id), b.id).toBe(true);
        if (b.kind === "line" && b.who !== "pet") expect(CHARACTERS[b.who], b.who).toBeTruthy();
      }
      expect(taleCast(c).length).toBeGreaterThan(0);
    }
  });

  it("1부를 다 했거나 새해가 되면 열린다", () => {
    expect(taleOpen(3, "2026-12-20")).toBe(false);
    expect(taleOpen(8, "2026-12-20")).toBe(true);
    expect(taleOpen(0, "2027-01-01")).toBe(true);
  });

  it("다음 장은 끝내지 않은 첫 장", () => {
    expect(nextTale([])?.id).toBe("t1");
    expect(nextTale(TALE.map((c) => c.id))).toBeNull();
  });

  it("끝내면 한 번만 별·경험치", () => {
    useAppStore.setState({ taleDone: [] });
    expect(useAppStore.getState().completeTale("t1")).toBe(true);
    expect(useAppStore.getState().completeTale("t1")).toBe(false);
    expect(useAppStore.getState().taleDone).toEqual(["t1"]);
  });

  it("오두막 둘레: 이웃 자리는 걸을 수 있고, 오두막은 막혀 있고, 발자국은 길을 막지 않는 땅 위", () => {
    expect(blocked(COTTAGE[0], COTTAGE[1])).toBe(true);
    expect(blocked(BANGAH_SPOT[0], BANGAH_SPOT[1])).toBe(false);
    expect(blocked(HOTTEOK_SPOT[0], HOTTEOK_SPOT[1])).toBe(false);
    for (const o of SCENERY) if (!["cottage", "snow-mound"].includes(o.id)) expect(dist(o.pos, COTTAGE), o.id).toBeGreaterThan(3);
    for (const p of PAW_TRAIL) expect(Math.hypot(p[0], p[1])).toBeLessThan(28);
    expect(nearPath(COTTAGE[0], COTTAGE[1], 1)).toBe(false);
  });

  it("문장에 금지어 없음", () => {
    for (const c of TALE) for (const b of c.beats) if (b.kind === "line") expect(b.text).not.toMatch(/빨리 해|틀렸|바보|나쁜 아이|혼날/);
  });
});

describe("2부가 마을에서 열리는 길", () => {
  it("다음 장을 여는 이웃만 초대하고, 열리기 전엔 아무도 안 한다", () => {
    expect(taleInvite("kkokkal", false, [])).toBeNull();
    const inv = taleInvite("kkokkal", true, []);
    expect(inv?.href).toBe("/tale/t1");
    expect(taleInvite("bori", true, [])).toBeNull();
    expect(taleInvite("kkokkal", true, TALE.map((c) => c.id))).toBeNull();
  });

  it("방아 할머니는 2부가 열리면, 호떡이는 2장 뒤에 마을에 나온다", () => {
    expect(taleNpcVisible("bangah", false, [])).toBe(false);
    expect(taleNpcVisible("bangah", true, [])).toBe(true);
    expect(taleNpcVisible("hotteok", true, ["t1"])).toBe(false);
    expect(taleNpcVisible("hotteok", true, ["t1", "t2"])).toBe(true);
    expect(taleNpcVisible("bori", false, [])).toBe(true);
  });
});
