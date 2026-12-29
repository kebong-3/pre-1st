/**
 * 마을 살이 두 번째: 이웃에게 과일 선물, 학교 텃밭 해바라기.
 * - 찾은 과일(자연 도감 개수)에서 선물한 만큼 빼면 바구니에 남은 과일
 * - 이웃마다 하루 한 번 받을 수 있고, 답례로 해바라기 씨앗을 하나 준다
 * - 텃밭 6칸: 씨앗을 심고 물을 준 날마다 한 단계씩(싹 → 잎 → 꽃봉오리 → 해바라기)
 * - 시들거나 죽지 않는다. 물을 안 준 날은 그냥 기다린다
 * - 핀 해바라기를 톡 하면 씨앗 둘을 받고 빈칸이 된다(또 심을 수 있게)
 */

import type { VillageId } from "./cast";
import { CHARACTERS } from "./cast";
import { eul } from "./josa";
import { NATURE_BY_ID, type NatureState } from "./nature";

export type Fruit = "apple" | "peach" | "orange";
export const FRUITS: Fruit[] = ["apple", "peach", "orange"];

/** 이웃이 제일 좋아하는 과일 */
export const FAVORITE: Record<VillageId, Fruit> = {
  bori: "apple",
  popo: "orange",
  tori: "peach",
  nuri: "apple",
  nabi: "peach",
  ttaeng: "orange",
  kkokkal: "apple",
  hotteok: "orange",
  bangah: "peach",
};

export const PLOTS = 6;
/** 해바라기가 피는 데 필요한 물 준 날 수 */
export const BLOOM_DAYS = 4;
export const HARVEST_SEEDS = 2;

export type Plot = { planted: string; watered: string[] };

export type GardenState = {
  /** 과일별 선물한 개수 */
  given: Record<string, number>;
  /** 이웃별 받은 선물 수(보여 주지 않음, 대사만 바뀜) */
  gifts: Record<string, number>;
  /** giftedToday가 어느 날 것인지 */
  giftDay: string;
  giftedToday: string[];
  /** 이웃·해바라기에게서 받은 씨앗 */
  seedsGot: number;
  /** 심은 씨앗 */
  seedsUsed: number;
  /** 피워서 씨앗을 받은 해바라기 수 */
  bloomed: number;
  plots: (Plot | null)[];
};

export const EMPTY_GARDEN: GardenState = {
  given: {},
  gifts: {},
  giftDay: "",
  giftedToday: [],
  seedsGot: 0,
  seedsUsed: 0,
  bloomed: 0,
  plots: Array.from({ length: PLOTS }, () => null),
};

/* ---------- 바구니 ---------- */

export function fruitLeft(n: NatureState, g: GardenState, f: Fruit): number {
  return Math.max(0, (n.found[f] ?? 0) - (g.given[f] ?? 0));
}

export function basket(n: NatureState, g: GardenState): { fruit: Fruit; n: number }[] {
  return FRUITS.map((f) => ({ fruit: f, n: fruitLeft(n, g, f) })).filter((x) => x.n > 0);
}

export function seedsLeft(n: NatureState, g: GardenState): number {
  return Math.max(0, (n.found.seed ?? 0) + g.seedsGot - g.seedsUsed);
}

/* ---------- 선물 ---------- */

export function giftedToday(g: GardenState, today: string, id: VillageId): boolean {
  return g.giftDay === today && g.giftedToday.includes(id);
}

/** 줄 과일: 좋아하는 게 있으면 그것, 없으면 가장 많은 것 */
export function pickGift(n: NatureState, g: GardenState, id: VillageId): Fruit | null {
  const fav = FAVORITE[id];
  if (fruitLeft(n, g, fav) > 0) return fav;
  const b = basket(n, g).sort((a, c) => c.n - a.n);
  return b[0]?.fruit ?? null;
}

export function canGift(n: NatureState, g: GardenState, today: string, id: VillageId): boolean {
  return !giftedToday(g, today, id) && pickGift(n, g, id) !== null;
}

