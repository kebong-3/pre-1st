"use client";
/** 첫 장면 카메라 투어 화면: 위아래 검은 띠(영화처럼) + 자막 + 읽어 주기 + 다음 / 건너뛰기 */
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { SpeakButton } from "@/components/ui";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak, stopSpeaking } from "@/lib/tts";
import { SHOTS, useCinema } from "./cinema";

export default function CinemaOverlay() {
  const shot = useCinema((s) => s.shot);
  const pet = useAppStore((s) => s.pet?.name ?? "");
  const s = shot === null ? null : SHOTS[shot];
  const text = s ? s.text(pet) : "";
  useEffect(() => {
    if (!text) return;
    const t = setTimeout(() => speak(text), 500);
    return () => clearTimeout(t);
  }, [text]);
  return (
    <AnimatePresence>
      {s && shot !== null && (
        <motion.div key="cinema" className="fixed inset-0 z-[55]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-label="새싹 마을 둘러보기">
          <motion.div className="absolute inset-x-0 top-0 h-[11vh] bg-black" initial={{ y: "-100%" }} animate={{ y: 0 }} exit={{ y: "-100%" }} />
          <motion.div className="absolute inset-x-0 bottom-0 h-[11vh] bg-black" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} />
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              useCinema.getState().end();
            }}
            className="font-display absolute top-[calc(11vh+10px)] right-3 min-h-14 rounded-full bg-black/45 px-5 text-lg text-white"
          >
            건너뛰기 ⏭
          </button>
          <div className="absolute inset-x-3 bottom-[calc(11vh+12px)] mx-auto max-w-md">
            <AnimatePresence mode="wait">
              <motion.div key={shot} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className="glass-strong rounded-[26px] p-4 shadow-2xl">
                <div className="flex items-start gap-2">
                  <span className="text-4xl" aria-hidden>
                    {s.icon}
                  </span>
                  <p className="font-display flex-1 text-xl leading-snug text-slate-800" aria-live="polite">
                    {text}
                  </p>
                  <SpeakButton text={text} />
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <span className="flex flex-1 gap-1.5" aria-hidden>
                    {SHOTS.map((_, i) => (
                      <span key={i} className={`h-2.5 flex-1 rounded-full ${i <= shot ? "bg-amber-400" : "bg-slate-200"}`} />
                    ))}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx("whoosh");
                      stopSpeaking();
                      useCinema.getState().next();
                    }}
                    className="chunky btn-shine font-display min-h-14 rounded-2xl bg-gradient-to-b from-amber-300 to-orange-400 px-6 text-xl text-white [--chunky:#d9771c]"
                  >
                    {shot + 1 < SHOTS.length ? "다음 ▶" : "출발! 🐾"}
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
