"use client";

import { motion } from "motion/react";
import { useLayoutEffect, useState } from "react";
import GameShell from "@/components/game/GameShell";
import Pet from "@/components/game/Pet";
import { BigButton, Card, Speakable } from "@/components/ui";
import { emotions } from "@/lib/content";
import { FACE_TO_MOOD } from "@/lib/emotion";
import { stageFromXp } from "@/lib/pet";
import { stopSpeaking } from "@/lib/tts";
import { useAppStore, useHydrated } from "@/lib/store";

const PAGE = 3;

/** 감정 카드 6장: 한 화면에 3장씩, 누르면 펫이 그 표정을 짓고 "이럴 때"·"이렇게 말해 봐"를 읽어 준다 */
export default function FeelingsClient() {
  const hydrated = useHydrated();
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<number | null>(null);

  useLayoutEffect(
    () => () => {
      stopSpeaking();
      setOpen(null);
    },
    [],
  );

  const cards = emotions.cards;
  const pages = Math.ceil(cards.length / PAGE);

  if (!hydrated) {
    return (
      <GameShell>
        <div className="font-display flex flex-1 items-center justify-center text-2xl text-slate-600">준비하고 있어요…</div>
      </GameShell>
    );
  }

  if (open !== null) {
    const c = cards[open];
    const go = (i: number) => {
      stopSpeaking();
      setOpen(i);
      setPage(Math.floor(i / PAGE));
    };
    return (
      <GameShell>
        <div className="flex flex-1 flex-col items-center gap-4">
          <Speakable as="h1" text={`${c.emoji} ${c.name}`} speakText={c.name} className="font-display text-4xl text-slate-700" />
          {pet && (
            <motion.div key={c.id} initial={{ scale: 0.8 }} animate={{ scale: 1 }}>
              <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} mood={FACE_TO_MOOD[c.face]} size={170} />
            </motion.div>
          )}
          <Card className="w-full">
            <p className="text-lg font-semibold text-slate-500">이럴 때 느껴요</p>
            <Speakable text={c.when} className="text-2xl font-semibold leading-relaxed" />
          </Card>
          <Card className="w-full bg-amber-50">
            <p className="text-lg font-semibold text-slate-500">이렇게 말해 볼까?</p>
            <Speakable text={`"${c.say}"`} speakText={c.say} className="text-2xl font-semibold leading-relaxed" />
          </Card>
          <div className="mt-auto flex w-full gap-3">
            <BigButton className="flex-1 justify-center" onClick={() => go((open + 1) % cards.length)}>
              다음 마음 ▶
            </BigButton>
            <BigButton
              className="flex-1 justify-center"
              color="bg-amber-200"
              onClick={() => {
                stopSpeaking();
                setOpen(null);
              }}
            >
              카드 보기
            </BigButton>
          </div>
        </div>
      </GameShell>
    );
  }

  const shown = cards.slice(page * PAGE, page * PAGE + PAGE);
  return (
    <GameShell>
      <div className="flex flex-1 flex-col gap-4">
        <Speakable as="h1" text="💗 마음 카드" speakText="마음 카드. 어떤 마음인지 눌러서 알아볼까?" className="font-display text-3xl text-slate-700" />
        <div className="flex flex-col gap-3" role="group" aria-label="마음 카드">
          {shown.map((c, i) => (
            <BigButton key={c.id} onClick={() => setOpen(page * PAGE + i)} className="min-h-24 justify-start">
              <span className="text-5xl" aria-hidden>
                {c.emoji}
              </span>
              <span className="font-display text-2xl">{c.name}</span>
            </BigButton>
          ))}
        </div>
        {pages > 1 && (
          <nav className="mt-auto flex items-center justify-between gap-3" aria-label="카드 넘기기">
            <button type="button" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="min-h-14 min-w-28 rounded-full bg-white px-5 text-xl font-bold shadow-sm disabled:opacity-30">
              ◀ 앞
            </button>
            <span className="text-lg text-slate-600">
              {page + 1} / {pages}
            </span>
            <button type="button" onClick={() => setPage((p) => Math.min(pages - 1, p + 1))} disabled={page >= pages - 1} className="min-h-14 min-w-28 rounded-full bg-white px-5 text-xl font-bold shadow-sm disabled:opacity-30">
              다음 ▶
            </button>
          </nav>
        )}
      </div>
    </GameShell>
  );
}
