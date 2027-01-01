/**
 * 등장인물마다 다른 목소리.
 * 인물마다 나이·성별 느낌을 정하고, 기기에 한국어 목소리가 여러 개 있으면 여성/남성 목소리를 이름 힌트로 골라 쓴다.
 * 목소리가 하나뿐인 기기에서도 높낮이(pitch)·빠르기(rate)·문장 사이 쉼·말투 리듬으로 확실히 구분되게 한다.
 * 대사 글자는 절대 바꾸지 않는다(말끝 습관을 덧붙이지 않음). 개성은 소리로만 낸다.
 * 대사를 읽기 전에는 인물의 "첫마디 소리"(말소리 흉내, lib/babble.ts)를 낸다.
 */
import type { CastId } from "./cast";

/** 이야기 밖 인물: 내 펫, 꿈 구름 몽글이, 해설, 펫 라디오 진행자, 반 친구 */
export type VoiceWho = CastId | "pet" | "mongle" | "narrator" | "dj" | "classmate";

/**
 * 말투 리듬
 * - calm: 한결같이 차분하게
 * - shy: 작고 머뭇머뭇(…에서 더 쉬고, 첫 문장은 더 작게)
 * - bouncy: 문장마다 통통 높낮이가 바뀜
 * - sing: 노래하듯 끝 문장을 올림
 * - slow: 긴 문장일수록 더 천천히, 문장 사이를 넉넉히
 * - boom: 크게 시작해서 점점 부드럽게
 * - warm: 따뜻하게 오르내리고, 끝 문장은 더 천천히 다독이듯
 * - chatty: 재잘재잘, 짧은 문장은 더 빠르고 쉼이 짧음
 * - bright: 첫 문장을 밝게 띄우고, 느낌표에서 더 밝게
 * - ponder: 첫마디를 한참 생각하듯 천천히, 쉼은 가장 길게. 마지막 문장은 답을 찾은 듯 또렷하게
 * - bluster: 느낌표는 우렁차게, 말줄임표(…) 뒤에는 갑자기 기가 죽어 작고 높아진다("뚝딱! …어? 이게 아닌데.")
 */
export type VoiceStyle = "calm" | "shy" | "bouncy" | "sing" | "slow" | "boom" | "warm" | "chatty" | "bright" | "ponder" | "bluster";

export type VoiceGender = "female" | "male" | "any";
export type VoiceAge = "baby" | "child" | "teen" | "adult" | "elder" | "magic";

export type VoiceCue =
  | "teacher" | "chirp" | "hop" | "ahem" | "purr" | "bell" | "pop" | "growl" | "warmhum" | "peep" | "bubble" | "jingle" | "giggle"
  | "goblin" | "nurse" | "sage" | "haha" | "patter" | "ponder" | "roar"
  | "none";

export type VoiceProfile = {
  /** 높낮이(0~2). 바라는 성별 목소리를 찾았을 때 기준 */
  pitch: number;
  /** 빠르기(알아듣기 쉽게 0.75~1.15 사이로) */
  rate: number;
  volume: number;
  style: VoiceStyle;
  /** 목소리를 고를 때 바라는 성별(이름 힌트가 있는 기기에서만 쓴다) */
  gender: VoiceGender;
  age: VoiceAge;
  /** 같은 성별 목소리 중 몇 번째를 쓸지(인물끼리 겹치지 않게) */
  slot: number;
  /** 문장과 문장 사이 쉼(ms) */
  gap: number;
  /** 말하기 전에 내는 첫마디 소리 */
  cue: VoiceCue;
  /** 나이·성별 느낌(보호자용 한 마디) */
  feel: string;
  /** 도감에서 보여 줄 소개(7세가 읽기 쉬운 짧은 말) */
  about: string;
};

