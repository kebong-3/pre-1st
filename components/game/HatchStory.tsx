"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { SpeakButton } from "@/components/ui";
import { iGa } from "@/lib/josa";
import { PALETTES, STARTER_COLORS, type PetColor } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { SPECIES, SPECIES_ORDER, type Species } from "@/lib/species";
import { useAppStore } from "@/lib/store";
import { speak } from "@/lib/tts";
import Pet from "./Pet";

/**
 * 첫 만남: 입학을 앞둔 밤, 별똥별이 데려온 알 → 고르기 → 톡톡 용기 주기 → 화려한 부화 → 이름 → 약속.
 * 설렘과 떨림을 아이와 알이 함께 느끼고, 서로 용기를 주며 시작한다.
 */
type Phase = "night" | "star" | "pick" | "warm" | "hatch" | "hello" | "name" | "promise";
type Pick = { species: Species; color: PetColor };

const NIGHT_LINE = "이제 곧 1학년! 새 책가방을 메 보니 가슴이 콩닥콩닥. 설레기도 하고, 조금 떨리기도 하지?";
const STAR_LINE = "그때 창밖으로 별똥별이 슝! 새싹 마을 언덕에 반짝이는 알들이 톡, 톡 내려앉았어.";
const PICK_LINE = "알 속 친구들도 너처럼 두근두근 1학년을 기다린대. 학교에 함께 갈 단짝 알을 하나 골라 줘!";
const WARM_LINES = ["…누구야? 밖은 조금 무서워…", "그래도… 학교는 어떤 곳일까? 궁금해!", "너랑 같이라면 용기 낼 수 있어! 하나, 둘, 셋!"];
const TAPS = WARM_LINES.length;

