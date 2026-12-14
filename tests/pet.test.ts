import { beforeEach, describe, expect, it } from "vitest";
import { sanitizePersisted, useAppStore } from "@/lib/store";
import { STAGES, XP, stageFromXp, stageProgress } from "@/lib/pet";
import { scenarios, checklist } from "@/lib/content";
import { euro, iGa } from "@/lib/josa";

const st = () => useAppStore.getState();

beforeEach(() => {
  st().resetAll();
});

describe("펫 성장 단계", () => {
  it("단계 경계값", () => {
    for (const s of STAGES) {
      expect(stageFromXp(s.minXp)).toBe(s.stage);
      if (s.minXp > 0) expect(stageFromXp(s.minXp - 1)).toBe(s.stage - 1);
    }
    expect(stageProgress(99999).remain).toBe(0);
  });
});

describe("스토어 성장 보상", () => {
  it("시나리오 2개면 알이 부화한다(levelUp 0→1)", () => {
    st().createPet("말랑이", "mint");
    st().completeScenario(scenarios[0].id);
    expect(st().levelUp).toBeNull();
    st().completeScenario(scenarios[1].id);
    expect(st().xp).toBe(XP.scenarioFirst * 2);
    expect(st().levelUp).toEqual({ from: 0, to: 1 });
    st().dismissLevelUp();
    expect(st().levelUp).toBeNull();
  });

  it("다시 한 시나리오는 작은 보상만", () => {
    st().completeScenario(scenarios[0].id);
    st().completeScenario(scenarios[0].id);
    expect(st().xp).toBe(XP.scenarioFirst + XP.scenarioReplay);
  });

  it("체크리스트는 껐다 켜도 처음 한 번만 성장", () => {
    const id = checklist[0].id;
    st().toggleChecklist(id);
    st().toggleChecklist(id);
    st().toggleChecklist(id);
    expect(st().xp).toBe(XP.checklist);
  });

  it("쓰다듬기 하트는 하루 5개까지", () => {
    const got = Array.from({ length: 8 }, () => st().cuddle());
    expect(got.filter(Boolean)).toHaveLength(5);
    expect(st().hearts).toBe(5);
  });

  it("오늘의 퀘스트 3개를 해야 보물상자, 하루 한 번", () => {
    expect(st().claimDaily()).toBe(false);
    st().completeScenario(scenarios[0].id);
    st().recordQuest("korean", 8, 10);
    st().toggleChecklist(checklist[0].id);
    const before = st().xp;
    expect(st().claimDaily()).toBe(true);
    expect(st().xp).toBe(before + XP.daily);
    expect(st().claimDaily()).toBe(false);
  });
});

describe("저장 데이터 복구(펫 필드)", () => {
  it("깨진 펫·음수 xp는 버린다", () => {
    const s = sanitizePersisted({ pet: { name: 3, color: "gold" }, xp: -5, hearts: "many" });
    expect(s.pet).toBeNull();
    expect(s.xp).toBe(0);
    expect(s.hearts).toBe(0);
  });
  it("멀쩡한 펫은 유지", () => {
    const pet = { name: "콩콩이", color: "peach", hatchedAt: "2026-12-14T00:00:00Z" };
    expect(sanitizePersisted({ pet, xp: 90 }).pet).toEqual({ ...pet, species: "mochi" });
  });
});

describe("조사", () => {
  it("이/가, 으로/로", () => {
    expect(iGa("말랑이")).toBe("말랑이가");
    expect(iGa("반짝")).toBe("반짝이");
    expect(euro("꼬마")).toBe("꼬마로");
    expect(euro("예비 1학년")).toBe("예비 1학년으로");
    expect(euro("아기")).toBe("아기로");
  });
});
