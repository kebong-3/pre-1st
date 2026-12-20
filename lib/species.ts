import { z } from "zod";

/**
 * 펫 동물 친구. 몸(말랑한 몸·배·볼)은 같고 귀·꼬리·코·무늬만 다르다.
 * 희귀도·등급 없음: 모두 처음부터 고를 수 있고 언제든 바꿀 수 있다.
 */
export const SpeciesSchema = z.enum(["mochi", "bunny", "cat", "puppy", "bear", "chick", "dino", "tiger"]);
export type Species = z.infer<typeof SpeciesSchema>;

export type SpeciesMeta = {
  label: string;
  /** 고르기 화면 소개(읽어 주기) */
  intro: string;
  /** 이름 고르기 후보 3개 */
  names: [string, string, string];
  /** 좋아하는 간식(그림·이름) */
  snack: { emoji: string; label: string };
  /** 울음소리(인사말에 섞어 쓴다) */
  sound: string;
  /** 꼬마로 자랄 때 새로 생기는 모습 */
  grown: { emoji: string; label: string };
};

export const SPECIES: Record<Species, SpeciesMeta> = {
  tiger: {
    label: "호랑이",
    intro: "어흥! 씩씩한 아기 호랑이야. 동글동글 귀에 멋진 줄무늬가 있어.",
    names: ["어흥이", "줄무늬", "호야"],
    snack: { emoji: "🍲", label: "떡국" },
    sound: "어흥",
    grown: { emoji: "🐯", label: "굵은 줄무늬" },
  },
  mochi: {
    label: "말랑이",
    intro: "찹쌀떡처럼 말랑말랑한 친구야. 자라면 귀가 길어져.",
    names: ["말랑이", "콩콩이", "몽실이"],
    snack: { emoji: "🍡", label: "떡" },
    sound: "말랑말랑",
    grown: { emoji: "👂", label: "긴 귀" },
  },
  bunny: {
    label: "토끼",
    intro: "깡충깡충 토끼야. 쫑긋한 귀로 선생님 말씀을 잘 들어.",
    names: ["깡충이", "토순이", "솜이"],
    snack: { emoji: "🥕", label: "당근" },
    sound: "깡충깡충",
    grown: { emoji: "🐰", label: "쫑긋 긴 귀" },
  },
  cat: {
    label: "고양이",
    intro: "살금살금 고양이야. 살랑살랑 꼬리를 흔들어.",
    names: ["야옹이", "나비", "치즈"],
    snack: { emoji: "🐟", label: "생선" },
    sound: "야옹",
    grown: { emoji: "🐈", label: "줄무늬와 긴 꼬리" },
  },
  puppy: {
    label: "강아지",
    intro: "꼬리를 흔드는 강아지야. 친구를 만나면 반가워해.",
    names: ["멍멍이", "초코", "바둑이"],
    snack: { emoji: "🦴", label: "뼈 과자" },
    sound: "멍멍",
    grown: { emoji: "🐶", label: "점박이 무늬" },
  },
  bear: {
    label: "곰",
    intro: "포근한 아기 곰이야. 꼭 안아 주는 걸 좋아해.",
    names: ["곰돌이", "꿀이", "보리"],
    snack: { emoji: "🍯", label: "꿀" },
    sound: "곰곰",
    grown: { emoji: "🌙", label: "가슴 반달 무늬" },
  },
  chick: {
    label: "병아리",
    intro: "삐약삐약 병아리야. 자라면 작은 날개가 생겨.",
    names: ["삐약이", "꼬꼬", "콩이"],
    snack: { emoji: "🌽", label: "옥수수" },
    sound: "삐약",
    grown: { emoji: "🐥", label: "작은 날개" },
  },
  dino: {
    label: "아기 공룡",
    intro: "쿵쿵 걷는 아기 공룡이야. 자라면 등에 뿔이 돋아.",
    names: ["쿵쿵이", "공돌이", "디노"],
    snack: { emoji: "🥦", label: "브로콜리" },
    sound: "쿵쿵",
    grown: { emoji: "🦕", label: "등 뿔" },
  },
};

/** 고르기 화면 순서 */
export const SPECIES_ORDER: Species[] = ["bunny", "cat", "puppy", "bear", "chick", "dino", "mochi", "tiger"];

/** 저장된 펫에 동물이 없으면(이전 버전) 말랑이 */
export const DEFAULT_SPECIES: Species = "mochi";
