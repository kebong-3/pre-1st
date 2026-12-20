/**
 * 배경음악(Web Audio).
 * 1) 무료 곡 파일(Kevin MacLeod · FreePD, 퍼블릭 도메인 — public/audio/CREDITS.md)을 장면마다 골라 반복한다. 같은 장면도 날마다 곡이 바뀐다.
 * 2) 파일을 못 불러오면 이 파일의 작은 스텝 시퀀서로 만든 창작곡이 대신 울린다.
 * 지원하지 않거나 막혀 있으면 조용히 넘어간다. 서버(SSR)에서는 아무것도 하지 않는다.
 */
export type BgmTrack = "village-day" | "village-evening" | "village-night" | "school" | "minigame" | "story" | "celebrate" | "ending" | "dream" | "beach" | "tour";

/** 장면별 곡 파일(public/audio/bgm). 여러 개면 날마다 돌아가며 */
export const BGM_FILES: Record<BgmTrack, string[]> = {
  "village-day": ["day-ukulele", "day-ukulele2", "day-chicken"],
  "village-evening": ["evening-piano", "evening-garden"],
  "village-night": ["night-stars", "night-peace"],
  school: ["school-slice", "school-fancy"],
  minigame: ["game-mischief", "game-frolic"],
  story: ["story-hopeful", "story-dream"],
  celebrate: ["celebrate"],
  ending: ["ending-graduation"],
  dream: ["dream-rainbows"],
  beach: ["beach-aquarium"],
  tour: ["tour-wonder"],
};
const XMAS_FILES = ["xmas-deck", "xmas-wish"];
/** 파일이 없을 때 대신 울릴 만든 곡 */
const SYNTH_OF: Record<BgmTrack, SynthTrack> = {
  "village-day": "village-day", "village-evening": "village-evening", "village-night": "village-night", school: "school", minigame: "minigame",
  story: "story", celebrate: "celebrate", ending: "celebrate", dream: "story", beach: "village-day", tour: "story",
};

/** 오늘 이 장면에 울릴 파일 이름(12월 1~25일 낮에는 이틀에 한 번 캐럴) */
export function bgmFileFor(track: BgmTrack, date = new Date()): string {
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);
  if (track === "village-day" && date.getMonth() === 11 && date.getDate() <= 25 && day % 2 === 0) return XMAS_FILES[Math.floor(day / 2) % XMAS_FILES.length];
  const list = BGM_FILES[track];
  return list[day % list.length];
}
type SynthTrack = "village-day" | "village-evening" | "village-night" | "school" | "minigame" | "story" | "celebrate";
const FILE_VOLUME = 0.3;

// ───────── 설정 ─────────
const VOLUME = 0.08; // 전체 음량(읽어주기 목소리가 잘 들리도록 작게)
const FADE = 1.2; // 곡 전환 크로스페이드(초)
const AHEAD = 0.15; // 미리 예약하는 시간(초)
const TICK_MS = 25; // 스케줄러 주기
const MUTE_KEY = "bgm-muted";

type Voice = "pluck" | "bell" | "soft";
type Kind = Voice | "arp" | "bass" | "pad";

/** 곡 정의. 한 칸 = 8분음표 */
interface TrackDef {
  bpm: number;
  spb: number; // 한 마디 칸 수(4/4 = 8, 3/4 = 6)
  root: number; // 으뜸음 MIDI 번호
  swing?: number; // 뒷박 밀기(0~0.3)
  lead: Voice; // 멜로디 음색
  leadVol: number;
  melody: string; // "음:길이" 나열. 음은 으뜸음 기준 반음, "-"는 쉼표, "|"는 마디 표시(무시)
  chords: number[][]; // 마디별 화음(으뜸음 기준 반음)
  bass: string; // 마디 안 패턴: R 근음, F 5도, O 옥타브, . 이어짐
  arp: string; // 마디 안 패턴: 0~3 화음 음 번호(3은 근음 옥타브 위), . 쉼
  pad?: boolean; // 마디마다 부드러운 화음 깔기
  perc?: string; // 마디 안 패턴: k 낮은 쿵, x 작은 틱
}

