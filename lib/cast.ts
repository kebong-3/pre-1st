import { kkokkalXmasLine, xmasPhase } from "./christmas";
import type { PetLook } from "./decor";
import type { PetColor } from "./pet";
import type { Species } from "./species";

/**
 * 이야기 등장인물(모두 이 앱만의 캐릭터, docs/STORY-BIBLE.md).
 * 새 그림 없이 2D·3D 펫 그림(동물 7종·색 6가지·꾸미기)으로 그린다.
 */
/** 마을에 사는 이웃 */
export const VILLAGE_IDS = ["bori", "popo", "tori", "nuri", "nabi", "ttaeng", "kkokkal", "hotteok", "bangah"] as const;
export type VillageId = (typeof VILLAGE_IDS)[number];
/** 학교 둘째 주에 만나는 식구들: 마을 길에는 서 있지 않고 학교·놀이터에서 만난다 */
export const SCHOOL_PAL_IDS = ["dahae", "somi", "neuti", "banjjak", "kongi", "sagak", "maekom"] as const;
export type SchoolPalId = (typeof SCHOOL_PAL_IDS)[number];
export type CastId = VillageId | SchoolPalId;

export type Character = {
  id: CastId;
  name: string;
  species: Species;
  color: PetColor;
  look: PetLook;
  /** 한 줄 소개 */
  role: string;
  /** 이름 옆 짧은 역할 꼬리표(처음 나오는 2D 화면에 "보리 선생님 · 담임 선생님"처럼) */
  tag: string;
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
    tag: "담임 선생님",
    idle: ["천천히 해도 괜찮아요.", "모르는 건 물어보면 돼요. 선생님은 도와주려고 있어요.", "오늘도 와 줘서 반가워요!"],
  },
  popo: {
    id: "popo",
    name: "포포",
    species: "chick",
    color: "lemon",
    look: { hat: { shape: "beanie", top: "#FF8FA3", rim: "#FFD3DC" } },
    role: "학교가 조금 무서운 새 친구",
    tag: "1학년 새 친구",
    idle: ["나… 해 볼 수 있을까?", "네가 같이 있어서 조금 덜 떨려.", "삐약! 오늘도 만났네."],
  },
  tori: {
    id: "tori",
    name: "토리 선배",
    species: "bunny",
    color: "mint",
    look: { hat: { top: "#7CC8FF", rim: "#3D9BE9" } },
    role: "6학년 짝꿍 선배",
    tag: "6학년 짝꿍 선배",
    idle: ["선배 비법, 하나 알려 줄까?", "나도 1학년 땐 떨렸어. 진짜야!", "깡총! 학교에서 만나자."],
  },
  nuri: {
    id: "nuri",
    name: "누리 할아버지",
    species: "puppy",
    color: "sky",
    look: { hat: { shape: "straw", rim: "#FF6B6B" }, neck: "kerchief" },
    role: "배움터 지킴이",
    tag: "배움터 지킴이",
    idle: ["멈추고, 보고, 건너자. 서두를 것 없단다.", "잘 다녀오렴!", "초록불이 깜빡이면 다음 불에 가자꾸나."],
  },
  nabi: {
    id: "nabi",
    name: "나비 언니",
    species: "cat",
    color: "peach",
    look: { hat: { shape: "ribbon", top: "#FF6B8B", rim: "#E84A6E" }, neck: "bowtie" },
    role: "급식실 조리사",
    tag: "급식실 조리사",
    idle: ["냠냠 꼭꼭! 냐옹!", "조금만 먹고 싶으면 '조금만 주세요' 해도 돼.", "오늘 반찬은 뭘까~?"],
  },
  ttaeng: {
    id: "ttaeng",
    name: "땡글이",
    species: "mochi",
    color: "lavender",
    look: { hat: { shape: "crown" } },
    role: "새싹 종의 요정",
    tag: "새싹 종 요정",
    idle: ["땡! 같이 가자.", "보고 싶었어! 마을은 그대로야.", "잎이 돋을 때마다 힘이 나!"],
  },
  kkokkal: {
    id: "kkokkal",
    name: "꼬깔이",
    species: "cat",
    color: "snow",
    look: { hat: { shape: "party", top: "#FF8FB1", rim: "#FFD43B" }, neck: "scarf" },
    role: "모자를 바꿔 쓰는 고양이(나비 언니 동생)",
    tag: "모자 고양이 친구",
    idle: ["포항항! 오늘은 무슨 모자를 쓸까?", "깜짝이야! 아, 너구나. 반가워!", "좋은 일 있으면 말해 줘. 같이 축하 파티 하자!", "나도 봄에 1학년이 돼. 우리 같이 준비하자!"],
  },
  hotteok: {
    id: "hotteok",
    name: "호떡이",
    species: "tiger",
    color: "tangerine",
    look: { neck: "scarf" },
    role: "배가 자주 고픈 아기 호랑이",
    tag: "아기 호랑이 친구",
    idle: ["배고파앙~ 아, 아니야! 오늘은 꾹 참을 수 있어.", "어흥! …놀랐어? 미안. 반가워서 그랬어.", "먹고 싶을 땐 먼저 물어보기! 이제 알아."],
  },
  bangah: {
    id: "bangah",
    name: "방아 할머니",
    species: "bunny",
    color: "snow",
    look: { glasses: "round", neck: "kerchief" },
    role: "떡을 찧는 토리 선배의 할머니",
    tag: "떡집 할머니",
    idle: ["쿵덕쿵덕, 오늘도 떡을 찧는단다.", "추운 날엔 장갑 꼭 끼고 다니렴.", "고맙다는 말은 언제 들어도 따뜻하구나."],
  },
  dahae: {
    id: "dahae",
    name: "다해 도깨비",
    species: "mochi",
    color: "tangerine",
    // 노란 뿔
    look: { hat: { shape: "party", top: "#FFE066", rim: "#E8590C" }, neck: "scarf" },
    role: "뭐든 대신 해 주고 싶은 도깨비",
    tag: "백 살 도깨비",
    idle: ["내가 다 해 줄게! …아차, 같이 하는 거였지.", "뚝딱! 어? 이게 아닌데.", "네가 하는 걸 보면 배가 간질간질해. 신난다!"],
  },
  somi: {
    id: "somi",
    name: "소미 선생님",
    species: "koala",
    color: "snow",
    look: { hat: { shape: "nurse", rim: "#FF6B8B" } },
    role: "보건실 선생님",
    tag: "보건 선생님",
    idle: ["어디가, 언제부터, 어떻게 아픈지! 셋만 말하면 돼요.", "잘 말했어요. 척척!", "물 마시고, 손 씻고! 좋아요."],
  },
  neuti: {
    id: "neuti",
    name: "느티 교장 선생님",
    species: "lion",
    color: "cocoa",
    look: { glasses: "round", neck: "bowtie" },
    role: "새싹 초등학교 교장 선생님",
    tag: "교장 선생님",
    idle: ["호호, 천천히 자라는 나무가 뿌리가 깊단다.", "이 나무도 처음엔 잎이 하나였지.", "어서 오렴. 오늘도 와 줘서 고맙구나."],
  },
  banjjak: {
    id: "banjjak",
    name: "반짝 아저씨",
    species: "panda",
    color: "sky",
    look: { hat: { top: "#51CF66", rim: "#2F9E44" } },
    role: "학교를 반짝반짝 돌보는 아저씨",
    tag: "학교 돌봄 아저씨",
    idle: ["흘리면 닦으면 되지! 허허허.", "으쌰! 바닥이 거울이네.", "걸레는 꾹 짜야 제맛이야."],
  },
  kongi: {
    id: "kongi",
    name: "콩이",
    species: "hamster",
    color: "lemon",
    look: { hat: { shape: "ribbon", top: "#FF922B", rim: "#E8590C" } },
    role: "말도 발도 빠른 짝꿍",
    tag: "빠른 짝꿍",
    idle: ["있잖아있잖아, 내가 먼저 말해도 돼?", "나 벌써 세 바퀴 돌았다!", "같이 하자! 지금! 당장!"],
  },
  sagak: {
    id: "sagak",
    name: "사각이",
    species: "penguin",
    color: "sky",
    look: { glasses: "round" },
    role: "느긋하고 꼼꼼한 친구",
    tag: "꼼꼼한 친구",
    idle: ["음… 천천히… 보면… 보여.", "연필 소리… 좋지 않아? 사각사각.", "하나… 둘… 셋. 다 있다."],
  },
  maekom: {
    id: "maekom",
    name: "매콤이",
    species: "dino",
    color: "peach",
    look: { neck: "kerchief" },
    role: "재채기하면 불이 뿅 나오는 꼬마 용",
    tag: "꼬마 용 친구",
    idle: ["크아앙! 나 하나도 안 매워! …물 좀.", "콧구멍이 뜨끈뜨끈해!", "엄마 용은 떡볶이도 먹는다!"],
  },
};

