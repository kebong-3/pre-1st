"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import Pet from "@/components/game/Pet";
import { usePetLook } from "@/components/game/usePetLook";
import { SpeakButton } from "@/components/ui";
import { playBgm } from "@/lib/bgm";
import { castLook, CHARACTERS } from "@/lib/cast";
import { LIFE_BY_ID } from "@/lib/life";
import { errandOf, thanksLines } from "@/lib/errand";
import { canGift, giftButton, giftLines, pickGift } from "@/lib/garden";
import { localDateKey, stageFromXp } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { CHAPTER_BY_ID, CHAPTERS, metPopo, storyPos, type Line } from "@/lib/story";
import { useAppStore } from "@/lib/store";
import { nextTale } from "@/lib/tale";
import { speak, stopSpeaking, toSpeakable } from "@/lib/tts";
import { BUILDING_BY_ID } from "@/lib/village";
import { useStoryUi } from "./storyUi";
import { useVillageUi } from "./playerState";
import { PROLOGUE_ID } from "./Prologue";
import { walkToNpc } from "./StoryWorld";
import { goToBuilding } from "./World";

/* ---------------- 대화창 ---------------- */

/** 이야기 대화: 한 줄씩, 읽어 주고, "다음"을 누르면 넘어간다 */
export function StoryDialog() {
  const talk = useStoryUi((s) => s.talk);
  const close = useStoryUi((s) => s.close);
  const advanceStory = useAppStore((s) => s.advanceStory);
  const giftFruit = useAppStore((s) => s.giftFruit);
  // 이웃에게 줄 수 있는 과일(오늘 아직 안 줬고 바구니에 있을 때)
  const giftable = useAppStore((s) => {
    const id = talk?.gift;
    if (!id || !canGift(s.nature, s.garden, localDateKey(), id)) return null;
    return pickGift(s.nature, s.garden, id);
  });
  const [i, setI] = useState(0);
  const [prevTalk, setPrevTalk] = useState(talk);
  if (talk !== prevTalk) {
    setPrevTalk(talk);
    setI(0);
  }
  const line = talk?.lines[i];

  useEffect(() => {
    if (!line) return;
    playBgm("story");
    const t = setTimeout(() => speak(toSpeakable(stripStage(line.text))), 200);
    return () => clearTimeout(t);
  }, [line]);

  if (!talk || !line) return null;
  const last = i >= talk.lines.length - 1;
  const next = () => {
    playSfx("pop");
    if (!last) {
      setI(i + 1);
      return;
    }
    stopSpeaking();
    if (talk.key) advanceStory(talk.key);
    close();
  };
  const gift = () => {
    if (!talk.gift) return;
    const r = giftFruit(talk.gift);
    if (!r) return;
    playSfx("sparkle");
    stopSpeaking();
    // 오늘의 부탁이 이 이웃에게 과일 갖다 주기였다면 고맙다는 말까지
    const st = useAppStore.getState();
    const e = errandOf(localDateKey(), metPopo(st.chapterDone));
    const errandDone = e.who === talk.gift && e.want.kind === "fruit" && st.finishErrand();
    const lines = giftLines(talk.gift, r.fruit, r.favorite);
    useStoryUi.getState().open({ lines: errandDone ? [lines[0], ...thanksLines(e, 2)] : lines });
  };
  const giftBtn = last && giftable ? giftButton(giftable) : null;
  const go = last ? talk.go : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/25 p-3 pb-[calc(14px+env(safe-area-inset-bottom))]">
      <motion.div
        key={i}
        initial={{ y: 24, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 26 }}
        className="glass-strong w-full max-w-md rounded-[30px] p-4 shadow-2xl"
        role="dialog"
        aria-label="이야기"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <Speaker who={line.who} />
          <div className="min-w-0 flex-1">
            <p className="font-display text-base text-violet-600">{nameOf(line.who)}</p>
            <p className="font-display text-xl leading-snug text-slate-700">{line.text}</p>
          </div>
          <SpeakButton text={stripStage(line.text)} />
        </div>
        {giftBtn && (
          <button
            type="button"
            onClick={gift}
            className="chunky font-display mt-3 flex min-h-16 w-full items-center justify-center gap-2 rounded-3xl bg-gradient-to-b from-amber-200 to-amber-300 px-5 text-2xl text-amber-900 [--chunky:#e8a33d]"
          >
            <span aria-hidden>🎁</span>
            <span aria-hidden className="text-3xl">
              {giftBtn.emoji}
            </span>
            {giftBtn.label}
          </button>
        )}
        {go && (
          <Link
            href={go.href}
            onClick={() => {
              playSfx("sparkle");
              stopSpeaking();
              close();
            }}
            className="chunky btn-shine font-display mt-3 flex min-h-16 w-full items-center justify-center gap-2 rounded-3xl bg-gradient-to-b from-orange-300 to-orange-500 px-5 text-2xl text-white [--chunky:#d9480f]"
          >
            {go.label}
          </Link>
        )}
        <div className="mt-3 flex items-center gap-2">
          <div className="flex flex-1 gap-1" aria-hidden>
            {talk.lines.map((_, k) => (
              <span key={k} className={`h-2 flex-1 rounded-full ${k <= i ? "bg-violet-400" : "bg-slate-200"}`} />
            ))}
          </div>
          <button type="button" onClick={next} className="chunky btn-shine font-display min-h-16 min-w-36 rounded-3xl bg-gradient-to-b from-violet-400 to-violet-600 px-6 text-2xl text-white [--chunky:#5f3dc4]" autoFocus>
            {last ? (go ? "나중에" : "좋아! 👍") : "다음 ▶"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function stripStage(t: string) {
  return t.replace(/\([^)]*\)\s*/g, "").trim() || t;
}

function nameOf(who: Line["who"]) {
  if (who === "note") return "당근 쪽지";
  if (who === "pet") return useAppStore.getState().pet?.name ?? "나";
  return CHARACTERS[who].name;
}

function Speaker({ who }: { who: Line["who"] }) {
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const look = usePetLook();
  if (who === "note") {
    return <span className="grid size-20 shrink-0 place-items-center rounded-3xl bg-orange-100 text-5xl">🥕</span>;
  }
  if (who === "pet") {
    return pet ? <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} look={look} size={80} mood="cheer" /> : null;
  }
  const c = CHARACTERS[who];
  return <Pet color={c.color} species={c.species} stage={3} look={castLook(who, localDateKey())} size={80} mood="happy" />;
}

