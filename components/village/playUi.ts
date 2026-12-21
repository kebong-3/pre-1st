/**
 * 마을 미니 놀이 화면 상태: 아래 놀이 판(실로폰 건반·그네 밀기·시소 쿵·뺑뺑이 돌리기),
 * 처음 하는 놀이 한 줄 안내, 끝냈을 때 작은 칭찬.
 * 매 프레임 바뀌는 탈것 값(rides)은 React 상태가 아니라 여기 객체에.
 */
import { create } from "zustand";
import { PLAY_BY_ID, type PlayId, type SeesawRide, type SpinRide, type SwingRide } from "@/lib/minigames-village";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak } from "@/lib/tts";

export type Panel = "xylo" | "swing" | "seesaw" | "spin";

/** 탈것 값: 그네 흔들림·뺑뺑이 각도·시소 기울기, 마지막으로 누른 때, 내리라는 신호 */
export const rides = {
  swing: { phase: 0, amp: 0 } as SwingRide,
  spin: { angle: 0, speed: 0 } as SpinRide,
  seesaw: { tilt: 0, vel: 0, target: 0, friendAt: -1 } as SeesawRide,
  lastPush: 0,
  pushes: 0,
  /** true면 Player가 탈것에서 내려 준다 */
  leave: false,
};

export function resetRides() {
  rides.swing = { phase: 0, amp: 0 };
  rides.spin = { angle: 0, speed: 0 };
  rides.seesaw = { tilt: 0, vel: 0, target: 0, friendAt: -1 };
  rides.lastPush = performance.now();
  rides.pushes = 0;
  rides.leave = false;
}

type PlayUi = {
  panel: Panel | null;
  /** 처음 하는 놀이: 어떻게 하는지 한 줄 */
  intro: { id: PlayId; text: string } | null;
  /** 끝냈을 때 칭찬 한 줄 */
  praise: { text: string; at: number } | null;
  open: (p: Panel) => void;
  close: () => void;
};

export const usePlayUi = create<PlayUi>((set) => ({
  panel: null,
  intro: null,
  praise: null,
  open: (panel) => set({ panel }),
  close: () => set({ panel: null, intro: null }),
}));

/** 놀이를 시작할 때: 처음이면 한 줄 안내를 띄우고 읽어 준다(놀이 기록에도 적는다) */
export function beginPlay(id: PlayId, sayIt = true) {
  const first = useAppStore.getState().tryPlay(id);
  if (!first) return false;
  const text = PLAY_BY_ID.get(id)!.how;
  usePlayUi.setState({ intro: { id, text } });
  if (sayIt) setTimeout(() => speak(text), 250);
  setTimeout(() => {
    if (usePlayUi.getState().intro?.id === id) usePlayUi.setState({ intro: null });
  }, 9000);
  return true;
}

/** 놀이를 끝냈을 때 작은 칭찬(같은 칭찬을 너무 자주 하지 않게 6초에 한 번) */
let lastPraise = 0;
export function praisePlay(id: PlayId, text = PLAY_BY_ID.get(id)!.praise, sound = true) {
  const now = performance.now();
  if (now - lastPraise < 6000) return;
  lastPraise = now;
  useAppStore.getState().tryPlay(id);
  usePlayUi.setState({ praise: { text, at: now }, intro: null });
  if (sound) playSfx("cheer");
  speak(text);
  setTimeout(() => {
    if (usePlayUi.getState().praise?.at === now) usePlayUi.setState({ praise: null });
  }, 3800);
}
