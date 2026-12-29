"use client";

import { create } from "zustand";
import type { VillageId } from "@/lib/cast";
import { idleOf } from "@/lib/cast";
import { askLines, doneLine, errandMet, errandOf, errandToday, thanksLines } from "@/lib/errand";
import { localDateKey } from "@/lib/pet";
import { metPopo, storyPos, type Line } from "@/lib/story";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { sceneAfter, taleKey } from "@/lib/tale";
import { talePosNow } from "./taleState";

/** 꿈 숲 섬 파티 중인 꼬깔이 */
const PARTY_LINES = [
  "포항항! 꿈 숲 파티에 온 걸 환영해! 무지개 깃발 예쁘지?",
  "나무집에 올라가 봤어? 무지개 굴 미끄럼틀이 빙글빙글 돌아!",
  "모래성을 3층까지 쌓으면 깃발을 꽂을 수 있대. 같이 해 볼래?",
  "큰 그네는 진짜 높이 올라가! 구름을 만질 수 있을 것 같아.",
];

/** gift: 마지막 줄에서 이 이웃에게 과일 선물 버튼을 보여 준다 · go: 마지막 줄에서 이어지는 이야기로 가는 버튼 */
export type Talk = { lines: Line[]; key?: string; gift?: VillageId; go?: { href: string; label: string } };

/** 퀘스트가 한 단계 나아갔을 때 위쪽에 잠깐 뜨는 알림 */
export type QuestToast = { icon: string; title: string; text: string; at: number };

type StoryUi = {
  talk: Talk | null;
  /** 지금 마주 보고 이야기하는 이웃과 그 자리(대화 카메라가 둘을 담는다) */
  talkWith: VillageId | null;
  talkAt: [number, number] | null;
  open: (t: Talk) => void;
  close: () => void;
  toast: QuestToast | null;
  showToast: (t: Omit<QuestToast, "at">) => void;
  /** 2부 한 장을 마을에서 끝냈을 때 도장 화면(장 id) */
  celebrate: string | null;
  setCelebrate: (id: string | null) => void;
  /** 이웃을 톡 했을 때: 이야기 차례면 이야기, 아니면 평소 인사 */
  openNpc: (id: VillageId) => void;
};

let idleTurn = 0;

export const useStoryUi = create<StoryUi>((set) => ({
  talk: null,
  talkWith: null,
  talkAt: null,
  open: (t) => set({ talk: t, talkWith: null, talkAt: null }),
  close: () => set({ talk: null, talkWith: null, talkAt: null }),
  toast: null,
  showToast: (t) => set({ toast: { ...t, at: Date.now() } }),
  celebrate: null,
  setCelebrate: (id) => set({ celebrate: id }),
  openNpc: (id) => {
    set({ talkWith: id });
    const st = useAppStore.getState();
    const pos = storyPos(st.chapterDone, st.storyStep);
    const s = pos.step;
    if (s?.type === "talk" && s.npc === id) {
      set({ talk: { lines: s.lines, key: `talk:${id}` } });
      return;
    }
    // 2부 퀘스트: 지금 이 이웃에게 이야기를 들을 차례면
    const tp = talePosNow();
    if (tp && tp.step.kind === "talk" && tp.step.npc === id) {
      const go = sceneAfter(tp) ? { href: `/tale/${tp.chapter.id}`, label: "🎬 이야기 보러 가기" } : undefined;
      set({ talk: { lines: tp.step.lines, key: taleKey(tp), go } });
      return;
    }
    // 2부 배달 퀘스트: 아직 못 받은 이웃이면 건네주기
    if (tp && tp.step.kind === "deliver") {
      const ds = tp.step;
      const i = ds.npcs.indexOf(id);
      if (i >= 0 && !st.taleFound.includes(i)) {
        const n = st.findTaleItem(i);
        if (n != null) {
          playSfx("sparkle");
          const total = ds.npcs.length;
          const lines: Line[] = [
            { who: "pet", text: `${ds.item.emoji} ${ds.item.name} 왔어요! (${n}/${total})` },
            { who: id, text: ds.thanks[i] },
          ];
          if (n < total) set({ talk: { lines } });
          else {
            const go = sceneAfter(tp) ? { href: `/tale/${tp.chapter.id}`, label: "🎬 이야기 보러 가기" } : undefined;
            set({ talk: { lines: [...lines, ...ds.done], key: taleKey(tp), go } });
          }
          return;
        }
      }
    }
    // 오늘의 부탁을 한 이웃이면: 부탁하기 / 다시 말하기 / 고마워하기
    const today = localDateKey();
    const e = errandOf(today, metPopo(st.chapterDone));
    if (e.who === id) {
      const es = errandToday(st.errand, today);
      if (!es.done && errandMet(e, es, st.nature, st.garden, today)) {
        st.finishErrand();
        playSfx("coin");
        set({ talk: { lines: thanksLines(e, 1, es.asked), gift: id } });
        return;
      }
      if (!es.done) {
        st.errandAsked();
        set({ talk: { lines: askLines(e, es.asked), gift: id } });
        return;
      }
    }
    const idle = id === "kkokkal" && st.taleDone.includes("t6") ? PARTY_LINES : idleOf(id, today);
    const line = e.who === id ? doneLine(e) : idle[idleTurn++ % idle.length];
    const lines: Line[] = [{ who: id, text: line }];
    if (s && id !== "popo") lines.push({ who: "ttaeng", text: `지금 할 일: ${s.hint}` });
    set({ talk: { lines, gift: id } });
  },
}));
