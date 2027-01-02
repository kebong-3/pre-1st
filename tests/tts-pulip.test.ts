import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as pulip from "@/lib/pulip";
import { hasRecorded } from "@/lib/recorded";
import { isSpeaking, speak, stopSpeaking } from "@/lib/tts";

vi.mock("@/lib/bgm", async (orig) => ({ ...(await orig<typeof import("@/lib/bgm")>()), duckBgm: vi.fn() }));
vi.mock("@/lib/pulip", () => ({ pulipReady: vi.fn(() => true), pulipSoon: vi.fn(() => false), pulipBusy: vi.fn(() => false), pulipStop: vi.fn(), pulipPrepare: vi.fn(), voiceLevel: vi.fn(() => 0), pulipSay: vi.fn(() => true) }));

vi.mock("@/lib/recorded", () => ({ hasRecorded: vi.fn(() => false), recordedClip: vi.fn(async () => null), loadRecorded: vi.fn() }));

const spoken: string[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  spoken.length = 0;
  class Utterance {
    onend?: () => void;
    constructor(public text: string) {}
  }
  const synth = { speaking: false, pending: false, getVoices: () => [{ name: "Yuna", lang: "ko-KR" }], cancel: vi.fn(), speak: (u: Utterance) => void spoken.push(u.text) };
  vi.stubGlobal("window", { speechSynthesis: synth, SpeechSynthesisUtterance: Utterance });
  vi.stubGlobal("SpeechSynthesisUtterance", Utterance);
  vi.mocked(pulip.pulipReady).mockReturnValue(true);
  vi.mocked(pulip.pulipSoon).mockReturnValue(false);
  vi.mocked(pulip.pulipSay).mockReset().mockReturnValue(true);
});
afterEach(() => {
  stopSpeaking();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("풀잎 목소리와 기기 목소리", () => {
  it("준비됐으면 한국어는 풀잎이, 영어와 모르는 영어 낱말은 기기가 읽는다", () => {
    expect(speak("안녕!", "ko-KR", {}, "bori")).toBe(true);
    expect(vi.mocked(pulip.pulipSay).mock.calls[0].slice(0, 2)).toEqual(["안녕!", "bori"]);
    expect(spoken).toEqual([]);
    speak("cat", "en-US");
    speak("elephant는 코끼리야");
    expect(pulip.pulipSay).toHaveBeenCalledTimes(1);
    expect(spoken).toEqual(["cat", "elephant는 코끼리야"]);
  });

  it("녹음해 둔 대사는 녹음이 먼저, 못 받으면 풀잎이 바로 이어 읽는다", () => {
    vi.mocked(hasRecorded).mockReturnValue(true);
    vi.mocked(pulip.pulipReady).mockReturnValue(true);
    speak("깡총!", "ko-KR", {}, "tori");
    const first = vi.mocked(pulip.pulipSay).mock.calls[0];
    expect(first[2].clip).toBeTypeOf("function");
    first[2].onFail!();
    const second = vi.mocked(pulip.pulipSay).mock.calls[1];
    expect(second.slice(0, 2)).toEqual(["깡총!", "tori"]);
    expect(second[2].clip).toBeUndefined();
    vi.mocked(hasRecorded).mockReturnValue(false);
  });

  it("준비 전에는 기기가 읽는다", () => {
    vi.mocked(pulip.pulipReady).mockReturnValue(false);
    speak("안녕!");
    expect(spoken).toEqual(["안녕!"]);
  });

  it("담아 둔 목소리를 펴는 중이면 잠깐 기다렸다가, 너무 늦으면 기기가 읽는다", () => {
    vi.mocked(pulip.pulipReady).mockReturnValue(false);
    vi.mocked(pulip.pulipSoon).mockReturnValue(true);
    speak("하나!");
    expect(isSpeaking()).toBe(true);
    vi.mocked(pulip.pulipReady).mockReturnValue(true);
    vi.mocked(pulip.pulipSoon).mockReturnValue(false);
    vi.advanceTimersByTime(200);
    expect(pulip.pulipSay).toHaveBeenCalledTimes(1);
    vi.mocked(pulip.pulipReady).mockReturnValue(false);
    vi.mocked(pulip.pulipSoon).mockReturnValue(true);
    speak("둘!");
    vi.advanceTimersByTime(4000);
    expect(spoken).toEqual(["둘!"]);
  });

  it("기다리는 동안 멈추면 아무 말도 하지 않는다", () => {
    vi.mocked(pulip.pulipReady).mockReturnValue(false);
    vi.mocked(pulip.pulipSoon).mockReturnValue(true);
    speak("하나!");
    stopSpeaking();
    vi.advanceTimersByTime(5000);
    expect(spoken).toEqual([]);
    expect(pulip.pulipSay).not.toHaveBeenCalled();
  });

  it("풀잎이 소리를 못 내면 기기가 이어 읽는다", () => {
    vi.mocked(pulip.pulipSay).mockImplementation((_t, _w, h) => {
      h.onFail?.();
      return true;
    });
    speak("안녕!");
    expect(spoken).toEqual(["안녕!"]);
  });
});
