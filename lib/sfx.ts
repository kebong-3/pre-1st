/**
 * 짧은 효과음(Web Audio). 파일 없이 음을 만들어 낸다.
 * 지원하지 않거나 막혀 있으면 조용히 넘어간다.
 */
export type Sfx = "pop" | "ding" | "boing" | "tick" | "splash" | "chime" | "drum" | "piano";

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
  try {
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
