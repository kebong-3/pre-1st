"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import Pet from "@/components/game/Pet";
import { Speakable } from "@/components/ui";
import { emotions } from "@/lib/content";
import { localDateKey, stageFromXp } from "@/lib/pet";
import { stopSpeaking } from "@/lib/tts";
import { useAppStore, type Mood } from "@/lib/store";

/**
 * 하루 한 번 기분 체크인(홈 위쪽 카드). 기록은 부모 리포트에서만 보인다.
 * "걱정돼요"를 고르면 펫이 공감하고 걱정 상자에 넣는 작은 의식을 한다.
 */
export default function MoodCheckin() {
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const moods = useAppStore((s) => s.moods);
  const checkinMood = useAppStore((s) => s.checkinMood);
  const [picked, setPicked] = useState<Mood | null>(null);
  const [boxed, setBoxed] = useState(false);
  const [closed, setClosed] = useState(false);

  const today = localDateKey();
  const doneToday = moods.some((m) => m.date === today);
  if (closed || !pet || (doneToday && !picked)) return null;

  const option = emotions.checkin.find((c) => c.id === picked);
  const close = () => {
    stopSpeaking();
    setClosed(true);
  };

  return (
    <section className="glass mt-4 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(40,30,90,.12)]" aria-label="오늘 기분">
      {!option ? (
        <>
          <Speakable as="h2" text="오늘 기분은 어때?" className="font-display text-2xl text-slate-700" />
          <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="기분 고르기">
            {emotions.checkin.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  stopSpeaking();
                  checkinMood(c.id);
                  setPicked(c.id);
                }}
                className="chunky flex min-h-24 flex-col items-center justify-center gap-1 rounded-3xl bg-white [--chunky:#e2e8f0]"
              >
                <span className="text-4xl" aria-hidden>
                  {c.emoji}
                </span>
                <span className="font-display text-lg leading-tight text-slate-700">{c.label}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center gap-3 text-center">
          <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} mood={picked === "worried" && !boxed ? "worried" : "happy"} size={110} />
          <Speakable
            text={boxed ? "걱정은 상자에 넣어 뒀어. 언제든 어른에게 이야기해도 돼." : option.petReply}
            className="font-display text-xl leading-relaxed text-slate-700"
          />
          {picked === "worried" && !boxed ? (
            <WorryBox onDone={() => setBoxed(true)} />
          ) : (
            <button type="button" onClick={close} className="chunky font-display min-h-14 w-full rounded-3xl bg-amber-300 text-xl text-slate-800 [--chunky:#d9a21c]">
              고마워! 👋
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function WorryBox({ onDone }: { onDone: () => void }) {
  const [moving, setMoving] = useState(false);
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div className="relative flex h-24 w-full items-end justify-center">
        <AnimatePresence>
          {!moving && (
            <motion.span key="cloud" className="absolute top-0 text-5xl" exit={{ y: 56, scale: 0.2, opacity: 0 }} transition={{ duration: 0.7 }} aria-hidden>
              ☁️
            </motion.span>
          )}
        </AnimatePresence>
        <motion.span className="text-5xl" animate={moving ? { scale: [1, 1.2, 1] } : {}} transition={{ delay: 0.6 }} aria-hidden>
          📦
        </motion.span>
      </div>
      <button
        type="button"
        disabled={moving}
        onClick={() => {
          stopSpeaking();
          setMoving(true);
          setTimeout(onDone, 900);
        }}
        className="chunky font-display min-h-14 w-full rounded-3xl bg-sky-200 text-xl text-slate-800 [--chunky:#7cb8e0] disabled:opacity-60"
      >
        ☁️ 걱정 상자에 넣기
      </button>
    </div>
  );
}
