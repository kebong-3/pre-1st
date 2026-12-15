"use client";

import { create } from "zustand";
import type { CastId } from "@/lib/cast";
import { CHARACTERS } from "@/lib/cast";
import { storyPos, type Line } from "@/lib/story";
import { useAppStore } from "@/lib/store";

/** gift: 마지막 줄에서 이 이웃에게 과일 선물 버튼을 보여 준다 */
export type Talk = { lines: Line[]; key?: string; gift?: CastId };

type StoryUi = {
  talk: Talk | null;
  open: (t: Talk) => void;
  close: () => void;
  /** 이웃을 톡 했을 때: 이야기 차례면 이야기, 아니면 평소 인사 */
  openNpc: (id: CastId) => void;
};

let idleTurn = 0;

export const useStoryUi = create<StoryUi>((set) => ({
  talk: null,
  open: (t) => set({ talk: t }),
  close: () => set({ talk: null }),
  openNpc: (id) => {
    const st = useAppStore.getState();
    const pos = storyPos(st.chapterDone, st.storyStep);
    const s = pos.step;
    if (s?.type === "talk" && s.npc === id) {
      set({ talk: { lines: s.lines, key: `talk:${id}` } });
      return;
    }
    const c = CHARACTERS[id];
    const line = c.idle[idleTurn++ % c.idle.length];
    const lines: Line[] = [{ who: id, text: line }];
    if (s && id !== "popo") lines.push({ who: "ttaeng", text: `지금 할 일: ${s.hint}` });
    set({ talk: { lines, gift: id } });
  },
}));
