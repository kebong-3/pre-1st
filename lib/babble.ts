/**
 * 말소리 흉내(옹알이): 대사 앞에 아주 짧게 나는 인물의 "첫마디 소리".
 * 기기에 한국어 목소리가 하나뿐이어도 누가 말하는지 귀로 알 수 있게, 목청 떨림과 입 모양(모음 울림)을 흉내 내 직접 그린다.
 * - 목 높이(f0): 아저씨는 낮고, 아이는 높다
 * - 입 크기(size): 몸집이 작을수록 울림이 높아진다(아이 1.3배, 도깨비 0.88배)
 * - 떨림(tremor)·거칢(rough)·숨소리(breath): 할머니·할아버지, 도깨비·꼬마 용, 수줍은 아이
 * 오디오 장치를 쓰지 않는 순수 함수이고, 재생은 lib/sfx.ts의 playVoiceCue가 맡는다.
 */
import { finish, FOLEY_SR, seeded } from "./foley";
import type { VoiceCue } from "./voices";

type Vowel = "a" | "eo" | "o" | "u" | "eu" | "i" | "e" | "m";
/** 모음마다 입안 울림 높이 셋(Hz, 어른 남자 기준) */
const FORMANTS: Record<Vowel, readonly [number, number, number]> = {
  a: [780, 1250, 2600], eo: [600, 960, 2600], o: [430, 780, 2500], u: [340, 850, 2400], eu: [370, 1400, 2450], i: [300, 2200, 2950], e: [490, 1850, 2600],
  m: [270, 1000, 2200], // 입을 다문 콧소리
};

export type Syllable = {
  /** 첫소리: h 숨, k 크·끼, b 바·삐, m 콧소리 */
  on?: "h" | "k" | "b" | "m";
  /** 모음(둘이면 미끄러진다: i→a = 야) */
  v: readonly Vowel[];
  /** 음절 처음·끝 높이(목 높이의 몇 배) */
  p: readonly [number, number];
  /** 길이(초) */
  d: number;
  /** 뒤 쉼(초) */
  gap?: number;
  vol?: number;
};

export type Mouth = {
  /** 목 높이(Hz) */
  f0: number;
  size: number;
  breath: number;
  tremor?: readonly [number, number];
  rough?: number;
  say: readonly Syllable[];
};

