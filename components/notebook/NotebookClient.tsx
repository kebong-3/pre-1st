"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import GameShell from "@/components/game/GameShell";
import { SpeakButton } from "@/components/ui";
import { HAND_GAMES, LIFE_BY_ID, LIFE_GAMES } from "@/lib/life";
import { HEAR_GAMES } from "@/lib/life-hear";
import { SAY_GAMES } from "@/lib/life-say";
import { playSfx } from "@/lib/sfx";
import { CHAPTERS, type Chapter } from "@/lib/story";
import { useAppStore, useHydrated } from "@/lib/store";
import { chapterLabel, FINALE_ID, TALE, type TaleChapter } from "@/lib/tale";
import { useTaleOpen } from "@/components/village/taleState";

/** 연습장에서 다시 해 보는 손놀이 전부 */
const PLAYS = [...LIFE_GAMES, ...HAND_GAMES, ...SAY_GAMES, ...HEAR_GAMES];

type Tab = "stamps" | "practice" | "letters";
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "stamps", label: "새싹 도장", icon: "🌱" },
  { id: "practice", label: "연습장", icon: "✋" },
  { id: "letters", label: "편지·쪽지", icon: "💌" },
];

/** 탐험 수첩: 장마다 찍힌 도장, 생활 놀이 연습장, 포포의 편지와 당근 쪽지. 비교·개수 경쟁 없음 */
export default function NotebookClient() {
  const hydrated = useHydrated();
  const [tab, setTab] = useState<Tab>("stamps");
  const intro = "탐험 수첩이야. 도장, 연습장, 편지를 볼 수 있어.";
  return (
    <GameShell>
      <div className="flex items-center gap-2">
        <h1 className="font-display flex-1 text-3xl text-slate-700">📒 탐험 수첩</h1>
        <SpeakButton text={intro} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => {
              playSfx("tick");
              setTab(t.id);
            }}
            className={`chunky font-display flex min-h-16 flex-col items-center justify-center rounded-2xl text-base [--chunky:#e2e8f0] ${tab === t.id ? "bg-gradient-to-b from-amber-200 to-amber-300 text-slate-800" : "bg-white text-slate-600"}`}
          >
            <span className="text-2xl" aria-hidden>
              {t.icon}
            </span>
            {t.label}
          </button>
        ))}
      </div>
      {hydrated && (tab === "stamps" ? <Stamps /> : tab === "practice" ? <Practice /> : <Letters />)}
    </GameShell>
  );
}

/** 한 화면에 3개까지(아동 UX 규칙): ◀ ▶ 로 넘긴다 */
const PER = 3;
function Pager<T>({ items, render }: { items: T[]; render: (item: T, i: number) => ReactNode }) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(items.length / PER));
  const p = Math.min(page, pages - 1);
  const go = (d: number) => {
    playSfx("tick");
    setPage((p + d + pages) % pages);
  };
  return (
    <>
      <ul className="mt-3 flex flex-col gap-3">{items.slice(p * PER, p * PER + PER).map((it, i) => render(it, p * PER + i))}</ul>
      {pages > 1 && (
        <div className="mt-3 flex items-center gap-2">
          <button type="button" onClick={() => go(-1)} aria-label="앞 장" className="chunky font-display grid min-h-14 w-20 place-items-center rounded-2xl bg-white text-2xl text-slate-600 [--chunky:#e2e8f0]">
            ◀
          </button>
          <div className="flex flex-1 justify-center gap-1.5" role="img" aria-label={`${pages}장 중 ${p + 1}장`}>
            {Array.from({ length: pages }, (_, i) => (
              <span key={i} className={`size-3 rounded-full ${i === p ? "bg-amber-400" : "bg-white/80"}`} />
            ))}
          </div>
          <button type="button" onClick={() => go(1)} aria-label="다음 장" className="chunky font-display grid min-h-14 w-20 place-items-center rounded-2xl bg-white text-2xl text-slate-600 [--chunky:#e2e8f0]">
            ▶
          </button>
        </div>
      )}
    </>
  );
}

type StampItem = { part: 1; c: Chapter } | { part: 2; c: TaleChapter };

