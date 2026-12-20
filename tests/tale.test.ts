import { beforeEach, describe, expect, it } from "vitest";
import { minigameById } from "@/lib/content";
import { FINALE_ID, FINALE_SCENE, isGuest, nextTale, schoolHatOn, stageAt, stagePair, type TaleBeat, parseTaleKey, sceneAfter, tailPeeks, TALE, taleBeats, taleCast, taleHint, taleKey, taleNpcVisible, taleOpen, talePos } from "@/lib/tale";
import { castLook, CHARACTERS, SCHOOL_HAT } from "@/lib/cast";
import { BANGAH_SPOT, blocked, setDreamOpen, COTTAGE, findPath, HOTTEOK_SPOT, PAW_TRAIL, SCENERY, ISLAND_R, SPAWN, dist, nearPath } from "@/lib/village";
import { useAppStore } from "@/lib/store";
import { minigames } from "@/lib/content";
import { pickMiniGames } from "@/lib/minigame";

const st = () => useAppStore.getState();

describe("2부 호떡이 이야기 — 퀘스트 단계", () => {
  it("모든 단계·조각이 있는 놀이·등장인물을 가리키고, 고르기는 3개 이하에 추천 1개", () => {
    for (const c of TALE) {
      expect(c.steps.length, c.id).toBeGreaterThanOrEqual(3);
      expect(c.steps[0].kind, c.id).toBe("talk");
      expect(taleBeats(c).length).toBeGreaterThan(5);
      for (const s of c.steps) {
        if (s.kind === "talk") expect(CHARACTERS[s.npc], s.npc).toBeTruthy();
        if (s.kind === "fetch") {
          expect(s.found.length).toBe(s.spots.length);
          expect(s.spots.length).toBeGreaterThanOrEqual(3);
        }
        if (s.kind === "deliver") {
          expect(s.thanks.length).toBe(s.npcs.length);
          expect(new Set(s.npcs).size).toBe(s.npcs.length);
          for (const n of s.npcs) expect(CHARACTERS[n], n).toBeTruthy();
          expect(s.done.length).toBeGreaterThan(0);
        }
        if (s.kind === "scene")
          for (const b of s.beats) {
            if (b.kind === "mini") {
              expect(minigameById.has(b.id), b.id).toBe(true);
              expect(minigameById.get(b.id)!.area, b.id).toBe("life");
            }
            if (b.kind === "line" && b.who !== "pet" && !isGuest(b.who)) expect(CHARACTERS[b.who], b.who).toBeTruthy();
            if (b.kind === "choose") {
              expect(b.options.length).toBeLessThanOrEqual(3);
              expect(b.options.filter((o) => o.ok)).toHaveLength(1);
              for (const o of b.options) if (!o.ok) expect(o.reply).toMatch(/다시/);
            }
          }
      }
      expect(taleCast(c).length).toBeGreaterThan(0);
    }
  });

  it("모으기 물건은 걸어서 갈 수 있는 땅 위, 서로 떨어져 있다", () => {
    // 3부 물건은 꿈 숲 섬 위(2부를 끝내면 다리가 놓인 뒤)
    setDreamOpen(true);
    for (const c of TALE)
      for (const s of c.steps)
        if (s.kind === "fetch")
          s.spots.forEach((p, i) => {
            expect(blocked(p[0], p[1]), `${c.id}:${i}`).toBe(false);
            expect(findPath(SPAWN, p).length, `${c.id}:${i} 길`).toBeGreaterThan(0);
            s.spots.forEach((q, j) => j !== i && expect(dist(p, q)).toBeGreaterThan(2.5));
          });
    setDreamOpen(false);
  });

  it("1부를 다 했거나 새해가 되면 열린다", () => {
    expect(taleOpen(3, "2026-12-20")).toBe(false);
    expect(taleOpen(8, "2026-12-20")).toBe(true);
    expect(taleOpen(0, "2027-01-01")).toBe(true);
  });

  it("지금 단계: 열리지 않았으면 없음, 끝낸 장 다음 장의 단계", () => {
    expect(talePos(false, [], 0)).toBeNull();
    expect(talePos(true, [], 0)?.step.kind).toBe("talk");
    expect(talePos(true, ["t1"], 1)?.chapter.id).toBe("t2");
    expect(talePos(true, TALE.map((c) => c.id), 0)).toBeNull();
    expect(nextTale([])?.id).toBe("t1");
    const p = talePos(true, [], 0)!;
    expect(parseTaleKey(taleKey(p))).toEqual({ id: "t1", index: 0 });
    expect(parseTaleKey("talk:bori")).toBeNull();
    expect(sceneAfter(talePos(true, [], 1)!)).toBe(true);
    expect(taleHint(talePos(true, [], 1)!, 2)).toMatch(/\(2\/3\)$/);
  });

  it("문장에 금지어 없음", () => {
    for (const c of TALE)
      for (const b of taleBeats(c)) {
        const text = b.kind === "line" ? b.text : b.kind === "choose" ? b.prompt + b.options.map((o) => o.reply).join(" ") : "";
        expect(text).not.toMatch(/빨리 해|틀렸|바보|나쁜 아이|혼날/);
      }
  });
});

