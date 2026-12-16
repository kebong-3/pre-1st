import type { OptionProfile, Phase } from "./schema";

export const DEFAULT_PROFILE: OptionProfile = {
  commute: "walk",
  afterSchool: "none",
  lunch: "school",
  readingLevel: "syllable",
  englishExposure: "none",
  selfCare: { toiletAlone: true, dressAlone: true, useChopsticks: true, packBagAlone: false },
  social: { shyWithAdults: false, slowToWarmUp: false },
};

export const ENUM_OPTIONS = {
  commute: [
    { value: "walk", label: "걸어서" },
    { value: "school-bus", label: "통학버스" },
    { value: "car", label: "자동차" },
    { value: "public-transit", label: "대중교통" },
  ],
  afterSchool: [
    { value: "none", label: "바로 집으로" },
    { value: "aftercare", label: "돌봄교실" },
    { value: "academy", label: "학원" },
    { value: "grandparents", label: "조부모님" },
  ],
  lunch: [
    { value: "school", label: "학교 급식" },
    { value: "aftercare", label: "돌봄에서" },
  ],
  readingLevel: [
    { value: "pre-reader", label: "아직 글자 전" },
    { value: "syllable", label: "글자 한 자씩" },
    { value: "sentence", label: "문장 읽기" },
  ],
  englishExposure: [
    { value: "none", label: "처음" },
    { value: "some", label: "조금 들어 봄" },
    { value: "phonics", label: "파닉스 해 봄" },
  ],
} as const;

export const ENUM_LABELS: Record<keyof typeof ENUM_OPTIONS, string> = {
  commute: "등하교 방법",
  afterSchool: "방과 후",
  lunch: "점심",
  readingLevel: "한글 읽기",
  englishExposure: "영어 경험",
};

export const SELF_CARE_LABELS: Record<keyof OptionProfile["selfCare"], string> = {
  toiletAlone: "화장실 뒤처리를 혼자 해요",
  dressAlone: "단추·지퍼를 혼자 잠가요",
  useChopsticks: "숟가락·젓가락을 혼자 써요",
  packBagAlone: "가방을 혼자 챙겨요",
};

export const SOCIAL_LABELS: Record<keyof OptionProfile["social"], string> = {
  shyWithAdults: "어른 앞에서 수줍음이 많아요",
  slowToWarmUp: "새 친구와 친해지는 데 시간이 걸려요",
};

export const PHASE_META: Record<Phase, { label: string; short: string }> = {
  "d-90": { label: "입학 3개월 전", short: "D-90" },
  "d-60": { label: "입학 2개월 전", short: "D-60" },
  "d-30": { label: "입학 1개월 전", short: "D-30" },
  "d-7": { label: "입학 1주 전", short: "D-7" },
  "first-week": { label: "입학 첫 주", short: "첫 주" },
  "weeks-2-4": { label: "입학 2~4주", short: "2~4주" },
};

export const PHASE_ORDER = Object.keys(PHASE_META) as Phase[];
