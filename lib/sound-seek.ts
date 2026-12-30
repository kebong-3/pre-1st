/**
 * 톡톡이의 소리 찾기(계산만): 마을에 보이지 않는 것 셋이 차례로 숨어 소리만 낸다.
 * 가까워질수록 소리가 크고 잦아지고, 오른쪽에 있으면 오른쪽에서 들린다.
 * 점수·시간 제한 없음. 소리를 못 듣는 때에도 놀 수 있게 화면의 귀 그림이 똑같은 것을 알려 준다.
 */
import { fits } from "./hide";
import type { Sfx } from "./sfx";
import { dist, FOUNTAIN, type Vec2 } from "./village";

export type HiddenSound = { id: string; sfx: Sfx; emoji: string; sound: string; found: string };

export const HIDDEN_SOUNDS: HiddenSound[] = [
  { id: "bubble", sfx: "bubble", emoji: "🫧", sound: "보글보글", found: "비눗방울이 목욕하고 있었어! 보글보글!" },
  { id: "squeak", sfx: "squeak", emoji: "🦆", sound: "삑삑", found: "삑삑 오리 인형! 밟은 거 아니지?" },
  { id: "drum", sfx: "drum", emoji: "🥁", sound: "둥둥", found: "북이 혼자 둥둥! 배가 고팠나 봐!" },
  { id: "bell", sfx: "ding", emoji: "🔔", sound: "땡땡", found: "땡글이 동생 방울이야! 길을 잃었대!" },
  { id: "toot", sfx: "toot", emoji: "🎺", sound: "뿌우", found: "나팔이 방귀를… 아니, 노래를 했대!" },
  { id: "crunch", sfx: "crunch", emoji: "🥕", sound: "아삭아삭", found: "당근이 당근을 먹고 있었어! 어라?" },
  { id: "zip", sfx: "zip", emoji: "🎒", sound: "지이익", found: "책가방이 하품하는 소리였어! 지이익!" },
  { id: "clap", sfx: "clap", emoji: "🧤", sound: "짝짝", found: "장갑 두 짝이 만나서 손뼉을 쳤대!" },
  { id: "tick", sfx: "tick", emoji: "⏰", sound: "똑딱", found: "시계가 술래였어! 똑딱, 들켰다!" },
];
export const SEEK_COUNT = 3;
/** 이만큼 가까이 가면 찾는다 */
export const SOUND_REACH = 2.6;
/** 소리가 들리기 시작하는 거리(더 멀어도 아주 작게는 들린다) */
const FAR = 24;

export type HiddenThing = HiddenSound & { pos: Vec2 };

/** 셋을 고른다: 첫 번째는 가깝게, 다음 것은 앞의 것에서 9~18칸 */
export function pickSounds(from: Vec2, rand: () => number = Math.random): HiddenThing[] {
  const bag = [...HIDDEN_SOUNDS];
  const out: HiddenThing[] = [];
  let at = from;
  for (let tries = 0; tries < 1200 && out.length < SEEK_COUNT; tries++) {
    const a = rand() * Math.PI * 2;
    // 오래 못 찾으면 분수 둘레에서 고른다(섬이나 다리 끝에서 시작했을 때)
    const c = tries > 500 ? FOUNTAIN.pos : at;
    const r = out.length === 0 ? 8 + rand() * 4 : 9 + rand() * 9;
    const p: Vec2 = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
    if (dist(p, at) < 7 || out.some((o) => dist(o.pos, p) < 6) || !fits(at, p)) continue;
    out.push({ ...bag.splice(Math.floor(rand() * bag.length), 1)[0], pos: p });
    at = p;
  }
  return out;
}

export type Heard = {
  /** 0(멀다)~1(바로 옆) */
  near: number;
  gain: number;
  /** -1(왼쪽)~1(오른쪽) */
  pan: number;
  /** 다음 소리까지 ms */
  gap: number;
};
/** 그 자리에서 소리가 어떻게 들리는지 */
export function hearAt(me: Vec2, it: Vec2): Heard {
  const d = dist(me, it);
  const near = Math.min(1, Math.max(0, 1 - (d - SOUND_REACH) / (FAR - SOUND_REACH)));
  return { near, gain: 0.1 + 0.9 * near ** 1.6, pan: Math.max(-1, Math.min(1, (it[0] - me[0]) / Math.max(5, d))) * 0.9, gap: Math.round(1900 - near * 1250) };
}

/** 귀 그림 옆의 말 */
export function hearWords(near: number, sound: string): string {
  return near > 0.85 ? `${sound}! 바로 옆이야!` : near > 0.6 ? `${sound}! 소리가 커졌어!` : near > 0.3 ? `${sound}… 어디서 들리지?` : `${sound}… 아주 작게 들려`;
}
