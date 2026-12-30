/**
 * 짧은 효과음(Web Audio).
 * 소리는 세 갈래에서 온다:
 *  1) 소리 공장(lib/foley.ts): 손놀이·톡·칭찬·발소리. 처음 낼 때 한 번 그려 두고, 부를 때마다 결이 조금 다른 변주를 돌려 쓴다.
 *  2) 작은 파일(public/audio/sfx): 문·책장·동전·상자(CC0, 출처는 public/audio/CREDITS.md)와 미리 그려 둔 가락(찾기~팡파르).
 *  3) 이 파일의 즉석 소리(RECIPES): 나머지. 파일을 못 불러왔을 때도 이쪽이나 1)이 대신한다.
 * 모두 한 방에서 나는 것처럼 같은 짧은 울림을 지나고, 압축기와 둥근 천장을 거쳐서 여러 소리가 겹쳐도 찢어지지 않는다.
 * 지원하지 않거나 막혀 있으면 조용히 넘어간다.
 */
import { babbleSec, renderBabble } from "./babble";
import { FOLEY_SR, renderFoley, type FoleyName } from "./foley";
import { BEACH_Z, FOUNTAIN, nearPath, onPier, PLAZA_R, RIVER } from "./village";
import type { VoiceCue } from "./voices";

export type Sfx =
  | "pop" | "ding" | "boing" | "tick" | "splash" | "chime" | "drum" | "piano" | "nom" | "sparkle" | "crack" | "jump" | "song" | "whoosh"
  // 파일 소리(실패하면 비슷한 만든 소리)
  | "door" | "page" | "coin" | "chest" | "find" | "yay" | "discover" | "treasure" | "fanfare" | "levelup" | "open" | "close"
  // 마을·놀이·건물 안 소리(공용 이름: 놀이와 건물 안에서도 이 이름으로 부른다)
  | "step" | "arrive" | "kick" | "goal" | "cheer" | "whistle" | "xylo" | "swing" | "slide" | "bounce" | "bell" | "squeak"
  | "bubble" | "rustle" | "click" | "shelf" | "chalk" | "knock" | "clap" | "pour" | "zip"
  // 손으로 해 보는 놀이(뜯기·짜기·아삭·후루룩·싹둑·쓱쓱·돌돌·닦기·물 내리기·불·꺼억·뚝딱·식판·꿀꺽)
  | "peel" | "squirt" | "crunch" | "slurp" | "snip" | "scribble" | "sharpen" | "wipe" | "flush" | "fire" | "burp" | "magic" | "tray" | "gulp" | "toot";

/** 파일로 내는 소리와 음량(모두 재서 비슷한 크기로 맞췄다) */
const SAMPLES: Partial<Record<Sfx, number>> = {
  door: 0.26, page: 0.72, coin: 0.42, chest: 0.26,
  find: 0.4, yay: 0.4, discover: 0.4, treasure: 0.4, fanfare: 0.4, levelup: 0.4,
};

/** 소리 공장에서 그리는 소리와 변주 개수(파일로 미리 그려 둔 가락은 파일이 없을 때만) */
const FOLEY_VARIANTS: Partial<Record<Sfx, number>> = {
  peel: 4, squirt: 4, crunch: 4, slurp: 4, snip: 4, scribble: 4, sharpen: 4, wipe: 4, flush: 2, fire: 3, burp: 3, magic: 3, tray: 4, gulp: 4, toot: 3,
  pop: 6, tick: 3, click: 3, open: 1, close: 1, ding: 4, chime: 4, sparkle: 3, arrive: 3, nom: 3,
  find: 1, yay: 1, discover: 1, treasure: 1, levelup: 1, fanfare: 1,
};

/** note(0~7)를 주면 조금씩 높아지는 손놀이 소리: 끝에 가까워질수록 note를 올리면 "다 돼 간다"가 들린다 */
const RISING: ReadonlySet<Sfx> = new Set<Sfx>(["peel", "squirt", "crunch", "slurp", "snip", "scribble", "sharpen", "wipe", "gulp", "pop"]);

/* ---------- 순수 함수(테스트용) ---------- */

/** 실로폰 음계: 도레미파솔라시도(C5~C6) */
export const XYLO_HZ = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5] as const;

/** note(0~7, 넘치면 돌아감)의 실로폰 음 높이(Hz) */
export function xyloHz(note: number): number {
  const i = Number.isFinite(note) ? Math.round(note) : 0;
  return XYLO_HZ[((i % 8) + 8) % 8];
}

/**
 * 소리마다 연달아 낼 때 음높이를 흔드는 폭(비율, 0.04 = ±4%).
 * 음계가 정해진 소리(실로폰·피아노·노래)는 흔들지 않는다.
 */
