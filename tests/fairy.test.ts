import { describe, expect, it } from "vitest";
import dayflow from "@/content/dayflow.json";
import { FAIRIES, FAIRY_BY_ID, fairyFound, foundFairies } from "@/lib/fairy";
import { LIFE_IDS } from "@/lib/life";
import { sanitizePersisted } from "@/lib/store";
import { TALE_BY_ID } from "@/lib/tale";

const none = { lifeDone: {}, daysDone: [], taleDone: [] };

describe("새싹 요정 12", () => {
  it("12명, 이름·습관이 겹치지 않고 모두 실제로 할 수 있는 것과 이어진다", () => {
    expect(FAIRIES).toHaveLength(12);
    expect(new Set(FAIRIES.map((f) => f.id)).size).toBe(12);
    expect(new Set(FAIRIES.map((f) => f.name)).size).toBe(12);
    const dayIds = (dayflow as { id: string }[]).map((d) => d.id);
    for (const f of FAIRIES) {
      const n = f.need;
      if ("life" in n) expect(LIFE_IDS as readonly string[], f.id).toContain(n.life);
      else if ("day" in n) expect(dayIds, f.id).toContain(n.day);
      else expect(TALE_BY_ID.has(n.tale), f.id).toBe(true);
    }
  });

  it("하면 만난다(뽑기 없음): 아무것도 안 하면 0명, 모두 하면 12명", () => {
    expect(foundFairies(none)).toEqual([]);
    const all = {
      lifeDone: Object.fromEntries(LIFE_IDS.map((id) => [id, 1])),
      daysDone: ["day-1", "day-rain"],
      taleDone: ["t4", "t8"],
    };
    expect(foundFairies(all)).toHaveLength(12);
    expect(fairyFound(FAIRY_BY_ID.get("handwash")!, { ...none, lifeDone: { handwash: 2 } })).toBe(true);
    expect(fairyFound(FAIRY_BY_ID.get("umbrella")!, { ...none, daysDone: ["day-1"] })).toBe(false);
  });

  it("저장된 '본 요정' 목록은 아는 요정만, 겹치지 않게 불러온다", () => {
    const s = sanitizePersisted({ fairiesSeen: ["handwash", "handwash", "zzz"] });
    expect(s.fairiesSeen).toEqual(["handwash"]);
  });
});
