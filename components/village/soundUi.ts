import { create } from "zustand";
import { playSfx } from "@/lib/sfx";
import { pickSounds, type HiddenThing } from "@/lib/sound-seek";
import { useAppStore } from "@/lib/store";
import { speak, speakToy, stopSpeaking } from "@/lib/tts";
import { player } from "./playerState";

/** 톡톡이 목소리: 아주 작고 높은 아기 새 */
const CHICK = { base: "pulip", size: 1.34, pitch: 3, range: 1.4, speed: 1.02 } as const;
export const chickSay = (text: string) => speakToy([{ text, voice: CHICK }]);

type SoundUi = {
  on: boolean;
  list: HiddenThing[];
  /** 찾은 개수(차례로 하나씩 찾는다) */
  n: number;
  /** 방금 찾은 것(잠깐 보여 준다) */
  just: HiddenThing | null;
  won: boolean;
  /** 톡톡이가 앞장서 날아가는 때(이때까지) */
  leadUntil: number;
  /** 지금 들리는 정도: 소리가 날 때마다 바뀐다(귀 그림) */
  heard: { near: number; pan: number; at: number };
  start: () => void;
  stop: () => void;
  find: () => void;
  lead: () => void;
  setHeard: (near: number, pan: number) => void;
};

/** 소리 찾기 상태(마을을 떠나면 끝) */
export const useSoundUi = create<SoundUi>((set, get) => ({
  on: false,
  list: [],
  n: 0,
  just: null,
  won: false,
  leadUntil: 0,
  heard: { near: 0, pan: 0, at: 0 },
  start: () => {
    set({ on: true, list: pickSounds(player.pos), n: 0, just: null, won: false, leadUntil: 0, heard: { near: 0, pan: 0, at: 0 } });
    playSfx("sparkle");
    chickSay("쉿! 어디서 소리가 나. 소리가 커지는 쪽으로 가 보자!");
  },
  stop: () => {
    stopSpeaking();
    set({ on: false, list: [], n: 0, just: null, won: false });
  },
  lead: () => {
    playSfx("squeak", 5);
    set({ leadUntil: performance.now() + 5200 });
    chickSay("삐약! 날 따라와!");
  },
  setHeard: (near, pan) => set({ heard: { near, pan, at: performance.now() } }),
  find: () => {
    const { on, n, list, just, won } = get();
    if (!on || won || just || !list[n]) return;
    const it = list[n];
    set({ just: it, leadUntil: 0 });
    playSfx("discover");
    chickSay(it.found);
    setTimeout(() => {
      if (!get().on || get().just !== it) return;
      const next = n + 1;
      set({ n: next, just: null });
      if (next < list.length) return;
      useAppStore.getState().finishFun("sound");
      set({ won: true });
      playSfx("fanfare");
      speak("소리를 다 찾았다! 귀가 정말 쫑긋하구나!");
    }, 3400);
  },
}));

/** 넷째 주 금요일에 깨어난 뒤로 마을에 산다 */
export const useToktok = () => useAppStore((s) => s.daysDone.includes("week4-fri") || Boolean(s.lifeDone["hear-tiny"]));

// 개발 중 확인용(배포 빌드에는 들어가지 않음)
if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") (window as unknown as { __sound: typeof useSoundUi }).__sound = useSoundUi;
