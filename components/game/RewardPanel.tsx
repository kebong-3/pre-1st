"use client";

import { motion } from "motion/react";
import Pet from "./Pet";
import { stageFromXp } from "@/lib/pet";
import { useAppStore } from "@/lib/store";

/** 보상 화면: 펫이 응원하며 별·성장치를 보여 준다 */
export default function RewardPanel({ stars, xp }: { stars: number; xp: number }) {
  const pet = useAppStore((s) => s.pet);
  const stage = stageFromXp(useAppStore((s) => s.xp));
  return (
    <motion.div
      initial={{ scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 16 }}
      className="relative flex items-center gap-3 rounded-[28px] bg-gradient-to-b from-amber-100 to-orange-100 p-3 shadow-[0_8px_24px_rgba(200,120,30,.2)]"
      role="status"
    >
      <div className="shrink-0">{pet ? <Pet color={pet.color} species={pet.species} stage={stage} mood={stage === 0 ? "idle" : "cheer"} size={104} /> : <span className="text-6xl">⭐</span>}</div>
      <div className="flex flex-col gap-1">
        <p className="font-display text-2xl text-orange-600">{stars > 0 ? `별 ${stars}개 획득!` : "또 해냈어!"}</p>
        <div className="flex flex-wrap gap-2">
          {stars > 0 && <span className="font-display star-pop rounded-full bg-white px-3 text-lg text-amber-600">⭐ +{stars}</span>}
          <span className="font-display rounded-full bg-white px-3 text-lg text-emerald-600">🌱 +{xp} 성장</span>
        </div>
        {pet && <p className="text-base text-slate-600">{pet.name}도 같이 자라고 있어!</p>}
      </div>
    </motion.div>
  );
}
