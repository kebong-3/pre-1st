/**
 * 계절이 바뀌는 마을: 날짜(달)로 계절을 정하고, 계절마다 땅·나무·풀 색과 날리는 것, 내리는 것을 정한다.
 * 한국 기준: 3~5월 봄, 6~8월 여름, 9~11월 가을, 12~2월 겨울.
 */

import type { Weather } from "./nature";

export type Season = "spring" | "summer" | "autumn" | "winter";
export const SEASONS: Season[] = ["spring", "summer", "autumn", "winter"];

/** "YYYY-MM-DD" → 계절 */
export function seasonOf(dateKey: string): Season {
  const m = Number(dateKey.slice(5, 7));
  if (m >= 3 && m <= 5) return "spring";
  if (m >= 6 && m <= 8) return "summer";
  if (m >= 9 && m <= 11) return "autumn";
  return "winter";
}

export const SEASON_META: Record<Season, { name: string; emoji: string }> = {
  spring: { name: "봄", emoji: "🌸" },
  summer: { name: "여름", emoji: "🌻" },
  autumn: { name: "가을", emoji: "🍁" },
  winter: { name: "겨울", emoji: "⛄" },
};

export type Palette = {
  /** 섬 땅 */
  grass: string;
  /** 땅 위 얼룩 무늬 */
  patches: string[];
  /** 낮 반구광의 땅 쪽 색 */
  hemiGround: string;
  /** 작은 풀 포기(없으면 숨김) */
  tuft: string | null;
  /** 꽃이 피어 있는지(꽃밭·버섯·꽃송이) */
  flowers: boolean;
  /** 둥근 나무 잎 색(나무마다 돌아가며) */
  leaves: string[];
  /** 과일나무 잎(열매가 잘 보이게 늘 초록 계열) */
  fruitLeaf: string;
  /** 둥근 나무 위쪽 작은 잎 */
  leafTop: string[];
  /** 소나무(사철 푸름) */
  pine: [string, string];
  /** 덤불 덩어리 [아래, 옆, 위] */
  bush: [string, string, string];
  /** 나무·덤불 위에 눈이 쌓였는지 */
  snow: boolean;
  /** 바람에 날리는 것 */
  drift: { colors: string[]; size: number } | null;
  /** 연못이 얼었는지(개구리는 겨울잠) */
  frozen: boolean;
};

export const PALETTE: Record<Season, Palette> = {
  spring: {
    grass: "#8FD776",
    patches: ["#7FCF69", "#9BE07F", "#86D46E", "#A6E38A", "#78C964"],
    hemiGround: "#9BD08A",
    tuft: "#5DBB63",
    flowers: true,
    leaves: ["#6BCB77", "#5CC46B", "#FFC9DE"],
    fruitLeaf: "#5CC46B",
    leafTop: ["#7ED98A", "#7ED98A", "#FFDEEB"],
    pine: ["#3FA65A", "#5BBF6A"],
    bush: ["#58B865", "#4FAF5C", "#6CC872"],
    snow: false,
    drift: { colors: ["#FFC9DE", "#FFFFFF", "#FFC9DE"], size: 1 },
    frozen: false,
  },
  summer: {
    grass: "#7FD266",
    patches: ["#6FC85A", "#8CD872", "#79CD62", "#98DC7E", "#68C155"],
    hemiGround: "#8FCB7A",
    tuft: "#4FB257",
    flowers: true,
    leaves: ["#4DBB5E", "#40B052", "#5CC46B"],
    fruitLeaf: "#40B052",
    leafTop: ["#6BCB77", "#5CC46B", "#74D27F"],
    pine: ["#2F9E4F", "#4BB560"],
    bush: ["#4CAF5A", "#43A351", "#5DBE69"],
    snow: false,
    drift: null,
    frozen: false,
  },
  autumn: {
    grass: "#B5CF74",
    patches: ["#B9CF77", "#C9D88A", "#A9C46C", "#D6C77A", "#B2C870"],
    hemiGround: "#C2B57E",
    tuft: "#A8B85C",
    flowers: true,
    leaves: ["#FFA94D", "#FF8787", "#FFD43B"],
    fruitLeaf: "#8DBF4F",
    leafTop: ["#FFC078", "#FFA8A8", "#FFE066"],
    pine: ["#3FA65A", "#5BBF6A"],
    bush: ["#C9A227", "#D9822B", "#E8B23A"],
    snow: false,
    drift: { colors: ["#FF922B", "#FA5252", "#FCC419"], size: 1.8 },
    frozen: false,
  },
  winter: {
    // 하얀 눈이 화면을 뿌옇게 만들지 않게: 차가운 파랑 그늘 + 따뜻한 크림 양지(docs/WORLD-V2.md 5-2)
    grass: "#E6EEF7",
    patches: ["#D9E5F2", "#F6F2EA", "#D2DFEE", "#EDF2F8", "#E1EAF4"],
    hemiGround: "#C9D6E2",
    tuft: null,
    flowers: false,
    leaves: ["#5E9E7A", "#6BAA84", "#5E9E7A"],
    fruitLeaf: "#5E9E7A",
    leafTop: ["#F8FBFD", "#F8FBFD", "#F8FBFD"],
    pine: ["#2F7D5B", "#EEF5F8"],
    bush: ["#5E9E7A", "#558F70", "#F4F8FB"],
    snow: true,
    drift: null,
    frozen: true,
  },
};

