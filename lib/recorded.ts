/**
 * 친구들의 미리 녹음한 목소리. 인물마다 타고난 목소리가 다른 무료 모델로 한 번만 만들어 두고(public/voice), 늘이거나 줄이지 않고 그대로 튼다.
 * - 아이·할아버지·할머니·구름: Qwen3-TTS(Apache-2.0), 어른 이웃: Supertonic 3(OpenRAIL-M). 실제 사람의 목소리를 흉내 낸 것이 아니다.
 * - 녹음이 없는 말(새로 쓴 대사, 이름이 들어가는 말)은 lib/pulip.ts가 바로 만들어 읽는다.
 */
import { paceK } from "./guide-voice";
import { voiceChoice, type Pcm } from "./pulip";
import { soundContext } from "./sfx";

/** "누구|대사"의 짧은 이름표. 만드는 쪽과 트는 쪽이 같은 셈을 쓴다 */
export function lineKey(who: string, text: string): string {
  const s = `${who}|${text}`;
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/** 녹음이 있는 대사 이름표(public/voice/index.json) */
let index: Set<string> | null = null;
let tries = 0;
let asked = false;
/** 목록을 받아 둔다(여러 번 불러도 한 번). 못 받으면 다음 말 때 다시, 세 번까지만 */
export function loadRecorded(): void {
  if (asked || index || tries >= 3 || typeof fetch !== "function" || typeof window === "undefined") return;
  asked = true;
  tries++;
  fetch("/voice/index.json")
    .then((r) => (r.ok ? (r.json() as Promise<unknown>) : Promise.reject(new Error("목록 없음"))))
    .then((l) => {
      if (Array.isArray(l)) index = new Set(l.filter((k): k is string => typeof k === "string"));
    })
    .catch(() => {
      asked = false;
    });
}

/** 이 대사를 녹음으로 틀 수 있는지. 보호자가 기기 목소리나 다른 빠르기를 골랐으면 녹음을 억지로 늘이지 않고 비켜 준다 */
export function hasRecorded(who: string | undefined, text: string): boolean {
  if (!who || voiceChoice() === "device" || paceK() !== 1) return false;
  loadRecorded();
  return Boolean(index?.has(lineKey(who, text)));
}

/** 펴 둔 소리를 몇 개만 들고 있는다(다시 듣기·다음 대사) */
const KEEP = 12;
const kept = new Map<string, Promise<Pcm | null>>();

export function recordedClip(who: string, text: string): Promise<Pcm | null> {
  const key = lineKey(who, text);
  const hit = kept.get(key);
  if (hit) return hit;
  const got = (async (): Promise<Pcm | null> => {
    const c = soundContext();
    if (!c) return null;
    const r = await fetch(`/voice/${who}/${key}.mp3`);
    if (!r.ok) return null;
    const b = await c.decodeAudioData(await r.arrayBuffer());
    return { pcm: new Float32Array(b.getChannelData(0)), rate: b.sampleRate };
  })().catch(() => null);
  kept.set(key, got);
  // 못 받은 소리는 다음에 다시 받는다
  void got.then((p) => p || kept.delete(key));
  for (const k of kept.keys()) {
    if (kept.size <= KEEP) break;
    kept.delete(k);
  }
  return got;
}
