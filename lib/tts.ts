/**
 * Web Speech API 추상화. 지원하지 않는 환경에서도 앱이 깨지지 않도록
 * 모든 함수는 조용히 실패하고 boolean으로 결과만 알려준다.
 */
import { duckBgm } from "./bgm";
import { playVoiceCue, voiceCueMs } from "./sfx";
import { chooseVoice, tunePitch, voiceOf, voiceParts } from "./voices";

export type TtsLang = "ko-KR" | "en-US";

export function isTtsSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    Boolean(window.speechSynthesis) &&
    typeof window.SpeechSynthesisUtterance === "function"
  );
}

function pickVoice(lang: TtsLang): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const prefix = lang.slice(0, 2);
  return (
    voices.find((v) => v.lang === lang) ??
    voices.find((v) => v.lang.replace("_", "-").startsWith(prefix))
  );
}

/** 해당 언어 음성이 기기에 있는지(음성 목록이 아직 비어 있으면 undefined) */
export function hasVoiceFor(lang: TtsLang): boolean | undefined {
  if (!isTtsSupported()) return false;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return undefined;
  return pickVoice(lang) !== undefined;
}

/** 인물 대사를 문장마다 쉬어 가며 읽는 중인 차례(새로 읽거나 멈추면 바뀌어 남은 문장을 버린다) */
let turn = 0;
/** 문장 사이에 쉬는 중(그 사이에도 "읽는 중"으로 친다) */
let resting = false;
let restTimer: ReturnType<typeof setTimeout> | undefined;

/** 이 기기에서 읽어 주기가 한 번이라도 정말 시작된 적이 있는지(아이폰은 첫 말을 손가락이 닿은 그 순간에 바로 시작해야 한다) */
let awake = false;
/** 방금 말한 인물과 그때(같은 인물이 이어 말하면 첫마디를 짧게) */
let lastWho = "";
let lastWhoAt = -Infinity;
const SAME_SPEAKER_MS = 12_000;

/** 말하는 동안 음악을 줄여 두고, 말이 끝나면 되돌린다. onend가 오지 않는 기기도 있어서 정말 말하는 중인지 지켜본다 */
let duckTimer: ReturnType<typeof setInterval> | undefined;
function duckWhileSpeaking(maxMs: number) {
  duckBgm(true);
  if (duckTimer) clearInterval(duckTimer);
  const until = Date.now() + maxMs;
  let quiet = 0;
  duckTimer = setInterval(() => {
    quiet = isSpeaking() ? 0 : quiet + 1;
    if (quiet >= 3 || Date.now() > until) unduck();
  }, 250);
}
function unduck() {
  if (duckTimer) clearInterval(duckTimer);
  duckTimer = undefined;
  duckBgm(false);
}

function endTurn() {
  turn++;
  resting = false;
  if (restTimer) clearTimeout(restTimer);
  restTimer = undefined;
}

export function stopSpeaking(): void {
  endTurn();
  unduck();
  if (isTtsSupported()) window.speechSynthesis.cancel();
}

/** 한 문장을 읽는 데 걸릴 만한 시간(onend가 안 오는 기기를 위한 안전 장치) */
function guessMs(text: string, rate: number): number {
  return Math.round(([...text].length * 230) / Math.max(0.5, rate)) + 1500;
}

