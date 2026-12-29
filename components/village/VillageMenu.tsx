"use client";
/**
 * 마을 화면을 넓게: 위에는 작은 펫 배지와 ☰ 메뉴만, 나머지는 메뉴 안에서 한 칸씩 들어간다.
 * 메뉴 한 화면에 고르는 것은 3개까지(아이 UX 규칙).
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import Pet from "@/components/game/Pet";
import { usePetLook } from "@/components/game/usePetLook";
import { SpeakButton } from "@/components/ui";
import { STAGES, stageProgress } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore, useHydrated } from "@/lib/store";
import { TREASURE_TOTAL, TREASURES } from "@/lib/treasure";
import Basket from "./Basket";
import ErrandChip, { useErrandReady } from "./ErrandChip";
import MusicToggle from "./MusicToggle";
import { useCinema } from "./cinema";

type Page = "root" | "book" | "bag";

/** 위쪽 한 줄: [펫 배지] ⭐ 💗 ……… [☰ 메뉴] */
export function VillageTopBar({ onMenu }: { onMenu: () => void }) {
  const hydrated = useHydrated();
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const stars = useAppStore((s) => s.progress.stars);
  const hearts = useAppStore((s) => s.hearts);
  const look = usePetLook();
  const ready = useErrandReady();
  const prog = stageProgress(xp);
  return (
    <div className="mx-auto flex max-w-md items-start gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
      <button
        type="button"
        onClick={onMenu}
        aria-label={hydrated && pet ? `${pet.name}, ${prog.stage + 1}단계. 메뉴 열기` : "메뉴 열기"}
        className="relative grid size-14 shrink-0 place-items-center rounded-full bg-white/85 shadow-md ring-2 ring-white"
      >
        {hydrated && pet ? <Pet color={pet.color} species={pet.species} stage={prog.stage} size={48} animate={false} look={look} /> : <span className="text-2xl">🥚</span>}
        <span className="font-display absolute -bottom-1 -left-1 grid size-6 place-items-center rounded-full border-2 border-white bg-violet-500 text-xs text-white" aria-hidden>
          {hydrated ? prog.stage + 1 : 1}
        </span>
      </button>
      <span className="font-display mt-2.5 flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-base text-slate-700 shadow" role="img" aria-label={`별 ${stars}개, 하트 ${hearts}개`}>
        <span aria-hidden>⭐ {hydrated ? stars : 0}</span>
        <span aria-hidden>💗 {hydrated ? hearts : 0}</span>
      </span>
      <span className="flex-1" />
      <button
        type="button"
        onClick={onMenu}
        aria-label={ready ? "메뉴 열기(알려 줄 소식이 있어)" : "메뉴 열기"}
        className="chunky font-display relative flex h-14 shrink-0 items-center gap-1 rounded-2xl bg-white px-3 text-lg text-slate-700 [--chunky:#e2e8f0]"
      >
        <span aria-hidden className="text-3xl leading-none">☰</span>
        <span aria-hidden>메뉴</span>
        {ready && <span className="absolute -top-1 -right-1 size-5 animate-pulse rounded-full border-2 border-white bg-amber-400" aria-hidden />}
      </button>
    </div>
  );
}

const SAY: Record<Page, string> = {
  root: "무엇을 할까?",
  book: "수첩이랑 도감을 볼 수 있어.",
  bag: "내 가방이야. 찾은 보물과 오늘의 부탁이 있어.",
};

/** 큰 메뉴 단추(링크 또는 다음 칸) */
function Big({ emoji, label, href, onClick, tone = "amber", dot = false }: { emoji: string; label: string; href?: string; onClick?: () => void; tone?: "amber" | "sky" | "lime" | "violet"; dot?: boolean }) {
  const cls = {
    amber: "from-amber-200 to-orange-300 [--chunky:#e8890c]",
    sky: "from-sky-200 to-blue-300 [--chunky:#3b82c4]",
    lime: "from-lime-200 to-emerald-300 [--chunky:#2f9e44]",
    violet: "from-violet-200 to-purple-300 [--chunky:#7048e8]",
  }[tone];
  const inner = (
    <>
      <span className="text-5xl" aria-hidden>
        {emoji}
      </span>
      <span className="font-display text-lg leading-tight text-slate-800">{label}</span>
      {dot && <span className="absolute top-2 right-2 size-4 animate-pulse rounded-full bg-amber-500 ring-2 ring-white" aria-hidden />}
    </>
  );
  const base = `chunky relative flex min-h-32 flex-col items-center justify-center gap-1 rounded-3xl bg-gradient-to-b px-2 ${cls}`;
  if (href)
    return (
      <Link href={href} onClick={() => playSfx("pop")} className={base}>
        {inner}
      </Link>
    );
  return (
    <button
      type="button"
      onClick={() => {
        playSfx("pop");
        onClick?.();
      }}
      className={base}
    >
      {inner}
    </button>
  );
}

