"use client";

/**
 * 종이비행기 초대장: 마을이 조용하면 비행기가 휘익 날아와 화면 오른쪽에 둥실 떠 있다.
 * 톡 하면 펼쳐져 친구가 제 목소리로 부른다. 그냥 두면 잠시 뒤 혼자 날아간다.
 */

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Pet from "@/components/game/Pet";
import TalkFace from "@/components/game/TalkFace";
import { SpeakButton } from "@/components/ui";
import { castLook, CHARACTERS } from "@/lib/cast";
import { logInvite, nextInvite, type Invite, type InviteLog } from "@/lib/invite";
import { localDateKey } from "@/lib/pet";
import { ALL_SCHOOL_DAYS } from "@/lib/school-week";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { prepareLine, speakAs, stopSpeaking } from "@/lib/tts";

const KEY = "invite-log";
/** 이만큼 조용하면 날아온다 / 이만큼 떠 있다 / 다음 비행기까지 적어도 이만큼(밀리초) */
const CALM = 14000;
const STAY = 30000;
const GAP = 180000;
const SCHOOL = ALL_SCHOOL_DAYS.map((d) => d.id);
let lastAt = -Infinity;

const readLog = (): InviteLog | null => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as InviteLog | null;
    return v && typeof v.day === "string" && Array.isArray(v.sent) ? v : null;
  } catch {
    return null;
  }
};

export default function InvitePlane({ calm, onSpot }: { /** 이야기·놀이·안내 창이 하나도 없을 때 */ calm: boolean; /** 마을 지도의 그 자리로 간다 */ onSpot: (id: string) => void }) {
  const reduce = useReducedMotion() ?? false;
  const router = useRouter();
  const [invite, setInvite] = useState<Invite | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!calm || invite) return;
    const t = setTimeout(
      () => {
        const today = localDateKey();
        const log = readLog();
        const { daysDone, storySeen, lifeDone } = useAppStore.getState();
        const next = nextInvite({ daysDone, storySeen, lifeDone, schoolDays: SCHOOL }, log, today);
        if (!next) return;
        lastAt = performance.now();
        try {
          localStorage.setItem(KEY, JSON.stringify(logInvite(log, today, next.id)));
        } catch {
          // 저장하지 못해도 이번 비행기는 날아온다
        }
        prepareLine(next.who, next.text);
        playSfx("whoosh");
        setInvite(next);
      },
      Math.max(CALM, lastAt + GAP - performance.now()),
    );
    return () => clearTimeout(t);
  }, [calm, invite]);

  // 안 펼치면 혼자 날아간다
  useEffect(() => {
    if (!invite || open) return;
    const t = setTimeout(() => setInvite(null), STAY);
    return () => clearTimeout(t);
  }, [invite, open]);

  const read = () => {
    if (!invite) return;
    playSfx("page");
    setOpen(true);
    speakAs(invite.who, invite.text);
  };
  const close = () => {
    stopSpeaking();
    setOpen(false);
    setInvite(null);
  };
  const go = () => {
    if (!invite) return;
    playSfx("yay");
    close();
    if (invite.href) router.push(invite.href);
    else if (invite.spot) onSpot(invite.spot);
  };

  const c = invite && CHARACTERS[invite.who];
  return (
    <>
      <AnimatePresence>
        {invite && c && calm && !open && (
          <motion.div
            key="plane"
            className="pointer-events-none absolute right-2 top-[44%] z-30"
            initial={reduce ? { opacity: 0 } : { x: "-110vw", y: -160, rotate: 24 }}
            animate={reduce ? { opacity: 1 } : { x: ["-110vw", "-55vw", "-20vw", "0vw"], y: [-160, 60, -70, 0], rotate: [24, -14, 12, 0] }}
            exit={reduce ? { opacity: 0 } : { x: "40vw", y: -220, rotate: -24, transition: { duration: 0.8 } }}
            transition={{ duration: 2.2, ease: "easeInOut" }}
          >
            <motion.button
              type="button"
              onClick={read}
              aria-label={`${c.name}의 초대장이 날아왔어. 눌러서 펼치기`}
              animate={reduce ? undefined : { y: [0, -9, 0], rotate: [-3, 4, -3] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-auto relative block h-24 w-28 touch-manipulation drop-shadow-[0_8px_8px_rgba(40,30,90,.3)]"
            >
              <svg viewBox="0 0 112 96" aria-hidden className="absolute inset-0 h-full w-full">
                <path d="M4 44 108 8 66 88 50 62z" fill="#fff" />
                <path d="M108 8 50 62 42 84z" fill="#c5d4f7" />
                <path d="M108 8 50 62l16 26z" fill="#e7eefc" />
                <path d="M4 44 108 8 66 88 50 62 42 84 38 57z" fill="none" stroke="#748ffc" strokeWidth="3" strokeLinejoin="round" />
              </svg>
              <span className="absolute -top-5 left-9">
                <Pet color={c.color} species={c.species} stage={2} size={54} look={castLook(c.id, localDateKey())} animate={false} />
              </span>
              <span aria-hidden className="absolute -right-1 bottom-0 grid size-10 place-items-center rounded-full bg-rose-500 text-xl text-white shadow">
                💌
              </span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {invite && c && open && (
          <motion.div key="letter" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`${c.name}의 초대장`}
              initial={reduce ? false : { scaleY: 0.05, rotate: -8 }}
              animate={{ scaleY: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 220, damping: 15 }}
              className="w-full max-w-sm rounded-[32px] bg-[#FFFDF7] p-5 shadow-2xl ring-8 ring-indigo-200"
            >
              <div className="flex items-center justify-between">
                <p className="font-display text-xl text-indigo-700">✈️ {c.name}</p>
                <SpeakButton text={invite.text} who={invite.who} />
              </div>
              <div className="grid place-items-center">
                <TalkFace who={invite.who} text={invite.text} size={132} stage={2} />
              </div>
              <p className="font-display mt-2 text-center text-2xl leading-snug break-keep text-slate-800">{invite.text}</p>
              <button type="button" onClick={go} className="chunky btn-shine font-display mt-4 flex min-h-20 w-full items-center justify-center gap-3 rounded-[26px] bg-gradient-to-b from-lime-300 to-emerald-500 text-2xl text-white text-outline [--chunky:#2b8a3e]">
                <span aria-hidden className="text-4xl">
                  {invite.emoji}
                </span>
                가자!
              </button>
              <button type="button" onClick={close} className="font-display mt-2 min-h-14 w-full rounded-2xl text-xl text-slate-500">
                다음에
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
