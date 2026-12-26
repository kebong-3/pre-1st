import { WEEK_BY_ID } from "./school-week";
import { dayflows, radioEpisodes, scenarioById, storybooks } from "./content";
import { LIFE_BY_ID, type LifeId } from "./life";
import { CHAPTERS } from "./story";
import { TALE_BY_ID } from "./tale";
import { recentRadioIds } from "./radio";
import { AREA_QUESTIONS, type RecArea } from "./recommend";
import type { Area, ChecklistCategory, ChecklistItem, Phase } from "./schema";

/**
 * 이번 주 대화 질문 3개: 들은 라디오 질문 → 많이 한 영역 → 덜 한 영역 순.
 * 비교·평가 없이 아이의 말을 여는 질문만.
 */
export function weeklyQuestions(activity: { kind: string; id: string; at: string }[], days: string[], counts: Record<Area, number>): string[] {
  const out: string[] = [];
  const add = (q: string | undefined) => {
    if (q && !out.includes(q)) out.push(q);
  };
  for (const id of recentRadioIds(activity, days)) add(radioEpisodes.find((e) => e.id === id)?.parentQuestions[0]);
  const areas = (Object.keys(counts) as Area[]).filter((a) => a !== "english" || counts.english > 0);
  const byMost = [...areas].sort((a, b) => counts[b] - counts[a]);
  for (const a of byMost) add(AREA_QUESTIONS[a]);
  return out.slice(0, 3);
}

const PHASE_ORDER: Phase[] = ["d-90", "d-60", "d-30", "d-7", "first-week", "weeks-2-4"];

/** 덜 해 본 영역과 이어지는 체크리스트 분류 */
const AREA_CATEGORIES: Record<RecArea, ChecklistCategory[]> = {
  life: ["self-care", "supplies", "classroom"],
  math: ["academic"],
  korean: ["academic"],
  emotion: ["social"],
};

/**
 * 다음 주 체크리스트 추천 3개: 아직 안 한 것 중 이른 시기부터,
 * 같은 시기면 이번 주 덜 해 본 영역과 이어지는 것을 먼저.
 */
export function nextWeekChecklist(items: ChecklistItem[], doneIds: string[], leastAreas: RecArea[], n = 3): ChecklistItem[] {
  const prefer = new Set(leastAreas.flatMap((a) => AREA_CATEGORIES[a]));
  return items
    .filter((c) => !doneIds.includes(c.id))
    .map((c, i) => ({ c, i }))
    .sort((x, y) => PHASE_ORDER.indexOf(x.c.phase) - PHASE_ORDER.indexOf(y.c.phase) || Number(prefer.has(y.c.category)) - Number(prefer.has(x.c.category)) || x.i - y.i)
    .slice(0, n)
    .map((x) => x.c);
}

/* ---------------- 오늘 리포트 집계(한 기준) ---------------- */

type LogLike = { kind: string; id: string; at: string; stars: number; subject?: string };

/** 리포트에 "해 본 이야기·놀이"로 세는 기록 종류(대화 질문·체크리스트·매일 쓰다듬기 같은 건 빼고) */
export const PLAY_KINDS = ["scenario", "story", "day", "life", "book", "radio", "quest"] as const;
export type PlayKind = (typeof PLAY_KINDS)[number];

export const PLAY_KIND_LABEL: Record<PlayKind, string> = {
  scenario: "학교 탐험",
  story: "마을 이야기",
  day: "1학년의 하루",
  life: "생활 놀이",
  book: "그림책",
  radio: "펫 라디오",
  quest: "공부 놀이",
};

/** 기록 하나의 제목(모르면 null) */
export function playTitle(a: { kind: string; id: string }): string | null {
  switch (a.kind) {
    case "scenario":
      return scenarioById.get(a.id)?.title ?? null;
    case "life":
      return LIFE_BY_ID.get(a.id as LifeId)?.title ?? null;
    case "story": {
      if (a.id.startsWith("tale-")) return TALE_BY_ID.get(a.id.slice(5))?.title ?? null;
      return CHAPTERS.find((c) => c.id === a.id)?.title ?? null;
    }
    case "day":
      return dayflows.find((d) => d.id === a.id)?.title ?? WEEK_BY_ID.get(a.id)?.title ?? null;
    case "book":
      return storybooks.find((b) => b.id === a.id)?.title ?? null;
    case "radio":
      return radioEpisodes.find((e) => e.id === a.id)?.title ?? null;
    default:
      return null;
  }
}

export type PlaySummary = {
  /** 이야기(학교 탐험·마을 이야기·1학년의 하루·그림책·라디오): 같은 것은 한 번만 */
  stories: { kind: PlayKind; id: string; title: string }[];
  /** 생활 놀이: 같은 것은 한 번만 */
  life: { id: string; title: string }[];
  /** 공부 놀이 판 수(과목별) */
  quests: Record<string, number>;
  stars: number;
  /** 무엇이든 한 기록이 있는지 */
  any: boolean;
};

/**
 * 주어진 날짜(로컬 YYYY-MM-DD 목록)에 마친 이야기·놀이를 한 기준으로 모은다.
 * 저장된 기록(activity)에서 매번 다시 계산하므로 예전 기록도 그대로 반영된다.
 */
export function playSummary(activity: LogLike[], days: string[], dayOf: (iso: string) => string | null): PlaySummary {
  const set = new Set(days);
  const stories = new Map<string, PlaySummary["stories"][number]>();
  const life = new Map<string, { id: string; title: string }>();
  const quests: Record<string, number> = {};
  let stars = 0;
  let any = false;
  for (const a of activity) {
    const d = dayOf(a.at);
    if (!d || !set.has(d)) continue;
    any = true;
    stars += a.stars;
    if (!(PLAY_KINDS as readonly string[]).includes(a.kind)) continue;
    const kind = a.kind as PlayKind;
    if (kind === "quest") {
      const s = a.subject ?? a.id;
      quests[s] = (quests[s] ?? 0) + 1;
      continue;
    }
    const title = playTitle(a) ?? PLAY_KIND_LABEL[kind];
    if (kind === "life") life.set(a.id, { id: a.id, title });
    else stories.set(`${kind}:${a.id}`, { kind, id: a.id, title });
  }
  return { stories: [...stories.values()], life: [...life.values()], quests, stars, any };
}