/* ---------------- 지금 할 일 ---------------- */

const DONE_TEXT = "🌸 새싹 종이 울렸어! 1학년 준비 완료! 수첩에서 다시 해 볼 수 있어.";

/** 화면 위: 장 제목·지금 할 일·새싹 잎. "길 안내"를 누르면 그곳으로 걸어간다 */
export function QuestTracker() {
  const chapterDone = useAppStore((s) => s.chapterDone);
  const storyStep = useAppStore((s) => s.storyStep);
  const pos = useMemo(() => storyPos(chapterDone, storyStep), [chapterDone, storyStep]);
  const [open, setOpen] = useState(false);
  const taleDone = useAppStore((st) => st.taleDone);
  const s = pos.step;

  // 1부를 다 했으면 2부 다음 장으로(이 장을 여는 이웃에게 데려다준다)
  const tale = !pos.chapter || !s ? nextTale(taleDone) : null;
  if (tale) {
    const hint = `${CHARACTERS[tale.host].name}에게 가 보자! 2부 ${tale.no}장 「${tale.title}」`;
    return (
      <div className="mx-auto mt-2 flex max-w-md items-center gap-2 px-3">
        <div className="glass flex min-w-0 flex-1 items-center gap-2 rounded-[24px] p-1.5 shadow">
          <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-orange-100 text-3xl">
            {tale.emoji}
          </span>
          <p className="font-display line-clamp-2 min-w-0 flex-1 text-base leading-snug text-slate-700">{hint}</p>
          <SpeakButton text={hint} />
          <button
            type="button"
            onClick={() => {
              playSfx("tick");
              useVillageUi.getState().markWalked();
              walkToNpc(tale.host, "home");
            }}
            className="chunky btn-shine font-display min-h-14 shrink-0 rounded-2xl bg-gradient-to-b from-lime-300 to-emerald-500 px-3 text-lg text-white [--chunky:#2b8a3e]"
          >
            가기 ▶
          </button>
        </div>
      </div>
    );
  }
  if (!pos.chapter || !s) {
    return (
      <div className="mx-auto mt-2 flex max-w-md items-center gap-2 px-3">
        <p className="glass font-display flex-1 rounded-3xl px-4 py-2 text-lg text-slate-700 shadow">{DONE_TEXT}</p>
        <SpeakButton text={DONE_TEXT} />
      </div>
    );
  }
  const go = () => {
    playSfx("tick");
    useVillageUi.getState().markWalked();
    if (s.type === "talk") walkToNpc(s.npc, s.at);
    else goToBuilding(BUILDING_BY_ID.get(s.type === "visit" ? s.building : s.at)!);
  };
  const icon = s.type === "talk" ? "💬" : s.type === "play" ? (LIFE_BY_ID.get(s.game)?.emoji ?? "⭐") : "🚶";

  return (
    <div className="mx-auto mt-2 max-w-md px-3">
      <div className="glass rounded-[24px] p-1.5 shadow">
        {/* 한 줄: [장·아이콘(누르면 펼침)] 할 일 🔊 가기 — 마을을 가리지 않게 작게 */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={`${pos.chapter.no}장 ${pos.chapter.title}, 새싹 잎 ${pos.leaves}장`}
            className="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-amber-100 text-3xl"
          >
            <span aria-hidden>{icon}</span>
            <span className="font-display absolute -top-1 -left-1 rounded-full bg-violet-600 px-1.5 text-xs text-white" aria-hidden>
              {pos.chapter.no}장
            </span>
          </button>
          <p className="font-display line-clamp-2 min-w-0 flex-1 text-base leading-snug text-slate-700">{s.hint}</p>
          <SpeakButton text={s.hint} />
          <button type="button" onClick={go} className="chunky btn-shine font-display min-h-14 shrink-0 rounded-2xl bg-gradient-to-b from-lime-300 to-emerald-500 px-3 text-lg text-white [--chunky:#2b8a3e]">
            가기 ▶
          </button>
        </div>
        {open && (
          <div className="mt-1 flex items-center gap-2 px-2 pb-1">
            <span className="font-display min-w-0 flex-1 text-base leading-tight text-slate-700">
              {pos.chapter.no}장 · {pos.chapter.title}
            </span>
            <Leaves n={pos.leaves} />
          </div>
        )}
      </div>
    </div>
  );
}

function Leaves({ n }: { n: number }) {
  return (
    <span className="flex shrink-0 items-center gap-0.5" role="img" aria-label={`새싹 잎 8장 중 ${n}장`}>
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} className={`text-sm ${i < n ? "" : "opacity-25 grayscale"}`} aria-hidden>
          🌱
        </span>
      ))}
    </span>
  );
}