// 장조 기준 화음(으뜸음 기준 반음)
const I = [0, 4, 7];
const ii = [2, 5, 9];
const iii = [4, 7, 11];
const IV = [5, 9, 12];
const V = [7, 11, 14];
const vi = [9, 12, 16];

// ───────── 곡 데이터 ─────────
const TRACKS: Record<SynthTrack, TrackDef> = {
  // 마을 낮: F장조, 통통 튀는 마림바 느낌. A(8마디) + B(8마디)
  "village-day": {
    bpm: 100, spb: 8, root: 65, swing: 0.12, lead: "pluck", leadVol: 0.42,
    melody: "7 9 7 4 0:2 4:2 | 5 4 5 9 12:3 - | 12 14 12 9 5:2 9:2 | 7:2 11 12 14:3 - |" +
      "7 9 7 4 0:2 16:2 | 14 12 9 12 16:3 - | 14 12 9 5 2:2 5:2 | 4 2 -1 2 7:3 - |" +
      "17:2 16 14 12:2 9:2 | 11:2 12 14 16:3 - | 16:2 14 12 11:2 7:2 | 9:2 12 16 14:4 |" +
      "14 17 14 12 9:2 5:2 | 7 11 14 11 7:2 9 11 | 12:3 7 9 12 16:2 | 12:4 -:4",
    chords: [I, vi, IV, V, I, vi, ii, V, IV, V, iii, vi, ii, V, I, I], bass: "R..FR.F.", arp: ".1.2.1.2", perc: "k.x...x.",
  },
  // 마을 저녁: E♭장조, 느리고 따뜻하게. IV–iii–ii–V 로 살짝 그리운 느낌
  "village-evening": {
    bpm: 84, spb: 8, root: 63, lead: "soft", leadVol: 0.3,
    melody: "12:3 9 7:2 9:2 | 7:4 11 7 4:2 | 5:3 9 12:2 14:2 | 14:4 11:2 -:2 |" +
      "7:3 4 7:2 12:2 | 16:3 14 12:2 9:2 | 9:2 5:2 2:2 5 9 | 7:6 -:2",
    chords: [IV, iii, ii, V, I, vi, ii, V], bass: "R...F...", arp: "0.2.3.2.", pad: true,
  },
  // 마을 밤: C장조 3박자 자장가, 오르골 음색, 듬성듬성
  "village-night": {
    bpm: 70, spb: 6, root: 72, lead: "bell", leadVol: 0.3,
    melody: "7:2 4 7:3 | 9:2 12 9:3 | 7:2 4 0:3 | 2:4 -:2 |" +
      "4:2 9 12:3 | 9:2 7 5:3 | 7:2 11 14:2 11 | 12:4 -:2",
    chords: [I, IV, I, V, vi, IV, V, I], bass: "R..F..", arp: "..1.2.", pad: true,
  },
  // 학교: G장조, 설레는 첫날. 올라가는 작은 동기(솔-라-시-레)
  school: {
    bpm: 108, spb: 8, root: 67, lead: "pluck", leadVol: 0.4,
    melody: "0 2 4 7:2 4 7:2 | 5 7 9 12:2 9 12:2 | 7 9 11 14:2 11 9 7 | 4:3 2 0:2 -:2 |" +
      "9 11 12 16:2 14 12 11 | 12:2 9 12 14:2 12:2 | 9:2 12 9 5:2 2:2 | 7:2 11:2 14:3 -",
    chords: [I, IV, V, I, vi, IV, ii, V], bass: "R.R.F.R.", arp: "0.1.2.1.", perc: "k...x.x.",
  },
  // 미니게임: D장조, 집중용. 아르페지오 위주 + 아주 작은 틱
  minigame: {
    bpm: 112, spb: 8, root: 62, lead: "bell", leadVol: 0.22,
    melody: "-:28 11 12 14:2 | -:28 16 14 12:2",
    chords: [I, vi, IV, V, I, iii, IV, V], bass: "R...R...", arp: "01213121", perc: "k.x.x.x.",
  },
  // 이야기: C장조(관계단조 느낌), 패드 위에 드문드문 멜로디
  story: {
    bpm: 76, spb: 8, root: 60, lead: "soft", leadVol: 0.26,
    melody: "16:4 14 12:3 | 12 14 12:2 9:4 | -:2 7 9 12:4 | 11:6 -:2 |" +
      "-:2 9 12 17:4 | 16:4 14 11:3 | 14:2 12 9 14:4 | 14:4 11:2 -:2",
    chords: [vi, IV, I, V, IV, iii, ii, V], bass: "R...F...", arp: "0.1.2.1.", pad: true,
  },
  // 축하: C장조, 짧은 팡파르 느낌(그래도 부드럽게)
  celebrate: {
    bpm: 120, spb: 8, root: 60, lead: "pluck", leadVol: 0.38,
    melody: "7 12 16 19:2 16 19:2 | 17 21 24:2 21 17 21:2 | 14 19 23:2 19 14:3 | 24:3 19 16 12:3 |" +
      "17:2 21 17 21:2 24:2 | 19:2 16 19 24:4 | 23 21 19 17 14:2 11:2 | 12:2 16 19 24:3 -",
    chords: [I, IV, V, I, IV, I, V, I], bass: "R.F.R.F.", arp: "01210121", perc: "k.x.k.xx",
  },
};

