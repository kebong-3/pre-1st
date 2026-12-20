"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { SpeakButton } from "@/components/ui";
import { DECOR_BY_ID, isEarned, type PetLook } from "@/lib/decor";
import { euro, iGa } from "@/lib/josa";
import { gainsBetween } from "@/lib/growth";
import { PALETTES, STAGES, type Pet as PetData, type Stage } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore, type Outfit } from "@/lib/store";
import Pet, { EGG_PATH } from "./Pet";
import { useDecorSnapshot, usePetLook } from "./usePetLook";

type Phase = "gather" | "crack" | "pop" | "morph" | "flash" | "reveal";

/** 성장 연출: 부화(금 → 껍데기 퐁)·진화(실루엣 교차) → "새로 생긴 것" 소개 */
export function EvolutionOverlay() {
  const levelUp = useAppStore((s) => s.levelUp);
  const pet = useAppStore((s) => s.pet);
  const dismiss = useAppStore((s) => s.dismissLevelUp);
  const look = usePetLook();
  const outfit = useAppStore((s) => s.outfit);
  const snap = useDecorSnapshot();
  if (!levelUp || !pet) return null;
  // 기념 사진에는 지금 받은 꾸미기만
  const shown = Object.fromEntries(
    Object.entries(outfit).map(([part, id]) => {
      const d = id ? DECOR_BY_ID.get(id) : undefined;
      return [part, d && isEarned(d, snap) ? id : null];
    }),
  ) as Outfit;
  return <EvolutionShow key={`${levelUp.from}-${levelUp.to}`} from={levelUp.from} to={levelUp.to} pet={pet} look={look} onDone={() => dismiss(shown)} />;
}

const GATHER = ["⭐", "💗", "✏️", "🏫", "📖", "🎒", "🌱", "✨"];