function Stamps() {
  const done = useAppStore((s) => s.chapterDone);
  const taleDone = useAppStore((s) => s.taleDone);
  const open = useTaleOpen();
  // 2부(호떡이 이야기)가 열리면 1부 도장 뒤에 이어서
  const items: StampItem[] = [...CHAPTERS.map((c) => ({ part: 1 as const, c })), ...(open ? TALE.map((c) => ({ part: 2 as const, c })) : [])];
  // 지금 할 차례인 장 하나만 "다음", 그 뒤는 "잠김"으로 보여 준다
  const nextId = items.find((it) => !(it.part === 1 ? done : taleDone).includes(it.c.id))?.c.id;
  const stateOf = (id: string, got: boolean): StampState => (got ? "done" : id === nextId ? "next" : "lock");
  return (
    <>
      {/* 한눈에 보는 도장 8칸(누르는 곳 아님) */}
      <div className="glass mt-4 flex justify-between rounded-3xl px-3 py-2 shadow" role="img" aria-label={`도장 8개 중 ${done.length}개`}>
        {CHAPTERS.map((c) => (
          <span key={c.id} className={`text-2xl ${done.includes(c.id) ? "" : "opacity-30 grayscale"}`} aria-hidden>
            {done.includes(c.id) ? c.stamp.icon : "🌱"}
          </span>
        ))}
      </div>
      {open && (
        <div className="glass mt-2 flex justify-between gap-1 rounded-3xl px-3 py-2 shadow ring-2 ring-orange-200" role="img" aria-label={`2부·3부 도장 ${TALE.length}개 중 ${taleDone.length}개`}>
          {TALE.map((c) => (
            <span key={c.id} className={`text-xl ${taleDone.includes(c.id) ? "" : "opacity-30 grayscale"}`} aria-hidden>
              {taleDone.includes(c.id) ? c.stamp.icon : c.part === 3 ? "⭐" : "🐯"}
            </span>
          ))}
        </div>
      )}
      {taleDone.includes(FINALE_ID) && (
        <Link href="/ending" className="mt-2 flex min-h-14 items-center justify-center gap-2 rounded-3xl bg-gradient-to-b from-amber-300 to-orange-400 px-4 font-display text-xl text-white shadow-lg active:scale-95">
          🎬 엔딩 다시 보기
        </Link>
      )}
      <Pager
        items={items}
        render={(it, i) => {
          if (it.part === 2) return <TaleStamp key={it.c.id} c={it.c} got={taleDone.includes(it.c.id)} i={i} state={stateOf(it.c.id, taleDone.includes(it.c.id))} />;
          const c = it.c;
          const got = done.includes(c.id);
          const state = stateOf(c.id, got);
          const game = LIFE_BY_ID.get(c.game)!;
          return (
            <motion.li key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (i % PER) * 0.05 }} className={`glass flex items-center gap-3 rounded-3xl p-3 shadow ${got ? "" : "opacity-70"}`}>
              <div className={`grid size-16 shrink-0 place-items-center rounded-full border-4 text-4xl ${got ? (c.no === 8 ? "border-amber-400 bg-amber-50" : "border-rose-300 bg-rose-50") : "border-dashed border-slate-300 bg-white grayscale"}`} aria-hidden>
                {got ? c.stamp.icon : "🌱"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm text-violet-600">
                  {c.no}장 <StateChip state={state} />
                </p>
                <p className="font-display text-lg leading-tight text-slate-700">{got ? c.stamp.label : c.title}</p>
              </div>
              {got && (
                <Link href={`/life/${c.game}?from=notebook`} onClick={() => playSfx("pop")} className="chunky font-display flex min-h-14 shrink-0 items-center justify-center rounded-2xl bg-white px-3 text-base text-slate-600 [--chunky:#e2e8f0]">
                  {game.emoji} 다시
                </Link>
              )}
            </motion.li>
          );
        }}
      />
    </>
  );
}

type StampState = "done" | "next" | "lock";

