"use client";

import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { usePetLook } from "@/components/game/usePetLook";
import { newlyEarnedAtStage } from "@/lib/decor";
import { stopSpeaking } from "@/lib/tts";
import { useEffect, useMemo, useState } from "react";
import Pet from "./Pet";
import { SpeakButton } from "@/components/ui";
import { STAGES, stageFromXp, type Stage } from "@/lib/pet";
import { euro, iGa } from "@/lib/josa";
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

const CONFETTI_COLORS = ["#FF6B8B", "#FFD43B", "#69DB7C", "#4DABF7", "#B197FC", "#FFA94D"];

function Confetti() {
  // 표시될 때 한 번만 무작위 위치를 만든다
  const pieces = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        dx: `${((i * 53) % 60) - 30}vw`,
        rot: `${(i * 97) % 720}deg`,
        dur: `${2.2 + ((i * 13) % 10) / 10}s`,
        delay: `${((i * 7) % 10) / 20}s`,
      })),
    [],
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti"
          style={{ left: p.left, background: p.color, ["--dx" as string]: p.dx, ["--rot" as string]: p.rot, ["--dur" as string]: p.dur, ["--delay" as string]: p.delay }}
        />
      ))}
    </div>
  );
}

function EvolutionOverlay() {
  const levelUp = useAppStore((s) => s.levelUp);
  const pet = useAppStore((s) => s.pet);
  const dismiss = useAppStore((s) => s.dismissLevelUp);
  const look = usePetLook();
  const [phase, setPhase] = useState<"charge" | "flash" | "reveal">("charge");

  useEffect(() => {
    if (!levelUp || !pet) return;
    const t1 = setTimeout(() => setPhase("flash"), 1700);
    const t2 = setTimeout(() => setPhase("reveal"), 2200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      setPhase("charge");
    };
  }, [levelUp, pet]);

  if (!levelUp || !pet) return null;
  const to = STAGES[levelUp.to];
  const hatched = levelUp.from === 0;
  const message = hatched
    ? `알에서 ${iGa(pet.name)} 태어났어! 앞으로 같이 학교 갈 준비 하자!`
    : `와! ${iGa(pet.name)} '${to.title}'${euro(to.title).slice(to.title.length)} 자랐어! ${to.desc}.`;
  const fresh = newlyEarnedAtStage(levelUp.to as Stage);
  const playground = fresh.length > 0 ? `새 놀이터가 열렸어! 꾸미기에 ${iGa(fresh.map((d) => d.label).join(", "))} 생겼어.` : "";

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#5b4bb7_0%,#2a1f63_70%)] px-6" role="dialog" aria-modal="true" aria-label="펫이 자랐어요">
      {/* 회전 빛줄기 */}
      <div className="rays-spin absolute top-1/2 left-1/2 size-[140vmax] -translate-x-1/2 -translate-y-1/2 opacity-25" aria-hidden>
        <svg viewBox="0 0 200 200" className="size-full">
          <defs>
            <linearGradient id="ray" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#FFE58A" />
              <stop offset="100%" stopColor="#FFE58A" stopOpacity="0" />
            </linearGradient>
          </defs>
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d="M100 100 L95 0 L105 0Z" fill="url(#ray)" transform={`rotate(${i * 22.5} 100 100)`} />
          ))}
        </svg>
      </div>

      <div className="relative flex flex-col items-center gap-4 text-center">
        <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="font-display text-2xl text-amber-200 drop-shadow">
          {phase === "reveal" ? (hatched ? "🎉 태어났어요!" : "✨ 성장했어요!") : "어? 몸이 반짝반짝…"}
        </motion.p>

        <div className="relative grid size-72 place-items-center">
          <AnimatePresence mode="wait">
            {phase !== "reveal" ? (
              <motion.div
                key="old"
                animate={{ rotate: [0, -6, 6, -8, 8, -4, 0], scale: phase === "flash" ? 1.25 : [1, 1.04, 1] }}
                transition={{ duration: phase === "flash" ? 0.4 : 0.8, repeat: phase === "flash" ? 0 : Infinity }}
                exit={{ opacity: 0, scale: 1.4, transition: { duration: 0.2 } }}
              >
                <Pet color={pet.color} species={pet.species} stage={levelUp.from as Stage} size={240} silhouette={phase === "flash"} animate={false} look={look} />
              </motion.div>
            ) : (
              <motion.div key="new" initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>
                <Pet color={pet.color} species={pet.species} stage={levelUp.to as Stage} mood="cheer" size={260} look={look} />
              </motion.div>
            )}
          </AnimatePresence>
          {phase === "flash" && <motion.div className="absolute inset-0 rounded-full bg-white" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 1, 0], scale: 1.6 }} transition={{ duration: 0.5 }} />}
        </div>

        {phase === "reveal" && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="flex flex-col items-center gap-4">
            <div className="glass flex items-start gap-3 rounded-3xl p-4 text-left text-slate-700">
              <p className="font-display flex-1 text-xl leading-relaxed">{message}</p>
              <SpeakButton text={playground ? `${message} ${playground}` : message} />
            </div>
            {playground && (
              <motion.p
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.7, type: "spring" }}
                className="font-display relative z-10 rounded-3xl bg-white px-5 py-3 text-lg text-violet-700 shadow-lg ring-4 ring-pink-300"
              >
                🎉 {playground}
              </motion.p>
            )}
            <button
              type="button"
              onClick={dismiss}
              className="chunky font-display btn-shine min-h-16 rounded-3xl bg-gradient-to-b from-amber-300 to-orange-400 px-12 text-2xl text-white text-outline [--chunky:#d9771c]"
            >
              좋아!
            </button>
          </motion.div>
        )}
      </div>
      {phase === "reveal" && <Confetti />}
    </div>
  );
}

