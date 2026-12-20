"use client";

/**
 * 프롤로그 「스노볼을 흔들면」(docs/WORLD-V2.md 3장): 처음 마을에 들어온 아이에게 한 번만.
 * 책상 위 반짝이는 스노볼 → "흔들기" → 눈보라 → 스노볼 속 마을로 쏙. 그다음 꼬깔이·땡글이가 말을 건다.
 * 버튼 하나, 읽어 주기, 건너뛰기 가능. 움직임 줄이기 설정이면 흔들림·눈보라 없이 바로 넘어간다.
 */

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import Pet from "@/components/game/Pet";
import { SpeakButton } from "@/components/ui";
import { CHARACTERS } from "@/lib/cast";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak, stopSpeaking } from "@/lib/tts";

export const PROLOGUE_ID = "prologue";

const LINES = {
  start: "알에서 깨어난 그날 밤, 책상 위 스노볼이 반짝반짝 빛났어. 안에 작은 마을이 보여! 같이 흔들어 볼까?",
  shake: "눈이 펑펑! 어? 스노볼 속 마을로 쏙 들어가 버렸어!",
};

function finishPrologue() {
  stopSpeaking();
  useAppStore.getState().markStorySeen(PROLOGUE_ID);
}

/** 처음 온 아이인지(이미 이야기를 시작했으면 보여 주지 않는다) */
export function useNeedsPrologue() {
  const seen = useAppStore((s) => s.storySeen);
  const started = useAppStore((s) => s.chapterDone.length > 0 || Boolean(s.storyStep));
  return !started && !seen.includes(PROLOGUE_ID) && !seen.includes("opening");
}

export default function Prologue() {
  const need = useNeedsPrologue();
  const reduce = Boolean(useReducedMotion());
  const [phase, setPhase] = useState<"start" | "shake" | "zoom">("start");
  const flakes = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: (i * 37) % 100, y: (i * 53) % 100, s: 4 + (i % 4) * 2, d: 1.2 + (i % 5) * 0.3 })), []);
  const c = CHARACTERS.kkokkal;

  useEffect(() => {
    if (!need) return;
    if (phase === "start") speak(LINES.start);
    if (phase === "shake") {
      speak(LINES.shake);
      const t = setTimeout(() => setPhase("zoom"), reduce ? 1800 : 2600);
      return () => clearTimeout(t);
    }
    if (phase === "zoom") {
      const t = setTimeout(finishPrologue, reduce ? 200 : 900);
      return () => clearTimeout(t);
    }
  }, [phase, need, reduce]);

  if (!need) return null;
  const text = phase === "start" ? LINES.start : LINES.shake;

  return (
    <AnimatePresence>
      <motion.div
        key="prologue"
        className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-5 bg-gradient-to-b from-indigo-900 via-indigo-700 to-violet-500 p-5"
        initial={{ opacity: 1 }}
        animate={{ opacity: phase === "zoom" ? 0 : 1 }}
        transition={{ duration: reduce ? 0.2 : 0.8 }}
        role="dialog"
        aria-label="스노볼을 흔들면"
      >
        {/* 스노볼 */}
        <motion.div
          className="relative"
          animate={reduce ? undefined : phase === "shake" ? { rotate: [0, -12, 12, -9, 9, -4, 0], x: [0, -10, 10, -8, 8, 0], scale: 1 } : phase === "zoom" ? { rotate: 0, x: 0, scale: 3.2 } : { rotate: 0, x: 0, scale: 1 }}
          transition={{ duration: phase === "zoom" ? 0.9 : 1.1, ease: "easeInOut" }}
        >
          <div className="relative size-64 overflow-hidden rounded-full bg-gradient-to-b from-sky-200 via-sky-100 to-white shadow-[inset_-18px_-24px_40px_rgba(120,140,220,.35),0_0_60px_rgba(255,240,200,.45)] ring-4 ring-white/70">
            {/* 안의 작은 마을 */}
            <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden>
              <ellipse cx="100" cy="168" rx="110" ry="40" fill="#F4F8FF" />
              <rect x="34" y="96" width="46" height="40" rx="4" fill="#FFE8CC" />
              <path d="M28 100 L57 72 L86 100Z" fill="#4D7CFE" />
              <rect x="52" y="112" width="12" height="24" rx="2" fill="#B07A4F" />
              <path d="M150 140 L132 140 L141 74Z" fill="#2F9E6A" />
              <path d="M141 74 l3 6 l6 1 l-5 4 l1 6 l-5 -3 l-5 3 l1 -6 l-5 -4 l6 -1z" fill="#FFD43B" />
              <path d="M133 108 Q141 100 149 108 M135 124 Q141 116 147 124" stroke="#E8505B" strokeWidth="3" fill="none" />
            </svg>
            <div className="absolute bottom-6 left-1/2 -translate-x-[10%]">
              <Pet color={c.color} species={c.species} stage={3} look={c.look} size={92} mood="happy" animate={!reduce} />
            </div>
            {/* 눈송이 */}
            {flakes.map((f, i) => (
              <motion.span
                key={i}
                className="absolute rounded-full bg-white"
                style={{ left: `${f.x}%`, top: `${f.y}%`, width: f.s, height: f.s }}
                animate={reduce ? undefined : phase !== "start" ? { y: [0, -60, 40, 0], x: [0, (i % 2 ? 1 : -1) * 30, 0], opacity: [0.9, 1, 0.8] } : { y: [0, 14, 0], x: 0, opacity: [0.7, 1, 0.7] }}
                transition={{ duration: phase === "start" ? 3 + f.d : f.d, repeat: Infinity, ease: "easeInOut" }}
              />
            ))}
            {/* 유리 반짝 */}
            <span className="absolute top-6 left-10 h-16 w-8 -rotate-[30deg] rounded-full bg-white/50" />
          </div>
          {/* 나무 받침 */}
          <div className="mx-auto -mt-3 h-12 w-48 rounded-b-[28px] rounded-t-lg bg-gradient-to-b from-amber-600 to-amber-800 shadow-lg" />
        </motion.div>

        <div className="glass-strong flex w-full max-w-md items-start gap-2 rounded-3xl p-4">
          <p className="font-display flex-1 text-xl leading-snug text-slate-700" aria-live="polite">
            {text}
          </p>
          <SpeakButton text={text} />
        </div>

        {phase === "start" && (
          <div className="flex w-full max-w-md flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                playSfx("sparkle");
                setPhase("shake");
              }}
              className="chunky btn-shine font-display flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-sky-300 to-indigo-500 text-2xl text-white [--chunky:#3b3fa8]"
            >
              <span aria-hidden>❄️</span> 흔들기
            </button>
            <button type="button" onClick={finishPrologue} className="font-display min-h-14 rounded-2xl text-lg text-white/85">
              바로 마을로 가기
            </button>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
