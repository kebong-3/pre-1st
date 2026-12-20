/**
 * 마을 첫 장면(카메라 투어): 스노볼 속으로 들어온 뒤, 카메라가 넓은 마을을 한 바퀴 날아 보여 준다.
 * 학교 언덕 → 숲길·오두막 → 바닷가 → 우리 집. 아이가 "다음"을 눌러 넘긴다(시간 제한 없음).
 */
import { create } from "zustand";
import { wa } from "@/lib/josa";
import { BUILDING_BY_ID, COTTAGE, FOUNTAIN, PIER, type Vec2 } from "@/lib/village";

export type Shot = { cam: [number, number, number]; look: [number, number, number]; text: (pet: string) => string; icon: string };

const SCHOOL = BUILDING_BY_ID.get("school")!.pos;
const LIBRARY = BUILDING_BY_ID.get("library")!.pos;
const HOME = BUILDING_BY_ID.get("home")!.pos;
const v3 = (p: Vec2, y: number, dx = 0, dz = 0): [number, number, number] => [p[0] + dx, y, p[1] + dz];

export const SHOTS: Shot[] = [
  { icon: "❄️", cam: [0, 62, 70], look: v3(FOUNTAIN.pos, 0), text: () => "스노볼 속에는 눈 덮인 작은 섬이 있었어. 이름은 새싹 마을!" },
  { icon: "🏫", cam: v3(SCHOOL, 15, 12, 28), look: v3(SCHOOL, 3, 0, 2), text: () => "언덕 위에는 새싹 초등학교. 봄이 오면 1학년 친구들이 다니게 될 곳이야." },
  { icon: "📚", cam: v3(LIBRARY, 11, 13, 15), look: v3(COTTAGE, 1, 4, -4), text: () => "숲길을 따라가면 도서관이 있고, 눈꽃 언덕에는 작은 오두막도 있어." },
  { icon: "🏖️", cam: [PIER.x0 + 12, 10, PIER.z0 + 12], look: [PIER.x0 - 4, 0, PIER.z0 - 4], text: () => "시냇물 다리를 건너면 반짝 바닷가! 마을 곳곳에는 숨은 보물도 있대." },
  { icon: "🏠", cam: v3(HOME, 12, 4, 22), look: v3(HOME, 1, 0, 5), text: (pet) => `그리고 여기는 우리 집. 오늘부터 ${pet ? wa(pet) : "펫과"} 함께 마을을 탐험해 보자!` },
];

type Cinema = { shot: number | null; start: () => void; next: () => void; end: () => void };

export const useCinema = create<Cinema>((set, get) => ({
  shot: null,
  start: () => set({ shot: 0 }),
  next: () => {
    const s = get().shot;
    if (s === null) return;
    set({ shot: s + 1 < SHOTS.length ? s + 1 : null });
  },
  end: () => set({ shot: null }),
}));
