import { describe, expect, it } from "vitest";
import scenarios from "@/content/scenarios.json";
import quests from "@/content/quests.json";
import checklist from "@/content/checklist.json";
import {
  ChecklistFileSchema,
  QuestsFileSchema,
  ScenariosFileSchema,
} from "@/lib/schema";
import { PHASE_ORDER } from "@/lib/profile";

function uniqueIds(items: { id: string }[]) {
  return new Set(items.map((i) => i.id)).size === items.length;
}

describe("content/scenarios.json", () => {
  const parsed = ScenariosFileSchema.safeParse(scenarios);
  it("스키마를 통과한다", () => {
    expect(parsed.error?.issues ?? []).toEqual([]);
  });
  it("id가 중복되지 않는다", () => {
    expect(uniqueIds(scenarios)).toBe(true);
  });
  it("nextScenarioId는 존재하는 시나리오를 가리킨다", () => {
    const ids = new Set(scenarios.map((s) => s.id));
    for (const s of parsed.data ?? []) {
      for (const c of s.choices) {
        if (c.nextScenarioId) expect(ids.has(c.nextScenarioId), `${s.id}/${c.id}`).toBe(true);
      }
    }
  });
});

describe("content/quests.json", () => {
  const parsed = QuestsFileSchema.safeParse(quests);
  it("스키마를 통과한다", () => {
    expect(parsed.error?.issues ?? []).toEqual([]);
  });
  it("id가 중복되지 않는다", () => {
    expect(uniqueIds(quests)).toBe(true);
  });
});

describe("content/checklist.json", () => {
  const parsed = ChecklistFileSchema.safeParse(checklist);
  it("스키마를 통과한다", () => {
    expect(parsed.error?.issues ?? []).toEqual([]);
  });
  it("id가 중복되지 않는다", () => {
    expect(uniqueIds(checklist)).toBe(true);
  });
  it("linkedScenarioId는 존재하는 시나리오를 가리킨다", () => {
    const ids = new Set(scenarios.map((s) => s.id));
    for (const c of parsed.data ?? []) {
      if (c.linkedScenarioId) expect(ids.has(c.linkedScenarioId), c.id).toBe(true);
    }
  });
});

describe("3단계 시나리오 기준", () => {
  it("20개 이상, 카테고리별 최소 배분을 지킨다", () => {
    expect(scenarios.length).toBeGreaterThanOrEqual(20);
    const count: Record<string, number> = {};
    for (const s of scenarios) count[s.category] = (count[s.category] ?? 0) + 1;
    const min = { morning: 3, classroom: 4, lunch: 3, toilet: 2, friends: 3, teacher: 2, safety: 2, "after-school": 1, adapt: 5 };
    for (const [k, n] of Object.entries(min)) expect(count[k] ?? 0, k).toBeGreaterThanOrEqual(n);
  });
  it("commute/afterSchool/lunch 조건 시나리오가 3개 이상", () => {
    const n = scenarios.filter((s) =>
      (s as { conditions?: { field: string }[] }).conditions?.some((c) =>
        ["commute", "afterSchool", "lunch"].includes(c.field),
      ),
    ).length;
    expect(n).toBeGreaterThanOrEqual(3);
  });
  it("situation은 2~3문장", () => {
    for (const s of scenarios) {
      const n = s.situation.split(/[.?!](?:\s|$)/).filter((x) => x.trim()).length;
      expect(n, s.id).toBeGreaterThanOrEqual(2);
      expect(n, s.id).toBeLessThanOrEqual(3);
    }
  });
});

describe("4단계 문항 기준", () => {
  it("90문항, 과목 30개씩, 스킬 10개씩", () => {
    expect(quests).toHaveLength(90);
    const bySkill: Record<string, number> = {};
    for (const q of quests) bySkill[`${q.subject}/${q.skill}`] = (bySkill[`${q.subject}/${q.skill}`] ?? 0) + 1;
    expect(Object.keys(bySkill)).toHaveLength(9);
    for (const [k, n] of Object.entries(bySkill)) expect(n, k).toBe(10);
  });
  it("level 분포가 대략 1:2:1", () => {
    for (const subject of ["korean", "math", "english"]) {
      const qs = quests.filter((q) => q.subject === subject);
      const c = [1, 2, 3].map((l) => qs.filter((q) => q.level === l).length);
      expect(c[1], subject).toBe(15);
      expect(c[0], subject).toBeGreaterThanOrEqual(6);
      expect(c[2], subject).toBeGreaterThanOrEqual(6);
    }
  });
  it("answerIndex가 고르게 분산(과목별 각 위치 7~13개)", () => {
    for (const subject of ["korean", "math", "english"]) {
      const qs = quests.filter((q) => q.subject === subject);
      for (const i of [0, 1, 2]) {
        const n = qs.filter((q) => q.answerIndex === i).length;
        expect(n, `${subject}:${i}`).toBeGreaterThanOrEqual(7);
        expect(n, `${subject}:${i}`).toBeLessThanOrEqual(13);
      }
    }
  });
  it("영어 문항은 모두 promptAudio가 있다", () => {
    for (const q of quests.filter((q) => q.subject === "english")) {
      expect((q as { promptAudio?: string }).promptAudio, q.id).toBeTruthy();
    }
  });
});

describe("6단계 체크리스트 기준", () => {
  it("30개 이상, 시기별로 4개 이상", () => {
    expect(checklist.length).toBeGreaterThanOrEqual(30);
    for (const phase of ["d-90", "d-60", "d-30", "d-7", "first-week", "weeks-2-4"]) {
      expect(checklist.filter((c) => c.phase === phase).length, phase).toBeGreaterThanOrEqual(4);
    }
  });
  it("놓치기 쉬운 항목을 포함한다", () => {
    const text = checklist.map((c) => c.title).join(" ");
    for (const kw of ["화장실", "단추", "우유갑", "이름표", "알림장", "수면"]) {
      expect(text, kw).toContain(kw);
    }
  });
  it("conditions로 옵션과 연동된 항목이 있다", () => {
    const n = checklist.filter((c) => ((c as { conditions?: unknown[] }).conditions ?? []).length > 0).length;
    expect(n).toBeGreaterThanOrEqual(5);
  });
});

describe("20단계 적응 단계", () => {
  it("학교랑 친해지기 이야기와 2~4주 체크리스트가 서로 이어진다", () => {
    const adapt = scenarios.filter((s) => s.category === "adapt");
    expect(adapt.length).toBeGreaterThanOrEqual(5);
    const later = checklist.filter((c) => c.phase === "weeks-2-4");
    const ids = new Set(adapt.map((s) => s.id));
    expect(later.filter((c) => c.linkedScenarioId && ids.has(c.linkedScenarioId)).length).toBeGreaterThanOrEqual(3);
  });
  it("시기 순서는 첫 주 다음이 2~4주", () => {
    expect(PHASE_ORDER.slice(-2)).toEqual(["first-week", "weeks-2-4"]);
  });
});
