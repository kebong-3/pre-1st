/**
 * 짧은 효과음(Web Audio).
 * 무료(CC0) 소리 파일(public/audio/sfx, 출처는 public/audio/CREDITS.md)이 있으면 그것을, 아직 못 불러왔거나 실패하면 직접 만든 소리를 낸다.
 * 모든 소리는 하나의 마스터 음량 + 부드러운 압축기를 거쳐서 갑자기 큰 소리가 나지 않는다.
 * 만든 소리는 날카로운 사각파·톱니파 대신 사인파·삼각파·걸러 낸 잡음을 쓰고, 시작과 끝을 부드럽게 해 "틱" 하는 잡음이 없게 한다.
 * 같은 소리를 연달아 내면 음높이를 조금씩 바꿔 단조롭지 않게 한다.
 * 지원하지 않거나 막혀 있으면 조용히 넘어간다.
 */
import { BEACH_Z, FOUNTAIN, nearPath, onPier, PLAZA_R, RIVER } from "./village";
import type { VoiceCue } from "./voices";

export type Sfx =
  | "pop" | "ding" | "boing" | "tick" | "splash" | "chime" | "drum" | "piano" | "nom" | "sparkle" | "crack" | "jump" | "song" | "whoosh"
  // 파일 소리(실패하면 비슷한 만든 소리)
  | "door" | "page" | "coin" | "chest" | "find" | "yay" | "discover" | "treasure" | "fanfare" | "levelup" | "open" | "close"
  // 마을·놀이·건물 안 소리(공용 이름: 놀이와 건물 안에서도 이 이름으로 부른다)
  | "step" | "arrive" | "kick" | "goal" | "cheer" | "whistle" | "xylo" | "swing" | "slide" | "bounce" | "bell" | "squeak"
  | "bubble" | "rustle" | "click" | "shelf" | "chalk" | "knock" | "clap" | "pour" | "zip";

/** 파일로 내는 소리와 음량 */
const SAMPLES: Partial<Record<Sfx, number>> = {
  pop: 0.45, tick: 0.3, ding: 0.42, chime: 0.42, open: 0.4, close: 0.4,
  door: 0.5, page: 0.5, coin: 0.42, chest: 0.5, find: 0.42, yay: 0.42, discover: 0.4, treasure: 0.4, fanfare: 0.36, levelup: 0.36,
};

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
  pop: 0.06, ding: 0.03, boing: 0.06, tick: 0.04, splash: 0.08, chime: 0.02, drum: 0.05, piano: 0, nom: 0.06, sparkle: 0.04, crack: 0.08,
  jump: 0.05, song: 0, whoosh: 0.08, door: 0.04, page: 0.08, coin: 0.03, chest: 0.03, find: 0.03, yay: 0.03, discover: 0.02, treasure: 0.02,
  fanfare: 0, levelup: 0, open: 0.05, close: 0.05, step: 0.09, arrive: 0.02, kick: 0.07, goal: 0, cheer: 0.06, whistle: 0.03, xylo: 0,
  swing: 0.08, slide: 0.06, bounce: 0.07, bell: 0.02, squeak: 0.1, bubble: 0.12, rustle: 0.1, click: 0.05, shelf: 0.06, chalk: 0.1,
  knock: 0.06, clap: 0.08, pour: 0.06, zip: 0.08,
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

/** 처음 소리를 낼 때 파일들을 한 번에 불러 둔다(작은 파일 16개, 모두 합쳐 약 220KB) */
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