describe("이야기 장면 전용 놀이", () => {
  it("일반 생활 놀이에는 섞이지 않는다", () => {
    for (let seed = 0; seed < 5; seed++) {
      let x = seed + 1;
      const rand = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
      const picked = pickMiniGames(minigames, "life", 99, 3, rand);
      expect(picked.length).toBeGreaterThan(5);
      expect(picked.some((g) => g.id.startsWith("mg-tale-"))).toBe(false);
    }
  });
});

describe("퀘스트 진행(저장소)", () => {
  beforeEach(() => useAppStore.setState({ taleDone: [], taleStep: 0, taleFound: [] }));

  it("지금 단계만 한 칸씩 나아가고, 마지막 단계에서 장 끝(별 한 번)", () => {
    const stars = st().progress.stars;
    expect(st().advanceTale("t1", 1)).toBeNull();
    expect(st().advanceTale("t2", 0)).toBeNull();
    expect(st().advanceTale("t1", 0)).toBe("next");
    expect(st().taleStep).toBe(1);
    // 모으기: 같은 것은 한 번만
    expect(st().findTaleItem(0)).toBe(1);
    expect(st().findTaleItem(0)).toBeNull();
    expect(st().findTaleItem(9)).toBeNull();
    expect(st().findTaleItem(2)).toBe(2);
    expect(st().advanceTale("t1", 1)).toBe("next");
    expect(st().taleFound).toEqual([]);
    expect(st().advanceTale("t1", 2)).toBe("done");
    expect(st().taleDone).toEqual(["t1"]);
    expect(st().taleStep).toBe(0);
    expect(st().progress.stars).toBe(stars + 1);
    expect(st().completeTale("t1")).toBe(false);
  });

  it("배달: 받을 이웃 수만큼만 셀 수 있다", () => {
    useAppStore.setState({ taleDone: ["t1", "t2", "t3", "t4"], taleStep: 2, taleFound: [] });
    const s = TALE.find((c) => c.id === "t5")!.steps[2];
    expect(s.kind).toBe("deliver");
    const tp = talePos(true, st().taleDone, 2)!;
    expect(taleHint(tp, 0)).toMatch(/0\/4/);
    expect(st().findTaleItem(3)).toBe(1);
    expect(st().findTaleItem(4)).toBeNull();
    expect(taleHint(tp, 1)).toMatch(/1\/4/);
  });

  it("단계 저장값은 복구할 때 범위를 지킨다", () => {
    useAppStore.setState({ taleStep: 2, taleFound: [1, 3] });
    expect(st().taleStep).toBe(2);
  });
});