/** 인물 첫마디. 주석은 귀로 들리길 바라는 말 */
export const MOUTHS: Record<Exclude<VoiceCue, "none">, Mouth> = {
  // 보리 선생님(어른 남자): "음~ 자."
  teacher: { f0: 122, size: 1, breath: 0.08, say: [{ v: ["m", "eo"], p: [0.95, 1.12], d: 0.2, gap: 0.04 }, { v: ["a", "a"], p: [1.18, 0.92], d: 0.2 }] },
  // 포포(수줍은 여자아이): "저…" 작게 "삐약"
  chirp: { f0: 345, size: 1.32, breath: 0.3, say: [{ v: ["eo"], p: [1, 1.04], d: 0.11, gap: 0.07, vol: 0.55 }, { on: "b", v: ["i", "a"], p: [1.1, 1.45], d: 0.16 }] },
  // 토리 선배(씩씩한 형): "얍 얍!"
  hop: { f0: 208, size: 1.13, breath: 0.05, say: [{ v: ["i", "a"], p: [0.95, 1.25], d: 0.1, gap: 0.045 }, { v: ["i", "a"], p: [1.15, 1.55], d: 0.12 }] },
  // 누리 할아버지: 떨리는 "에—헴"
  ahem: { f0: 98, size: 0.97, breath: 0.22, tremor: [6.2, 0.05], say: [{ v: ["e"], p: [1.08, 1], d: 0.17, gap: 0.05 }, { on: "h", v: ["e", "m"], p: [1.05, 0.82], d: 0.3 }] },
  // 나비 언니: 노래하듯 "냐아~"
  purr: { f0: 242, size: 1.18, breath: 0.08, tremor: [5.4, 0.018], say: [{ on: "m", v: ["i", "a", "o"], p: [0.92, 1.38], d: 0.34 }] },
  // 땡글이(요정): 아주 높은 "아잉"
  bell: { f0: 560, size: 1.55, breath: 0.1, say: [{ v: ["a", "i"], p: [1, 1.3], d: 0.16 }] },
  // 꼬깔이(장난꾸러기 남자아이): "키키!"
  pop: { f0: 300, size: 1.27, breath: 0.12, say: [{ on: "k", v: ["i"], p: [1.15, 1], d: 0.09, gap: 0.03 }, { on: "k", v: ["i"], p: [1.35, 1.1], d: 0.1 }] },
  // 호떡이(우렁찬 꼬마): "어—흥!"
  growl: { f0: 218, size: 1.16, breath: 0.08, rough: 0.35, say: [{ v: ["eo"], p: [0.9, 1.08], d: 0.17, gap: 0.03 }, { on: "h", v: ["eu", "m"], p: [1.22, 0.9], d: 0.22 }] },
  // 방아 할머니: "아이고~"
  warmhum: { f0: 188, size: 1.12, breath: 0.2, tremor: [5.6, 0.045], say: [{ v: ["a", "i"], p: [1.05, 1.22], d: 0.2, gap: 0.02 }, { on: "k", v: ["o"], p: [1.12, 0.84], d: 0.3 }] },
  // 내 펫(아기 동물): "삐?"
  peep: { f0: 700, size: 1.75, breath: 0.1, say: [{ on: "b", v: ["i"], p: [1, 1.35], d: 0.1 }] },
  // 몽글이(꿈 구름): "우우웅~"
  bubble: { f0: 285, size: 1.05, breath: 0.35, tremor: [3.6, 0.05], say: [{ v: ["u", "o", "u"], p: [0.95, 1.1], d: 0.4 }] },
  // 라디오 진행자(밝은 삼촌): "예이!"
  jingle: { f0: 158, size: 1.03, breath: 0.05, say: [{ v: ["i", "e"], p: [1, 1.35], d: 0.15, gap: 0.03 }, { v: ["e", "i"], p: [1.4, 1.1], d: 0.17 }] },
  // 반 친구(여자아이): "히히히"
  giggle: { f0: 372, size: 1.3, breath: 0.25, say: [{ on: "h", v: ["i"], p: [1.1, 1.02], d: 0.075, gap: 0.03 }, { on: "h", v: ["i"], p: [1.2, 1.08], d: 0.075, gap: 0.03 }, { on: "h", v: ["i"], p: [1.05, 0.92], d: 0.09 }] },
  // 다해 도깨비: 아주 굵고 거친 "어하하!"
  goblin: { f0: 84, size: 0.86, breath: 0.1, rough: 0.55, say: [{ v: ["eo"], p: [0.9, 1.15], d: 0.13, gap: 0.02 }, { on: "h", v: ["a"], p: [1.4, 1.2], d: 0.13, gap: 0.025 }, { on: "h", v: ["a"], p: [1.25, 0.85], d: 0.2 }] },
  // 소미 선생님(시원한 어른 여자): 또박또박 "자, 자!"
  nurse: { f0: 218, size: 1.15, breath: 0.05, say: [{ on: "k", v: ["a"], p: [1, 1.08], d: 0.1, gap: 0.06 }, { on: "k", v: ["a"], p: [1.28, 1.02], d: 0.13 }] },
  // 느티 교장 선생님(품위 있는 할머니): 낮고 느린 "호— 호—"
  sage: { f0: 152, size: 1.05, breath: 0.32, tremor: [4.8, 0.04], say: [{ on: "h", v: ["o"], p: [1.18, 1.05], d: 0.23, gap: 0.07 }, { on: "h", v: ["o"], p: [1, 0.82], d: 0.3 }] },
  // 반짝 아저씨(털털한 어른 남자): "허허허"
  haha: { f0: 108, size: 0.95, breath: 0.22, say: [{ on: "h", v: ["eo"], p: [1.28, 1.15], d: 0.13, gap: 0.035 }, { on: "h", v: ["eo"], p: [1.12, 1], d: 0.13, gap: 0.035 }, { on: "h", v: ["eo"], p: [0.98, 0.84], d: 0.17 }] },
  // 콩이(말이 빠른 여자아이): 따다닥 "있잖아!"
  patter: { f0: 335, size: 1.36, breath: 0.08, say: [{ v: ["i"], p: [1, 1.05], d: 0.05, gap: 0.014 }, { on: "k", v: ["a"], p: [1.1, 1.15], d: 0.05, gap: 0.014 }, { on: "b", v: ["a"], p: [1.18, 1.25], d: 0.05, gap: 0.014 }, { v: ["i", "a"], p: [1.3, 1.6], d: 0.09 }] },
  // 사각이(느긋한 남자아이): 한참 "으음……"
  ponder: { f0: 252, size: 1.2, breath: 0.14, say: [{ v: ["eu", "m", "m"], p: [0.96, 0.8], d: 0.48, gap: 0.03 }, { v: ["m"], p: [0.86, 1.02], d: 0.14, vol: 0.7 }] },
  // 매콤이(꼬마 용): "크—아앙!"
  roar: { f0: 268, size: 1.22, breath: 0.16, rough: 0.6, say: [{ on: "k", v: ["eu", "a"], p: [0.8, 1.35], d: 0.24, gap: 0.01 }, { v: ["a", "m"], p: [1.4, 0.95], d: 0.17 }] },
};

