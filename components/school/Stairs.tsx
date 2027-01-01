"use client";

/** 층을 옮기는 짧은 장면: 건물 옆모습에서 펫이 계단을 콩콩 오르내린다 */
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import MyPet from "@/components/game/MyPet";
import { playSfx } from "@/lib/sfx";
import { FLOORS, TINT, type FloorNo } from "@/lib/school-house";
import { speakAs } from "@/lib/tts";

const WALK_MS = 1700;
const HIGH = 150;
const STEPS = 8;

export default function Stairs({ from, to, onDone }: { from: FloorNo; to: FloorNo; onDone: () => void }) {
  const reduce = Boolean(useReducedMotion());
  const end = useRef(onDone);
  useEffect(() => {
    end.current = onDone;
  });
  useEffect(() => {
    speakAs("pet", `${to}층으로! 하나, 둘, 하나, 둘!`);
    const beats = Array.from({ length: STEPS }, (_, i) => setTimeout(() => playSfx("step"), (i * WALK_MS) / STEPS));
    const ding = setTimeout(() => playSfx("arrive"), WALK_MS);
    const fin = setTimeout(() => end.current(), WALK_MS + 350);
    return () => [...beats, ding, fin].forEach(clearTimeout);
  }, [to]);
  const dir = Math.sign(to - from);
  const path = Array.from({ length: STEPS * Math.abs(to - from) + 1 }, (_, i) => i);
  const last = path.length - 1;
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-gradient-to-b from-sky-400 to-sky-100" role="status" aria-label={`${to}층으로 가는 중`}>
      <div className="relative w-[300px] border-8 border-white shadow-2xl" style={{ height: HIGH * 3 + 16 }}>
        {FLOORS.map((f) => (
          <div key={f} className="absolute inset-x-0 border-b-8 border-white" style={{ bottom: (f - 1) * HIGH, height: HIGH, backgroundColor: TINT[f] }}>
            <span className={`font-display absolute top-2 left-3 z-10 rounded-full px-4 text-3xl ${f === to ? "bg-amber-300 text-amber-950" : "bg-white/85 text-slate-600"}`}>{f}층</span>
            {f < 3 &&
              Array.from({ length: STEPS }, (_, i) => <span key={i} aria-hidden className="absolute rounded-sm bg-white/70" style={{ left: 20 + i * 27, bottom: 0, width: 27, height: ((i + 1) * (HIGH - 8)) / STEPS }} />)}
          </div>
        ))}
        <motion.div
          className="absolute left-0"
          initial={{ x: dir > 0 ? 0 : 205, bottom: (from - 1) * HIGH }}
          animate={reduce ? { bottom: (to - 1) * HIGH } : { x: path.map((i) => (dir > 0 ? (i / last) * 205 : 205 - (i / last) * 205)), bottom: path.map((i) => (from - 1) * HIGH + dir * (i / last) * HIGH * Math.abs(to - from) + (i % 2 ? 16 : 0)) }}
          transition={{ duration: WALK_MS / 1000, ease: "linear" }}
        >
          <MyPet mood="happy" size={84} />
        </motion.div>
      </div>
    </div>
  );
}
