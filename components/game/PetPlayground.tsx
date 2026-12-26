"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { SpeakButton } from "@/components/ui";
import { hasBatchim, iGa } from "@/lib/josa";
import { PET_TIPS, STAGE_LINES, stageFromXp } from "@/lib/pet";
import {
  IDLE_AFTER_MS,
  IDLE_ROTATION,
  nextTickleCount,
  nightGreeting,
  REACTION_MOOD,
  REACTION_MS,
  reactionLine,
  sleepAfterMs,
  zoneOf,
  type Reaction,
} from "@/lib/petTalk";
import { playSfx } from "@/lib/sfx";
import { SPECIES } from "@/lib/species";
import { useAppStore } from "@/lib/store";
import Pet, { type PetMood } from "./Pet";
import { useDecorSnapshot, usePetLook } from "./usePetLook";
import { earnedIds } from "@/lib/decor";

type Fx = { id: number; kind: "heart" | "note" | "sparkle" | "snack" | "ball"; emoji: string; left: number; delay?: number };

const HOLD_MS = 600;
const RUB_PX = 160;

/**
 * 홈의 펫 놀이터: 머리 톡(하트 눈)·배 톡톡(간지럼)·길게 누르기(꼭 안기)·문지르기(쓰다듬기)
 * + 간식·공놀이·노래 버튼 + 가만히 있으면 혼자 놀다 잠들기 + 눈이 손가락을 따라봄.
 * 성장치는 주지 않는다(하트는 기존처럼 하루 5개까지).
 */
