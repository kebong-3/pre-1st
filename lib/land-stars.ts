/**
 * 처음 별: 누군가 처음 해 본 일마다 하나씩 태어나는 별. 여섯 나라에 세 개씩 흩어져 있다.
 * 이야기 하나를 마치면 별 하나를 찾고, 학교 가는 길 가로등이 하나씩 켜진다. 기록은 storySeen의 열쇠로만 남긴다.
 */
export const LAND_IDS = ["park", "soccer", "moon", "sea", "candy", "campus"] as const;
export type LandId = (typeof LAND_IDS)[number];
export const isLandId = (v: string): v is LandId => (LAND_IDS as readonly string[]).includes(v);
export const landKey = (id: string) => `land-${id}`;

/** 나라마다 이야기 세 편. 첫 편의 이름은 예전 그대로(이미 놀았던 기록을 지킨다) */
export const TALES = 3;
export const taleId = (id: LandId, n: number) => (n ? `${id}-${n + 1}` : id);
export const STAR_LANDS: string[] = LAND_IDS.flatMap((id) => Array.from({ length: TALES }, (_, n) => taleId(id, n)));

/** 이 나라에서 마친 이야기들 */
export const talesDone = (seen: readonly string[], id: LandId): boolean[] => Array.from({ length: TALES }, (_, n) => seen.includes(landKey(taleId(id, n))));
export const starsFound = (seen: readonly string[]) => STAR_LANDS.filter((k) => seen.includes(landKey(k))).length;
/** 다음에 할 이야기(다 했으면 첫 편) */
export const nextTale = (seen: readonly string[], id: LandId) => Math.max(0, talesDone(seen, id).indexOf(false));
