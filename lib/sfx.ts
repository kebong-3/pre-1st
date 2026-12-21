/**
 * 짧은 효과음(Web Audio).
 * 무료(CC0) 소리 파일(public/audio/sfx, 출처는 public/audio/CREDITS.md)이 있으면 그것을, 아직 못 불러왔거나 실패하면 직접 만든 소리를 낸다.
 * 지원하지 않거나 막혀 있으면 조용히 넘어간다.
 */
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
  pop: 0.5, tick: 0.35, ding: 0.5, chime: 0.5, open: 0.45, close: 0.45,
  door: 0.55, page: 0.6, coin: 0.5, chest: 0.6, find: 0.5, yay: 0.5, discover: 0.45, treasure: 0.45, fanfare: 0.4, levelup: 0.4,
};
/** 파일을 못 쓸 때 대신 낼 만든 소리 */
const FALLBACK: Partial<Record<Sfx, Sfx>> = {
  door: "whoosh", page: "tick", coin: "ding", chest: "crack", find: "sparkle", yay: "chime", discover: "chime", treasure: "sparkle", fanfare: "song", levelup: "song", open: "pop", close: "pop",
  // 아래는 임시 대체 소리(효과음 정비 때 저마다 다른 소리로 바꾼다)
  step: "tick", arrive: "chime", kick: "drum", goal: "song", cheer: "yay", whistle: "ding", xylo: "piano", swing: "whoosh", slide: "whoosh",
  bounce: "boing", bell: "ding", squeak: "pop", bubble: "pop", rustle: "tick", click: "tick", shelf: "tick", chalk: "tick", knock: "drum",
  clap: "drum", pour: "splash", zip: "whoosh",
};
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

function playSample(c: AudioContext, kind: Sfx): boolean {
  const buf = buffers.get(kind);
  if (!buf) return false;
  const src = c.createBufferSource();
  const g = c.createGain();
  src.buffer = buf;
  g.gain.value = SAMPLES[kind] ?? 0.5;
  src.connect(g).connect(c.destination);
  src.start();
  return true;
}

let ctx: AudioContext | null = null;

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

function tone(c: AudioContext, freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.18, slideTo?: number) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + start);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + start + dur);
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur + 0.02);
}

/** 효과음 재생. 성공 여부만 돌려준다 */
export function playSfx(kind: Sfx, note = 0): boolean {
  const c = audio();
  if (!c) return false;
  loadSamples(c);
  try {
    if (SAMPLES[kind] !== undefined && playSample(c, kind)) return true;
    const fb = FALLBACK[kind];
    if (fb) return playSfx(fb, note);
    switch (kind) {
      case "pop":
        tone(c, 520, 0, 0.12, "sine", 0.2, 900);
        break;
      case "ding":
        tone(c, 1320, 0, 0.5, "triangle", 0.15);
        break;
      case "boing":
        tone(c, 180, 0, 0.35, "sine", 0.22, 420);
        break;
      case "tick":
        tone(c, 1600, 0, 0.05, "square", 0.06);
        tone(c, 1200, 0.25, 0.05, "square", 0.06);
        break;
      case "splash":
        tone(c, 900, 0, 0.2, "sine", 0.12, 300);
        tone(c, 700, 0.08, 0.2, "sine", 0.1, 250);
        break;
      case "chime":
        [784, 988, 1175].forEach((f, i) => tone(c, f, i * 0.12, 0.4, "triangle", 0.12));
        break;
      case "drum":
        tone(c, 140, 0, 0.25, "sine", 0.3, 60);
        break;
      case "nom":
        [0, 0.16, 0.32].forEach((t) => tone(c, 330, t, 0.09, "square", 0.05, 220));
        break;
      case "sparkle":
        [1568, 1976, 2349, 2637].forEach((f, i) => tone(c, f, i * 0.06, 0.25, "sine", 0.07));
        break;
      case "crack":
        tone(c, 2400, 0, 0.04, "square", 0.08, 900);
        tone(c, 1800, 0.05, 0.05, "square", 0.06, 700);
        break;
      case "jump":
        tone(c, 300, 0, 0.22, "sine", 0.18, 760);
        break;
      case "song":
        [523, 659, 784, 659, 880, 784].forEach((f, i) => tone(c, f, i * 0.22, 0.2, "triangle", 0.12));
        break;
      case "whoosh":
        tone(c, 200, 0, 0.6, "sawtooth", 0.04, 1200);
        break;
      case "piano": {
        const scale = [523, 587, 659, 698, 784, 880, 988, 1047];
        tone(c, scale[((note % 8) + 8) % 8], 0, 0.6, "triangle", 0.16);
        break;
      }
    }
    return true;
  } catch {
    return false;
  }
}

/** 등장인물의 첫마디 소리(대사 앞에 아주 짧게). lib/voices.ts의 cue */
export function playVoiceCue(cue: VoiceCue): boolean {
  if (cue === "none") return false;
  const c = audio();
  if (!c) return false;
  try {
    switch (cue) {
      case "bell": // 땡글이: 맑은 종
        tone(c, 1760, 0, 0.45, "triangle", 0.12);
        tone(c, 2640, 0.02, 0.3, "sine", 0.05);
        break;
      case "chirp": // 포포·펫: 삐약
        tone(c, 1500, 0, 0.07, "sine", 0.12, 2300);
        tone(c, 1700, 0.09, 0.07, "sine", 0.1, 2500);
        break;
      case "hop": // 토리: 깡총
        tone(c, 520, 0, 0.09, "square", 0.05, 1040);
        tone(c, 700, 0.11, 0.09, "square", 0.05, 1400);
        break;
      case "hum": // 보리 선생님·누리 할아버지: 음~
        tone(c, 196, 0, 0.32, "sine", 0.14, 220);
        break;
      case "purr": // 나비 언니: 냐~
        tone(c, 660, 0, 0.22, "triangle", 0.1, 880);
        break;
      case "pop": // 꼬깔이: 퐁!
        tone(c, 900, 0, 0.08, "sine", 0.16, 1500);
        tone(c, 1300, 0.08, 0.1, "sine", 0.1, 600);
        break;
      case "growl": // 호떡이: 어흥(작고 귀엽게)
        tone(c, 150, 0, 0.28, "sawtooth", 0.05, 110);
        tone(c, 300, 0, 0.2, "triangle", 0.06, 220);
        break;
      case "thump": // 방아 할머니: 쿵덕
        tone(c, 110, 0, 0.14, "sine", 0.22, 60);
        tone(c, 160, 0.16, 0.12, "sine", 0.16, 80);
        break;
      case "bubble": // 몽글이: 몽글
        tone(c, 400, 0, 0.12, "sine", 0.1, 800);
        tone(c, 600, 0.12, 0.12, "sine", 0.08, 1100);
        break;
    }
    return true;
  } catch {
    return false;
  }
}
