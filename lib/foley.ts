/**
 * 소리 공장: 뜯기·아삭·쏴아 같은 손놀이 소리와 칭찬·팡파르 가락을 숫자 배열로 직접 그린다.
 * - 오디오 장치를 쓰지 않는 순수 함수라서 테스트에서 크기·길이·튀는 값을 바로 잴 수 있다.
 * - 이름마다 씨앗(seed)을 바꾸면 결이 조금씩 다른 변주가 나온다(되풀이해도 질리지 않게).
 * - 마지막에 귀로 느끼는 크기를 LOUDNESS에 맞추므로 어떤 소리도 혼자 크거나 작지 않다.
 * 재생은 lib/sfx.ts가 맡는다.
 */

/** 그리는 표본 수(1초). 12kHz 위는 없어서 귀를 찌르지 않고, 약한 기기에서도 금방 그린다 */
export const FOLEY_SR = 24000;

export type FoleyName =
  | "peel" | "squirt" | "crunch" | "slurp" | "snip" | "scribble" | "sharpen" | "wipe" | "flush" | "fire" | "burp" | "magic" | "tray" | "gulp" | "toot"
  | "pop" | "tick" | "click" | "open" | "close" | "ding" | "chime" | "sparkle" | "arrive" | "nom"
  | "find" | "yay" | "discover" | "treasure" | "levelup" | "fanfare"
  | "step0" | "step1" | "step2" | "step3" | "step4";

/**
 * 귀로 느끼는 크기 목표(dB, 가장 큰 0.05초 기준). 자주 나는 소리일수록 작게.
 * 가락 -20 안팎 > 칭찬 -23 > 손놀이 -25 안팎 > 톡 -28 > 틱 -32 > 발소리 -38
 */
export const LOUDNESS: Record<FoleyName, number> = {
  peel: -27, squirt: -26, crunch: -24, slurp: -26, snip: -26, scribble: -30, sharpen: -28, wipe: -29, flush: -25, fire: -24, burp: -25, magic: -23, tray: -25, gulp: -25, toot: -23,
  pop: -27, tick: -31, click: -34, open: -28, close: -28, ding: -23, chime: -23, sparkle: -25, arrive: -26, nom: -26,
  find: -22, yay: -21, discover: -21, treasure: -20, levelup: -20, fanfare: -20,
  step0: -38, step1: -37, step2: -39, step3: -38, step4: -36,
};

/* ---------- 재료 ---------- */

type Rng = () => number;

