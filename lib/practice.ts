/**
 * 놀이 결과 → 보호자 체크리스트 잇기(보호자 화면에서만 보인다. 아이 화면에는 어떤 기록도 드러내지 않는다).
 * 아이가 같은 생활 영역에서 여러 번 막힌 신호(엉뚱한 곳에 놓기·선생님이랑 같이 하기·덜 좋은 선택을 먼저)를 모아
 * "집에서 연습해 보세요"를 영역마다 한 가지씩 알려 준다. 신호가 없는 영역은 아무것도 표시하지 않는다.
 */
import type { LifeId } from "./life";
import type { ScenarioCategory } from "./schema";

export type PracticeArea = "toilet" | "lunch" | "tidy" | "help" | "friends" | "safety" | "rhythm";
export type PracticeKind = "miss" | "help" | "pick";
export type PracticeEntry = { area: PracticeArea; kind: PracticeKind; at: string };

export const PRACTICE: Record<PracticeArea, { label: string; emoji: string; tip: string; good: string; checklist: string[] }> = {
  toilet: {
    label: "화장실·손 씻기",
    emoji: "🚻",
    tip: "집에서 '화장실 다녀와도 돼요?' 말하기 놀이를 해 보고, 문 잠그기 → 물 내리기 → 손 씻기를 순서대로 함께 해 보세요.",
    good: "화장실·손 씻기 순서를 스스로 해냈어요.",
    checklist: ["cl-toilet-alone", "cl-wet-wipe"],
  },
  lunch: {
    label: "급식",
    emoji: "🍱",
    tip: "식판처럼 접시를 두 손으로 나르기, 우유갑 열기를 집에서 한 번 같이 해 보세요.",
    good: "급식 받고 정리하기를 끝까지 했어요.",
    checklist: ["cl-tray-carry", "cl-milk-carton", "cl-chopsticks", "cl-meal-pace"],
  },
  tidy: {
    label: "물건 정리·실내화",
    emoji: "🎒",
    tip: "책가방을 아이 손으로 싸 보고, 현관에서 실내화 갈아신기를 놀이처럼 해 보세요. 넣을 자리를 정해 두면 쉬워요.",
    good: "가방·사물함·신발장 정리를 혼자 해냈어요.",
    checklist: ["cl-bag-pack", "cl-bag-self", "cl-indoor-shoes", "cl-name-label", "cl-notice-book"],
  },
  help: {
    label: "도움 요청·발표",
    emoji: "🙋",
    tip: "'선생님, 도와주세요' '모르겠어요'를 인형 놀이로 번갈아 말해 보세요. 손 들고 이름 불릴 때까지 기다리기도 함께요.",
    good: "도움이 필요할 때 말하는 방법을 골랐어요.",
    checklist: ["cl-help-words", "cl-greeting", "cl-teacher-note"],
  },
  friends: {
    label: "친구 관계",
    emoji: "🤝",
    tip: "'같이 놀자' '미안해' '고마워'를 인형 놀이로 번갈아 말해 보세요. 정답보다 말해 본 경험이 중요해요.",
    good: "친구에게 다정하게 말하는 방법을 골랐어요.",
    checklist: ["cl-peer-play", "cl-sorry-thanks", "cl-friend-name"],
  },
  safety: {
    label: "등하교 안전",
    emoji: "🚦",
    tip: "등굣길을 함께 걸으며 횡단보도에서 '멈추고, 보고, 손 들고, 걷기'를 직접 해 보세요.",
    good: "횡단보도 건너는 순서를 지켰어요.",
    checklist: ["cl-route-walk", "cl-stranger-safety", "cl-bus-practice"],
  },
  rhythm: {
    label: "시간·리듬",
    emoji: "⏰",
    tip: "주말에 실제 등교 시간에 맞춰 일어나 보고, 하교 후 할 일을 그림으로 함께 정해 보세요.",
    good: "하루 순서를 차근차근 따라갔어요.",
    checklist: ["cl-sleep-rhythm", "cl-wake-time", "cl-sit-40"],
  },
};

export const PRACTICE_AREAS = Object.keys(PRACTICE) as PracticeArea[];

