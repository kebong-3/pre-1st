import type { MiniGame, OptionProfile, QuestItem, QuestResult, Subject } from "./schema";
import { pickMiniGames, skillOf } from "./minigame";

export const QUEST_LENGTH = 10;

/** 한 판 구성: 문항 수 + 미니게임 수 */
export const ROUND_MIX: Record<Subject, { quiz: number; games: number }> = {
  korean: { quiz: 5, games: 5 },
  math: { quiz: 5, games: 5 },
  english: { quiz: 7, games: 3 },
  life: { quiz: 0, games: 6 },
};

export type RoundItem = { type: "quiz"; item: QuestItem } | { type: "game"; game: MiniGame };
export const roundItemId = (r: RoundItem) => (r.type === "quiz" ? r.item.id : r.game.id);
export const roundItemSkill = (r: RoundItem) => (r.type === "quiz" ? r.item.skill : skillOf(r.game));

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
 * 지난 판 첫 시도 정답률로 이번 판의 최고 레벨을 정한다.
 * 50% 미만 → 1, 80% 미만 → 2까지, 그 이상 → 아이 설정이 허락하는 만큼.
 */
export function adaptiveMaxLevel(subject: Subject, profile: OptionProfile | null, last?: QuestResult): 1 | 2 | 3 {
  const base = maxLevelFor(subject, profile);
  if (!last?.lastTotal) return base;
  const ratio = (last.lastCorrect ?? 0) / last.lastTotal;
  if (ratio < 0.5) return 1;
  if (ratio < 0.8) return Math.min(base, 2) as 1 | 2;
  return base;
}

/**
 * 과목에서 문항을 고른다(기본 10개): 스킬별로 고르게, 쉬운 것부터.
 */
export function pickQuestItems(
  all: QuestItem[],
  subject: Subject,
  profile: OptionProfile | null,
  rand: () => number = Math.random,
  opts: { length?: number; maxLevel?: number } = {},
): QuestItem[] {
  const QUEST_LENGTH = opts.length ?? 10;
  const maxLevel = opts.maxLevel ?? maxLevelFor(subject, profile);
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

/** 문항과 미니게임을 번갈아 섞은 한 판 */
export function buildRound(
  quizzes: QuestItem[],
  games: MiniGame[],
  subject: Subject,
  profile: OptionProfile | null,
  last?: QuestResult,
  rand: () => number = Math.random,
): RoundItem[] {
  const mix = ROUND_MIX[subject];
  const maxLevel = adaptiveMaxLevel(subject, profile, last);
  const q = mix.quiz ? pickQuestItems(quizzes, subject, profile, rand, { length: mix.quiz, maxLevel }) : [];
  const g = pickMiniGames(games, subject, mix.games, maxLevel, rand);
  const out: RoundItem[] = [];
  for (let i = 0; i < Math.max(q.length, g.length); i++) {
    if (q[i]) out.push({ type: "quiz", item: q[i] });
    if (g[i]) out.push({ type: "game", game: g[i] });
  }
  return out;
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
  life: [
    "\"순서랑 짝을 하나하나 생각해서 고르더라. 학교에서도 혼자 척척 하겠다.\"",
    "\"헷갈려도 다시 살펴보더라. 차근차근 해 보는 게 제일 멋져.\"",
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

/** 과목에서 지금까지 해 본 문제 수(공부 놀이 첫 화면에 보여 준다). 기록이 없거나 깨졌으면 0 */
export function questDoneCount(results: Partial<Record<Subject, QuestResult>> | undefined, subject: Subject): number {
  const n = results?.[subject]?.total;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}
