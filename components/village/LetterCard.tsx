"use client";

/**
 * 편지 창: 봉투 톡 → 편지를 읽어 줌 → 편지 속 낱말 하나 찾기 → 답장 스티커.
 * 톡 할 수 있는 낱말은 3개뿐. 다른 낱말을 톡 해도 실패 없이 그 낱말을 읽어 주고 흔들릴 뿐.
 */

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import Pet from "@/components/game/Pet";
import { SpeakButton } from "@/components/ui";
import { CHARACTERS } from "@/lib/cast";
import { arriveLine, findLine, piecesOf, REPLIES, replyLine, senderName, todayLetter, wordTap, type Letter } from "@/lib/letters";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak, stopSpeaking } from "@/lib/tts";
import { useLetterUi } from "./letterUi";

export default function LetterCard() {
  const open = useLetterUi((s) => s.open);
  if (!open) return null;
  return <LetterBox />;
}

type Phase = "envelope" | "read" | "found" | "sent";

function LetterBox() {
  const hide = useLetterUi((s) => s.hide);
  const readLetter = useAppStore((s) => s.readLetter);
  const reduce = useReducedMotion();
  const [letter] = useState<Letter>(() => {
    const st = useAppStore.getState();
    return todayLetter(st.letter, localDateKey(), st.lettersRead);
  });
  const [phase, setPhase] = useState<Phase>("envelope");
  const [wrong, setWrong] = useState<{ w: string; n: number } | null>(null);
  const [first, setFirst] = useState(false);
  const [reply, setReply] = useState("");
  const ch = CHARACTERS[letter.from];

  const openEnvelope = () => {
    playSfx("pop");
    setPhase("read");
    speak(`${letter.text} ${findLine(letter)}`, "ko-KR", {}, letter.from);
  };
  const tapWord = (w: string) => {
    if (phase !== "read") {
      speak(w);
      return;
    }
    const r = wordTap(letter, w);
    speak(r.line);
    if (!r.ok) {
      playSfx("tick");
      setWrong((x) => ({ w, n: (x?.n ?? 0) + 1 }));
      return;
    }
    setWrong(null);
    playSfx("chime");
    setFirst(readLetter(letter.id));
    setPhase("found");
  };
  const send = (label: string) => {
    playSfx("song");
    setReply(label);
    setPhase("sent");
    speak(replyLine(letter, label));
  };
  const close = () => {
    playSfx("pop");
    stopSpeaking();
    hide();
  };

  const message =
    phase === "envelope"
      ? arriveLine(letter)
      : phase === "read"
        ? findLine(letter)
        : phase === "found"
          ? `${wordTap(letter, letter.word).line}${first ? " 편지는 도감에 모아 둘게." : ""} 답장을 보내 볼까?`
          : replyLine(letter, reply);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-[#FFF4E6] via-[#FFE8CC] to-[#FFD8A8] p-3 pt-[calc(12px+env(safe-area-inset-top))] pb-[calc(14px+env(safe-area-inset-bottom))]"
      role="dialog"
      aria-label="이웃 편지"
    >
      <div className="flex w-full max-w-md items-center gap-2">
        <span className="text-4xl" aria-hidden>
          💌
        </span>
        <p className="font-display flex-1 text-xl leading-snug text-slate-700" aria-live="polite">
          {message}
        </p>
        <SpeakButton text={message} />
      </div>

      {phase === "envelope" ? (
        <motion.button
          type="button"
          onClick={openEnvelope}
          aria-label={`${senderName(letter)}의 편지 열기`}
          animate={reduce ? undefined : { rotate: [-3, 3, -3], y: [0, -6, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          className="relative mt-6 grid aspect-[4/3] w-full max-w-xs place-items-center rounded-3xl bg-white shadow-xl ring-4 ring-rose-200"
        >
          <svg viewBox="0 0 100 75" className="absolute inset-0 h-full w-full" aria-hidden>
            <path d="M4 6 L50 44 L96 6" fill="none" stroke="#F8C4D4" strokeWidth={4} strokeLinejoin="round" />
          </svg>
          <span className="relative mt-6 grid size-20 place-items-center rounded-full bg-rose-400 text-4xl shadow" aria-hidden>
            💌
          </span>
          <span className="font-display absolute bottom-3 text-lg text-slate-500">{senderName(letter)}</span>
        </motion.button>
      ) : (
        <motion.div
          initial={reduce ? false : { scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mt-3 w-full max-w-md rounded-[28px] bg-[#FFFDF7] p-4 shadow-xl ring-4 ring-amber-100"
        >
          <div className="flex items-center gap-2">
            <Pet color={ch.color} species={ch.species} stage={3} size={56} animate={false} look={ch.look} />
            <span className="font-display flex-1 text-lg text-slate-600">{senderName(letter)}의 편지</span>
            <SpeakButton text={letter.text} label="편지 다시 듣기" />
          </div>
          <p className="font-display mt-2 text-[22px] leading-[2.6] text-slate-800">
            {piecesOf(letter).map((p, i) => {
              if (!p.tap) return <span key={i}>{p.text}</span>;
              const w = p.tap;
              const hit = phase !== "read" && w === letter.word;
              const shake = wrong?.w === w;
              return (
                <motion.button
                  key={`${i}-${shake ? wrong.n : 0}`}
                  type="button"
                  onClick={() => tapWord(w)}
                  animate={shake && !reduce ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                  transition={{ duration: 0.4 }}
                  className={`ml-0.5 inline-flex min-h-14 min-w-14 items-center justify-center rounded-2xl border-b-4 px-1.5 align-middle ${hit ? "border-emerald-500 bg-emerald-200" : "border-sky-300 bg-sky-100"}`}
                >
                  {w}
                </motion.button>
              );
            })}
          </p>
        </motion.div>
      )}

      {phase === "read" && (
        <div className="mt-3 flex w-full max-w-md items-center justify-center gap-3 rounded-3xl bg-white/80 p-3 shadow">
          <span className="text-5xl" aria-hidden>
            {letter.emoji}
          </span>
          <span className="font-display rounded-2xl bg-amber-100 px-4 py-1 text-4xl text-amber-900">{letter.word}</span>
          <span className="font-display text-lg text-slate-500">찾기</span>
        </div>
      )}

      {phase === "found" && (
        <div className="mt-4 grid w-full max-w-md grid-cols-3 gap-2">
          {REPLIES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => send(r.label)}
              className="chunky font-display flex min-h-20 flex-col items-center justify-center rounded-3xl bg-white text-lg text-slate-700 [--chunky:#e6c9a8]"
            >
              <span className="text-3xl" aria-hidden>
                {r.emoji}
              </span>
              {r.label}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 flex w-full max-w-md">
        <button type="button" onClick={close} className="chunky font-display min-h-16 flex-1 rounded-3xl bg-white px-4 text-2xl text-slate-700 [--chunky:#c9ccd6]">
          {phase === "sent" ? "다 읽었어" : "그만"}
        </button>
      </div>
    </div>
  );
}
