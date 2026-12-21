import { describe, expect, it } from "vitest";
import {
  ARRIVE_MIN_WALK,
  createStepClock,
  PITCH_SPREAD,
  pitchVariation,
  STEP_GAP_MS,
  surfaceAt,
  XYLO_HZ,
  xyloHz,
  type Sfx,
} from "@/lib/sfx";
import { BEACH_Z, FOUNTAIN, PIER, RIVER } from "@/lib/village";

const COMMON: Sfx[] = ["step", "arrive", "kick", "goal", "cheer", "whistle", "xylo", "swing", "slide", "bounce", "bell", "squeak", "bubble", "rustle", "click", "shelf", "chalk", "knock", "clap", "pour", "zip"];

describe("효과음 순수 함수", () => {
  it("실로폰은 도레미파솔라시도, 높아지기만 하고 넘치면 돌아간다", () => {
    expect(XYLO_HZ).toHaveLength(8);
    for (let i = 1; i < 8; i++) expect(XYLO_HZ[i]).toBeGreaterThan(XYLO_HZ[i - 1]);
    expect(xyloHz(7) / xyloHz(0)).toBeCloseTo(2, 2); // 높은 도 = 한 옥타브 위
    expect(xyloHz(4) / xyloHz(0)).toBeCloseTo(1.5, 2); // 솔 = 완전5도
    expect(xyloHz(8)).toBe(xyloHz(0));
    expect(xyloHz(-1)).toBe(xyloHz(7));
    expect(xyloHz(Number.NaN)).toBe(xyloHz(0));
  });

  it("모든 공용 이름에 음높이 변주 폭이 있고, 음계 소리는 흔들지 않는다", () => {
    for (const k of COMMON) expect(PITCH_SPREAD[k]).toBeDefined();
    for (const k of ["xylo", "piano", "song", "goal"] as Sfx[]) expect(PITCH_SPREAD[k]).toBe(0);
    for (const s of Object.values(PITCH_SPREAD)) expect(s).toBeLessThanOrEqual(0.12);
  });

  it("연달아 내면 음높이가 범위 안에서 조금씩 달라진다", () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const vals = Array.from({ length: 50 }, () => pitchVariation("step", rand));
    for (const v of vals) {
      expect(v).toBeGreaterThanOrEqual(1 - PITCH_SPREAD.step);
      expect(v).toBeLessThanOrEqual(1 + PITCH_SPREAD.step);
    }
    expect(new Set(vals.map((v) => v.toFixed(3))).size).toBeGreaterThan(10);
    expect(pitchVariation("xylo", rand)).toBe(1);
    expect(pitchVariation("step", () => 0)).toBeCloseTo(1 - PITCH_SPREAD.step);
    expect(pitchVariation("step", () => 1)).toBeCloseTo(1 + PITCH_SPREAD.step);
  });

  it("바닥 종류: 부두·다리는 나무, 바닷가는 모래, 광장은 돌길, 겨울엔 눈", () => {
    expect(surfaceAt((PIER.x0 + PIER.x1) / 2, PIER.z0 + 1, false)).toBe("wood");
    expect(surfaceAt(0, (RIVER.z0 + RIVER.z1) / 2, false)).toBe("wood");
    expect(surfaceAt(-30, BEACH_Z + 2, false)).toBe("sand");
    expect(surfaceAt(FOUNTAIN.pos[0] + 3, FOUNTAIN.pos[1], false)).toBe("path");
    expect(surfaceAt(FOUNTAIN.pos[0] + 3, FOUNTAIN.pos[1], true)).toBe("snow");
    expect(surfaceAt((PIER.x0 + PIER.x1) / 2, PIER.z0 + 1, true)).toBe("wood");
  });
});

