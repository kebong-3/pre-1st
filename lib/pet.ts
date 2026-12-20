import { z } from "zod";
import { DEFAULT_SPECIES, SpeciesSchema } from "./species";

/* ---------- 펫 색 ---------- */

export const PetColorSchema = z.enum(["peach", "mint", "lavender", "sky", "lemon", "cocoa", "snow", "tangerine"]);
export type PetColor = z.infer<typeof PetColorSchema>;

export type Palette = {
  light: string;
  base: string;
  dark: string;
  belly: string;
  cheek: string;
  ear: string;
  eggSpot: string;
  label: string;
};

export const PALETTES: Record<PetColor, Palette> = {
  peach: { light: "#FFE3D6", base: "#FFB59A", dark: "#F0896B", belly: "#FFF3EC", cheek: "#FF8FA3", ear: "#FFC9DA", eggSpot: "#FF9E80", label: "복숭아" },
  mint: { light: "#E0FBF1", base: "#8EE3C8", dark: "#4FBF9E", belly: "#F2FFF9", cheek: "#FF9EB5", ear: "#FFD3E0", eggSpot: "#5FD0AE", label: "민트" },
  lavender: { light: "#EFE8FF", base: "#C4B2F6", dark: "#957BE0", belly: "#F8F4FF", cheek: "#FF9EC4", ear: "#FFD6EA", eggSpot: "#A78BFA", label: "라벤더" },
  sky: { light: "#E3F3FF", base: "#9CCFFF", dark: "#5BA7F0", belly: "#F3FAFF", cheek: "#FF9EB5", ear: "#FFD3E0", eggSpot: "#6FB6F5", label: "하늘" },
  lemon: { light: "#FFF9D6", base: "#FFE27A", dark: "#EDB92E", belly: "#FFFDF0", cheek: "#FF9E8F", ear: "#FFD0C4", eggSpot: "#F5C842", label: "레몬" },
  cocoa: { light: "#F3E2D3", base: "#D2A78A", dark: "#A57658", belly: "#FBF3EC", cheek: "#FF9E9E", ear: "#F5C8B8", eggSpot: "#B88566", label: "코코아" },
  tangerine: { light: "#FFE8CC", base: "#FFA94D", dark: "#D9480F", belly: "#FFF6EA", cheek: "#FF8FA3", ear: "#FFD8A8", eggSpot: "#FF922B", label: "귤" },
  snow: { light: "#FFFFFF", base: "#FFF8EF", dark: "#E2D6CB", belly: "#FFFFFF", cheek: "#FF9EB5", ear: "#FFC9D6", eggSpot: "#E6DDF0", label: "눈송이" },
};

/** 처음 고를 수 있는 알 색(나머지는 꾸미기에서 얻는다) */
export const STARTER_COLORS: PetColor[] = ["peach", "mint", "lavender"];

export const PetSchema = z.object({
  name: z.string().min(1).max(12),
  color: PetColorSchema,
  /** 이전 버전 저장값에는 없다 → 말랑이 */
  species: SpeciesSchema.catch(DEFAULT_SPECIES),
  hatchedAt: z.string(),
});
export type Pet = z.infer<typeof PetSchema>;

/* ---------- 성장 단계 ---------- */

export type Stage = 0 | 1 | 2 | 3 | 4;

/** 알을 고르면 바로 깨어난다: 처음부터 '아기' 단계 경험치로 시작 */
export const HATCH_XP = 20;

export const STAGES: { stage: Stage; minXp: number; title: string; desc: string }[] = [
  { stage: 0, minXp: 0, title: "신비한 알", desc: "톡톡 두드리면 깨어나요" },
  { stage: 1, minXp: HATCH_XP, title: "아기", desc: "막 태어난 아기! 무엇이든 궁금해요" },
  { stage: 2, minXp: 80, title: "꼬마", desc: "새싹이 돋았어요. 혼자 할 수 있는 게 늘었어요" },
  { stage: 3, minXp: 170, title: "예비 1학년", desc: "노란 모자와 책가방을 받았어요" },
  { stage: 4, minXp: 300, title: "1학년 반짝이", desc: "학교 갈 준비 완료! 반짝반짝 빛나요" },
];

export function stageFromXp(xp: number): Stage {
  let s: Stage = 0;
  for (const st of STAGES) if (xp >= st.minXp) s = st.stage;
  return s;
}

