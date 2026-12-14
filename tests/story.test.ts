import { beforeEach, describe, expect, it } from "vitest";
import { CHARACTERS } from "@/lib/cast";
import { LIFE_GAMES, LIFE_IDS } from "@/lib/life";
import { CHAPTERS, POPO_AFTER, metPopo, npcBuilding, stepKey, storyPos, storyReturnFor, villageFlags } from "@/lib/story";
import { sanitizePersisted, useAppStore } from "@/lib/store";
import { BUILDING_BY_ID } from "@/lib/village";

describe("이야기 데이터", () => {
  it("장 8개, 장마다 생활 놀이 정확히 1개, 8가지 놀이를 한 번씩", () => {
    expect(CHAPTERS).toHaveLength(8);
    const games = CHAPTERS.map((c) => {
      const plays = c.steps.filter((s) => s.type === "play");
      expect(plays).toHaveLength(1);
      expect(plays[0].type === "play" && plays[0].game).toBe(c.game);
      return c.game;
    });
    expect([...games].sort()).toEqual([...LIFE_IDS].sort());
  });

  it("목표는 3~5개, 건물·이웃 id가 모두 있다", () => {
    for (const c of CHAPTERS) {
      expect(c.steps.length).toBeGreaterThanOrEqual(3);
      expect(c.steps.length).toBeLessThanOrEqual(5);
      for (const s of c.steps) {
        const b = s.type === "visit" ? s.building : s.at;
        expect(BUILDING_BY_ID.has(b)).toBe(true);
        if (s.type === "talk") {
          expect(CHARACTERS[s.npc]).toBeDefined();
          for (const l of s.lines) if (l.who !== "note" && l.who !== "pet") expect(CHARACTERS[l.who]).toBeDefined();
        }
      }
    }
  });

  it("아이 화면 문장에 금지어가 없다", () => {
    const banned = ["틀렸", "빨리", "바보", "창피", "나쁜", "벌을", "착한 아이", "1등", "또래", "평균", "보다 낫", "받아쓰기"];
    const texts: string[] = [];
    for (const c of CHAPTERS) {
      texts.push(c.title, c.change, c.letter, c.note, c.parentTip);
      for (const s of c.steps) {
        texts.push(s.hint);
        if (s.type !== "play") for (const l of s.lines ?? []) texts.push(l.text);
      }
    }
    for (const g of LIFE_GAMES) {
      texts.push(g.title, g.intro, g.calm, g.done, g.parentTip, g.vary ?? "");
      for (const st of g.steps) texts.push(st.say, st.praise);
    }
    for (const c of Object.values(CHARACTERS)) texts.push(...c.idle);
    for (const t of texts) for (const w of banned) expect(t, t).not.toContain(w);
  });

  it("포포는 1장 끝무렵에 처음 나온다", () => {
    expect(npcBuilding("popo", storyPos([], 0))).toBeNull();
    expect(npcBuilding("popo", storyPos([], 3))).toBe("home");
    expect(npcBuilding("bori", storyPos([], 0))).toBe("school");
  });
});

describe("이야기 진행(저장소)", () => {
  beforeEach(() => useAppStore.getState().resetAll());

  it("지금 목표와 다른 열쇠로는 진행되지 않는다", () => {
    const st = useAppStore.getState();
    expect(st.advanceStory("visit:home")).toBe(false);
    expect(st.advanceStory("talk:ttaeng")).toBe(true);
    expect(useAppStore.getState().storyStep).toBe(1);
  });

  it("모든 목표를 차례로 하면 8장이 끝나고 잎 8장, 마을 변화가 모두 생긴다", () => {
    for (const c of CHAPTERS) {
      for (const s of c.steps) expect(useAppStore.getState().advanceStory(stepKey(s))).toBe(true);
      expect(useAppStore.getState().pendingReward).toBe(c.id);
      useAppStore.getState().clearReward();
    }
    const st = useAppStore.getState();
    expect(st.chapterDone).toHaveLength(8);
    expect(storyPos(st.chapterDone, st.storyStep)).toMatchObject({ chapter: null, leaves: 8 });
    expect(villageFlags(st.chapterDone).has("cherry-bloom")).toBe(true);
    // 장 보상은 처음 한 번만
    expect(st.completeChapter("ch1")).toBe(false);
  });

  it("생활 놀이: 처음엔 별 1개, 다시 하면 별 없이 조금 성장", () => {
    const a = useAppStore.getState().finishLife("milk");
    expect(a.first).toBe(true);
    const stars = useAppStore.getState().progress.stars;
    const b = useAppStore.getState().finishLife("milk");
    expect(b.first).toBe(false);
    expect(useAppStore.getState().progress.stars).toBe(stars);
    expect(useAppStore.getState().lifeDone.milk).toBe(2);
  });

  it("손상된 이야기 저장값은 기본값으로", () => {
    const s = sanitizePersisted({ storyStep: "x", pendingReward: "ch99", lifeDone: { milk: -1 }, chapterDone: [1, 2], storySeen: "no" });
    expect(s.storyStep).toBe(0);
    expect(s.pendingReward).toBeNull();
    expect(s.lifeDone).toEqual({});
    expect(s.chapterDone).toEqual([]);
    expect(s.storySeen).toEqual([]);
    expect(sanitizePersisted({ pendingReward: "ch3", storyStep: 2 })).toMatchObject({ pendingReward: "ch3", storyStep: 2 });
  });

  it("미니게임에서 돌아갈 곳: 수첩에서 왔으면 수첩, 아니면 마을", () => {
    expect(storyReturnFor("notebook")).toBe("/notebook");
    expect(storyReturnFor(null)).toBe("/");
    expect(storyReturnFor("https://evil.example")).toBe("/");
  });

  it("횡단보도 이야기는 '손 들면 차가 기다린다'고 가르치지 않는다", () => {
    const all = CHAPTERS.flatMap((c) => c.steps.flatMap((st) => (st.type === "talk" ? st.lines.map((l) => l.text) : [])));
    for (const t of all) expect(t).not.toMatch(/손 드니까 차가/);
  });

  it("포포는 1장을 끝낸 뒤에만 미니게임에 나오고, 놀이마다 한마디가 있다", () => {
    expect(metPopo([])).toBe(false);
    expect(metPopo(["ch1"])).toBe(true);
    for (const id of LIFE_IDS) expect(POPO_AFTER[id], id).toBeTruthy();
    const banned = ["틀렸", "빨리", "바보", "창피", "1등", "보다 낫"];
    for (const t of Object.values(POPO_AFTER)) for (const w of banned) expect(t).not.toContain(w);
  });
});

