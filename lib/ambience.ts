/**
 * 마을 소리(Web Audio, 파일 없음): 파도·새소리·풀벌레·빗소리.
 * - 배경음악보다 훨씬 작게 깔아서 읽어 주는 목소리를 가리지 않는다
 * - 배경음악 음소거 버튼을 따른다(끄면 같이 꺼짐)
 * - 첫 터치 전에는 소리를 내지 않는다. 화면이 숨으면 멈춘다
 * 지원하지 않거나 막혀 있으면 조용히 넘어간다.
 */

import type { DayPart } from "./daypart";
import type { Season } from "./season";
import { isBgmMuted, subscribeBgmMuted } from "./bgm";

export type Mix = { waves: number; birds: number; crickets: number; rain: number };

/** 바다에 얼마나 가까운지(0~1): 섬 가장자리일수록, 남쪽 바닷가일수록 크게 */
export function shoreOf(pos: [number, number], islandR: number, beachZ: number): number {
  const r = Math.hypot(pos[0], pos[1]);
  const edge = Math.min(1, Math.max(0, (r - islandR * 0.55) / (islandR * 0.4)));
  const beach = Math.min(1, Math.max(0, (pos[1] - (beachZ - 8)) / 8));
  return Math.max(edge, beach);
}

/** 지금 어떤 소리를 얼마나(0~1) */
export function ambienceMix(part: DayPart, season: Season, precip: "rain" | "snow" | null, shore: number): Mix {
  const night = part === "night";
  const rain = precip === "rain" ? 1 : 0;
  // 새: 낮에 가장 많이, 저녁엔 조금, 밤엔 없음. 비 오면 조용, 겨울엔 참새 몇 마리
  const birdBase = part === "day" ? 1 : part === "evening" ? 0.4 : 0;
  const birds = birdBase * (rain ? 0.25 : 1) * (season === "winter" ? 0.45 : 1);
  // 풀벌레: 여름·가을 저녁과 밤. 겨울·봄엔 없음
  const bugSeason = season === "summer" || season === "autumn" ? 1 : 0;
  const crickets = bugSeason * (night ? 1 : part === "evening" ? 0.6 : 0) * (rain ? 0.3 : 1);
  return { waves: 0.25 + 0.75 * shore, birds, crickets, rain };
}

/* ---------------- 소리 엔진 ---------------- */

const LEVEL = 0.55; // 전체(각 소리 음량은 아래에서 아주 작게)
let ctx: AudioContext | null = null;
let bus: GainNode | null = null;
let waveGain: GainNode | null = null;
let rainGain: GainNode | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let unsub: (() => void) | null = null;
let getMix: (() => Mix) | null = null;
let nextBird = 0;
let nextCricket = 0;

function noiseBuffer(c: AudioContext) {
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = b.getChannelData(0);
  // 살짝 부드러운(붉은) 잡음
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    last = last * 0.92 + (Math.random() * 2 - 1) * 0.08;
    d[i] = last * 3;
  }
  return b;
}

function build(): boolean {
  if (ctx) return true;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return false;
  try {
    const c = new AC();
    const out = c.createGain();
    out.gain.value = isBgmMuted() ? 0 : LEVEL;
    out.connect(c.destination);
    const buf = noiseBuffer(c);
    const chain = (filters: BiquadFilterNode[]) => {
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = c.createGain();
      g.gain.value = 0;
      let node: AudioNode = src;
      for (const f of filters) node = node.connect(f);
      node.connect(g).connect(out);
      src.start();
      return g;
    };
    const waveLp = c.createBiquadFilter();
    waveLp.type = "lowpass";
    waveLp.frequency.value = 520;
    const rainHp = c.createBiquadFilter();
    rainHp.type = "highpass";
    rainHp.frequency.value = 1400;
    waveGain = chain([waveLp]);
    rainGain = chain([rainHp]);
    ctx = c;
    bus = out;
    return true;
  } catch {
    return false;
  }
}

function chirp(c: AudioContext, vol: number) {
  const t0 = c.currentTime + 0.02;
  const base = 2600 + Math.random() * 1200;
  const n = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const t = t0 + i * (0.09 + Math.random() * 0.05);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    const up = Math.random() < 0.5;
    o.frequency.setValueAtTime(base * (up ? 0.85 : 1.15), t);
    o.frequency.exponentialRampToValueAtTime(base * (up ? 1.2 : 0.8), t + 0.07);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    o.connect(g).connect(bus!);
    o.start(t);
    o.stop(t + 0.1);
  }
}