/* ---------------- 장 끝 축하 ---------------- */

export function ChapterReward() {
  const id = useAppStore((s) => s.pendingReward);
  const clear = useAppStore((s) => s.clearReward);
  const chapterDone = useAppStore((s) => s.chapterDone);
  const reduce = useReducedMotion();
  const ch = id ? CHAPTER_BY_ID.get(id) : undefined;
  const [page, setPage] = useState(0);
  const spoke = useRef<string | null>(null);
  const finale = ch?.no === 8;
  const pages = useMemo(() => {
    if (!ch) return [];
    const base = [
      { icon: ch.stamp.icon, title: `${ch.no}장 끝! 「${ch.stamp.label}」 쾅!`, text: `새싹 종에 잎이 돋았어! 이제 잎 ${chapterDone.length}장이야.` },
      { icon: "🏡", title: "마을이 바뀌었어!", text: ch.change },
      { icon: "💌", title: "포포의 편지", text: ch.letter },
    ];
    if (finale) {
      base.push(
        { icon: "🔔", title: "땡그랑! 땡그랑!", text: "새싹 종이 울렸어! 마을 친구들이 모두 운동장에 모였어." },
        { icon: "🌸", title: "입학식", text: "보리 선생님: 새싹 초등학교 1학년이 된 걸 축하해요! 포포: 같이 가자!" },
      );
    }
    return base;
  }, [ch, chapterDone.length, finale]);

  const cur = pages[page];
  useEffect(() => {
    if (!cur) return;
    const k = `${id}-${page}`;
    if (spoke.current === k) return;
    spoke.current = k;
    playSfx(page === 0 ? "sparkle" : "chime");
    playBgm("celebrate");
    const t = setTimeout(() => speak(toSpeakable(`${cur.title} ${cur.text}`)), 300);
    return () => clearTimeout(t);
  }, [cur, id, page]);

  if (!ch || !cur) return null;
  const last = page >= pages.length - 1;
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-gradient-to-b from-amber-100/90 to-pink-100/90 p-5">
      {!reduce && <Petals many={finale && page >= 3} />}
      <AnimatePresence mode="wait">
        <motion.div
          key={page}
          initial={{ scale: 0.6, opacity: 0, rotate: -6 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 16 }}
          className="relative w-full max-w-sm rounded-[34px] bg-white p-6 text-center shadow-2xl"
          role="dialog"
          aria-label={cur.title}
        >
          <div className="mx-auto grid size-28 place-items-center rounded-full border-8 border-amber-300 bg-amber-50 text-7xl shadow-inner">{cur.icon}</div>
          <h2 className="font-display mt-4 text-3xl leading-tight text-slate-700">{cur.title}</h2>
          <p className="font-display mt-3 text-xl leading-snug text-slate-600">{cur.text}</p>
          <div className="mt-3 flex justify-center">
            <SpeakButton text={`${cur.title} ${cur.text}`} />
          </div>
          <button
            type="button"
            onClick={() => {
              if (last) {
                stopSpeaking();
                setPage(0);
                clear();
              } else setPage(page + 1);
            }}
            className="chunky btn-shine font-display mt-4 min-h-16 w-full rounded-3xl bg-gradient-to-b from-amber-300 to-orange-400 text-2xl text-white [--chunky:#d9771c]"
          >
            {last ? (finale ? "1학년, 출발! 🎒" : "다음 이야기로 ▶") : "다음 ▶"}
          </button>
          {last && (
            <Link href="/notebook" onClick={() => clear()} className="font-display mt-2 flex min-h-14 items-center justify-center rounded-2xl text-lg text-violet-600">
              📒 탐험 수첩 보기
            </Link>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Petals({ many }: { many: boolean }) {
  const items = useMemo(() => Array.from({ length: many ? 30 : 12 }, (_, i) => ({ x: (i * 37) % 100, d: 4 + ((i * 13) % 5), delay: (i * 0.37) % 4, e: many ? "🌸" : ["⭐", "🌱", "✨"][i % 3] })), [many]);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {items.map((p, i) => (
        <motion.span key={i} className="absolute -top-10 text-3xl" style={{ left: `${p.x}%` }} animate={{ y: ["0vh", "110vh"], rotate: [0, 360] }} transition={{ duration: p.d, delay: p.delay, repeat: Infinity, ease: "linear" }}>
          {p.e}
        </motion.span>
      ))}
    </div>
  );
}

/** 처음 들어온 아이에게: 땡글이가 먼저 말을 건다(1장 첫 목표, 한 번만) */
export function useStoryAutoStart() {
  const chapterDone = useAppStore((s) => s.chapterDone);
  const storyStep = useAppStore((s) => s.storyStep);
  const seen = useAppStore((s) => s.storySeen);
  const markSeen = useAppStore((s) => s.markStorySeen);
  useEffect(() => {
    // 스노볼 프롤로그를 본 다음에 말을 건다
    if (chapterDone.length || storyStep || seen.includes("opening") || !seen.includes(PROLOGUE_ID)) return;
    const t = setTimeout(() => {
      markSeen("opening");
      useStoryUi.getState().open({
        lines: [
          { who: "kkokkal", text: "포항항! 새 친구다! 나는 꼬깔이야. 스노볼 마을에 온 걸 환영해!" },
          { who: "ttaeng", text: "땡… 땡… 여기야, 여기! 학교 지붕 위!" },
          { who: "ttaeng", text: "학교 앞으로 와 줄래? 위의 초록 '가기' 버튼을 눌러 봐!" },
        ],
      });
    }, 1200);
    return () => clearTimeout(t);
  }, [chapterDone.length, storyStep, seen, markSeen]);
}

export const ALL_CHAPTERS = CHAPTERS;