export default function PetPlayground() {
  const pet = useAppStore((s) => s.pet)!;
  const stage = stageFromXp(useAppStore((s) => s.xp));
  const cuddle = useAppStore((s) => s.cuddle);
  const look = usePetLook();
  const snap = useDecorSnapshot();
  const seenDecor = useAppStore((s) => s.seenDecor);
  const unseen = earnedIds(snap).filter((id) => !seenDecor.includes(id)).length;
  const reduce = useReducedMotion();

  const [mood, setMood] = useState<PetMood>("idle");
  const [line, setLine] = useState(() => STAGE_LINES[stage][0]);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [fx, setFx] = useState<Fx[]>([]);
  const [sway, setSway] = useState(0);
  const [eggBump, setEggBump] = useState(0);

  const boxRef = useRef<HTMLDivElement>(null);
  const moodRef = useRef<PetMood>("idle");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const moodTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActive = useRef(0);
  const idleStep = useRef(0);
  const fxId = useRef(0);
  const count = useRef<Record<string, number>>({});
  const tickle = useRef({ n: 0, at: 0 });
  const press = useRef<{ id: number; x: number; lastX: number; lastY: number; moved: number; hold: ReturnType<typeof setTimeout>; done: boolean } | null>(null);

  const later = (ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms));
  };
  const changeMood = (m: PetMood) => {
    moodRef.current = m;
    setMood(m);
  };
  const spawn = (kind: Fx["kind"], emoji: string, n = 1) => {
    const items = Array.from({ length: n }, (_, i) => ({ id: ++fxId.current, kind, emoji, left: 30 + ((fxId.current * 23 + i * 17) % 40), delay: i * 0.12 }));
    setFx((f) => [...f, ...items]);
  };
  const removeFx = (id: number) => setFx((f) => f.filter((x) => x.id !== id));

  /** 반응: 표정·대사·되돌아오기. fromIdle이면 "가만히 있음" 시간을 이어 간다 */
  const react = (r: Reaction, fromIdle = false, then?: PetMood) => {
    if (moodTimer.current) clearTimeout(moodTimer.current);
    changeMood(REACTION_MOOD[r]);
    const i = (count.current[r] = (count.current[r] ?? -1) + 1);
    setLine(reactionLine(r, pet.species, i));
    if (!fromIdle) lastActive.current = Date.now();
    const ms = REACTION_MS[r];
    if (Number.isFinite(ms)) {
      moodTimer.current = setTimeout(() => {
        if (then) {
          changeMood(then);
          moodTimer.current = setTimeout(() => changeMood("idle"), 800);
        } else changeMood("idle");
      }, ms);
    }
  };

  // 처음: 밤이면 밤 인사
  useEffect(() => {
    lastActive.current = Date.now();
    const night = nightGreeting(new Date().getHours());
    if (night && stage > 0) {
      const t = setTimeout(() => setLine(night), 0);
      return () => clearTimeout(t);
    }
    // 처음 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 정리
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      if (moodTimer.current) clearTimeout(moodTimer.current);
      if (press.current) clearTimeout(press.current.hold);
    },
    [],
  );

  // 가만히 있으면: 혼자 놀기 → 잠들기
  useEffect(() => {
    if (stage === 0) return;
    const t = setInterval(() => {
      if (moodRef.current !== "idle") return;
      const idleFor = Date.now() - lastActive.current;
      if (idleFor >= sleepAfterMs(new Date().getHours())) {
        react("sleep", true);
        return;
      }
      if (idleFor >= IDLE_AFTER_MS && Math.floor((idleFor - IDLE_AFTER_MS) / 1000) % 8 === 0) {
        const r = IDLE_ROTATION[idleStep.current++ % IDLE_ROTATION.length];
        react(r, true);
        if (r === "look" && !reduce) {
          setGaze({ x: -1, y: 0 });
          later(700, () => setGaze({ x: 1, y: -0.3 }));
          later(1500, () => setGaze({ x: 0, y: 0 }));
        }
      }
    }, 1000);
    return () => clearInterval(t);
    // react는 매번 새로 만들어지지만 ref만 읽는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, reduce]);

  // 눈 맞춤: 마우스·손가락 방향을 본다
  useEffect(() => {
    if (reduce || stage === 0) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      lastActive.current = Date.now();
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = boxRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 0.9)));
        const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.55)) / (r.height * 0.9)));
        setGaze((g) => (Math.abs(g.x - x) > 0.06 || Math.abs(g.y - y) > 0.06 ? { x, y } : g));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [reduce, stage]);

  /* ---------- 누르기 ---------- */

  const giveHeart = () => {
    if (cuddle()) spawn("heart", "💗");
  };

  const tap = (relY: number) => {
    if (stage === 0) {
      giveHeart();
      setEggBump((b) => b + 1);
      playSfx("boing");
      const i = (count.current.egg = (count.current.egg ?? -1) + 1);
      setLine(STAGE_LINES[0][i % STAGE_LINES[0].length]);
      return;
    }
    if (moodRef.current === "sleeping") {
      react("wake", false, "happy");
      playSfx("ding");
      return;
    }
    giveHeart();
    if (zoneOf(relY) === "head") {
      react("pat");
      playSfx("pop");
      // 쓰다듬을 때 두 번에 한 번은 학교 꿀팁
      const i = count.current.pat ?? 0;
      if (i % 2 === 1) {
        const tip = i % 6 === 5 ? STAGE_LINES[stage][Math.floor(i / 6) % STAGE_LINES[stage].length] : PET_TIPS[Math.floor(i / 2) % PET_TIPS.length];
        setLine(tip);
      }
    } else {
      const now = Date.now();
      const n = nextTickleCount(tickle.current.n, tickle.current.at, now);
      tickle.current = { n, at: now };
      react(n >= 3 ? "giggle" : "tickle");
      playSfx(n >= 3 ? "boing" : "pop");
    }
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (press.current) {
      if (!e.isPrimary) return; // 두 번째 손가락은 무시
      clearTimeout(press.current.hold);
    }
    const id = e.pointerId;
    const hold = setTimeout(() => {
      const p = press.current;
      if (!p || p.id !== id || p.done || stage === 0) return;
      p.done = true;
      if (moodRef.current === "sleeping") return;
      react("hug");
      spawn("heart", "💞", 4);
      playSfx("sparkle");
    }, HOLD_MS);
    press.current = { id, x: e.clientX, lastX: e.clientX, lastY: e.clientY, moved: 0, hold, done: false };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId || p.done) return;
    p.moved += Math.hypot(e.clientX - p.lastX, e.clientY - p.lastY);
    p.lastX = e.clientX;
    p.lastY = e.clientY;
    if (p.moved > 14) clearTimeout(p.hold);
    if (p.moved > RUB_PX && stage > 0 && moodRef.current !== "sleeping") {
      p.done = true;
      react("rub");
      spawn("sparkle", "✨", 3);
      playSfx("sparkle");
    }
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    clearTimeout(p.hold);
    press.current = null;
    if (p.done) return;
    const r = e.currentTarget.getBoundingClientRect();
    tap((e.clientY - r.top) / r.height);
  };
  const onPointerCancel = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    clearTimeout(p.hold);
    press.current = null;
  };

  /* ---------- 행동 버튼 ---------- */

  const wakeFirst = () => {
    if (moodRef.current !== "sleeping") return false;
    react("wake", false, "happy");
    playSfx("ding");
    return true;
  };
  const feed = () => {
    if (wakeFirst()) return;
    spawn("snack", SPECIES[pet.species].snack.emoji);
    react("snack");
    later(450, () => playSfx("nom"));
  };
  const ball = () => {
    if (wakeFirst()) return;
    spawn("ball", "⚽");
    react("ball", false, "dizzy");
    [0, 620, 1080].forEach((ms) => later(ms, () => playSfx("jump")));
  };
  const sing = () => {
    if (wakeFirst()) return;
    react("song");
    playSfx("song");
    setSway((s) => s + 1);
    ["🎵", "🎶", "🎵"].forEach((n, i) => later(i * 380, () => spawn("note", n)));
  };

  const speech = stage === 0 ? `${line} 알을 따뜻하게 하려면 학교 탐험이나 공부 놀이를 해 봐!` : line;

  return (
    <section className="relative flex flex-col items-center">
      {/* 말풍선 */}
      <motion.div key={line} initial={{ scale: 0.85, opacity: 0, y: 8 }} animate={{ scale: 1, opacity: 1, y: 0 }} className="glass relative z-10 flex w-full items-start gap-2 rounded-3xl p-3 shadow-[0_8px_20px_rgba(40,30,90,.12)]" aria-live="polite">
        <p className="font-display flex-1 text-lg leading-snug text-slate-700">{speech}</p>
        <SpeakButton text={speech} />
        <span className="glass absolute -bottom-2 left-1/2 size-5 -translate-x-1/2 rotate-45" aria-hidden />
      </motion.div>

      {/* 펫 */}
      <div ref={boxRef} className="relative mt-2">
        <motion.div key={`sway-${sway}-${eggBump}`} animate={sway && !reduce ? { rotate: [0, -8, 8, -8, 8, 0] } : eggBump ? { rotate: [0, -10, 10, -6, 0] } : {}} transition={{ duration: sway ? 2.2 : 0.5 }}>
          <button
            type="button"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onPointerLeave={onPointerCancel}
            onClick={(e) => {
              if (e.detail === 0) tap(0.3); // 키보드
            }}
            onContextMenu={(e) => e.preventDefault()}
            className="relative block touch-none rounded-full select-none [-webkit-touch-callout:none]"
            aria-label={`${pet.name}${hasBatchim(pet.name) ? "이랑" : "랑"} 놀기: 머리를 톡, 배를 톡톡, 길게 누르면 꼭 안기, 문지르면 쓰다듬기`}
          >
            <Pet color={pet.color} species={pet.species} stage={stage} mood={mood} size={250} look={look} gaze={gaze} backdrop={stage > 0} />
          </button>
        </motion.div>

        {stage > 0 && (
          <Link
            href="/closet"
            aria-label={unseen > 0 ? `꾸미기, 새것 ${unseen}개` : "꾸미기"}
            className="chunky font-display absolute top-2 -right-1 flex size-16 flex-col items-center justify-center rounded-full bg-white text-violet-600 [--chunky:#c4b5fd] min-[380px]:-right-10"
          >
            <span className="text-2xl leading-none" aria-hidden>
              🎨
            </span>
            <span className="text-xs">꾸미기</span>
            {unseen > 0 && (
              <span className="absolute -top-1 -right-1 grid min-w-6 place-items-center rounded-full bg-pink-600 px-1 text-xs text-white shadow ring-2 ring-white" aria-hidden>
                {unseen}
              </span>
            )}
          </Link>
        )}

        {/* 효과 */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <AnimatePresence>
            {fx.map((f) =>
              f.kind === "snack" ? (
                <motion.span
                  key={f.id}
                  className="absolute left-1/2 text-5xl"
                  style={{ top: "52%" }}
                  initial={{ x: "-50%", y: 170, scale: 0.6, opacity: 1 }}
                  animate={{ y: [170, -20, 0], scale: [0.6, 1.3, 0.2], opacity: [1, 1, 0] }}
                  transition={{ duration: 0.75, times: [0, 0.7, 1] }}
                  onAnimationComplete={() => removeFx(f.id)}
                >
                  {f.emoji}
                </motion.span>
              ) : f.kind === "ball" ? (
                <motion.span
                  key={f.id}
                  className="absolute left-1/2 text-4xl"
                  style={{ top: "4%" }}
                  initial={{ x: -140, y: 60, rotate: 0 }}
                  animate={{ x: [-140, -40, 0, 30, 60], y: [60, -40, 30, -20, 20], rotate: 540, opacity: [1, 1, 1, 1, 0] }}
                  transition={{ duration: 1.6, ease: "easeInOut" }}
                  onAnimationComplete={() => removeFx(f.id)}
                >
                  {f.emoji}
                </motion.span>
              ) : (
                <span
                  key={f.id}
                  className="float-up absolute top-14 text-3xl"
                  style={{ left: `${f.left}%`, animationDelay: `${f.delay ?? 0}s` }}
                  onAnimationEnd={() => removeFx(f.id)}
                >
                  {f.emoji}
                </span>
              ),
            )}
          </AnimatePresence>
        </div>
      </div>

      <p className="font-display -mt-1 rounded-full bg-white/70 px-4 py-1 text-base text-slate-600">
        {stage === 0 ? `${iGa(pet.name)} 손을 기다려요 · 톡 눌러 봐!` : mood === "sleeping" ? "쿨쿨 자는 중 · 톡 누르면 깨어나요" : "머리 톡 · 배 톡톡 · 꾹 누르기 · 쓱쓱 문지르기"}
      </p>

      {stage > 0 && (
        <div className="mt-3 grid w-full grid-cols-3 gap-2" role="group" aria-label="펫이랑 놀기">
          <PlayButton onClick={feed} emoji={SPECIES[pet.species].snack.emoji} label="간식" />
          <PlayButton onClick={ball} emoji="⚽" label="공놀이" />
          <PlayButton onClick={sing} emoji="🎵" label="노래" />
        </div>
      )}
    </section>
  );
}

function PlayButton({ onClick, emoji, label }: { onClick: () => void; emoji: string; label: string }) {
  return (
    <button type="button" onClick={onClick} className="chunky font-display flex min-h-14 items-center justify-center gap-1.5 rounded-2xl bg-white/90 text-lg text-slate-700 [--chunky:#e2d5f8]">
      <span className="text-2xl" aria-hidden>
        {emoji}
      </span>
      {label}
    </button>
  );
}
