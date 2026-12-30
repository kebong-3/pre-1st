import { create } from "zustand";
import { BABIES, landing, pickBabies, puff, takeOff } from "@/lib/cloud-ride";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak, speakToy, stopSpeaking } from "@/lib/tts";
import type { Vec2 } from "@/lib/village";
import { endTravel, player, useYardUi } from "./playerState";

/** 깜빡이 목소리(뭉게뭉게밖에 못 한다)와 아기 구름 목소리 */
const CLOUD = { base: "seori", size: 0.9, pitch: 1, range: 1.5, speed: 0.85 } as const;
const BABY = { base: "pulip", size: 1.3, pitch: 2, range: 1.5, speed: 0.95 } as const;

type FlyUi = {
  on: boolean;
  /** 깜빡이 가까이 서 있다 */
  near: boolean;
  babies: Vec2[];
  caught: number[];
  just: { i: number; at: number } | null;
  won: boolean;
  start: () => void;
  stop: () => void;
  puff: () => void;
  land: () => void;
  meet: (i: number) => void;
  setNear: (v: boolean) => void;
};

/** 구름 타기 상태(마을을 떠나면 끝) */
export const useFlyUi = create<FlyUi>((set, get) => ({
  on: false,
  near: false,
  babies: [],
  caught: [],
  just: null,
  won: false,
  start: () => {
    if (player.act || player.fly) return;
    endTravel();
    player.path = [];
    player.onArrive = null;
    useYardUi.getState().set(null);
    player.fly = takeOff(player.pos, player.ry);
    set({ on: true, near: false, babies: pickBabies(player.pos), caught: [], just: null, won: false });
    playSfx("whoosh");
    speakToy([{ text: "뭉게뭉게!", voice: CLOUD, gapAfter: 200 }], () => {
      if (get().on) speak("난다! 화면을 끌면 그쪽으로 날아가. 양인 줄 아는 아기 구름 일곱을 데려오자!");
    });
  },
  /** 땅에 닿았거나 마을을 떠났다 */
  stop: () => {
    player.fly = null;
    set({ on: false, babies: [], caught: [], just: null, won: false });
  },
  puff: () => {
    if (player.fly?.phase !== "fly") return;
    player.fly = puff(player.fly);
    playSfx(useAppStore.getState().daysDone.includes("party-sat") ? "toot" : "whoosh");
  },
  land: () => {
    const f = player.fly;
    if (!f || f.phase === "down") return;
    stopSpeaking();
    playSfx("slide");
    player.fly = { ...f, phase: "down", land: landing([f.x, f.z], f.land) };
  },
  meet: (i) => {
    const { on, caught, won } = get();
    if (!on || won || caught.includes(i)) return;
    const next = [...caught, i];
    set({ caught: next, just: { i, at: performance.now() } });
    playSfx("ding", next.length - 1);
    playSfx("boing");
    if (next.length < BABIES.length) {
      speakToy([{ text: BABIES[i].cry, voice: BABY }]);
      return;
    }
    useAppStore.getState().finishFun("cloud");
    set({ won: true });
    playSfx("fanfare");
    speakToy([{ text: "매애애애!", voice: BABY, gapAfter: 100 }], () => {
      if (get().on) speak("일곱 구름이 다 모여서 무지개가 됐어! 더 날아도 되고, 내려도 돼.");
    });
  },
  setNear: (near) => {
    if (get().near !== near) set({ near });
  },
}));

/** 첫째 주 월요일에 깜빡이를 만난 뒤로 마을에 놀러 와 있다 */
export const useCloudHere = () => useAppStore((s) => s.daysDone.includes("week-mon") || s.daysDone.includes("party-sat"));

// 개발 중 확인용(배포 빌드에는 들어가지 않음)
if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") (window as unknown as { __fly: typeof useFlyUi }).__fly = useFlyUi;
