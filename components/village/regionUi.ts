import { create } from "zustand";

/** 지금 펫이 있는 지역 id(배경 음악을 바꾸는 데 쓴다) */
export const useRegionNow = create<{ id: string | null }>(() => ({ id: null }));
