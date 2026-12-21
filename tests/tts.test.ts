import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isSpeaking, speak, stopSpeaking } from "@/lib/tts";
import { VOICES } from "@/lib/voices";

type U = { text: string; pitch: number; rate: number; volume: number; voice?: { name: string }; onend?: () => void; onerror?: () => void };

/** 가짜 speechSynthesis: 넘겨받은 문장을 모아 둔다 */
function fakeSpeech(voices: { name: string; lang: string }[]) {
  const spoken: U[] = [];
  const synth = {
    speaking: false,
    pending: false,
    getVoices: () => voices,
    cancel: vi.fn(),
    speak: (u: U) => void spoken.push(u),
  };
  class Utterance {
    text: string;
    pitch = 1;
    rate = 1;
    volume = 1;
    lang = "";
    voice?: { name: string };
    onend?: () => void;
    onerror?: () => void;
    constructor(t: string) {
      this.text = t;
    }
  }
  (globalThis as unknown as { window: unknown }).window = { speechSynthesis: synth, SpeechSynthesisUtterance: Utterance };
  (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = Utterance;
  return { spoken, synth };
}

describe("인물 목소리로 읽기", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    stopSpeaking();
    vi.useRealTimers();
    delete (globalThis as { window?: unknown }).window;
    delete (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;
  });

  it("문장마다 인물의 높낮이·빠르기·목소리로, 문장 사이를 쉬어 가며 읽는다", () => {
    const { spoken } = fakeSpeech([
      { name: "Microsoft SunHi Online", lang: "ko-KR" },
      { name: "Microsoft InJoon Online", lang: "ko-KR" },
    ]);
    let ended = false;
    expect(speak("멈추고, 보고, 건너자. 서두를 것 없단다.", "ko-KR", { onEnd: () => (ended = true) }, "nuri")).toBe(true);
    expect(spoken).toHaveLength(1);
    expect(spoken[0].voice?.name).toContain("InJoon");
    expect(spoken[0].rate).toBeLessThan(0.85);
    spoken[0].onend?.();
    // 쉬는 동안에도 "읽는 중"
    expect(isSpeaking()).toBe(true);
    expect(spoken).toHaveLength(1);
    vi.advanceTimersByTime(VOICES.nuri.gap + 200);
    expect(spoken).toHaveLength(2);
    expect(ended).toBe(false);
    spoken[1].onend?.();
    expect(ended).toBe(true);
  });

  it("인물마다 다른 목소리·높낮이가 넘어간다(할아버지·할머니·아이)", () => {
    const { spoken } = fakeSpeech([
      { name: "Microsoft SunHi Online", lang: "ko-KR" },
      { name: "Microsoft InJoon Online", lang: "ko-KR" },
    ]);
    speak("안녕.", "ko-KR", {}, "nuri");
    speak("안녕.", "ko-KR", {}, "bangah");
    speak("안녕.", "ko-KR", {}, "kkokkal");
    speak("안녕.", "ko-KR", {}, "pet");
    const [g, b, k, p] = spoken;
    expect(g.voice?.name).toContain("InJoon");
    expect(b.voice?.name).toContain("SunHi");
    expect(new Set(spoken.map((u) => `${u.pitch}/${u.rate}`)).size).toBe(4);
    expect(g.pitch).toBeLessThan(b.pitch);
    expect(k.rate).toBeGreaterThan(g.rate);
    expect(p.pitch).toBeGreaterThan(k.pitch);
  });

  it("다른 말을 시작하거나 멈추면 남은 문장은 버린다", () => {
    const { spoken } = fakeSpeech([{ name: "한국어", lang: "ko-KR" }]);
    speak("하나. 둘. 셋.", "ko-KR", {}, "tori");
    spoken[0].onend?.();
    stopSpeaking();
    vi.advanceTimersByTime(3000);
    expect(spoken).toHaveLength(1);
    expect(isSpeaking()).toBe(false);
  });

  it("onend가 오지 않는 기기에서도 다음 문장으로 넘어간다", () => {
    const { spoken } = fakeSpeech([{ name: "한국어", lang: "ko-KR" }]);
    speak("안녕. 반가워.", "ko-KR", {}, "popo");
    vi.advanceTimersByTime(10_000);
    expect(spoken).toHaveLength(2);
  });
});