describe("발소리 박자", () => {
  /** 60fps로 ms 동안 걸었을 때 발소리 횟수 */
  function walk(clock: ReturnType<typeof createStepClock>, from: number, ms: number) {
    let n = 0;
    for (let t = from; t < from + ms; t += 1000 / 60) if (clock.update(true, 5.6 / 60, t)) n++;
    return n;
  }

  it("1초에 2~3번 정도로 너무 자주 나지 않는다", () => {
    const clock = createStepClock(() => 0.5);
    const n = walk(clock, 0, 10_000);
    expect(n / 10).toBeGreaterThanOrEqual(1.5);
    expect(n / 10).toBeLessThanOrEqual(2.6);
    expect(STEP_GAP_MS).toBeGreaterThanOrEqual(380);
  });

  it("멈춰 있으면 발소리가 없고, 걷기 시작 직후(톡 소리와 겹칠 때)에는 잠깐 기다린다", () => {
    const clock = createStepClock(() => 0.5);
    for (let t = 0; t < 2000; t += 16) expect(clock.update(false, 0, t)).toBe(false);
    expect(clock.update(true, 0.1, 2000)).toBe(false);
    expect(clock.update(true, 0.1, 2100)).toBe(false);
    expect(clock.update(true, 0.1, 2160)).toBe(true);
  });

  it("간격이 조금씩 흔들린다(기계처럼 똑같지 않게)", () => {
    let i = 0;
    const seq = [0, 1, 0.2, 0.9, 0.5];
    const clock = createStepClock(() => seq[i++ % seq.length]);
    const times: number[] = [];
    for (let t = 0; t < 5000; t += 4) if (clock.update(true, 0.02, t)) times.push(t);
    const gaps = times.slice(2).map((t, k) => t - times[k + 1]);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(40);
  });

  it("도착 소리는 충분히 걸어 왔을 때 한 번만", () => {
    const clock = createStepClock(() => 0.5);
    walk(clock, 0, 200); // 약 1칸
    expect(clock.arrive(300)).toBe(false);
    walk(clock, 1000, 2000); // 약 11칸
    expect(ARRIVE_MIN_WALK).toBeGreaterThan(1);
    expect(clock.arrive(3100)).toBe(true);
    expect(clock.arrive(3200)).toBe(false); // 이미 냈음
  });
});

describe("만든 소리 실제로 내 보기(가짜 오디오 장치)", () => {
  it("모든 이름·첫마디 소리가 오류 없이 나고, 값이 모두 올바르며 음량이 크지 않다", async () => {
    const bad: string[] = [];
    let peak = 0;
    const param = (name: string) => ({
      value: 0,
      setValueAtTime(v: number) {
        if (!Number.isFinite(v)) bad.push(`${name} set ${v}`);
        if (name === "gain") peak = Math.max(peak, v);
      },
      linearRampToValueAtTime(v: number) {
        if (!Number.isFinite(v)) bad.push(`${name} lin ${v}`);
        if (name === "gain") peak = Math.max(peak, v);
      },
      exponentialRampToValueAtTime(v: number) {
        if (!(v > 0) || !Number.isFinite(v)) bad.push(`${name} exp ${v}`);
      },
    });
    const node = () => ({ connect: (n: unknown) => n });
    class FakeCtx {
      state = "running";
      currentTime = 1;
      sampleRate = 8000;
      destination = node();
      resume() {}
      createGain() { return { ...node(), gain: param("gain") }; }
      createOscillator() { return { ...node(), type: "sine", frequency: param("freq"), start() {}, stop() {} }; }
      createBiquadFilter() { return { ...node(), type: "lowpass", frequency: param("filter"), Q: param("q") }; }
      createBufferSource() { return { ...node(), buffer: null, playbackRate: param("rate"), start() {} }; }
      createBuffer(_c: number, len: number) { return { getChannelData: () => new Float32Array(len) }; }
      createDynamicsCompressor() { return { ...node(), threshold: param("c"), knee: param("c"), ratio: param("c"), attack: param("c"), release: param("c") }; }
      decodeAudioData() { return Promise.reject(new Error("x")); }
    }
    const g = globalThis as unknown as { window?: unknown; fetch?: unknown };
    const oldFetch = g.fetch;
    g.fetch = undefined;
    g.window = { AudioContext: FakeCtx };
    try {
      const { playSfx, playVoiceCue, walkSfx } = await import("@/lib/sfx");
      const all = Object.keys(PITCH_SPREAD) as Sfx[];
      for (const k of all) for (const n of [0, 3, 7]) expect(playSfx(k, n), k).toBe(true);
      for (const cue of ["teacher", "chirp", "hop", "ahem", "purr", "bell", "pop", "growl", "warmhum", "peep", "bubble", "jingle", "giggle"] as const)
        expect(playVoiceCue(cue), cue).toBe(true);
      expect(playVoiceCue("none")).toBe(false);
      for (let t = 0; t < 60; t++) walkSfx(true, 0.1, [0, 0], t % 2 === 0);
      expect(bad).toEqual([]);
      expect(peak).toBeGreaterThan(0);
      expect(peak).toBeLessThanOrEqual(0.35); // 한 조각도 크지 않게(마스터·압축기 앞)
    } finally {
      delete g.window;
      g.fetch = oldFetch;
    }
  });
});
