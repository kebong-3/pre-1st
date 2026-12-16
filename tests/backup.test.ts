import { beforeEach, describe, expect, it } from "vitest";
import { makeBackup, parseBackup } from "@/lib/backup";
import { dayPartOf } from "@/lib/daypart";
import { useAppStore, type PersistedState } from "@/lib/store";

const st = () => useAppStore.getState();
const snapshot = () => useAppStore.persist.getOptions().partialize!(st()) as PersistedState;
beforeEach(() => st().resetAll());

describe("기록 저장·불러오기", () => {
  it("마을 살이(텃밭·선물·부탁·별자리)도 함께 옮겨진다", () => {
    useAppStore.setState({
      nature: { day: "2026-12-16", taken: ["shell:1"], found: { apple: 3, seed: 2 } },
      garden: { given: { apple: 1 }, gifts: { tori: 1 }, giftDay: "2026-12-16", giftedToday: ["tori"], seedsGot: 3, seedsUsed: 1, bloomed: 2, plots: [{ planted: "2026-12-15", watered: ["2026-12-15", "2026-12-16"] }, null, null, null, null, null] },
      errand: { day: "2026-12-16", did: ["goal"], asked: true, done: true, total: 4 },
      starsFound: ["heart", "fish"],
    });
    const r = parseBackup(makeBackup(snapshot(), "2026-12-16T00:00:00Z"));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.garden.bloomed).toBe(2);
    expect(r.state.garden.gifts).toEqual({ tori: 1 });
    expect(r.state.garden.plots[0]?.watered).toHaveLength(2);
    expect(r.state.errand.total).toBe(4);
    expect(r.state.starsFound).toEqual(["heart", "fish"]);
    expect(r.state.nature.found.apple).toBe(3);
  });

  it("저장한 파일을 불러오면 같은 기록", () => {
    st().createPet("초코", "cocoa", "puppy");
    st().setOutfit("bag", "bag-dots");
    const text = makeBackup(snapshot(), "2026-12-14T00:00:00Z");
    const r = parseBackup(text);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.state).toEqual(snapshot());
  });
  it("localStorage 값을 그대로 복사한 것도 받는다", () => {
    const r = parseBackup(JSON.stringify({ state: { xp: 90 }, version: 1 }));
    expect(r.ok && r.state.xp).toBe(90);
  });
  it.each([
    ["JSON이 아님", "기록이에요"],
    ["배열", "[1,2]"],
    ["다른 앱 파일", JSON.stringify({ app: "other", data: {} })],
    ["state 없음", JSON.stringify({ app: "tomorrow-first-grade" })],
    ["너무 큼", "x".repeat(1_000_001)],
  ])("망가진 파일(%s)은 거절하고 기록을 바꾸지 않는다", (_, text) => {
    const r = parseBackup(text);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/요\.$/);
  });
  it("칸 일부가 깨진 파일은 그 칸만 기본값", () => {
    const r = parseBackup(JSON.stringify({ app: "tomorrow-first-grade", state: { xp: "많이", hearts: 3, outfit: { hat: "hat-sky", bag: 7 }, album: [{ stage: 2 }] } }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.xp).toBe(0);
      expect(r.state.outfit).toMatchObject({ hat: "hat-sky", bag: null, bg: null });
      expect(r.state.album).toEqual([]);
    }
  });
});

describe("하루 때(배경 하늘)", () => {
  it("6시~17시 낮, 17~19시 저녁, 그 밖은 밤", () => {
    expect([5, 6, 12, 16, 17, 18, 19, 23, 0].map(dayPartOf)).toEqual(["night", "day", "day", "day", "evening", "evening", "night", "night", "night"]);
  });
});
