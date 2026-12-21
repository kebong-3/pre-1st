"use client";

/**
 * 엔딩: 입학식(마지막 장)을 마치면 열리는 크레딧.
 * 한 장씩 넘어가는 큰 카드(주인공 → 함께한 친구들 → 1·2·3부에 해낸 일 → 입학 꼬깔 쓴 꼬깔이와 "1학년, 시작!").
 * 5초마다 저절로 넘어가고(움직임 줄이기면 손으로만), 언제든 "다음"으로 넘기거나 처음부터 다시 볼 수 있다.
 */

import { eun } from "@/lib/josa";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import GameShell from "@/components/game/GameShell";
import Pet from "@/components/game/Pet";
import { FairyFigure } from "@/components/game/FairyBook";
import { usePetLook } from "@/components/game/usePetLook";
import { BigButton, Card, SpeakButton } from "@/components/ui";
import { castLook, CHARACTERS, type CastId } from "@/lib/cast";
import { FAIRIES, fairyFound } from "@/lib/fairy";
import { stageFromXp } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore, useHydrated } from "@/lib/store";
import { CHAPTERS } from "@/lib/story";
import { FINALE_ID, PART_TITLE, TALE } from "@/lib/tale";
import { stopSpeaking } from "@/lib/tts";
import Mongle from "./Mongle";

const FRIENDS: CastId[] = ["ttaeng", "bori", "popo", "tori", "nuri", "nabi", "kkokkal", "hotteok", "bangah"];
const AUTO_MS = 5000;
/** 엔딩에선 모두 입학 꼬깔 차림(날짜에 따른 모자 바꿈 없음, 미리 그리기에서도 같은 값) */
const GRAD_DAY = "2027-03-02";

type Slide = { key: string; speak: string; body: ReactNode };

