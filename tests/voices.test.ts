import { describe, expect, it } from "vitest";
import { CHARACTERS } from "@/lib/cast";
import { chooseVoice, splitSentences, voiceOf, voiceParts, VOICES } from "@/lib/voices";

describe("인물별 목소리", () => {
  it("모든 등장인물에게 목소리가 있고, 서로 높낮이·빠르기가 다르다", () => {
    const ids = Object.keys(CHARACTERS) as (keyof typeof CHARACTERS)[];
    for (const id of ids) expect(VOICES[id]).toBeDefined();
    const sigs = new Set(ids.map((id) => `${VOICES[id].pitch}/${VOICES[id].rate}`));
    expect(sigs.size).toBe(ids.length);
    for (const v of Object.values(VOICES)) {
      expect(v.pitch).toBeGreaterThan(0);
      expect(v.pitch).toBeLessThanOrEqual(2);
      expect(v.rate).toBeGreaterThanOrEqual(0.5);
    }
  });

  it("모르는 인물은 이야기꾼 목소리", () => {
    expect(voiceOf("note")).toBe(VOICES.narrator);
    expect(voiceOf(undefined)).toBe(VOICES.narrator);
  });

  it("문장으로 나누고, 말투 리듬대로 높낮이가 바뀐다", () => {
    expect(splitSentences("삐… 삐약. 아, 안녕…")).toEqual(["삐…", "삐약.", "아, 안녕…"]);
    const tori = voiceParts("깡총! 나는 토리야. 같이 가자!", "tori");
    expect(tori).toHaveLength(3);
    expect(tori[0].pitch).not.toBe(tori[1].pitch);
    const nabi = voiceParts("어서 와. 맛있게 먹어~", "nabi");
    expect(nabi[1].pitch).toBeGreaterThan(nabi[0].pitch);
    for (const p of [...tori, ...nabi, ...voiceParts("멈추고, 보고, 손 들고, 걷기! 서두를 것 없단다.", "nuri")]) {
      expect(p.pitch).toBeLessThanOrEqual(2);
      expect(p.rate).toBeGreaterThanOrEqual(0.5);
    }
  });

  it("기기 목소리 중 인물에게 어울리는 것을 고르고, 여러 개면 나눠 쓴다", () => {
    const voices = [
      { name: "Microsoft SunHi Online - Korean", lang: "ko-KR" },
      { name: "Microsoft InJoon Online - Korean", lang: "ko-KR" },
      { name: "Yuna", lang: "ko-KR" },
      { name: "Samantha", lang: "en-US" },
    ];
    expect(chooseVoice(voices, "nuri")?.name).toContain("InJoon");
    expect(chooseVoice(voices, "popo")?.name).toBe("Yuna");
    expect(chooseVoice(voices, "tori")?.name).toContain("SunHi");
    expect(chooseVoice([{ name: "Samantha", lang: "en-US" }], "tori")).toBeUndefined();
    expect(chooseVoice([{ name: "한국어", lang: "ko_KR" }], "hotteok")?.name).toBe("한국어");
  });
});
