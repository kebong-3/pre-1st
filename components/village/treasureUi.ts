import { create } from "zustand";

/** 막 연 보물 상자(찾은 수와 함께 카드를 띄운다) */
type TreasureUi = { open: { id: string; n: number } | null; show: (id: string, n: number) => void; close: () => void };
export const useTreasureUi = create<TreasureUi>((set) => ({
  open: null,
  show: (id, n) => set({ open: { id, n } }),
  close: () => set({ open: null }),
}));
