"use client";

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import GameShell from "@/components/game/GameShell";
import MyPet from "@/components/game/MyPet";
import Pet from "@/components/game/Pet";
import RewardPanel from "@/components/game/RewardPanel";
import TalkFace from "@/components/game/TalkFace";
import { useMouth } from "@/components/game/useMouth";
import { BigButton, Speakable } from "@/components/ui";
import { castLook, CHARACTERS, type CastId } from "@/lib/cast";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { prepareLine, speak, speakAs, stopSpeaking } from "@/lib/tts";
import { FOUND, makeGuess, NOT_ME } from "@/lib/voice-play";

type Who = CastId | "pet";

/** 커튼 뒤 목소리를 듣고 누구인지 고른다. 잘못 고르면 그 친구가 제 목소리로 알려 준다 */
export default function GuessGame({ onHome, onBox }: { onHome: () => void; onBox: () => void }) {
  const reduce = useReducedMotion() ?? false;
  const petName = useAppStore((s) => s.pet?.name ?? "내 펫");
  const finishFun = useAppStore((s) => s.finishFun);
  const [rounds] = useState(() => makeGuess());
  const [r, setR] = useState(0);
  const [tried, setTried] = useState<Who[]>([]);
  /** 방금 "나 아니야!" 한 친구 */
  const [hop, setHop] = useState<Who | null>(null);
  const [open, setOpen] = useState(false);
  const [end, setEnd] = useState<{ star: number } | null>(null);
  const curtain = useRef<HTMLDivElement>(null);
  const oops = useRef(0);
  const now = rounds[r];
  const next = rounds[r + 1];
  const nameOf = (w: Who) => (w === "pet" ? petName : CHARACTERS[w].name);
  useMouth(curtain, !reduce && !open, now.answer);

  const call = useCallback(() => speakAs(now.answer, now.line), [now]);
  useEffect(() => {
    if (end) return;
    const t = setTimeout(call, 900);
    return () => clearTimeout(t);
  }, [call, end]);
  useEffect(() => () => stopSpeaking(), []);

  const pick = (w: Who) => {
    if (open) return;
    if (w !== now.answer) {
      playSfx("boing");
      setTried((t) => (t.includes(w) ? t : [...t, w]));
      setHop(w);
      // 제 목소리를 들려준 다음, 커튼 뒤 목소리를 한 번 더
      speakAs(w, NOT_ME[oops.current++ % NOT_ME.length], {
        onEnd: () => {
          setHop(null);
          call();
        },
      });
      return;
    }
    stopSpeaking();
    playSfx("slide");
    setHop(null);
    setOpen(true);
    setTimeout(() => {
      playSfx("yay");
      speakAs(w, FOUND[r % FOUND.length]);
      if (next) prepareLine(next.answer, next.line);
    }, 450);
  };
  const go = () => {
    stopSpeaking();
    if (!next) {
      const star = finishFun("voice:guess") ? 1 : 0;
      setEnd({ star });
      playSfx("fanfare");
      speak("목소리만 듣고 다섯 친구를 다 찾았어! 귀가 쫑긋, 정말 밝구나!");
      return;
    }
    playSfx("slide");
    setOpen(false);
    setTried([]);
    setR(r + 1);
  };

  if (end)
    return (
      <GameShell>
        <div className="flex flex-1 flex-col gap-5">
          <Speakable as="h1" text="다 찾았어! 👂✨" className="font-display text-3xl text-slate-700" />
          <RewardPanel stars={end.star} />
          <div className="flex flex-wrap items-end justify-center gap-1" aria-hidden>
            {rounds.map(({ answer: w }) => (w === "pet" ? <MyPet key={w} size={84} mood="cheer" minStage={1} /> : <Pet key={w} color={CHARACTERS[w].color} species={CHARACTERS[w].species} stage={2} mood="cheer" size={76} look={castLook(w, localDateKey())} />))}
          </div>
          <div className="mt-auto flex flex-col gap-3">
            <BigButton onClick={onBox} color="bg-violet-300">
              🎛️ 목소리 요술 상자
            </BigButton>
            <BigButton onClick={onHome}>🎭 목소리 놀이로</BigButton>
          </div>
        </div>
      </GameShell>
    );

  return (
    <GameShell focus>
      <div className="flex flex-1 flex-col gap-3">
        <div className="flex items-center gap-2" role="img" aria-label={`다섯 번 가운데 ${r + 1}번째`}>
          {rounds.map((_, i) => (
            <span key={i} className={`h-3 flex-1 rounded-full ${i < r || (i === r && open) ? "bg-rose-400" : i === r ? "bg-rose-200" : "bg-white/80"}`} />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onHome} aria-label="목소리 놀이로 돌아가기" className="chunky grid size-14 shrink-0 place-items-center rounded-full bg-white text-2xl text-slate-700 [--chunky:#e2e8f0]">
            ◀
          </button>
          <div className="min-w-0 flex-1">
            <Speakable as="h1" text={open ? `${nameOf(now.answer)}!` : "누구 목소리게?"} speakText={open ? undefined : "커튼 뒤에 누가 있을까? 잘 듣고, 친구를 골라 봐."} className="font-display self-center text-2xl text-slate-700" />
          </div>
        </div>

        {/* 무대 */}
        <div className="relative flex h-56 items-end justify-center overflow-hidden rounded-[28px] bg-gradient-to-b from-indigo-900 to-violet-700 shadow-[0_8px_24px_rgba(40,30,90,.2)]">
          <div className="absolute bottom-0 h-10 w-full bg-gradient-to-b from-amber-600 to-amber-800" />
          <div className="absolute left-1/2 top-0 h-full w-40 -translate-x-1/2 bg-gradient-to-b from-yellow-100/50 to-transparent [clip-path:polygon(38%_0,62%_0,100%_100%,0_100%)]" />
          {open && (
            <div className="relative mb-3">
              <TalkFace who={now.answer} text={FOUND[r % FOUND.length]} size={160} stage={2} />
            </div>
          )}
          <div ref={curtain} className="pointer-events-none absolute inset-0" aria-hidden>
            {(["left", "right"] as const).map((side) => (
              <motion.div
                key={side}
                initial={false}
                animate={{ x: open ? (side === "left" ? "-82%" : "82%") : 0 }}
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 15 }}
                className={`absolute top-0 h-full w-[51%] ${side === "left" ? "left-0 origin-left" : "right-0 origin-right"}`}
                style={{ background: "repeating-linear-gradient(90deg,#c2255c 0 16px,#e64980 16px 30px,#d6336c 30px 40px)" }}
              />
            ))}
            {/* 말할 때마다 커튼이 볼록볼록 */}
            {!open && (
              <div
                className="absolute bottom-2 left-1/2 h-36 w-36 rounded-[46%_46%_38%_38%]"
                style={{ background: "radial-gradient(circle at 42% 34%,rgba(255,255,255,.42),rgba(255,255,255,.06) 58%,rgba(90,0,40,.35) 100%)", transform: "translateX(-50%) scale(calc(.86 + var(--talk,0)*.3), calc(.84 + var(--talk,0)*.26))" }}
              />
            )}
            <div className="absolute inset-x-0 top-0 h-7 bg-gradient-to-b from-amber-300 to-amber-500 shadow" />
          </div>
          {!open && (
            <button type="button" onClick={call} aria-label="목소리 다시 듣기" className="chunky font-display absolute bottom-3 right-3 z-10 flex min-h-14 items-center gap-2 rounded-full bg-white px-4 text-xl text-rose-700 [--chunky:#e8b4c4]">
              👂 다시
            </button>
          )}
        </div>

        {open ? (
          <BigButton onClick={go} color="btn-shine bg-gradient-to-b from-lime-300 to-emerald-500 text-white" className="mt-auto">
            {next ? "다음 목소리 ▶" : "다 찾았다! 🎉"}
          </BigButton>
        ) : (
          <div className="mt-auto grid grid-cols-3 gap-2" role="group" aria-label="누구 목소리일까">
            {now.choices.map((w) => {
              const out = tried.includes(w);
              return (
                <motion.button
                  key={w}
                  type="button"
                  onClick={() => pick(w)}
                  animate={hop === w && !reduce ? { y: [0, -18, 0, -8, 0] } : { y: 0 }}
                  transition={{ duration: 0.6 }}
                  className={`chunky flex min-h-36 flex-col items-center justify-end rounded-3xl px-1 pb-2 pt-3 [--chunky:#e2e8f0] ${hop === w ? "bg-amber-100" : "bg-white"} ${out && hop !== w ? "opacity-60" : ""}`}
                >
                  <span className="relative">
                    {w === "pet" ? <MyPet size={88} mood={hop === w ? "giggle" : "idle"} minStage={1} animate={false} /> : <Pet color={CHARACTERS[w].color} species={CHARACTERS[w].species} stage={2} mood={hop === w ? "giggle" : "idle"} size={88} look={castLook(w, localDateKey())} animate={false} title={CHARACTERS[w].name} />}
                    {hop === w && <span className="font-display absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-violet-600 px-2 text-base text-white">나 아니야!</span>}
                  </span>
                  <span className="font-display text-base leading-tight break-keep text-slate-700">{nameOf(w)}</span>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </GameShell>
  );
}
