"use client";

import { usePetLook } from "@/components/game/usePetLook";

import Link from "next/link";
import MoodCheckin from "@/components/feelings/MoodCheckin";
import TodayPicks from "@/components/game/TodayPicks";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import GameShell from "./GameShell";
import GameScene from "./GameScene";
import Pet, { type PetMood } from "./Pet";
import { SpeakButton } from "@/components/ui";
import { DAILY_MISSIONS, localDateKey, PALETTES, PET_TIPS, STAGE_LINES, STAGES, STARTER_COLORS, stageFromXp, type PetColor } from "@/lib/pet";
import { SPECIES, SPECIES_ORDER, type Species } from "@/lib/species";
import { playSfx } from "@/lib/sfx";
import { iGa } from "@/lib/josa";
import { dailyStatus, useAppStore, useHydrated } from "@/lib/store";

export default function HomeClient() {
  const hydrated = useHydrated();
  const pet = useAppStore((s) => s.pet);
  if (!hydrated) {
    return (
      <div className="relative flex min-h-dvh flex-1 items-center justify-center">
        <GameScene />
        <p className="font-display text-2xl text-slate-600">불러오는 중…</p>
      </div>
    );
  }
  return pet ? <PetHome /> : <Onboarding />;
}

/* ---------------- 첫 만남: 동물 → 알 색 → 이름 ---------------- */

const PAGE = 3;

function Onboarding() {
  const createPet = useAppStore((s) => s.createPet);
  const [species, setSpecies] = useState<Species | null>(null);
  const [color, setColor] = useState<PetColor | null>(null);
  const [page, setPage] = useState(0);
  const pages = Math.ceil(SPECIES_ORDER.length / PAGE);
  const shown = SPECIES_ORDER.slice(page * PAGE, page * PAGE + PAGE);
  const step = !species ? "species" : !color ? "color" : "name";

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col">
      <GameScene />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-5 px-5 pt-10 pb-8">
        <motion.h1
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 12 }}
          className="font-display text-center text-5xl leading-tight text-white [text-shadow:0_4px_0_#f08c3a,0_8px_18px_rgba(160,80,20,.35)]"
        >
          내일은
          <br />
          <span className="text-6xl">1학년</span>
        </motion.h1>

        <AnimatePresence mode="wait">
          {step === "species" && (
            <motion.section key={`species-${page}`} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="flex w-full flex-col items-center gap-4">
              <Bubble text="학교 갈 준비를 함께할 동물 친구를 골라 봐! 옆으로 넘기면 다른 친구도 있어." />
              <div className="grid w-full grid-cols-3 gap-3">
                {shown.map((sp, i) => (
                  <motion.button
                    key={sp}
                    type="button"
                    onClick={() => {
                      setSpecies(sp);
                      playSfx("pop");
                    }}
                    initial={{ y: 24, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.08 * i }}
                    whileTap={{ scale: 0.92 }}
                    className="glass flex min-h-36 flex-col items-center justify-end rounded-3xl pt-1 pb-3 shadow-[0_8px_20px_rgba(40,30,90,.15)]"
                    aria-label={`${SPECIES[sp].label} 고르기`}
                  >
                    <Pet color={STARTER_COLORS[i % 3]} species={sp} stage={1} mood="happy" size={96} />
                    <span className="font-display text-lg text-slate-700">{SPECIES[sp].label}</span>
                  </motion.button>
                ))}
              </div>
              <Pager page={page} pages={pages} setPage={setPage} />
            </motion.section>
          )}

          {step === "color" && species && (
            <motion.section key="color" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="flex w-full flex-col items-center gap-4">
              <Pet color="peach" species={species} stage={1} mood="cheer" size={150} />
              <Bubble text={`${SPECIES[species].intro} 어떤 색 알에서 태어날까?`} />
              <div className="grid w-full grid-cols-3 gap-3">
                {STARTER_COLORS.map((c, i) => (
                  <motion.button
                    key={c}
                    type="button"
                    onClick={() => {
                      setColor(c);
                      playSfx("pop");
                    }}
                    initial={{ y: 24, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.08 * i }}
                    whileTap={{ scale: 0.92 }}
                    className="glass flex flex-col items-center rounded-3xl pt-2 pb-3 shadow-[0_8px_20px_rgba(40,30,90,.15)]"
                    aria-label={`${PALETTES[c].label}색 알 고르기`}
                  >
                    <Pet color={c} species={species} stage={0} size={96} />
                    <span className="font-display text-lg text-slate-600">{PALETTES[c].label}</span>
                  </motion.button>
                ))}
              </div>
              <BackLink onClick={() => setSpecies(null)}>← 다른 동물 고르기</BackLink>
            </motion.section>
          )}

          {step === "name" && species && color && (
            <motion.section key="name" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex w-full flex-col items-center gap-4">
              <Pet color={color} species={species} stage={0} size={170} />
              <Bubble text={`이 친구 이름은 뭐로 할까? ${SPECIES[species].names.join(", ")}`} display="이 친구 이름은 뭐로 할까?" />
              <div className="flex w-full flex-col gap-3">
                {SPECIES[species].names.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => createPet(n, color, species)}
                    className="chunky font-display min-h-16 rounded-3xl bg-gradient-to-b from-white to-amber-50 text-2xl text-slate-700 [--chunky:#e9c98f]"
                  >
                    {n}
                  </button>
                ))}
              </div>
              <BackLink onClick={() => setColor(null)}>← 다른 알 고르기</BackLink>
            </motion.section>
          )}
        </AnimatePresence>

        <p className="glass mt-auto rounded-2xl px-4 py-3 text-center text-sm text-slate-600">
          🔒 개인정보를 수집하지 않습니다. 이름·사진·학교명을 묻지 않고, 기록은 이 기기에만 저장돼요.
        </p>
        <Link href="/parent" className="font-display inline-flex min-h-14 items-center text-base text-slate-600 underline underline-offset-4">
          보호자 메뉴
        </Link>
      </main>
    </div>
  );
}

