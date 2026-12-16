import { beforeEach, describe, expect, it, vi } from "vitest";
import { addSticker, countdownOf, isDateKey, MAX_MOONS, nightsUntil, stickerOf, STICKERS, suggestEntry } from "@/lib/countdown";
import { sanitizePersisted, useAppStore } from "@/lib/store";

const st = () => useAppStore.getState();

describe("입학까지 남은 밤", () => {
  beforeEach(() => {
    vi.useRealTimers();
    st().resetAll();
  });

  it("남은 밤 계산(해·달 넘어가도)", () => {
    expect(nightsUntil("2027-03-02", "2026-12-16")).toBe(76);
    expect(nightsUntil("2027-03-02", "2027-03-01")).toBe(1);
    expect(nightsUntil("2027-03-02", "2027-03-02")).toBe(0);
    expect(nightsUntil("2027-03-02", "2027-03-05")).toBe(-3);
    // 서머타임이 있는 곳에서도 반올림으로 하루 단위
    expect(nightsUntil("2026-04-01", "2026-03-01")).toBe(31);
  });

  it("넣어 둘 날은 다가오는 3월 2일", () => {
    expect(suggestEntry("2026-12-16")).toBe("2027-03-02");
    expect(suggestEntry("2027-01-05")).toBe("2027-03-02");
    expect(suggestEntry("2027-03-02")).toBe("2027-03-02");
    expect(suggestEntry("2027-03-03")).toBe("2028-03-02");
  });

  it("입학 전·당일·4주 뒤까지 말이 바뀌고, 그 뒤엔 사라진다", () => {
    const a = countdownOf("2027-03-02", "2026-12-16", "콩콩")!;
    expect(a.kind).toBe("before");
    if (a.kind === "before") {
      expect(a.line).toBe("입학까지 76밤 남았어. 하룻밤 자면 하나씩 줄어들어!");
      expect(a.moons).toBe(MAX_MOONS);
    }
    const b = countdownOf("2027-03-02", "2027-03-01", "콩콩")!;
    expect(b.line).toContain("내일이 입학식");
    expect(countdownOf("2027-03-02", "2027-03-02", "콩콩")!.line).toContain("콩콩이 응원할게");
    expect(countdownOf("2027-03-02", "2027-03-02", "토리")!.line).toContain("토리가 응원할게");
    const c = countdownOf("2027-03-02", "2027-03-05", "콩콩")!;
    expect(c).toMatchObject({ kind: "after", day: 4 });
    expect(countdownOf("2027-03-02", "2027-03-29", "콩콩")).toMatchObject({ kind: "after", day: 28 });
    expect(countdownOf("2027-03-02", "2027-03-30", "콩콩")).toBeNull();
  });

  it("스티커는 하루 한 장, 날마다 정해진 모양", () => {
    const a = addSticker([], "2026-12-16");
    expect(addSticker(a, "2026-12-16")).toBe(a);
    expect(addSticker(a, "2026-12-17")).toEqual(["2026-12-16", "2026-12-17"]);
    expect(STICKERS).toContain(stickerOf("2026-12-16"));
    expect(stickerOf("2026-12-16")).toBe(stickerOf("2026-12-16"));
  });

  it("스토어: 입학일·스티커 저장, 망가진 값은 버린다", () => {
    st().setEntryDate("2027-03-02");
    expect(st().entryDate).toBe("2027-03-02");
    st().setEntryDate("2027-02-30");
    expect(st().entryDate).toBeNull();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 16, 20));
    expect(st().stickNight()).toBe(true);
    expect(st().stickNight()).toBe(false);
    expect(st().nightStickers).toEqual(["2026-12-16"]);
    vi.useRealTimers();
    expect(isDateKey("2027-13-01")).toBe(false);
    const s = sanitizePersisted({ entryDate: "nope", nightStickers: ["2026-12-16", "x", "2026-12-16"] });
    expect(s.entryDate).toBeNull();
    expect(s.nightStickers).toEqual(["2026-12-16"]);
    expect(sanitizePersisted({ entryDate: "2027-03-02" }).entryDate).toBe("2027-03-02");
  });
});
