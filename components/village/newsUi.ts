"use client";

import { create } from "zustand";

/** 마을 소식판 창이 열려 있는지 */
export const useNewsUi = create<{ open: boolean; show: () => void; hide: () => void }>((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}));
