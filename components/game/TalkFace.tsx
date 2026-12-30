"use client";

import { motion, useReducedMotion, type TargetAndTransition } from "motion/react";
import { useEffect, useRef } from "react";
import { castLook, CHARACTERS, type CastId } from "@/lib/cast";
import { feelOf } from "@/lib/feel";
import { localDateKey, type Stage } from "@/lib/pet";
import { pulipBusy, voiceLevel } from "@/lib/pulip";
import { isSpeaking } from "@/lib/tts";
import MyPet from "./MyPet";
import Pet, { type PetMood } from "./Pet";
import { useSchoolHat } from "@/components/village/taleState";

/** 말을 시작할 때 몸이 먼저 하는 말(한 번만) */
const GESTURE: Partial<Record<PetMood, TargetAndTransition>> = {
  cheer: { y: [0, -26, 0, -12, 0], rotate: [0, -5, 5, 0], transition: { duration: 0.7 } },
  happy: { y: [0, -10, 0], transition: { duration: 0.4 } },
  surprised: { y: [0, -30, 4, 0], scaleY: [1, 1.16, 0.9, 1], scaleX: [1, 0.9, 1.08, 1], transition: { duration: 0.5 } },
  worried: { x: [0, -5, 5, -4, 4, -2, 0], transition: { duration: 0.6 } },
  sad: { y: [0, 8, 5], scaleY: [1, 0.93, 0.96], transition: { duration: 0.8 } },
  giggle: { rotate: [0, -7, 7, -6, 6, 0], y: [0, -6, 0, -6, 0], transition: { duration: 0.7 } },
  love: { scale: [1, 1.1, 1, 1.06, 1], transition: { duration: 0.8 } },
  yummy: { scaleY: [1, 0.92, 1.05, 1], transition: { duration: 0.6 } },
  proud: { y: [0, -8, -4], scale: [1, 1.08, 1.05], transition: { duration: 0.5 } },
  curious: { rotate: [0, -12, -7], transition: { duration: 0.5 } },
  wink: { rotate: [0, 9, 0], x: [0, 8, 0], transition: { duration: 0.5 } },
  shy: { scale: [1, 0.92, 0.95], rotate: [0, 4, 3], transition: { duration: 0.6 } },
  sleepy: { rotate: [0, 6, -3, 5, 0], transition: { duration: 2 } },
  dizzy: { rotate: [0, 10, -10, 8, -6, 0], transition: { duration: 1 } },
};

/**
 * 말하는 얼굴: 대사에 맞는 표정·몸짓·표시가 나오고, 목소리가 나는 동안 입이 소리에 맞춰 움직인다.
 * 대화가 나오는 모든 화면이 이것을 쓴다.
 */
export default function TalkFace({ who, text, size, stage = 3 }: { who: CastId | "pet"; text: string; size: number; stage?: Stage }) {
  const reduce = useReducedMotion();
  const school = useSchoolHat();
  const box = useRef<HTMLDivElement>(null);
  const { mood, mark } = feelOf(text, who);

  useEffect(() => {
    const el = box.current;
    if (!el || reduce) return;
    let raf = 0;
    let open = 0;
    let said = false;
    let last = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last < 33) return;
      last = t;
      const on = isSpeaking();
      if (on !== said) {
        said = on;
        el.style.setProperty("--say", on ? "1" : "0");
      }
      if (!on && open < 0.02) return;
      // 풀잎 목소리는 진짜 소리 크기로, 기기 목소리는 크기를 알 수 없어 말하듯 오물오물
      const want = !on ? 0 : pulipBusy() ? voiceLevel() : Math.abs(Math.sin(t / 95)) * (0.55 + 0.35 * Math.sin(t / 310));
      open += (want - open) * (want > open ? 0.6 : 0.35);
      el.style.setProperty("--talk", open.toFixed(2));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduce]);

  const c = who === "pet" ? null : CHARACTERS[who];
  return (
    <div ref={box} className="relative w-fit">
      <motion.div key={text} initial={false} animate={reduce ? undefined : GESTURE[mood]} style={{ transformOrigin: "50% 95%" }}>
        {c ? (
          <Pet color={c.color} species={c.species} stage={stage} mood={mood} size={size} look={castLook(c.id, localDateKey(), school)} title={c.name} talking />
        ) : (
          <MyPet size={size} mood={mood} minStage={1} talking />
        )}
      </motion.div>
      {mark && (
        <motion.span
          key={`${text}-mark`}
          aria-hidden
          initial={reduce ? false : { scale: 0, y: 14, rotate: -20 }}
          animate={{ scale: 1, y: 0, rotate: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 13, delay: 0.12 }}
          className="pointer-events-none absolute right-0 top-0 leading-none [filter:drop-shadow(0_0_2px_#fff)_drop-shadow(0_0_2px_#fff)]"
          style={{ fontSize: Math.round(size * 0.2) }}
        >
          {mark}
        </motion.span>
      )}
    </div>
  );
}