export default function HatchStory() {
  const reduce = useReducedMotion();
  const createPet = useAppStore((s) => s.createPet);
  const [phase, setPhase] = useState<Phase>("night");
  const [page, setPage] = useState(0);
  const [pick, setPick] = useState<Pick | null>(null);
  const [taps, setTaps] = useState(0);
  const [burst, setBurst] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));

  const dawn = phase === "hatch" || phase === "hello" || phase === "name" || phase === "promise";
  const meta = pick ? SPECIES[pick.species] : null;

  const goStar = () => {
    setPhase("star");
    playSfx("whoosh");
  };
  const choose = (p: Pick) => {
    setPick(p);
    setTaps(0);
    setPhase("warm");
    playSfx("pop");
  };
  const tap = () => {
    if (taps >= TAPS) return;
    const n = taps + 1;
    setTaps(n);
    playSfx(n === TAPS ? "sparkle" : "crack");
    speak(WARM_LINES[n - 1]);
    if (n === TAPS) later(1600, hatch);
  };
  const hatch = () => {
    setPhase("hatch");
    if (reduce) {
      setBurst(true);
      playSfx("chime");
      later(700, () => setPhase("hello"));
      return;
    }
    playSfx("drum");
    later(500, () => playSfx("crack"));
    later(900, () => playSfx("crack"));
    later(1300, () => {
      setBurst(true);
      playSfx("pop");
      playSfx("chime");
    });
    later(1900, () => playSfx("sparkle"));
    later(2900, () => setPhase("hello"));
  };
  const restart = () => {
    timers.current.forEach(clearTimeout);
    setPick(null);
    setTaps(0);
    setBurst(false);
    setName(null);
    setPhase("pick");
  };

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col overflow-hidden">
      <Sky dawn={dawn} reduce={Boolean(reduce)} />
      <motion.main
        className="relative mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-5 px-5 pt-8 pb-8"
        animate={phase === "hatch" && !burst && !reduce ? { x: [0, -6, 6, -8, 8, -4, 4, 0] } : { x: 0 }}
        transition={phase === "hatch" && !burst ? { duration: 0.45, repeat: Infinity } : { duration: 0.2 }}
      >
        <AnimatePresence mode="wait">
          {phase === "night" && (
            <Scene key="night">
              <motion.h1
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 220, damping: 12 }}
                className="font-display text-center text-5xl leading-tight text-white [text-shadow:0_4px_0_#7048e8,0_8px_22px_rgba(60,30,140,.5)]"
              >
                내일은
                <br />
                <span className="text-6xl">1학년</span>
              </motion.h1>
              <Heartbeat reduce={Boolean(reduce)} />
              <Bubble text={NIGHT_LINE} dark />
              <Next onClick={goStar}>다음 ▶</Next>
              <Skip onClick={() => setPhase("pick")} />
              <Footer />
            </Scene>
          )}

          {phase === "star" && (
            <Scene key="star">
              <ShootingStar reduce={Boolean(reduce)} />
              <Bubble text={STAR_LINE} dark />
              <Next onClick={() => setPhase("pick")}>알 보러 가기 ▶</Next>
            </Scene>
          )}

          {phase === "pick" && <PickEggs key={`pick-${page}`} page={page} onNext={() => setPage((p) => p + 1)} onPick={choose} />}

          {phase === "warm" && pick && meta && (
            <Scene key="warm">
              <p className="font-display rounded-full bg-white/15 px-4 py-1 text-lg text-amber-100">💗 알에게 용기를 주자</p>
              <div className="relative grid size-72 place-items-center">
                <motion.div
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{ background: "radial-gradient(circle, rgba(255,230,140,.85) 0%, rgba(255,200,90,.25) 45%, rgba(255,200,90,0) 70%)" }}
                  animate={{ scale: 0.6 + taps * 0.22, opacity: 0.35 + taps * 0.2 }}
                  transition={{ type: "spring", stiffness: 120, damping: 14 }}
                  aria-hidden
                />
                <motion.button
                  type="button"
                  onClick={tap}
                  aria-label="알 톡톡 두드리기"
                  className="relative grid size-64 place-items-center rounded-full"
                  key={`egg-${taps}`}
                  animate={reduce ? undefined : { rotate: [0, -8 - taps * 3, 8 + taps * 3, -4, 0], scale: [1, 0.94, 1.04, 1] }}
                  transition={{ duration: 0.45 }}
                  whileTap={{ scale: 0.92 }}
                >
                  <Pet color={pick.color} species={pick.species} stage={0} size={230} animate={taps === 0} />
                  <Cracks n={taps} />
                  {taps > 0 && !reduce && <TapSparks key={taps} />}
                </motion.button>
                {taps === 0 && (
                  <motion.span className="pointer-events-none absolute right-6 bottom-6 text-5xl" animate={reduce ? undefined : { y: [0, -10, 0] }} transition={{ duration: 1, repeat: Infinity }} aria-hidden>
                    👆
                  </motion.span>
                )}
              </div>
              <div className="flex gap-2" role="img" aria-label={`용기 하트 ${TAPS}개 중 ${taps}개`}>
                {Array.from({ length: TAPS }, (_, i) => (
                  <motion.span key={i} className="text-3xl" animate={i < taps ? { scale: [1.5, 1] } : { scale: 1 }} aria-hidden>
                    {i < taps ? "💗" : "🤍"}
                  </motion.span>
                ))}
              </div>
              {taps === 0 ? (
                <Bubble text="알이 콩닥콩닥 떨고 있어. 톡톡 세 번 두드려서 용기를 줘!" dark />
              ) : (
                <EggVoice key={taps} text={WARM_LINES[taps - 1]} />
              )}
              {taps === 0 && <BackLink onClick={restart}>← 다른 알 고르기</BackLink>}
            </Scene>
          )}

          {phase === "hatch" && pick && (
            <Scene key="hatch">
              <p className="font-display text-2xl text-white drop-shadow" aria-live="polite">
                {burst ? "🎉 짜잔!" : "알이 흔들흔들… 곧 나와요!"}
              </p>
              <HatchBlast pick={pick} burst={burst} reduce={Boolean(reduce)} />
            </Scene>
          )}

          {phase === "hello" && pick && meta && (
            <Scene key="hello">
              <Rainbow text={`아기 ${meta.label} 탄생!`} />
              <Hero pick={pick} mood="cheer" reduce={Boolean(reduce)} />
              <Bubble
                text={`${meta.sound}! 안녕! 나는 아기 ${meta.label}야. 사실 나도 1학년이 될 생각에 조금 떨렸어… 그런데 너를 만나니까 용기가 나! 우리 같이 해 볼래?`}
              />
              <Next onClick={() => setPhase("name")}>응, 좋아! ▶</Next>
            </Scene>
          )}

          {phase === "name" && pick && meta && (
            <Scene key="name">
              <Hero pick={pick} mood="curious" reduce={Boolean(reduce)} />
              <Bubble text={`내 이름을 지어 줄래? ${meta.names.join(", ")}`} display="내 이름을 지어 줄래?" />
              <div className="flex w-full flex-col gap-3">
                {meta.names.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setName(n);
                      setPhase("promise");
                      playSfx("ding");
                    }}
                    className="chunky font-display min-h-16 rounded-3xl bg-gradient-to-b from-white to-amber-50 text-2xl text-slate-700 [--chunky:#e9c98f]"
                  >
                    {n}
                  </button>
                ))}
              </div>
              <BackLink onClick={restart}>← 다른 알 다시 고르기</BackLink>
            </Scene>
          )}

          {phase === "promise" && pick && name && (
            <Scene key="promise">
              <Hero pick={pick} mood="love" reduce={Boolean(reduce)} />
              <motion.span className="text-6xl" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 10, delay: 0.2 }} aria-hidden>
                🤙
              </motion.span>
              <Bubble text={`${iGa(name)} 새끼손가락을 쭉 내밀었어. "우리 약속하자! 떨려도 같이, 신나도 같이. 학교 가는 날까지 매일매일 함께 준비하자!"`} />
              <Next
                onClick={() => {
                  playSfx("chime");
                  createPet(name, pick.color, pick.species);
                }}
              >
                새싹 마을로 출발! 🌱
              </Next>
            </Scene>
          )}
        </AnimatePresence>
      </motion.main>
    </div>
  );
}

