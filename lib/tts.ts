/**
 * Web Speech API 추상화. 지원하지 않는 환경에서도 앱이 깨지지 않도록
 * 모든 함수는 조용히 실패하고 boolean으로 결과만 알려준다.
 */
import { guideId, guideOf, paceK } from "./guide-voice";
import { duckBgm } from "./bgm";
import { pulipBusy, pulipReady, pulipSoon, pulipStop, pulipPrepare, pulipSay, voiceLevel } from "./pulip";
import { playVoiceCue, voiceCueMs } from "./sfx";
import { pulipCanRead, toyPart, type PulipVoice } from "./pulip-voices";
import { hasRecorded, recordedClip } from "./recorded";
import { chooseVoice, tunePitch, voiceOf, voiceParts } from "./voices";

export type TtsLang = "ko-KR" | "en-US";

/** 읽어 주기를 쓸 수 있는지: 풀잎TTS 목소리가 준비됐거나, 기기에 읽어 주기가 있거나 */
export function isTtsSupported(): boolean {
  return pulipReady() || hasDeviceSpeech();
}

function hasDeviceSpeech(): boolean {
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
  if (lang === "ko-KR" && pulipReady()) return true;
  if (!hasDeviceSpeech()) return false;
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
/** 지금(또는 마지막으로) 읽는 말의 주인 */
let nowWho = "";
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
  pulipStop();
  if (hasDeviceSpeech()) window.speechSynthesis.cancel();
}

/** 한 문장을 읽는 데 걸릴 만한 시간(onend가 안 오는 기기를 위한 안전 장치) */
function guessMs(text: string, rate: number): number {
  return Math.round(([...text].length * 230) / Math.max(0.5, rate)) + 1500;
}

/** 지난번에 받아 둔 풀잎 목소리가 곧 준비될 때 기다려 주는 시간 */
const SOON_MS = 2500;

/**
 * 읽어 준다. 한국어는 풀잎TTS 목소리(lib/pulip.ts)가 먼저,
 * 아직 받는 중이거나 이 기기에서 못 쓰면 기기에 있는 읽어 주기로 읽는다. 영어는 늘 기기 목소리.
 */
export function speak(
  text: string,
  lang: TtsLang = "ko-KR",
  handlers: { onEnd?: () => void } = {},
  who?: string,
  skipClip = false,
): boolean {
  if (!text.trim()) return false;
  nowWho = who ?? "";
  // 제 목소리를 녹음해 둔 대사가 먼저. 못 받으면(인터넷이 끊겼을 때) 바로 만들어 읽는다
  if (lang === "ko-KR" && who && !skipClip && hasRecorded(who, text) && speakPulip(text, handlers, who, true)) return true;
  if (lang !== "ko-KR" || (hasDeviceSpeech() && !pulipCanRead(text))) return speakDevice(text, lang, handlers, who);
  if (pulipReady()) return speakPulip(text, handlers, who);
  if (pulipSoon()) {
    stopSpeaking();
    const my = turn;
    const start = Date.now();
    resting = true;
    const look = () => {
      if (my !== turn) return;
      if (pulipSoon() && Date.now() - start < SOON_MS) {
        restTimer = setTimeout(look, 80);
        return;
      }
      resting = false;
      if (!(pulipReady() ? speakPulip(text, handlers, who) : speakDevice(text, lang, handlers, who))) handlers.onEnd?.();
    };
    restTimer = setTimeout(look, 80);
    return true;
  }
  return speakDevice(text, lang, handlers, who);
}

function speakPulip(text: string, handlers: { onEnd?: () => void }, who?: string, clip = false): boolean {
  stopSpeaking();
  const cue = who ? voiceOf(who).cue : "none";
  const brief = who === lastWho && Date.now() - lastWhoAt < SAME_SPEAKER_MS;
  lastWho = who ?? "";
  lastWhoAt = Date.now();
  const my = turn;
  const ok = pulipSay(text, who, {
    ...(clip && who ? { clip: () => recordedClip(who, text) } : {}),
    delay: who && playVoiceCue(cue, brief) ? voiceCueMs(cue, brief) : 0,
    onEnd: () => {
      lastWhoAt = Date.now();
      if (my === turn) handlers.onEnd?.();
    },
    // 소리판이 잠겨 있거나 만들지 못하면 기기 목소리로 잇는다
    onFail: () => {
      if (my !== turn) return;
      if (!(clip ? speak(text, "ko-KR", handlers, who, true) : speakDevice(text, "ko-KR", handlers, who, false))) handlers.onEnd?.();
    },
  });
  if (!ok && clip) return false;
  if (!ok) return speakDevice(text, "ko-KR", handlers, who, false);
  duckWhileSpeaking(guessMs(text, 0.6) + 6000);
  return true;
}

