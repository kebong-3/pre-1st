import { describe, expect, it } from "vitest";
import { castLook, idleOf } from "@/lib/cast";
import { kkokkalXmasLine, nightsToXmas, treeLine, xmasPhase } from "@/lib/christmas";
import { blocked, nearPath, SCENERY, XMAS_STAND, XMAS_TREE, KKOKKAL_SPOT, dist } from "@/lib/village";

describe("크리스마스를 기다리며", () => {
  it("12월에만 꾸미고, 24일 이브·25일 당일·26일부터 새해까지", () => {
    expect(xmasPhase("2026-11-30")).toBe("none");
    expect(xmasPhase("2026-12-01")).toBe("waiting");
    expect(xmasPhase("2026-12-23")).toBe("waiting");
    expect(xmasPhase("2026-12-24")).toBe("eve");
    expect(xmasPhase("2026-12-25")).toBe("day");
    expect(xmasPhase("2026-12-31")).toBe("after");
    expect(xmasPhase("2027-01-01")).toBe("none");
  });

  it("남은 밤 세기", () => {
    expect(nightsToXmas("2026-12-20")).toBe(5);
    expect(nightsToXmas("2026-12-24")).toBe(1);
    expect(nightsToXmas("2026-12-25")).toBe(0);
    expect(nightsToXmas("2027-02-01")).toBe(0);
    expect(treeLine("2026-12-20", 0)).toContain("밤 5개");
  });

  it("꼬깔이는 12월에 루돌프 머리띠, 다른 달엔 꼬깔모자", () => {
    expect(castLook("kkokkal", "2026-12-20").hat?.shape).toBe("antlers");
    expect(castLook("kkokkal", "2027-01-10").hat?.shape).toBe("party");
    expect(castLook("bori", "2026-12-20").glasses).toBe("round");
    expect(idleOf("kkokkal", "2026-12-20")[0]).toBe(kkokkalXmasLine("2026-12-20"));
    expect(idleOf("kkokkal", "2027-03-01")[0]).toContain("포항항");
  });

  it("전나무 자리: 길을 막지 않고, 앞에 설 수 있다", () => {
    expect(nearPath(XMAS_TREE[0], XMAS_TREE[1], 1)).toBe(false);
    expect(blocked(XMAS_TREE[0], XMAS_TREE[1])).toBe(true);
    expect(blocked(XMAS_STAND[0], XMAS_STAND[1])).toBe(false);
    expect(blocked(KKOKKAL_SPOT[0], KKOKKAL_SPOT[1])).toBe(false);
    for (const o of SCENERY) if (o.id !== "xmas-tree") expect(dist(o.pos, XMAS_TREE), o.id).toBeGreaterThan(1.5);
  });

  it("문장에 금지어 없음", () => {
    const all = ["2026-11-01", "2026-12-10", "2026-12-24", "2026-12-25", "2026-12-28"].flatMap((d) => [treeLine(d, 0), treeLine(d, 1), treeLine(d, 2), kkokkalXmasLine(d) ?? ""]);
    for (const t of all) expect(t).not.toMatch(/빨리 해|틀렸|못했|실패|꼴찌|1등/);
  });
});
