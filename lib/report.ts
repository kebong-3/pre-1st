import { radioEpisodes } from "./content";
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