export default function EndingClient() {
  const hydrated = useHydrated();
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const chapterDone = useAppStore((s) => s.chapterDone);
  const taleDone = useAppStore((s) => s.taleDone);
  const look = usePetLook();
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const name = pet?.name ?? "나";

  const part1 = CHAPTERS.filter((c) => chapterDone.includes(c.id));
  const part2 = TALE.filter((c) => c.part === 2 && taleDone.includes(c.id));
  const part3 = TALE.filter((c) => c.part === 3 && taleDone.includes(c.id));
  const lifeDone = useAppStore((s) => s.lifeDone);
  const daysDone = useAppStore((s) => s.daysDone);
  const fairies = FAIRIES.filter((f) => fairyFound(f, { lifeDone, daysDone, taleDone }));
  const me = pet ? <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} look={look} size={150} mood="cheer" /> : <span className="text-8xl">🐾</span>;
  const slides: Slide[] = [
    {
      key: "title",
      speak: "내일은 1학년. 이야기 끝, 그리고 시작!",
      body: (
        <>
          <p className="font-display text-2xl text-violet-600">🎬 내일은 1학년</p>
          <h1 className="font-display text-4xl leading-tight text-slate-700">이야기 끝,<br />그리고 시작!</h1>
          <span className="text-7xl" aria-hidden>🚂✨</span>
        </>
      ),
    },
    {
      key: "hero",
      speak: `주인공, ${name}. 겨울 내내 씩씩하게 연습했어요.`,
      body: (
        <>
          <p className="font-display text-xl text-violet-600">주인공</p>
          {me}
          <h2 className="font-display text-4xl text-slate-700">{name}</h2>
          <p className="text-xl text-slate-600">겨울 내내 씩씩하게 연습했어요</p>
        </>
      ),
    },
    {
      key: "friends",
      speak: `함께한 친구들. ${FRIENDS.map((id) => CHARACTERS[id].name).join(", ")}, 그리고 몽글이.`,
      body: (
        <>
          <h2 className="font-display text-3xl text-slate-700">함께한 친구들</h2>
          <ul className="grid grid-cols-5 gap-x-1 gap-y-2">
            {FRIENDS.map((id) => {
              const c = CHARACTERS[id];
              return (
                <li key={id} className="flex flex-col items-center">
                  <Pet color={c.color} species={c.species} stage={3} look={castLook(id, GRAD_DAY, true)} size={60} mood="happy" />
                  <span className="text-sm font-bold text-slate-700">{c.name.replace(" 선생님", " 쌤").replace(" 할머니", " 할미")}</span>
                </li>
              );
            })}
            <li className="flex flex-col items-center">
              <Mongle calm={3} size={60} />
              <span className="text-sm font-bold text-slate-700">몽글이</span>
            </li>
          </ul>
        </>
      ),
    },
    stampSlide("p1", "1부 「잠든 새싹 종」", part1.map((c) => ({ id: c.id, icon: c.stamp.icon, title: c.title }))),
    stampSlide("p2", `2부 「${PART_TITLE[2]}」`, part2.map((c) => ({ id: c.id, icon: c.stamp.icon, title: c.title }))),
    stampSlide("p3", `3부 「${PART_TITLE[3]}」`, part3.map((c) => ({ id: c.id, icon: c.stamp.icon, title: c.title }))),
    {
      key: "fairies",
      speak: fairies.length ? `함께한 새싹 요정 ${fairies.length}명. ${fairies.map((f) => f.name).join(", ")}.` : "새싹 요정들은 1학년이 되어서도 기다리고 있어.",
      body: (
        <>
          <h2 className="font-display text-3xl text-slate-700">🧚 새싹 요정 {fairies.length}명</h2>
          {fairies.length ? (
            <ul className="grid grid-cols-4 gap-1">
              {fairies.map((f) => (
                <li key={f.id} className="flex flex-col items-center">
                  <FairyFigure f={f} found size={60} />
                  <span className="text-sm font-bold text-slate-700">{f.name}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xl text-slate-600">새싹 요정들은 1학년이 되어서도 기다리고 있어!</p>
          )}
        </>
      ),
    },
    {
      key: "start",
      speak: `오늘부터 ${eun(name)} 씩씩한 1학년! 학교에서 만나!`,
      body: (
        <>
          <div className="flex items-end justify-center gap-1">
            <Pet color={CHARACTERS.kkokkal.color} species={CHARACTERS.kkokkal.species} stage={3} look={castLook("kkokkal", GRAD_DAY, true)} size={120} mood="happy" />
            {me}
          </div>
          <h2 className="font-display text-4xl leading-tight text-slate-700">🎓 씩씩한 1학년,<br />시작!</h2>
          <p className="text-xl text-slate-600">학교에서 만나!</p>
        </>
      ),
    },
  ];
  const last = i >= slides.length - 1;

  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => {
    if (!hydrated || reduce || paused || last) return;
    const t = setTimeout(() => setI((v) => v + 1), AUTO_MS);
    return () => clearTimeout(t);
  }, [i, hydrated, reduce, paused, last]);

  if (!hydrated) return <GameShell hud={false}>{null}</GameShell>;
  if (!taleDone.includes(FINALE_ID)) {
    return (
      <GameShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <span className="text-8xl" aria-hidden>🚂</span>
          <Card className="w-full max-w-sm">
            <p className="font-display text-2xl leading-snug text-slate-700">입학식 이야기까지 마치면 엔딩이 열려. 마을에서 기다려 줘!</p>
            <div className="mt-3 flex justify-center">
              <SpeakButton text="입학식 이야기까지 마치면 엔딩이 열려. 마을에서 기다려 줘!" />
            </div>
          </Card>
          <BigButton href="/" className="w-full max-w-sm">
            🏡 마을로
          </BigButton>
        </div>
      </GameShell>
    );
  }

  const go = (n: number, auto = false) => {
    stopSpeaking();
    playSfx(n >= slides.length - 1 ? "song" : "tick");
    setPaused(!auto);
    setI(Math.max(0, Math.min(slides.length - 1, n)));
  };
  const s = slides[i];
  return (
    <GameShell hud={false} scene="sunset">
      <div className="flex flex-1 flex-col gap-4">
        <div className="flex gap-1" role="img" aria-label={`${slides.length}장 중 ${i + 1}번째`}>
          {slides.map((sl, k) => (
            <span key={sl.key} className={`h-2 flex-1 rounded-full ${k <= i ? "bg-amber-400" : "bg-white/70"}`} />
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.section
            key={s.key}
            aria-live="polite"
            className="glass flex flex-1 flex-col items-center justify-center gap-4 rounded-[36px] p-5 text-center shadow-xl"
            initial={reduce ? false : { opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: -40 }}
            transition={{ duration: 0.45 }}
          >
            {s.body}
            <SpeakButton text={s.speak} />
          </motion.section>
        </AnimatePresence>
        {last ? (
          <div className="flex flex-col gap-3">
            <BigButton color="bg-gradient-to-b from-amber-300 to-orange-400 text-white" onClick={() => go(0, true)}>
              🔁 처음부터 다시 보기
            </BigButton>
            <div className="grid grid-cols-2 gap-3">
              <BigButton href="/">🏡 마을로</BigButton>
              <BigButton href="/notebook">📒 수첩</BigButton>
            </div>
          </div>
        ) : (
          <BigButton color="bg-gradient-to-b from-violet-400 to-violet-600 text-white" onClick={() => go(i + 1)}>
            다음 ▶
          </BigButton>
        )}
      </div>
    </GameShell>
  );
}

function stampSlide(key: string, title: string, items: { id: string; icon: string; title: string }[]): Slide {
  return {
    key,
    speak: `${title}. ${items.map((it) => it.title).join(", ")}.`,
    body: (
      <>
        <h2 className="font-display text-2xl leading-snug text-slate-700">{title}</h2>
        <ul className="grid w-full grid-cols-1 gap-2 text-left">
          {items.map((it) => (
            <li key={it.id} className="flex items-center gap-3 rounded-2xl bg-white/80 px-3 py-1.5">
              <span className="text-3xl" aria-hidden>
                {it.icon}
              </span>
              <span className="font-display text-lg text-slate-700">{it.title}</span>
            </li>
          ))}
          {!items.length && <li className="text-lg text-slate-600">이 이야기는 다음에 또 만나!</li>}
        </ul>
      </>
    ),
  };
}
