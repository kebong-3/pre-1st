import { CATEGORY_ORDER, scenarios } from "./content";
import { matchesConditions } from "./conditions";
import { eul, euro, iGa } from "./josa";
import { STAGES, type PetColor, type Stage } from "./pet";
import type { OptionProfile } from "./schema";
import { TALE_BY_ID } from "./tale";

/**
 * 펫 꾸미기: 모자 색 3, 가방 무늬 3, 이름표 스티커 6.
 * 성장 단계·배지·완주 기록으로 얻는다(결제·무작위 뽑기 없음).
 */
export type DecorPart = "hat" | "glasses" | "neck" | "bag" | "sticker" | "bg";

export type Need = { stage?: Stage; books?: number; radio?: number; days?: number; schoolBadges?: number; stars?: number; checkins?: number; /** 이 이야기 장을 끝내면(꼬깔이의 모자 선물) */ tale?: string };

export type HatShape = "cap" | "beanie" | "flower" | "ribbon" | "straw" | "crown" | "party" | "antlers" | "detective" | "chef" | "nurse" | "nightcap";
export type HatLook = { shape?: HatShape; top?: string; rim?: string };
export type BagKind = "dots" | "stripes" | "stars" | "hearts" | "rainbow";
export type GlassesKind = "round" | "star" | "heart";
export type NeckKind = "scarf" | "bowtie" | "kerchief";
export type BgKind = "meadow" | "classroom" | "playground" | "night" | "beach";

export type DecorItem = {
  id: string;
  part: DecorPart;
  label: string;
  /** 고르기 버튼에 보일 그림 */
  icon: string;
  need: Need;
  hat?: HatLook;
  bag?: BagKind;
  sticker?: string;
  glasses?: GlassesKind;
  neck?: NeckKind;
  bg?: BgKind;
};

