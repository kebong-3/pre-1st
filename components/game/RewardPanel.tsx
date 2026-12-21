"use client";

import { motion } from "motion/react";
import { useEffect } from "react";
import MyPet from "./MyPet";
import { collectLine, growLine, rewardChips, rewardTitle, openRewardPanel, type COLLECTION_ONLY } from "@/lib/rewards";
import { stageFromXp } from "@/lib/pet";
import { useAppStore } from "@/lib/store";

/**
 * 보상 화면(하나로 합친 팝업): 펫이 응원하며 ⭐별·💗하트만 보여 준다.
 * 성장은 숫자 없이 "쑥 자랐어", 모은 것(스티커·도장 등)은 작은 한 줄(lib/rewards.ts 규칙).
 * 떠 있는 동안 위쪽 성장 알림은 숨긴다(팝업 겹침 방지).
 */
export default function RewardPanel({
  stars,
  hearts = 0,
  xp = 0,
  collect,
}: {
  stars: number;
  hearts?: number;
  xp?: number;
  collect?: { what: (typeof COLLECTION_ONLY)[number]; name: string; where: "도감" | "수첩"; emoji?: string };
}) {
  const pet = useAppStore((s) => s.pet);
  const stage = stageFromXp(useAppStore((s) => s.xp));
  useEffect(() => openRewardPanel(), []);
  const chips = rewardChips({ stars, hearts });
  const grow = growLine(pet?.name, xp > 0);
  return (
    <motion.div
      initial={{ scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 16 }}
      className="relative flex items-center gap-3 rounded-[28px] bg-gradient-to-b from-amber-100 to-orange-100 p-3 shadow-[0_8px_24px_rgba(200,120,30,.2)]"
      role="status"
    >
      <div className="shrink-0">{pet ? <MyPet size={104} mood={stage === 0 ? "idle" : "cheer"} /> : <span className="text-6xl">⭐</span>}</div>
      <div className="flex min-w-0 flex-col gap-1 break-keep">
        <p className="font-display text-2xl text-orange-600">{rewardTitle({ stars, hearts })}</p>
        {chips.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <span key={c.kind} className={`font-display star-pop rounded-full bg-white px-3 text-lg ${c.kind === "star" ? "text-amber-600" : "text-pink-600"}`}>
                {c.emoji} +{c.kind === "star" ? stars : hearts}
              </span>
            ))}
          </div>
        )}
        {grow && <p className="text-base text-slate-600">🌱 {grow}</p>}
        {collect && (
          <p className="text-base text-violet-600">
            {collect.emoji ? `${collect.emoji} ` : "📖 "}
            {collectLine(collect)}
          </p>
        )}
      </div>
    </motion.div>
  );
}
