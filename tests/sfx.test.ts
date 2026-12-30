import { describe, expect, it } from "vitest";
import { BABBLE_NAMES, babbleSec, renderBabble } from "@/lib/babble";
import { FOLEY_NAMES, FOLEY_SR, LOUDNESS, loudnessOf, renderFoley, type FoleyName } from "@/lib/foley";
import {
  ARRIVE_MIN_WALK,
  createStepClock,
  PITCH_SPREAD,
  pitchVariation,
  softCeiling,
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
      for (const cue of BABBLE_NAMES) for (const brief of [false, true]) expect(playVoiceCue(cue, brief), cue).toBe(true);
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

/** 소리의 생김새: 낮은 데서 높은 데까지 여덟 칸의 기운 + 시간에 따른 크기 여덟 칸 */
function shape(x: Float32Array, sr: number): number[] {
  const bands = [150, 300, 500, 800, 1300, 2100, 3400, 5500].map((f) => {
    // 두 번 거른 띠 통과 필터의 기운
    const w = (2 * Math.PI * f) / sr;
    const r = 1 - w / 6;
    let a = 0;
    let b = 0;
    let e = 0;
    for (const v of x) {
      const y = v * (1 - r) + 2 * r * Math.cos(w) * a - r * r * b;
      b = a;
      a = y;
      e += y * y;
    }
    return e;
  });
  const sum = bands.reduce((n, v) => n + v, 0);
  const cut = Math.ceil(x.length / 8);
  const time = Array.from({ length: 8 }, (_, i) => Math.sqrt(x.slice(i * cut, (i + 1) * cut).reduce((n, v) => n + v * v, 0)));
  const all = Math.hypot(...time);
  return [...bands.map((e) => Math.log10(e / sum + 1e-3)), ...time.map((t) => (2 * t) / all), Math.log2(x.length / sr)];
}
const far = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));

const HANDS: FoleyName[] = ["peel", "squirt", "crunch", "slurp", "snip", "scribble", "sharpen", "wipe", "flush", "fire", "burp", "magic", "tray", "gulp", "toot"];

describe("소리 공장", () => {
  it("모든 소리가 정한 크기로 나고, 튀거나 뚝 끊기지 않는다", () => {
    for (const name of FOLEY_NAMES)
      for (const v of [0, 1]) {
        const x = renderFoley(name, v);
        let peak = 0;
        for (const s of x) peak = Math.max(peak, Number.isFinite(s) ? Math.abs(s) : 99);
        expect(peak, name).toBeLessThan(0.75);
        expect(Math.abs(loudnessOf(x, FOLEY_SR) - LOUDNESS[name]), name).toBeLessThan(1);
        expect(x[0], name).toBeCloseTo(0, 5);
        expect(x[x.length - 1], name).toBeCloseTo(0, 5);
      }
  });

  it("손놀이 소리 열넷은 서로 확실히 다르고, 되풀이하면 결이 조금씩 달라진다", () => {
    const s = HANDS.map((n) => shape(renderFoley(n, 0), FOLEY_SR));
    for (let i = 0; i < HANDS.length; i++) for (let j = i + 1; j < HANDS.length; j++) expect(far(s[i], s[j]), `${HANDS[i]}·${HANDS[j]}`).toBeGreaterThan(0.7);
    for (const n of HANDS) {
      const a = renderFoley(n, 0);
      const b = renderFoley(n, 1);
      expect(a.some((v, i) => Math.abs(v - b[i]) > 0.005), n).toBe(true);
    }
  });

  it("자주 나는 소리일수록 작다: 발소리 < 톡 < 칭찬 < 팡파르", () => {
    for (const s of ["step0", "step1", "step2", "step3", "step4"] as const) expect(LOUDNESS[s]).toBeLessThan(LOUDNESS.tick);
    expect(LOUDNESS.pop).toBeLessThan(LOUDNESS.ding);
    expect(LOUDNESS.ding).toBeLessThan(LOUDNESS.fanfare);
  });

  it("둥근 천장: 아무리 겹쳐도 0.9를 넘지 않고, 작은 소리는 그대로", () => {
    const k = softCeiling();
    expect(Math.max(...k)).toBeLessThan(0.9);
    expect(k[512]).toBeCloseTo(0);
    expect(k[640]).toBeCloseTo(0.25, 3);
    for (let i = 1; i < k.length; i++) expect(k[i]).toBeGreaterThan(k[i - 1]);
  });
});

describe("말소리 흉내", () => {
  /** 되풀이 주기로 목 높이(Hz)를 잰다 */
  function f0(x: Float32Array): number {
    const got: number[] = [];
    for (let at = 0; at + 1400 < x.length; at += 400) {
      const a = x.slice(at, at + 700);
      const p = a.reduce((n, v) => n + v * v, 0);
      if (p < 0.02) continue;
      const c: number[] = [];
      for (let lag = 24; lag < 400; lag++) {
        let s = 0;
        let q = 0;
        for (let i = 0; i < 700; i++) {
          const y = x[at + i + lag] ?? 0;
          s += a[i] * y;
          q += y * y;
        }
        c.push(s / Math.sqrt(p * q + 1e-9));
      }
      const top = Math.max(...c);
      let k = c.findIndex((v) => v > top * 0.93);
      while (k + 1 < c.length && c[k + 1] > c[k]) k++;
      if (top > 0.6) got.push(FOLEY_SR / (k + 24));
    }
    got.sort((a, b) => a - b);
    return got[Math.floor(got.length / 2)] ?? 0;
  }

  it("첫마디는 1초 안에 끝나고, 짧게 하면 더 짧다", () => {
    for (const c of BABBLE_NAMES) {
      expect(babbleSec(c), c).toBeLessThanOrEqual(0.8);
      expect(babbleSec(c, true), c).toBeLessThanOrEqual(babbleSec(c));
      for (const v of renderBabble(c, 0)) expect(Number.isFinite(v) && Math.abs(v) < 0.75).toBe(true);
    }
  });

  it("어른 남자·할머니·어른 여자·아이·아기 동물 차례로 목이 높아진다(실제로 그려서 잰 높이)", () => {
    const f = (c: (typeof BABBLE_NAMES)[number]) => f0(renderBabble(c, 0));
    const men = [f("teacher"), f("haha"), f("goblin"), f("ahem")];
    const grandmas = [f("sage"), f("warmhum")];
    const women = [f("nurse"), f("purr")];
    const kids = [f("patter"), f("giggle"), f("pop")];
    expect(Math.max(...men)).toBeLessThan(Math.min(...grandmas));
    expect(Math.max(...grandmas)).toBeLessThan(Math.min(...women));
    expect(Math.max(...women)).toBeLessThan(Math.min(...kids));
    expect(Math.max(...kids)).toBeLessThan(f("peep"));
  });
});
