"use client";
/** 보물 상자를 열었을 때: 준비물이 쏙! 이름·한 줄 읽어 주기 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect } from "react";
import { SpeakButton } from "@/components/ui";
import { playSfx } from "@/lib/sfx";
import { TREASURE_BY_ID, TREASURE_TOTAL } from "@/lib/treasure";
import { speak, stopSpeaking } from "@/lib/tts";
import { useTreasureUi } from "./treasureUi";

export default function TreasureCard() {
  const open = useTreasureUi((s) => s.open);
  const reduce = useReducedMotion();
  const t = open ? TREASURE_BY_ID.get(open.id) : undefined;
  const text = t ? `숨은 보물 발견! ${t.name}. ${t.line}` : "";
  useEffect(() => {
    if (text) speak(text);
  }, [text]);
  return (
    <AnimatePresence>
      {t && open && (
        <motion.div key={t.id} className="fixed inset-0 z-[56] grid place-items-center bg-slate-900/45 p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div
            initial={reduce ? { opacity: 0 } : { scale: 0.6, y: 40, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
            className="relative w-full max-w-sm rounded-[32px] bg-gradient-to-b from-amber-50 to-orange-100 p-5 text-center shadow-2xl ring-4 ring-white"
            role="dialog"
            aria-label={`숨은 보물: ${t.name}`}
          >
            {!reduce && (
              <motion.span
                aria-hidden
                className="pointer-events-none absolute top-6 left-1/2 size-48 -translate-x-1/2 rounded-full bg-[conic-gradient(from_0deg,#FFE06655,transparent_20%,#FFE06655_40%,transparent_60%,#FFE06655_80%,transparent)]"
                animate={{ rotate: 360 }}
                transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
              />
            )}
            <p className="font-display relative text-lg text-orange-600">
              🎁 숨은 보물 발견! ({open.n}/{TREASURE_TOTAL})
            </p>
            <motion.div
              className="relative mx-auto my-3 grid size-32 place-items-center rounded-full bg-white text-7xl shadow-inner"
              initial={reduce ? false : { scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 12, delay: 0.15 }}
              aria-hidden
            >
              {t.emoji}
            </motion.div>
            <p className="font-display relative text-3xl text-slate-800">{t.name}</p>
            <div className="relative mt-2 flex items-start gap-2 rounded-2xl bg-white/80 p-3 text-left">
              <p className="font-display flex-1 text-lg leading-snug text-slate-700">{t.line}</p>
              <SpeakButton text={text} />
            </div>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                playSfx("pop");
                useTreasureUi.getState().close();
              }}
              className="chunky btn-shine font-display relative mt-4 min-h-16 w-full rounded-2xl bg-gradient-to-b from-amber-300 to-orange-400 text-2xl text-white [--chunky:#d9771c]"
            >
              가방에 넣기 🎒
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
