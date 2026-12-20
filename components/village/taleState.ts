"use client";

/** 2부 퀘스트 "지금 어디까지"를 마을·이야기 화면이 함께 읽는 곳 */

import { useMemo } from "react";
import { localDateKey } from "@/lib/pet";
import { storyPos } from "@/lib/story";
import { useAppStore, useHydrated } from "@/lib/store";
import { parseTaleKey, schoolHatOn, stepIcon, talePos, taleOpen, TALE_BY_ID, type TalePos } from "@/lib/tale";

/** 서버 렌더·복원 전에는 날짜를 읽지 않는다(미리 그리기에서 오늘 날짜가 굳지 않게) */
export function useTaleOpen(): boolean {
  const hydrated = useHydrated();
  const leaves = useAppStore((s) => storyPos(s.chapterDone, s.storyStep).leaves);
  return hydrated && taleOpen(leaves, localDateKey());
}

export function useTalePos(): TalePos | null {
  const open = useTaleOpen();
  const taleDone = useAppStore((s) => s.taleDone);
  const taleStep = useAppStore((s) => s.taleStep);
  return useMemo(() => talePos(open, taleDone, taleStep), [open, taleDone, taleStep]);
}

/** 꼬깔이가 입학 꼬깔을 쓰는 때인지 */
export function useSchoolHat(): boolean {
  const taleDone = useAppStore((s) => s.taleDone);
  const tp = useTalePos();
  return schoolHatOn(taleDone, tp);
}

/** 훅 밖(톡 처리 등)에서 지금 단계 */
export function talePosNow(): TalePos | null {
  const st = useAppStore.getState();
  const open = taleOpen(storyPos(st.chapterDone, st.storyStep).leaves, localDateKey());
  return talePos(open, st.taleDone, st.taleStep);
}

export type TaleAdvance = { kind: "next"; hint: string; icon: string } | { kind: "done"; id: string } | null;

/** 대화 창이 닫히거나 이야기로 갈 때: 그 단계를 끝내고 다음에 보여 줄 것 */
export function finishTaleKey(key: string): TaleAdvance {
  const k = parseTaleKey(key);
  if (!k) return null;
  const r = useAppStore.getState().advanceTale(k.id, k.index);
  if (r === "done") return { kind: "done", id: k.id };
  if (r === "next") {
    const c = TALE_BY_ID.get(k.id)!;
    const s = c.steps[k.index + 1];
    return { kind: "next", hint: s.hint, icon: stepIcon(s) };
  }
  return null;
}
