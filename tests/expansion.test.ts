import { describe, expect, it } from "vitest";
import minigamesJson from "@/content/minigames.json";
import dayflowJson from "@/content/dayflow.json";
import radioJson from "@/content/radio.json";
import storybookJson from "@/content/storybook.json";
import emotionsJson from "@/content/emotions.json";
import {
  DayFlowFileSchema,
  EmotionsFileSchema,
  FORBIDDEN_WORDS,
  MINIGAME_KINDS,
  MiniGameSchema,
  MiniGamesFileSchema,
  RadioFileSchema,
  StorybookFileSchema,
} from "@/lib/schema";
import { dayflows, emotions, minigameById, minigames, radioEpisodes, scenarioById, storybooks } from "@/lib/content";

const issues = (r: { error?: { issues: unknown[] } }) => r.error?.issues ?? [];
const unique = (ids: string[]) => new Set(ids).size === ids.length;

/** JSON 안의 모든 문자열을 모은다 */
function allStrings(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => allStrings(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => allStrings(x, out));
  return out;
}

describe("새 콘텐츠 파일이 스키마를 통과한다", () => {
  it.each([
    ["minigames", MiniGamesFileSchema, minigamesJson],
    ["dayflow", DayFlowFileSchema, dayflowJson],
    ["radio", RadioFileSchema, radioJson],
    ["storybook", StorybookFileSchema, storybookJson],
    ["emotions", EmotionsFileSchema, emotionsJson],
  ] as const)("%s", (_, schema, json) => {
    expect(issues(schema.safeParse(json))).toEqual([]);
  });
});

describe("미니게임", () => {
  it("13가지 종류가 모두 1개 이상 있다", () => {
    expect(MINIGAME_KINDS).toHaveLength(13);
    for (const k of MINIGAME_KINDS) expect(minigames.some((g) => g.kind === k), k).toBe(true);
  });
  it("id가 중복되지 않는다", () => {
    expect(unique(minigames.map((g) => g.id))).toBe(true);
  });
  it("지시문은 읽어줄 수 있는 한국어 문장이다", () => {
    for (const g of minigames) expect(/[가-힣]{2,}/.test(g.prompt), g.id).toBe(true);
  });

  const base = { id: "x", area: "math", level: 1, prompt: "세어 볼까?", praise: "잘했어!" };
  it.each([
    ["선택지 4개", { ...base, kind: "count", item: "🍎", count: 3, choices: [1, 2, 3, 4] }],
    ["정답이 선택지에 없음", { ...base, kind: "count", item: "🍎", count: 7, choices: [1, 2, 3] }],
    ["선택지 중복", { ...base, kind: "combine", item: "🍎", a: 1, b: 1, choices: [2, 2, 3] }],
    ["모으기 합 10 초과", { ...base, kind: "combine", item: "🍎", a: 6, b: 6, choices: [12, 11, 10] }],
    ["시계 정답 불일치", { ...base, kind: "clock", time: { hour: 3, minute: 0 }, choices: [{ hour: 3, minute: 0 }, { hour: 4, minute: 0 }, { hour: 5, minute: 0 }], answerIndex: 1 }],
    ["시계 15분", { ...base, kind: "clock", time: { hour: 3, minute: 15 }, choices: [{ hour: 3, minute: 15 }, { hour: 4, minute: 0 }, { hour: 5, minute: 0 }], answerIndex: 0 }],
    ["달력 정답 요일 없음", { ...base, kind: "calendar", baseDay: 1, offset: 1, choices: [3, 4, 5] }],
    ["짝 4쌍", { ...base, kind: "match", pairs: [1, 2, 3, 4].map((n) => ({ left: `a${n}`, right: `b${n}` })) }],
    ["순서 4단계", { ...base, kind: "order", steps: [1, 2, 3, 4].map((n) => ({ label: `s${n}`, emoji: "🙂" })) }],
    ["바구니 4개", { ...base, kind: "sort", bins: [1, 2, 3, 4].map((n) => ({ label: `b${n}`, emoji: "🧺" })), items: [{ label: "i", emoji: "🍎", bin: 0 }, { label: "j", emoji: "🍐", bin: 1 }] }],
    ["패턴 규칙 불일치", { ...base, kind: "pattern", unit: ["🟥", "🟦"], shownLength: 4, choices: ["🟦", "🟥", "🟨"], answerIndex: 0 }],
  ])("거부: %s", (_, g) => {
    expect(MiniGameSchema.safeParse(g).success).toBe(false);
  });
});

describe("1학년의 하루", () => {
  const scenes = dayflows.flatMap((d) => d.scenes);
  it("장면 id가 중복되지 않는다", () => {
    expect(unique(scenes.map((s) => s.id))).toBe(true);
  });
  it("장면 활동이 실제 시나리오·미니게임을 가리킨다", () => {
    for (const s of scenes) {
      const ok = s.activity.type === "scenario" ? scenarioById.has(s.activity.id) : minigameById.has(s.activity.id);
      expect(ok, `${s.id} → ${s.activity.id}`).toBe(true);
    }
  });
  it("조건 없는 장면만으로도 하루가 이어진다(설정 전 아이)", () => {
    expect(scenes.filter((s) => !s.conditions).length).toBeGreaterThanOrEqual(5);
  });
});

describe("라디오·그림책·감정", () => {
  it("라디오 회차의 미니게임이 존재한다", () => {
    for (const r of radioEpisodes) if (r.minigameId) expect(minigameById.has(r.minigameId), r.id).toBe(true);
  });
  it("id 중복 없음", () => {
    expect(unique(radioEpisodes.map((r) => r.id))).toBe(true);
    expect(unique(storybooks.map((b) => b.id))).toBe(true);
    expect(unique(emotions.cards.map((c) => c.id))).toBe(true);
  });
  it("기분 체크인은 정확히 3개", () => {
    expect(emotions.checkin.map((c) => c.id).sort()).toEqual(["good", "okay", "worried"]);
  });
});

describe("아이 화면 문구 톤", () => {
  const files = { minigamesJson, dayflowJson, radioJson, storybookJson, emotionsJson };
  it.each(Object.entries(files))("%s에 금지어가 없다", (_, json) => {
    for (const s of allStrings(json)) {
      for (const w of FORBIDDEN_WORDS) expect(s.includes(w), `"${w}" in "${s}"`).toBe(false);
    }
  });
});
