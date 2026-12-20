"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import GameShell from "@/components/game/GameShell";
import { playSfx } from "@/lib/sfx";
import Pet from "@/components/game/Pet";
import { BigButton, Speakable } from "@/components/ui";
import { storybooks } from "@/lib/content";
import { PLACE_META } from "@/lib/day";
import { FACE_TO_MOOD } from "@/lib/emotion";
import { stageFromXp, XP } from "@/lib/pet";
import { stopSpeaking } from "@/lib/tts";
import { useAppStore, useHydrated } from "@/lib/store";
import type { Storybook } from "@/lib/schema";

/** 한 화면에 책 3권까지 */
const PER = 3;
const SHELVES = Math.ceil(storybooks.length / PER);

/** 그림책: 쪽마다 🔊, ◀▶ 버튼·키보드 화살표·옆으로 밀기로 넘긴다 */
export default function BookClient() {
  const hydrated = useHydrated();
  const booksRead = useAppStore((s) => s.booksRead);
  const [bookId, setBookId] = useState<string | null>(null);
  const [shelf, setShelf] = useState(0);

  useLayoutEffect(
    () => () => {
      stopSpeaking();
      setBookId(null);
    },
    [],
  );

  if (!hydrated) {
    return (
      <GameShell>
        <div className="font-display flex flex-1 items-center justify-center text-2xl text-slate-600">준비하고 있어요…</div>
      </GameShell>
    );
  }

  const book = storybooks.find((b) => b.id === bookId);
  if (book) return <Reader key={book.id} book={book} onClose={() => setBookId(null)} />;

  return (
    <GameShell>
      <div className="flex flex-1 flex-col gap-4">
        <Speakable as="h1" text="📖 그림책" speakText="그림책. 어떤 책을 읽어 볼까?" className="font-display text-3xl text-slate-700" />
        <div className="flex flex-col gap-3" role="group" aria-label="그림책 고르기">
          {storybooks.slice(shelf * PER, shelf * PER + PER).map((b) => (
            <BigButton key={b.id} onClick={() => setBookId(b.id)} className="min-h-24 justify-between">
              <span className="flex items-center gap-3">
                <span className="text-4xl" aria-hidden>
                  {b.cover ?? PLACE_META[b.pages[0].place].emoji}
                </span>
                <span className="font-display text-2xl">{b.title}</span>
              </span>
              <span className="text-lg text-slate-500">{booksRead.includes(b.id) ? "✅ 읽었어" : `${b.pages.length}쪽`}</span>
            </BigButton>
          ))}
        </div>
        {SHELVES > 1 && (
          <nav className="mt-auto flex items-center justify-between gap-3" aria-label="책장 넘기기">
            <button
              type="button"
              onClick={() => setShelf((p) => Math.max(0, p - 1))}
              disabled={shelf === 0}
              className="min-h-14 min-w-28 rounded-full bg-white px-5 text-xl font-bold shadow-sm disabled:opacity-30"
            >
              ◀ 앞
            </button>
            <span className="text-lg text-gray-600">
              {shelf + 1} / {SHELVES}
            </span>
            <button
              type="button"
              onClick={() => setShelf((p) => Math.min(SHELVES - 1, p + 1))}
              disabled={shelf >= SHELVES - 1}
              className="min-h-14 min-w-28 rounded-full bg-white px-5 text-xl font-bold shadow-sm disabled:opacity-30"
            >
              다음 ▶
            </button>
          </nav>
        )}
      </div>
    </GameShell>
  );
}