function Growth() {
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const prog = stageProgress(xp);
  const stage = STAGES[prog.stage];
  return (
    <div className="flex-1">
      <p className="font-display truncate text-lg leading-tight text-slate-700">{pet ? `${pet.name} · ${stage.title}` : "내일은 1학년"}</p>
      <div className="relative mt-1 h-4 overflow-hidden rounded-full bg-slate-200/80" role="progressbar" aria-label="성장 게이지" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(prog.ratio * 100)}>
        <div className="h-full rounded-full bg-gradient-to-r from-lime-300 via-emerald-400 to-teal-400" style={{ width: `${Math.max(6, prog.ratio * 100)}%` }} />
        <span className="font-display absolute inset-0 grid place-items-center text-[11px] text-slate-700">{prog.remain > 0 ? `다음 모습까지 ${prog.remain}` : "최고 단계!"}</span>
      </div>
    </div>
  );
}

/** 가방 속 숨은 보물(입학 준비물): 찾은 것은 그림, 아직 못 찾은 것은 ❔ */
function TreasureShelf() {
  const found = useAppStore((s) => s.treasures);
  const n = TREASURES.filter((t) => found.includes(t.id)).length;
  const label = `숨은 보물 ${n}개 찾았어. 모두 ${TREASURE_TOTAL}개. ${TREASURES.filter((t) => found.includes(t.id))
    .map((t) => t.name)
    .join(", ")}`;
  return (
    <div className="rounded-2xl bg-amber-50/90 px-3 py-2" role="img" aria-label={label}>
      <p className="font-display text-base text-orange-600" aria-hidden>
        🎁 숨은 보물 {n} / {TREASURE_TOTAL} {n < TREASURE_TOTAL ? "· 마을 구석구석 반짝이는 별을 찾아봐!" : "· 다 찾았어!"}
      </p>
      <p className="mt-1 flex flex-wrap gap-1 text-2xl" aria-hidden>
        {TREASURES.map((t) => (
          <span key={t.id} className={found.includes(t.id) ? "" : "opacity-40 grayscale"}>
            {found.includes(t.id) ? t.emoji : "❔"}
          </span>
        ))}
      </p>
    </div>
  );
}

export function VillageMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [page, setPage] = useState<Page>("root");
  const reduce = useReducedMotion();
  const ready = useErrandReady();
  const close = () => {
    setPage("root");
    onClose();
  };
  const back = (
    <button type="button" onClick={() => setPage("root")} className="chunky font-display min-h-14 rounded-2xl bg-white px-5 text-lg text-slate-600 [--chunky:#e2e8f0]">
      ◀ 뒤로
    </button>
  );
  let body: ReactNode;
  if (page === "root")
    body = (
      <div className="grid grid-cols-3 gap-2">
        <Big emoji="🏫" label="학교 탐험" href="/play" tone="sky" />
        <Big emoji="📒" label="수첩·도감" onClick={() => setPage("book")} tone="lime" />
        <Big emoji="🎒" label="내 가방" onClick={() => setPage("bag")} tone="amber" dot={ready} />
      </div>
    );
  else if (page === "book")
    body = (
      <div className="grid grid-cols-3 gap-2">
        <Big emoji="📒" label="탐험 수첩" href="/notebook" tone="lime" />
        <Big emoji="📖" label="도감" href="/collection" tone="violet" />
        <Big emoji="🌳" label="손바닥 나무" href="/tree" tone="amber" />
      </div>
    );
  else
    body = (
      <div className="flex flex-col gap-2">
        <TreasureShelf />
        <div className="flex flex-wrap justify-center gap-2" onClick={close}>
          <Basket />
          <ErrandChip />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Big emoji="🛋️" label="펫 방" href="/room" tone="amber" />
          <Big emoji="🎨" label="꾸미기" href="/closet" tone="violet" />
        </div>
      </div>
    );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-end bg-slate-900/35 p-3 pb-[calc(12px+env(safe-area-inset-bottom))]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            initial={reduce ? { opacity: 0 } : { y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { y: 80, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="glass-strong mx-auto w-full max-w-md rounded-[30px] p-4 shadow-2xl"
            role="dialog"
            aria-label="메뉴"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center gap-2">
              {page === "root" ? <Growth /> : <p className="font-display flex-1 text-xl text-slate-700">{SAY[page]}</p>}
              <SpeakButton text={SAY[page]} />
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={page} initial={reduce ? false : { x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                {body}
              </motion.div>
            </AnimatePresence>
            <div className="mt-3 flex items-center gap-2">
              {page === "root" ? (
                <>
                  <MusicToggle />
                  <button
                    type="button"
                    onClick={() => {
                      playSfx("pop");
                      close();
                      useCinema.getState().start();
                    }}
                    aria-label="마을 둘러보기 다시 보기"
                    className="chunky font-display flex min-h-14 items-center gap-1 rounded-2xl bg-white px-2.5 text-base whitespace-nowrap text-slate-600 [--chunky:#e2e8f0]"
                  >
                    🎬 둘러보기
                  </button>
                  <Link href="/parent" className="font-display flex min-h-14 items-center rounded-2xl px-1.5 text-base whitespace-nowrap text-slate-500 underline underline-offset-4">
                    👪 보호자
                  </Link>
                </>
              ) : (
                back
              )}
              <span className="flex-1" />
              <button type="button" onClick={close} className="chunky font-display min-h-14 rounded-2xl bg-white px-4 text-lg whitespace-nowrap text-slate-600 [--chunky:#e2e8f0]">
                닫기
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
