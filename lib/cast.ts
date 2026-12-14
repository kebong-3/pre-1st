import type { PetLook } from "./decor";
import type { PetColor } from "./pet";
import type { Species } from "./species";

/**
 * 이야기 등장인물(모두 이 앱만의 캐릭터, docs/STORY-BIBLE.md).
 * 새 그림 없이 2D·3D 펫 그림(동물 7종·색 6가지·꾸미기)으로 그린다.
 */
export type CastId = "bori" | "popo" | "tori" | "nuri" | "nabi" | "ttaeng";

export type Character = {
  id: CastId;
  name: string;
  species: Species;
  color: PetColor;
  look: PetLook;
  /** 한 줄 소개 */
  role: string;
  /** 이야기 밖에서 톡 했을 때 하는 말(돌아가며) */
  idle: string[];
};

export const CHARACTERS: Record<CastId, Character> = {
  bori: {
    id: "bori",
    name: "보리 선생님",
    species: "bear",
    color: "cocoa",
    look: { glasses: "round" },
    role: "1학년 담임 선생님",
    idle: ["천천히 해도 괜찮아요.", "모르는 건 물어보면 돼요. 선생님은 도와주려고 있어요.", "오늘도 와 줘서 반가워요!"],
  },
  popo: {
    id: "popo",
    name: "포포",
    species: "chick",
    color: "lemon",
    look: { hat: { shape: "beanie", top: "#FF8FA3", rim: "#FFD3DC" } },
    role: "학교가 조금 무서운 새 친구",
    idle: ["나… 해 볼 수 있을까?", "네가 같이 있어서 조금 덜 떨려.", "삐약! 오늘도 만났네."],
  },
  tori: {
    id: "tori",
    name: "토리 선배",
    species: "bunny",
    color: "mint",
    look: { hat: { top: "#7CC8FF", rim: "#3D9BE9" } },
    role: "6학년 짝꿍 선배",
    idle: ["선배 비법, 하나 알려 줄까?", "나도 1학년 땐 떨렸어. 진짜야!", "깡총! 학교에서 만나자."],
  },
  nuri: {
    id: "nuri",
    name: "누리 할아버지",
    species: "puppy",
    color: "sky",
    look: { hat: { shape: "straw", rim: "#FF6B6B" }, neck: "kerchief" },
    role: "배움터 지킴이",
    idle: ["멈추고, 보고, 건너자. 서두를 것 없단다.", "잘 다녀오렴!", "초록불이 깜빡이면 다음 불에 가자꾸나."],
  },
  nabi: {
    id: "nabi",
    name: "나비 언니",
    species: "cat",
    color: "peach",
    look: { hat: { shape: "ribbon", top: "#FF6B8B", rim: "#E84A6E" }, neck: "bowtie" },
    role: "급식실 조리사",
    idle: ["냠냠 꼭꼭! 냐옹!", "조금만 먹고 싶으면 '조금만 주세요' 해도 돼.", "오늘 반찬은 뭘까~?"],
  },
  ttaeng: {
    id: "ttaeng",
    name: "땡글이",
    species: "mochi",
    color: "lavender",
    look: { hat: { shape: "crown" } },
    role: "새싹 종의 요정",
    idle: ["땡! 같이 가자.", "보고 싶었어! 마을은 그대로야.", "잎이 돋을 때마다 힘이 나!"],
  },
};

/** 생활 놀이에서 이끌어 주는 선생님 */
export const CAST = { teacher: CHARACTERS.bori };

/** 반 친구들(엑스트라) */
export const CLASSMATES: { species: Species; color: PetColor }[] = [
  { species: "dino", color: "peach" },
  { species: "puppy", color: "lemon" },
  { species: "cat", color: "mint" },
];