export const BABBLE_NAMES = Object.keys(MOUTHS) as Exclude<VoiceCue, "none">[];

/** 이야기하는 동안의 크기(dB). 읽어 주는 목소리보다 한참 작다 */
const LEVEL_DB = -26;
const QUIET: Partial<Record<VoiceCue, number>> = { chirp: -30, peep: -31, bell: -29, bubble: -28, ponder: -28, giggle: -28 };

/** 첫마디 길이(초). brief면 첫 음절만 */
export function babbleSec(cue: Exclude<VoiceCue, "none">, brief = false): number {
  const say = brief ? MOUTHS[cue].say.slice(0, 1) : MOUTHS[cue].say;
  return say.reduce((n, s) => n + ONSET(s) + s.d + (s.gap ?? 0), 0) + 0.05;
}
const ONSET = (s: Syllable) => (s.on === "k" ? 0.03 : s.on === "h" ? 0.035 : s.on === "b" ? 0.012 : s.on === "m" ? 0.04 : 0);

/** 첫마디 소리를 그린다. variant마다 높이·길이가 아주 조금 다르다 */
export function renderBabble(cue: Exclude<VoiceCue, "none">, variant = 0, brief = false, sr = FOLEY_SR): Float32Array {
  const m = MOUTHS[cue];
  const r = seeded(BABBLE_NAMES.indexOf(cue) * 31 + variant * 7 + 3);
  const say = brief ? m.say.slice(0, 1) : m.say;
  const out = new Float32Array(Math.ceil(babbleSec(cue, brief) * sr));
  const pitch = m.f0 * (1 + (r() * 2 - 1) * 0.035);
  // 울림 넷(입안 셋 + 고정된 높은 울림 하나): 차례로 지나는 공명기
  const z = Array.from({ length: 4 }, () => [0, 0]);
  const bw = [80, 100, 150, 260];
  let ph = 0;
  let at = 0;
  let n0 = 0; // 숨소리 거르개
  let glide = 0;
  for (const s of say) {
    const on = ONSET(s);
    const total = Math.floor((on + s.d) * sr);
    const nOn = Math.floor(on * sr);
    const span = total + Math.floor((s.gap ?? 0.04) * sr); // 말이 끝난 뒤 입안에 남는 울림까지
    const c = [0, 0, 0, 0];
    const b = [0, 0, 0, 0];
    const g = [0, 0, 0, 0];
    for (let i = 0; i < span && at + i < out.length; i++) {
      const sec = (at + i) / sr;
      const x = Math.min(1, Math.max(0, (i - nOn) / (total - nOn)));
      if (i % 24 === 0) {
        // 입 모양이 모음에서 모음으로 미끄러진다
        const k = Math.min(0.9999, x * 1.25) * (s.v.length - 1);
        const a = FORMANTS[s.v[Math.floor(k)]];
        const e = FORMANTS[s.v[Math.min(s.v.length - 1, Math.floor(k) + 1)]];
        const w = k % 1;
        for (let j = 0; j < 4; j++) {
          const lip = s.on === "m" || s.on === "b" ? Math.min(1, 0.45 + x * 5) : 1;
          const f = Math.min(sr * 0.45, (j < 3 ? (a[j] + (e[j] - a[j]) * w) * (j === 0 ? lip : 1) : 3500) * m.size);
          const rr = Math.exp((-Math.PI * bw[j] * m.size) / sr);
          b[j] = 2 * rr * Math.cos((Math.PI * 2 * f) / sr);
          c[j] = -rr * rr;
          g[j] = 1 - b[j] - c[j];
        }
      }
      // 목청: 떨림·거칢이 섞인 둥근 펄스
      let f0 = pitch * (s.p[0] + (s.p[1] - s.p[0]) * x);
      if (m.tremor) f0 *= 1 + m.tremor[1] * Math.sin(Math.PI * 2 * m.tremor[0] * sec);
      glide += (r() * 2 - 1 - glide) * 0.02;
      f0 *= 1 + glide * 0.12;
      ph += f0 / sr;
      const p = ph % 1;
      // 천천히 열리고 빠르게 닫힌다(닫힐 때 생기는 높은 결 덕에 작은 휴대폰 스피커에서도 굵은 목소리가 들린다)
      const pulse = (p < 0.42 ? 0.5 - 0.5 * Math.cos((Math.PI * p) / 0.42) : p < 0.58 ? Math.cos((Math.PI * (p - 0.42)) / 0.32) : 0) - 0.31;
      const growl = m.rough ? 1 - m.rough * (Math.floor(ph) % 2 === 0 ? 0 : 1) * 0.8 : 1;
      const air = r() * 2 - 1;
      n0 += (air - n0) * 0.5;
      const voiced = i < nOn ? 0 : Math.min(1, (i - nOn) / (0.018 * sr));
      const rest = Math.max(0, Math.min(1, (total - i) / (0.045 * sr)));
      const body = voiced * rest * (0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, x * 1.1)));
      const hush = s.on === "h" ? 0.5 : s.on === "k" ? 0.55 : s.on === "b" ? 0.45 : 0;
      const puff = i < nOn ? hush * Math.sin((Math.PI * i) / nOn) : 0;
      const wob = m.tremor ? 1 + m.tremor[1] * 5 * Math.sin(Math.PI * 2 * m.tremor[0] * sec + 1) : 1;
      let v = pulse * growl * body * wob + n0 * (m.breath * body * 0.55 + puff * 0.4);
      for (let j = 0; j < 4; j++) {
        const y = g[j] * v + b[j] * z[j][0] + c[j] * z[j][1];
        z[j][1] = z[j][0];
        z[j][0] = y;
        v = y;
      }
      // 입술에서 퍼질 때 높은 결이 살아난다
      out[at + i] = v * (s.vol ?? 1);
    }
    at += s.gap === undefined ? total : span;
  }
  let prev = 0;
  for (let i = 0; i < out.length; i++) {
    const v = out[i];
    out[i] = v - 0.94 * prev;
    prev = v;
  }
  return finish(out, sr, (QUIET[cue] ?? LEVEL_DB) - (brief ? 2 : 0));
}
