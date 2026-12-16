import { describe, expect, it } from "vitest";
import { LOW_FPS, LOW_SECONDS, meterSecond, startMeter, WARMUP_SECONDS, type QualityMeter } from "@/lib/quality";

const feed = (m: QualityMeter, fps: (number | null)[]) => fps.reduce((a, f) => meterSecond(a, f), m);

describe("품질 자동 조절", () => {
  it("불러오는 처음 몇 초는 느려도 세지 않는다", () => {
    const m = feed(startMeter(0), Array(WARMUP_SECONDS).fill(5));
    expect(m.level).toBe(0);
    expect(m.lowRun).toBe(0);
  });

  it("연속으로 느리면 한 단계씩 내리고, 2단계에서 멈춘다", () => {
    const warm = Array(WARMUP_SECONDS).fill(60);
    const low = Array(LOW_SECONDS).fill(LOW_FPS - 10);
    let m = feed(startMeter(0), [...warm, ...low]);
    expect(m.level).toBe(1);
    m = feed(m, [...warm, ...low]);
    expect(m.level).toBe(2);
    m = feed(m, [...warm, ...low, ...low]);
    expect(m.level).toBe(2);
  });

  it("잠깐 느린 건 괜찮다(사이에 빠른 초가 있으면 처음부터)", () => {
    const warm = Array(WARMUP_SECONDS).fill(60);
    const m = feed(startMeter(0), [...warm, 20, 20, 60, 20, 20, 60]);
    expect(m.level).toBe(0);
  });

  it("화면이 숨었던 초는 세지 않는다", () => {
    const warm = Array(WARMUP_SECONDS).fill(60);
    const m = feed(startMeter(0), [...warm, 20, 20, null, 20]);
    expect(m.level).toBe(0);
  });

  it("빠른 기기는 그대로", () => {
    expect(feed(startMeter(0), Array(30).fill(58)).level).toBe(0);
  });
});
