"use client";

/** 놀이터 단추: 땅에서는 폴짝, 퐁퐁 위에서는 더 높이, 도는 판에서는 빙글 */
import { AnimatePresence, motion } from "motion/react";
import { pressYard } from "@/lib/yard";
import { playSfx } from "@/lib/sfx";
import { player, useVillageUi, useYardUi } from "./playerState";

const LOOKS = {
  jump: { emoji: "🐾", label: "폴짝", cls: "from-sky-300 to-blue-500 [--chunky:#1c5fb8]" },
  high: { emoji: "🚀", label: "더 높이", cls: "from-amber-300 to-orange-500 [--chunky:#d9480f]" },
  spin: { emoji: "🌀", label: "빙글!", cls: "from-fuchsia-300 to-violet-500 [--chunky:#7048e8]" },
} as const;

export default function YardPad() {
  const pad = useYardUi((s) => s.pad);
  const push = () => {
    useVillageUi.getState().markWalked();
    pressYard(player.yard);
    if (pad === "spin") playSfx("whoosh");
  };
  return (
    <AnimatePresence>
      {pad && (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="pointer-events-none absolute right-3 bottom-[calc(186px+env(safe-area-inset-bottom))] z-30">
          <button
            type="button"
            onPointerDown={push}
            onClick={(e) => {
              if (e.detail === 0) push();
            }}
            className={`chunky font-display pointer-events-auto grid size-24 touch-none place-items-center content-center rounded-full bg-gradient-to-b text-lg leading-none text-white select-none ${LOOKS[pad].cls}`}
          >
            <span aria-hidden className="text-4xl">
              {LOOKS[pad].emoji}
            </span>
            {LOOKS[pad].label}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
