import { create } from "zustand";
import type { CastId } from "@/lib/cast";
import { HIDE_CREW, pickHiders, type Hider } from "@/lib/hide";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak, speakAs, stopSpeaking } from "@/lib/tts";
import { player } from "./playerState";

type HideUi = {
  on: boolean;
  list: Hider[];
  found: CastId[];
  say: { who: CastId; text: string; at: number } | null;
  /** 다 찾은 때 */
  won: boolean;
  start: () => void;
  stop: () => void;
  find: (who: CastId) => void;
};

/** 숨바꼭질 상태(마을을 떠나면 끝) */
export const useHideUi = create<HideUi>((set, get) => ({
  on: false,
  list: [],
  found: [],
  say: null,
  won: false,
  start: () => {
    set({ on: true, list: pickHiders(player.pos), found: [], say: null, won: false });
    playSfx("whistle");
    speak("꼭꼭 숨어라, 머리카락 보일라! 수상하게 움직이는 걸 톡 눌러 봐!");
  },
  stop: () => {
    stopSpeaking();
    set({ on: false, list: [], found: [], say: null, won: false });
  },
  find: (who) => {
    const { on, found, list } = get();
    if (!on || found.includes(who)) return;
    const next = [...found, who];
    const text = HIDE_CREW.find((c) => c.who === who)!.found;
    const at = performance.now();
    set({ found: next, say: { who, text, at } });
    playSfx("boing");
    setTimeout(() => playSfx("discover"), 160);
    speakAs(who, text);
    setTimeout(() => {
      if (get().say?.at === at) set({ say: null });
    }, 2600);
    if (next.length < list.length) return;
    setTimeout(() => {
      if (!get().on || get().found.length < get().list.length) return;
      useAppStore.getState().finishFun("hide");
      set({ won: true });
      playSfx("fanfare");
      speak("다 찾았다! 정말 잘 찾는다!");
    }, 2300);
  },
}));
