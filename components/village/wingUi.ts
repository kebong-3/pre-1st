import { create } from "zustand";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { GIFT_LINES, ONE_MORE, SHOES, WINGS_KEY, type GiftStep } from "@/lib/wings";
import { speakAs, stopSpeaking } from "@/lib/tts";

/** 매 프레임 바뀌는 값(다시 그리기 없이 읽고 쓴다) */
export const wingFx = {
  /** 마지막으로 날개 달리기가 끝난 때 */
  landAt: 0,
  /** 선물 장면: 꾹 누르는 중인지, 모은 숨(0~1), 이 단계가 시작된 때 */
  holding: false,
  focus: 0,
  stepAt: 0,
  /** 혼자 뛰어다니는 신발 두 짝이 화면 어디에 있는지(px) */
  shoe: [
    [0, 0],
    [0, 0],
  ] as [number, number][],
};

type Ui = {
  step: GiftStep | null;
  caught: number[];
  /** 지금 빛처럼 달리는 중(화면 가장자리 바람 줄무늬) */
  dash: boolean;
  /** 신발을 받고 나서 갈 길 */
  then: (() => void) | null;
  gift: (then: () => void) => void;
  go: (step: GiftStep) => void;
  grab: (i: number) => void;
  finish: () => void;
};

export const hasWings = (): boolean => useAppStore.getState().storySeen.includes(WINGS_KEY);

export const useWingUi = create<Ui>((set, get) => ({
  step: null,
  caught: [],
  dash: false,
  then: null,
  gift: (then) => {
    if (get().step) return;
    set({ then, caught: [] });
    wingFx.focus = 0;
    wingFx.holding = false;
    playSfx("whoosh");
    get().go("fall");
  },
  go: (step) => {
    wingFx.stepAt = performance.now();
    set({ step });
    const l = GIFT_LINES[step];
    speakAs(l.who, l.text);
  },
  grab: (i) => {
    const { caught, step } = get();
    if (step !== "chase" || caught.includes(i)) return;
    const next = [...caught, i];
    set({ caught: next });
    playSfx("squeak");
    if (next.length < SHOES) speakAs("pet", ONE_MORE);
    else {
      playSfx("sparkle");
      get().go("focus");
    }
  },
  finish: () => {
    if (!get().step) return;
    stopSpeaking();
    useAppStore.getState().finishFun(WINGS_KEY);
    const then = get().then;
    set({ step: null, then: null, caught: [] });
    then?.();
  },
}));

/** 마을을 떠날 때: 받던 중이면 다음에 다시 */
export const dropGift = () => useWingUi.setState({ step: null, then: null, caught: [], dash: false });