describe("2부가 마을에 보이는 것", () => {
  it("오두막 둘레: 이웃 자리는 걸을 수 있고, 오두막은 막혀 있고, 발자국은 섬 안", () => {
    expect(blocked(COTTAGE[0], COTTAGE[1])).toBe(true);
    expect(blocked(BANGAH_SPOT[0], BANGAH_SPOT[1])).toBe(false);
    expect(blocked(HOTTEOK_SPOT[0], HOTTEOK_SPOT[1])).toBe(false);
    for (const o of SCENERY) if (!["cottage", "snow-mound"].includes(o.id)) expect(dist(o.pos, COTTAGE), o.id).toBeGreaterThan(3);
    for (const p of PAW_TRAIL) expect(Math.hypot(p[0], p[1])).toBeLessThan(ISLAND_R - 3);
    expect(nearPath(COTTAGE[0], COTTAGE[1], 1)).toBe(false);
  });

  it("방아 할머니는 2부가 열리면, 호떡이는 2장에서 눈더미를 나온 뒤에", () => {
    expect(taleNpcVisible("bangah", false, [])).toBe(false);
    expect(taleNpcVisible("bangah", true, [])).toBe(true);
    expect(taleNpcVisible("hotteok", true, ["t1"], 2)).toBe(false);
    expect(taleNpcVisible("hotteok", true, ["t1"], 3)).toBe(true);
    expect(taleNpcVisible("hotteok", true, ["t1", "t2"])).toBe(true);
    expect(taleNpcVisible("bori", false, [])).toBe(true);
    expect(tailPeeks(["t1"], 0)).toBe(true);
    expect(tailPeeks(["t1"], 3)).toBe(false);
    expect(tailPeeks([], 0)).toBe(false);
  });

  it("마지막 장(입학식): 맨 끝 장이고, 장면부터 꼬깔이가 입학 꼬깔을 쓴다", () => {
    const fin = TALE[TALE.length - 1];
    expect(fin.id).toBe(FINALE_ID);
    expect(fin.steps[FINALE_SCENE].kind).toBe("scene");
    expect(schoolHatOn([], null)).toBe(false);
    expect(schoolHatOn([], { chapter: fin, index: FINALE_SCENE - 1 })).toBe(false);
    expect(schoolHatOn([], { chapter: fin, index: FINALE_SCENE })).toBe(true);
    expect(schoolHatOn([FINALE_ID], null)).toBe(true);
    expect(castLook("kkokkal", "2027-03-02", true).hat).toEqual(SCHOOL_HAT);
    expect(castLook("kkokkal", "2027-03-02").hat).toEqual(CHARACTERS.kkokkal.look.hat);
    // 크리스마스 머리띠보다 입학 꼬깔이 먼저
    expect(castLook("kkokkal", "2026-12-24", true).hat).toEqual(SCHOOL_HAT);
    expect(castLook("bori", "2027-03-02", true)).toEqual(CHARACTERS.bori.look);
  });

  it("RPG 대화 무대: 배경은 마지막으로 정한 곳, 인물은 말하는 이 + 바로 앞에 말한 이(펫은 왼쪽)", () => {
    const beats: TaleBeat[] = [
      { kind: "line", who: "kkokkal", text: "a" },
      { kind: "line", who: "pet", text: "b" },
      { kind: "mini", id: "x" },
      { kind: "line", who: "bori", text: "c", stage: "classroom" },
      { kind: "line", who: "ttaeng", text: "d" },
    ];
    expect(stageAt(beats, 0, "train")).toBe("train");
    expect(stageAt(beats, 3, "train")).toBe("classroom");
    expect(stageAt(beats, 4, "train")).toBe("classroom");
    expect(stagePair(beats, 0)).toEqual({ left: "pet", right: "kkokkal", speaker: "kkokkal" });
    expect(stagePair(beats, 1)).toEqual({ left: "pet", right: "kkokkal", speaker: "pet" });
    expect(stagePair(beats, 2).speaker).toBe(null);
    expect(stagePair(beats, 3)).toEqual({ left: "pet", right: "bori", speaker: "bori" });
    expect(stagePair(beats, 4)).toEqual({ left: "bori", right: "ttaeng", speaker: "ttaeng" });
    expect(stagePair([{ kind: "line", who: "pet", text: "혼자" }], 0)).toEqual({ left: "pet", right: null, speaker: "pet" });
    // 모든 장에 배경이 있고, 장면마다 무대에 설 인물이 있다
    for (const c of TALE) {
      expect(c.stage, c.id).toBeTruthy();
      const bs = taleBeats(c);
      bs.forEach((b, i) => {
        if (b.kind !== "mini") expect(stagePair(bs, i).speaker).toBe(b.who);
      });
    }
  });
});
