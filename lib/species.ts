import { z } from "zod";

/**
 * 펫 동물 친구. 몸(말랑한 몸·배·볼)은 같고 귀·꼬리·코·무늬만 다르다.
 * 희귀도·등급 없음: 모두 처음부터 고를 수 있고 언제든 바꿀 수 있다.
 */
export const SpeciesSchema = z.enum([
  "mochi",
  "bunny",
  "cat",
  "puppy",
  "bear",
  "chick",
  "dino",
  "tiger",
  "panda",
  "fox",
  "penguin",
  "hamster",
  "koala",
  "frog",
  "lion",
  "unicorn",
]);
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
  panda: {
    label: "판다",
    intro: "데굴데굴 아기 판다야. 동그란 눈 무늬가 있어서 늘 웃는 것 같아.",
    names: ["판판이", "대굴이", "몽글이"],
    snack: { emoji: "🎋", label: "대나무" },
    sound: "냠냠",
    grown: { emoji: "🐼", label: "까만 팔 무늬" },
  },
  fox: {
    label: "여우",
    intro: "꾀가 많은 아기 여우야. 복슬복슬 꼬리 끝이 하얘.",
    names: ["여울이", "단풍이", "보송이"],
    snack: { emoji: "🍇", label: "포도" },
    sound: "캥캥",
    grown: { emoji: "🦊", label: "커다란 복슬 꼬리" },
  },
  penguin: {
    label: "펭귄",
    intro: "뒤뚱뒤뚱 아기 펭귄이야. 줄을 서서 차례차례 걷는 걸 잘해.",
    names: ["뒤뚱이", "펭펭이", "얼음이"],
    snack: { emoji: "🐟", label: "작은 물고기" },
    sound: "꽥꽥",
    grown: { emoji: "🐧", label: "파닥 날개" },
  },
  hamster: {
    label: "햄스터",
    intro: "볼이 빵빵한 햄스터야. 볼에 간식을 쏙쏙 모아 둬.",
    names: ["햄찌", "볼빵이", "도토리"],
    snack: { emoji: "🌻", label: "해바라기씨" },
    sound: "찍찍",
    grown: { emoji: "🐹", label: "더 빵빵한 볼" },
  },
  koala: {
    label: "코알라",
    intro: "꼭 안기는 걸 좋아하는 코알라야. 커다란 코와 복슬 귀가 있어.",
    names: ["코코", "포근이", "유칼이"],
    snack: { emoji: "🌿", label: "유칼립투스 잎" },
    sound: "쿨쿨",
    grown: { emoji: "🐨", label: "복슬복슬 큰 귀" },
  },
  frog: {
    label: "개구리",
    intro: "폴짝폴짝 아기 개구리야. 큰 소리로 인사를 잘해.",
    names: ["폴짝이", "개굴이", "초롱이"],
    snack: { emoji: "🍀", label: "네잎클로버 쿠키" },
    sound: "개굴개굴",
    grown: { emoji: "🐸", label: "초록 점무늬" },
  },
  lion: {
    label: "사자",
    intro: "용감한 아기 사자야. 처음은 떨려도 어흥 하고 힘을 내.",
    names: ["사랑이", "갈기", "용감이"],
    snack: { emoji: "🍖", label: "고기 완자" },
    sound: "으르렁",
    grown: { emoji: "🦁", label: "멋진 갈기" },
  },
  unicorn: {
    label: "유니콘",
    intro: "꿈나라에서 온 아기 유니콘이야. 반짝 뿔에 무지개 갈기가 있어.",
    names: ["반짝이", "무지개", "별콩이"],
    snack: { emoji: "🍬", label: "별사탕" },
    sound: "히힝",
    grown: { emoji: "🦄", label: "무지개 꼬리" },
  },
};

/** 고르기 화면 순서 */
export const SPECIES_ORDER: Species[] = [
  "bunny",
  "cat",
  "puppy",
  "panda",
  "fox",
  "penguin",
  "bear",
  "chick",
  "dino",
  "hamster",
  "koala",
  "frog",
  "lion",
  "unicorn",
  "tiger",
  "mochi",
];

/** 저장된 펫에 동물이 없으면(이전 버전) 말랑이 */
export const DEFAULT_SPECIES: Species = "mochi";