export const PITCH_SPREAD: Record<Sfx, number> = {
  pop: 0.02, ding: 0.01, boing: 0.06, tick: 0.04, splash: 0.08, chime: 0.006, drum: 0.05, piano: 0, nom: 0.06, sparkle: 0.01, crack: 0.08,
  jump: 0.05, song: 0, whoosh: 0.08, door: 0.04, page: 0.08, coin: 0.03, chest: 0.03, find: 0.008, yay: 0.008, discover: 0, treasure: 0,
  fanfare: 0, levelup: 0, open: 0.015, close: 0.015, step: 0.09, arrive: 0.006, kick: 0.07, goal: 0, cheer: 0.06, whistle: 0.03, xylo: 0,
  swing: 0.08, slide: 0.06, bounce: 0.07, bell: 0.02, squeak: 0.1, bubble: 0.12, rustle: 0.1, click: 0.05, shelf: 0.06, chalk: 0.1,
  knock: 0.06, clap: 0.08, pour: 0.06, zip: 0.08,
  peel: 0.06, squirt: 0.06, crunch: 0.06, slurp: 0.06, snip: 0.06, scribble: 0.06, sharpen: 0.06, wipe: 0.06, flush: 0.06, fire: 0.06, burp: 0.06, magic: 0.02, tray: 0.06, gulp: 0.06, toot: 0.05,
};

/** 음높이 변주 배율(1 ± 폭). rand는 0~1 */
export function pitchVariation(kind: Sfx, rand: () => number = Math.random): number {
  const s = PITCH_SPREAD[kind] ?? 0;
  return 1 + (rand() * 2 - 1) * s;
}

/** 발소리가 나는 바닥 */
export type Surface = "grass" | "path" | "sand" | "snow" | "wood";
export const SURFACES: readonly Surface[] = ["grass", "path", "sand", "snow", "wood"];

/** 마을 한 곳의 바닥 종류(겨울엔 눈, 부두·다리는 나무, 바닷가는 모래, 길·광장은 돌길, 나머지는 풀) */
export function surfaceAt(x: number, z: number, winter: boolean): Surface {
  if (onPier(x, z)) return "wood";
  if (z >= RIVER.z0 - 0.3 && z <= RIVER.z1 + 0.3 && x >= RIVER.bridge[0] && x <= RIVER.bridge[1]) return "wood";
  if (winter) return "snow";
  if (z > BEACH_Z) return "sand";
  if (Math.hypot(x - FOUNTAIN.pos[0], z - FOUNTAIN.pos[1]) < PLAZA_R || nearPath(x, z, 1)) return "path";
  return "grass";
}

/** 걸음 사이 기본 간격(ms): 1초에 약 2번 — 귀에 거슬리지 않게 펫 발놀림보다 느긋하게 */
export const STEP_GAP_MS = 480;
/** 걸음 간격을 흔드는 폭(±12%) */
export const STEP_JITTER = 0.12;
/** 이만큼(마을 단위) 걸어야 도착 소리를 낸다(바로 옆 한 걸음엔 소리 없음) */
export const ARRIVE_MIN_WALK = 3;

/**
 * 발소리 박자 시계(소리 없이 "지금 한 걸음 낼까?"만 판단).
 * 걷기 시작하면 잠깐 뒤 첫 걸음, 그다음 STEP_GAP_MS ± 흔들림마다 한 걸음.
 */
export function createStepClock(rand: () => number = Math.random) {
  let last = -Infinity;
  let gap = STEP_GAP_MS;
  let startedAt = -1;
  let walked = 0;
  let lastArrive = -Infinity;
  return {
    /** 매 프레임: 걷는 중인지, 이번 프레임에 움직인 거리, 지금 시각(ms). 한 걸음 낼 때 true */
    update(moving: boolean, moved: number, now: number): boolean {
      if (!moving) {
        startedAt = -1;
        return false;
      }
      walked += moved;
      if (startedAt < 0) startedAt = now;
      // 막 걷기 시작했을 때는 톡 소리와 겹치지 않게 조금 뒤에 첫 걸음
      if (now - startedAt < 140) return false;
      if (now - last < gap) return false;
      last = now;
      gap = STEP_GAP_MS * (1 + (rand() * 2 - 1) * STEP_JITTER);
      return true;
    },
    /** 길 끝에 도착했을 때: 충분히 걸어 왔으면 true(도착 소리), 걸은 거리는 0으로 */
    arrive(now: number): boolean {
      const ok = walked >= ARRIVE_MIN_WALK && now - lastArrive > 900;
      walked = 0;
      if (ok) lastArrive = now;
      return ok;
    },
  };
}