/** 씨앗이 같으면 늘 같은 값이 나오는 난수 */
export function seeded(seed: number): Rng {
  let a = (seed * 2654435761 + 1013904223) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

type ToneO = {
  f: number;
  to?: number;
  dur: number;
  vol: number;
  /** 올라오는 시간(초) */
  a?: number;
  /** 배음 크기(1배, 2배, 3배 …) */
  h?: readonly number[];
  vib?: readonly [number, number];
  /** 0~1: 이만큼은 크기를 유지하다가 줄어든다(없으면 바로 줄어듦) */
  hold?: number;
};

/** 부드럽게 올라와 사라지는 음 */
function tone(out: Float32Array, sr: number, t: number, o: ToneO) {
  const n = Math.floor(o.dur * sr);
  const i0 = Math.floor(t * sr);
  const a = Math.max(0.002, o.a ?? 0.005);
  const h = o.h ?? [1];
  const ratio = (o.to ?? o.f) / o.f;
  const hold = o.hold ?? 0;
  let ph = 0;
  for (let i = 0; i < n && i0 + i < out.length; i++) {
    const s = i / sr;
    const x = i / n;
    let f = ratio === 1 ? o.f : o.f * ratio ** x;
    if (o.vib) f *= 1 + o.vib[1] * Math.sin(TAU * o.vib[0] * s);
    ph += (TAU * f) / sr;
    const up = s < a ? 0.5 - 0.5 * Math.cos((Math.PI * s) / a) : 1;
    const down = x < hold ? 1 : Math.exp((-4.5 * (x - hold)) / (1 - hold)) * (1 - ((x - hold) / (1 - hold)) ** 4);
    let v = 0;
    for (let k = 0; k < h.length; k++) if (h[k] && f * (k + 1) < sr * 0.45) v += h[k] * Math.sin(ph * (k + 1));
    out[i0 + i] += v * up * down * o.vol;
  }
}

type NoiseO = {
  dur: number;
  f: number;
  to?: number;
  q?: number;
  vol: number;
  kind?: "bp" | "lp" | "hp";
  /** 진행(0~1)에 따른 크기. 없으면 산 모양 */
  env?: (x: number, s: number) => number;
  /** 한 번 더 이 높이(Hz) 위를 깎는다 */
  lp?: number;
};

/** 걸러 낸 잡음(가운데 높이가 미끄러지는 필터) */
function noise(out: Float32Array, sr: number, r: Rng, t: number, o: NoiseO) {
  const n = Math.floor(o.dur * sr);
  const i0 = Math.floor(t * sr);
  const k = 1 / (o.q ?? 0.8);
  const ratio = (o.to ?? o.f) / o.f;
  const env = o.env ?? ((x: number) => Math.sin(Math.PI * x) ** 2);
  const lpA = o.lp ? 1 - Math.exp((-TAU * o.lp) / sr) : 1;
  let z1 = 0;
  let z2 = 0;
  let l = 0;
  let g = 0;
  let a1 = 0;
  for (let i = 0; i < n && i0 + i < out.length; i++) {
    const x = i / n;
    if (i % 16 === 0) {
      g = Math.tan((Math.PI * Math.min(o.f * ratio ** x, sr * 0.45)) / sr);
      a1 = 1 / (1 + g * (g + k));
    }
    const v0 = r() * 2 - 1;
    const v3 = v0 - z2;
    const v1 = a1 * z1 + g * a1 * v3;
    const v2 = z2 + g * v1;
    z1 = 2 * v1 - z1;
    z2 = 2 * v2 - z2;
    const y = o.kind === "lp" ? v2 : o.kind === "hp" ? v0 - k * v1 - v2 : v1 * k;
    l += lpA * (y - l);
    // 처음과 끝 2ms는 늘 0에서 시작해 0으로(틱 잡음 없음)
    const edge = Math.min(1, i / (0.002 * sr), (n - i) / (0.002 * sr));
    out[i0 + i] += l * env(x, i / sr) * edge * o.vol;
  }
}

/** 두드린 물건의 울림: [높이, 사라지는 시간, 크기]들 */
function modal(out: Float32Array, sr: number, t: number, vol: number, modes: readonly (readonly [number, number, number])[]) {
  const i0 = Math.floor(t * sr);
  for (const [f, dec, amp] of modes) {
    if (f > sr * 0.45) continue;
    const n = Math.floor(dec * 5 * sr);
    const w = TAU * (f / sr);
    const c = 2 * Math.cos(w);
    const rr = Math.exp(-1 / (dec * sr));
    // 감쇠 사인 재귀식(사인 함수를 부르지 않아 빠르다)
    let y1 = 0;
    let y2 = -Math.sin(w) / rr;
    for (let i = 0; i < n && i0 + i < out.length; i++) {
      const y = i === 0 ? 0 : c * rr * y1 - rr * rr * y2;
      if (i > 0) y2 = y1;
      y1 = y;
      out[i0 + i] += y * amp * vol * Math.min(1, i / (0.0015 * sr));
      if (i === 0) {
        y1 = 0;
        y2 = -Math.sin(w) / rr;
      }
    }
  }
}

/** 물방울 "퐁": 높아지면서 사라지는 음 */
const drop = (out: Float32Array, sr: number, t: number, f: number, vol: number, dur = 0.07) => tone(out, sr, t, { f, to: f * 1.9, dur, vol, a: 0.003 });

/* 악기: 모두 손바닥만 한 장난감 악단 느낌 */
const wood = (o: Float32Array, sr: number, t: number, m: number, vol: number, len = 1) => {
  const f = hz(m);
  modal(o, sr, t, vol, [[f, 0.16 * len, 1], [f * 3.93, 0.035 * len, 0.2], [f * 9.5, 0.01, 0.05]]);
};
const glock = (o: Float32Array, sr: number, t: number, m: number, vol: number, len = 1) => {
  const f = hz(m);
  modal(o, sr, t, vol, [[f, 0.28 * len, 1], [f * 1.003, 0.24 * len, 0.35], [f * 2.76, 0.07 * len, 0.16], [f * 5.4, 0.025, 0.05]]);
};
const horn = (o: Float32Array, sr: number, t: number, m: number, vol: number, dur: number) => {
  // 부드러운 금관: 음이 피어날 때 배음이 조금 뒤에 따라온다
  const f = hz(m);
  tone(o, sr, t, { f, dur, vol, a: 0.03, hold: 0.6, h: [1, 0.55, 0.3], vib: [5.2, 0.003] });
  tone(o, sr, t + 0.015, { f: f * 1.003, dur: dur * 0.9, vol: vol * 0.45, a: 0.06, hold: 0.55, h: [0.6, 0.4, 0.35, 0.22, 0.12] });
};
const pad = (o: Float32Array, sr: number, t: number, ms: readonly number[], vol: number, dur: number) => {
  for (const m of ms) for (const d of [0.998, 1.002]) tone(o, sr, t, { f: hz(m) * d, dur, vol: vol * 0.5, a: 0.12, hold: 0.5, h: [1, 0.25, 0.1] });
};
const timp = (o: Float32Array, sr: number, r: Rng, t: number, m: number, vol: number) => {
  tone(o, sr, t, { f: hz(m) * 1.06, to: hz(m), dur: 0.55, vol, a: 0.003, h: [1, 0.35, 0.12] });
  noise(o, sr, r, t, { kind: "lp", f: 500, dur: 0.05, vol: vol * 0.7, env: (x) => 1 - x });
};
const cymbal = (o: Float32Array, sr: number, r: Rng, t: number, vol: number, dur: number, swell = false) =>
  noise(o, sr, r, t, { kind: "hp", f: 4200, lp: 7500, dur, vol, env: swell ? (x) => x * x * (x > 0.94 ? (1 - x) / 0.06 : 1) : (x) => Math.exp(-4.5 * x) * (1 - x) });

/* ---------- 소리마다의 그림 ---------- */

type Draw = { dur: number; draw: (o: Float32Array, sr: number, r: Rng, i: number) => void };
const pick = <T,>(list: readonly T[], i: number): T => list[((i % list.length) + list.length) % list.length];

const FOLEY: Record<FoleyName, Draw> = {
  // 찌이익—톡: 붙은 것이 잘게 떨어지며 점점 촘촘·높아지고, 끝에 톡 떨어진다
  peel: {
    dur: 0.5,
    draw: (o, sr, r) => {
      const len = 0.34 + r() * 0.05;
      let t = 0.005;
      while (t < len) {
        const x = t / len;
        const f = 900 + 1500 * x + r() * 500;
        modal(o, sr, t, 0.16 + 0.2 * x + r() * 0.15, [[f, 0.004, 1], [f * 1.9, 0.0025, 0.45]]);
        t += (0.013 - 0.008 * x) * (0.6 + r() * 0.8);
      }
      noise(o, sr, r, 0, { f: 1100, to: 2700, q: 1.1, dur: len, vol: 0.42, lp: 5000, env: (x) => (0.25 + 0.75 * x) * Math.min(1, x * 12) * (1 - x ** 8) });
      tone(o, sr, len, { f: 420, to: 760, dur: 0.08, vol: 0.55, a: 0.003 });
    },
  },
  // 쭈우욱—뿅: 말랑한 튜브에서 밀려 나온다
  squirt: {
    dur: 0.56,
    draw: (o, sr, r) => {
      const wob = 24 + r() * 8;
      noise(o, sr, r, 0, { f: 420, to: 1300, q: 2.2, dur: 0.38, vol: 0.9, lp: 3000, env: (x, s) => Math.sin(Math.PI * Math.min(1, x * 1.1)) * (0.62 + 0.38 * Math.sin(TAU * wob * s)) });
      tone(o, sr, 0.02, { f: 260, to: 560, dur: 0.36, vol: 0.2, a: 0.08, hold: 0.7, h: [1, 0.3], vib: [wob, 0.05] });
      drop(o, sr, 0.39, 480 + r() * 90, 0.62, 0.09);
      drop(o, sr, 0.46, 760 + r() * 120, 0.22, 0.05);
    },
  },
  // 아삭! 와삭: 단단한 것이 한 번에 갈라지고 부스러기가 따라온다
  crunch: {
    dur: 0.42,
    draw: (o, sr, r) => {
      const bite = (t0: number, amp: number, n: number, span: number) => {
        for (let i = 0; i < n; i++) {
          const d = r() ** 2.2 * span;
          const f = 700 + r() * 2300;
          modal(o, sr, t0 + d, amp * (1 - (d / span) * 0.75) * (0.4 + r() * 0.6), [[f, 0.006, 1], [f * 1.7, 0.003, 0.5]]);
        }
        noise(o, sr, r, t0, { f: 1500, to: 900, q: 0.6, dur: span * 0.8, vol: amp * 0.9, lp: 5500, env: (x) => Math.exp(-6 * x) });
        tone(o, sr, t0, { f: 210, to: 130, dur: 0.07, vol: amp * 0.7, a: 0.002 });
      };
      bite(0.002, 0.6, 26, 0.13);
      bite(0.17 + r() * 0.03, 0.3, 16, 0.12);
      bite(0.29 + r() * 0.02, 0.14, 8, 0.08);
    },
  },
  // 후루루룩—쪽: 숨을 들이켜며 물방울이 구른다
  slurp: {
    dur: 0.72,
    draw: (o, sr, r) => {
      const wob = 19 + r() * 5;
      const flutter = (x: number, s: number) => Math.min(1, x * 6) * (1 - x ** 6) * (0.5 + 0.5 * Math.abs(Math.sin(Math.PI * wob * s * (1 + 0.35 * x))));
      noise(o, sr, r, 0, { f: 520, to: 1700, q: 3, dur: 0.52, vol: 1, lp: 4200, env: flutter });
      noise(o, sr, r, 0, { f: 1500, to: 2900, q: 3, dur: 0.52, vol: 0.4, lp: 4800, env: flutter });
      for (let t = 0.03; t < 0.5; t += 0.035 + r() * 0.03) drop(o, sr, t, 320 + 700 * t + r() * 260, 0.13 + r() * 0.1, 0.045);
      tone(o, sr, 0.56, { f: 620, to: 1250, dur: 0.06, vol: 0.38, a: 0.002 });
      noise(o, sr, r, 0.56, { f: 1800, q: 2, dur: 0.03, vol: 0.25, env: (x) => 1 - x });
    },
  },
  // 싸악—둑: 종이가 밀리다가 두 날이 만난다
  snip: {
    dur: 0.26,
    draw: (o, sr, r) => {
      const c = 0.1 + r() * 0.025;
      noise(o, sr, r, 0, { f: 1700, to: 3300, q: 1.3, dur: c, vol: 0.55, lp: 5200, env: (x) => x ** 1.4 * (1 - x ** 12) });
      const v = 0.96 + r() * 0.08;
      modal(o, sr, c, 0.42, [[1480 * v, 0.018, 1], [2310 * v, 0.014, 0.6], [3750 * v, 0.008, 0.25], [420, 0.012, 0.8]]);
      noise(o, sr, r, c + 0.006, { f: 1100, q: 0.8, dur: 0.05, vol: 0.4, lp: 3500, env: (x) => Math.exp(-5 * x) });
    },
  },
  // 사각사각: 종이 결 위를 연필심이 왔다 갔다
  scribble: {
    dur: 0.5,
    draw: (o, sr, r, i) => {
      const n = pick([4, 3, 5, 4], i);
      let t = 0;
      for (let k = 0; k < n; k++) {
        const d = (0.42 / n) * (0.85 + r() * 0.25);
        const up = k % 2 === 0;
        let grain = 1;
        noise(o, sr, r, t, {
          f: up ? 1500 : 2100, to: up ? 2300 : 1400, q: 1.2, dur: d, vol: up ? 0.9 : 0.65, lp: 4200,
          env: (x) => {
            grain += (0.35 + r() * 1.3 - grain) * 0.05;
            return Math.sin(Math.PI * x) ** 0.7 * grain;
          },
        });
        noise(o, sr, r, t, { kind: "lp", f: 330, dur: d, vol: 0.7 });
        t += d + 0.012;
      }
    },
  },
  // 도로로록: 손잡이가 돌며 나무 몸통이 달달 울린다
  sharpen: {
    dur: 0.6,
    draw: (o, sr, r) => {
      const rate = 25 + r() * 5;
      for (let t = 0, k = 0; t < 0.54; k++) {
        const x = t / 0.54;
        const a = Math.sin(Math.PI * Math.min(1, x * 1.15)) * (k % 4 === 0 ? 1 : 0.6);
        modal(o, sr, t, 0.3 * a, [[430 + r() * 40, 0.012, 1], [980 + r() * 90, 0.007, 0.6], [2300, 0.003, 0.25]]);
        t += (1 / rate) * (0.9 + r() * 0.2);
      }
      noise(o, sr, r, 0, { f: 1000, to: 1500, q: 1.4, dur: 0.54, vol: 0.55, lp: 3600, env: (x, s) => Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.sin(TAU * 5.5 * s)) });
    },
  },
  // 쓱—싹—: 폭신한 천이 두 번 지나간다
  wipe: {
    dur: 0.56,
    draw: (o, sr, r) => {
      const v = 0.92 + r() * 0.16;
      noise(o, sr, r, 0, { f: 650 * v, to: 1350 * v, q: 0.9, dur: 0.25, vol: 1, lp: 2600, env: (x) => Math.sin(Math.PI * x ** 0.7) ** 1.3 });
      noise(o, sr, r, 0.27, { f: 1250 * v, to: 560 * v, q: 0.9, dur: 0.27, vol: 0.85, lp: 2400, env: (x) => Math.sin(Math.PI * x ** 0.7) ** 1.3 });
    },
  },
  // 달칵—쏴아아—꼬로록
  flush: {
    dur: 2.3,
    draw: (o, sr, r) => {
      modal(o, sr, 0.002, 0.45, [[310, 0.02, 1], [840, 0.01, 0.5]]);
      const swirl = (x: number, s: number) => Math.min(1, x * 7) * (1 - x) ** 0.8 * (0.8 + 0.2 * Math.sin(TAU * (2.5 + 4 * x) * s));
      noise(o, sr, r, 0.05, { kind: "lp", f: 2300, to: 650, dur: 1.75, vol: 0.75, lp: 3600, env: swirl });
      noise(o, sr, r, 0.05, { f: 900, to: 420, q: 1.6, dur: 1.75, vol: 0.9, env: swirl });
      for (let t = 1.15; t < 2.15; t += 0.055 + r() * 0.07) drop(o, sr, t, 420 - 170 * (t - 1.15) + r() * 120, 0.32 * (1 - (t - 1.15) * 0.65), 0.08);
      tone(o, sr, 1.95, { f: 190, to: 330, dur: 0.2, vol: 0.45, a: 0.02, h: [1, 0.3], vib: [17, 0.09] });
    },
  },
  // 뿅—화르륵: 꼬마 용의 작은 불. 무섭지 않게 짧고 폭신하게
  fire: {
    dur: 0.95,
    draw: (o, sr, r) => {
      tone(o, sr, 0, { f: 260, to: 640, dur: 0.1, vol: 0.4, a: 0.005, h: [1, 0.2] });
      const fl = 13 + r() * 5;
      noise(o, sr, r, 0.05, { kind: "lp", f: 420, to: 1500, dur: 0.2, vol: 1, env: (x) => x ** 1.5 * (x > 0.9 ? (1 - x) * 10 : 1) });
      noise(o, sr, r, 0.22, { kind: "lp", f: 1700, to: 380, dur: 0.68, vol: 1.1, lp: 3200, env: (x, s) => (1 - x) ** 1.6 * Math.min(1, x * 20) * (0.68 + 0.32 * Math.sin(TAU * fl * s + Math.sin(TAU * 4.3 * s) * 2)) });
      tone(o, sr, 0.1, { f: 95, to: 60, dur: 0.6, vol: 0.4, a: 0.09, h: [1, 0.4] });
      for (let k = 0; k < 11; k++) modal(o, sr, 0.24 + r() * 0.55, 0.1 + r() * 0.16, [[900 + r() * 1700, 0.004, 1]]);
    },
  },
  // 꺼—억: 작은 배에서 나는 귀여운 소리(개구리처럼 둥글게)
  burp: {
    dur: 0.46,
    draw: (o, sr, r) => {
      const base = 150 + r() * 25;
      const n = Math.floor(0.4 * sr);
      let next = 0;
      for (let i = 0; i < n; ) {
        const x = i / n;
        const f0 = base * (x < 0.25 ? 0.8 + 0.9 * x : 1.02 - 0.42 * (x - 0.25)) * (0.95 + r() * 0.1);
        const a = Math.min(1, x * 9) * (1 - x ** 3) * (0.8 + 0.2 * r());
        modal(o, sr, i / sr, 0.24 * a, [[430 + 330 * Math.sin(Math.PI * x), 0.0075, 1], [1050 + 250 * x, 0.004, 0.45], [f0, 0.012, 0.8]]);
        next = Math.floor(sr / f0);
        i += next;
      }
      drop(o, sr, 0.39, 300, 0.24, 0.06);
    },
  },
  // 뿌우우웅: 풍선 주둥이가 떨며 바람이 빠진다(높게 시작해 출렁이며 내려가다 끝에 뽀옥)
  toot: {
    dur: 1.35,
    draw: (o, sr, r) => {
      const base = 250 + r() * 40;
      const wob = 7 + r() * 3;
      const n = Math.floor(1.15 * sr);
      for (let i = 0; i < n; ) {
        const x = i / n;
        const f0 = base * (1.25 - 0.62 * x) * (1 + 0.13 * Math.sin(TAU * wob * x) * (0.4 + x)) * (0.97 + r() * 0.06);
        const a = Math.min(1, x * 14) * (1 - x ** 4) * (0.75 + 0.25 * Math.sin(TAU * wob * 1.7 * x));
        modal(o, sr, i / sr, 0.2 * a, [[620 + 260 * Math.sin(Math.PI * x), 0.0055, 1], [1500 - 350 * x, 0.0028, 0.4], [f0 * 2, 0.006, 0.55]]);
        i += Math.max(8, Math.floor(sr / f0));
      }
      drop(o, sr, 1.18, 420, 0.3, 0.07);
    },
  },
  // 뚝! 딱! 뾰로롱: 다해의 방망이(나무 두 번 + 휘청이는 요술 + 별가루)
  magic: {
    dur: 1.25,
    draw: (o, sr, r, i) => {
      for (const [t, m] of [[0, 55], [0.16, 62]] as const) {
        const f = hz(m);
        modal(o, sr, t, 0.75, [[f, 0.035, 1], [f * 2.6, 0.02, 0.5], [f * 4.9, 0.008, 0.2]]);
      }
      tone(o, sr, 0.3, { f: 420, to: 1250, dur: 0.42, vol: 0.14, a: 0.05, hold: 0.6, vib: [9, 0.045], h: [1, 0.15] });
      const run = pick([[72, 76, 79, 84, 88, 91], [74, 79, 81, 86, 88, 93], [72, 79, 76, 84, 81, 91]], i);
      run.forEach((m, k) => glock(o, sr, 0.36 + k * 0.062 + r() * 0.008, m, 0.2, 0.9));
    },
  },
  // 달그락—챙: 스테인리스 식판. 높은 쇳소리는 낮춰서
  tray: {
    dur: 0.6,
    draw: (o, sr, r) => {
      const clank = (t: number, vol: number, v: number) => {
        modal(o, sr, t, vol, [[395 * v, 0.05, 0.8], [715 * v, 0.07, 0.9], [1180 * v, 0.06, 0.55], [1730 * v, 0.045, 0.35], [2620 * v, 0.03, 0.14]]);
        noise(o, sr, r, t, { f: 1500, q: 0.8, dur: 0.02, vol: vol * 0.6, lp: 3500, env: (x) => 1 - x });
        tone(o, sr, t, { f: 170, to: 120, dur: 0.06, vol: vol * 0.8, a: 0.002 });
      };
      clank(0, 0.42, 1);
      clank(0.085 + r() * 0.02, 0.2, 1.12);
      clank(0.15 + r() * 0.03, 0.3, 0.94);
    },
  },
  // 꿀—꺽: 목으로 넘어가는 두 번
  gulp: {
    dur: 0.38,
    draw: (o, sr, r) => {
      const v = 0.92 + r() * 0.16;
      tone(o, sr, 0, { f: 330 * v, to: 150 * v, dur: 0.13, vol: 0.7, a: 0.01, h: [1, 0.35, 0.12] });
      noise(o, sr, r, 0.02, { f: 520, q: 2.5, dur: 0.08, vol: 0.3 });
      tone(o, sr, 0.17, { f: 190 * v, to: 500 * v, dur: 0.15, vol: 0.85, a: 0.006, h: [1, 0.3] });
      drop(o, sr, 0.27, 620 * v, 0.13, 0.05);
    },
  },

  // 톡: 물방울 + 작은 나무. 변주는 모두 도레미솔라라서 잇달아 눌러도 가락이 된다
  pop: {
    dur: 0.2,
    draw: (o, sr, _r, i) => {
      const m = pick([72, 76, 74, 79, 76, 81], i);
      tone(o, sr, 0, { f: hz(m) * 0.72, to: hz(m), dur: 0.07, vol: 0.55, a: 0.003 });
      wood(o, sr, 0.012, m, 0.42, 0.45);
    },
  },
  tick: { dur: 0.09, draw: (o, sr, _r, i) => modal(o, sr, 0, 0.5, [[pick([784, 880, 659], i), 0.012, 1], [pick([2090, 2300, 1900], i), 0.005, 0.3]]) },
  click: { dur: 0.06, draw: (o, sr, _r, i) => modal(o, sr, 0, 0.5, [[pick([560, 620, 520], i), 0.007, 1], [1500, 0.003, 0.35]]) },
  open: {
    dur: 0.34,
    draw: (o, sr, r) => {
      noise(o, sr, r, 0, { f: 500, to: 1100, q: 0.9, dur: 0.16, vol: 0.2, lp: 2500 });
      wood(o, sr, 0.02, 67, 0.4, 0.5);
      wood(o, sr, 0.09, 74, 0.4, 0.6);
    },
  },
  close: {
    dur: 0.34,
    draw: (o, sr, r) => {
      noise(o, sr, r, 0, { f: 1000, to: 450, q: 0.9, dur: 0.16, vol: 0.2, lp: 2500 });
      wood(o, sr, 0.02, 74, 0.38, 0.5);
      wood(o, sr, 0.09, 67, 0.42, 0.6);
    },
  },
  // 딩동(칭찬): 나무 건반 위에 작은 종을 얹었다
  ding: {
    dur: 0.95,
    draw: (o, sr, _r, i) =>
      pick([[79, 84], [76, 84], [81, 84], [79, 88]], i).forEach((m, k) => {
        wood(o, sr, k * 0.1, m - 12, 0.32, 1.3);
        glock(o, sr, k * 0.1, m, 0.24 + k * 0.06, 0.8);
      }),
  },
  // 한 단계 완료: 화음이 손가락처럼 차례로 펼쳐진다
  chime: {
    dur: 1.25,
    draw: (o, sr, r, i) => {
      const c = pick([[72, 76, 79, 84], [69, 72, 77, 81], [71, 74, 79, 83], [72, 77, 81, 84]], i);
      c.forEach((m, k) => {
        glock(o, sr, k * 0.085 + r() * 0.006, m, 0.24, 0.95);
        wood(o, sr, k * 0.085, m - 12, 0.18, 1.6);
      });
      pad(o, sr, 0.05, [c[0] - 12, c[2] - 12], 0.07, 1);
    },
  },
  sparkle: {
    dur: 0.85,
    draw: (o, sr, r, i) =>
      pick([[84, 91, 88, 96, 93], [86, 88, 93, 91, 98], [88, 84, 91, 93, 96]], i).forEach((m, k) => glock(o, sr, k * 0.055 + r() * 0.012, m, 0.25 - k * 0.025, 0.55)),
  },
  arrive: {
    dur: 0.7,
    draw: (o, sr, _r, i) => {
      wood(o, sr, 0, pick([67, 69, 67], i), 0.35, 1.2);
      wood(o, sr, 0.1, 72, 0.4, 1.4);
      glock(o, sr, 0.1, pick([84, 84, 88], i), 0.09, 0.7);
    },
  },
  // 냠냠: 오물오물 볼 안에서
  nom: {
    dur: 0.52,
    draw: (o, sr, r) => {
      for (let k = 0; k < 3; k++) {
        const t = k * 0.155 + r() * 0.012;
        const v = 0.94 + r() * 0.12;
        tone(o, sr, t, { f: 210 * v, to: 330 * v, dur: 0.055, vol: 0.4, a: 0.01, h: [1, 0.5, 0.2] });
        tone(o, sr, t + 0.045, { f: 340 * v, to: 190 * v, dur: 0.09, vol: 0.6, a: 0.012, h: [1, 0.45, 0.15] });
        noise(o, sr, r, t + 0.04, { f: 900, q: 1.5, dur: 0.06, vol: 0.22, lp: 2200 });
      }
    },
  },

  // 뾰로롱! 찾았다
  find: {
    dur: 1.05,
    draw: (o, sr) => {
      [72, 74, 76, 79, 81, 84].forEach((m, k) => wood(o, sr, k * 0.045, m, 0.2 + k * 0.03, 1));
      glock(o, sr, 0.27, 84, 0.3);
      glock(o, sr, 0.36, 88, 0.3, 1.1);
    },
  },
  // 빰- 빠밤! 얏호
  yay: {
    dur: 1.35,
    draw: (o, sr, r) => {
      horn(o, sr, 0, 67, 0.14, 0.13);
      horn(o, sr, 0.15, 67, 0.12, 0.1);
      for (const m of [64, 67, 72]) horn(o, sr, 0.28, m, 0.13, 0.62);
      timp(o, sr, r, 0.28, 48, 0.3);
      [79, 84, 88].forEach((m, k) => glock(o, sr, 0.28 + k * 0.07, m, 0.17));
      for (const t of [0.52, 0.68, 0.84]) for (let k = 0; k < 3; k++) noise(o, sr, r, t + k * 0.009 + r() * 0.004, { f: 1300 + r() * 500, q: 1.1, dur: 0.06, vol: 0.3, lp: 4000, env: (x) => Math.exp(-6 * x) });
    },
  },
  // 어? …우와! (궁금한 화음이 환하게 풀린다)
  discover: {
    dur: 2,
    draw: (o, sr, r) => {
      pad(o, sr, 0, [57, 61, 65], 0.1, 0.6);
      [69, 73, 77].forEach((m, k) => glock(o, sr, k * 0.12, m, 0.17, 0.8));
      cymbal(o, sr, r, 0.12, 0.05, 0.36, true);
      pad(o, sr, 0.46, [53, 60, 64, 69], 0.12, 1.4);
      [77, 81, 84, 88, 91].forEach((m, k) => glock(o, sr, 0.46 + k * 0.075, m, 0.2, 1.3));
      wood(o, sr, 0.46, 65, 0.3, 1.8);
    },
  },
  // 보물: 파-솔-도로 걸어 올라가 활짝
  treasure: {
    dur: 2.7,
    draw: (o, sr, r) => {
      const steps: [number, number[], number[]][] = [[0, [53, 57, 60], [77, 81, 84]], [0.42, [55, 59, 62], [79, 83, 86]], [0.84, [48, 55, 64], [84, 88, 91, 96]]];
      for (const [t, low, high] of steps) {
        pad(o, sr, t, low, 0.13, t > 0.8 ? 1.7 : 0.5);
        high.forEach((m, k) => glock(o, sr, t + k * 0.09, m, 0.17, 1.2));
        wood(o, sr, t, low[0] + 12, 0.34, 1.6);
      }
      for (const m of [60, 64, 67]) horn(o, sr, 0.84, m, 0.08, 1.1);
      timp(o, sr, r, 0.84, 48, 0.32);
      cymbal(o, sr, r, 0.84, 0.07, 1.3);
    },
  },
  // 쑥쑥 자라기: 계단을 오르듯 부풀어 오르다 환하게
  levelup: {
    dur: 2.9,
    draw: (o, sr, r) => {
      [60, 62, 64, 65, 67, 69, 71].forEach((m, k) => {
        wood(o, sr, k * 0.1, m, 0.22 + k * 0.025, 1);
        glock(o, sr, k * 0.1, m + 12, 0.08 + k * 0.012, 0.6);
      });
      pad(o, sr, 0, [48, 55], 0.12, 0.85);
      cymbal(o, sr, r, 0.2, 0.09, 0.52, true);
      for (const m of [60, 64, 67, 72]) horn(o, sr, 0.72, m, 0.1, 1.3);
      pad(o, sr, 0.72, [48, 60, 64, 67], 0.1, 1.9);
      timp(o, sr, r, 0.72, 48, 0.36);
      cymbal(o, sr, r, 0.72, 0.07, 1.4);
      [84, 88, 91, 96].forEach((m, k) => glock(o, sr, 0.76 + k * 0.08, m, 0.15, 1.2));
    },
  },
  // 팡파르: 빰빰빰 빠암— 빠암 빠암 빠아암—
  fanfare: {
    dur: 3.9,
    draw: (o, sr, r) => {
      const brass = (t: number, ms: number[], d: number, v = 0.11) => ms.forEach((m) => horn(o, sr, t, m, v, d));
      for (const t of [0, 0.14, 0.28]) brass(t, [60, 64, 67], 0.12, 0.09);
      brass(0.42, [60, 64, 72], 0.5);
      brass(0.98, [60, 65, 69], 0.3);
      brass(1.32, [62, 67, 71], 0.3);
      brass(1.66, [64, 67, 72, 76], 1.6, 0.11);
      pad(o, sr, 0.42, [48, 55], 0.12, 0.6);
      pad(o, sr, 0.98, [53, 60], 0.12, 0.36);
      pad(o, sr, 1.32, [55, 62], 0.12, 0.36);
      pad(o, sr, 1.66, [48, 55, 64], 0.13, 2);
      timp(o, sr, r, 0.42, 48, 0.3);
      timp(o, sr, r, 0.98, 41, 0.24);
      for (const t of [1.32, 1.44, 1.56]) timp(o, sr, r, t, 43, 0.17);
      timp(o, sr, r, 1.66, 48, 0.36);
      cymbal(o, sr, r, 1.3, 0.07, 0.36, true);
      cymbal(o, sr, r, 1.66, 0.09, 1.6);
      [84, 88, 91, 96, 100].forEach((m, k) => glock(o, sr, 1.72 + k * 0.085, m, 0.12, 1.3));
    },
  },

  // 발소리: 뒤꿈치 "톡" 다음 앞꿈치가 살짝(풀·돌길·모래·눈·나무)
  step0: {
    dur: 0.17,
    draw: (o, sr, r) => {
      tone(o, sr, 0, { f: 135, to: 90, dur: 0.07, vol: 0.6, a: 0.005 });
      noise(o, sr, r, 0.005, { f: 700 + r() * 250, q: 0.7, dur: 0.1, vol: 0.55, lp: 1900 });
      noise(o, sr, r, 0.06, { f: 1300 + r() * 400, q: 0.8, dur: 0.07, vol: 0.2, lp: 2600 });
    },
  },
  step1: {
    dur: 0.14,
    draw: (o, sr, r) => {
      modal(o, sr, 0, 0.6, [[185 + r() * 25, 0.014, 1], [520 + r() * 70, 0.008, 0.45]]);
      noise(o, sr, r, 0.002, { f: 900, q: 0.8, dur: 0.035, vol: 0.4, lp: 2400, env: (x) => Math.exp(-4 * x) });
      noise(o, sr, r, 0.055, { f: 1200, q: 0.8, dur: 0.045, vol: 0.2, lp: 2600 });
    },
  },
  step2: {
    dur: 0.22,
    draw: (o, sr, r) => {
      tone(o, sr, 0, { f: 105, to: 75, dur: 0.08, vol: 0.4, a: 0.012 });
      noise(o, sr, r, 0, { kind: "lp", f: 1100 + r() * 250, to: 600, dur: 0.18, vol: 0.8, env: (x) => Math.sin(Math.PI * x ** 0.6) });
    },
  },
  step3: {
    dur: 0.2,
    draw: (o, sr, r) => {
      tone(o, sr, 0, { f: 120, to: 85, dur: 0.08, vol: 0.45, a: 0.008 });
      for (let k = 0; k < 9; k++) modal(o, sr, 0.01 + k * 0.013 + r() * 0.006, 0.12 + r() * 0.12, [[650 + k * 60 + r() * 260, 0.006, 1]]);
      noise(o, sr, r, 0.01, { f: 1100, q: 0.8, dur: 0.13, vol: 0.3, lp: 2400 });
    },
  },
  step4: {
    dur: 0.18,
    draw: (o, sr, r) => {
      const v = 0.94 + r() * 0.12;
      modal(o, sr, 0, 0.7, [[205 * v, 0.022, 1], [390 * v, 0.014, 0.5], [860 * v, 0.006, 0.2]]);
      modal(o, sr, 0.06, 0.2, [[250 * v, 0.014, 1], [560 * v, 0.008, 0.4]]);
    },
  },
};