// ───────── 내부 상태 ─────────
interface Player {
  def: TrackDef;
  bus: GainNode; // 곡별 음량(크로스페이드용)
  mel: Map<number, [number, number]>; // 칸 → [음, 길이]
  melLen: number;
  step: number;
  next: number; // 다음 칸 시각
  stopAt: number | null; // 페이드아웃 끝나는 시각
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** 파일 곡 음량(저역통과 없이 바로 스피커로) */
let fileMaster: GainNode | null = null;
type FilePlayer = { el: HTMLAudioElement; bus: GainNode; stopAt: number | null };
let files: FilePlayer[] = [];
const failed = new Set<string>();
let noise: AudioBuffer | null = null;
let players: Player[] = [];
let current: BgmTrack | null = null; // 지금 울리는 곡
let desired: BgmTrack | null = null; // 틀고 싶은 곡(잠금 해제 전 기억)
let unlocked = false;
let hooked = false;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function mtof(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

/** 멜로디 문자열 해석 */
function parseMelody(src: string): { map: Map<number, [number, number]>; len: number } {
  const map = new Map<number, [number, number]>();
  let at = 0;
  for (const tok of src.trim().split(/\s+/)) {
    if (!tok || tok === "|") continue;
    const [n, d] = tok.split(":");
    const dur = d ? Number(d) : 1;
    if (n !== "-") map.set(at, [Number(n), dur]);
    at += dur;
  }
  return { map, len: Math.max(at, 1) };
}

/** 오디오 컨텍스트와 마스터(음량 → 저역통과) 준비 */
function ensureCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    const c = new AC();
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3000;
    lp.Q.value = 0.5;
    const g = c.createGain();
    g.gain.value = isBgmMuted() ? 0 : VOLUME;
    g.connect(lp).connect(c.destination);
    const fg = c.createGain();
    fg.gain.value = isBgmMuted() ? 0 : FILE_VOLUME;
    fg.connect(c.destination);
    ctx = c;
    master = g;
    fileMaster = fg;
    return c;
  } catch {
    return null;
  }
}