/* ---------------- 무대 ---------------- */

const STARS = Array.from({ length: 46 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  top: (i * 53 + 7) % 62,
  size: 2 + ((i * 7) % 3),
  delay: ((i * 13) % 26) / 10,
}));

function Sky({ dawn, reduce }: { dawn: boolean; reduce: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#1b1546_0%,#3a2a7a_55%,#6c4fb3_100%)]" />
      <div className={`absolute inset-0 bg-[linear-gradient(180deg,#6f86ff_0%,#ffb38a_55%,#ffe29a_100%)] transition-opacity duration-[1600ms] ${dawn ? "opacity-100" : "opacity-0"}`} />
      {STARS.map((s, i) => (
        <span
          key={i}
          className={`absolute rounded-full bg-white transition-opacity duration-1000 ${reduce ? "" : "star-twinkle"} ${dawn ? "opacity-0" : ""}`}
          style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s` }}
        />
      ))}
      <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="absolute bottom-0 h-[22vh] w-full">
        <path d="M0 70 Q100 30 200 60 T400 50 L400 120 L0 120Z" fill={dawn ? "#8ad07a" : "#2f2a6b"} className="transition-[fill] duration-[1600ms]" />
        <path d="M0 95 Q120 70 240 92 T400 86 L400 120 L0 120Z" fill={dawn ? "#6cbf63" : "#241f57"} className="transition-[fill] duration-[1600ms]" />
        <g transform="translate(300 38)">
          <path d="M0 18 L16 4 L32 18 L32 38 L0 38Z" fill={dawn ? "#fff4e0" : "#3d3680"} />
          <path d="M-3 19 L16 1 L35 19" stroke={dawn ? "#ff8a65" : "#55489c"} strokeWidth="4" fill="none" strokeLinecap="round" />
          <rect x="11" y="22" width="10" height="9" rx="2" fill="#ffd66b" />
        </g>
      </svg>
    </div>
  );
}

function Scene({ children }: { children: React.ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.35 }} className="flex w-full flex-1 flex-col items-center gap-4">
      {children}
    </motion.section>
  );
}

function Heartbeat({ reduce }: { reduce: boolean }) {
  return (
    <div className="relative grid size-44 place-items-center">
      <motion.span className="absolute text-8xl" animate={reduce ? undefined : { scale: [1, 1.18, 1, 1.12, 1] }} transition={{ duration: 1.1, repeat: Infinity }} aria-hidden>
        💓
      </motion.span>
      <motion.span className="absolute right-0 bottom-2 text-6xl" animate={reduce ? undefined : { rotate: [-6, 6, -6] }} transition={{ duration: 2.4, repeat: Infinity }} aria-hidden>
        🎒
      </motion.span>
    </div>
  );
}

function ShootingStar({ reduce }: { reduce: boolean }) {
  return (
    <div className="relative h-64 w-full">
      <motion.div
        className="absolute top-0 right-0 flex items-center"
        initial={reduce ? { x: -140, y: 120, opacity: 1 } : { x: 60, y: -40, opacity: 0 }}
        animate={{ x: -140, y: 120, opacity: [0, 1, 1, 0.9] }}
        transition={{ duration: 1.2, ease: "easeIn" }}
        aria-hidden
      >
        <span className="text-5xl drop-shadow-[0_0_12px_#ffe066]">🌟</span>
        <span className="h-2 w-28 rounded-full bg-gradient-to-r from-yellow-200 to-transparent" />
      </motion.div>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-3">
        {(["bunny", "panda", "unicorn"] as Species[]).map((sp, i) => (
          <motion.div key={sp} initial={reduce ? false : { y: -260, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1 + i * 0.25, type: "spring", stiffness: 260, damping: 13 }}>
            <Pet color={STARTER_COLORS[i]} species={sp} stage={0} size={90} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- 알 고르기 ---------------- */

function PickEggs({ page, onNext, onPick }: { page: number; onNext: () => void; onPick: (p: Pick) => void }) {
  const n = SPECIES_ORDER.length;
  const eggs = [0, 1, 2].map((k) => ({ species: SPECIES_ORDER[(page * 3 + k) % n], color: STARTER_COLORS[(page + k) % STARTER_COLORS.length] }));
  const hint = (e: Pick) => `${SPECIES[e.species].snack.label} 냄새가 나는 ${PALETTES[e.color].label}색 알`;
  const say = `${PICK_LINE} ${eggs.map((e, i) => `${i + 1}번, ${hint(e)}.`).join(" ")}`;
  return (
    <Scene>
      <Bubble text={say} display={PICK_LINE} dark />
      <div className="grid w-full grid-cols-3 gap-3">
        {eggs.map((e, i) => (
          <motion.button
            key={e.species}
            type="button"
            onClick={() => onPick(e)}
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 * i, type: "spring", stiffness: 240, damping: 16 }}
            whileTap={{ scale: 0.9 }}
            whileHover={{ y: -6 }}
            className="flex min-h-40 flex-col items-center justify-end gap-1 rounded-3xl bg-white/15 pt-2 pb-3 ring-2 ring-white/30 backdrop-blur-sm"
            aria-label={`${hint(e)} 고르기`}
          >
            <Pet color={e.color} species={e.species} stage={0} size={96} />
            <span className="font-display rounded-full bg-white/90 px-2 py-0.5 text-base text-slate-700">
              <span aria-hidden>{SPECIES[e.species].snack.emoji}</span> 냄새
            </span>
          </motion.button>
        ))}
      </div>
      <button type="button" onClick={onNext} className="font-display min-h-14 rounded-full bg-white/90 px-6 text-xl text-violet-700 shadow">
        🔄 다른 알 보기
      </button>
      <p className="text-center text-base text-white/80">알마다 다른 동물 친구가 들어 있어요. 누가 나올까?</p>
      <Footer />
    </Scene>
  );
}

/* ---------------- 톡톡 ---------------- */

const CRACKS = ["M120 46 L112 66 L124 78 L114 98", "M68 108 L86 116 L78 130 L96 138", "M172 108 L154 118 L164 130 L146 140"];

function Cracks({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 240 240" className="pointer-events-none absolute inset-0 m-auto size-[230px]" aria-hidden>
      {CRACKS.slice(0, n).map((d) => (
        <motion.path key={d} d={d} fill="none" stroke="#5b4636" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25 }} />
      ))}
      {n > 0 &&
        CRACKS.slice(0, n).map((d) => (
          <path key={`g-${d}`} d={d} fill="none" stroke="#fff3b0" strokeWidth="9" strokeLinecap="round" opacity="0.45" />
        ))}
    </svg>
  );
}

const SPARK = ["✨", "⭐", "💛", "✨", "🌟", "💗", "✨", "⭐"];

function TapSparks() {
  return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      {SPARK.map((s, i) => {
        const a = (i / SPARK.length) * Math.PI * 2;
        return (
          <motion.span key={i} className="absolute top-1/2 left-1/2 text-2xl" initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }} animate={{ x: Math.cos(a) * 130, y: Math.sin(a) * 130, opacity: 0, scale: 1.2 }} transition={{ duration: 0.7, ease: "easeOut" }}>
            {s}
          </motion.span>
        );
      })}
    </span>
  );
}

function EggVoice({ text }: { text: string }) {
  return (
    <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 16 }} className="relative w-full">
      <div className="flex items-start gap-3 rounded-3xl bg-white p-4 shadow-lg">
        <span className="text-3xl" aria-hidden>
          🥚
        </span>
        <p className="font-display flex-1 text-xl leading-relaxed text-slate-700">{text}</p>
        <SpeakButton text={text} />
      </div>
    </motion.div>
  );
}

/* ---------------- 부화 ---------------- */

const CONFETTI_COLORS = ["#FF6B8B", "#FFD43B", "#69DB7C", "#4DABF7", "#B197FC", "#FFA94D", "#ffffff"];
const CONFETTI = Array.from({ length: 64 }, (_, i) => {
  const a = (i / 64) * Math.PI * 2 + ((i * 7) % 5) * 0.06;
  const d = 170 + ((i * 53) % 230);
  return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8, fall: 180 + ((i * 31) % 160), rot: ((i * 97) % 720) - 360, color: CONFETTI_COLORS[i % CONFETTI_COLORS.length], round: i % 3 === 0, delay: ((i * 11) % 10) / 60 };
});
const BURST_STARS = Array.from({ length: 12 }, (_, i) => ({ a: (i / 12) * Math.PI * 2, e: i % 3 === 0 ? "🌟" : i % 3 === 1 ? "✨" : "💖" }));
const SHARDS = [
  { d: "M0 0 L40 -6 L30 26 Z", x: -170, y: -150, r: -160 },
  { d: "M0 0 L36 8 L10 34 Z", x: 170, y: -160, r: 200 },
  { d: "M0 0 L30 -18 L36 16 Z", x: -200, y: 40, r: -260 },
  { d: "M0 0 L34 4 L18 30 Z", x: 200, y: 60, r: 240 },
  { d: "M0 0 L28 -10 L24 22 Z", x: -90, y: -230, r: 120 },
  { d: "M0 0 L32 0 L14 26 Z", x: 100, y: -220, r: -140 },
];

function HatchBlast({ pick, burst, reduce }: { pick: Pick; burst: boolean; reduce: boolean }) {
  const pal = PALETTES[pick.color];
  return (
    <div className="relative grid size-80 place-items-center">
      {/* 빛줄기 */}
      {burst && (
        <motion.div className={`${reduce ? "" : "rays-spin"} pointer-events-none absolute top-1/2 left-1/2 size-[150vmax] -translate-x-1/2 -translate-y-1/2`} initial={{ opacity: 0 }} animate={{ opacity: 0.55 }} aria-hidden>
          <svg viewBox="0 0 200 200" className="size-full">
            <defs>
              <linearGradient id="hatch-ray" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#FFF3B0" />
                <stop offset="100%" stopColor="#FFF3B0" stopOpacity="0" />
              </linearGradient>
            </defs>
            {Array.from({ length: 18 }, (_, i) => (
              <path key={i} d="M100 100 L95 0 L105 0Z" fill="url(#hatch-ray)" transform={`rotate(${i * 20} 100 100)`} />
            ))}
          </svg>
        </motion.div>
      )}

      {/* 모여드는 빛 */}
      {!burst && !reduce && (
        <motion.div
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(255,255,255,.95) 0%, rgba(255,236,150,.6) 35%, rgba(255,236,150,0) 70%)" }}
          initial={{ scale: 0.5, opacity: 0.4 }}
          animate={{ scale: 1.5, opacity: 1 }}
          transition={{ duration: 1.3, ease: "easeIn" }}
          aria-hidden
        />
      )}

      {!burst ? (
        <motion.div className="relative" animate={reduce ? undefined : { rotate: [0, -10, 10, -14, 14, -8, 8, 0], y: [0, -6, 0, -10, 0] }} transition={{ duration: 0.4, repeat: Infinity }}>
          <Pet color={pick.color} species={pick.species} stage={0} size={230} animate={false} />
          <Cracks n={3} />
        </motion.div>
      ) : (
        <>
          {/* 번쩍 */}
          {!reduce && <motion.div className="pointer-events-none fixed inset-0 z-20 bg-white" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.8, ease: "easeOut" }} aria-hidden />}
          {/* 무지개 고리 */}
          {!reduce &&
            ["#FFD43B", "#FF8FAB", "#74C0FC"].map((c, i) => (
              <motion.span key={c} className="pointer-events-none absolute size-40 rounded-full border-[6px]" style={{ borderColor: c }} initial={{ scale: 0.3, opacity: 1 }} animate={{ scale: 3.2, opacity: 0 }} transition={{ duration: 1.1, delay: i * 0.15, ease: "easeOut" }} aria-hidden />
            ))}
          {/* 껍데기 조각 */}
          {!reduce &&
            SHARDS.map((s, i) => (
              <motion.svg key={i} viewBox="-5 -25 50 65" className="pointer-events-none absolute size-14" initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }} animate={{ x: s.x, y: [0, s.y, s.y + 260], rotate: s.r, opacity: [1, 1, 0] }} transition={{ duration: 1.4, ease: "easeOut" }} aria-hidden>
                <path d={s.d} fill={pal.light} stroke={pal.dark} strokeOpacity="0.5" strokeWidth="2" strokeLinejoin="round" />
              </motion.svg>
            ))}
          {/* 색종이 */}
          {!reduce &&
            CONFETTI.map((c, i) => (
              <motion.span
                key={i}
                className={`pointer-events-none absolute ${c.round ? "size-3 rounded-full" : "h-4 w-2.5 rounded-sm"}`}
                style={{ background: c.color }}
                initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                animate={{ x: c.x, y: [0, c.y, c.y + c.fall], rotate: c.rot, opacity: [1, 1, 0] }}
                transition={{ duration: 2.2, delay: c.delay, ease: "easeOut", times: [0, 0.35, 1] }}
                aria-hidden
              />
            ))}
          {/* 별 터짐 */}
          {!reduce &&
            BURST_STARS.map((s, i) => (
              <motion.span key={i} className="pointer-events-none absolute text-3xl" initial={{ x: 0, y: 0, scale: 0.3, opacity: 1 }} animate={{ x: Math.cos(s.a) * 150, y: Math.sin(s.a) * 150, scale: [0.3, 1.4, 0.8], opacity: [1, 1, 0] }} transition={{ duration: 1.3, ease: "easeOut" }} aria-hidden>
                {s.e}
              </motion.span>
            ))}
          <motion.div initial={{ scale: 0.1, y: 60, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 11, delay: reduce ? 0 : 0.1 }}>
            <Pet color={pick.color} species={pick.species} stage={1} mood="surprised" size={240} />
          </motion.div>
        </>
      )}
    </div>
  );
}

function Hero({ pick, mood, reduce }: { pick: Pick; mood: "cheer" | "curious" | "love"; reduce: boolean }) {
  return (
    <div className="relative grid size-64 place-items-center">
      <div className={`${reduce ? "" : "rays-spin"} pointer-events-none absolute inset-[-30%] opacity-40`} aria-hidden>
        <svg viewBox="0 0 200 200" className="size-full">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M100 100 L96 10 L104 10Z" fill="#fff6c9" transform={`rotate(${i * 30} 100 100)`} />
          ))}
        </svg>
      </div>
      <Pet color={pick.color} species={pick.species} stage={1} mood={mood} size={230} />
    </div>
  );
}

function Rainbow({ text }: { text: string }) {
  return (
    <motion.h2
      initial={{ scale: 0.4, opacity: 0, rotate: -6 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 240, damping: 10 }}
      className="font-display bg-white/85 rounded-full px-6 py-2 text-center text-3xl text-violet-700 shadow-lg"
    >
      🎉 {text}
    </motion.h2>
  );
}

/* ---------------- 작은 부품 ---------------- */

function Bubble({ text, display, dark = false }: { text: string; display?: string; dark?: boolean }) {
  return (
    <div className={`flex w-full items-start gap-3 rounded-3xl p-4 shadow-lg ${dark ? "bg-white/95" : "glass"}`}>
      <p className="font-display flex-1 text-xl leading-relaxed text-slate-700">{display ?? text}</p>
      <SpeakButton text={text} />
    </div>
  );
}

function Next({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="chunky font-display btn-shine min-h-16 w-full rounded-3xl bg-gradient-to-b from-amber-300 to-orange-400 px-8 text-2xl text-white text-outline [--chunky:#d9771c]"
    >
      {children}
    </button>
  );
}

function Skip({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="font-display min-h-14 px-4 text-lg text-white/85 underline underline-offset-4">
      이야기 넘기고 알 고르기 ⏭
    </button>
  );
}

function BackLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="font-display min-h-14 px-4 text-lg text-white underline underline-offset-4 drop-shadow">
      {children}
    </button>
  );
}

function Footer() {
  return (
    <div className="mt-auto flex flex-col items-center gap-1">
      <p className="rounded-2xl bg-white/90 px-4 py-3 text-center text-sm text-slate-600">🔒 개인정보를 수집하지 않습니다. 이름·사진·학교명을 묻지 않고, 기록은 이 기기에만 저장돼요.</p>
      <Link href="/parent" className="font-display inline-flex min-h-14 items-center text-base text-white underline underline-offset-4">
        보호자 메뉴
      </Link>
    </div>
  );
}