/** 다음 단계까지의 진행률(0~1)과 남은 XP. 마지막 단계면 1 */
export function stageProgress(xp: number) {
  const stage = stageFromXp(xp);
  const cur = STAGES[stage];
  const next = STAGES[stage + 1];
  if (!next) return { stage, ratio: 1, remain: 0, into: xp - cur.minXp, span: 0 };
  const span = next.minXp - cur.minXp;
  const into = xp - cur.minXp;
  return { stage, ratio: Math.min(1, into / span), remain: next.minXp - xp, into, span };
}

/* ---------- 경험치 ---------- */

export const XP = {
  scenarioFirst: 12,
  scenarioReplay: 2,
  questRound: 15,
  checklist: 8,
  daily: 20,
  /** 1학년의 하루 완주 */
  dayComplete: 30,
  /** 펫 라디오 한 편 처음 끝까지 */
  radio: 10,
  /** 그림책 한 권 처음 끝까지 */
  book: 8,
  /** 생활 미니게임 처음 끝까지 / 다시 */
  lifeFirst: 15,
  lifeReplay: 3,
  /** 이야기 한 장 끝 */
  chapter: 20,
  /** 마을 자연: 도감에 처음 적은 것 */
  natureFirst: 4,
  /** 이웃에게 처음 과일 선물 */
  giftFirst: 4,
  /** 텃밭 해바라기를 처음 피움 */
  bloomFirst: 6,
  /** 이웃의 오늘의 부탁을 들어줌(하루 한 번) */
  errand: 5,
  /** 별자리를 처음 이음 */
  starFirst: 4,
  /** 이웃 편지를 처음 끝까지 읽음 */
  letterFirst: 3,
} as const;

/* ---------- 펫 대사: 조사 내용 기반 꿀팁 ---------- */

export const PET_TIPS: string[] = [
  "쉬는 시간이 되면 화장실부터 다녀오자!",
  "학교에서는 어른 젓가락이 나온대. 콩 옮기기 놀이 해 볼래?",
  "우유갑은 날개를 젖히고 가운데를 쏙 밀면 열려!",
  "모르는 게 있으면 손 들고 '다시 말씀해 주세요' 하면 돼.",
  "가방은 책상 옆 고리에, 외투는 의자에 걸자.",
  "하교할 때 만날 곳을 가족이랑 꼭 정해 두자!",
  "모르는 사람이 주는 사탕은 '괜찮아요!' 하고 받지 않기.",
  "실수했을 땐 '미안해', 도움받으면 '고마워'!",
  "알림장은 가방에 쏙! 집에 와서 가족이랑 같이 보자.",
  "일찍 자면 아침에 기분이 반짝반짝해.",
  "물티슈는 변기에 넣지 않아. 휴지만 쏙!",
  "수업이 길게 느껴지면 등을 붙이고 숨을 크게 쉬어 봐.",
];

export const STAGE_LINES: Record<Stage, string[]> = {
  0: ["(알이 꼼지락거려요)", "(따뜻해지면 나올 수 있을 것 같아요)"],
  1: ["안녕! 나랑 같이 학교 갈 준비 하자!", "우와, 세상이 정말 넓다!"],
  2: ["나 새싹 났어! 너 덕분이야!", "오늘은 뭐 하고 놀까?"],
  3: ["노란 모자 어때? 나도 학교 가고 싶어!", "책가방이 생겼어! 같이 챙겨 보자."],
  4: ["우리 둘 다 1학년 준비 완료! 최고야!", "학교 가는 날이 기다려져!"],
};

/* ---------- 오늘의 퀘스트 ---------- */

export type DailyMission = { id: "explore" | "study" | "parent"; title: string; who: "kid" | "parent"; emoji: string };

export const DAILY_MISSIONS: DailyMission[] = [
  { id: "explore", title: "학교 탐험 1번 하기", who: "kid", emoji: "🏫" },
  { id: "study", title: "공부 놀이 1판 하기", who: "kid", emoji: "✏️" },
  { id: "parent", title: "보호자 준비 1개 체크", who: "parent", emoji: "👪" },
];

export function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** 오늘부터 거슬러 n일의 날짜 키(오래된 날 → 오늘) */
export function lastDays(n: number, now: Date = new Date()): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (n - 1 - i));
    return localDateKey(d);
  });
}