export const LIFE_AREA: Record<LifeId, PracticeArea> = {
  bag: "tidy",
  shoes: "tidy",
  locker: "tidy",
  lunch: "lunch",
  milk: "lunch",
  handwash: "toilet",
  crosswalk: "safety",
  raisehand: "help",
  chopstick: "lunch",
  tube: "lunch",
  yobottle: "lunch",
  yocup: "lunch",
  kiwi: "lunch",
  apple: "lunch",
  veggie: "lunch",
  spicy: "lunch",
  tray: "lunch",
  wipe: "toilet",
  urinal: "toilet",
  spill: "tidy",
  hurt: "help",
  pencilcase: "tidy",
  sharpen: "tidy",
  grip: "tidy",
  trace: "tidy",
  draw: "tidy",
  scissors: "tidy",
  "say-join": "friends",
  "say-wait": "friends",
  "say-lost": "help",
  "say-sorry": "friends",
  "say-help": "help",
  "hear-alike": "help",
  "hear-whole": "help",
  "hear-size": "friends",
  "hear-again": "help",
  "hear-tiny": "help",
};

export const SCENARIO_AREA: Record<ScenarioCategory, PracticeArea> = {
  morning: "tidy",
  classroom: "help",
  lunch: "lunch",
  toilet: "toilet",
  friends: "friends",
  teacher: "help",
  safety: "safety",
  "after-school": "rhythm",
  adapt: "friends",
};

/**
 * 신호 무게. "miss"는 한 단계에서 두 번째로 엉뚱한 곳에 놓았을 때만 적히므로(LifeShell) 이미 "반복해 막힘"이다.
 * 신호 하나면 연습 제안(합이 2 이상).
 */
const WEIGHT: Record<PracticeKind, number> = { miss: 2, help: 2, pick: 2 };
export const PRACTICE_THRESHOLD = 2;

/**
 * 최근 며칠(days: 로컬 날짜 목록) 동안 연습하면 좋은 영역(무거운 순, 최대 n개)과
 * 신호 없이 끝까지 해 본 영역(잘한 것, 최대 n개).
 */
export function practiceReport(
  log: PracticeEntry[],
  done: { area: PracticeArea }[],
  days: string[],
  dayOf: (iso: string) => string | null,
  n = 3,
): { practice: PracticeArea[]; good: PracticeArea[]; score: Partial<Record<PracticeArea, number>> } {
  const set = new Set(days);
  const score: Partial<Record<PracticeArea, number>> = {};
  for (const e of log) {
    const d = dayOf(e.at);
    if (!d || !set.has(d)) continue;
    score[e.area] = (score[e.area] ?? 0) + WEIGHT[e.kind];
  }
  const practice = PRACTICE_AREAS.filter((a) => (score[a] ?? 0) >= PRACTICE_THRESHOLD)
    .sort((a, b) => (score[b] ?? 0) - (score[a] ?? 0))
    .slice(0, n);
  const good = [...new Set(done.map((x) => x.area))].filter((a) => !practice.includes(a) && (score[a] ?? 0) < PRACTICE_THRESHOLD).slice(0, n);
  return { practice, good, score };
}

/** 마친 기록(activity)에서 영역 뽑기: 생활 놀이·학교 탐험 장면 */
export function doneAreas(
  activity: { kind: string; id: string; at: string }[],
  scenarioCategory: (id: string) => ScenarioCategory | undefined,
): { area: PracticeArea; at: string }[] {
  const out: { area: PracticeArea; at: string }[] = [];
  for (const a of activity) {
    if (a.kind === "life" && a.id in LIFE_AREA) out.push({ area: LIFE_AREA[a.id as LifeId], at: a.at });
    else if (a.kind === "scenario") {
      const c = scenarioCategory(a.id);
      if (c) out.push({ area: SCENARIO_AREA[c], at: a.at });
    }
  }
  return out;
}

/** 체크리스트 항목 → 연습 제안 영역(없으면 null) */
export function practiceFor(checklistId: string, areas: PracticeArea[]): PracticeArea | null {
  return areas.find((a) => PRACTICE[a].checklist.includes(checklistId)) ?? null;
}
