/**
 * 풀잎TTS(PulipTTS, Apache-2.0)로 인물마다 다른 목소리 만들기.
 * 바탕 목소리는 풀잎·서리·바람 셋뿐이라, 다섯 가지를 섞어 스물두 인물을 나눈다.
 * - base: 바탕 목소리
 * - size: 목 크기. 만든 소리를 이 배율로 틀어 소리통을 바꾼다(1보다 크면 작은 몸, 작으면 큰 몸)
 * - pitch: 높낮이(반음)
 * - range: 억양 폭(작으면 덤덤, 크면 들썩들썩)
 * - speed: 빠르기
 * 문장마다의 말투 리듬은 lib/voices.ts의 voiceParts, 그 말의 기분은 lib/feel.ts에서 얹는다.
 */
import { feelOf } from "./feel";
import { guideId, guideOf, GUIDES, paceK } from "./guide-voice";
import { voiceOf, voiceParts, type VoiceWho } from "./voices";

export const PULIP_BASE = { pulip: 0, seori: 1, baram: 2 } as const;
export type PulipVoice = { base: keyof typeof PULIP_BASE; size: number; pitch: number; range: number; speed: number };

export const PULIP_VOICES: Record<VoiceWho | "guide", PulipVoice> = {
  // 놀이 안내(인물이 없는 말): 처음에는 가장 또렷한 풀잎 그대로. 아이가 고르면 바뀐다(lib/guide-voice.ts)
  guide: GUIDES[0].voice,
  narrator: { base: "seori", size: 1, pitch: 0, range: 1.1, speed: 0.93 },
  bori: { base: "baram", size: 0.84, pitch: -3.5, range: 1, speed: 0.92 },
  popo: { base: "pulip", size: 1.1, pitch: 1, range: 0.75, speed: 0.88 },
  tori: { base: "baram", size: 1.02, pitch: 1.5, range: 1.2, speed: 1.06 },
  nuri: { base: "baram", size: 0.75, pitch: -5.5, range: 0.75, speed: 0.8 },
  nabi: { base: "seori", size: 1.04, pitch: 1.5, range: 1.35, speed: 0.94 },
  ttaeng: { base: "pulip", size: 1.22, pitch: 0, range: 1.2, speed: 1 },
  kkokkal: { base: "baram", size: 1.18, pitch: 3, range: 1.4, speed: 1.1 },
  hotteok: { base: "baram", size: 1.1, pitch: 0, range: 1.35, speed: 0.95 },
  bangah: { base: "seori", size: 0.93, pitch: -2.5, range: 1.25, speed: 0.82 },
  dahae: { base: "baram", size: 0.78, pitch: -1.5, range: 1.4, speed: 0.96 },
  somi: { base: "seori", size: 1.02, pitch: 0.5, range: 1.05, speed: 1.08 },
  neuti: { base: "seori", size: 0.86, pitch: -4, range: 0.85, speed: 0.82 },
  banjjak: { base: "baram", size: 0.92, pitch: -5.5, range: 1.25, speed: 0.82 },
  kongi: { base: "pulip", size: 1.12, pitch: -1, range: 1.35, speed: 1.12 },
  sagak: { base: "baram", size: 1.14, pitch: 1, range: 0.65, speed: 0.84 },
  maekom: { base: "baram", size: 1.1, pitch: 3.5, range: 1.2, speed: 0.95 },
  pet: { base: "pulip", size: 1.32, pitch: 1.5, range: 1.25, speed: 1 },
  mongle: { base: "seori", size: 1.18, pitch: 2, range: 0.85, speed: 0.86 },
  dj: { base: "baram", size: 0.95, pitch: 0, range: 1.45, speed: 1 },
  classmate: { base: "pulip", size: 1.05, pitch: -2.5, range: 1.25, speed: 1.06 },
};

export function pulipVoiceOf(who: string | undefined | null): PulipVoice {
  return (who && (PULIP_VOICES as Record<string, PulipVoice>)[who]) || (who ? PULIP_VOICES.narrator : guideOf(guideId()).voice);
}

/** 그 말의 기분이 목소리에 묻어난다(반음, 억양 배율, 빠르기 배율) */
const MOODS: Partial<Record<ReturnType<typeof feelOf>["mood"], [number, number, number]>> = {
  cheer: [1, 1.15, 1.03],
  giggle: [0.7, 1.15, 1.04],
  surprised: [1.4, 1.2, 1.05],
  love: [0.4, 1.08, 0.96],
  yummy: [0.5, 1.1, 0.98],
  sad: [-1, 0.8, 0.92],
  worried: [0.4, 0.85, 0.96],
  sleepy: [-1, 0.7, 0.87],
  dizzy: [0, 1.25, 0.9],
  shy: [0.3, 0.85, 0.94],
  proud: [-0.5, 1.1, 0.97],
};

const JAMO: Record<string, string> = {
  ㄱ: "기역", ㄴ: "니은", ㄷ: "디귿", ㄹ: "리을", ㅁ: "미음", ㅂ: "비읍", ㅅ: "시옷", ㅇ: "이응", ㅈ: "지읒", ㅊ: "치읓", ㅋ: "키읔", ㅌ: "티읕", ㅍ: "피읖", ㅎ: "히읗",
  ㄲ: "쌍기역", ㄸ: "쌍디귿", ㅃ: "쌍비읍", ㅆ: "쌍시옷", ㅉ: "쌍지읒",
  ㅏ: "아", ㅑ: "야", ㅓ: "어", ㅕ: "여", ㅗ: "오", ㅛ: "요", ㅜ: "우", ㅠ: "유", ㅡ: "으", ㅣ: "이", ㅐ: "애", ㅔ: "에",
};