export const FOLEY_NAMES = Object.keys(FOLEY) as FoleyName[];

/* ---------- 마무리 ---------- */

/** 귀로 느끼는 크기(dB): 낮은 소리는 덜, 2kHz 위는 조금 더 들리는 귀에 맞춰 잰 가장 큰 0.05초 */
export function loudnessOf(x: ArrayLike<number>, sr: number): number {
  const w = Math.max(1, Math.floor(sr * 0.05));
  const aL = 1 - Math.exp((-TAU * 110) / sr);
  const aH = 1 - Math.exp((-TAU * 2000) / sr);
  let lo = 0;
  let mid = 0;
  let sum = 0;
  let best = 0;
  const ring = new Float32Array(w);
  for (let i = 0; i < x.length; i++) {
    lo += aL * (x[i] - lo);
    const a = x[i] - lo;
    mid += aH * (a - mid);
    const y = a + 0.5 * (a - mid);
    const e = y * y;
    sum += e - ring[i % w];
    ring[i % w] = e;
    if (sum > best) best = sum;
  }
  return 10 * Math.log10(best / w + 1e-12);
}

/** 크기를 목표에 맞추고, 튀는 꼭대기는 둥글게, 끝은 0으로 */
export function finish(x: Float32Array, sr: number, targetDb: number): Float32Array {
  let dc = 0;
  for (let i = 0; i < x.length; i++) {
    // 아주 낮은 웅웅거림(휴대폰에서 안 들리고 스피커만 떨림)을 뺀다
    dc += (x[i] - dc) * ((TAU * 40) / sr);
    x[i] -= dc;
  }
  const g = 10 ** ((targetDb - loudnessOf(x, sr)) / 20);
  // 끝은 길이의 1할에 걸쳐 스르르(울림이 뚝 끊기지 않게)
  const tail = Math.max(Math.floor(sr * 0.012), Math.floor(x.length * 0.1));
  for (let i = 0; i < x.length; i++) {
    const v = x[i] * g;
    const a = Math.abs(v);
    const soft = a < 0.35 ? v : Math.sign(v) * (0.35 + 0.35 * Math.tanh((a - 0.35) / 0.35));
    x[i] = soft * Math.min(1, i / 24, (x.length - 1 - i) / tail);
  }
  return x;
}

/** 소리 하나를 그린다. variant가 다르면 결이 조금 다른 같은 소리 */
export function renderFoley(name: FoleyName, variant = 0, sr = FOLEY_SR): Float32Array {
  const d = FOLEY[name];
  const out = new Float32Array(Math.ceil(d.dur * sr));
  d.draw(out, sr, seeded(FOLEY_NAMES.indexOf(name) * 97 + variant * 13 + 5), variant);
  return finish(out, sr, LOUDNESS[name]);
}