function EvolutionShow({ from, to, pet, look, onDone }: { from: Stage; to: Stage; pet: PetData; look: PetLook; onDone: () => void }) {
  const reduce = useReducedMotion();
  const hatched = from === 0;
  const [phase, setPhase] = useState<Phase>(reduce ? "reveal" : "gather");
  const [cracks, setCracks] = useState(0);
  const [showNew, setShowNew] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const list = timers.current;
    const at = (ms: number, fn: () => void) => list.push(setTimeout(fn, ms));
    if (reduce) {
      at(0, () => playSfx("chime"));
      return () => list.forEach(clearTimeout);
    }
    playSfx("sparkle");
    if (hatched) {
      [1300, 1900, 2500].forEach((ms, i) =>
        at(ms, () => {
          setPhase("crack");
          setCracks(i + 1);
          playSfx("crack");
        }),
      );
      at(3200, () => {
        setPhase("pop");
        playSfx("pop");
      });
      at(4300, () => {
        setPhase("reveal");
        playSfx("chime");
      });
    } else {
      at(1300, () => {
        setPhase("morph");
        playSfx("whoosh");
      });
      let t = 1300;
      [420, 340, 280, 220, 180, 140, 110, 90, 70, 60].forEach((d, i) => {
        t += d;
        at(t, () => setShowNew(i % 2 === 0));
      });
      at(t + 80, () => {
        setPhase("flash");
        setShowNew(true);
      });
      at(t + 520, () => {
        setPhase("reveal");
        playSfx("levelup");
      });
    }
    return () => list.forEach(clearTimeout);
  }, [hatched, reduce]);

  const skip = () => {
    if (phase === "reveal") return;
    timers.current.forEach(clearTimeout);
    setPhase("reveal");
    setShowNew(true);
    playSfx("chime");
  };

  const toMeta = STAGES[to];
  const message = hatched
    ? `알에서 ${iGa(pet.name)} 태어났어! 앞으로 같이 학교 갈 준비 하자!`
    : `와! ${iGa(pet.name)} '${toMeta.title}'${euro(toMeta.title).slice(toMeta.title.length)} 자랐어! ${toMeta.desc}.`;
  const gains = useMemo(() => gainsBetween(from, to, pet.species), [from, to, pet.species]);
  const gainText = gains.length ? `새로 생긴 것: ${gains.map((g) => g.label).join(", ")}.` : "";

  const title =
    phase === "gather"
      ? "어? 몸이 반짝반짝…"
      : phase === "crack"
        ? "알에 금이 가요! 톡, 톡…"
        : phase === "pop"
          ? "누가 나올까?"
          : phase === "morph" || phase === "flash"
            ? "모습이 바뀌고 있어요…"
            : hatched
              ? "🎉 태어났어요!"
              : "✨ 성장했어요!";

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto overflow-x-hidden bg-[radial-gradient(circle_at_50%_40%,#5b4bb7_0%,#2a1f63_70%)] px-6 py-8"
      role="dialog"
      aria-modal="true"
      aria-label="펫이 자랐어요"
      onClick={skip}
    >
      {/* 회전 빛줄기 */}
      <div className="rays-spin pointer-events-none absolute top-1/2 left-1/2 size-[140vmax] -translate-x-1/2 -translate-y-1/2 opacity-25" aria-hidden>
        <svg viewBox="0 0 200 200" className="size-full">
          <defs>
            <linearGradient id="ray" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#FFE58A" />
              <stop offset="100%" stopColor="#FFE58A" stopOpacity="0" />
            </linearGradient>
          </defs>
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d="M100 100 L95 0 L105 0Z" fill="url(#ray)" transform={`rotate(${i * 22.5} 100 100)`} />
          ))}
        </svg>
      </div>

      <div className="relative flex flex-col items-center gap-4 text-center">
        <motion.p key={title} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="font-display text-2xl text-amber-200 drop-shadow" aria-live="polite">
          {title}
        </motion.p>

        <div className="relative grid size-72 place-items-center">
          {/* 빛 알갱이가 모여든다 */}
          {phase === "gather" &&
            GATHER.map((e, i) => {
              const a = (i / GATHER.length) * Math.PI * 2;
              return (
                <motion.span
                  key={e + i}
                  className="pointer-events-none absolute text-2xl"
                  initial={{ x: Math.cos(a) * 170, y: Math.sin(a) * 170, opacity: 0, scale: 1.2 }}
                  animate={{ x: 0, y: 0, opacity: [0, 1, 1, 0], scale: 0.4 }}
                  transition={{ duration: 1.1, delay: i * 0.05, ease: "easeIn" }}
                  aria-hidden
                >
                  {e}
                </motion.span>
              );
            })}

          <AnimatePresence mode="popLayout">
            {phase === "gather" && (
              <motion.div key="old" animate={{ scale: [1, 1.05, 1], filter: ["brightness(1)", "brightness(1.4)", "brightness(1)"] }} transition={{ duration: 0.6, repeat: Infinity }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
                <Pet color={pet.color} species={pet.species} stage={from} size={240} look={look} />
              </motion.div>
            )}

            {phase === "crack" && (
              <motion.div key="egg" animate={{ rotate: [0, -6 - cracks * 2, 6 + cracks * 2, 0] }} transition={{ duration: 0.35 }} className="relative">
                <Pet color={pet.color} species={pet.species} stage={0} size={240} animate={false} />
                <Cracks n={cracks} />
              </motion.div>
            )}

            {phase === "pop" && (
              <motion.div key="pop" className="relative size-[240px]">
                <motion.div className="absolute inset-0" initial={{ y: 50, scale: 0.85 }} animate={{ y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 220, damping: 12, delay: 0.15 }}>
                  <Pet color={pet.color} species={pet.species} stage={1} mood="surprised" size={240} />
                </motion.div>
                <Shell part="bottom" color={pet.color} />
                <Shell part="top" color={pet.color} />
              </motion.div>
            )}

            {(phase === "morph" || phase === "flash") && (
              <motion.div key={showNew ? "new-s" : "old-s"} initial={{ scale: 0.92 }} animate={{ scale: 1 }} transition={{ duration: 0.08 }}>
                <Pet color={pet.color} species={pet.species} stage={showNew ? to : from} size={240} silhouette animate={false} look={look} />
              </motion.div>
            )}

            {phase === "reveal" && (
              <motion.div key="new" initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>
                <Pet color={pet.color} species={pet.species} stage={to} mood="cheer" size={260} look={look} />
              </motion.div>
            )}
          </AnimatePresence>
          {phase === "flash" && <motion.div className="pointer-events-none absolute inset-0 rounded-full bg-white" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 1, 0], scale: 1.6 }} transition={{ duration: 0.5 }} />}
        </div>

        {phase !== "reveal" ? (
          <p className="font-display rounded-full bg-white/15 px-4 py-2 text-base text-white/90">화면을 누르면 바로 볼 수 있어요</p>
        ) : (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <div className="glass flex items-start gap-3 rounded-3xl p-4 text-left text-slate-700">
              <p className="font-display flex-1 text-xl leading-relaxed">{message}</p>
              <SpeakButton text={gainText ? `${message} ${gainText}` : message} />
            </div>
            {gains.length > 0 && (
              <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.6, type: "spring" }} className="relative z-10 w-full rounded-3xl bg-white px-4 py-3 shadow-lg ring-4 ring-pink-300">
                <p className="font-display text-lg text-violet-700">🎉 새로 생긴 것</p>
                <ul className="mt-2 flex flex-wrap justify-center gap-2">
                  {gains.map((g) => (
                    <li key={g.label} className="font-display flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-base text-slate-700">
                      <span aria-hidden>{g.emoji}</span>
                      {g.label}
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-sm text-slate-500">📸 성장 앨범에 기념 사진이 생겼어요</p>
              </motion.div>
            )}
            <button
              type="button"
              onClick={onDone}
              className="chunky font-display btn-shine min-h-16 rounded-3xl bg-gradient-to-b from-amber-300 to-orange-400 px-12 text-2xl text-white text-outline [--chunky:#d9771c]"
            >
              좋아!
            </button>
          </motion.div>
        )}
      </div>
      {phase === "reveal" && <Confetti />}
    </div>
  );
}

