import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Msg = { type: string; id: number; turn: number; text: string };
let worker: { onmessage?: (e: { data: unknown }) => void; onerror?: () => void; terminated: boolean };
let sent: Msg[] = [];
let started = 0;
let ctxState = "running";

vi.mock("@/lib/sfx", () => {
  const node = () => ({ connect: (n: unknown) => n, gain: { value: 1, setTargetAtTime() {} }, fftSize: 0 });
  const ctx = {
    get state() {
      return ctxState;
    },
    currentTime: 0,
    destination: {},
    createAnalyser: node,
    createGain: node,
    createBuffer: (_c: number, n: number, rate: number) => ({ duration: n / rate, copyToChannel() {} }),
    createBufferSource: () => ({ ...node(), playbackRate: { value: 1 }, start: () => void started++, stop() {}, onended: null }),
  };
  return { soundContext: () => ctx };
});

const pcm = (id: number, ms = 50, sec = 1) => worker.onmessage!({ data: { type: "pcm", id, pcm: new Float32Array(24000 * sec), rate: 24000, ms } });
const says = () => sent.filter((m) => m.type === "say");

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  sent = [];
  started = 0;
  ctxState = "running";
  vi.stubGlobal("window", { localStorage: { getItem: () => null, setItem() {}, removeItem() {} } });
  vi.stubGlobal("DecompressionStream", class {});
  vi.stubGlobal(
    "Worker",
    class {
      terminated = false;
      constructor() {
        worker = this as never;
      }
      postMessage(m: Msg) {
        sent.push(m);
      }
      terminate() {
        this.terminated = true;
      }
    },
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const ready = async () => {
  const p = await import("@/lib/pulip");
  p.startPulip();
  worker.onmessage!({ data: { type: "ready" } });
  return p;
};

describe("풀잎 목소리 틀기", () => {
  it("문장마다 만들어지는 대로 틀고, 다 읽으면 끝났다고 알린다", async () => {
    const p = await ready();
    const onEnd = vi.fn();
    expect(p.pulipSay("하나. 둘.", "bori", { onEnd })).toBe(true);
    expect(says()).toHaveLength(2);
    pcm(says()[1].id);
    expect(started).toBe(0); // 둘째가 먼저 와도 첫째를 기다린다
    pcm(says()[0].id);
    expect(started).toBe(2);
    expect(p.pulipBusy()).toBe(true);
    vi.advanceTimersByTime(6000);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(p.pulipBusy()).toBe(false);
  });

  it("다음 대사를 미리 만들어 두면 지금 말을 멈춰도 남아서 바로 나온다", async () => {
    const p = await ready();
    p.pulipSay("하나.", "bori", {});
    p.pulipPrepare("다음 말.", "popo");
    const [, next] = says();
    p.pulipStop();
    // 아직 만드는 중에 말하면 새로 부탁하지 않고 기다린다
    p.pulipSay("다음 말.", "popo", {});
    expect(says()).toHaveLength(2);
    pcm(next.id);
    expect(started).toBe(1);
    // 다시 듣기는 만들지 않고 바로
    p.pulipSay("다음 말.", "popo", {});
    expect(says()).toHaveLength(2);
    expect(started).toBe(2);
  });

  it("멈춘 말은 늦게 만들어져도 틀지 않는다", async () => {
    const p = await ready();
    const onEnd = vi.fn();
    p.pulipSay("하나.", "bori", { onEnd });
    p.pulipStop();
    pcm(says()[0].id);
    vi.advanceTimersByTime(9000);
    expect(started).toBe(0);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("첫 문장이 너무 늦거나 소리판이 잠겨 있으면 못 한다고 알린다", async () => {
    const p = await ready();
    const onFail = vi.fn();
    p.pulipSay("하나.", "bori", { onFail });
    vi.advanceTimersByTime(4000);
    expect(onFail).toHaveBeenCalledTimes(1);
    ctxState = "suspended";
    p.pulipSay("둘.", "bori", { onFail });
    vi.advanceTimersByTime(300);
    expect(onFail).toHaveBeenCalledTimes(2);
    expect(p.pulipBusy()).toBe(false);
  });

  it("말하는 것보다 만드는 게 계속 느린 기기에서는 그만둔다", async () => {
    const p = await ready();
    for (const t of ["하나.", "둘.", "셋."]) {
      p.pulipSay(t, "bori", {});
      pcm(says().at(-1)!.id, 3000);
    }
    expect(p.pulipState()).toBe("failed");
    expect(worker.terminated).toBe(true);
    expect(p.pulipSay("넷.", "bori", {})).toBe(false);
  });
});