function Reader({ book, onClose }: { book: Storybook; onClose: () => void }) {
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const finishBook = useAppStore((s) => s.finishBook);
  const [page, setPage] = useState(0);
  const [dir, setDir] = useState(1);
  const [done, setDone] = useState(false);
  const swipe = useRef<{ x: number; id: number } | null>(null);
  const last = book.pages.length - 1;

  const pageRef = useRef(0);
  const turn = (d: number) => {
    const n = Math.min(last, Math.max(0, pageRef.current + d));
    if (n === pageRef.current) return;
    pageRef.current = n;
    stopSpeaking();
    playSfx("page");
    setDir(d);
    setPage(n);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") turn(1);
      else if (e.key === "ArrowLeft") turn(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // turn은 setPage 함수형 업데이트만 쓰므로 한 번만 등록
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (done) {
    return (
      <GameShell>
        <div className="flex flex-1 flex-col items-center gap-5 text-center">
          <Speakable as="h1" text={`「${book.title}」 끝까지 읽었어!`} className="font-display text-3xl text-slate-700" />
          {pet && <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} mood="cheer" size={160} />}
          <p className="font-display rounded-full bg-emerald-100 px-4 py-1 text-xl text-emerald-700">🌱 처음 읽으면 +{XP.book} 성장</p>
          <div className="mt-auto flex w-full flex-col gap-3">
            <BigButton
              color="bg-amber-300"
              className="justify-center"
              onClick={() => {
                setDone(false);
                pageRef.current = 0;
                setPage(0);
              }}
            >
              처음부터 다시 읽기
            </BigButton>
            <BigButton className="justify-center" onClick={onClose}>
              다른 책 보기
            </BigButton>
          </div>
        </div>
      </GameShell>
    );
  }

  const p = book.pages[page];
  const meta = PLACE_META[p.place];
  return (
    <GameShell focus>
      <div className="flex flex-1 flex-col gap-3">
        <div className="font-display flex items-center justify-between text-lg text-slate-600">
          <span className="rounded-full bg-white/80 px-3">📖 {book.title}</span>
          <span className="rounded-full bg-white/80 px-3" role="img" aria-label={`${book.pages.length}쪽 중 ${page + 1}쪽`}>
            {page + 1} / {book.pages.length}
          </span>
        </div>
        <div
          className="relative touch-pan-y select-none"
          onPointerDown={(e) => {
            swipe.current = { x: e.clientX, id: e.pointerId };
          }}
          onPointerUp={(e) => {
            const s = swipe.current;
            swipe.current = null;
            if (!s || s.id !== e.pointerId) return;
            const dx = e.clientX - s.x;
            if (Math.abs(dx) > 60) turn(dx < 0 ? 1 : -1);
          }}
          onPointerCancel={() => {
            swipe.current = null;
          }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.article
              key={page}
              initial={{ opacity: 0, x: 60 * dir }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -60 * dir }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-3"
            >
              <div className={`relative flex h-52 items-end justify-center overflow-hidden rounded-[28px] bg-gradient-to-br ${meta.from} ${meta.to} shadow-[0_8px_24px_rgba(40,30,90,.15)]`}>
                <span className="absolute top-3 left-4 text-3xl tracking-widest" aria-hidden>
                  {meta.deco}
                </span>
                <span className="font-display absolute top-3 right-4 rounded-full bg-white/80 px-3 text-base text-slate-600">{meta.label}</span>
                {pet && <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} mood={FACE_TO_MOOD[p.face]} size={150} animate={false} />}
              </div>
              <div className="glass rounded-[28px] p-4">
                <Speakable text={p.text} className="font-display text-2xl leading-relaxed text-slate-700" />
              </div>
            </motion.article>
          </AnimatePresence>
        </div>
        <nav className="mt-auto flex items-center gap-3" aria-label="쪽 넘기기">
          <button type="button" onClick={() => turn(-1)} disabled={page === 0} aria-label="앞 쪽" className="chunky font-display min-h-16 flex-1 rounded-3xl bg-white text-2xl [--chunky:#e2e8f0] disabled:opacity-30">
            ◀
          </button>
          {page < last ? (
            <button type="button" onClick={() => turn(1)} aria-label="다음 쪽" className="chunky font-display min-h-16 flex-[2] rounded-3xl bg-amber-300 text-2xl [--chunky:#d9a21c]">
              다음 ▶
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                finishBook(book.id);
                setDone(true);
              }}
              className="chunky font-display min-h-16 flex-[2] rounded-3xl bg-emerald-300 text-2xl [--chunky:#2f9e6a]"
            >
              다 읽었어! ✨
            </button>
          )}
        </nav>
      </div>
    </GameShell>
  );
}
