"use client";

import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { stopSpeaking } from "@/lib/tts";
import { useEffect, useState } from "react";
import Pet from "./Pet";
import { EvolutionOverlay } from "./Evolution";
import { stageFromXp } from "@/lib/pet";
import { useAppStore, useHydrated } from "@/lib/store";

export default function GlobalOverlays() {
  const hydrated = useHydrated();
  if (!hydrated) return <StopSpeechOnRouteChange />;
  return (
    <>
      <StopSpeechOnRouteChange />
      <XpToast />
      <EvolutionOverlay />
    </>
  );
}

/** 화면이 바뀌면 읽어 주던 소리를 멈춘다(모든 화면 공통) */
function StopSpeechOnRouteChange() {
  const pathname = usePathname();
  useEffect(() => {
    stopSpeaking();
  }, [pathname]);
  return null;
}

function XpToast() {
  const gain = useAppStore((s) => s.lastGain);
  const pet = useAppStore((s) => s.pet);
  const stage = stageFromXp(useAppStore((s) => s.xp));
  const [hiddenKey, setHiddenKey] = useState<number | null>(null);

  useEffect(() => {
    if (!gain) return;
    const t = setTimeout(() => setHiddenKey(gain.key), 2400);
    return () => clearTimeout(t);
  }, [gain]);

  const show = gain && gain.key !== hiddenKey;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-24 z-50 flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {show && (
          <motion.div
            key={gain.key}
            initial={{ y: -30, opacity: 0, scale: 0.8 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -20, opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className="glass flex items-center gap-3 rounded-full py-1.5 pr-5 pl-1.5 shadow-[0_10px_30px_rgba(60,40,120,0.25)]"
          >
            <span className="grid size-11 place-items-center rounded-full bg-gradient-to-b from-lime-200 to-emerald-300">
              {pet ? <Pet color={pet.color} species={pet.species} stage={stage} mood={stage === 0 ? "idle" : "happy"} size={40} animate={false} /> : "🌱"}
            </span>
            <span className="font-display text-xl text-emerald-600">+{gain.xp} 성장</span>
            <span className="font-display text-base text-slate-600">{gain.label}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

