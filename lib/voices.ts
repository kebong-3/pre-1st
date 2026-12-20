/**
 * 등장인물마다 다른 목소리.
 * Web Speech의 높낮이(pitch)·빠르기(rate)·음량에 더해, 문장마다 말투 리듬(style)을 달리 하고,
 * 기기에 한국어 목소리가 여러 개 있으면 인물마다 다른 목소리를 고른다.
 * 대사를 읽기 전에는 인물의 "첫마디 소리"(짧은 신호음)를 낸다.
 */
import type { CastId } from "./cast";

export type VoiceWho = CastId | "pet" | "mongle" | "narrator";

/**
 * 말투 리듬
 * - calm: 한결같이 차분하게
 * - shy: 작고 머뭇머뭇(…에서 쉬고, 첫 문장은 더 작게)
 * - bouncy: 문장마다 통통 높낮이가 바뀜
 * - sing: 노래하듯 끝 문장을 올림
 * - slow: 긴 문장일수록 더 천천히, 문장 사이를 넉넉히
 * - boom: 크게 시작해서 점점 부드럽게
 */
export type VoiceStyle = "calm" | "shy" | "bouncy" | "sing" | "slow" | "boom";

export type VoiceProfile = {
  pitch: number;
  rate: number;
  volume: number;
  style: VoiceStyle;
  /** 목소리 고를 때 바라는 느낌(이름에 힌트가 있는 기기에서만 쓴다) */
  tone: "high" | "low" | "any";
  /** 같은 느낌 목소리 중 몇 번째를 쓸지(인물끼리 겹치지 않게) */
  slot: number;
  /** 말하기 전에 내는 첫마디 소리 */
  cue: VoiceCue;
  /** 도감에서 들려줄 소개 */
  about: string;
};

export type VoiceCue = "bell" | "chirp" | "hop" | "hum" | "purr" | "pop" | "growl" | "thump" | "bubble" | "none";

export const VOICES: Record<VoiceWho, VoiceProfile> = {
  bori: { pitch: 0.95, rate: 0.88, volume: 1, style: "calm", tone: "low", slot: 0, cue: "hum", about: "느긋하고 다정한 선생님 목소리" },
  popo: { pitch: 1.55, rate: 0.82, volume: 0.85, style: "shy", tone: "high", slot: 1, cue: "chirp", about: "작고 수줍은 삐약 목소리" },
  tori: { pitch: 1.3, rate: 1.02, volume: 1, style: "bouncy", tone: "high", slot: 0, cue: "hop", about: "깡총깡총 씩씩한 선배 목소리" },
  nuri: { pitch: 0.7, rate: 0.78, volume: 1, style: "slow", tone: "low", slot: 1, cue: "hum", about: "느리고 푸근한 할아버지 목소리" },
  nabi: { pitch: 1.2, rate: 0.92, volume: 1, style: "sing", tone: "high", slot: 2, cue: "purr", about: "노래하듯 상냥한 언니 목소리" },
  ttaeng: { pitch: 1.8, rate: 0.98, volume: 1, style: "bouncy", tone: "high", slot: 3, cue: "bell", about: "종소리처럼 맑은 요정 목소리" },
  kkokkal: { pitch: 1.45, rate: 1.05, volume: 1, style: "bouncy", tone: "high", slot: 4, cue: "pop", about: "장난꾸러기 고양이 목소리" },
  hotteok: { pitch: 0.85, rate: 0.95, volume: 1, style: "boom", tone: "low", slot: 2, cue: "growl", about: "어흥! 씩씩한 아기 호랑이 목소리" },
  bangah: { pitch: 0.78, rate: 0.8, volume: 1, style: "slow", tone: "low", slot: 3, cue: "thump", about: "쿵덕쿵덕 정다운 할머니 목소리" },
  pet: { pitch: 1.6, rate: 0.95, volume: 1, style: "bouncy", tone: "high", slot: 5, cue: "chirp", about: "내 펫 목소리" },
  mongle: { pitch: 1.35, rate: 0.85, volume: 0.9, style: "sing", tone: "any", slot: 6, cue: "bubble", about: "몽글몽글 꿈 구름 목소리" },
  narrator: { pitch: 1.05, rate: 0.9, volume: 1, style: "calm", tone: "any", slot: 0, cue: "none", about: "이야기 들려주는 목소리" },
};

export function voiceOf(who: string | undefined | null): VoiceProfile {
  return (who && (VOICES as Record<string, VoiceProfile>)[who]) || VOICES.narrator;
}

/** 문장 단위로 자른다(마침표·느낌표·물음표·말줄임표·물결 뒤). 빈 조각은 버린다 */
export function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?…~]+[.!?…~]*\s*/g) ?? [text];
  return parts.map((p) => p.trim()).filter((p) => p.length > 0);
}

export type VoicePart = { text: string; pitch: number; rate: number; volume: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 대사를 인물의 말투 리듬에 맞게 문장 조각으로 나눈다(조각마다 높낮이·빠르기·음량) */
export function voiceParts(text: string, who: string | undefined | null): VoicePart[] {
  const v = voiceOf(who);
  const sents = splitSentences(text);
  const n = sents.length;
  return sents.map((s, i) => {
    let pitch = v.pitch;
    let rate = v.rate;
    let volume = v.volume;
    switch (v.style) {
      case "shy":
        if (i === 0) volume *= 0.85;
        if (s.endsWith("…")) rate *= 0.9;
        break;
      case "bouncy":
        pitch += i % 2 === 0 ? 0.1 : -0.05;
        if (s.endsWith("!")) rate *= 1.04;
        break;
      case "sing":
        if (i === n - 1) pitch += 0.12;
        if (s.endsWith("~")) pitch += 0.08;
        break;
      case "slow":
        if (s.length > 18) rate *= 0.94;
        break;
      case "boom":
        if (i === 0 && s.endsWith("!")) pitch -= 0.08;
        else rate *= 0.98;
        break;
      case "calm":
        break;
    }
    return { text: s, pitch: clamp(pitch, 0.1, 2), rate: clamp(rate, 0.5, 1.5), volume: clamp(volume, 0, 1) };
  });
}

/** 이름에 높은/낮은 목소리 힌트가 있는 흔한 한국어 TTS 목소리들 */
const HIGH_HINT = /female|여성|woman|girl|yuna|sora|heami|sunhi|jimin|seoyeon|jiyun|google 한국의/i;
const LOW_HINT = /male|남성|man|boy|injoon|hyunsu|bongjin|gookmin|minsu/i;

type VoiceLike = { name: string; lang: string };

/**
 * 인물에게 어울리는 목소리를 고른다.
 * 바라는 느낌(high/low) 목소리가 있으면 그중에서, 없으면 전체에서 slot 번째(돌아가며)를 쓴다.
 * "male"은 "female"에도 들어 있으니 low는 high가 아닌 것 중에서만 찾는다.
 */
export function chooseVoice<T extends VoiceLike>(voices: T[], who: string | undefined | null, lang = "ko-KR"): T | undefined {
  const prefix = lang.slice(0, 2);
  const pool = voices.filter((x) => x.lang.replace("_", "-").startsWith(prefix));
  if (pool.length === 0) return undefined;
  const v = voiceOf(who);
  const high = pool.filter((x) => HIGH_HINT.test(x.name));
  const low = pool.filter((x) => !HIGH_HINT.test(x.name) && LOW_HINT.test(x.name));
  const want = v.tone === "high" ? high : v.tone === "low" ? low : [];
  const list = want.length > 0 ? want : pool;
  return list[v.slot % list.length];
}
