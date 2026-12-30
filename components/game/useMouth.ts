"use client";

import { useEffect, type RefObject } from "react";
import { pulipBusy, voiceLevel } from "@/lib/pulip";
import { isSpeaking, speakingWho } from "@/lib/tts";

/** 목소리가 나는 동안 이 상자의 --say(0/1)·--talk(0~1)를 소리에 맞춰 바꾼다. 안의 Pet(talking)이 입을 벌린다 */
export function useMouth(ref: RefObject<HTMLElement | SVGElement | null>, on: boolean, /** 이 인물의 목소리에만 */ who?: string) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    let raf = 0;
    let open = 0;
    let said = false;
    let last = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last < 33) return;
      last = t;
      const now = who ? speakingWho() === who : isSpeaking();
      if (now !== said) {
        said = now;
        el.style.setProperty("--say", now ? "1" : "0");
      }
      if (!now && open < 0.02) return;
      // 풀잎 목소리는 진짜 소리 크기로, 기기 목소리는 크기를 알 수 없어 말하듯 오물오물
      const want = !now ? 0 : pulipBusy() ? voiceLevel() : Math.abs(Math.sin(t / 95)) * (0.55 + 0.35 * Math.sin(t / 310));
      open += (want - open) * (want > open ? 0.6 : 0.35);
      el.style.setProperty("--talk", open.toFixed(2));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ref, on, who]);
}
