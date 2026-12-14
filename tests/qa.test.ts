import { describe, expect, it } from "vitest";
import { sanitizePersisted, EMPTY_PROGRESS } from "@/lib/store";
import { matchesConditions } from "@/lib/conditions";
import { DEFAULT_PROFILE } from "@/lib/profile";
import { scenarios, checklist, CATEGORY_ORDER } from "@/lib/content";
import { toSpeakable } from "@/lib/tts";

describe("localStorage 손상 데이터 복구", () => {
  it.each([undefined, null, 42, "garbage", [], { progress: "x" }, { progress: { stars: -3 } }])(
    "%j → 기본값으로 복구",
    (raw) => {
      const s = sanitizePersisted(raw);
      expect(s.progress).toEqual(EMPTY_PROGRESS);
      expect(s.profile).toBeNull();
      expect(s.activity).toEqual([]);
    },
  );
  it("멀쩡한 필드는 살리고 깨진 필드만 버린다", () => {
    const s = sanitizePersisted({
      progress: { completedScenarioIds: ["a", "a"], questResults: {}, checklistDoneIds: [], stars: 3 },
      profile: { commute: "rocket" },
      activity: [{ kind: "scenario", id: "a", at: "2026-01-01T00:00:00Z", stars: 1 }, { kind: "oops" }],
    });
    expect(s.progress.stars).toBe(3);
    expect(s.progress.completedScenarioIds).toEqual(["a"]);
    expect(s.profile).toBeNull();
    expect(s.activity).toHaveLength(1);
  });
});

describe("conditions 필터", () => {
  it("프로필이 없으면 조건 없는 시나리오만, 그래도 0개가 아니다", () => {
    const list = scenarios.filter((s) => matchesConditions(s.conditions, null));
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((s) => !s.conditions?.length)).toBe(true);
  });
  it("어떤 프로필 조합에서도 고를 수 있는 카테고리가 1개 이상", () => {
    for (const commute of ["walk", "school-bus", "car", "public-transit"] as const) {
      for (const afterSchool of ["none", "aftercare", "academy", "grandparents"] as const) {
        for (const lunch of ["school", "aftercare"] as const) {
          const p = { ...DEFAULT_PROFILE, commute, afterSchool, lunch };
          const cats = CATEGORY_ORDER.filter((c) =>
            scenarios.some((s) => s.category === c && matchesConditions(s.conditions, p)),
          );
          expect(cats.length).toBeGreaterThan(0);
          expect(checklist.filter((c) => matchesConditions(c.conditions, p)).length).toBeGreaterThan(0);
        }
      }
    }
  });
  it("중첩 필드(selfCare.*) 조건을 읽는다", () => {
    const cond = [{ field: "selfCare.toiletAlone" as const, equals: false }];
    expect(matchesConditions(cond, DEFAULT_PROFILE)).toBe(false);
    expect(matchesConditions(cond, { ...DEFAULT_PROFILE, selfCare: { ...DEFAULT_PROFILE.selfCare, toiletAlone: false } })).toBe(true);
  });
});

describe("콘텐츠 톤 검수", () => {
  const harsh = ["혼나", "혼날", "무서", "위험", "큰일", "다쳐", "다칠", "벌을", "절대", "나쁜", "창피", "바보", "틀렸"];
  it("시나리오 피드백에 훈계·공포 표현이 없다", () => {
    for (const s of scenarios) {
      for (const c of s.choices) {
        for (const w of harsh) expect(c.feedback.includes(w), `${s.id}/${c.id}: ${w}`).toBe(false);
      }
    }
  });
  it("비권장 선택 피드백은 다시 고를 여지를 남긴다(질문형 또는 다음 시도 언급)", () => {
    for (const s of scenarios) {
      for (const c of s.choices.filter((c) => !c.isRecommended)) {
        expect(/\?|다음엔|해 봐도|해 볼 수/.test(c.feedback), `${s.id}/${c.id}`).toBe(true);
      }
    }
  });
});

describe("TTS 텍스트 다듬기", () => {
  it("이모지를 빼고 읽는다", () => {
    expect(toSpeakable("🍎🍎 몇 개일까?")).toBe("몇 개일까?");
  });
});