/** 그날의 차림: 꼬깔이는 12월에 루돌프 머리띠를 쓴다 */
/** 3부 3장(입학식 날)부터 꼬깔이가 쓰는 남색·금색 입학 꼬깔 */
export const SCHOOL_HAT = { shape: "party", top: "#4C6EF5", rim: "#FFD43B" } as const;

export function castLook(id: CastId, dateKey: string, school = false): PetLook {
  const c = CHARACTERS[id];
  if (id === "kkokkal" && school) return { ...c.look, hat: { ...SCHOOL_HAT } };
  if (id === "kkokkal" && xmasPhase(dateKey) !== "none") return { ...c.look, hat: { shape: "antlers" } };
  return c.look;
}

/** 이야기 밖에서 톡 했을 때 하는 말 목록(12월엔 꼬깔이가 크리스마스 이야기를 먼저) */
export function idleOf(id: CastId, dateKey: string): string[] {
  const c = CHARACTERS[id];
  const x = id === "kkokkal" ? kkokkalXmasLine(dateKey) : null;
  return x ? [x, ...c.idle] : c.idle;
}

/** 이름과 역할 꼬리표: "보리 선생님 · 담임 선생님" */
export function castTag(id: CastId): string {
  const c = CHARACTERS[id];
  return `${c.name} · ${c.tag}`;
}

/** 생활 놀이에서 이끌어 주는 선생님 */
export const CAST = { teacher: CHARACTERS.bori };

/** 반 친구들(엑스트라) */
export const CLASSMATES: { species: Species; color: PetColor }[] = [
  { species: "dino", color: "peach" },
  { species: "puppy", color: "lemon" },
  { species: "cat", color: "mint" },
];