export const DECOR: DecorItem[] = [
  // 모자
  { id: "hat-sky", part: "hat", label: "하늘색 모자", icon: "🧢", need: { stage: 1 }, hat: { top: "#7CC8FF", rim: "#3D9BE9" } },
  { id: "hat-pink", part: "hat", label: "분홍 모자", icon: "🎀", need: { stage: 2 }, hat: { top: "#FFA8C8", rim: "#F0679A" } },
  { id: "hat-mint", part: "hat", label: "민트 모자", icon: "🌿", need: { stage: 3 }, hat: { top: "#8BE8C8", rim: "#2FB58A" } },
  { id: "hat-ribbon", part: "hat", label: "리본 핀", icon: "🎀", need: { checkins: 1 }, hat: { shape: "ribbon", top: "#FF6B8B", rim: "#E84A6E" } },
  { id: "hat-beanie", part: "hat", label: "털모자", icon: "🧶", need: { stars: 10 }, hat: { shape: "beanie", top: "#FF8FA3", rim: "#FFD3DC" } },
  { id: "hat-flower", part: "hat", label: "꽃 화관", icon: "🌼", need: { books: 2 }, hat: { shape: "flower" } },
  { id: "hat-straw", part: "hat", label: "밀짚모자", icon: "👒", need: { days: 2 }, hat: { shape: "straw", rim: "#FF6B6B" } },
  { id: "hat-crown", part: "hat", label: "반짝 왕관", icon: "👑", need: { stage: 4 }, hat: { shape: "crown" } },
  { id: "hat-party", part: "hat", label: "꼬깔모자", icon: "🎉", need: { checkins: 2 }, hat: { shape: "party", top: "#FF8FB1", rim: "#FFD43B" } },
  { id: "hat-antlers", part: "hat", label: "루돌프 머리띠", icon: "🦌", need: { stars: 15 }, hat: { shape: "antlers" } },
  // 꼬깔이의 모자 선물: 이야기 한 장을 끝낼 때마다 하나
  { id: "hat-k-detective", part: "hat", label: "탐정 모자", icon: "🔍", need: { tale: "t1" }, hat: { shape: "detective", top: "#B07A4F", rim: "#7A4E2D" } },
  { id: "hat-k-chef", part: "hat", label: "요리사 모자", icon: "🥣", need: { tale: "t2" }, hat: { shape: "chef" } },
  { id: "hat-k-hug", part: "hat", label: "화해 꼬깔", icon: "🤝", need: { tale: "t3" }, hat: { shape: "party", top: "#FF6B8B", rim: "#FFFFFF" } },
  { id: "hat-k-nurse", part: "hat", label: "보건실 모자", icon: "🩹", need: { tale: "t4" }, hat: { shape: "nurse", rim: "#FF6B8B" } },
  { id: "hat-k-seol", part: "hat", label: "설빔 꼬깔", icon: "🧧", need: { tale: "t5" }, hat: { shape: "party", top: "#E64980", rim: "#FFD43B" } },
  { id: "hat-k-mail", part: "hat", label: "우체부 모자", icon: "💌", need: { tale: "t6" }, hat: { top: "#F03E3E", rim: "#C92A2A" } },
  { id: "hat-k-yarn", part: "hat", label: "빨간 실 털모자", icon: "🧶", need: { tale: "t7" }, hat: { shape: "beanie", top: "#E03131", rim: "#FFC9C9" } },
  { id: "hat-k-night", part: "hat", label: "잠꼬깔", icon: "🌙", need: { tale: "t8" }, hat: { shape: "nightcap", top: "#5C7CFA", rim: "#FFD43B" } },
  { id: "hat-k-school", part: "hat", label: "1학년 꼬깔", icon: "🎓", need: { tale: "t9" }, hat: { shape: "party", top: "#4C6EF5", rim: "#FFD43B" } },
  // 안경
  { id: "gl-round", part: "glasses", label: "동그란 안경", icon: "👓", need: { stars: 3 }, glasses: "round" },
  { id: "gl-star", part: "glasses", label: "별 안경", icon: "🌟", need: { radio: 2 }, glasses: "star" },
  { id: "gl-heart", part: "glasses", label: "하트 안경", icon: "💕", need: { checkins: 5 }, glasses: "heart" },
  // 목
  { id: "nk-scarf", part: "neck", label: "빨간 목도리", icon: "🧣", need: { stage: 2 }, neck: "scarf" },
  { id: "nk-bowtie", part: "neck", label: "나비넥타이", icon: "🎗️", need: { schoolBadges: 2 }, neck: "bowtie" },
  { id: "nk-kerchief", part: "neck", label: "노란 손수건", icon: "💛", need: { days: 3 }, neck: "kerchief" },
  // 가방
  { id: "bag-dots", part: "bag", label: "땡땡이 가방", icon: "🔵", need: { stage: 1 }, bag: "dots" },
  { id: "bag-stripes", part: "bag", label: "줄무늬 가방", icon: "〰️", need: { schoolBadges: 1 }, bag: "stripes" },
  { id: "bag-stars", part: "bag", label: "별 가방", icon: "⭐", need: { days: 1 }, bag: "stars" },
  { id: "bag-hearts", part: "bag", label: "하트 가방", icon: "💗", need: { radio: 3 }, bag: "hearts" },
  { id: "bag-rainbow", part: "bag", label: "무지개 가방", icon: "🌈", need: { stage: 4 }, bag: "rainbow" },
  // 이름표
  { id: "st-flower", part: "sticker", label: "꽃 스티커", icon: "🌸", need: { stage: 1 }, sticker: "🌸" },
  { id: "st-clover", part: "sticker", label: "네잎클로버 스티커", icon: "🍀", need: { stage: 2 }, sticker: "🍀" },
  { id: "st-book", part: "sticker", label: "그림책 스티커", icon: "📖", need: { books: 1 }, sticker: "📖" },
  { id: "st-radio", part: "sticker", label: "라디오 스티커", icon: "📻", need: { radio: 1 }, sticker: "📻" },
  { id: "st-bag", part: "sticker", label: "책가방 스티커", icon: "🎒", need: { days: 1 }, sticker: "🎒" },
  { id: "st-rainbow", part: "sticker", label: "무지개 스티커", icon: "🌈", need: { stage: 4 }, sticker: "🌈" },
  { id: "st-paw", part: "sticker", label: "발자국 스티커", icon: "🐾", need: { stars: 15 }, sticker: "🐾" },
  { id: "st-pencil", part: "sticker", label: "연필 스티커", icon: "✏️", need: { schoolBadges: 3 }, sticker: "✏️" },
  // 배경
  { id: "bg-classroom", part: "bg", label: "교실 배경", icon: "🏫", need: { schoolBadges: 1 }, bg: "classroom" },
  { id: "bg-playground", part: "bg", label: "운동장 배경", icon: "⚽", need: { days: 1 }, bg: "playground" },
  { id: "bg-night", part: "bg", label: "밤하늘 배경", icon: "🌙", need: { radio: 1 }, bg: "night" },
  { id: "bg-beach", part: "bg", label: "바닷가 배경", icon: "🏖️", need: { stars: 20 }, bg: "beach" },
];

