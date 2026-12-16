"use client";

import { create } from "zustand";

/** 편지 창이 열려 있는지 */
export const useLetterUi = create<{ open: boolean; show: () => void; hide: () => void }>((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}));