/** 장 상태 꼬리표: 끝났어요 / 다음 이야기 / 앞 장을 하면 열려요 */
function StateChip({ state }: { state: StampState }) {
  if (state === "done") return <span className="ml-1 rounded-full bg-emerald-100 px-2 text-emerald-700">✔ 끝났어요</span>;
  if (state === "next") return <span className="ml-1 rounded-full bg-amber-200 px-2 text-amber-800">▶ 다음 이야기</span>;
  return <span className="ml-1 rounded-full bg-slate-100 px-2 text-slate-500">🔒 앞 장을 하면 열려요</span>;
}

/** 2부 장: 도장 + 끝낸 장은 처음부터 다시 보기 */
function TaleStamp({ c, got, i, state }: { c: TaleChapter; got: boolean; i: number; state: StampState }) {
  return (
    <motion.li initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (i % PER) * 0.05 }} className={`glass flex items-center gap-3 rounded-3xl p-3 shadow ${got ? "" : "opacity-70"}`}>
      <div className={`grid size-16 shrink-0 place-items-center rounded-full border-4 text-4xl ${got ? "border-orange-300 bg-orange-50" : "border-dashed border-slate-300 bg-white grayscale"}`} aria-hidden>
        {got ? c.stamp.icon : c.part === 3 ? "⭐" : "🐯"}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-display text-sm text-orange-700">
          {chapterLabel(c)} <StateChip state={state} />
        </p>
        <p className="font-display text-lg leading-tight text-slate-700">{got ? c.stamp.label : c.title}</p>
      </div>
      {got && (
        <Link href={`/tale/${c.id}`} onClick={() => playSfx("pop")} className="chunky font-display flex min-h-14 shrink-0 items-center justify-center rounded-2xl bg-white px-3 text-base text-slate-600 [--chunky:#e2e8f0]">
          🎬 다시
        </Link>
      )}
    </motion.li>
  );
}

function Practice() {
  const lifeDone = useAppStore((s) => s.lifeDone);
  const say = "해 보고 싶은 걸 골라 봐. 몇 번을 해도 좋아! 옆으로 넘기면 더 있어.";
  return (
    <>
      <div className="mt-4 flex items-center gap-2">
        <p className="font-display flex-1 text-lg text-slate-700">{say}</p>
        <SpeakButton text={say} />
      </div>
      <Pager
        items={PLAYS}
        render={(g) => {
          const n = lifeDone[g.id] ?? 0;
          return (
            <li key={g.id}>
              <Link href={`/life/${g.id}?from=notebook`} onClick={() => playSfx("pop")} className="chunky font-display flex min-h-20 w-full items-center gap-3 rounded-3xl bg-white p-3 text-xl text-slate-700 [--chunky:#e2e8f0]">
                <span className="text-5xl" aria-hidden>
                  {g.emoji}
                </span>
                <span className="flex min-w-0 flex-1 flex-col items-start">
                  {g.title}
                  {n > 0 && <span className="rounded-full bg-amber-100 px-2 text-sm text-amber-700">{g.sticker.emoji} {g.sticker.name}</span>}
                </span>
              </Link>
            </li>
          );
        }}
      />
    </>
  );
}

function Letters() {
  const done = useAppStore((s) => s.chapterDone);
  const got = CHAPTERS.filter((c) => done.includes(c.id));
  if (!got.length) {
    const say = "이야기를 하나 끝내면 포포가 편지를 보내 줘. 당근 쪽지도 모여!";
    return (
      <div className="glass mt-4 flex items-center gap-2 rounded-3xl p-4">
        <span className="text-5xl" aria-hidden>
          📮
        </span>
        <p className="font-display flex-1 text-lg text-slate-700">{say}</p>
        <SpeakButton text={say} />
      </div>
    );
  }
  return (
    <ul className="mt-4 flex flex-col gap-3">
      {got.map((c) => (
        <li key={c.id} className="rounded-3xl bg-white p-4 shadow">
          <div className="flex items-start gap-2">
            <span className="text-3xl" aria-hidden>
              💌
            </span>
            <p className="font-display flex-1 text-lg leading-snug text-slate-700">{c.letter}</p>
            <SpeakButton text={c.letter} />
          </div>
          <div className="mt-2 flex items-start gap-2 rounded-2xl bg-orange-50 p-3">
            <span className="text-2xl" aria-hidden>
              🥕
            </span>
            <p className="font-display flex-1 text-base text-orange-700">비법: {c.note}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
