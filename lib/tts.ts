/**
 * Web Speech API 추상화. 지원하지 않는 환경에서도 앱이 깨지지 않도록
 * 모든 함수는 조용히 실패하고 boolean으로 결과만 알려준다.
 */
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

export function stopSpeaking(): void {
  if (isTtsSupported()) window.speechSynthesis.cancel();
}

export function speak(
  text: string,
  lang: TtsLang = "ko-KR",
  handlers: { onEnd?: () => void } = {},
): boolean {
  if (!isTtsSupported() || !text.trim()) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = lang === "ko-KR" ? 0.9 : 0.8;
    u.pitch = 1.05;
    const voice = pickVoice(lang);
    if (voice) u.voice = voice;
    u.onend = () => handlers.onEnd?.();
    u.onerror = () => handlers.onEnd?.();
    synth.speak(u);
    return true;
  } catch {
    handlers.onEnd?.();
    return false;
  }
}

/** 지금 무언가 읽고 있는지 */
export function isSpeaking(): boolean {
  return isTtsSupported() && (window.speechSynthesis.speaking || window.speechSynthesis.pending);
}

/**
 * 지금 읽는 말이 끝난 뒤에 읽는다(다른 말을 끊지 않게). 최대 maxWait ms 기다린다.
 * 돌려주는 함수를 부르면 예약을 취소한다.
 */
export function speakWhenFree(text: string, maxWait = 7000): () => void {
  let cancelled = false;
  let t: ReturnType<typeof setTimeout> | undefined;
  const start = Date.now();
  const tick = () => {
    if (cancelled) return;
    if (!isSpeaking() || Date.now() - start > maxWait) {
      speak(text);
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