// ───────── 음색 ─────────
/** 한 음 연주. 모두 사인/삼각파, 부드러운 어택 */
function playNote(c: AudioContext, out: AudioNode, kind: Kind, midi: number, t: number, dur: number, vol: number) {
  const f = mtof(midi);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.connect(out);
  const osc = (type: OscillatorType, freq: number, level: number, detune = 0) => {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    if (level === 1) o.connect(g);
    else {
      const lg = c.createGain();
      lg.gain.value = level;
      o.connect(lg).connect(g);
    }
    return o;
  };
  let end: number;
  const oscs: OscillatorNode[] = [];
  switch (kind) {
    case "pluck": // 마림바 느낌: 삼각파 + 빠른 감쇠
      oscs.push(osc("triangle", f, 1), osc("sine", f * 4, 0.06));
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.setTargetAtTime(0, t + 0.02, 0.14);
      end = t + 0.9;
      break;
    case "bell": // 오르골: 높은 사인 + 옅은 배음, 길게 사라짐
      oscs.push(osc("sine", f, 1), osc("sine", f * 3, 0.1));
      g.gain.linearRampToValueAtTime(vol, t + 0.015);
      g.gain.setTargetAtTime(0, t + 0.015, 0.4);
      end = t + 2;
      break;
    case "soft": // 부드러운 피리 느낌: 유지 후 놓기
      oscs.push(osc("triangle", f, 1), osc("sine", f, 0.5, 6));
      g.gain.linearRampToValueAtTime(vol, t + 0.05);
      g.gain.setTargetAtTime(0, t + Math.max(dur * 0.9, 0.08), 0.12);
      end = t + dur + 0.8;
      break;
    case "arp": // 화음 쪼개기: 작고 짧은 사인
      oscs.push(osc("sine", f, 1));
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.setTargetAtTime(0, t + 0.02, 0.18);
      end = t + 1.1;
      break;
    case "bass": // 둥근 베이스
      oscs.push(osc("sine", f, 1), osc("triangle", f * 2, 0.15));
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.setTargetAtTime(vol * 0.6, t + 0.02, 0.15);
      g.gain.setTargetAtTime(0, t + dur, 0.08);
      end = t + dur + 0.5;
      break;
    case "pad": // 천천히 피어나는 화음
      oscs.push(osc("sine", f, 1), osc("sine", f, 0.7, 7));
      g.gain.linearRampToValueAtTime(vol, t + Math.min(0.4, dur / 3));
      g.gain.setTargetAtTime(0, t + dur, 0.3);
      end = t + dur + 1.5;
      break;
  }
  for (const o of oscs) {
    o.start(t);
    o.stop(end);
  }
}

/** 아주 작은 타악기: k = 낮은 쿵, x = 짧은 노이즈 틱 */
function playPerc(c: AudioContext, out: AudioNode, kind: string, t: number) {
  const g = c.createGain();
  g.connect(out);
  if (kind === "k") {
    const o = c.createOscillator();
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.3, t + 0.005);
    g.gain.setTargetAtTime(0, t + 0.005, 0.05);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.3);
    return;
  }
  if (!noise) {
    noise = c.createBuffer(1, Math.floor(c.sampleRate * 0.1), c.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noise;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2200;
  bp.Q.value = 0.8;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.1, t + 0.002);
  g.gain.setTargetAtTime(0, t + 0.002, 0.015);
  src.connect(bp).connect(g);
  src.start(t);
  src.stop(t + 0.1);
}

// ───────── 시퀀서 ─────────
/** 한 칸(8분음표) 예약 */
function scheduleStep(c: AudioContext, p: Player, t: number) {
  const d = p.def;
  const stepDur = 30 / d.bpm;
  const s = p.step % (d.chords.length * d.spb);
  const pos = s % d.spb;
  const chord = d.chords[Math.floor(s / d.spb)];
  const tone = (i: number) => (i < chord.length ? chord[i] : chord[0] + 12);
  // 반주 음역: F3~E4 부근, 베이스: F2~E3 부근
  const mid = 53 + ((d.root - 53 + 120) % 12);
  let low = 36 + ((d.root + chord[0]) % 12);
  if (low < 41) low += 12;

  const m = p.mel.get(s % p.melLen);
  if (m) playNote(c, p.bus, d.lead, d.root + m[0], t, m[1] * stepDur, d.leadVol);

  const b = d.bass[pos];
  if (b && b !== ".") {
    let len = 1;
    while (pos + len < d.spb && d.bass[pos + len] === ".") len++;
    const off = b === "F" ? 7 : b === "O" ? 12 : 0;
    playNote(c, p.bus, "bass", low + off, t, len * stepDur * 0.9, 0.32);
  }

  const a = d.arp[pos];
  if (a && a !== ".") playNote(c, p.bus, "arp", mid + tone(Number(a)), t, stepDur, 0.13);

  if (d.pad && pos === 0) {
    for (let i = 0; i < 3; i++) playNote(c, p.bus, "pad", mid + tone(i), t, d.spb * stepDur, 0.05);
  }

  const k = d.perc?.[pos];
  if (k && k !== ".") playPerc(c, p.bus, k, t);
}