function speakDevice(text: string, lang: TtsLang, handlers: { onEnd?: () => void }, who?: string, withCue = true): boolean {
  if (!hasDeviceSpeech()) return false;
  try {
    const synth = window.speechSynthesis;
    endTurn();
    pulipStop();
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
      const cued = withCue && playVoiceCue(cue, brief);
      duckWhileSpeaking(parts.reduce((n, p) => n + guessMs(p.text, 1) + p.gapAfter, 3000));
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
        // 빠르기는 보호자가 고른 것만(인물마다 늘이거나 줄이지 않는다)
        u.rate = paceK();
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
        if (i < parts.length - 1) guard = setTimeout(next, guessMs(p.text, paceK()));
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
    u.rate = (lang === "ko-KR" ? 1 : 0.8) * paceK();
    // 기기 목소리에서도 고른 안내 목소리의 높낮이만큼은 흉내 낸다
    const g = guideOf(guideId()).voice;
    u.pitch = lang === "ko-KR" ? Math.min(1.7, Math.max(0.6, 1.1 * g.size * 2 ** (g.pitch / 12))) : 1.05;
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

/** 다음 대사를 미리 만들어 둔다: "다음"을 누르면 바로 말한다. 실제로 읽을 때와 같은 글을 넘겨야 한다 */
export function prepareLine(who: string | undefined, text: string | undefined): void {
  if (text && who && hasRecorded(who, text)) void recordedClip(who, text);
  else if (text && pulipReady() && pulipCanRead(text)) pulipPrepare(text, who);
}

/** speakToy로 읽을 다음 한 줄을 미리 만들어 둔다 */
export function prepareToy(text: string, voice: PulipVoice): void {
  if (text && pulipReady()) pulipPrepare(text, undefined, [toyPart(text, voice)]);
}

/**
 * 정한 목소리 값으로 말한다(목소리 놀이). 여럿이면 줄줄이 이어 말한다(돌림 합창).
 * 풀잎을 못 쓰는 기기에서는 높낮이와 빠르기만 비슷하게 흉내 낸다.
 */
export function speakToy(lines: { text: string; voice: PulipVoice; gapAfter?: number; volume?: number }[], onEnd?: () => void): boolean {
  if (lines.length === 0) return false;
  stopSpeaking();
  nowWho = "pet";
  const my = turn;
  const device = (): boolean => {
    if (!hasDeviceSpeech()) return false;
    const synth = window.speechSynthesis;
    const say = (i: number) => {
      if (my !== turn) return;
      const v = lines[i].voice;
      const u = new SpeechSynthesisUtterance(lines[i].text);
      u.lang = "ko-KR";
      u.pitch = Math.min(2, Math.max(0.1, v.size * 2 ** (v.pitch / 12)));
      u.rate = Math.min(2, Math.max(0.5, v.speed));
      u.volume = lines[i].volume ?? 1;
      const voice = pickVoice("ko-KR");
      if (voice) u.voice = voice;
      let moved = false;
      const next = () => {
        if (moved || my !== turn) return;
        moved = true;
        if (i + 1 < lines.length) say(i + 1);
        else onEnd?.();
      };
      u.onend = next;
      u.onerror = next;
      synth.speak(u);
    };
    say(0);
    return true;
  };
  const text = lines.map((l) => l.text).join(" ");
  const ok = pulipSay(text, undefined, {
    parts: lines.map((l) => toyPart(l.text, l.voice, l.gapAfter, l.volume)),
    onEnd: () => my === turn && onEnd?.(),
    onFail: () => {
      if (my === turn && !device()) onEnd?.();
    },
  });
  if (!ok && !device()) return false;
  duckWhileSpeaking(guessMs(text, 0.5) + 4000);
  return true;
}

/** 등장인물 목소리로 읽는다(첫마디 소리 + 그 인물의 높낮이·빠르기·말투 리듬) */
export function speakAs(who: string, text: string, handlers: { onEnd?: () => void } = {}): boolean {
  return speak(text, "ko-KR", handlers, who);
}

/** 지금 말하는 인물(아무도 말하지 않거나 안내 목소리면 "") */
export const speakingWho = (): string => (isSpeaking() ? nowWho : "");

/** 지금 그 인물이 말하는 중이면 입 벌림(0~1), 아니면 0. 마을·무대의 3D 인물이 말에 맞춰 들썩인다 */
export function talkLevel(who: string): number {
  if (who !== nowWho || !isSpeaking()) return 0;
  // 기기 목소리는 소리 크기를 알 수 없어 말하듯 오르내리게 한다
  return pulipBusy() ? voiceLevel() : Math.abs(Math.sin(Date.now() / 95)) * 0.6;
}

/** 지금 무언가 읽고 있는지(인물 대사의 문장 사이 쉼도 포함) */
export function isSpeaking(): boolean {
  return resting || pulipBusy() || (hasDeviceSpeech() && (window.speechSynthesis.speaking || window.speechSynthesis.pending));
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
