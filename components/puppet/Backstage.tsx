"use client";

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import GameShell from "@/components/game/GameShell";
import { useMouth } from "@/components/game/useMouth";
import { BigButton, SpeakButton } from "@/components/ui";
import { nextIn, PUPPET_VOICES, shuffleCast, THINGS, type Cast, type Names, type Story } from "@/lib/puppet";
import { CHARACTERS } from "@/lib/cast";
import { playSfx } from "@/lib/sfx";
import { speak, speakToy, stopSpeaking } from "@/lib/tts";
import { useAppStore } from "@/lib/store";
import { Doll, Oddity } from "./Doll";

const HOW = "그림을 누르면 배우가 바뀌고, 아래를 누르면 목소리가 바뀌어! 다 골랐으면 막을 올리자.";

/** 무대 뒤: 배우 둘과 목소리 둘, 이상한 물건을 섞는다. 바꿀 때마다 그 목소리로 인사한다 */
export default function Backstage({ story, cast, names, onCast, onBack, onStart }: { story: Story; cast: Cast; names: Names; onCast: (c: Cast) => void; onBack: () => void; onStart: () => void }) {
  const reduce = useReducedMotion() ?? false;
  const petName = useAppStore((s) => s.pet?.name ?? "내 펫");
  const [who, setWho] = useState<"a" | "b" | "t" | null>(null);
  const [spin, setSpin] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useMouth(box, !reduce);
  const hello = useCallback(
    (c: Cast, slot: "a" | "b" | "t", then?: () => void) => {
      const t = THINGS[c.t];
      const actor = c[slot === "t" ? "a" : slot];
      const done = () => {
        setWho(null);
        then?.();
      };
      setWho(slot);
      const line = slot === "t" ? { text: t.cry, voice: t.voice } : { text: `안녕! 나는 ${actor === "pet" ? petName : CHARACTERS[actor].name}!`, voice: PUPPET_VOICES[slot === "a" ? c.va : c.vb].voice };
      if (!speakToy([line], done)) setTimeout(done, 900);
    },
    [petName],
  );
  useEffect(() => {
    const t = setTimeout(() => speak(HOW), 500);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, []);

  const change = (slot: keyof Cast) => {
    const c = nextIn(cast, slot);
    playSfx(slot === "t" ? THINGS[c.t].sfx : "pop");
    onCast(c);
    hello(c, slot === "va" ? "a" : slot === "vb" ? "b" : slot);
  };
  const all = () => {
    const c = shuffleCast(cast);
    playSfx("magic");
    setSpin((n) => n + 1);
    onCast(c);
    // 셋이 차례로 인사
    hello(c, "a", () => hello(c, "b", () => hello(c, "t")));
  };

  const actor = (slot: "a" | "b") => {
    const v = PUPPET_VOICES[slot === "a" ? cast.va : cast.vb];
    return (
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <button type="button" onClick={() => change(slot)} aria-label={`배우 ${names[slot]}. 눌러서 바꾸기`} className="chunky flex h-48 flex-col items-center justify-end gap-1 overflow-hidden rounded-[28px] bg-white px-1 pb-3 [--chunky:#e2e8f0]">
          <motion.span key={`${cast[slot]}-${spin}`} initial={reduce ? false : { y: -120, rotate: -20 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 13 }}>
            <motion.span className="block origin-bottom" animate={{ scale: v.scale, rotate: who === slot && !reduce ? [-5, 5, -5] : 0 }} transition={{ scale: { type: "spring", stiffness: 300, damping: 10 }, rotate: { repeat: who === slot ? Infinity : 0, duration: 0.5 } }}>
              <Doll who={cast[slot]} size={104} talking={who === slot} mood={who === slot ? "cheer" : "happy"} />
            </motion.span>
          </motion.span>
          <span className="font-display w-full truncate text-center text-xl text-slate-700">{names[slot]}</span>
        </button>
        <button type="button" onClick={() => change(slot === "a" ? "va" : "vb")} aria-label={`${v.name} 목소리. 눌러서 바꾸기`} className="chunky font-display flex min-h-16 items-center justify-center gap-1.5 rounded-3xl bg-violet-200 px-2 text-lg text-violet-900 [--chunky:#b9a7e6]">
          <span aria-hidden className="text-3xl">
            {v.emoji}
          </span>
          {v.name} 목소리
        </button>
      </div>
    );
  };

  return (
    <GameShell focus hud={false}>
      <div ref={box} className="flex flex-1 flex-col gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={onBack} aria-label="이야기 고르기로 돌아가기" className="chunky grid size-14 shrink-0 place-items-center rounded-full bg-white text-2xl text-slate-700 [--chunky:#e2e8f0]">
            ◀
          </button>
          <h1 className="font-display min-w-0 flex-1 text-2xl leading-tight break-keep text-slate-700">
            {story.emoji} {story.title}
          </h1>
          <SpeakButton text={HOW} />
        </div>
        <div className="flex gap-3">
          {actor("a")}
          {actor("b")}
        </div>
        <button type="button" onClick={() => change("t")} aria-label={`이상한 물건 ${names.t}. 눌러서 바꾸기`} className="chunky flex min-h-24 items-center justify-center gap-4 rounded-[28px] bg-amber-100 px-4 [--chunky:#eed9a0]">
          <motion.span key={`${cast.t}-${spin}`} initial={reduce ? false : { scale: 0, rotate: 180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 12 }} style={who === "t" ? undefined : ({ "--talk": 0 } as React.CSSProperties)}>
            <Oddity thing={THINGS[cast.t]} size={60} />
          </motion.span>
          <span className="font-display text-2xl text-amber-900">{names.t}</span>
        </button>
        <div className="mt-auto flex flex-col gap-3">
          <BigButton onClick={all} color="bg-gradient-to-b from-pink-200 to-pink-300">
            🎰 몽땅 섞기!
          </BigButton>
          <BigButton onClick={onStart} color="btn-shine bg-gradient-to-b from-lime-300 to-emerald-500 text-white">
            🎪 막 올리기!
          </BigButton>
        </div>
      </div>
    </GameShell>
  );
}
