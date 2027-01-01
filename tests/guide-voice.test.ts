import { afterEach, describe, expect, it, vi } from "vitest";
import { guideId, guideOf, GUIDES, PACES, setGuide, setPace } from "@/lib/guide-voice";
import { PULIP_VOICES, pulipParts, pulipVoiceOf } from "@/lib/pulip-voices";

const box = new Map<string, string>();
vi.stubGlobal("window", { localStorage: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) } });

afterEach(() => {
  setGuide("clear");
  setPace("normal");
  box.clear();
});

describe("안내 목소리 고르기", () => {
  it("셋이 서로 다르고, 모르는 값이면 처음 목소리로 돌아간다", () => {
    expect(new Set(GUIDES.map((g) => JSON.stringify(g.voice))).size).toBe(3);
    expect(new Set(GUIDES.map((g) => g.voice.base)).size).toBe(3);
    expect(guideOf("엉뚱한 값").id).toBe("clear");
    expect(pulipVoiceOf(undefined)).toBe(PULIP_VOICES.guide);
  });
  it("고르면 안내하는 말만 바뀌고 인물 목소리는 그대로다", () => {
    const bori = pulipParts("안녕?", "bori");
    setGuide("cozy");
    expect(guideId()).toBe("cozy");
    expect(box.get("voice-guide")).toBe("cozy");
    expect(pulipVoiceOf(undefined)).toBe(guideOf("cozy").voice);
    expect(pulipParts("안녕?", "bori")).toEqual(bori);
  });
  it("빠르기는 모두에게, 알아들을 만한 만큼만 바뀐다", () => {
    const speeds = PACES.map((p) => {
      setPace(p.id);
      return pulipParts("천천히 말할게.", "bori")[0].speed;
    });
    expect(speeds[0]).toBeLessThan(speeds[1]);
    expect(speeds[1]).toBeLessThan(speeds[2]);
    for (const p of PACES) {
      setPace(p.id);
      for (const who of Object.keys(PULIP_VOICES))
        for (const q of pulipParts("여기 봐! 천천히 말할게.", who)) {
          expect(q.speed).toBeGreaterThanOrEqual(0.6);
          expect(q.speed).toBeLessThanOrEqual(1.6);
        }
    }
  });
});
