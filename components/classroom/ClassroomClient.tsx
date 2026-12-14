"use client";

import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import GameShell from "@/components/game/GameShell";
import Pet from "@/components/game/Pet";
import { usePetLook } from "@/components/game/usePetLook";
import { SpeakButton, Speakable } from "@/components/ui";
import { CLASS_OBJECTS, type ClassObject } from "@/lib/classroom";
import { stageFromXp } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { speak, stopSpeaking } from "@/lib/tts";
import { useAppStore, useHydrated } from "@/lib/store";

/** 자유놀이 교실: 정답·보상 없이 눌러 보는 쉬는 공간 */
export default function ClassroomClient() {
  const hydrated = useHydrated();
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const look = usePetLook();
  const [taps, setTaps] = useState<Record<string, number>>({});
  const [line, setLine] = useState("교실을 마음껏 둘러봐. 궁금한 걸 톡 눌러 봐!");
  const speakTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useLayoutEffect(
    () => () => {
      if (speakTimer.current) clearTimeout(speakTimer.current);
      stopSpeaking();
    },
    [],
  );

  const tap = (o: ClassObject) => {
    const n = taps[o.id] ?? 0;
    setTaps((t) => ({ ...t, [o.id]: n + 1 }));
    playSfx(o.sfx, n);
    const text = o.lines[n % 2];
    setLine(text);
    // 효과음이 끝난 뒤 대사를 읽어 준다(연타하면 마지막 것만)
    if (speakTimer.current) clearTimeout(speakTimer.current);
    stopSpeaking();
    speakTimer.current = setTimeout(() => speak(text), 350);
  };

  if (!hydrated) {
    return (
      <GameShell>
        <div className="font-display flex flex-1 items-center justify-center text-2xl text-slate-600">준비하고 있어요…</div>
      </GameShell>
    );
  }

  return (
    <GameShell>
      <div className="flex flex-1 flex-col gap-3">
        <Speakable as="h1" text="🧸 자유 교실" speakText="자유 교실. 정답은 없어. 궁금한 걸 마음껏 눌러 봐!" className="font-display text-3xl text-slate-700" />
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[28px] shadow-[0_8px_24px_rgba(40,30,90,.15)]">
          {/* 벽·바닥 */}
          <div className="absolute inset-x-0 top-0 h-[58%] bg-gradient-to-b from-amber-50 to-yellow-100" />
          <div className="absolute inset-x-0 bottom-0 h-[42%] bg-[repeating-linear-gradient(90deg,#e8c08a_0_38px,#deb47c_38px_40px)]" />
          <div className="absolute top-[3%] left-1/2 h-[20%] w-[52%] -translate-x-1/2 rounded-xl border-[6px] border-amber-700/70 bg-emerald-700/85" aria-hidden />
          <div className="absolute top-[28%] left-[30%] h-[16%] w-[18%] rounded-lg border-4 border-white bg-sky-200/80" aria-hidden />
          <div className="absolute top-[28%] right-[30%] h-[16%] w-[18%] rounded-lg border-4 border-white bg-sky-200/80" aria-hidden />

          {pet && (
            <div className="pointer-events-none absolute bottom-[2%] left-1/2 -translate-x-1/2">
              <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} mood="happy" size={120} look={look} />
            </div>
          )}

          {CLASS_OBJECTS.map((o) => (
            <motion.button
              key={o.id}
              type="button"
              onClick={() => tap(o)}
              aria-label={o.label}
              className="absolute grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl bg-white/70 text-4xl shadow-md backdrop-blur-sm active:scale-95"
              style={{ left: `${o.x}%`, top: `${o.y}%` }}
            >
              <motion.span
                key={taps[o.id] ?? 0}
                animate={taps[o.id] ? { rotate: [0, -14, 12, -8, 6, 0], scale: [1, 1.2, 1] } : {}}
                transition={{ duration: 0.5 }}
                aria-hidden
              >
                {o.emoji}
              </motion.span>
            </motion.button>
          ))}
        </div>
        <motion.div key={line} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass flex items-start gap-2 rounded-3xl p-3" aria-live="polite">
          <p className="font-display flex-1 text-xl leading-snug text-slate-700">{line}</p>
          <SpeakButton text={line} />
        </motion.div>
      </div>
    </GameShell>
  );
}
