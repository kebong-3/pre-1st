"use client";

import { motion } from "motion/react";
import { useEffect } from "react";
import { SpeakButton } from "@/components/ui";
import { FIRST_LINE, KIND_META } from "@/lib/nature";
import { playSfx } from "@/lib/sfx";
import { speak, stopSpeaking } from "@/lib/tts";
import { useNatureUi } from "./natureUi";

/** 마을에서 찾은 것 카드: 큰 그림, 펫의 말, 한 줄 이야기. 버튼은 "좋아!" 하나 */
export default function FoundCard() {
  const found = useNatureUi((s) => s.found);
  const text = found ? `${found.line} ${found.first ? FIRST_LINE : ""} ${found.item.fact}`.replace(/\s+/g, " ").trim() : "";
  useEffect(() => {
    if (!text) return;
    speak(text);
    return () => stopSpeaking();
  }, [text]);
  if (!found) return null;
  const { item, first, line } = found;
  const close = () => {
    playSfx("pop");
    useNatureUi.getState().close();
  };
  return (
    <motion.div
      key={found.key}
      initial={{ y: 40, opacity: 0, scale: 0.95 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      className="glass-strong rounded-[28px] p-3 shadow-lg"
      role="dialog"
      aria-label={`${item.name} 찾음`}
    >
      <div className="flex items-start gap-3">
        <motion.span
          initial={{ rotate: -20, scale: 0.4 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 12 }}
          className="grid size-20 shrink-0 place-items-center rounded-3xl bg-gradient-to-b from-amber-50 to-amber-200 text-5xl shadow-inner"
          aria-hidden
        >
          {item.emoji}
        </motion.span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm text-slate-500">
            {KIND_META[item.kind].emoji} {KIND_META[item.kind].label}
            {first && <span className="ml-2 rounded-full bg-amber-200 px-2 py-0.5 text-amber-800">📖 새로 찾음!</span>}
          </p>
          <p className="font-display text-xl leading-snug text-slate-800">{line}</p>
          <p className="mt-1 text-base leading-snug text-slate-600">{item.fact}</p>
        </div>
        <SpeakButton text={text} />
      </div>
      <button
        type="button"
        onClick={close}
        className="chunky btn-shine font-display mt-3 min-h-16 w-full rounded-2xl bg-gradient-to-b from-lime-300 to-emerald-500 text-xl text-white [--chunky:#2b8a3e]"
      >
        좋아!
      </button>
    </motion.div>
  );
}