export const VOICES: Record<VoiceWho, VoiceProfile> = {
  bori: { pitch: 0.95, rate: 0.9, volume: 1, style: "calm", gender: "female", age: "adult", slot: 0, gap: 380, cue: "teacher", feel: "차분한 어른 선생님", about: "차분하고 다정한 선생님 목소리" },
  popo: { pitch: 1.45, rate: 0.86, volume: 0.85, style: "shy", gender: "female", age: "child", slot: 1, gap: 520, cue: "chirp", feel: "수줍은 여자아이", about: "작고 수줍은 삐약 목소리" },
  tori: { pitch: 1.25, rate: 1.06, volume: 1, style: "bouncy", gender: "male", age: "teen", slot: 1, gap: 260, cue: "hop", feel: "씩씩한 6학년 형·오빠", about: "깡총깡총 씩씩한 선배 목소리" },
  nuri: { pitch: 0.72, rate: 0.77, volume: 1, style: "slow", gender: "male", age: "elder", slot: 2, gap: 600, cue: "ahem", feel: "할아버지", about: "낮고 느린 할아버지 목소리" },
  nabi: { pitch: 1.18, rate: 0.98, volume: 1, style: "sing", gender: "female", age: "adult", slot: 2, gap: 320, cue: "purr", feel: "상냥한 언니·누나", about: "노래하듯 상냥한 언니 목소리" },
  ttaeng: { pitch: 1.7, rate: 1.0, volume: 1, style: "bouncy", gender: "female", age: "magic", slot: 3, gap: 300, cue: "bell", feel: "작은 요정", about: "종소리처럼 맑은 요정 목소리" },
  kkokkal: { pitch: 1.4, rate: 1.1, volume: 1, style: "chatty", gender: "male", age: "child", slot: 3, gap: 220, cue: "pop", feel: "장난꾸러기 남자아이", about: "재잘재잘 장난꾸러기 고양이 목소리" },
  hotteok: { pitch: 1.12, rate: 0.95, volume: 1, style: "boom", gender: "male", age: "child", slot: 4, gap: 300, cue: "growl", feel: "우렁찬 꼬마", about: "어흥! 씩씩한 아기 호랑이 목소리" },
  bangah: { pitch: 1.12, rate: 0.8, volume: 1, style: "warm", gender: "female", age: "elder", slot: 4, gap: 560, cue: "warmhum", feel: "할머니", about: "느리고 따뜻한 할머니 목소리" },
  dahae: { pitch: 0.8, rate: 1.05, volume: 1, style: "bluster", gender: "male", age: "magic", slot: 6, gap: 300, cue: "goblin", feel: "우렁찬 도깨비 아저씨", about: "쿵쾅쿵쾅 우렁찬 도깨비 목소리" },
  somi: { pitch: 1.07, rate: 1.08, volume: 1, style: "bright", gender: "female", age: "adult", slot: 7, gap: 240, cue: "nurse", feel: "시원시원한 어른 여자", about: "또박또박 시원한 보건 선생님 목소리" },
  neuti: { pitch: 0.88, rate: 0.79, volume: 1, style: "warm", gender: "female", age: "elder", slot: 9, gap: 640, cue: "sage", feel: "품위 있는 할머니", about: "깊고 느린 교장 선생님 목소리" },
  banjjak: { pitch: 0.88, rate: 0.86, volume: 1, style: "warm", gender: "male", age: "adult", slot: 7, gap: 420, cue: "haha", feel: "털털한 아저씨", about: "허허 웃는 털털한 아저씨 목소리" },
  kongi: { pitch: 1.54, rate: 1.15, volume: 1, style: "chatty", gender: "female", age: "child", slot: 9, gap: 170, cue: "patter", feel: "말이 빠른 여자아이", about: "콩콩콩 아주 빠른 목소리" },
  sagak: { pitch: 1.2, rate: 0.83, volume: 0.92, style: "ponder", gender: "male", age: "child", slot: 8, gap: 780, cue: "ponder", feel: "느긋한 남자아이", about: "한참 생각하는 느릿느릿 목소리" },
  maekom: { pitch: 1.34, rate: 1.0, volume: 1, style: "bluster", gender: "male", age: "child", slot: 9, gap: 280, cue: "roar", feel: "큰소리치는 남자아이", about: "크아앙! 씩씩한 꼬마 용 목소리" },
  pet: { pitch: 1.85, rate: 1.02, volume: 1, style: "bouncy", gender: "female", age: "baby", slot: 5, gap: 260, cue: "peep", feel: "아기 동물", about: "아주 작고 높은 내 펫 목소리" },
  mongle: { pitch: 1.32, rate: 0.84, volume: 0.9, style: "sing", gender: "any", age: "magic", slot: 6, gap: 450, cue: "bubble", feel: "꿈 구름", about: "몽글몽글 꿈 구름 목소리" },
  narrator: { pitch: 1.0, rate: 0.93, volume: 1, style: "calm", gender: "female", age: "adult", slot: 0, gap: 400, cue: "none", feel: "이야기 들려주는 어른", about: "이야기 들려주는 목소리" },
  dj: { pitch: 1.06, rate: 0.98, volume: 1, style: "bright", gender: "male", age: "adult", slot: 5, gap: 340, cue: "jingle", feel: "밝은 삼촌 진행자", about: "밝고 신나는 라디오 진행자 목소리" },
  classmate: { pitch: 1.6, rate: 1.08, volume: 0.95, style: "chatty", gender: "female", age: "child", slot: 6, gap: 240, cue: "giggle", feel: "반 친구 여자아이", about: "까르르 밝은 반 친구 목소리" },
};

export function voiceOf(who: string | undefined | null): VoiceProfile {
  return (who && (VOICES as Record<string, VoiceProfile>)[who]) || VOICES.narrator;
}

