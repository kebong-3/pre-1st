"use client";

/**
 * 별 잇기 창: 망원경 속 밤하늘. 번호 순서대로 별을 톡톡 → 선이 이어지고 하나·둘·셋 세어 준다.
 * 틀려도 실패 없음(다음 별이 반짝). 다 이으면 별자리 그림과 함께 축하.
 * 버튼은 많아야 둘(다른 별자리 · 그만).
 */

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import { SpeakButton } from "@/components/ui";
import { daySeed } from "@/lib/nature";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { CONSTELLATION_BY_ID, doneLine, firstConstellation, nextConstellation, STAR_INTRO, starTap, type Constellation } from "@/lib/stars";
import { useAppStore } from "@/lib/store";
import { speak, stopSpeaking } from "@/lib/tts";
import { seeded } from "@/lib/village";
import { useStarUi } from "./starUi";

export default function StarSky() {
  const open = useStarUi((s) => s.open);
  if (!open) return null;
  return <Sky />;
}

function Sky() {
  const hide = useStarUi((s) => s.hide);
  const foundStars = useAppStore((s) => s.foundStars);
  const reduce = useReducedMotion();
  const [id, setId] = useState(() => firstConstellation(useAppStore.getState().starsFound, daySeed(localDateKey(), 3)).id);
  const [next, setNext] = useState(0);
  const [wrong, setWrong] = useState<{ i: number; n: number } | null>(null);
  const [first, setFirst] = useState(false);
  const c = CONSTELLATION_BY_ID.get(id)!;
  const done = next >= c.stars.length;
  // 배경 작은 별(늘 같은 자리)
  const dust = useMemo(() => {
    const r = seeded(91);
    return Array.from({ length: 36 }, () => ({ x: r() * 100, y: r() * 100, s: 1 + r() * 2.2, d: r() * 3 }));
  }, []);

  const tap = (i: number) => {
    const r = starTap(c, next, i);
    speak(r.line);
    if (!r.ok) {
      playSfx("tick");
      setWrong((w) => ({ i, n: (w?.n ?? 0) + 1 }));
      return;
    }
    setWrong(null);
    setNext(r.next);
    playSfx("piano", r.next);
    if (r.done) {
      setFirst(foundStars(c.id));
      setTimeout(() => playSfx("song"), 300);
    }
  };
  const another = () => {
    playSfx("pop");
    const n: Constellation = nextConstellation(id);
    setId(n.id);
    setNext(0);
    setWrong(null);
    setFirst(false);
    speak(STAR_INTRO);
  };
  const close = () => {
    playSfx("pop");
    stopSpeaking();
    hide();
  };

  // 이어진 선: 0→1→…→next-1, 다 이었으면 닫기
  const pts = c.stars.slice(0, Math.max(next, 0));
  const linePts = done && c.close ? [...pts, c.stars[0]] : pts;
  const message = done ? `${doneLine(c)}${first ? " 도감에 적어 둘게." : ""}` : STAR_INTRO;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-[#0B1A3A] via-[#1B2C5E] to-[#2F3F7A] p-3 pt-[calc(12px+env(safe-area-inset-top))] pb-[calc(14px+env(safe-area-inset-bottom))]" role="dialog" aria-label="별 잇기">
      <div className="flex w-full max-w-md items-center gap-2">
        <span className="text-4xl" aria-hidden>
          🔭
        </span>
        <p className="font-display flex-1 text-xl leading-snug text-white">{message}</p>
        <SpeakButton text={message} />
      </div>

      <div className="relative mt-3 aspect-square w-full max-w-md overflow-hidden rounded-[32px] bg-[radial-gradient(circle_at_50%_40%,#2B3F80,#0E1838)] shadow-2xl ring-4 ring-white/10">
        {dust.map((d, k) => (
          <span
            key={k}
            className={`absolute rounded-full bg-white ${reduce ? "" : "animate-pulse"}`}
            style={{ left: `${d.x}%`, top: `${d.y}%`, width: d.s, height: d.s, opacity: 0.55, animationDelay: `${d.d}s` }}
            aria-hidden
          />
        ))}
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
          {linePts.length > 1 && <polyline points={linePts.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke="#FFE066" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />}
        </svg>
        {c.stars.map(([x, y], i) => {
          const lit = i < next;
          const isNext = i === next && !done;
          const shake = wrong?.i === i;
          return (
            <motion.button
              key={`${id}-${i}-${shake ? wrong.n : 0}`}
              type="button"
              onClick={() => tap(i)}
              aria-label={`${i + 1}번 별`}
              animate={shake && !reduce ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
              transition={{ duration: 0.4 }}
              className="absolute grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center"
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              {isNext && !reduce && <span className="absolute inset-1 animate-ping rounded-full bg-yellow-200/40" aria-hidden />}
              <span className={`relative text-4xl leading-none ${lit ? "text-yellow-300 drop-shadow-[0_0_8px_rgba(255,224,102,.9)]" : isNext ? "text-yellow-100" : "text-slate-300/80"}`} aria-hidden>
                ★
              </span>
              <span className={`font-display absolute -right-0.5 -bottom-0.5 grid size-6 place-items-center rounded-full text-sm ${lit ? "bg-yellow-300 text-slate-800" : "bg-white text-slate-700"}`} aria-hidden>
                {i + 1}
              </span>
            </motion.button>
          );
        })}
        <AnimatePresence>
          {done && (
            <motion.div
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.25 }}
              className="pointer-events-none absolute inset-0 grid place-items-center"
              aria-hidden
            >
              <span className="text-[120px] drop-shadow-[0_0_24px_rgba(255,224,102,.7)]">{c.emoji}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-4 flex w-full max-w-md gap-2">
        {done && (
          <button type="button" onClick={another} className="chunky font-display min-h-16 flex-1 rounded-3xl bg-gradient-to-b from-yellow-200 to-yellow-300 px-4 text-2xl text-amber-900 [--chunky:#e8a33d]">
            ✨ 다른 별자리
          </button>
        )}
        <button type="button" onClick={close} className="chunky font-display min-h-16 flex-1 rounded-3xl bg-white px-4 text-2xl text-slate-700 [--chunky:#c9ccd6]">
          그만
        </button>
      </div>
    </div>
  );
}