/** 모든 효과음이 지나가는 마스터: 음량 → 부드러운 압축기(갑자기 큰 소리 방지) → 스피커 */
function bus(c: AudioContext): AudioNode {
  if (master) return master;
  const g = c.createGain();
  g.gain.value = 0.85;
  try {
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.knee.value = 16;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.22;
    g.connect(comp).connect(c.destination);
  } catch {
    g.connect(c.destination);
  }
  master = g;
  return g;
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

/** 펫/아이 발소리: 바닥마다 다른 결, 아주 작게 */
function footstep(c: AudioContext, out: AudioNode, t: number, v: number, surface: Surface) {
  const k = 0.75; // 발소리 전체 크기
  switch (surface) {
    case "grass":
      hiss(c, out, t, { f: 650 * v, q: 0.8, vol: 0.05 * k, dur: 0.09, a: 0.008, lp: 2200 });
      tone(c, out, t, { f: 120 * v, to: 85, vol: 0.05 * k, dur: 0.07, a: 0.004 });
      break;
    case "path":
      hiss(c, out, t, { f: 1300 * v, q: 1.4, vol: 0.04 * k, dur: 0.05, a: 0.002, lp: 3200 });
      tone(c, out, t, { f: 150 * v, to: 100, vol: 0.06 * k, dur: 0.06, a: 0.002 });
      break;
    case "sand":
      hiss(c, out, t, { filter: "lowpass", f: 900 * v, vol: 0.05 * k, dur: 0.13, a: 0.02 });
      tone(c, out, t, { f: 95 * v, to: 70, vol: 0.035 * k, dur: 0.08, a: 0.01 });
      break;
    case "snow":
      // 뽀드득: 작은 알갱이 소리 3개
      for (let i = 0; i < 3; i++) hiss(c, out, t + i * 0.025, { f: (1700 + i * 300) * v, q: 0.9, vol: 0.03 * k, dur: 0.04, a: 0.003, lp: 3600 });
      tone(c, out, t, { f: 110 * v, to: 80, vol: 0.04 * k, dur: 0.07, a: 0.004 });
      break;
    case "wood":
      tone(c, out, t, { f: 230 * v, to: 170, type: "triangle", vol: 0.07 * k, dur: 0.09, a: 0.002, lp: 900 });
      hiss(c, out, t, { f: 850 * v, q: 1.6, vol: 0.025 * k, dur: 0.04, a: 0.002 });
      break;
  }
}

type Recipe = (c: AudioContext, out: AudioNode, t: number, v: number, note: number) => void;

/** 만든 소리(모든 이름이 저마다 다른 소리) */
const RECIPES: Record<Sfx, Recipe> = {
  pop: (c, o, t, v) => tone(c, o, t, { f: 480 * v, to: 820 * v, vol: 0.16, dur: 0.1, a: 0.004, lp: 3000 }),
  ding: (c, o, t, v) => mallet(c, o, t, 1046 * v, 0.09, 0.6, [[2.0, 0.3, 0.5], [3.01, 0.12, 0.3]]),
  boing: (c, o, t, v) => tone(c, o, t, { f: 170 * v, to: 400 * v, vol: 0.15, dur: 0.34, a: 0.008, vib: [11, 18] }),
  tick: (c, o, t, v) => {
    tone(c, o, t, { f: 1150 * v, type: "triangle", vol: 0.05, dur: 0.035, a: 0.002, lp: 2600 });
    tone(c, o, t + 0.09, { f: 950 * v, type: "triangle", vol: 0.04, dur: 0.035, a: 0.002, lp: 2600 });
  },
  splash: (c, o, t, v) => {
    hiss(c, o, t, { f: 1500 * v, to: 450, q: 0.8, vol: 0.12, dur: 0.38, a: 0.01, lp: 4000 });
    tone(c, o, t + 0.05, { f: 700 * v, to: 1300 * v, vol: 0.05, dur: 0.07, a: 0.003 });
    tone(c, o, t + 0.16, { f: 900 * v, to: 1600 * v, vol: 0.04, dur: 0.06, a: 0.003 });
  },
  chime: (c, o, t, v) => [784, 988, 1175].forEach((f, i) => mallet(c, o, t + i * 0.11, f * v, 0.07, 0.5, [[2.0, 0.2, 0.4]])),
  drum: (c, o, t, v) => {
    tone(c, o, t, { f: 150 * v, to: 55, vol: 0.26, dur: 0.3, a: 0.003 });
    hiss(c, o, t, { filter: "lowpass", f: 400, vol: 0.08, dur: 0.06, a: 0.002 });
  },
  piano: (c, o, t, _v, n) => {
    const f = xyloHz(n);
    tone(c, o, t, { f, type: "triangle", vol: 0.12, dur: 0.7, a: 0.005, lp: 2400 });
    tone(c, o, t, { f: f * 2, vol: 0.03, dur: 0.35, a: 0.004 });
  },
  nom: (c, o, t, v) => [0, 0.15, 0.3].forEach((d) => tone(c, o, t + d, { f: 340 * v, to: 230 * v, type: "triangle", vol: 0.09, dur: 0.1, a: 0.01, lp: 1400 })),
  sparkle: (c, o, t, v) => [1568, 1976, 2349, 2637].forEach((f, i) => tone(c, o, t + i * 0.06, { f: f * v, vol: 0.045, dur: 0.28, a: 0.004, lp: 6000 })),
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
    RECIPES.sparkle(c, o, t + 0.18, v, 0);
  },
  find: (c, o, t, v) => RECIPES.sparkle(c, o, t, v, 0),
  yay: (c, o, t, v) => {
    RECIPES.chime(c, o, t, v, 0);
    RECIPES.cheer(c, o, t + 0.1, v, 0);
  },
  discover: (c, o, t, v) => [659, 784, 1047, 1319].forEach((f, i) => mallet(c, o, t + i * 0.09, f * v, 0.06, 0.6, [[2.0, 0.2, 0.4]])),
  treasure: (c, o, t, v) => {
    RECIPES.chime(c, o, t, v, 0);
    RECIPES.sparkle(c, o, t + 0.25, v, 0);
  },
  fanfare: (c, o, t) => fanfare(c, o, t),
  levelup: (c, o, t) => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, o, t + i * 0.08, { f, type: "triangle", vol: 0.08, dur: 0.3, a: 0.005, lp: 3000 })),
  open: (c, o, t, v) => tone(c, o, t, { f: 420 * v, to: 760 * v, vol: 0.13, dur: 0.14, a: 0.006, lp: 2500 }),
  close: (c, o, t, v) => tone(c, o, t, { f: 700 * v, to: 380 * v, vol: 0.13, dur: 0.14, a: 0.006, lp: 2500 }),

  // 공용 이름
  step: (c, o, t, v, n) => footstep(c, o, t, v, SURFACES[((Math.round(n) % 5) + 5) % 5]),
  arrive: (c, o, t, v) => {
    // 짧고 예쁜 "도-솔" 두 음 + 살짝 반짝
    mallet(c, o, t, 784 * v, 0.05, 0.35, [[2.0, 0.15, 0.4]]);
    mallet(c, o, t + 0.09, 1175 * v, 0.045, 0.5, [[2.0, 0.12, 0.4]]);
  },
  kick: (c, o, t, v) => {
    // 공 차는 둔탁한 퉁
    tone(c, o, t, { f: 125 * v, to: 52, vol: 0.3, dur: 0.18, a: 0.002 });
    hiss(c, o, t, { f: 900 * v, q: 0.9, vol: 0.09, dur: 0.04, a: 0.001, lp: 2500 });
  },
  goal: (c, o, t, v) => {
    fanfare(c, o, t);
    RECIPES.cheer(c, o, t + 0.32, v, 0);
  },
  cheer: (c, o, t, v) => {
    // 작은 환호: 박수 여러 번 + "와아" 하는 부드러운 잡음
    hiss(c, o, t, { f: 750 * v, to: 1000 * v, q: 2.5, vol: 0.05, dur: 0.85, a: 0.2, lp: 2500 });
    hiss(c, o, t, { f: 1150 * v, to: 1400 * v, q: 3, vol: 0.03, dur: 0.75, a: 0.2, lp: 3000 });
    for (let i = 0; i < 11; i++) clapOnce(c, o, t + i * 0.065 + Math.random() * 0.04, 0.045, 1200 + Math.random() * 900);
  },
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
  click: (c, o, t, v) => {
    // 아주 작은 톡(버튼·땅 톡)
    tone(c, o, t, { f: 1400 * v, type: "triangle", vol: 0.035, dur: 0.025, a: 0.002, lp: 3000 });
    hiss(c, o, t, { filter: "highpass", f: 3000, vol: 0.012, dur: 0.012, a: 0.001, lp: 7000 });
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

/** 짧은 팡파르(도-미-솔-도~) */
function fanfare(c: AudioContext, o: AudioNode, t: number) {
  [523, 659, 784].forEach((f, i) => tone(c, o, t + i * 0.1, { f, type: "triangle", vol: 0.08, dur: 0.14, a: 0.006, lp: 3000 }));
  tone(c, o, t + 0.3, { f: 1047, type: "triangle", vol: 0.09, dur: 0.55, a: 0.01, lp: 3000, vib: [5.5, 6] });
  tone(c, o, t + 0.3, { f: 659, vol: 0.04, dur: 0.55, a: 0.01 });
}

/** 같은 소리를 아주 짧은 사이에 겹쳐 부르면 한 번만(소리가 쌓여 커지지 않게) */
const lastAt = new Map<Sfx, number>();
const MIN_GAP_MS = 35;

/** 효과음 재생. note: 실로폰·피아노는 음(0~7), 발소리는 바닥(0 풀·1 길·2 모래·3 눈·4 나무). 성공 여부만 돌려준다 */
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
    RECIPES[kind](c, bus(c), c.currentTime + 0.005, v, note);
    return true;
  } catch {
    return false;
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
    RECIPES.step(c, bus(c), c.currentTime + 0.005, v, SURFACES.indexOf(surfaceAt(pos[0], pos[1], winter)));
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

/** 등장인물의 첫마디 소리(대사 앞에 아주 짧게). lib/voices.ts의 cue */
export function playVoiceCue(cue: VoiceCue): boolean {
  if (cue === "none") return false;
  const c = audio();
  if (!c) return false;
  try {
    const o = bus(c);
    const t = c.currentTime + 0.005;
    const v = 1 + (Math.random() * 2 - 1) * 0.03;
    switch (cue) {
      case "teacher": // 보리 선생님: 낮고 다정한 "음-흠"
        tone(c, o, t, { f: 196 * v, to: 220 * v, type: "triangle", vol: 0.1, dur: 0.2, a: 0.03, lp: 900 });
        tone(c, o, t + 0.2, { f: 247 * v, to: 233 * v, type: "triangle", vol: 0.09, dur: 0.26, a: 0.03, lp: 900 });
        break;
      case "chirp": // 포포: 작은 삐약
        tone(c, o, t, { f: 1400 * v, to: 2000 * v, vol: 0.07, dur: 0.07, a: 0.006, lp: 4000 });
        tone(c, o, t + 0.1, { f: 1550 * v, to: 2200 * v, vol: 0.055, dur: 0.07, a: 0.006, lp: 4000 });
        break;
      case "hop": // 토리 선배: 깡총 두 번
        tone(c, o, t, { f: 520 * v, to: 900 * v, type: "triangle", vol: 0.08, dur: 0.09, a: 0.004, lp: 2500 });
        tone(c, o, t + 0.12, { f: 700 * v, to: 1200 * v, type: "triangle", vol: 0.08, dur: 0.09, a: 0.004, lp: 2500 });
        break;
      case "ahem": // 누리 할아버지: 낮은 헛기침 "흠흠"
        for (const d of [0, 0.2]) {
          hiss(c, o, t + d, { f: 380, q: 2.5, vol: 0.05, dur: 0.12, a: 0.01, lp: 900 });
          tone(c, o, t + d, { f: 120 * v, to: 100 * v, type: "triangle", vol: 0.09, dur: 0.13, a: 0.01, lp: 600 });
        }
        break;
      case "purr": // 나비 언니: 냐~ 올라감
        tone(c, o, t, { f: 620 * v, to: 860 * v, type: "triangle", vol: 0.08, dur: 0.24, a: 0.02, lp: 2400, vib: [6, 8] });
        break;
      case "bell": // 땡글이: 맑은 종
        mallet(c, o, t, 1760 * v, 0.07, 0.5, [[2.0, 0.25, 0.5], [2.76, 0.1, 0.3]]);
        break;
      case "pop": // 꼬깔이: 퐁!
        tone(c, o, t, { f: 850 * v, to: 1400 * v, vol: 0.11, dur: 0.08, a: 0.004 });
        tone(c, o, t + 0.08, { f: 1200 * v, to: 650 * v, vol: 0.07, dur: 0.1, a: 0.004 });
        break;
      case "growl": // 호떡이: 작고 귀여운 어흥
        tone(c, o, t, { f: 170 * v, to: 125 * v, type: "triangle", vol: 0.1, dur: 0.28, a: 0.03, lp: 700, vib: [22, 12] });
        hiss(c, o, t, { f: 300, q: 1.5, vol: 0.03, dur: 0.25, a: 0.04, lp: 800 });
        break;
      case "warmhum": // 방아 할머니: 따뜻한 허밍 "음~"
        tone(c, o, t, { f: 330 * v, to: 294 * v, type: "triangle", vol: 0.08, dur: 0.5, a: 0.06, lp: 1100, vib: [5, 4] });
        tone(c, o, t, { f: 165 * v, to: 147 * v, vol: 0.04, dur: 0.5, a: 0.06 });
        break;
      case "peep": // 내 펫: 아주 작은 아기 "삐"
        tone(c, o, t, { f: 1900 * v, to: 2300 * v, vol: 0.05, dur: 0.06, a: 0.005, lp: 5000 });
        break;
      case "bubble": // 몽글이: 몽글
        tone(c, o, t, { f: 400 * v, to: 780 * v, vol: 0.08, dur: 0.12, a: 0.01 });
        tone(c, o, t + 0.13, { f: 560 * v, to: 1000 * v, vol: 0.06, dur: 0.12, a: 0.01 });
        break;
      case "jingle": // 라디오 진행자: 딩-동 두 음
        mallet(c, o, t, 784 * v, 0.06, 0.35, [[2.0, 0.15, 0.4]]);
        mallet(c, o, t + 0.15, 1047 * v, 0.06, 0.5, [[2.0, 0.15, 0.4]]);
        break;
      case "giggle": // 반 친구: "히히" 짧은 두 음
        tone(c, o, t, { f: 1050 * v, to: 900 * v, type: "triangle", vol: 0.06, dur: 0.07, a: 0.005, lp: 3000 });
        tone(c, o, t + 0.11, { f: 1180 * v, to: 1000 * v, type: "triangle", vol: 0.06, dur: 0.08, a: 0.005, lp: 3000 });
        break;
    }
    return true;
  } catch {
    return false;
  }
}
