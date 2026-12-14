import { describe, expect, it } from "vitest";
import scenarios from "@/content/scenarios.json";
import quests from "@/content/quests.json";
import checklist from "@/content/checklist.json";
import {
  ChecklistFileSchema,
  QuestsFileSchema,
  ScenariosFileSchema,
} from "@/lib/schema";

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
