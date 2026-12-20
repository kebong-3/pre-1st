"use client";

import { usePetLook } from "@/components/game/usePetLook";

import FairyBook from "./FairyBook";
import GameShell from "./GameShell";
import NatureBook from "./NatureBook";
import Pet from "./Pet";
import VillageBook from "./VillageBook";
import { Speakable } from "@/components/ui";
import { CATEGORY_META, CATEGORY_ORDER, scenarios, SUBJECT_META } from "@/lib/content";
import { matchesConditions } from "@/lib/conditions";
import { STAGES, stageFromXp, type Stage } from "@/lib/pet";
import { lookOf } from "@/lib/decor";
import { iGa } from "@/lib/josa";
import { SPECIES } from "@/lib/species";
import { ROUND_MIX } from "@/lib/quest";
import { useAppStore, useHydrated } from "@/lib/store";
import type { Subject } from "@/lib/schema";

const MEDAL = [
  "from-amber-200 to-amber-400",
  "from-sky-200 to-sky-400",
  "from-lime-200 to-lime-400",
  "from-cyan-200 to-cyan-400",
  "from-pink-200 to-pink-400",
  "from-violet-200 to-violet-400",
  "from-yellow-200 to-yellow-400",
  "from-emerald-200 to-emerald-400",
  "from-rose-200 to-rose-400",
];

export default function CollectionClient() {
  const hydrated = useHydrated();
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const profile = useAppStore((s) => s.profile);
  const completed = useAppStore((s) => s.progress.completedScenarioIds);
  const questResults = useAppStore((s) => s.progress.questResults);
  const stage = stageFromXp(xp);
  const look = usePetLook();
  const album = useAppStore((s) => s.album);

  if (!hydrated) return <GameShell>{null}</GameShell>;

  const badges = CATEGORY_ORDER.map((c, i) => {
    const list = scenarios.filter((s) => s.category === c && matchesConditions(s.conditions, profile));
    const done = list.filter((s) => completed.includes(s.id)).length;
    return { key: c, ...CATEGORY_META[c], done, total: list.length, unlocked: list.length > 0 && done === list.length, medal: MEDAL[i] };
  }).filter((b) => b.total > 0);

  const subjects: Subject[] = ["korean", "math", "english", "life"];

  return (
    <GameShell>
      <Speakable as="h1" text="나의 도감" className="font-display text-3xl text-slate-700" />

      <FairyBook />
      <NatureBook />
      <VillageBook />

      <section className="glass mt-3 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(40,30,90,.12)]">
        <h2 className="font-display text-xl text-slate-700">🌱 {pet?.name ?? "펫"}의 성장 기록</h2>
        <ol className="mt-3 grid grid-cols-5 gap-1">
          {STAGES.map((s) => {
            const open = stage >= s.stage;
            return (
              <li key={s.stage} className={`flex flex-col items-center rounded-2xl p-1 ${stage === s.stage ? "bg-amber-100 ring-2 ring-amber-300" : ""}`}>
                {pet ? <Pet color={pet.color} species={pet.species} stage={s.stage} size={58} animate={false} silhouette={!open} look={stage === s.stage ? look : undefined} /> : null}
                <span className="font-display text-center text-[12px] leading-tight text-slate-600">{open ? s.title : "???"}</span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="glass mt-4 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(40,30,90,.12)]">
        <h2 className="font-display text-xl text-slate-700">📸 성장 앨범</h2>
        {album.length === 0 ? (
          <Speakable as="p" text="펫이 자랄 때마다 기념 사진이 여기에 생겨요." className="mt-2 text-base text-slate-500" />
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-3">
            {album.map((a) => {
              const title = STAGES[a.stage].title;
              const d = new Date(a.at);
              const date = Number.isNaN(d.getTime()) ? "" : `${d.getMonth() + 1}월 ${d.getDate()}일`;
              const said = `${date} ${iGa(SPECIES[a.species].label)} '${title}' 단계가 됐을 때`;
              return (
                <li key={a.stage} className="flex -rotate-1 flex-col items-center rounded-2xl bg-white p-2 pb-3 shadow-md odd:rotate-1" aria-label={said}>
                  <Pet color={a.color} species={a.species} stage={a.stage as Stage} mood="cheer" size={120} animate={false} look={lookOf(a.outfit)} backdrop />
                  <span className="font-display mt-1 text-base text-slate-700">{title}</span>
                  {date && <span className="text-sm text-slate-500">{date}</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="glass mt-4 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(40,30,90,.12)]">
        <h2 className="font-display text-xl text-slate-700">🏅 학교 탐험 배지</h2>
        <p className="text-sm text-slate-500">장소의 이야기를 모두 하면 배지를 받아요</p>
        <ul className="mt-3 grid grid-cols-4 gap-3">
          {badges.map((b) => (
            <li key={b.key} className="flex flex-col items-center gap-1">
              <span
                className={`grid size-16 place-items-center rounded-full border-4 border-white text-3xl shadow-md ${b.unlocked ? `bg-gradient-to-b ${b.medal}` : "bg-slate-200 grayscale"}`}
                aria-label={`${b.label} 배지 ${b.unlocked ? "받음" : "아직"}`}
              >
                <span className={b.unlocked ? "" : "opacity-40"}>{b.emoji}</span>
              </span>
              <span className="font-display text-center text-[13px] leading-tight text-slate-600">{b.label}</span>
              <span className="text-[11px] text-slate-500">
                {b.done}/{b.total}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="glass mt-4 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(40,30,90,.12)]">
        <h2 className="font-display text-xl text-slate-700">📚 공부 놀이 배지</h2>
        <ul className="mt-3 grid grid-cols-4 gap-2">
          {subjects.map((s) => {
            const r = questResults[s];
            const per = ROUND_MIX[s].quiz + ROUND_MIX[s].games;
            const rounds = r ? Math.round(r.total / per) : 0;
            return (
              <li key={s} className="flex flex-col items-center gap-1">
                <span className={`font-display grid size-16 place-items-center rounded-full border-4 border-white text-2xl shadow-md ${rounds > 0 ? "bg-gradient-to-b from-rose-200 to-rose-400" : "bg-slate-200 text-slate-400"}`}>
                  {SUBJECT_META[s].emoji}
                </span>
                <span className="font-display text-[13px] text-slate-600">{SUBJECT_META[s].label}</span>
                <span className="text-[11px] text-slate-500">{rounds}판 끝까지</span>
              </li>
            );
          })}
        </ul>
      </section>
    </GameShell>
  );
}