export const DECOR_BY_ID = new Map(DECOR.map((d) => [d.id, d]));

/** 몸 색: 처음 3색은 바로, 나머지는 활동으로 얻는다 */
export const COLOR_NEED: Record<PetColor, Need> = {
  peach: {},
  mint: {},
  lavender: {},
  sky: { stars: 5 },
  lemon: { checkins: 3 },
  cocoa: { stage: 3 },
  snow: { books: 3 },
  tangerine: { days: 1 },
};
export const COLOR_ORDER: PetColor[] = ["peach", "mint", "lavender", "sky", "lemon", "cocoa", "snow", "tangerine"];
export const PARTS: { part: DecorPart; label: string; emoji: string }[] = [
  { part: "hat", label: "모자", emoji: "🧢" },
  { part: "glasses", label: "안경", emoji: "👓" },
  { part: "neck", label: "목", emoji: "🧣" },
  { part: "bag", label: "가방", emoji: "🎒" },
  { part: "sticker", label: "이름표", emoji: "🏷️" },
  { part: "bg", label: "배경", emoji: "🖼️" },
];

export type DecorSnapshot = { stage: Stage; books: number; radio: number; days: number; schoolBadges: number; stars: number; checkins: number; /** 끝낸 이야기 장 */ tales?: string[] };

/** 이 이야기 장을 끝내면 꼬깔이가 주는 모자 */
export function taleHat(taleId: string): DecorItem | undefined {
  return DECOR.find((d) => d.need.tale === taleId);
}

export function meetsNeed(n: Need, s: DecorSnapshot): boolean {
  return (
    (n.stage === undefined || s.stage >= n.stage) &&
    (n.books === undefined || s.books >= n.books) &&
    (n.radio === undefined || s.radio >= n.radio) &&
    (n.days === undefined || s.days >= n.days) &&
    (n.schoolBadges === undefined || s.schoolBadges >= n.schoolBadges) &&
    (n.stars === undefined || s.stars >= n.stars) &&
    (n.checkins === undefined || s.checkins >= n.checkins) &&
    (n.tale === undefined || (s.tales ?? []).includes(n.tale))
  );
}

export function isEarned(item: DecorItem, s: DecorSnapshot): boolean {
  return meetsNeed(item.need, s);
}

/** 아직 못 받은 꾸미기의 안내(겁주지 않고 할 일만) */
export function needHint(item: DecorItem, petName: string): string {
  return needText(item.need, petName);
}