function tick() {
  const c = ctx;
  if (!c) return;
  const now = c.currentTime;
  for (const p of players) {
    const stepDur = 30 / p.def.bpm;
    if (p.next < now) p.next = now + 0.02; // 밀렸으면 한꺼번에 몰아치지 않고 건너뛰기
    while (p.next < now + AHEAD && (p.stopAt === null || p.next < p.stopAt)) {
      const sw = p.step % 2 === 1 ? (p.def.swing ?? 0) * stepDur : 0;
      try {
        scheduleStep(c, p, p.next + sw);
      } catch { /* 조용히 넘어감 */ }
      p.next += stepDur;
      p.step++;
    }
  }
  // 페이드아웃이 끝난 곡 정리
  players = players.filter((p) => {
    if (p.stopAt !== null && now > p.stopAt + 1.5) {
      p.bus.disconnect();
      return false;
    }
    return true;
  });
  if (players.length === 0) stopTimer();
}

function startTimer() {
  if (timer !== null || document.visibilityState === "hidden") return;
  timer = setInterval(tick, TICK_MS);
  tick();
}

function stopTimer() {
  if (timer === null) return;
  clearInterval(timer);
  timer = null;
}

/** 파일 곡 하나 끝내기 */
function dropFile(p: FilePlayer) {
  try {
    p.el.pause();
    p.el.removeAttribute("src");
    p.el.load();
    p.bus.disconnect();
  } catch { /* 조용히 넘어감 */ }
}

/** 재생 중인 곡 모두 페이드아웃 */
function fadeOutAll(c: AudioContext, time: number) {
  const now = c.currentTime;
  for (const p of files) {
    if (p.stopAt !== null) continue;
    p.stopAt = now + time;
    p.bus.gain.cancelScheduledValues(now);
    p.bus.gain.setValueAtTime(p.bus.gain.value, now);
    p.bus.gain.linearRampToValueAtTime(0, now + time);
    setTimeout(() => {
      dropFile(p);
      files = files.filter((f) => f !== p);
    }, time * 1000 + 200);
  }
  for (const p of players) {
    if (p.stopAt !== null) continue;
    p.stopAt = now + time;
    p.bus.gain.cancelScheduledValues(now);
    p.bus.gain.setValueAtTime(p.bus.gain.value, now);
    p.bus.gain.linearRampToValueAtTime(0, now + time);
  }
}

/** 파일 곡 시작. 못 하면 false */
function startFile(c: AudioContext, track: BgmTrack): boolean {
  if (!fileMaster || typeof Audio === "undefined") return false;
  const name = bgmFileFor(track);
  if (failed.has(name)) return false;
  try {
    const el = new Audio(`/audio/bgm/${name}.mp3`);
    el.loop = true;
    el.preload = "auto";
    const src = c.createMediaElementSource(el);
    const bus = c.createGain();
    const now = c.currentTime;
    bus.gain.setValueAtTime(0, now);
    bus.gain.linearRampToValueAtTime(1, now + FADE);
    src.connect(bus).connect(fileMaster);
    const p: FilePlayer = { el, bus, stopAt: null };
    files.push(p);
    const fail = () => {
      if (failed.has(name)) return;
      failed.add(name);
      dropFile(p);
      files = files.filter((f) => f !== p);
      // 아직 이 곡을 원하면 만든 곡으로 대신
      if (current === track && desired === track && ctx) {
        current = null;
        startSynth(ctx, track);
      }
    };
    el.addEventListener("error", fail);
    if (document.visibilityState !== "hidden") void el.play().catch(() => {
      // 자동 재생 막힘은 실패가 아님(다음 터치에 다시 시도)
      if (el.error) fail();
    });
    return true;
  } catch {
    failed.add(name);
    return false;
  }
}

/** 새 곡 시작(이전 곡과 크로스페이드): 파일 곡 먼저, 안 되면 만든 곡 */
function startTrack(c: AudioContext, track: BgmTrack) {
  if (!master) return;
  fadeOutAll(c, FADE);
  current = track;
  if (startFile(c, track)) return;
  startSynth(c, track);
}

function startSynth(c: AudioContext, track: BgmTrack) {
  if (!master) return;
  const now = c.currentTime;
  const bus = c.createGain();
  bus.gain.setValueAtTime(0, now);
  bus.gain.linearRampToValueAtTime(1, now + FADE);
  bus.connect(master);
  const def = TRACKS[SYNTH_OF[track]];
  const { map, len } = parseMelody(def.melody);
  players.push({ def, bus, mel: map, melLen: len, step: 0, next: now + 0.05, stopAt: null });
  current = track;
  startTimer();
}

