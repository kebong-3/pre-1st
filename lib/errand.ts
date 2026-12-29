/**
 * 이웃의 오늘의 부탁: 날마다 이웃 한 명이 작은 부탁을 한다.
 * - 날짜로 정해져서 하루 동안 같고, 다음 날 바뀐다(못 해도 아무 일 없다)
 * - 부탁 종류: 과일 갖다 주기 / 조개·작은 친구·보물 찾기 / 골대·실로폰·그네 놀이 보여 주기
 * - 다 하고 그 이웃을 톡 하면 고맙다는 말과 해바라기 씨앗 하나
 * 제한 시간·실패·점수 없음.
 */

import type { VillageId } from "./cast";
import { CHARACTERS } from "./cast";
import { FAVORITE, giftedToday, type Fruit, type GardenState } from "./garden";
import { iGa } from "./josa";
import { daySeed, NATURE_BY_ID, takenToday, type NatureState } from "./nature";
import { seeded } from "./village";

export type FindWhat = "shell" | "bug" | "treasure";
export type PlayWhat = "goal" | "xylo" | "swing";
export type ErrandWant = { kind: "fruit"; item: Fruit } | { kind: "find"; what: FindWhat } | { kind: "play"; what: PlayWhat };
export type Errand = { who: VillageId; want: ErrandWant };

export type ErrandState = {
  /** did·asked·done이 어느 날 것인지 */
  day: string;
  /** 오늘 한 놀이(goal·xylo·swing) */
  did: string[];
  asked: boolean;
  done: boolean;
  /** 지금까지 들어준 부탁 수(도감에 보여 줌) */
  total: number;
};

export const EMPTY_ERRAND: ErrandState = { day: "", did: [], asked: false, done: false, total: 0 };

/** 포포는 처음 만난 뒤부터 부탁한다(그 전엔 마을에 없을 때가 있다) */
const ALWAYS: VillageId[] = ["bori", "tori", "nuri", "nabi", "ttaeng"];

const WANTS: ErrandWant[] = [
  { kind: "fruit", item: "apple" }, // item은 이웃이 좋아하는 과일로 바꾼다
  { kind: "find", what: "shell" },
  { kind: "find", what: "bug" },
  { kind: "find", what: "treasure" },
  { kind: "play", what: "goal" },
  { kind: "play", what: "xylo" },
  { kind: "play", what: "swing" },
];

export function errandOf(dateKey: string, metPopo: boolean): Errand {
  const r = seeded(daySeed(dateKey, 7));
  const pool = metPopo ? [...ALWAYS, "popo" as const] : ALWAYS;
  const who = pool[Math.floor(r() * pool.length)];
  const base = WANTS[Math.floor(r() * WANTS.length)];
  const want: ErrandWant = base.kind === "fruit" ? { kind: "fruit", item: FAVORITE[who] } : base;
  return { who, want };
}

/** 오늘 것으로 맞춘 상태(날이 바뀌었으면 새로) */
export function errandToday(s: ErrandState, today: string): ErrandState {
  return s.day === today ? s : { ...EMPTY_ERRAND, day: today, total: s.total };
}

const FIND_PREFIX: Record<FindWhat, string> = { shell: "shell:", bug: "bug:", treasure: "dig:" };

/** 부탁을 다 했는지(이웃에게 알려 주기만 남음) */
export function errandMet(e: Errand, s: ErrandState, n: NatureState, g: GardenState, today: string): boolean {
  const w = e.want;
  if (w.kind === "fruit") return giftedToday(g, today, e.who);
  if (w.kind === "find") {
    const p = FIND_PREFIX[w.what];
    return [...takenToday(n, today)].some((id) => id.startsWith(p));
  }
  return errandToday(s, today).did.includes(w.what);
}

export const ERRAND_ICON: Record<FindWhat | PlayWhat, string> = {
  shell: "🐚",
  bug: "🐞",
  treasure: "✨",
  goal: "⚽",
  xylo: "🎹",
  swing: "🛝",
};

export function errandIcon(w: ErrandWant): string {
  return w.kind === "fruit" ? NATURE_BY_ID.get(w.item)!.emoji : ERRAND_ICON[w.what];
}

/** 화면 칩에 쓰는 짧은 말 */
export function errandShort(e: Errand): string {
  const w = e.want;
  const name = CHARACTERS[e.who].name;
  if (w.kind === "fruit") return `${name}: ${NATURE_BY_ID.get(w.item)!.name} 갖다 주기`;
  const what = { shell: "조개 찾기", bug: "작은 친구 만나기", treasure: "보물 찾기", goal: "골 넣기", xylo: "실로폰 치기", swing: "그네 타기" }[w.what];
  return `${name}: ${what}`;
}

/** 보리 선생님은 해요체로 */
const polite = (who: VillageId) => who === "bori";

/** 부탁하는 말 */
export function askText(e: Errand): string {
  const w = e.want;
  const p = polite(e.who);
  if (w.kind === "fruit") {
    const f = iGa(NATURE_BY_ID.get(w.item)!.name);
    return p
      ? `오늘은 ${f} 먹고 싶네요. 과수원 나무를 흔들어서 하나 갖다줄래요?`
      : `오늘은 ${f} 먹고 싶어. 과수원 나무를 흔들어서 하나 갖다줄래?`;
  }
  const text: Record<FindWhat | PlayWhat, [string, string]> = {
    shell: ["바닷가 모래에서 조개껍데기를 하나 찾아 줄래? 반짝이는 걸 톡 하면 돼.", "바닷가 모래에서 조개껍데기를 하나 찾아 줄래요? 반짝이는 걸 톡 하면 돼요."],
    bug: ["마을에서 작은 친구(곤충)를 하나 만나고 와 줄래? 누구를 만났는지 궁금해!", "마을에서 작은 친구(곤충)를 하나 만나고 와 줄래요? 누구를 만났는지 궁금해요!"],
    treasure: ["반짝이는 땅을 파서 보물을 하나 찾아 줄래?", "반짝이는 땅을 파서 보물을 하나 찾아 줄래요?"],
    goal: ["공을 골대에 쏙 넣는 거 보고 싶어! 한 번 넣어 줄래?", "공을 골대에 쏙 넣는 거 보고 싶어요! 한 번 넣어 줄래요?"],
    xylo: ["무지개 실로폰 소리가 듣고 싶어. 아무 소리나 쳐 줄래?", "무지개 실로폰 소리가 듣고 싶어요. 아무 소리나 쳐 줄래요?"],
    swing: ["그네 타는 거 보여 줄래? 슝 하고!", "그네 타는 거 보여 줄래요? 슝 하고!"],
  };
  return text[w.what][p ? 1 : 0];
}

