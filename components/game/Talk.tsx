"use client";

import { motion } from "motion/react";
import { useEffect } from "react";
import MyPet from "@/components/game/MyPet";
import Pet from "@/components/game/Pet";
import { SpeakButton } from "@/components/ui";
import { castLook, CHARACTERS, type CastId } from "@/lib/cast";
import { localDateKey } from "@/lib/pet";
import { useAppStore } from "@/lib/store";
import { speakAs } from "@/lib/tts";

const GO = "chunky font-display flex min-h-16 items-center justify-center gap-2 rounded-3xl px-4 btn-shine bg-gradient-to-b from-lime-300 to-emerald-500 text-2xl text-white [--chunky:#2b8a3e]";

/** 큰 얼굴이 나오는 대화. 어디를 눌러도 넘어간다 */
export default function Talk({ line, last, reduce, onNext }: { line: { who: CastId | "pet"; text: string }; last: boolean; reduce: boolean; onNext: () => void }) {
  const name = useAppStore((s) => s.pet?.name ?? "펫");
  const c = line.who === "pet" ? null : CHARACTERS[line.who];
  useEffect(() => void speakAs(line.who, line.text), [line]);
  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-end px-3 pb-[calc(14px+env(safe-area-inset-bottom))]" onClick={onNext}>
      <div className="mx-auto w-full max-w-md">
        <motion.div initial={reduce ? false : { y: 60, scale: 0.7, rotate: -8 }} animate={{ y: 0, scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 13 }} className="-mb-5 ml-2 w-fit">
          {c ? <Pet color={c.color} species={c.species} stage={2} mood="surprised" size={190} look={castLook(c.id, localDateKey())} /> : <MyPet size={190} mood="cheer" minStage={1} />}
        </motion.div>
        <div className="glass-strong relative rounded-[30px] p-4 pt-6 shadow-2xl">
          <span className="font-display absolute -top-4 left-5 rounded-full bg-violet-500 px-4 py-1 text-lg text-white shadow">{c?.name ?? name}</span>
          <div className="flex items-start gap-2">
            <p className="font-display min-h-20 flex-1 text-2xl leading-snug text-slate-800" aria-live="polite">
              {line.text}
            </p>
            <span onClick={(e) => e.stopPropagation()}>
              <SpeakButton text={line.text} who={line.who} />
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNext();
            }}
            className={`${GO} mt-2 w-full`}
          >
            {last ? "좋아! ▶" : "다음 ▶"}
          </button>
        </div>
      </div>
    </div>
  );
}
