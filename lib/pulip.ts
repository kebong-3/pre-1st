/**
 * 풀잎TTS(PulipTTS, Apache-2.0) 목소리를 이 기기 안에서 만들어 들려준다.
 * - 목소리 파일(약 9.6MB)은 우리 사이트에서 한 번만 받아 기기에 담아 둔다. 읽는 글은 기기 밖으로 나가지 않는다.
 * - 만드는 일은 일꾼(public/tts/worker.mjs)이 따로 하므로 화면이 끊기지 않는다.
 * - 준비 전·못 쓰는 기기·너무 느린 기기에서는 lib/tts.ts가 기기 목소리로 대신 읽는다.
 */
import { pulipParts, type PulipPart } from "./pulip-voices";
import { soundContext } from "./sfx";

export type PulipState = "off" | "loading" | "soon" | "ready" | "failed";
export type Pcm = { pcm: Float32Array<ArrayBuffer>; rate: number };

const CHOICE_KEY = "voice-engine";
/** 첫 문장이 이만큼 안 나오면 기기 목소리로 넘어간다 */
const FIRST_MS = 3500;
/** 만드는 시간이 말하는 시간보다 길면 느린 기기로 친다(연달아 이만큼) */
const SLOW_TIMES = 3;
/** 만들어 둔 문장을 이만큼(소리 길이 초) 들고 있는다: 다시 듣기가 바로 나온다 */
const KEEP_SEC = 150;

let state: PulipState = "off";
let worker: Worker | null = null;
const listeners = new Set<() => void>();

function setState(next: PulipState) {
  if (state === next) return;
  state = next;
  listeners.forEach((f) => f());
}
export function subscribePulip(cb: () => void): () => void {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}
export const pulipState = (): PulipState => state;

/** 보호자가 고른 목소리: 풀잎(기본) / 기기 */
export function voiceChoice(): "pulip" | "device" {
  try {
    return window.localStorage.getItem(CHOICE_KEY) === "device" ? "device" : "pulip";
  } catch {
    return "pulip";
  }
}
export function setVoiceChoice(choice: "pulip" | "device") {
  try {
    if (choice === "device") window.localStorage.setItem(CHOICE_KEY, "device");
    else window.localStorage.removeItem(CHOICE_KEY);
  } catch {
    // 저장이 막혀도 이번에는 바뀐다
  }
  if (choice === "device") {
    pulipStop();
    shutDown("off");
  } else {
    // 앞서 못 썼더라도 한 번 더 해 본다
    if (state === "failed") state = "off";
    slow = 0;
    startPulip();
  }
  listeners.forEach((f) => f());
}

export const pulipReady = (): boolean => state === "ready";
/** 지난번에 받아 둔 목소리를 펴는 중(금방 준비된다) */
export const pulipSoon = (): boolean => state === "soon";

/** stay: 미리 만드는 다음 대사. 지금 말을 멈춰도 버리지 않는다 */
type Ask = { done: ((p: Pcm | null) => void)[]; key: string; stay: boolean };
const settle = (a: Ask | undefined, p: Pcm | null) => a?.done.forEach((f) => f(p));
const asks = new Map<number, Ask>();
let askNo = 0;
let slow = 0;

const kept = new Map<string, Pcm>();
let keptSec = 0;
function keep(key: string, p: Pcm) {
  if (kept.has(key)) return;
  kept.set(key, p);
  keptSec += p.pcm.length / p.rate;
  for (const [k, old] of kept) {
    if (keptSec <= KEEP_SEC || k === key) break;
    kept.delete(k);
    keptSec -= old.pcm.length / old.rate;
  }
}

function shutDown(next: PulipState) {
  worker?.terminate();
  worker = null;
  const left = [...asks.values()];
  asks.clear();
  left.forEach((a) => settle(a, null));
  setState(next);
}

