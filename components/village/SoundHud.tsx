"use client";

/** 소리 찾기 화면: 찾은 것 세 칸, 소리만큼 커지는 귀, 톡톡이에게 묻기, 다 찾았을 때 */

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SpeakButton } from "@/components/ui";
import { playSfx } from "@/lib/sfx";
import { hearWords, SEEK_COUNT } from "@/lib/sound-seek";
import { useAppStore } from "@/lib/store";
import { useSoundUi, useToktok } from "./soundUi";

const GO = "chunky btn-shine font-display bg-gradient-to-b text-white text-outline";

export function SoundTop() {
  const { list, n, just } = useSoundUi();
  return (
    <div className="mx-auto mt-2 max-w-md px-3">
      <div className="mx-auto flex w-fit items-center gap-2 rounded-full bg-white/90 px-4 py-1 shadow-md" role="img" aria-label={`찾은 소리 ${n}개, 모두 ${SEEK_COUNT}개`}>
        {Array.from({ length: SEEK_COUNT }, (_, i) => (
          <span key={i} className={`grid size-12 place-items-center rounded-full text-3xl ${i < n || (just && i === n) ? "bg-amber-200" : "bg-slate-200"}`}>
            {i < n || (just && i === n) ? list[i]?.emoji : "❔"}
          </span>
        ))}
      </div>
      <AnimatePresence>
        {just && (
          <motion.p key={just.id} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className="font-display mx-auto mt-3 w-fit rounded-3xl bg-white px-5 py-3 text-center text-2xl break-keep text-slate-800 shadow-xl">
            <span className="block text-6xl" aria-hidden>
              {just.emoji}
            </span>
            {just.found}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/** 소리가 날 때마다 퍼지는 물결. 물결 수와 크기가 소리 크기와 같다(소리를 꺼도 보고 찾을 수 있게) */
function EarMeter() {
  const { near, pan, at } = useSoundUi((s) => s.heard);
  const reduce = useReducedMotion();
  const rings = 1 + Math.round(near * 3);
  return (
    <div className="relative grid size-20 shrink-0 place-items-center" aria-hidden>
      {!reduce &&
        Array.from({ length: rings }, (_, i) => (
          <motion.span key={`${at}-${i}`} initial={{ scale: 0.5, opacity: 0.8 }} animate={{ scale: 1.1 + near * 0.6, opacity: 0 }} transition={{ duration: 0.8, delay: i * 0.12 }} className="absolute size-16 rounded-full border-4 border-pink-400" />
        ))}
      <motion.span key={at} initial={{ scale: 1.25 }} animate={{ scale: 0.75 + near * 0.4, x: pan * 6 }} className="text-6xl">
        👂
      </motion.span>
    </div>
  );
}

export function SoundBar() {
  const won = useSoundUi((s) => s.won);
  const near = useSoundUi((s) => s.heard.near);
  const it = useSoundUi((s) => s.list[s.n]);
  const { start, stop, lead } = useSoundUi.getState();
  const line = won ? "소리를 다 찾았다! 귀가 정말 쫑긋하구나!" : it ? hearWords(near, it.sound) : "";
  return (
    <div className="glass-strong rounded-[28px] p-3 shadow-lg" role="dialog" aria-label="톡톡이랑 소리 찾기">
      <div className="flex items-center gap-3">
        {won ? (
          <span className="text-5xl" aria-hidden>
            🎉
          </span>
        ) : (
          <EarMeter />
        )}
        <p className="font-display flex-1 text-xl leading-snug break-keep text-slate-700">{line}</p>
        {won && <SpeakButton text={line} />}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" onClick={won ? start : lead} className={`${GO} min-h-16 rounded-2xl text-xl ${won ? "from-lime-300 to-emerald-500 [--chunky:#2b8a3e]" : "from-amber-300 to-orange-400 [--chunky:#d9771c]"}`}>
          {won ? "👂 또 찾기!" : "🐣 어느 쪽이야?"}
        </button>
        <button
          type="button"
          onClick={() => {
            playSfx("pop");
            stop();
          }}
          className="chunky font-display min-h-16 rounded-2xl bg-white text-xl text-slate-600 [--chunky:#e2e8f0]"
        >
          그만
        </button>
      </div>
    </div>
  );
}

/** 톡톡이가 처음 놀자고 부르는 단추(한 번 놀고 나면 지도에서) */
export function SoundInvite() {
  const awake = useToktok();
  const played = useAppStore((s) => s.storySeen.includes("sound"));
  if (!awake || played) return null;
  return (
    <motion.button type="button" onClick={() => useSoundUi.getState().start()} initial={{ scale: 0 }} animate={{ scale: 1 }} className={`${GO} mb-2 flex min-h-16 items-center gap-2 rounded-[24px] from-amber-300 to-orange-400 px-4 text-xl [--chunky:#d9771c]`}>
      <span className="text-3xl" aria-hidden>
        🐣
      </span>
      톡톡이랑 소리 찾기!
    </motion.button>
  );
}
