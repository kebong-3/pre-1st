import { create } from "zustand";
import { pathLength, travelSpeed, type StuckWatch } from "@/lib/minigames-village";
import type { Act } from "@/lib/playthings";
import type { Fly } from "@/lib/cloud-ride";
import { playSfx } from "@/lib/sfx";
import { startYard } from "@/lib/yard";
import { dist, SPAWN, WALK_SPEED, type Vec2 } from "@/lib/village";
import { CHARGE_CALM_MS, CHARGE_MS, noWingSpeed, wingTrip, wingView } from "@/lib/wings";
import { hasWings, useWingUi, wingFx } from "./wingUi";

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
  /** 화면을 끌어 걷는 방향(-1~1), 안 끌면 null */
  stick: null as null | Vec2,
  /** 그네·미끄럼틀·트램펄린 타는 중(끝나면 exit 자리로) */
  act: null as Act | null,
  /** 깜빡이를 타고 나는 중 */
  fly: null as Fly | null,
  /** 놀이터에서 직접 뛰고 오르는 몸 */
  yard: startYard(),
  /** 제자리 폴짝(낙엽 더미 등) 시작 시각 */
  hopAt: -1,
  /** 지금 가는 길: 빠르기·목적지·단추로 간 길인지(quick) */
  travel: null as null | { speed: number; target: Vec2; quick: boolean; at: number; /** 날개 신발로 가는 길: 숨을 다 모아 튀어 나가는 때(아니면 at과 같다) */ goAt: number; wing: boolean },
  /** 제자리 걸음 지킴이 */
  watch: { pos: [...SPAWN] as Vec2, since: 0, tries: 0 } as StuckWatch,
};

/**
 * 걸어가기. 먼 길은 빨리 간다(travelSpeed). quick: 목표 카드·지도·부탁 카드의 "가기" 단추로 가는 길(더 빨리 + 출발·도착 소리).
 * 먼 길은 바람의 날개 신발로 간다(lib/wings.ts). 신발이 없으면 처음 "가기"를 누를 때 선물 받는 장면이 먼저 나온다.
 * 가는 중에 같은 곳으로 또 가라고 하면(같은 단추를 한 번 더, 같은 곳을 두 번 톡) 바로 도착한다.
 */
export function walkTo(path: Vec2[], onArrive: (() => void) | null = null, opts: { quick?: boolean } = {}) {
  if (player.act || player.fly || useWingUi.getState().step) return; // 노는 중에는 끝날 때까지 기다린다
  const now = performance.now();
  const end = path[path.length - 1];
  const cur = player.travel;
  if (end && cur && player.path.length && dist(end, cur.target) < 1.6 && now - cur.at > 150) {
    skipTravel();
    return;
  }
  const quick = Boolean(opts.quick);
  const len = pathLength(player.pos, path);
  const owned = hasWings();
  if (end && !owned && wingTrip(len, quick) && quick) {
    player.path = [];
    endTravel();
    useWingUi.getState().gift(() => walkTo(path, onArrive, opts));
    return;
  }
  player.path = path;
  player.onArrive = onArrive;
  if (!end) {
    endTravel();
    return;
  }
  const wing = owned && wingTrip(len, quick);
  const speed = owned ? travelSpeed(len, WALK_SPEED, quick) : noWingSpeed(travelSpeed(len, WALK_SPEED, quick), WALK_SPEED);
  // 이미 날개로 달리는 중이면 멈춰서 다시 숨을 모으지 않는다
  const flying = cur?.wing && now > cur.goAt;
  const goAt = wing && !flying ? now + (calm() ? CHARGE_CALM_MS : CHARGE_MS) : now;
  player.travel = { speed, target: end, quick, at: now, goAt, wing };
  player.watch = { pos: [...player.pos] as Vec2, since: goAt / 1000, tries: 0 };
  if (wing && !flying) playSfx("magic");
  else if (quick && len > 3) playSfx("step");
  useTravelUi.getState().set(quick && len / speed > 0.7);
}

/** 가는 길을 끝냈다(도착 소리는 단추로 간 길만) */
export function endTravel(arrived = false) {
  if (arrived && player.travel?.quick) playSfx("arrive");
  if (player.travel?.wing && performance.now() > player.travel.goAt) wingFx.landAt = performance.now();
  player.travel = null;
  useTravelUi.getState().set(false);
}

/** 지금 날개 모습 */
export const wingNow = (now = performance.now()) => wingView(player.travel?.wing ? player.travel : null, wingFx.landAt, now);

const calm = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** 건너뛰기: 지금 가는 곳에 바로 도착 */
export function skipTravel() {
  if (!player.path.length) return;
  player.pos = [...player.path[player.path.length - 1]] as Vec2;
  player.path = [];
  player.moving = false;
  const cb = player.onArrive;
  player.onArrive = null;
  playSfx("arrive");
  endTravel();
  cb?.();
}

/** "가는 중… 바로 가기" 알약을 보일지 */
export const useTravelUi = create<{ on: boolean; set: (v: boolean) => void }>((set, get) => ({
  on: false,
  set: (v) => {
    if (get().on !== v) set({ on: v });
  },
}));

/** 놀이터에 있는 동안 나오는 단추: 폴짝 / 더 높이 / 빙글 */
export type YardPad = "jump" | "high" | "spin" | null;
export const useYardUi = create<{ pad: YardPad; set: (v: YardPad) => void }>((set, get) => ({
  pad: null,
  set: (pad) => {
    if (get().pad !== pad) set({ pad });
  },
}));

type Ui = {
  /** 문 앞에 선 건물 */
  near: string | null;
  /** "그만"을 누른 건물: 떠났다 다시 올 때까지 다시 묻지 않음 */
  dismissed: string | null;
  setNear: (id: string | null) => void;
  dismiss: () => void;
  /** 이야기 버튼 대신 건물의 원래 놀이 버튼을 보는 중(건물을 떠나면 초기화) */
  more: boolean;
  showMore: () => void;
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
    if (nextNear !== near || nextDismissed !== dismissed) set({ near: nextNear, dismissed: nextDismissed, ...(nextNear !== near ? { more: false } : {}) });
  },
  dismiss: () => set({ dismissed: get().near, near: null, more: false }),
  more: false,
  showMore: () => set({ more: true }),
  walked: false,
  markWalked: () => {
    if (!get().walked) set({ walked: true });
  },
}));

// 개발 중 확인용(배포 빌드에는 들어가지 않음)
if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") (window as unknown as { __village: typeof player }).__village = player;