/** 조건 안내 문구 */
export function needText(n: Need, petName: string): string {
  if (n.stage !== undefined) return `${iGa(petName)} '${STAGES[n.stage].title}'${euro(STAGES[n.stage].title).slice(STAGES[n.stage].title.length)} 자라면 받을 수 있어.`;
  if (n.books) return n.books > 1 ? `그림책을 ${n.books}권 끝까지 읽으면 받을 수 있어.` : "그림책을 한 권 끝까지 읽으면 받을 수 있어.";
  if (n.radio) return n.radio > 1 ? `펫 라디오를 ${n.radio}편 끝까지 들으면 받을 수 있어.` : "펫 라디오를 한 편 끝까지 들으면 받을 수 있어.";
  if (n.days) return n.days > 1 ? `1학년의 하루를 ${n.days}번 끝까지 하면 받을 수 있어.` : "1학년의 하루를 한 번 끝까지 하면 받을 수 있어.";
  if (n.schoolBadges) return n.schoolBadges > 1 ? `학교 탐험에서 장소 배지를 ${n.schoolBadges}개 받으면 받을 수 있어.` : "학교 탐험에서 장소 배지를 하나 받으면 받을 수 있어.";
  if (n.stars) return `별을 ${n.stars}개 모으면 받을 수 있어.`;
  if (n.tale) {
    const t = TALE_BY_ID.get(n.tale);
    return t ? `이야기 「${t.title}」${eul(t.title).slice(t.title.length)} 끝까지 하면 꼬깔이에게 받을 수 있어.` : "이야기를 끝까지 하면 꼬깔이에게 받을 수 있어.";
  }
  if (n.checkins) return n.checkins > 1 ? `홈에서 오늘 기분을 ${n.checkins}번 골라 주면 받을 수 있어.` : "홈에서 오늘 기분을 한 번 골라 주면 받을 수 있어.";
  return "곧 받을 수 있어.";
}

/** 학교 탐험 장소 배지 수(장소의 이야기를 모두 한 경우) */
export function schoolBadgeCount(profile: OptionProfile | null, completed: string[]): number {
  return CATEGORY_ORDER.filter((c) => {
    const list = scenarios.filter((s) => s.category === c && matchesConditions(s.conditions, profile));
    return list.length > 0 && list.every((s) => completed.includes(s.id));
  }).length;
}

export type OutfitIds = Record<DecorPart, string | null>;

/** 펫 그림에 넘길 모습. 모르는 id·아직 못 받은 것·다른 칸 id는 빼고 그린다 */
export type PetLook = { hat?: HatLook; bag?: BagKind; sticker?: string; glasses?: GlassesKind; neck?: NeckKind; bg?: BgKind };

/** s를 주지 않으면 받았는지 확인하지 않는다(그때 이미 받았던 모습을 그리는 성장 앨범용) */
export function lookOf(outfit: Partial<OutfitIds>, s?: DecorSnapshot): PetLook {
  const pick = (part: DecorPart) => {
    const id = outfit[part];
    const d = id ? DECOR_BY_ID.get(id) : undefined;
    return d && d.part === part && (!s || isEarned(d, s)) ? d : undefined;
  };
  return {
    hat: pick("hat")?.hat,
    bag: pick("bag")?.bag,
    sticker: pick("sticker")?.sticker,
    glasses: pick("glasses")?.glasses,
    neck: pick("neck")?.neck,
    bg: pick("bg")?.bg,
  };
}

/** 지금 받을 수 있는 꾸미기·색 id(새것 표시용). 색은 "color-하늘"처럼 */
export function earnedIds(s: DecorSnapshot): string[] {
  return [...DECOR.filter((d) => isEarned(d, s)).map((d) => d.id), ...COLOR_ORDER.filter((c) => Object.keys(COLOR_NEED[c]).length > 0 && meetsNeed(COLOR_NEED[c], s)).map((c) => `color-${c}`)];
}

/** 이번 단계에 새로 생긴 꾸미기(진화 연출용) */
export function newlyEarnedAtStage(stage: Stage): DecorItem[] {
  return DECOR.filter((d) => d.need.stage === stage);
}
