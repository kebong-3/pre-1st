"use client";

/** 펫 방: 입학까지 남은 밤(보호자가 입학일을 골랐을 때만). 밤 스티커는 하루 한 장 */

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { SpeakButton } from "@/components/ui";
import { countdownOf, stickerOf } from "@/lib/countdown";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak } from "@/lib/tts";

export default function Countdown({ petName }: { petName: string }) {
  const entry = useAppStore((s) => s.entryDate);
  const stickers = useAppStore((s) => s.nightStickers);
  const stick = useAppStore((s) => s.stickNight);
  const reduce = useReducedMotion();
  if (!entry) return null;
  const today = localDateKey();
  const c = countdownOf(entry, today, petName);
  if (!c) return null;
  const stuck = stickers.includes(today);

  if (c.kind !== "before") {
    return (
      <section className="glass mt-4 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(40,30,90,.12)]" aria-label="입학">
        <div className="flex items-center gap-2">
          <span className="text-4xl" aria-hidden>
            {c.kind === "today" ? "🎉" : "🌷"}
          </span>
          <h2 className="font-display flex-1 text-2xl text-slate-700">{c.kind === "today" ? "오늘은 입학식!" : `입학한 지 ${c.day}일째`}</h2>
          <SpeakButton text={c.line} />
        </div>
        <p className="font-display mt-2 text-lg leading-snug text-slate-600">{c.line}</p>
        {c.kind === "after" && (
          <Link href="/play" className="chunky font-display mt-3 flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-rose-100 text-lg text-rose-800 [--chunky:#fcc2d7]">
            🌷 학교랑 친해지기 이야기
          </Link>
        )}
      </section>
    );
  }

  const onStick = () => {
    if (stick()) {
      playSfx("chime");
      speak(c.nights === 1 ? "스티커를 붙였어! 자고 일어나면 입학식이야!" : `스티커를 붙였어! 자고 일어나면 ${c.nights - 1}밤 남아.`);
    } else {
      playSfx("tick");
      speak("오늘 스티커는 벌써 붙였어. 내일 또 붙이자!");
    }
  };

  return (
    <section className="glass mt-4 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(40,30,90,.12)]" aria-label="입학까지 남은 밤">
      <div className="flex items-center gap-2">
        <span className="text-4xl" aria-hidden>
          🎒
        </span>
        <h2 className="font-display flex-1 text-2xl text-slate-700">
          입학까지 <span className="text-4xl text-amber-700">{c.nights}</span>밤
        </h2>
        <SpeakButton text={c.line} />
      </div>
      <p className="font-display mt-1 text-lg leading-snug text-slate-600">{c.line}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1 rounded-2xl bg-indigo-950/85 px-3 py-2" role="img" aria-label={`남은 밤 ${c.nights}개`}>
        {Array.from({ length: c.moons }, (_, i) => (
          <motion.span
            key={i}
            className="text-2xl"
            aria-hidden
            animate={reduce || i ? undefined : { scale: [1, 1.25, 1] }}
            transition={{ duration: 1.4, repeat: Infinity }}
          >
            🌙
          </motion.span>
        ))}
        {c.nights > c.moons && <span className="font-display ml-1 text-lg text-indigo-100">…더 많아요</span>}
      </div>
      {stickers.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1" role="img" aria-label={`붙인 스티커 ${stickers.length}장`}>
          {stickers.slice(-21).map((d) => (
            <span key={d} className="grid size-9 place-items-center rounded-xl bg-white/80 text-xl shadow-sm" aria-hidden>
              {stickerOf(d)}
            </span>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={onStick}
        className={`chunky font-display mt-3 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl text-xl ${stuck ? "bg-emerald-50 text-emerald-700 [--chunky:#b2f2bb]" : "bg-amber-300 text-amber-950 [--chunky:#e8a33d]"}`}
      >
        <span aria-hidden>{stuck ? "✓" : stickerOf(today)}</span>
        {stuck ? "오늘 스티커 붙였어" : "오늘 밤 스티커 붙이기"}
      </button>
    </section>
  );
}