function cricket(c: AudioContext, vol: number) {
  const t0 = c.currentTime + 0.02;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = "sine";
  o.frequency.value = 4300 + Math.random() * 400;
  g.gain.setValueAtTime(0, t0);
  const pulses = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < pulses; i++) {
    const t = t0 + i * 0.055;
    g.gain.setValueAtTime(vol, t);
    g.gain.setValueAtTime(0, t + 0.025);
  }
  o.connect(g).connect(bus!);
  o.start(t0);
  o.stop(t0 + pulses * 0.055 + 0.05);
}

function tick() {
  const c = ctx;
  if (!c || !getMix || c.state !== "running") return;
  const m = getMix();
  const now = c.currentTime;
  // 파도: 7초쯤마다 밀려왔다 빠지는 느낌
  const swell = 0.55 + 0.45 * Math.sin((now / 7) * Math.PI * 2);
  waveGain?.gain.setTargetAtTime(0.05 * m.waves * swell, now, 0.4);
  rainGain?.gain.setTargetAtTime(0.035 * m.rain, now, 0.6);
  if (m.birds > 0 && now >= nextBird) {
    chirp(c, 0.035 * m.birds);
    nextBird = now + (2.5 + Math.random() * 5) / Math.max(0.3, m.birds);
  }
  if (m.crickets > 0 && now >= nextCricket) {
    cricket(c, 0.012 * m.crickets);
    nextCricket = now + 0.7 + Math.random() * 1.6;
  }
}

function onVisibility() {
  if (!ctx) return;
  if (document.visibilityState === "hidden" || isBgmMuted()) void ctx.suspend().catch(() => undefined);
  else void ctx.resume().catch(() => undefined);
}

function onMute() {
  if (!ctx || !bus) return;
  const now = ctx.currentTime;
  bus.gain.cancelScheduledValues(now);
  bus.gain.setValueAtTime(bus.gain.value, now);
  const muted = isBgmMuted();
  bus.gain.linearRampToValueAtTime(muted ? 0 : LEVEL, now + 0.3);
  // 음소거면 아예 멈춰서 CPU를 쓰지 않는다
  const c = ctx;
  if (muted) setTimeout(() => isBgmMuted() && void c.suspend().catch(() => undefined), 400);
  else if (getMix && document.visibilityState !== "hidden") void c.resume().catch(() => undefined);
}

function begin() {
  if (!getMix || !build() || !ctx) return;
  onMute();
  timer ??= setInterval(tick, 200);
}

function onGesture() {
  window.removeEventListener("pointerdown", onGesture);
  window.removeEventListener("keydown", onGesture);
  begin();
}

/** 마을에 들어올 때 시작. 돌려받은 함수로 멈춘다 */
export function startAmbience(mix: () => Mix): () => void {
  if (typeof window === "undefined") return () => undefined;
  getMix = mix;
  unsub ??= subscribeBgmMuted(onMute);
  document.addEventListener("visibilitychange", onVisibility);
  const nav = navigator as Navigator & { userActivation?: { hasBeenActive: boolean } };
  if (nav.userActivation?.hasBeenActive) begin();
  else {
    window.addEventListener("pointerdown", onGesture);
    window.addEventListener("keydown", onGesture);
  }
  return stopAmbience;
}

export function stopAmbience() {
  getMix = null;
  if (timer) clearInterval(timer);
  timer = null;
  window.removeEventListener("pointerdown", onGesture);
  window.removeEventListener("keydown", onGesture);
  document.removeEventListener("visibilitychange", onVisibility);
  const c = ctx;
  if (c && waveGain && rainGain) {
    const now = c.currentTime;
    waveGain.gain.setTargetAtTime(0, now, 0.3);
    rainGain.gain.setTargetAtTime(0, now, 0.3);
    // 조용해진 뒤 멈춰서 CPU를 쓰지 않는다
    setTimeout(() => {
      if (!getMix) void c.suspend().catch(() => undefined);
    }, 1500);
  }
}