export function speak(
  text: string,
  lang: TtsLang = "ko-KR",
  handlers: { onEnd?: () => void } = {},
  who?: string,
): boolean {
  if (!isTtsSupported() || !text.trim()) return false;
  try {
    const synth = window.speechSynthesis;
    endTurn();
    synth.cancel();
    // 등장인물이면 그 인물의 목소리·말투 리듬으로 문장마다 나눠, 문장 사이를 인물답게 쉬어 가며 읽는다(lib/voices.ts)
    if (who && lang === "ko-KR") {
      const parts = voiceParts(text, who);
      if (parts.length === 0) return false;
      // 다른 인물로 바뀌면 첫마디를 온전히, 같은 인물이 이어 말하면 첫 음절만
      const cue = voiceOf(who).cue;
      const brief = who === lastWho && Date.now() - lastWhoAt < SAME_SPEAKER_MS;
      lastWho = who;
      lastWhoAt = Date.now();
      const cued = playVoiceCue(cue, brief);
      duckWhileSpeaking(parts.reduce((n, p) => n + guessMs(p.text, p.rate) + p.gapAfter, 3000));
      const voice = chooseVoice(synth.getVoices(), who, lang) ?? pickVoice(lang);
      const my = turn;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        handlers.onEnd?.();
      };
      const say = (i: number) => {
        if (my !== turn) return;
        resting = false;
        const p = parts[i];
        const u = new SpeechSynthesisUtterance(p.text);
        u.lang = lang;
        u.rate = p.rate;
        u.pitch = tunePitch(p.pitch, who, voice?.name);
        u.volume = p.volume;
        if (voice) u.voice = voice;
        u.onstart = () => void (awake = true);
        let moved = false;
        let guard: ReturnType<typeof setTimeout> | undefined;
        const next = () => {
          if (moved) return;
          moved = true;
          lastWhoAt = Date.now();
          if (guard) clearTimeout(guard);
          if (my !== turn) return;
          if (i === parts.length - 1) {
            finish();
            return;
          }
          resting = true;
          restTimer = setTimeout(() => say(i + 1), p.gapAfter);
        };
        u.onend = next;
        u.onerror = next;
        // onend가 오지 않는 기기에서도 다음 문장으로 넘어간다(다음 문장은 줄 서서 기다리므로 끊기지 않는다).
        // 마지막 문장은 예전처럼 onend만 믿는다(일찍 끝났다고 알리면 다음 화면이 말을 끊을 수 있다)
        if (i < parts.length - 1) guard = setTimeout(next, guessMs(p.text, p.rate));
        synth.speak(u);
      };
      // 첫마디 소리와 말이 겹치지 않게 그만큼 기다렸다 읽는다(목소리가 나오기까지 걸리는 짧은 시간은 뺀다)
      const wait = cued && awake ? Math.max(0, voiceCueMs(cue, brief) - 120) : 0;
      if (wait > 0) {
        resting = true;
        restTimer = setTimeout(() => say(0), wait);
      } else say(0);
      return true;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = lang === "ko-KR" ? 0.9 : 0.8;
    u.pitch = 1.05;
    const voice = pickVoice(lang);
    if (voice) u.voice = voice;
    u.onstart = () => void (awake = true);
    u.onend = () => handlers.onEnd?.();
    u.onerror = () => handlers.onEnd?.();
    lastWho = "";
    synth.speak(u);
    duckWhileSpeaking(guessMs(text, u.rate) + 3000);
    return true;
  } catch {
    handlers.onEnd?.();
    return false;
  }
}

/** 등장인물 목소리로 읽는다(첫마디 소리 + 그 인물의 높낮이·빠르기·말투 리듬) */
export function speakAs(who: string, text: string, handlers: { onEnd?: () => void } = {}): boolean {
  return speak(text, "ko-KR", handlers, who);
}

/** 지금 무언가 읽고 있는지(인물 대사의 문장 사이 쉼도 포함) */
export function isSpeaking(): boolean {
  return isTtsSupported() && (resting || window.speechSynthesis.speaking || window.speechSynthesis.pending);
}

/**
 * 지금 읽는 말이 끝난 뒤에 읽는다(다른 말을 끊지 않게). 최대 maxWait ms 기다린다.
 * 돌려주는 함수를 부르면 예약을 취소한다.
 */
export function speakWhenFree(text: string, maxWait = 7000, who?: string): () => void {
  let cancelled = false;
  let t: ReturnType<typeof setTimeout> | undefined;
  const start = Date.now();
  const tick = () => {
    if (cancelled) return;
    if (!isSpeaking() || Date.now() - start > maxWait) {
      speak(text, "ko-KR", {}, who);
      return;
    }
    t = setTimeout(tick, 200);
  };
  tick();
  return () => {
    cancelled = true;
    if (t) clearTimeout(t);
  };
}

/** 이모지·특수기호를 빼고 읽기 좋은 문장으로 다듬는다 */
export function toSpeakable(text: string): string {
  return text
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/[■●▲]+/g, (m) => `${m.length}칸 `)
    .replace(/\s+/g, " ")
    .trim();
}
