"use client";

/** 구름 타기 화면: 데려온 아기 구름 일곱 칸, 울음소리 나는 쪽 화살표, 뿌웅 단추, 내리기 */

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { BABIES, babyWords, nearestBaby } from "@/lib/cloud-ride";
import { useAppStore } from "@/lib/store";
import { dist } from "@/lib/village";
import { goCloud } from "./CloudRide";
import { useCloudHere, useFlyUi } from "./flyUi";
import { player } from "./playerState";

const BIG = "chunky btn-shine font-display flex min-h-20 items-center justify-center gap-2 rounded-[26px] bg-gradient-to-b text-2xl text-white text-outline";

export function FlyTop() {
  const caught = useFlyUi((s) => s.caught);
  return (
    <div className="mx-auto mt-2 flex w-fit items-center gap-1.5 rounded-full bg-white/90 px-4 py-2 shadow-md" role="img" aria-label={`데려온 아기 구름 ${caught.length}마리, 모두 ${BABIES.length}마리`}>
      {BABIES.map((b, i) => (
        <motion.span key={b.color} animate={caught.includes(i) ? { scale: [1, 1.5, 1] } : { scale: 1 }} className="size-8 rounded-full border-2 border-white shadow-inner" style={{ backgroundColor: caught.includes(i) ? b.color : "#DEE2E6" }} />
      ))}
    </div>
  );
}

export function FlyBar() {
  const won = useFlyUi((s) => s.won);
  const party = useAppStore((s) => s.daysDone.includes("party-sat"));
  const { puff, land } = useFlyUi.getState();
  const arrow = useRef<HTMLSpanElement>(null);
  const [text, setText] = useState("난다, 난다! 화면을 끌어 봐!");
  useEffect(() => {
    if (won) return;
    const t = setInterval(() => {
      const { babies, caught } = useFlyUi.getState();
      const i = nearestBaby(player.pos, babies, caught);
      if (i < 0) return;
      const [x, z] = babies[i];
      if (arrow.current) arrow.current.style.transform = `rotate(${Math.atan2(x - player.pos[0], player.pos[1] - z)}rad)`;
      setText(babyWords(dist(player.pos, babies[i])));
    }, 250);
    return () => clearInterval(t);
  }, [won]);
  return (
    <div className="glass-strong rounded-[28px] p-3 shadow-lg" role="dialog" aria-label="구름 타기">
      <div className="flex items-center gap-3">
        {won ? (
          <span className="text-5xl" aria-hidden>
            🌈
          </span>
        ) : (
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-sky-400 shadow-inner" aria-hidden>
            <span ref={arrow} className="font-display text-4xl leading-none text-white transition-transform duration-200">
              ⬆
            </span>
          </span>
        )}
        <p className="font-display flex-1 text-xl leading-snug break-keep text-slate-700">{won ? "일곱 구름이 무지개가 됐어! 더 날아 볼까?" : text}</p>
      </div>
      <div className="mt-2 grid grid-cols-[2fr_1fr] gap-2">
        <button type="button" onPointerDown={puff} onClick={(e) => e.detail === 0 && puff()} className={`${BIG} touch-none select-none ${party ? "from-fuchsia-400 to-violet-600 [--chunky:#5f3dc4]" : "from-sky-400 to-blue-600 [--chunky:#1c5fb8]"}`}>
          <span aria-hidden className="text-4xl">
            💨
          </span>
          {party ? "뿌웅!" : "슈웅!"}
        </button>
        <button type="button" onClick={land} className="chunky font-display min-h-20 rounded-[26px] bg-white text-xl text-slate-600 [--chunky:#e2e8f0]">
          내리기
        </button>
      </div>
    </div>
  );
}

/** 깜빡이 옆에 서면 뜨는 단추 */
export function FlyInvite() {
  const here = useCloudHere();
  const near = useFlyUi((s) => s.near);
  if (!here || !near) return null;
  return (
    <motion.button type="button" onClick={() => goCloud()} initial={{ scale: 0 }} animate={{ scale: 1 }} className={`${BIG} mb-2 px-5 from-sky-400 to-blue-600 [--chunky:#1c5fb8]`}>
      <span className="text-4xl" aria-hidden>
        ☁️
      </span>
      깜빡이 타기!
    </motion.button>
  );
}
