"use client";


import Link from "next/link";
import MoodCheckin from "@/components/feelings/MoodCheckin";
import TodayPicks from "@/components/game/TodayPicks";
import GameShell from "./GameShell";
import GameScene from "./GameScene";
import HatchStory from "./HatchStory";
import PetPlayground from "./PetPlayground";
import Shelf from "./Shelf";
import Countdown from "./Countdown";
import VillageScreen from "@/components/village/VillageScreen";
import { dayflows } from "@/lib/content";
import { isSimId, simDay } from "@/lib/school-sim";
import { isWeekId, WEEK_BY_ID } from "@/lib/school-week";
import { DAILY_MISSIONS, localDateKey, STAGES, stageFromXp } from "@/lib/pet";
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
  return pet ? <VillageScreen /> : <HatchStory />;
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

/** 펫 방(마을의 "우리 집" 안): 쓰다듬기·기분 체크인·오늘 추천 */
export function PetHome() {
  const pet = useAppStore((s) => s.pet)!;
  const xp = useAppStore((s) => s.xp);
  const activity = useAppStore((s) => s.activity);
  const dailyClaimed = useAppStore((s) => s.dailyClaimed);
  const claimDaily = useAppStore((s) => s.claimDaily);
  const dayProgress = useAppStore((s) => s.dayProgress);
  const stage = stageFromXp(xp);

  const status = dailyStatus(activity);
  const doneCount = DAILY_MISSIONS.filter((m) => status[m.id]).length;
  const claimed = dailyClaimed.includes(localDateKey());

  return (
    <GameShell>
      <Link
        href="/"
        className="chunky font-display mb-3 flex min-h-14 items-center justify-center gap-2 rounded-3xl bg-gradient-to-b from-lime-300 to-emerald-500 text-xl text-white text-outline [--chunky:#1f8a5a]"
      >
        <span className="text-2xl" aria-hidden>
          🌳
        </span>
        마을로 나가기
      </Link>
      <PetPlayground />

      <Countdown petName={pet.name} />

      <MoodCheckin />

      <Shelf petName={pet.name} />

      {/* 큰 버튼 */}
      <Link
        href={isSimId(dayProgress?.dayId) ? "/school" : isWeekId(dayProgress?.dayId) ? "/week" : "/day"}
        className="chunky btn-shine mt-4 flex min-h-20 items-center justify-center gap-3 rounded-[28px] bg-gradient-to-b from-amber-300 to-orange-400 text-white [--chunky:#d9771c]"
      >
        <span className="text-4xl drop-shadow" aria-hidden>🎒</span>
        <span className="font-display text-2xl text-outline">{dayProgress ? `${dayflows.find((f) => f.id === dayProgress.dayId)?.title ?? WEEK_BY_ID.get(dayProgress.dayId)?.title ?? simDay(dayProgress.dayId)?.title ?? "1학년의 하루"} 이어 하기` : "1학년의 하루"}</span>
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
                <span className={`grid size-8 place-items-center rounded-full text-lg ${ok ? "bg-emerald-400 text-white" : "bg-slate-200 text-transparent"}`} role="img" aria-label={ok ? "완료" : "아직"}>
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
          {claimed ? "오늘 보물상자를 열었어!" : doneCount >= 3 ? "보물상자 열기! (💗 하트 3개)" : "3개를 모두 하면 보물상자가 열려요"}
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
