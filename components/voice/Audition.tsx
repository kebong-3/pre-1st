"use client";

/** 목소리 오디션: 여섯이 서로 읽어 주겠다고 나선다. 톡 하면 무대로 뛰어나와 한마디, 마음에 들면 "너로 정했어!" */

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import GameShell from "@/components/game/GameShell";
import MyPet from "@/components/game/MyPet";
import { useMouth } from "@/components/game/useMouth";
import { Speakable } from "@/components/ui";
import { guideId, guideOf, GUIDES, setGuide, subscribeGuide, type Guide, type GuideId } from "@/lib/guide-voice";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak, speakToy, stopSpeaking } from "@/lib/tts";

const PER = 3;
const ENTER = { clear: "tick", cozy: "slide", brave: "toot", big: "drum", tiny: "ding", pet: "squeak" } as const;

export default function Audition({ onHome }: { onHome: () => void }) {
  const reduce = useReducedMotion() ?? false;
  const mine = useSyncExternalStore(subscribeGuide, guideId, () => "clear" as GuideId);
  const finishFun = useAppStore((s) => s.finishFun);
  const [page, setPage] = useState(0);
  const [who, setWho] = useState<GuideId | null>(null);
  /** 방금 뽑힌 목소리 */
  const [won, setWon] = useState(false);
  const face = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useMouth(face, !reduce);
  useEffect(() => {
    const t = setTimeout(() => speak("누가 읽어 주면 좋겠어? 톡 눌러서 목소리를 들어 봐!"), 500);
    return () => {
      clearTimeout(t);
      clearTimeout(timer.current);
      stopSpeaking();
    };
  }, []);

  const now = who ? guideOf(who) : null;
  const say = (g: Guide, text: string) => speakToy([{ text, voice: g.voice }]);
  const call = (g: Guide) => {
    stopSpeaking();
    playSfx(ENTER[g.id]);
    setWho(g.id);
    setWon(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => say(g, g.hello), 420);
  };
  const choose = () => {
    if (!now) return;
    clearTimeout(timer.current);
    setGuide(now.id);
    setWon(true);
    finishFun("voice:guide");
    playSfx("fanfare");
    say(now, now.picked);
  };
  const line = !now ? "누가 읽어 줄까?" : won ? now.picked : now.hello;

  return (
    <GameShell focus>
      <div className="flex flex-1 flex-col gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={onHome} aria-label="목소리 놀이로 돌아가기" className="chunky grid size-14 shrink-0 place-items-center rounded-full bg-white text-2xl text-slate-700 [--chunky:#e2e8f0]">
            ◀
          </button>
          <div className="min-w-0 flex-1">
            <Speakable as="h1" text="목소리 오디션" speakText="누가 읽어 주면 좋겠어? 톡 눌러서 목소리를 들어 봐!" className="font-display self-center text-2xl text-slate-700" />
          </div>
        </div>

        <div className="relative flex h-56 flex-col items-center justify-end overflow-hidden rounded-[28px] bg-gradient-to-b from-indigo-900 to-violet-700 shadow-[0_8px_24px_rgba(40,30,90,.2)]">
          <div className="absolute bottom-0 h-10 w-full bg-gradient-to-b from-amber-600 to-amber-800" />
          <div className="absolute left-1/2 top-0 h-full w-48 -translate-x-1/2 bg-gradient-to-b from-yellow-100/50 to-transparent [clip-path:polygon(38%_0,62%_0,100%_100%,0_100%)]" />
          <p className="font-display absolute inset-x-3 top-3 z-10 rounded-3xl bg-white/95 px-4 py-2 text-center text-xl leading-snug break-keep text-slate-800" role="status">
            {line}
          </p>
          {now ? (
            <motion.div key={now.id} initial={reduce ? false : { y: 160, rotate: -20 }} animate={{ y: 0, rotate: won && !reduce ? [0, -10, 10, -10, 10, 0] : 0 }} transition={{ type: won ? "tween" : "spring", stiffness: 220, damping: 13, duration: 0.9 }} className="relative mb-4">
              <div ref={face} style={{ transform: "scale(calc(1 + var(--talk,0)*.18), calc(1 + var(--talk,0)*.3))", transformOrigin: "50% 100%" }}>
                <Body g={now} size={120} />
              </div>
            </motion.div>
          ) : (
            <span className="relative mb-6 text-7xl" aria-hidden>
              ❔
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2" role="group" aria-label="목소리 고르기">
          {GUIDES.slice(page * PER, page * PER + PER).map((g) => (
            <button key={g.id} type="button" onClick={() => call(g)} aria-pressed={who === g.id} className={`chunky font-display relative flex min-h-32 flex-col items-center justify-center gap-1 rounded-3xl px-1 text-lg leading-tight break-keep text-slate-700 ${who === g.id ? "bg-amber-200 [--chunky:#e0b04a]" : "bg-white [--chunky:#e2e8f0]"}`}>
              <Body g={g} size={60} />
              {g.name}
              {mine === g.id && (
                <span className="absolute -top-2 right-1 rounded-full bg-emerald-600 px-2 text-sm text-white">지금</span>
              )}
            </button>
          ))}
        </div>
        <div className="mt-auto grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              playSfx("slide");
              setPage(1 - page);
            }}
            className={`chunky font-display min-h-16 rounded-3xl bg-white text-xl text-slate-700 [--chunky:#e2e8f0] ${now ? "" : "col-span-2"}`}
          >
            다른 목소리 ▶
          </button>
          {now && (
            <button
              type="button"
              onClick={won ? onHome : choose}
              className={`chunky btn-shine font-display min-h-16 rounded-3xl bg-gradient-to-b text-xl ${won ? "from-amber-200 to-amber-400 text-slate-800 [--chunky:#d9a21c]" : "from-lime-300 to-emerald-500 text-white text-outline [--chunky:#2b8a3e]"}`}
            >
              {won ? "다 골랐어 🎉" : "너로 정했어! 👉"}
            </button>
          )}
        </div>
      </div>
    </GameShell>
  );
}

function Body({ g, size }: { g: Guide; size: number }) {
  if (g.id === "pet") return <MyPet size={size} mood="cheer" minStage={1} animate={false} />;
  return (
    <span className="relative block leading-none" style={{ fontSize: size * 0.86 }} aria-hidden>
      {g.emoji}
    </span>
  );
}