export type GiftResult = { next: GardenState; fruit: Fruit; favorite: boolean; firstEver: boolean };

export function giveFruit(n: NatureState, g: GardenState, today: string, id: VillageId): GiftResult | null {
  if (giftedToday(g, today, id)) return null;
  const fruit = pickGift(n, g, id);
  if (!fruit) return null;
  const todayList = g.giftDay === today ? g.giftedToday : [];
  const total = Object.values(g.gifts).reduce((a, b) => a + b, 0);
  return {
    next: {
      ...g,
      given: { ...g.given, [fruit]: (g.given[fruit] ?? 0) + 1 },
      gifts: { ...g.gifts, [id]: (g.gifts[id] ?? 0) + 1 },
      giftDay: today,
      giftedToday: [...todayList, id],
      seedsGot: g.seedsGot + 1,
    },
    fruit,
    favorite: fruit === FAVORITE[id],
    firstEver: total === 0,
  };
}

export type GiftLine = { who: VillageId | "pet"; text: string };

export function giftLines(id: VillageId, fruit: Fruit, favorite: boolean): GiftLine[] {
  const f = NATURE_BY_ID.get(fruit)!;
  const thanks = favorite
    ? `우와, ${f.name}! 내가 제일 좋아하는 거야. 정말 고마워!`
    : `${eul(f.name)} 나한테 주는 거야? 고마워! 맛있게 먹을게.`;
  return [
    { who: id, text: thanks },
    { who: id, text: "나도 줄 게 있어. 해바라기 씨앗이야! 학교 텃밭에 심어 봐." },
    { who: "pet", text: "해바라기 씨앗을 받았어! 텃밭에 심으러 가 볼까?" },
  ];
}

/** 선물 버튼에 쓰는 말 */
export function giftButton(fruit: Fruit): { emoji: string; label: string } {
  const f = NATURE_BY_ID.get(fruit)!;
  return { emoji: f.emoji, label: `${f.name} 선물` };
}

export function giftedLine(id: VillageId): string {
  return `${CHARACTERS[id].name}에게는 오늘 벌써 선물했어. 내일 또 만나자!`;
}

/* ---------- 텃밭 ---------- */

/** 0: 빈칸, 1: 싹, 2: 잎, 3: 꽃봉오리, 4: 해바라기 */
export function plotStage(p: Plot | null): number {
  if (!p) return 0;
  return Math.max(1, Math.min(BLOOM_DAYS, p.watered.length));
}

export type TendKind = "plant" | "water" | "rested" | "noSeed" | "harvest";
export type TendResult = { next: GardenState; kind: TendKind; stage: number; firstBloom: boolean };

/** 텃밭 한 칸을 톡: 심기 / 물 주기 / 오늘은 쉬기 / 씨앗 없음 / 씨앗 받기 */
export function tendPlot(n: NatureState, g: GardenState, today: string, i: number): TendResult {
  const plots = [...g.plots];
  while (plots.length < PLOTS) plots.push(null);
  const p = plots[i] ?? null;
  if (!p) {
    if (seedsLeft(n, g) <= 0) return { next: g, kind: "noSeed", stage: 0, firstBloom: false };
    plots[i] = { planted: today, watered: [today] };
    return { next: { ...g, plots, seedsUsed: g.seedsUsed + 1 }, kind: "plant", stage: 1, firstBloom: false };
  }
  const stage = plotStage(p);
  if (stage >= BLOOM_DAYS) {
    plots[i] = null;
    return {
      next: { ...g, plots, seedsGot: g.seedsGot + HARVEST_SEEDS, bloomed: g.bloomed + 1 },
      kind: "harvest",
      stage: 0,
      firstBloom: g.bloomed === 0,
    };
  }
  if (p.watered.includes(today)) return { next: g, kind: "rested", stage, firstBloom: false };
  const np: Plot = { planted: p.planted, watered: [...p.watered, today].slice(-BLOOM_DAYS) };
  plots[i] = np;
  return { next: { ...g, plots }, kind: "water", stage: plotStage(np), firstBloom: false };
}