/** 문장 단위로 자른다(마침표·느낌표·물음표·말줄임표·물결 뒤). 빈 조각은 버린다 */
export function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?…~]+[.!?…~]*\s*/g) ?? [text];
  return parts.map((p) => p.trim()).filter((p) => p.length > 0);
}

/** 문장 조각: 높낮이·빠르기·음량과, 이 조각을 읽은 뒤 쉴 시간(ms) */
export type VoicePart = { text: string; pitch: number; rate: number; volume: number; gapAfter: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number) => Math.round(v * 1000) / 1000;
const young = (a: VoiceAge) => a === "baby" || a === "child" || a === "magic";

/** 대사를 인물의 말투 리듬에 맞게 문장 조각으로 나눈다(조각마다 높낮이·빠르기·음량·뒤 쉼) */
export function voiceParts(text: string, who: string | undefined | null): VoicePart[] {
  const v = voiceOf(who);
  const sents = splitSentences(text);
  const n = sents.length;
  let seen = 0;
  return sents.map((s, i) => {
    // 이 문장 바로 앞이 말줄임표였는지("매워! …물 좀."의 "물 좀")
    const at = Math.max(seen, text.indexOf(s, seen));
    const afterDots = text.slice(Math.max(0, seen - 1), at).includes("…");
    seen = at + s.length;
    let pitch = v.pitch;
    let rate = v.rate;
    let volume = v.volume;
    let gap = v.gap;
    const last = i === n - 1;
    const ask = /\?$/.test(s);
    const wow = /!$/.test(s);
    const trail = /…$/.test(s);
    switch (v.style) {
      case "shy":
        if (i === 0) volume *= 0.85;
        if (trail) {
          rate *= 0.9;
          gap += 250;
        }
        break;
      case "bouncy":
        pitch += i % 2 === 0 ? 0.08 : -0.04;
        if (wow) rate *= 1.04;
        break;
      case "sing":
        if (last && n > 1) pitch += 0.1;
        if (s.endsWith("~")) pitch += 0.08;
        break;
      case "slow":
        if (s.length > 18) {
          rate *= 0.94;
          gap += 150;
        }
        break;
      case "boom":
        if (i === 0 && wow) {
          pitch -= 0.06;
          rate *= 0.96;
        } else {
          rate *= 0.98;
          volume *= 0.92;
        }
        break;
      case "warm":
        pitch += i % 2 === 0 ? 0.04 : -0.02;
        if (last && n > 1) rate *= 0.95;
        break;
      case "chatty":
        if (s.length <= 10) rate *= 1.04;
        gap -= 40;
        break;
      case "bright":
        if (i === 0) pitch += 0.06;
        if (wow) pitch += 0.05;
        break;
      case "ponder":
        if (i === 0) rate *= 0.93;
        if (last && n > 1) rate *= 1.05;
        if (trail) gap += 200;
        break;
      case "bluster":
        if (afterDots) {
          pitch += 0.12;
          rate *= 0.9;
          volume *= 0.78;
        } else if (wow) {
          pitch -= 0.05;
          rate *= 1.03;
          gap += 80;
        }
        break;
      case "calm":
        break;
    }
    // 물음표는 끝을 올린다(어린 목소리는 더 많이)
    if (ask) {
      pitch += young(v.age) ? 0.12 : 0.08;
      gap += 120;
    }
    // 어린 목소리는 느낌표에서 살짝 들뜬다
    if (wow && young(v.age)) pitch += 0.04;
    // 어른·어르신은 여러 문장의 끝 문장을 차분히 내려놓는다
    if (!young(v.age) && last && n > 1 && !ask) pitch -= 0.03;
    if (trail && v.style !== "shy") gap += 150;
    return {
      text: s,
      pitch: round(clamp(pitch, 0.1, 2)),
      rate: round(clamp(rate, 0.5, 1.5)),
      volume: round(clamp(volume, 0, 1)),
      gapAfter: last ? 0 : Math.max(120, Math.round(gap)),
    };
  });
}

/**
 * 이름에 성별 힌트가 있는 흔한 한국어 TTS 목소리들(기기마다 다르니 "있으면 쓰는" 힌트).
 * - 여성: Google 한국의, Microsoft SunHi·JiMin·SeoHyeon·SoonBok·YuJin, Apple Yuna·Sora·Suhyun·Flo·Sandy·Shelley·Grandma,
 *   안드로이드 ko-kr-x-ism·kob, 삼성 SMTf
 * - 남성: Microsoft InJoon·Hyunsu·BongJin·GookMin, Apple Minsu·Jian·Eddy·Reed·Rocko·Grandpa, 안드로이드 ko-kr-x-koc·kod, 삼성 SMTm
 * "male"은 "female" 안에도 있으니 단어 경계로만 찾는다.
 */