/** 목소리를 준비한다(여러 번 불러도 한 번만) */
export function startPulip(auto = false): void {
  if (worker || state === "failed" || typeof window === "undefined" || typeof Worker !== "function") return;
  if (typeof DecompressionStream !== "function" || typeof WebAssembly !== "object" || voiceChoice() === "device") return;
  // 메모리가 아주 작은 기기는 마을을 그리는 데 양보한다
  if (((navigator as { deviceMemory?: number }).deviceMemory ?? 8) < 2) return;
  // 데이터 아끼기를 켜 둔 기기에서는 보호자가 고를 때만 받는다
  if (auto && (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  try {
    worker = new Worker("/tts/worker.mjs", { type: "module" });
  } catch {
    setState("failed");
    return;
  }
  setState("loading");
  worker.onerror = () => shutDown("failed");
  worker.onmessage = ({ data: m }: MessageEvent) => {
    if (m.type === "soon") {
      if (state === "loading") setState("soon");
    } else if (m.type === "ready") setState("ready");
    else if (m.type === "error") shutDown("failed");
    else if (m.type === "pcm" || m.type === "fail") {
      const a = asks.get(m.id);
      asks.delete(m.id);
      if (m.type === "fail") return settle(a, null);
      const p: Pcm = { pcm: m.pcm, rate: m.rate };
      const sec = p.pcm.length / p.rate;
      if (sec > 0.4) slow = m.ms > sec * 1000 ? slow + 1 : 0;
      if (a) keep(a.key, p);
      settle(a, p);
      // 말하는 것보다 만드는 게 더 느린 기기: 이번에는 기기 목소리로 지낸다
      if (slow >= SLOW_TIMES) shutDown("failed");
    }
  };
  worker.postMessage({ type: "init" });
}

let turn = 0;
let busy = false;
let level: AnalyserNode | null = null;
let wave: Float32Array<ArrayBuffer> | null = null;
let nodes: { src: AudioBufferSourceNode; gain: GainNode }[] = [];
let timers: ReturnType<typeof setTimeout>[] = [];

export const pulipBusy = (): boolean => busy;

/** 지금 나는 목소리 크기(0~1). 말하는 입을 맞출 때 쓴다 */
export function voiceLevel(): number {
  if (!busy || !level) return 0;
  wave ??= new Float32Array(level.fftSize);
  level.getFloatTimeDomainData(wave);
  let sum = 0;
  for (const v of wave) sum += v * v;
  return Math.min(1, Math.sqrt(sum / wave.length) * 6);
}

export function pulipStop(): void {
  turn++;
  busy = false;
  timers.forEach(clearTimeout);
  timers = [];
  const c = nodes.length > 0 ? soundContext() : null;
  for (const n of nodes) {
    n.src.onended = null;
    try {
      // 뚝 끊기지 않게 아주 짧게 줄인다
      if (c) {
        n.gain.gain.setTargetAtTime(0, c.currentTime, 0.012);
        n.src.stop(c.currentTime + 0.06);
      } else n.src.stop();
    } catch {
      // 이미 끝난 소리
    }
  }
  nodes = [];
  for (const [id, a] of asks) {
    if (a.stay) a.done = [];
    else asks.delete(id);
  }
  worker?.postMessage({ type: "from", turn });
}

function make(p: PulipPart, my: number, done: (p: Pcm | null) => void, stay = false) {
  const key = [p.text, p.voice, p.speed, p.pitch, p.range].join("|");
  const hit = kept.get(key);
  if (hit) {
    kept.delete(key);
    kept.set(key, hit);
    done(hit);
    return;
  }
  if (!worker) return done(null);
  // 미리 만드는 중이던 문장이면 그것을 기다린다
  for (const a of asks.values())
    if (a.stay && a.key === key) return void a.done.push(done);
  const id = ++askNo;
  asks.set(id, { done: [done], key, stay });
  worker.postMessage({ type: "say", id, turn: stay ? Number.MAX_SAFE_INTEGER : my, text: p.text, voice: p.voice, speed: p.speed, pitch: p.pitch, range: p.range });
}

/**
 * 곧 할 말을 미리 만들어 둔다(다음 대사). 지금 하는 말 뒤에 줄을 서고,
 * 멈추거나 새 말을 시작해도 버리지 않으므로 짧은 다음 한 줄에만 쓴다.
 */
export function pulipPrepare(text: string, who: string | undefined, parts?: PulipPart[]): void {
  if (state !== "ready" || !text.trim()) return;
  for (const p of parts ?? pulipParts(text, who)) make(p, turn, () => undefined, true);
}

/** 아이폰은 옆면 무음 스위치가 켜져 있으면 이 소리만 안 들린다. 읽어 주기는 들려야 하니 "재생"으로 알린다 */
function speakThroughSilentSwitch() {
  const s = (navigator as { audioSession?: { type: string } }).audioSession;
  if (s && s.type !== "playback") s.type = "playback";
}

export type PulipHandlers = { delay?: number; /** 문장 값을 직접 준다(목소리 놀이) */ parts?: PulipPart[]; onEnd?: () => void; onFail?: () => void; /** 만들지 않고 미리 녹음한 소리 하나를 튼다(lib/recorded.ts) */ clip?: () => Promise<Pcm | null> };

/** 녹음은 있는 그대로 튼다 */
const CLIP: PulipPart = { text: "", voice: 0, size: 1, pitch: 0, range: 1, speed: 1, volume: 1, gapAfter: 0 };

/**
 * 말한다. 문장마다 만들어지는 대로 이어서 튼다.
 * false: 지금은 못 함(바로 다른 목소리로). onFail: 시작은 했는데 첫 문장도 못 냈을 때
 */
export function pulipSay(text: string, who: string | undefined, { delay = 0, parts: given, onEnd, onFail, clip }: PulipHandlers): boolean {
  if (!clip && state !== "ready") return false;
  const c = soundContext();
  if (!c) return false;
  const parts = clip ? [CLIP] : (given ?? pulipParts(text, who));
  if (parts.length === 0) return false;
  pulipStop();
  try {
    speakThroughSilentSwitch();
  } catch {
    // 없는 기기
  }
  const my = turn;
  busy = true;
  if (!level) {
    level = c.createAnalyser();
    level.fftSize = 1024;
    level.connect(c.destination);
  }
  const out = level;
  const got: (Pcm | null | undefined)[] = parts.map(() => undefined);
  const startAt = Date.now() + delay;
  let next = 0;
  let until = 0;
  let heard = false;

  const end = () => {
    if (my !== turn) return;
    busy = false;
    nodes = [];
    onEnd?.();
  };
  const giveUp = () => {
    if (my !== turn || heard) return;
    pulipStop();
    // pulipStop이 차례를 넘겼으니 부른 쪽이 이어 간다
    onFail?.();
  };
  const push = () => {
    if (my !== turn) return;
    while (next < parts.length && got[next] !== undefined) {
      const i = next++;
      const p = parts[i];
      const s = got[i];
      if (s && s.pcm.length > 0) {
        const buf = c.createBuffer(1, s.pcm.length, s.rate);
        buf.copyToChannel(s.pcm, 0);
        const src = c.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = p.size;
        const gain = c.createGain();
        gain.gain.value = p.volume;
        src.connect(gain).connect(out);
        const t = Math.max(c.currentTime + 0.03 + Math.max(0, startAt - Date.now()) / 1000, until);
        src.start(t);
        until = t + buf.duration / p.size + p.gapAfter / 1000;
        nodes.push({ src, gain });
        heard = true;
      }
    }
    if (next < parts.length) return;
    if (!heard) return giveUp();
    // onended를 놓치는 기기가 있어 남은 시간으로 끝을 센다
    timers.push(setTimeout(end, Math.max(0, until - c.currentTime) * 1000 + 40));
  };
  const begin = () => {
    const take = (i: number) => (s: Pcm | null) => {
      if (my !== turn) return;
      got[i] = s;
      push();
    };
    if (clip) void clip().then(take(0));
    else parts.forEach((p, i) => make(p, my, take(i)));
    if (!heard) timers.push(setTimeout(giveUp, FIRST_MS));
  };
  if (c.state === "running") begin();
  else {
    // 손가락이 닿은 바로 그 순간이면 금방 풀린다. 안 풀리면 기기 목소리로
    timers.push(setTimeout(() => (c.state === "running" ? begin() : giveUp()), 250));
  }
  return true;
}