/**
 * 비·눈 오는 날: 심어 둔 칸에 하늘이 물을 준다(아직 안 핀 칸만, 하루 한 번).
 * 물 준 칸이 없으면 같은 객체를 돌려준다.
 */
export function rainWater(g: GardenState, today: string): { next: GardenState; n: number } {
  let n = 0;
  const plots = g.plots.map((p) => {
    if (!p || plotStage(p) >= BLOOM_DAYS || p.watered.includes(today)) return p;
    n++;
    return { planted: p.planted, watered: [...p.watered, today].slice(-BLOOM_DAYS) };
  });
  return n ? { next: { ...g, plots }, n } : { next: g, n: 0 };
}

export type Sky = "rain" | "snow" | null;

/** 마을에 들어왔을 때 하늘이 물을 준 칸이 있으면 한 줄 */
export function rainLine(sky: Exclude<Sky, null>, n: number): string {
  return sky === "snow"
    ? `눈이 소복소복 녹아서 텃밭 ${n}칸에 물을 줬어. 해바라기가 쑥 자랐을 거야!`
    : `비가 와서 텃밭 ${n}칸에 물을 듬뿍 줬어. 해바라기가 쑥 자랐을 거야!`;
}

const STAGE_NAME = ["", "작은 싹", "초록 잎", "꽃봉오리", "해바라기"];

export function tendLine(kind: TendKind, stage: number, sky: Sky = null): string {
  switch (kind) {
    case "plant":
      return "씨앗을 콕 심고 물을 줬어. 벌써 작은 싹이 났어! 내일 또 물 주러 오자.";
    case "water":
      return stage >= BLOOM_DAYS
        ? "와아, 해바라기가 활짝 피었어! 톡 하면 씨앗을 받을 수 있어."
        : `물을 주니까 쑥 자랐어! 이제 ${STAGE_NAME[stage]}${stage === 3 ? "가 맺혔어" : "이 생겼어"}. 내일 또 만나!`;
    case "rested":
      if (sky === "rain") return "오늘은 비가 와서 물을 듬뿍 마셨대. 내일 또 보러 오자!";
      if (sky === "snow") return "오늘은 눈이 녹아서 물을 마셨대. 내일 또 보러 오자!";
      return "오늘은 물을 충분히 마셨대. 내일 또 물 주러 오자!";
    case "noSeed":
      return "씨앗이 없네. 반짝이는 땅을 파 보거나, 이웃에게 과일을 선물하면 씨앗을 받을 수 있어.";
    case "harvest":
      return "해바라기에서 씨앗을 두 개 받았어! 또 심어서 키워 보자.";
  }
}

export function stageName(stage: number): string {
  return STAGE_NAME[stage] ?? "";
}

/* ---------- 바구니 보기 ---------- */

export type BasketItem = { id: string; emoji: string; name: string; n: number };

/** 바구니에 든 것: 과일(남은 것)과 해바라기 씨앗 */
export function basketItems(n: NatureState, g: GardenState): BasketItem[] {
  const out: BasketItem[] = basket(n, g).map(({ fruit, n: k }) => {
    const f = NATURE_BY_ID.get(fruit)!;
    return { id: fruit, emoji: f.emoji, name: f.name, n: k };
  });
  const s = seedsLeft(n, g);
  if (s > 0) out.push({ id: "seed", emoji: "🌻", name: "해바라기 씨앗", n: s });
  return out;
}

/** 바구니를 톡 했을 때 읽어 주는 말 */
export function basketLine(items: BasketItem[]): string {
  if (!items.length) return "바구니가 비었어. 과일나무를 흔들거나 반짝이는 땅을 파 봐!";
  const list = items.map((it) => `${it.name} ${it.n}개`).join(", ");
  const fruit = items.some((it) => it.id !== "seed");
  const seed = items.some((it) => it.id === "seed");
  const tip = [fruit && "과일은 이웃에게 선물할 수 있어", seed && "씨앗은 학교 텃밭에 심어 봐"].filter(Boolean).join(". ");
  return `바구니에 ${list}가 있어. ${tip}!`;
}