/** 공부 놀이에 나오는 영어 낱말(그대로 두면 철자를 하나씩 읽는다) */
const ENGLISH: Record<string, string> = {
  apple: "애플", bag: "백", ball: "볼", bed: "베드", bus: "버스", cat: "캣", cup: "컵", dog: "도그", egg: "에그", fish: "피쉬", hat: "햇",
  igloo: "이글루", octopus: "악토퍼스", pen: "펜", pig: "피그", sun: "선", umbrella: "엄브렐러", sh: "쉬",
};
/** 넘겨도 되는 영어: 한 글자(에이, 비, 씨), 목소리가 아는 줄임말 */
const KNOWN_ENGLISH = /^(?:[a-z]|ok|tv|ml|cm|mb|kc)$/i;

const NATIVE = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
const native = (n: string) => NATIVE[Number(n)] ?? n;
const SINO = ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구", "십"];
const sino = (n: string) => SINO[Number(n)] ?? n;
const ABOUT: Record<string, string> = { "1~2": "한두", "2~3": "두세", "3~4": "서너", "4~5": "네다섯" };

/** 화면 글자는 그대로 두고, 읽을 때만 소리 나는 대로 바꾼다 */
export function pulipText(text: string): string {
  const t = text
    .replace(/[ㄱ-ㅎㅏ-ㅣ]/g, (c) => JAMO[c] ?? "")
    // 숫자: "2~3번" 두세 번, "2~4주" 2에서 4주, "2부 4장" 이부 사장, "3개월" 삼 개월, "3칸" 세 칸
    .replace(/(\d+)[~～](\d+)(?=\s*(번|개(?!월)|자루|명|마리|살|시간|판|장))/g, (m, x, y) => (ABOUT[`${x}~${y}`] ? `${ABOUT[`${x}~${y}`]} ` : `${x}에서 ${y}`))
    .replace(/(\d+)[~～](?=\d)/g, "$1에서 ")
    .replace(/(\d+)부 (\d+)장/g, (_, x, y) => `${sino(x)}부 ${sino(y)}장`)
    .replace(/(\d+)개월/g, (_, x) => `${sino(x)} 개월`)
    .replace(/(\d+)\s*(칸|판)/g, (_, x, y) => `${native(x)} ${y}`)
    .replace(/(\d+)번(?= (?:하기|함께|더|만|했|해))/g, (_, x) => `${native(x)} 번`)
    .replace(/(\d)\s*[-−]\s*(?=\d+\s*=)/g, "$1 빼기 ")
    .replace(/\s*=\s*/g, "는 ")
    .replace(/\b([a-z])-([a-z])-([a-z])\b/gi, "$1, $2, $3")
    .replace(/[a-z]+/gi, (w) => ENGLISH[w.toLowerCase()] ?? w)
    .replace(/○○/g, "누구누구")
    .replace(/[‘’“”「」『』《》'"[\]]/g, "")
    .replace(/\s*[·/→]\s*/g, ", ")
    .replace(/ - /g, ", ")
    .replace(/[~～]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  // 끝에 아무 표시가 없으면 말끝이 붕 뜬다
  return /[가-힣a-z0-9]$/i.test(t) ? `${t}.` : t;
}

/** 모르는 영어가 섞인 말은 철자로 읽게 되니 기기 목소리에 맡기는 편이 낫다 */
export function pulipCanRead(text: string): boolean {
  return (pulipText(text).match(/[a-z]+/gi) ?? []).every((w) => KNOWN_ENGLISH.test(w));
}

export type PulipPart = { text: string; voice: number; size: number; pitch: number; range: number; speed: number; volume: number; gapAfter: number };

const clamp = (v: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, v)) * 1000) / 1000;

/** 정한 목소리 값 그대로 한 번에 말하기(목소리 놀이). gap이 음수면 다음 말과 겹친다. volume은 소곤소곤(0.4)부터 1까지 */
export function toyPart(text: string, v: PulipVoice, gapAfter = 0, volume = 1): PulipPart {
  return {
    text: pulipText(text),
    voice: PULIP_BASE[v.base],
    size: v.size,
    pitch: clamp(v.pitch, -8, 8),
    range: clamp(v.range, 0.4, 1.8),
    // 이보다 빠르거나 느리면 말이 뭉개진다(받아쓰기로 잰 값)
    speed: clamp(v.speed / v.size, 0.62, 1.6),
    volume,
    gapAfter,
  };
}

/** 대사를 문장마다 풀잎TTS에 넘길 값으로 바꾼다 */
export function pulipParts(text: string, who?: string | null): PulipPart[] {
  const v = pulipVoiceOf(who);
  const own = voiceOf(who);
  const [dp, dr, ds] = MOODS[feelOf(text, who ?? undefined).mood] ?? [0, 1, 1];
  const pace = paceK();
  const parts = voiceParts(text, who)
    .map((p) => ({ ...p, text: pulipText(p.text) }))
    .filter((p) => /[가-힣a-z0-9]/i.test(p.text));
  return parts.map((p, i) => ({
    text: p.text,
    voice: PULIP_BASE[v.base],
    size: v.size,
    pitch: clamp(v.pitch + dp + 12 * Math.log2(p.pitch / own.pitch), -7, 7),
    range: clamp(v.range * dr, 0.55, 1.55),
    // 목 크기만큼 빨리(느리게) 틀 테니 그만큼 되돌려 놓는다
    speed: clamp((v.speed * pace * ds * (p.rate / own.rate)) / v.size, 0.6, 1.6),
    volume: Math.max(0.7, p.volume),
    gapAfter: i === parts.length - 1 ? 0 : p.gapAfter,
  }));
}
