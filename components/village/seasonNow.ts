import { localDateKey } from "@/lib/pet";
import { PALETTE, seasonOf } from "@/lib/season";

/** 마을을 연 날의 계절과 색(3D 마을은 브라우저에서만 그린다) */
export const SEASON = seasonOf(localDateKey());
export const PAL = PALETTE[SEASON];
