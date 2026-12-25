/** 새 나라 문 앞에 섰는지(카드 띄우기) */
import { create } from "zustand";

export const useGateUi = create<{ near: string | null; /** "그만"을 누른 문은 멀어질 때까지 다시 묻지 않는다 */ skip: string | null; set: (id: string | null) => void; dismiss: () => void }>((set, get) => ({
  near: null,
  skip: null,
  set: (id) => {
    const s = get();
    if (!id) {
      if (s.near || s.skip) set({ near: null, skip: null });
    } else if (id !== s.skip && id !== s.near) set({ near: id });
  },
  dismiss: () => set({ skip: get().near, near: null }),
}));