/** 하늘에서 내리는 것: 겨울엔 흐리거나 비 오는 날 눈, 다른 계절엔 비 오는 날 보슬비 */
export function precipOf(season: Season, weather: Weather): "rain" | "snow" | null {
  if (season === "winter") return weather === "sunny" ? null : "snow";
  return weather === "drizzle" ? "rain" : null;
}

/** 작은 친구(곤충·새)가 나오는 계절. 없으면 사계절 */
export const BUG_SEASONS: Record<string, Season[]> = {
  butterfly: ["spring", "summer", "autumn"],
  bee: ["spring", "summer"],
  snail: ["spring", "summer", "autumn"],
  caterpillar: ["spring", "summer"],
  firefly: ["summer"],
  cricket: ["summer", "autumn"],
};

export function inSeason(itemId: string, season: Season): boolean {
  const s = BUG_SEASONS[itemId];
  return !s || s.includes(season);
}

/** 계절마다 마을에 처음 들어왔을 때 알려 주는 말 */
export const SEASON_LINE: Record<Season, string> = {
  spring: "🌸 봄이 왔어! 광장 옆 꽃 화분을 톡 해 봐. 꽃잎이 팔랑팔랑!",
  summer: "🌻 여름이야! 광장 옆 물놀이 분수를 톡 하면 물보라가 촤아!",
  autumn: "🍁 가을이 왔어! 광장 옆 낙엽 더미를 톡 하면 폴짝 뛰어들 수 있어.",
  winter: "⛄ 겨울이야! 광장 옆 눈 더미를 톡 하면 눈사람을 만들 수 있어.",
};

/* ---------- 눈사람 만들기(겨울) ---------- */

export const SNOWMAN_PARTS = 3;
const SNOWMAN_LINES = [
  "데굴데굴! 눈을 굴려서 커다란 눈덩이를 만들었어.",
  "하나 더 굴려서 위에 올렸어. 영차!",
  "당근 코를 붙이고 모자를 씌웠어. 눈사람 완성!",
];
export const SNOWMAN_HELLO = ["눈사람이 반갑다고 인사해!", "눈사람이 활짝 웃고 있어. 내일 또 만들자!", "차가운 눈은 손이 시려. 장갑을 끼면 따뜻해."];

/** 눈 더미를 톡: 한 단계씩 쌓고(0→1→2→3), 다 만들면 인사만 */
export function snowmanTap(stage: number, hello = 0): { stage: number; line: string; built: boolean; done: boolean } {
  if (stage >= SNOWMAN_PARTS) return { stage, line: SNOWMAN_HELLO[hello % SNOWMAN_HELLO.length], built: false, done: true };
  const next = stage + 1;
  return { stage: next, line: SNOWMAN_LINES[stage], built: next === SNOWMAN_PARTS, done: next === SNOWMAN_PARTS };
}

/* ---------- 눈사람 자리의 다른 계절 놀이 ---------- */

export type WarmSeason = Exclude<Season, "winter">;

/** 톡 할 때마다 돌아가며 하는 말 */
export const SEASON_PLAY: Record<WarmSeason, { name: string; lines: string[] }> = {
  spring: { name: "꽃 화분", lines: ["킁킁, 꽃 냄새가 달콤해!", "꽃잎이 팔랑팔랑 날아올랐어!", "꽃에 물을 주면 더 활짝 웃어."] },
  summer: { name: "물놀이 분수", lines: ["촤아! 물보라가 시원해!", "물방울이 반짝반짝, 무지개 같아!", "앗 차가워! 그래도 신나!"] },
  autumn: { name: "낙엽 더미", lines: ["폴짝! 낙엽 더미에 쏙 들어갔어!", "부스럭부스럭, 낙엽 소리가 재밌어.", "낙엽이 하늘로 훨훨 날아올랐어!"] },
};

export function seasonPlayLine(season: WarmSeason, n: number): string {
  const l = SEASON_PLAY[season].lines;
  return l[((n % l.length) + l.length) % l.length];
}
