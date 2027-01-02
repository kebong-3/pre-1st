import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { duckBgm } from "@/lib/bgm";
import { playVoiceCue, voiceCueMs } from "@/lib/sfx";
import { isSpeaking, speak, stopSpeaking } from "@/lib/tts";
import { VOICES } from "@/lib/voices";

vi.mock("@/lib/bgm", async (orig) => ({ ...(await orig<typeof import("@/lib/bgm")>()), duckBgm: vi.fn() }));
vi.mock("@/lib/sfx", async (orig) => ({ ...(await orig<typeof import("@/lib/sfx")>()), playVoiceCue: vi.fn(() => false) }));

type U = { text: string; pitch: number; rate: number; volume: number; voice?: { name: string }; onstart?: () => void; onend?: () => void; onerror?: () => void };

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
    expect(spoken[0].rate).toBe(1);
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
    expect(new Set(spoken.map((u) => u.rate))).toEqual(new Set([1]));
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

  it("말하는 동안 음악을 줄이고, 끝나거나 멈추면 되돌린다", () => {
    const duck = vi.mocked(duckBgm);
    const { spoken, synth } = fakeSpeech([{ name: "한국어", lang: "ko-KR" }]);
    duck.mockClear();
    synth.speaking = true;
    speak("안녕.", "ko-KR", {}, "somi");
    expect(duck).toHaveBeenLastCalledWith(true);
    vi.advanceTimersByTime(1000);
    expect(duck).toHaveBeenLastCalledWith(true);
    synth.speaking = false;
    spoken[0].onend?.();
    vi.advanceTimersByTime(1000);
    expect(duck).toHaveBeenLastCalledWith(false);
    speak("다시 안녕.");
    expect(duck).toHaveBeenLastCalledWith(true);
    stopSpeaking();
    expect(duck).toHaveBeenLastCalledWith(false);
  });

  it("speaking이 계속 켜져 있다고 우기는 기기에서도 음악은 결국 돌아온다", () => {
    const duck = vi.mocked(duckBgm);
    const { synth } = fakeSpeech([{ name: "한국어", lang: "ko-KR" }]);
    synth.speaking = true;
    speak("안녕.", "ko-KR", {}, "tori");
    vi.advanceTimersByTime(20_000);
    expect(duck).toHaveBeenLastCalledWith(false);
  });

  it("첫 말은 바로(아이폰), 그다음부터는 첫마디 소리가 끝날 즈음 읽는다. 같은 인물이 이어 말하면 첫마디를 짧게", () => {
    const cue = vi.mocked(playVoiceCue);
    const { spoken } = fakeSpeech([{ name: "한국어", lang: "ko-KR" }]);
    cue.mockClear();
    cue.mockReturnValue(true);
    try {
      speak("안녕.", "ko-KR", {}, "dahae");
      expect(spoken).toHaveLength(1);
      expect(cue).toHaveBeenLastCalledWith("goblin", false);
      spoken[0].onstart?.();
      spoken[0].onend?.();
      speak("내가 해 줄게.", "ko-KR", {}, "dahae");
      expect(cue).toHaveBeenLastCalledWith("goblin", true);
      vi.advanceTimersByTime(voiceCueMs("goblin", true));
      expect(spoken).toHaveLength(2);
      speak("천천히 하렴.", "ko-KR", {}, "neuti");
      expect(cue).toHaveBeenLastCalledWith("sage", false);
      expect(spoken).toHaveLength(2);
      expect(isSpeaking()).toBe(true); // 기다리는 동안에도 "읽는 중"
      vi.advanceTimersByTime(voiceCueMs("sage"));
      expect(spoken).toHaveLength(3);
      // 기다리는 사이에 멈추면 읽지 않는다
      speak("있잖아!", "ko-KR", {}, "kongi");
      stopSpeaking();
      vi.advanceTimersByTime(3000);
      expect(spoken).toHaveLength(3);
    } finally {
      cue.mockReturnValue(false);
    }
  });
});
