import type { OptionProfile, QuestItem, Subject } from "./schema";

export const QUEST_LENGTH = 10;

export type Attempt = { itemId: string; skill: string; firstTry: boolean; tries: number };

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 아이 설정에 따라 가장 어려운 레벨을 정한다. 설정이 없으면 전체 */
export function maxLevelFor(subject: Subject, profile: OptionProfile | null): 1 | 2 | 3 {
  if (!profile) return 3;
  if (subject === "korean") return profile.readingLevel === "pre-reader" ? 2 : 3;
  if (subject === "english") return profile.englishExposure === "none" ? 2 : 3;
  return 3;
}

/**
 * 과목에서 10문항을 고른다: 스킬별로 고르게(4/3/3), 쉬운 것부터.
 */
export function pickQuestItems(
  all: QuestItem[],
  subject: Subject,
  profile: OptionProfile | null,
  rand: () => number = Math.random,
): QuestItem[] {
  const maxLevel = maxLevelFor(subject, profile);
  const pool = all.filter((q) => q.subject === subject);
  const skills = [...new Set(pool.map((q) => q.skill))];
  const bySkill = skills.map((skill) => {
    const list = pool.filter((q) => q.skill === skill);
    const preferred = shuffle(list.filter((q) => q.level <= maxLevel), rand);
    const rest = shuffle(list.filter((q) => q.level > maxLevel), rand);
    return [...preferred, ...rest];
  });
  const picked: QuestItem[] = [];
  let round = 0;
  while (picked.length < Math.min(QUEST_LENGTH, pool.length)) {
    for (const list of bySkill) {
      if (picked.length >= QUEST_LENGTH) break;
      const q = list[round];
      if (q) picked.push(q);
    }
    round++;
    if (round > pool.length) break;
  }
  return picked.sort((a, b) => a.level - b.level);
}

export type QuestSummary = {
  goodSkills: string[];
  practiceSkill: string | null;
  firstTryCount: number;
  parentPraise: string;
};

const PARENT_PRAISE: Record<Subject, string[]> = {
  korean: [
    "\"소리를 하나씩 이어서 읽어 보더라. 천천히 하는 모습이 멋졌어.\"",
    "\"모르는 글자도 끝까지 들여다보던데? 포기하지 않는 게 정말 대단해.\"",
  ],
  math: [
    "\"손가락으로 하나씩 세는 거 봤어. 꼼꼼하게 확인하는 게 멋지다.\"",
    "\"헷갈려도 다시 세어 보더라. 그렇게 하면 점점 쉬워져.\"",
  ],
  english: [
    "\"영어 소리를 끝까지 듣고 골랐구나. 귀 기울이는 모습이 멋졌어.\"",
    "\"처음 듣는 소리도 따라 해 보더라. 용기 있게 해 본 게 최고야.\"",
  ],
};

export function summarize(subject: Subject, attempts: Attempt[]): QuestSummary {
  const stats = new Map<string, { first: number; total: number; extraTries: number }>();
  for (const a of attempts) {
    const s = stats.get(a.skill) ?? { first: 0, total: 0, extraTries: 0 };
    s.total += 1;
    if (a.firstTry) s.first += 1;
    s.extraTries += a.tries - 1;
    stats.set(a.skill, s);
  }
  const entries = [...stats.entries()];
  const goodSkills = entries
    .filter(([, s]) => s.first / s.total >= 0.6)
    .sort((a, b) => b[1].first / b[1].total - a[1].first / a[1].total)
    .map(([k]) => k);
  const practice = entries
    .filter(([, s]) => s.extraTries > 0)
    .sort((a, b) => b[1].extraTries - a[1].extraTries)[0];
  const firstTryCount = attempts.filter((a) => a.firstTry).length;
  const praises = PARENT_PRAISE[subject];
  const parentPraise = praises[practice ? 1 : 0];
  const practiceSkill = practice ? practice[0] : null;
  return {
    goodSkills: goodSkills.filter((k) => k !== practiceSkill),
    practiceSkill,
    firstTryCount,
    parentPraise,
  };
}
