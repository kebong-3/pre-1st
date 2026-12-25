"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useEffect } from "react";
import { SpeakButton } from "@/components/ui";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { GATES } from "@/lib/village";
import { useGateUi } from "./gateUi";

/** 새 나라 문 앞: 들어가 볼까? */
export default function GateCard({ id }: { id: string }) {
  const g = GATES.find((q) => q.id === id)!;
  useEffect(() => {
    playSfx("chime");
    speak(g.say);
  }, [g]);
  return (
    <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} className="glass-strong rounded-[28px] p-3 shadow-lg" role="dialog" aria-label={g.label}>
      <div className="flex items-start gap-2">
        <span className="text-4xl" aria-hidden>
          {g.emoji}
        </span>
        <p className="font-display flex-1 text-lg leading-snug text-slate-700">{g.say}</p>
        <SpeakButton text={g.say} />
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <Link
          href={g.href}
          onClick={() => {
            playSfx("whoosh");
            useGateUi.getState().dismiss();
          }}
          className="chunky btn-shine font-display col-span-2 flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-lime-300 to-emerald-500 text-xl text-white [--chunky:#2b8a3e]"
        >
          {g.emoji} 떠나기!
        </Link>
        <button
          type="button"
          onClick={() => {
            playSfx("pop");
            useGateUi.getState().dismiss();
          }}
          className="chunky font-display min-h-16 rounded-2xl bg-white text-lg text-slate-600 [--chunky:#e2e8f0]"
        >
          그만
        </button>
      </div>
    </motion.div>
  );
}