/* ---------- 오디오 장치·마스터 ---------- */

const buffers = new Map<Sfx, AudioBuffer>();
let loading = false;

/** 처음 소리를 낼 때 파일들을 한 번에 불러 둔다(작은 파일 10개, 모두 합쳐 약 130KB) */
function loadSamples(c: AudioContext) {
  if (loading || typeof fetch === "undefined") return;
  loading = true;
  for (const k of Object.keys(SAMPLES) as Sfx[]) {
    fetch(`/audio/sfx/${k}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => c.decodeAudioData(b))
      .then((buf) => void buffers.set(k, buf))
      .catch(() => undefined);
  }
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** 읽어 주는 목소리(lib/pulip.ts)도 같은 소리판을 쓴다. 아직 손가락이 닿지 않아 잠겨 있으면 state가 running이 아니다 */
export function soundContext(): AudioContext | null {
  return audio();
}

/** playSfxAt이 소리를 내는 동안만 거쳐 가는 길(크기와 왼쪽·오른쪽) */
let aside: AudioNode | null = null;

/** 모든 효과음이 지나가는 길: 음량 → (그대로 + 짧은 방 울림) → 부드러운 압축 → 둥근 천장 → 스피커 */
function bus(c: AudioContext): AudioNode {
  if (aside && master) return aside;
  if (master) return master;
  const g = c.createGain();
  g.gain.value = 0.85;
  let out: AudioNode = c.destination;
  try {
    // 둥근 천장: 아주 많은 소리가 겹쳐도 0.9를 넘지 않고 찢어지는 대신 둥글게 눌린다
    const top = c.createWaveShaper();
    top.curve = softCeiling();
    top.connect(c.destination);
    out = top;
  } catch {
    // 없는 기기에서는 압축기만
  }
  try {
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 14;
    comp.ratio.value = 3;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    // 압축기는 스스로 소리를 키운다(표준 동작). 키운 만큼 되돌려 잰 크기를 지킨다
    const trim = c.createGain();
    trim.gain.value = 0.9;
    comp.connect(trim).connect(out);
    out = comp;
  } catch {
    // 압축기가 없어도 소리는 난다
  }
  g.connect(out);
  try {
    // 한 교실 안에 있는 것 같은 짧은 울림
    const room = c.createConvolver();
    room.buffer = roomImpulse(c);
    const wet = c.createGain();
    wet.gain.value = 0.2;
    g.connect(room).connect(wet).connect(out);
  } catch {
    // 울림 없이도 괜찮다
  }
  master = g;
  return g;
}

/** 0.6까지는 그대로, 그 위로는 0.9를 향해 둥글게 */
export function softCeiling(n = 1025): Float32Array<ArrayBuffer> {
  const k = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    const a = Math.abs(x);
    k[i] = a < 0.6 ? x : Math.sign(x) * (0.6 + 0.3 * Math.tanh((a - 0.6) / 0.3));
  }
  return k;
}

function roomImpulse(c: AudioContext): AudioBuffer {
  const len = Math.floor(c.sampleRate * 0.5);
  const b = c.createBuffer(1, len, c.sampleRate);
  const d = b.getChannelData(0);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const s = i / c.sampleRate;
    // 벽에 부딪히고 올수록 어두워진다
    lp += (Math.random() * 2 - 1 - lp) * (0.12 + 0.4 * Math.exp(-s * 14));
    d[i] = s < 0.009 ? 0 : lp * Math.exp(-s * 11);
  }
  return b;
}

function noise(c: AudioContext): AudioBuffer {
  if (noiseBuf) return noiseBuf;
  const len = Math.floor(c.sampleRate * 2);
  const b = c.createBuffer(1, len, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  noiseBuf = b;
  return b;
}

function playSample(c: AudioContext, kind: Sfx, rate: number): boolean {
  const buf = buffers.get(kind);
  if (!buf) return false;
  const src = c.createBufferSource();
  const g = c.createGain();
  src.buffer = buf;
  src.playbackRate.value = rate;
  g.gain.value = SAMPLES[kind] ?? 0.45;
  src.connect(g).connect(bus(c));
  src.start();
  return true;
}

/** 그려 둔 소리(이름과 변주마다 하나) */
const drawn = new Map<string, AudioBuffer>();

function drawnBuffer(c: AudioContext, key: string, draw: () => Float32Array): AudioBuffer {
  const old = drawn.get(key);
  if (old) return old;
  const x = draw();
  const b = c.createBuffer(1, x.length, FOLEY_SR);
  b.getChannelData(0).set(x);
  drawn.set(key, b);
  return b;
}

function playBuffer(c: AudioContext, out: AudioNode, buf: AudioBuffer, t: number, rate = 1, vol = 1) {
  const src = c.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  if (vol === 1) src.connect(out);
  else {
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(g).connect(out);
  }
  src.start(t);
}

const turnOf = new Map<string, number>();
/** 소리 공장의 소리를 낸다. 부를 때마다 다음 변주로 넘어간다 */
function foley(c: AudioContext, out: AudioNode, t: number, name: FoleyName, count: number, rate = 1, vol = 1) {
  const n = turnOf.get(name) ?? Math.floor(Math.random() * count);
  turnOf.set(name, n + 1);
  const get = (i: number) => drawnBuffer(c, `${name}:${i % count}`, () => renderFoley(name, i % count));
  playBuffer(c, out, get(n), t, rate, vol);
  // 다음 변주는 한가할 때 미리 그려 둔다
  if (count > 1 && !drawn.has(`${name}:${(n + 1) % count}`)) setTimeout(() => {
    try {
      get(n + 1);
    } catch {
      // 다음에 부를 때 그리면 된다
    }
  }, 250);
}

/* ---------- 소리 재료 ---------- */

type Env = { a?: number; vol: number; dur: number };

/** 0에서 부드럽게 올라가 지수로 사라지는 음량(클릭 잡음 없음) */
function envelope(c: AudioContext, t: number, { a = 0.006, vol, dur }: Env): GainNode {
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.01, dur));
  g.gain.linearRampToValueAtTime(0, t + dur + 0.02);
  return g;
}

type ToneOpt = Env & {
  f: number;
  to?: number;
  type?: OscillatorType;
  /** 저역 통과(Hz): 귀를 찌르는 높은 소리를 깎는다 */
  lp?: number;
  /** 떨림: [빠르기 Hz, 깊이 Hz] */
  vib?: [number, number];
};

function tone(c: AudioContext, out: AudioNode, t: number, o: ToneOpt) {
  const osc = c.createOscillator();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(o.f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + o.dur);
  const g = envelope(c, t, o);
  let node: AudioNode = osc;
  if (o.lp) {
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = o.lp;
    node = node.connect(f);
  }
  node.connect(g).connect(out);
  if (o.vib) {
    const l = c.createOscillator();
    const lg = c.createGain();
    l.frequency.value = o.vib[0];
    lg.gain.value = o.vib[1];
    l.connect(lg).connect(osc.frequency);
    l.start(t);
    l.stop(t + o.dur + 0.05);
  }
  osc.start(t);
  osc.stop(t + o.dur + 0.05);
}

type NoiseOpt = Env & {
  /** 걸러 낼 방식과 가운데 주파수 */
  filter?: BiquadFilterType;
  f: number;
  to?: number;
  q?: number;
  /** 한 번 더 저역 통과 */
  lp?: number;
};

function hiss(c: AudioContext, out: AudioNode, t: number, o: NoiseOpt) {
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const bf = c.createBiquadFilter();
  bf.type = o.filter ?? "bandpass";
  bf.frequency.setValueAtTime(o.f, t);
  if (o.to) bf.frequency.exponentialRampToValueAtTime(o.to, t + o.dur);
  bf.Q.value = o.q ?? 1;
  const g = envelope(c, t, o);
  let node: AudioNode = src.connect(bf);
  if (o.lp) {
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = o.lp;
    node = node.connect(lp);
  }
  node.connect(g).connect(out);
  // 잡음 버퍼 안에서 시작 위치를 바꿔 매번 조금 다른 결
  src.start(t, Math.random() * 0.8, o.dur + 0.05);
}

/** 맑은 타격음(실로폰·종): 기본음 + 비정수배 배음이 빨리 사라짐 */
function mallet(c: AudioContext, out: AudioNode, t: number, f: number, vol: number, dur: number, partials: [number, number, number][]) {
  tone(c, out, t, { f, vol, dur, a: 0.003 });
  for (const [ratio, level, decay] of partials) {
    if (f * ratio < 9000) tone(c, out, t, { f: f * ratio, vol: vol * level, dur: dur * decay, a: 0.002 });
  }
}

/** 박수 한 번(잡음 잔물결 3개가 겹쳐 "짝") */
function clapOnce(c: AudioContext, out: AudioNode, t: number, vol: number, f = 1400) {
  for (let i = 0; i < 3; i++) hiss(c, out, t + i * 0.009, { f, q: 1.1, vol: vol * (i === 2 ? 1 : 0.6), dur: i === 2 ? 0.11 : 0.02, a: 0.001, lp: 5000 });
}

/** 펫/아이 발소리: 바닥마다 다른 결, 아주 작게(SURFACES 차례 = step0~step4) */
const STEP_NAMES = ["step0", "step1", "step2", "step3", "step4"] as const;
const footstep = (c: AudioContext, out: AudioNode, t: number, v: number, surface: number) => foley(c, out, t, STEP_NAMES[((Math.round(surface) % 5) + 5) % 5], 4, v);

type Recipe = (c: AudioContext, out: AudioNode, t: number, v: number, note: number) => void;

/** 즉석에서 만드는 소리(소리 공장에 없는 이름과, 파일이 없을 때 대신할 소리) */
const RECIPES: Partial<Record<Sfx, Recipe>> = {
  boing: (c, o, t, v) => tone(c, o, t, { f: 170 * v, to: 400 * v, vol: 0.15, dur: 0.34, a: 0.008, vib: [11, 18] }),
  splash: (c, o, t, v) => {
    hiss(c, o, t, { f: 1500 * v, to: 450, q: 0.8, vol: 0.12, dur: 0.38, a: 0.01, lp: 4000 });
    tone(c, o, t + 0.05, { f: 700 * v, to: 1300 * v, vol: 0.05, dur: 0.07, a: 0.003 });
    tone(c, o, t + 0.16, { f: 900 * v, to: 1600 * v, vol: 0.04, dur: 0.06, a: 0.003 });
  },
  drum: (c, o, t, v) => {
    tone(c, o, t, { f: 150 * v, to: 55, vol: 0.26, dur: 0.3, a: 0.003 });
    hiss(c, o, t, { filter: "lowpass", f: 400, vol: 0.08, dur: 0.06, a: 0.002 });
  },
  piano: (c, o, t, _v, n) => {
    const f = xyloHz(n);
    tone(c, o, t, { f, type: "triangle", vol: 0.12, dur: 0.7, a: 0.005, lp: 2400 });
    tone(c, o, t, { f: f * 2, vol: 0.03, dur: 0.35, a: 0.004 });
  },
  crack: (c, o, t, v) => {
    hiss(c, o, t, { filter: "highpass", f: 1800 * v, vol: 0.08, dur: 0.035, a: 0.001, lp: 6000 });
    hiss(c, o, t + 0.06, { filter: "highpass", f: 1500 * v, vol: 0.06, dur: 0.045, a: 0.001, lp: 6000 });
    tone(c, o, t, { f: 300 * v, to: 180, type: "triangle", vol: 0.05, dur: 0.06, a: 0.002, lp: 1200 });
  },
  jump: (c, o, t, v) => tone(c, o, t, { f: 300 * v, to: 720 * v, vol: 0.14, dur: 0.2, a: 0.006 }),
  song: (c, o, t) => [523, 659, 784, 659, 880, 784].forEach((f, i) => tone(c, o, t + i * 0.2, { f, type: "triangle", vol: 0.09, dur: 0.22, a: 0.01, lp: 2600 })),
  whoosh: (c, o, t, v) => hiss(c, o, t, { f: 300 * v, to: 1400 * v, q: 1.2, vol: 0.12, dur: 0.45, a: 0.12, lp: 2500 }),
  // 파일이 아직 없을 때 낼 소리
  door: (c, o, t, v) => {
    hiss(c, o, t, { f: 500 * v, to: 900 * v, q: 3, vol: 0.05, dur: 0.3, a: 0.06, lp: 1500 });
    tone(c, o, t + 0.28, { f: 120 * v, to: 70, vol: 0.18, dur: 0.15, a: 0.003 });
  },
  page: (c, o, t, v) => hiss(c, o, t, { f: 2500 * v, to: 1200 * v, q: 0.7, vol: 0.06, dur: 0.22, a: 0.03, lp: 6000 }),
  coin: (c, o, t, v) => {
    mallet(c, o, t, 988 * v, 0.07, 0.15, [[2.4, 0.2, 0.5]]);
    mallet(c, o, t + 0.08, 1319 * v, 0.08, 0.45, [[2.4, 0.2, 0.5]]);
  },
  chest: (c, o, t, v) => {
    tone(c, o, t, { f: 140 * v, to: 90, type: "triangle", vol: 0.14, dur: 0.18, a: 0.004, lp: 800 });
    foley(c, o, t + 0.18, "sparkle", 3, v);
  },

  // 공용 이름
  step: (c, o, t, v, n) => footstep(c, o, t, v, n),
  kick: (c, o, t, v) => {
    // 공 차는 둔탁한 퉁
    tone(c, o, t, { f: 125 * v, to: 52, vol: 0.3, dur: 0.18, a: 0.002 });
    hiss(c, o, t, { f: 900 * v, q: 0.9, vol: 0.09, dur: 0.04, a: 0.001, lp: 2500 });
  },
  goal: (c, o, t, v) => {
    foley(c, o, t, "yay", 1);
    cheer(c, o, t + 0.3, v);
  },
  cheer: (c, o, t, v) => cheer(c, o, t, v),
  whistle: (c, o, t, v) => {
    // 호루라기 "삑-삐익" (높지만 부드럽게 떨림)
    tone(c, o, t, { f: 1750 * v, vol: 0.05, dur: 0.12, a: 0.01, vib: [32, 45], lp: 4000 });
    tone(c, o, t + 0.17, { f: 1750 * v, vol: 0.055, dur: 0.32, a: 0.01, vib: [32, 45], lp: 4000 });
    hiss(c, o, t + 0.17, { f: 1750 * v, q: 6, vol: 0.02, dur: 0.32, a: 0.02 });
  },
  xylo: (c, o, t, _v, n) => {
    // 맑은 나무 실로폰: 기본음 + 나무 막대 특유의 약 4배 배음 + 아주 짧은 "톡"
    const f = xyloHz(n);
    mallet(c, o, t, f, 0.13, 0.75, [[3.93, 0.22, 0.18], [9.2, 0.05, 0.08]]);
    hiss(c, o, t, { filter: "highpass", f: 2500, vol: 0.02, dur: 0.012, a: 0.001, lp: 7000 });
  },
  swing: (c, o, t, v) => {
    // 부드러운 바람 "휘익~" 올라갔다 내려옴
    hiss(c, o, t, { f: 380 * v, to: 900 * v, q: 1.4, vol: 0.08, dur: 0.32, a: 0.12, lp: 2000 });
    hiss(c, o, t + 0.26, { f: 900 * v, to: 420 * v, q: 1.4, vol: 0.06, dur: 0.34, a: 0.05, lp: 2000 });
  },
  slide: (c, o, t, v) => {
    // 미끄럼 "쭈욱~" 내려가는 소리 + 미끄러지는 결
    tone(c, o, t, { f: 820 * v, to: 330 * v, vol: 0.07, dur: 0.7, a: 0.04, vib: [7, 10], lp: 2200 });
    hiss(c, o, t, { f: 1100 * v, to: 600 * v, q: 0.9, vol: 0.045, dur: 0.7, a: 0.08, lp: 2500 });
  },
  bounce: (c, o, t, v) => {
    // 트램펄린 "뿅": 탄력 있게 짧게 올라감 + 아래 울림
    tone(c, o, t, { f: 220 * v, to: 560 * v, vol: 0.13, dur: 0.18, a: 0.004 });
    tone(c, o, t, { f: 110 * v, to: 90, vol: 0.12, dur: 0.14, a: 0.003 });
  },
  bell: (c, o, t, v) => {
    // 손종 "딸랑": 금속 배음이 오래 남음
    mallet(c, o, t, 880 * v, 0.06, 1.1, [[2.0, 0.35, 0.6], [2.76, 0.25, 0.45], [5.4, 0.1, 0.2]]);
    mallet(c, o, t + 0.16, 880 * v, 0.04, 0.9, [[2.0, 0.3, 0.6], [2.76, 0.2, 0.45]]);
  },
  squeak: (c, o, t, v) => tone(c, o, t, { f: 950 * v, to: 1350 * v, vol: 0.06, dur: 0.16, a: 0.01, vib: [24, 60], lp: 3000 }),
  bubble: (c, o, t, v) => {
    // 보글: 위로 튀는 작은 방울 2~3개
    const k = 2 + Math.round(Math.random());
    for (let i = 0; i < k; i++) tone(c, o, t + i * 0.08, { f: (280 + i * 90) * v, to: (850 + i * 200) * v, vol: 0.07, dur: 0.07, a: 0.004 });
  },
  rustle: (c, o, t, v) => {
    // 바스락: 높은 잡음이 작게 여러 번
    for (let i = 0; i < 5; i++) hiss(c, o, t + i * 0.06 + Math.random() * 0.03, { f: (2600 + Math.random() * 1200) * v, q: 0.8, vol: 0.035, dur: 0.06, a: 0.005, lp: 6000 });
  },
  shelf: (c, o, t, v) => {
    // 나무 선반에 물건 "달그락·톡"
    tone(c, o, t, { f: 190 * v, to: 150, type: "triangle", vol: 0.12, dur: 0.11, a: 0.002, lp: 900 });
    hiss(c, o, t, { f: 600 * v, q: 1.5, vol: 0.04, dur: 0.04, a: 0.001 });
    tone(c, o, t + 0.09, { f: 260 * v, to: 210, type: "triangle", vol: 0.06, dur: 0.07, a: 0.002, lp: 1000 });
  },
  chalk: (c, o, t, v) => {
    // 분필 "사각사각"(끽 소리 없이 부드럽게)
    for (let i = 0; i < 4; i++) hiss(c, o, t + i * 0.085, { f: (2200 + (i % 2) * 500) * v, q: 2, vol: 0.03, dur: 0.07, a: 0.01, lp: 4500 });
  },
  knock: (c, o, t, v) => {
    // 문 "똑똑"
    for (const d of [0, 0.17]) {
      tone(c, o, t + d, { f: 200 * v, to: 140, vol: 0.16, dur: 0.07, a: 0.002 });
      hiss(c, o, t + d, { f: 950 * v, q: 2, vol: 0.05, dur: 0.035, a: 0.001 });
    }
  },
  clap: (c, o, t, v) => {
    clapOnce(c, o, t, 0.11, 1400 * v);
    clapOnce(c, o, t + 0.2, 0.1, 1300 * v);
  },
  pour: (c, o, t, v) => {
    // 졸졸 따르기: 낮은 물 잡음 + 작은 방울들
    hiss(c, o, t, { filter: "lowpass", f: 1000 * v, vol: 0.06, dur: 0.75, a: 0.08 });
    for (let i = 0; i < 6; i++) tone(c, o, t + 0.05 + i * 0.11 + Math.random() * 0.04, { f: (420 + i * 60) * v, to: (700 + i * 80) * v, vol: 0.025, dur: 0.05, a: 0.004 });
  },
  zip: (c, o, t, v) => {
    // 지퍼 "지익": 잘게 끊기는 잡음이 위로
    for (let i = 0; i < 9; i++) hiss(c, o, t + i * 0.032, { f: (1400 + i * 220) * v, q: 2.5, vol: 0.04, dur: 0.025, a: 0.002, lp: 5000 });
  },
};

/** 작은 환호: 박수 여러 번 + "와아" 하는 부드러운 잡음 */
function cheer(c: AudioContext, o: AudioNode, t: number, v: number) {
  hiss(c, o, t, { f: 750 * v, to: 1000 * v, q: 2.5, vol: 0.32, dur: 0.85, a: 0.2, lp: 2500 });
  hiss(c, o, t, { f: 1150 * v, to: 1400 * v, q: 3, vol: 0.19, dur: 0.75, a: 0.2, lp: 3000 });
  for (let i = 0; i < 11; i++) clapOnce(c, o, t + i * 0.065 + Math.random() * 0.04, 0.26, 1200 + Math.random() * 900);
}

/** 즉석 소리의 크기 맞추기(재어 보고 정한 배율) */
const TRIM: Partial<Record<Sfx, number>> = {
  bounce: 1.25, bubble: 2.45, chalk: 8, clap: 4.1, crack: 3.5, knock: 1.8, pour: 3.8, rustle: 4.4, shelf: 2.25, slide: 0.85, song: 1.4,
  splash: 2.2, squeak: 1.15, swing: 5.7, whoosh: 4.5, xylo: 0.9, zip: 8.5, bell: 1.2,
};

/** 같은 소리를 아주 짧은 사이에 겹쳐 부르면 한 번만(소리가 쌓여 커지지 않게) */
const lastAt = new Map<Sfx, number>();
const MIN_GAP_MS = 35;

/**
 * 효과음 재생. 성공 여부만 돌려준다.
 * note: 실로폰·피아노는 음(0~7), 발소리는 바닥(0 풀·1 길·2 모래·3 눈·4 나무),
 * 손놀이 소리(뜯기·짜기·돌리기 …)와 톡은 0~7로 조금씩 높아진다(끝에 가까울수록 올리면 기대가 커진다).
 */
export function playSfx(kind: Sfx, note = 0): boolean {
  const c = audio();
  if (!c) return false;
  loadSamples(c);
  try {
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (now - (lastAt.get(kind) ?? -Infinity) < MIN_GAP_MS) return true;
    lastAt.set(kind, now);
    const v = pitchVariation(kind);
    if (SAMPLES[kind] !== undefined && playSample(c, kind, v)) return true;
    const t = c.currentTime + 0.005;
    const count = FOLEY_VARIANTS[kind];
    if (count) {
      const up = RISING.has(kind) && Number.isFinite(note) ? 2 ** (Math.min(7, Math.max(0, note)) / 24) : 1;
      foley(c, bus(c), t, kind as FoleyName, count, v * up);
      return true;
    }
    const draw = RECIPES[kind];
    if (!draw) return false;
    let out = bus(c);
    if (TRIM[kind]) {
      const g = c.createGain();
      g.gain.value = TRIM[kind];
      g.connect(out);
      out = g;
    }
    draw(c, out, t, v, note);
    return true;
  } catch {
    return false;
  }
}

/** 어딘가에서 들려오는 소리: gain 0~1, pan -1(왼쪽)~1(오른쪽). 귀로 찾는 놀이에 쓴다 */
export function playSfxAt(kind: Sfx, gain: number, pan: number, note = 0): boolean {
  const c = audio();
  if (!c) return false;
  try {
    const out = bus(c);
    const g = c.createGain();
    g.gain.value = Math.min(1, Math.max(0, gain));
    if (typeof c.createStereoPanner === "function") {
      const p = c.createStereoPanner();
      p.pan.value = Math.min(1, Math.max(-1, pan));
      g.connect(p).connect(out);
    } else g.connect(out);
    aside = g;
    return playSfx(kind, note);
  } catch {
    return false;
  } finally {
    aside = null;
  }
}

/* ---------- 마을 걷기 소리 ---------- */

const walkClock = createStepClock();
let foot = 0;

/**
 * 마을에서 걷는 동안 매 프레임 부른다: 박자에 맞춰 바닥에 따라 다른 작은 발소리를 낸다.
 * moved: 이번 프레임에 움직인 거리, pos: 지금 자리
 */
export function walkSfx(moving: boolean, moved: number, pos: readonly [number, number], winter: boolean): void {
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (!walkClock.update(moving, moved, now)) return;
  const c = audio();
  if (!c) return;
  try {
    // 왼발·오른발이 아주 조금 다른 높이
    foot = 1 - foot;
    const v = pitchVariation("step") * (foot ? 1.03 : 0.97);
    footstep(c, bus(c), c.currentTime + 0.005, v, SURFACES.indexOf(surfaceAt(pos[0], pos[1], winter)));
  } catch {
    // 소리가 안 나도 걷기는 그대로
  }
}

/** 톡 한 곳까지 걸어서 도착했을 때(충분히 걸어 왔을 때만 짧은 도착 소리) */
export function arriveSfx(): void {
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (walkClock.arrive(now)) playSfx("arrive");
}

/* ---------- 등장인물 첫마디 소리 ---------- */

/** 첫마디 소리의 길이(ms). 읽어 주기가 이만큼 기다렸다 시작하면 겹치지 않는다 */
export function voiceCueMs(cue: VoiceCue, brief = false): number {
  return cue === "none" ? 0 : Math.round(babbleSec(cue, brief) * 1000);
}

/**
 * 등장인물의 첫마디 소리(대사 앞에 아주 짧게). lib/voices.ts의 cue.
 * 사람처럼 들리는 옹알이(lib/babble.ts)에, 요정의 종이나 진행자의 딩동처럼 그 인물만의 소리를 살짝 얹는다.
 * brief: 같은 인물이 이어서 말할 때 첫 음절만
 */
export function playVoiceCue(cue: VoiceCue, brief = false): boolean {
  if (cue === "none") return false;
  const c = audio();
  if (!c) return false;
  try {
    const o = bus(c);
    const t = c.currentTime + 0.005;
    const i = turnOf.get(cue + "-cue") ?? 0;
    turnOf.set(cue + "-cue", i + 1);
    const key = `cue-${cue}:${i % 3}${brief ? "b" : ""}`;
    playBuffer(c, o, drawnBuffer(c, key, () => renderBabble(cue, i % 3, brief)), t);
    if (brief) return true;
    switch (cue) {
      case "bell": // 땡글이: 맑은 종 "땡"
        mallet(c, o, t, 1318.5, 0.035, 0.5, [[2.0, 0.25, 0.5], [2.76, 0.1, 0.3]]);
        break;
      case "jingle": // 라디오 진행자: 딩-동
        mallet(c, o, t, 784, 0.03, 0.35, [[2.0, 0.15, 0.4]]);
        mallet(c, o, t + 0.17, 1047, 0.03, 0.5, [[2.0, 0.15, 0.4]]);
        break;
      case "bubble": // 몽글이: 몽글
        tone(c, o, t, { f: 400, to: 780, vol: 0.03, dur: 0.12, a: 0.01 });
        tone(c, o, t + 0.16, { f: 560, to: 1000, vol: 0.025, dur: 0.12, a: 0.01 });
        break;
      case "goblin": // 다해: 웃음 앞에 쿵!
        tone(c, o, t, { f: 120, to: 62, vol: 0.14, dur: 0.2, a: 0.003 });
        break;
      case "roar": // 매콤이: 콧김 한 줄기
        hiss(c, o, t + 0.2, { filter: "lowpass", f: 900, to: 400, vol: 0.03, dur: 0.3, a: 0.03 });
        break;
    }
    return true;
  } catch {
    return false;
  }
}