function Bubble({ text, display }: { text: string; display?: string }) {
  return (
    <div className="glass flex w-full items-start gap-3 rounded-3xl p-4">
      <p className="font-display flex-1 text-xl leading-relaxed text-slate-700">{display ?? text}</p>
      <SpeakButton text={text} />
    </div>
  );
}

function BackLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="font-display min-h-14 px-4 text-lg text-slate-600 underline underline-offset-4">
      {children}
    </button>
  );
}

export function Pager({ page, pages, setPage }: { page: number; pages: number; setPage: (fn: (p: number) => number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav className="flex w-full items-center justify-between gap-3" aria-label="넘기기">
      <button type="button" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="min-h-14 min-w-24 rounded-full bg-white px-4 text-xl font-bold text-slate-700 shadow-sm disabled:opacity-30">
        ◀ 앞
      </button>
      <span className="font-display text-lg text-slate-600">
        {page + 1} / {pages}
      </span>
      <button type="button" onClick={() => setPage((p) => Math.min(pages - 1, p + 1))} disabled={page >= pages - 1} className="min-h-14 min-w-24 rounded-full bg-white px-4 text-xl font-bold text-slate-700 shadow-sm disabled:opacity-30">
        다음 ▶
      </button>
    </nav>
  );
}

/* ---------------- 펫 홈 ---------------- */

function PetHome() {
  const pet = useAppStore((s) => s.pet)!;
  const xp = useAppStore((s) => s.xp);
  const activity = useAppStore((s) => s.activity);
  const dailyClaimed = useAppStore((s) => s.dailyClaimed);
  const cuddle = useAppStore((s) => s.cuddle);
  const claimDaily = useAppStore((s) => s.claimDaily);
  const dayProgress = useAppStore((s) => s.dayProgress);
  const stage = stageFromXp(xp);
  const look = usePetLook();

  const [mood, setMood] = useState<PetMood>("idle");
  const [line, setLine] = useState(() => STAGE_LINES[stage][0]);
  const [tipIndex, setTipIndex] = useState(0);
  const [hearts, setHearts] = useState<number[]>([]);

  const status = dailyStatus(activity);
  const doneCount = DAILY_MISSIONS.filter((m) => status[m.id]).length;
  const claimed = dailyClaimed.includes(localDateKey());

  const onPetTap = () => {
    const gotHeart = cuddle();
    if (gotHeart) setHearts((h) => [...h, Date.now()]);
    setMood("happy");
    setTimeout(() => setMood("idle"), 1400);
    if (stage === 0) {
      setLine(STAGE_LINES[0][tipIndex % 2]);
    } else {
      // 꿀팁과 단계 대사를 번갈아
      const tip = tipIndex % 3 === 2 ? STAGE_LINES[stage][tipIndex % STAGE_LINES[stage].length] : PET_TIPS[tipIndex % PET_TIPS.length];
      setLine(tip);
    }
    setTipIndex((i) => i + 1);
  };

  const speech = stage === 0 ? `${line} 알을 따뜻하게 하려면 학교 탐험이나 공부 놀이를 해 봐!` : line;

  return (
    <GameShell>
      <section className="relative flex flex-col items-center">
        {/* 말풍선 */}
        <motion.div key={line} initial={{ scale: 0.85, opacity: 0, y: 8 }} animate={{ scale: 1, opacity: 1, y: 0 }} className="glass relative z-10 flex w-full items-start gap-2 rounded-3xl p-3 shadow-[0_8px_20px_rgba(40,30,90,.12)]">
          <p className="font-display flex-1 text-lg leading-snug text-slate-700">{speech}</p>
          <SpeakButton text={speech} />
          <span className="glass absolute -bottom-2 left-1/2 size-5 -translate-x-1/2 rotate-45" aria-hidden />
        </motion.div>

        {/* 펫 */}
        <div className="relative mt-1">
          <div className="absolute inset-x-6 bottom-3 h-10 rounded-[50%] bg-white/50 blur-md" aria-hidden />
          <motion.button type="button" onClick={onPetTap} whileTap={{ scale: 0.94 }} className="relative block rounded-full" aria-label={`${pet.name} 쓰다듬기`}>
            <Pet color={pet.color} species={pet.species} stage={stage} mood={mood} size={250} look={look} />
          </motion.button>
          {stage > 0 && (
            <Link
              href="/closet"
              aria-label="꾸미기"
              className="chunky font-display absolute top-4 -right-1 flex size-16 min-[380px]:-right-10 flex-col items-center justify-center rounded-full bg-white text-violet-600 [--chunky:#c4b5fd]"
            >
              <span className="text-2xl leading-none" aria-hidden>
                🎨
              </span>
              <span className="text-xs">꾸미기</span>
            </Link>
          )}
          {hearts.map((k, i) => (
            <span key={k} className="float-up pointer-events-none absolute top-16 text-3xl" style={{ left: `${40 + ((i * 17) % 30)}%` }} onAnimationEnd={() => setHearts((h) => h.filter((x) => x !== k))} aria-hidden>
              💗
            </span>
          ))}
        </div>
        <p className="font-display -mt-2 rounded-full bg-white/70 px-4 py-1 text-base text-slate-600">
          {iGa(pet.name)} 손을 기다려요 · 톡 눌러 봐!
        </p>
      </section>

      <MoodCheckin />

      {/* 큰 버튼 */}
      <Link
        href="/day"
        className="chunky btn-shine mt-4 flex min-h-20 items-center justify-center gap-3 rounded-[28px] bg-gradient-to-b from-amber-300 to-orange-400 text-white [--chunky:#d9771c]"
      >
        <span className="text-4xl drop-shadow" aria-hidden>🎒</span>
        <span className="font-display text-2xl text-outline">{dayProgress ? "1학년의 하루 이어 하기" : "1학년의 하루"}</span>
      </Link>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Link href="/play" className="chunky btn-shine flex min-h-28 flex-col items-center justify-center gap-1 rounded-[28px] bg-gradient-to-b from-sky-300 to-blue-500 text-white [--chunky:#2563c9]">
          <span className="text-4xl drop-shadow" aria-hidden>🏫</span>
          <span className="font-display text-2xl text-outline">학교 탐험</span>
        </Link>
        <Link href="/quest" className="chunky btn-shine flex min-h-28 flex-col items-center justify-center gap-1 rounded-[28px] bg-gradient-to-b from-pink-300 to-rose-500 text-white [--chunky:#c2304f]">
          <span className="text-4xl drop-shadow" aria-hidden>✏️</span>
          <span className="font-display text-2xl text-outline">공부 놀이</span>
        </Link>
        <Link href="/heart" className="chunky btn-shine flex min-h-24 flex-col items-center justify-center gap-1 rounded-[28px] bg-gradient-to-b from-violet-300 to-purple-500 text-white [--chunky:#6d3fc4]">
          <span className="text-4xl drop-shadow" aria-hidden>🌈</span>
          <span className="font-display text-2xl text-outline">마음 놀이터</span>
        </Link>
        <Link href="/classroom" className="chunky btn-shine flex min-h-24 flex-col items-center justify-center gap-1 rounded-[28px] bg-gradient-to-b from-lime-300 to-emerald-500 text-white [--chunky:#1f8a5a]">
          <span className="text-4xl drop-shadow" aria-hidden>🧸</span>
          <span className="font-display text-2xl text-outline">자유 교실</span>
        </Link>
      </div>

      {stage > 0 && <TodayPicks petName={pet.name} />}

      {/* 오늘의 퀘스트 */}
      <section className="glass mt-5 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(40,30,90,.12)]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl text-slate-700">🗓️ 오늘의 퀘스트</h2>
          <span className="font-display rounded-full bg-violet-100 px-3 text-base text-violet-600">{doneCount} / 3</span>
        </div>
        <ul className="mt-3 flex flex-col gap-2">
          {DAILY_MISSIONS.map((m) => {
            const ok = status[m.id];
            return (
              <li key={m.id} className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${ok ? "bg-emerald-50" : "bg-white/70"}`}>
                <span className="grid size-10 place-items-center rounded-xl bg-white text-xl shadow-sm" aria-hidden>
                  {m.emoji}
                </span>
                <span className={`font-display flex-1 text-lg ${ok ? "text-emerald-700" : "text-slate-700"}`}>{m.title}</span>
                <span className={`rounded-full px-2 text-xs font-bold ${m.who === "kid" ? "bg-sky-100 text-sky-700" : "bg-amber-100 text-amber-700"}`}>{m.who === "kid" ? "나" : "어른"}</span>
                <span className={`grid size-8 place-items-center rounded-full text-lg ${ok ? "bg-emerald-400 text-white" : "bg-slate-200 text-transparent"}`} aria-label={ok ? "완료" : "아직"}>
                  ✓
                </span>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          disabled={claimed || doneCount < 3}
          onClick={() => claimDaily()}
          className={`chunky font-display mt-3 flex min-h-16 w-full items-center justify-center gap-2 rounded-3xl text-xl ${
            claimed
              ? "bg-slate-100 text-slate-400 [--chunky:#cbd5e1]"
              : doneCount >= 3
                ? "btn-shine bg-gradient-to-b from-amber-300 to-orange-400 text-white text-outline [--chunky:#d9771c]"
                : "bg-white/80 text-slate-500 [--chunky:#e2e8f0]"
          }`}
        >
          <span className="text-2xl" aria-hidden>
            {claimed ? "🎁" : "🧰"}
          </span>
          {claimed ? "오늘 보물상자를 열었어!" : doneCount >= 3 ? "보물상자 열기! (+20 성장)" : "3개를 모두 하면 보물상자가 열려요"}
        </button>
        <p className="mt-2 text-center text-sm text-slate-500">
          다음 모습: {STAGES[Math.min(4, stage + 1)].title} — 아이와 보호자가 함께 키워요
        </p>
      </section>

      <Link href="/parent" className="font-display mx-auto mt-4 inline-flex min-h-14 items-center gap-1 rounded-full bg-white/70 px-5 text-base text-slate-600">
        🔒 보호자 메뉴
      </Link>
    </GameShell>
  );
}
