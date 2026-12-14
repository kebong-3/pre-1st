import { describe, expect, it } from "vitest";
import { checklist } from "@/lib/content";
import { areaCounts, areaOfLog, recommendAreas, REC_META } from "@/lib/recommend";
import { nextWeekChecklist, weeklyQuestions } from "@/lib/report";
import { lastDays } from "@/lib/pet";

const at = (d: number, h = 10) => new Date(2026, 11, d, h).toISOString();
const days = lastDays(7, new Date(2026, 11, 14));

describe("영역 집계", () => {
  it("기록 종류를 영역으로 바꾼다", () => {
    expect(areaOfLog({ kind: "scenario", id: "x", at: "" })).toBe("life");
    expect(areaOfLog({ kind: "radio", id: "x", at: "" })).toBe("emotion");
    expect(areaOfLog({ kind: "quest", id: "x", at: "", subject: "math" })).toBe("math");
    expect(areaOfLog({ kind: "checklist", id: "x", at: "" })).toBeNull();
  });
  it("7일 밖·깨진 날짜는 세지 않는다", () => {
    const c = areaCounts(
      [
        { kind: "quest", id: "q", at: at(14), subject: "math" },
        { kind: "quest", id: "q", at: at(1), subject: "math" },
        { kind: "book", id: "b", at: "nope" },
        { kind: "day", id: "d", at: at(8) },
      ],
      days,
    );
    expect(c).toEqual({ life: 1, korean: 0, math: 1, english: 0, emotion: 0 });
  });
});

describe("오늘 추천 3가지", () => {
  it("덜 해 본 영역 3개(영어 제외)", () => {
    const r = recommendAreas({ life: 5, korean: 0, math: 2, english: 0, emotion: 1 }, "2026-12-14");
    expect(r).toEqual(["korean", "emotion", "math"]);
  });
  it("같은 날은 같은 추천, 서로 다른 3개", () => {
    const z = { life: 0, korean: 0, math: 0, english: 0, emotion: 0 };
    const a = recommendAreas(z, "2026-12-14");
    expect(recommendAreas(z, "2026-12-14")).toEqual(a);
    expect(new Set(a).size).toBe(3);
    expect(a).not.toContain("english");
  });
  it("동점이면 날마다 순서가 돈다", () => {
    const z = { life: 0, korean: 0, math: 0, english: 0, emotion: 0 };
    const set = new Set(["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"].map((d) => recommendAreas(z, d).join()));
    expect(set.size).toBeGreaterThan(1);
  });
  it("추천마다 갈 곳이 있다", () => {
    for (const m of Object.values(REC_META)) expect(m.href.startsWith("/")).toBe(true);
  });
});

describe("주간 리포트", () => {
  it("대화 질문 3개: 들은 라디오 질문이 먼저", () => {
    const counts = { life: 3, korean: 0, math: 1, english: 0, emotion: 1 };
    const q = weeklyQuestions([{ kind: "radio", id: "radio-lunch", at: at(13) }], days, counts);
    expect(q).toHaveLength(3);
    expect(q[0]).toBe("오늘 급식에서 제일 맛있었던 건 뭐야?");
    expect(new Set(q).size).toBe(3);
  });
  it("비교 표현을 쓰지 않는다", () => {
    const q = weeklyQuestions([], days, { life: 0, korean: 0, math: 0, english: 0, emotion: 0 }).join(" ");
    for (const w of ["또래", "평균", "보다 잘", "백분위", "등수"]) expect(q).not.toContain(w);
  });
  it("다음 주 체크리스트: 안 한 것 중 이른 시기, 같은 시기면 덜 해 본 영역 먼저", () => {
    const next = nextWeekChecklist(checklist, [], ["emotion"]);
    expect(next).toHaveLength(3);
    expect(next.every((c) => c.phase === "d-90")).toBe(true);
    expect(next[0].category).toBe("social");
    const ids = checklist.filter((c) => c.phase === "d-90").map((c) => c.id);
    expect(nextWeekChecklist(checklist, ids, ["life"]).every((c) => c.phase !== "d-90")).toBe(true);
  });
});