/** 원하는 곡과 실제 상태 맞추기 */
function sync() {
  if (!unlocked || !desired || isBgmMuted() || current === desired) return;
  const c = ensureCtx();
  if (!c) return;
  try {
    startTrack(c, desired);
  } catch { /* 조용히 넘어감 */ }
}

function onVisibility() {
  const c = ctx;
  if (!c) return;
  try {
    if (document.visibilityState === "hidden") {
      stopTimer();
      files.forEach((p) => p.el.pause());
      void c.suspend().catch(() => undefined);
    } else if (unlocked) {
      void c.resume().catch(() => undefined);
      if (players.length > 0) startTimer();
      files.filter((p) => p.stopAt === null).forEach((p) => void p.el.play().catch(() => undefined));
    }
  } catch { /* 조용히 넘어감 */ }
}

/** 첫 터치/키 입력 대기 + 화면 숨김 감지(한 번만 설치) */
function hookEvents() {
  if (hooked) return;
  hooked = true;
  const onGesture = () => {
    window.removeEventListener("pointerdown", onGesture);
    window.removeEventListener("keydown", onGesture);
    unlockBgm();
  };
  window.addEventListener("pointerdown", onGesture);
  window.addEventListener("keydown", onGesture);
  document.addEventListener("visibilitychange", onVisibility);
}

/** 이미 사용자가 화면을 만진 적이 있는지 */
function userActivated(): boolean {
  const nav = navigator as Navigator & { userActivation?: { hasBeenActive: boolean } };
  return nav.userActivation?.hasBeenActive === true;
}

// ───────── 공개 API ─────────
/** 곡 틀기. 같은 곡이면 그대로, 잠금 해제 전이면 기억해 두었다가 첫 터치에 시작 */
export function playBgm(track: BgmTrack): void {
  if (typeof window === "undefined") return;
  desired = track;
  hookEvents();
  if (!unlocked && userActivated()) unlockBgm();
  else sync();
}

/** 배경음악 끄기(페이드아웃) */
export function stopBgm(): void {
  desired = null;
  current = null;
  if (ctx) fadeOutAll(ctx, FADE);
}

/** 음소거 설정(localStorage에 저장) */
export function setBgmMuted(muted: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch { /* 저장 실패는 무시 */ }
  const c = ctx;
  if (c && master) {
    const now = c.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(muted ? 0 : VOLUME, now + 0.2);
    if (fileMaster) {
      fileMaster.gain.cancelScheduledValues(now);
      fileMaster.gain.setValueAtTime(fileMaster.gain.value, now);
      fileMaster.gain.linearRampToValueAtTime(muted ? 0 : FILE_VOLUME, now + 0.2);
    }
    if (muted) {
      const oldFiles = files;
      files = [];
      setTimeout(() => oldFiles.forEach(dropFile), 300);
      // 스케줄러를 멈추고 곡을 비운다(CPU 쓰지 않기)
      stopTimer();
      const old = players;
      players = [];
      current = null;
      setTimeout(() => old.forEach((p) => p.bus.disconnect()), 400);
    }
  }
  if (!muted) sync();
  listeners.forEach((cb) => cb());
}

/** 음소거 여부(기본 false) */
export function isBgmMuted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

/** useSyncExternalStore용 구독 */
export function subscribeBgmMuted(cb: () => void): () => void {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

/** 첫 사용자 동작에서 호출: 오디오를 깨우고 기다리던 곡 시작 */
export function unlockBgm(): void {
  const c = ensureCtx();
  if (!c) return;
  unlocked = true;
  try {
    if (c.state !== "running" && document.visibilityState !== "hidden") void c.resume().catch(() => undefined);
    // 자동 재생이 막혀 멈춰 있던 파일 곡을 이 터치로 다시
    files.filter((p) => p.stopAt === null && p.el.paused).forEach((p) => void p.el.play().catch(() => undefined));
  } catch { /* 조용히 넘어감 */ }
  sync();
}
