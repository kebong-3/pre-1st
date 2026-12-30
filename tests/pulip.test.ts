import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { OFFLINE_ROUTES, serviceWorkerSource } from "@/lib/offline";
import { PULIP_VOICES, pulipCanRead, pulipParts, pulipText, pulipVoiceOf } from "@/lib/pulip-voices";
import { VOICES } from "@/lib/voices";

describe("풀잎 목소리", () => {
  it("모든 인물에게 목소리가 있고, 귀로 가릴 만큼 서로 다르다", () => {
    for (const who of Object.keys(VOICES)) expect(PULIP_VOICES, who).toHaveProperty(who);
    const all = Object.entries(PULIP_VOICES);
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) {
        const [an, a] = all[i];
        const [bn, b] = all[j];
        // 바탕이 같으면 높이(목 크기 포함)·억양·빠르기 가운데 뚜렷이 다른 게 있어야 한다
        const semis = Math.abs(a.pitch + 12 * Math.log2(a.size) - b.pitch - 12 * Math.log2(b.size));
        const far = semis / 1.5 + Math.abs(a.range - b.range) / 0.3 + Math.abs(a.speed - b.speed) / 0.12;
        expect(a.base !== b.base || far >= 1, `${an}·${bn}`).toBe(true);
      }
  });

  it("바탕 목소리 셋을 골고루 쓴다", () => {
    for (const base of ["pulip", "seori", "baram"]) expect(Object.values(PULIP_VOICES).filter((v) => v.base === base).length).toBeGreaterThanOrEqual(5);
  });

  it("문장마다 알아들을 만한 값만 넘기고, 기분에 따라 달라진다", () => {
    for (const who of Object.keys(PULIP_VOICES))
      for (const text of ["안녕? 반가워! 나는… 음, 천천히 말할게.", "으악! 큰일이야!", "속상해서 눈물이 났어."])
        for (const p of pulipParts(text, who)) {
          expect(p.speed).toBeGreaterThanOrEqual(0.6);
          expect(p.speed).toBeLessThanOrEqual(1.6);
          expect(Math.abs(p.pitch)).toBeLessThanOrEqual(7);
          expect(p.range).toBeGreaterThanOrEqual(0.5);
          expect(p.range).toBeLessThanOrEqual(1.7);
          expect(p.volume).toBeGreaterThanOrEqual(0.7);
        }
    expect(pulipParts("신난다!", "bori")[0].pitch).toBeGreaterThan(pulipParts("속상해!", "bori")[0].pitch);
    expect(pulipParts("하나. 둘.", "bori").at(-1)!.gapAfter).toBe(0);
    expect(pulipParts("🎉", "bori")).toEqual([]);
  });

  it("인물이 없는 말은 안내 목소리, 모르는 인물은 해설 목소리", () => {
    expect(pulipVoiceOf(undefined)).toBe(PULIP_VOICES.guide);
    expect(pulipVoiceOf("누구")).toBe(PULIP_VOICES.narrator);
  });

  it("글자를 소리 나는 대로 고쳐 읽는다", () => {
    expect(pulipText("ㄱ은 기역")).toBe("기역은 기역.");
    expect(pulipText("2부 4장 「배가 아파요」")).toBe("이부 사장 배가 아파요.");
    expect(pulipText("등굣길을 2~3번 함께 걸어요")).toBe("등굣길을 두세 번 함께 걸어요.");
    expect(pulipText("2~4주 차")).toBe("2에서 4주 차.");
    expect(pulipText("입학 3개월 전")).toBe("입학 삼 개월 전.");
    expect(pulipText("3칸 줄")).toBe("세 칸 줄.");
    expect(pulipText("3-2=1")).toBe("3 빼기 2는 1.");
    expect(pulipText("cat! 영어 소리")).toBe("캣! 영어 소리.");
    expect(pulipText("멋지다~")).toBe("멋지다.");
  });

  it("모르는 영어는 기기 목소리에 맡긴다", () => {
    expect(pulipCanRead("a [애] 소리로 시작하는 apple")).toBe(true);
    expect(pulipCanRead("elephant는 코끼리야")).toBe(false);
  });
});

describe("풀잎 목소리 파일", () => {
  it("필요한 파일과 출처 표시가 모두 있고, 너무 크지 않다", () => {
    for (const f of ["worker.mjs", "model.int8.onnx.gz.bin", "ort.wasm.gz.bin", "vendor/korean-g2p.js", "vendor/ort.wasm.min.mjs", "vendor/ort-wasm-simd-threaded.mjs", "LICENSE-PulipTTS.txt", "NOTICE-PulipTTS.txt", "CREDITS.md"])
      expect(existsSync(`public/tts/${f}`), f).toBe(true);
    const mb = ["model.int8.onnx.gz.bin", "ort.wasm.gz.bin"].reduce((n, f) => n + statSync(`public/tts/${f}`).size, 0) / 1e6;
    expect(mb).toBeLessThan(11);
  });

  it("바깥 사이트에서 아무것도 받지 않고, 인터넷이 끊겨도 일꾼이 돈다", () => {
    expect(readFileSync("public/tts/worker.mjs", "utf8")).not.toMatch(/https?:/);
    for (const r of OFFLINE_ROUTES.filter((x) => x.startsWith("/tts/"))) expect(existsSync(`public${r}`), r).toBe(true);
    expect(OFFLINE_ROUTES).toContain("/tts/worker.mjs");
    expect(serviceWorkerSource()).toContain('.endsWith(".bin")');
  });
});
