import { create } from "zustand";
import type { NatureItem, Spot } from "@/lib/nature";

export type Found = { key: number; spot: Spot; item: NatureItem; first: boolean; line: string };

type NatureUi = {
  /** 방금 찾은 것(카드로 보여 준다) */
  found: Found | null;
  show: (f: Omit<Found, "key">) => void;
  close: () => void;
  /** 지금 하고 있는 채집(겹쳐 누르기 막기) */
  busy: string | null;
  setBusy: (id: string | null) => void;
};

let key = 0;
export const useNatureUi = create<NatureUi>((set) => ({
  found: null,
  show: (f) => set({ found: { ...f, key: ++key }, busy: null }),
  close: () => set({ found: null }),
  busy: null,
  setBusy: (id) => set({ busy: id }),
}));

/** 매 프레임 읽는 효과 시각(React 상태 아님): 나무 흔들기 등 */
export const natureFx = {
  /** 나무 id → 흔들기 시작한 시각(ms) */
  shake: new Map<string, number>(),
};