const FEMALE_HINT = /female|여성|여자|woman|girl|yuna|sora|suhyun|heami|sunhi|jimin|seohyeon|seoyeon|soonbok|yujin|jiyun|nara|google 한국의|grandma|할머니|\b(?:flo|sandy|shelley)\b|ko-kr-x-(?:ism|kob)|smtf/i;
const MALE_HINT = /\bmale\b|남성|남자|\bman\b|\bboy\b|injoon|hyunsu|bongjin|gookmin|minsu|jian|grandpa|할아버지|\b(?:eddy|reed|rocko)\b|ko-kr-x-(?:koc|kod)|smtm/i;
/** 어르신처럼 들리는 목소리(할머니·할아버지 인물에게 먼저 맡긴다) */
const ELDER_HINT = /grandma|grandpa|할머니|할아버지|soonbok|bongjin/i;
/** 기계 느낌이 강한 목소리(다른 목소리가 있으면 뒤로) */
const ROBOTIC_HINT = /\b(?:eddy|flo|reed|rocko|sandy|shelley)\b|espeak|compact/i;
/** 같은 목소리의 고음질판 표시 */
const QUALITY_HINT = /\s*[([](?:enhanced|premium|향상됨|고품질|프리미엄)[)\]]/i;

type VoiceLike = { name: string; lang: string };

/** 목소리 이름으로 성별을 짐작한다(모르면 unknown) */
export function voiceGender(name: string): "female" | "male" | "unknown" {
  if (FEMALE_HINT.test(name)) return "female";
  if (MALE_HINT.test(name)) return "male";
  return "unknown";
}

/** 어르신처럼 들리는 목소리인지 */
export function isElderVoice(name: string): boolean {
  return ELDER_HINT.test(name);
}

/** 같은 목소리가 보통판·고음질판으로 둘 있으면 고음질판만, 자연스러운 목소리를 앞에 */
function tidyVoices<T extends VoiceLike>(pool: T[]): T[] {
  const best = new Map<string, T>();
  for (const x of pool) {
    const key = x.name.replace(QUALITY_HINT, "").trim();
    if (!best.has(key) || QUALITY_HINT.test(x.name)) best.set(key, x);
  }
  const list = [...best.values()];
  return [...list.filter((x) => !ROBOTIC_HINT.test(x.name)), ...list.filter((x) => ROBOTIC_HINT.test(x.name))];
}

/**
 * 인물에게 어울리는 목소리를 고른다.
 * 1) 바라는 성별 목소리가 있으면 그중에서, 없으면 성별을 모르는 목소리 → 전체 순
 * 2) 어르신 인물은 어르신 목소리를 먼저, 다른 인물은 어르신 목소리를 피한다
 * 3) 남은 목소리를 slot 번째(돌아가며)로 나눠 맡는다
 */
export function chooseVoice<T extends VoiceLike>(voices: T[], who: string | undefined | null, lang = "ko-KR"): T | undefined {
  const prefix = lang.slice(0, 2).toLowerCase();
  const pool = tidyVoices(voices.filter((x) => x.lang.replace("_", "-").toLowerCase().startsWith(prefix)));
  if (pool.length === 0) return undefined;
  const v = voiceOf(who);
  const of = (g: "female" | "male" | "unknown") => pool.filter((x) => voiceGender(x.name) === g);
  let list: T[] = pool;
  if (v.gender !== "any") {
    const want = of(v.gender);
    const unknown = of("unknown");
    list = want.length > 0 ? want : unknown.length > 0 ? unknown : pool;
  }
  const aged = list.filter((x) => isElderVoice(x.name) === (v.age === "elder"));
  if (aged.length > 0) list = aged;
  return list[v.slot % list.length];
}

/**
 * 고른 목소리에 맞춰 높낮이를 다듬는다.
 * 어른 남자 인물인데 남성 목소리가 없으면(대부분 기본 목소리는 여성) 더 낮게,
 * 어른 여자 인물인데 남성 목소리밖에 없으면 조금 높게. 아이·요정·아기 목소리는 그대로 둔다.
 */
export function tunePitch(pitch: number, who: string | undefined | null, voiceName: string | undefined): number {
  const v = voiceOf(who);
  // 다해처럼 다 큰 도깨비도 아저씨 목소리로 친다
  const grown = v.age === "adult" || v.age === "elder" || (v.age === "magic" && v.gender === "male");
  if (!grown) return pitch;
  const g = voiceName ? voiceGender(voiceName) : "unknown";
  let p = pitch;
  if (v.gender === "male" && g !== "male") p *= 0.86;
  if (v.gender === "female" && g === "male") p *= 1.15;
  return round(clamp(p, 0.1, 2));
}