const CRACKS = ["M120 40 L113 60 L124 72 L115 92", "M70 104 L86 112 L78 126 L94 134", "M170 104 L152 114 L162 126 L146 136"];

function Cracks({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 240 240" width={240} height={240} className="pointer-events-none absolute inset-0" aria-hidden>
      {CRACKS.slice(0, n).map((d) => (
        <motion.path key={d} d={d} fill="none" stroke="#6B4F3A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25 }} />
      ))}
    </svg>
  );
}

const ZIG = "L70 116 L86 130 L102 114 L118 130 L134 114 L150 130 L166 116 L185 128";

/** 깨진 알껍데기: 아래는 잠깐 남았다 사라지고, 위는 튀어 오른다 */
function Shell({ part, color }: { part: "top" | "bottom"; color: PetData["color"] }) {
  const p = PALETTES[color];
  const d = part === "bottom" ? `M55 128 ${ZIG} C188 175 158 212 120 212 C82 212 52 175 55 128Z` : `M55 128 C56 80 80 38 120 38 C160 38 184 80 185 128 L166 116 L150 130 L134 114 L118 130 L102 114 L86 130 L70 116Z`;
  const shell = (
    <svg viewBox="0 0 240 240" width={240} height={240} aria-hidden>
      <defs>
        <clipPath id={`egg-clip-${part}`}>
          <path d={EGG_PATH} />
        </clipPath>
      </defs>
      <path d={d} fill={p.light} stroke={p.dark} strokeOpacity="0.4" strokeWidth="2.5" strokeLinejoin="round" clipPath={`url(#egg-clip-${part})`} />
      <path d={d} fill="none" stroke={p.dark} strokeOpacity="0.4" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
  return part === "bottom" ? (
    <motion.div className="pointer-events-none absolute inset-0" initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: 30 }} transition={{ delay: 0.6, duration: 0.5 }}>
      {shell}
    </motion.div>
  ) : (
    <motion.div className="pointer-events-none absolute inset-0" initial={{ y: 0, rotate: 0, opacity: 1 }} animate={{ y: -190, x: 60, rotate: 70, opacity: 0 }} transition={{ duration: 0.8, ease: "easeOut" }}>
      {shell}
    </motion.div>
  );
}

const CONFETTI_COLORS = ["#FF6B8B", "#FFD43B", "#69DB7C", "#4DABF7", "#B197FC", "#FFA94D"];

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        dx: `${((i * 53) % 60) - 30}vw`,
        rot: `${(i * 97) % 720}deg`,
        dur: `${2.2 + ((i * 13) % 10) / 10}s`,
        delay: `${((i * 7) % 10) / 20}s`,
      })),
    [],
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <span key={i} className="confetti" style={{ left: p.left, background: p.color, ["--dx" as string]: p.dx, ["--rot" as string]: p.rot, ["--dur" as string]: p.dur, ["--delay" as string]: p.delay }} />
      ))}
    </div>
  );
}