export type ErrandLine = { who: VillageId | "pet"; text: string };

/** 처음 들을 때 / 다시 물을 때 */
export function askLines(e: Errand, again: boolean): ErrandLine[] {
  const hello = polite(e.who) ? "부탁 하나 들어줄래요?" : "있잖아, 부탁 하나 들어줄래?";
  return [
    ...(again ? [] : [{ who: e.who, text: hello }]),
    { who: e.who, text: askText(e) },
    { who: "pet", text: again ? "맞다! 천천히 해 볼게." : "좋아, 해 볼게!" },
  ];
}

/** 다 하고 알려 줬을 때 */
export function thanksLines(e: Errand, seeds = 1, asked = true): ErrandLine[] {
  const p = polite(e.who);
  const wow =
    e.want.kind === "play"
      ? p
        ? "우와, 정말 멋졌어요! 보여 줘서 고마워요."
        : "우와, 정말 멋졌어! 보여 줘서 고마워."
      : p
        ? "와, 정말 해 줬네요! 고마워요."
        : "와, 정말 해 줬구나! 고마워.";
  const what = seeds > 1 ? (p ? "해바라기 씨앗 두 개예요" : "해바라기 씨앗 두 개야") : p ? "해바라기 씨앗이에요" : "해바라기 씨앗이야";
  const gift = `이건 고마워서 주는 ${what}.`;
  // 부탁을 듣기 전에 벌써 해 버렸을 때
  const before: ErrandLine[] = asked ? [] : [{ who: e.who, text: p ? "마침 부탁하려던 참이었어요! 어떻게 알았어요?" : "마침 부탁하려던 참이었어! 어떻게 알았어?" }];
  return [
    ...before,
    { who: e.who, text: wow },
    { who: e.who, text: gift },
    { who: "pet", text: seeds > 1 ? "부탁을 들어줬어! 해바라기 씨앗을 두 개 받았어." : "부탁을 들어줬어! 해바라기 씨앗을 받았어." },
  ];
}

/** 오늘 부탁을 이미 들어준 뒤 */
export function doneLine(e: Errand): string {
  return polite(e.who) ? "오늘 부탁 들어줘서 고마워요. 내일 또 만나요!" : "오늘 부탁 들어줘서 고마워! 내일 또 만나자.";
}

/* ---------- 부탁 추적 카드(화면 위): 진행도와 어디로 갈지 ---------- */

/** 지금 갈 곳: 부탁한 이웃 / 놀이 자리(지도 장소 id) / 찾을 것(자연 자리 이름 앞부분) */
export type ErrandGoal = { kind: "npc" } | { kind: "place"; place: "orchard" | "goal" | "xylo" | "playground" } | { kind: "spot"; prefix: string };

export type ErrandProgress = {
  icon: string;
  /** 카드에 쓰는 짧은 말(예: "🍎 사과 따기 → 보리 선생님") */
  text: string;
  have: number;
  need: number;
  goal: ErrandGoal;
  met: boolean;
};

const PLAY_PLACE: Record<PlayWhat, "goal" | "xylo" | "playground"> = { goal: "goal", xylo: "xylo", swing: "playground" };
const DO_TEXT: Record<FindWhat | PlayWhat, string> = {
  shell: "바닷가에서 조개 찾기",
  bug: "작은 친구 만나기",
  treasure: "반짝이는 땅 파기",
  goal: "운동장에서 골 넣기",
  xylo: "음악 언덕 실로폰 치기",
  swing: "놀이터 그네 타기",
};

/**
 * 부탁 진행도. inBasket: 그 과일이 바구니에 있는 개수(과일 부탁만).
 * 과일은 [따기 → 갖다 주기], 나머지는 [하기 → 알려 주기] 두 걸음.
 */
export function errandProgress(e: Errand, met: boolean, inBasket = 0): ErrandProgress {
  const name = CHARACTERS[e.who].name;
  const icon = errandIcon(e.want);
  if (met) return { icon: "✅", text: `다 했어! ${name}에게 알려 주기`, have: 1, need: 1, goal: { kind: "npc" }, met };
  const w = e.want;
  if (w.kind === "fruit") {
    const fruit = NATURE_BY_ID.get(w.item)!.name;
    if (inBasket > 0) return { icon, text: `${fruit} 갖다 주기 → ${name}`, have: 0, need: 1, goal: { kind: "npc" }, met };
    return { icon, text: `과수원에서 ${fruit} 따기 → ${name}`, have: 0, need: 1, goal: { kind: "place", place: "orchard" }, met };
  }
  const goal: ErrandGoal = w.kind === "find" ? { kind: "spot", prefix: FIND_PREFIX[w.what] } : { kind: "place", place: PLAY_PLACE[w.what] };
  return { icon, text: `${DO_TEXT[w.what]} → ${name}`, have: 0, need: 1, goal, met };
}
