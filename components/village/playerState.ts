import { create } from "zustand";
import { SPAWN, type Vec2 } from "@/lib/village";

/** 매 프레임 바뀌는 값은 React 상태가 아니라 여기(다시 그리기 없이 읽고 쓴다) */
export const player = {
  pos: [...SPAWN] as Vec2,
  ry: 0,
  moving: false,
  path: [] as Vec2[],
  /** 길 끝에 도착하면 한 번 부르는 일 */
  onArrive: null as null | (() => void),
  /** 땅을 톡 한 곳 표시 */
  marker: null as null | { pos: Vec2; at: number },
  keys: new Set<string>(),
};

export function walkTo(path: Vec2[], onArrive: (() => void) | null = null) {
  player.path = path;
  player.onArrive = onArrive;
}

type Ui = {
  /** 문 앞에 선 건물 */
  near: string | null;
  /** "그만"을 누른 건물: 떠났다 다시 올 때까지 다시 묻지 않음 */
  dismissed: string | null;
  setNear: (id: string | null) => void;
  dismiss: () => void;
  walked: boolean;
  markWalked: () => void;
};

export const useVillageUi = create<Ui>((set, get) => ({
  near: null,
  dismissed: null,
  setNear: (id) => {
    const { near, dismissed } = get();
    const nextNear = id && id === dismissed ? null : id;
    const nextDismissed = id === null ? null : dismissed;
    if (nextNear !== near || nextDismissed !== dismissed) set({ near: nextNear, dismissed: nextDismissed });
  },
  dismiss: () => set({ dismissed: get().near, near: null }),
  walked: false,
  markWalked: () => {
    if (!get().walked) set({ walked: true });
  },
}));

// 개발 중 확인용(배포 빌드에는 들어가지 않음)
if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") (window as unknown as { __village: typeof player }).__village = player;
