"use client";

/**
 * 2부 이야기 화면: 지금 퀘스트 단계가 "장면"이면 그 장면을, 다 한 장이면 모든 장면을 다시 보기로.
 * 장면 = 대화(큰 그림·이름·읽어 주기) · 놀이(MiniGamePlayer) · 고르기(3개까지, 다른 걸 고르면 다정한 설명 뒤 다시).
 * 장면이 끝나면 다음 퀘스트(마을에서 할 일)를 알려 주거나, 장이 끝났으면 도장.
 */

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import GameShell from "@/components/game/GameShell";
import Pet from "@/components/game/Pet";
import { usePetLook } from "@/components/game/usePetLook";
import MiniGamePlayer from "@/components/minigame/MiniGamePlayer";
import { useSchoolHat, useTalePos } from "@/components/village/taleState";
import { BigButton, Card, SpeakButton, Speakable } from "@/components/ui";
import { castLook, CHARACTERS } from "@/lib/cast";
import { minigameById } from "@/lib/content";
import { localDateKey, stageFromXp } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore, useHydrated } from "@/lib/store";
import { chapterLabel, FINALE_ID, PART_TITLE, stepIcon, TALE_BY_ID, taleBeats, type SceneWho, type TaleBeat, type TaleOption } from "@/lib/tale";
import Mongle from "./Mongle";
import { speak, stopSpeaking } from "@/lib/tts";

type Plan = { mode: "quest"; index: number; beats: TaleBeat[] } | { mode: "replay"; beats: TaleBeat[] };
type View = { screen: "intro" } | { screen: "beat"; plan: Plan; i: number } | { screen: "done"; first: boolean } | { screen: "next"; icon: string; hint: string };

/** 무대 지시(괄호)는 읽지 않는다 */
const spoken = (t: string) => t.replace(/\([^)]*\)\s*/g, "").trim() || t;

export default function TaleClient({ id }: { id: string }) {
  const chapter = TALE_BY_ID.get(id);
  const [view, setView] = useState<View>({ screen: "intro" });
  const advanceTale = useAppStore((s) => s.advanceTale);
  const taleDone = useAppStore((s) => s.taleDone);
  const tp = useTalePos();
  const hydrated = useHydrated();
  useEffect(() => () => stopSpeaking(), []);
  if (!chapter) return null;
  if (!hydrated) return <GameShell>{null}</GameShell>;

  const done = taleDone.includes(chapter.id);
  const current = tp?.chapter.id === chapter.id ? tp : null;
  const sceneNow = current?.step.kind === "scene";

  const start = () => {
    playSfx("tick");
    if (current && current.step.kind === "scene") setView({ screen: "beat", plan: { mode: "quest", index: current.index, beats: current.step.beats }, i: 0 });
    else if (done) setView({ screen: "beat", plan: { mode: "replay", beats: taleBeats(chapter) }, i: 0 });
  };

  const next = (plan: Plan, i: number) => {
    stopSpeaking();
    if (i + 1 < plan.beats.length) {
      setView({ screen: "beat", plan, i: i + 1 });
      return;
    }
    if (plan.mode === "replay") {
      setView({ screen: "done", first: false });
      return;
    }
    const r = advanceTale(chapter.id, plan.index);
    if (r === "next") {
      const s = chapter.steps[plan.index + 1];
      playSfx("chime");
      setView({ screen: "next", icon: stepIcon(s), hint: s.hint });
      return;
    }
    playSfx("song");
    setView({ screen: "done", first: r === "done" });
  };

  if (view.screen === "intro") {
    const intro = `${chapterLabel(chapter)}, ${chapter.title}`;
    const waitText = current ? `지금 할 퀘스트: ${current.step.hint}` : "앞 이야기를 먼저 끝내면 열려. 마을에서 기다려 줘!";
    return (
      <GameShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <motion.span className="text-8xl" aria-hidden initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }}>
            {chapter.emoji}
          </motion.span>
          <p className="font-display text-lg text-violet-600">{chapter.part}부 「{PART_TITLE[chapter.part]}」</p>
          <Speakable as="h1" text={`${chapter.no}장 · ${chapter.title}`} speakText={intro} className="font-display text-3xl text-slate-700" />
          {sceneNow || done ? (
            <BigButton color="bg-gradient-to-b from-amber-300 to-orange-400 text-white" onClick={start} className="w-full max-w-sm">
              {sceneNow ? "시작 ▶" : "다시 보기 ▶"}
            </BigButton>
          ) : (
            <Card className="w-full max-w-sm">
              <Speakable text={waitText} className="font-display text-xl leading-snug text-slate-700" />
            </Card>
          )}
          <BigButton href="/" className="w-full max-w-sm">
            🏡 마을로
          </BigButton>
        </div>
      </GameShell>
    );
  }

  if (view.screen === "next") {
    return (
      <GameShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <motion.div className="grid size-32 place-items-center rounded-[36px] bg-gradient-to-b from-amber-100 to-orange-200 text-7xl shadow-xl ring-4 ring-white" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} aria-hidden>
            {view.icon}
          </motion.div>
          <p className="font-display text-2xl text-orange-600">✨ 새 퀘스트!</p>
          <Card className="w-full max-w-md">
            <Speakable text={view.hint} className="font-display text-2xl leading-snug text-slate-700" />
          </Card>
          <BigButton href="/" color="bg-gradient-to-b from-lime-300 to-emerald-500 text-white" className="w-full max-w-sm">
            🏡 마을로 가서 하기
          </BigButton>
        </div>
      </GameShell>
    );
  }

  if (view.screen === "done") {
    return (
      <GameShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <motion.div className="grid size-36 place-items-center rounded-full bg-gradient-to-b from-amber-200 to-orange-300 text-7xl shadow-xl" initial={{ scale: 2.2, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 12 }} aria-hidden>
            {chapter.stamp.icon}
          </motion.div>
          <Speakable as="h1" text={`${chapter.stamp.label}을 받았어!`} className="font-display text-3xl text-slate-700" />
          <Card className="w-full max-w-md">
            <Speakable text={chapter.change} className="text-xl leading-relaxed text-slate-700" />
          </Card>
          {view.first && <p className="font-display text-lg text-amber-600">⭐ 별 하나와 경험치를 받았어!</p>}
          {chapter.id === FINALE_ID && (
            <BigButton href="/ending" color="bg-gradient-to-b from-amber-300 to-orange-400 text-white" className="w-full max-w-sm">
              🎬 엔딩 보기
            </BigButton>
          )}
          <BigButton href="/" color="bg-gradient-to-b from-lime-300 to-emerald-500 text-white" className="w-full max-w-sm">
            🏡 마을로 돌아가기
          </BigButton>
        </div>
      </GameShell>
    );
  }

  const { plan, i } = view;
  const beat = plan.beats[i];
  const last = i === plan.beats.length - 1;
  const nextLabel = last ? (plan.mode === "quest" && chapter.steps[plan.index + 1] ? "마치기 ▶" : "도장 받기 ▶") : "다음 ▶";
  return (
    <GameShell>
      <div className="flex flex-1 flex-col gap-4">
        <div className="flex gap-1" aria-label={`${plan.beats.length}개 중 ${i + 1}번째`} role="img">
          {plan.beats.map((_, k) => (
            <span key={k} className={`h-2 flex-1 rounded-full ${k <= i ? "bg-amber-400" : "bg-white/70"}`} />
          ))}
        </div>
        <Beat key={i} beat={beat} onNext={() => next(plan, i)} nextLabel={nextLabel} />
      </div>
    </GameShell>
  );
}

function Beat({ beat, onNext, nextLabel }: { beat: TaleBeat; onNext: () => void; nextLabel: string }) {
  if (beat.kind === "mini") {
    const g = minigameById.get(beat.id);
    if (!g) return <BigButton onClick={onNext}>{nextLabel}</BigButton>;
    return <MiniGamePlayer game={g} nextLabel={nextLabel} onNext={onNext} />;
  }
  if (beat.kind === "choose") return <ChooseBeat who={beat.who} calm={beat.calm} prompt={beat.prompt} options={beat.options} onNext={onNext} nextLabel={nextLabel} />;
  return <LineBeat who={beat.who} calm={beat.calm} text={beat.text} onNext={onNext} nextLabel={nextLabel} />;
}

/** 말하는 이의 큰 그림 */
function Portrait({ who, size, mood, calm = 0 }: { who: SceneWho; size: number; mood?: "happy" | "yummy" | "cheer"; calm?: number }) {
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const look = usePetLook();
  const school = useSchoolHat();
  if (who === "mongle") return <Mongle calm={calm} size={size} />;
  if (who === "pet") return pet ? <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} look={look} size={size} mood={mood ?? "cheer"} /> : null;
  const c = CHARACTERS[who];
  return <Pet color={c.color} species={c.species} stage={3} look={castLook(c.id, localDateKey(), school)} size={size} mood={mood ?? (who === "hotteok" ? "yummy" : "happy")} />;
}

function useName(who: SceneWho) {
  const pet = useAppStore((s) => s.pet);
  return who === "pet" ? (pet?.name ?? "나") : who === "mongle" ? "몽글이" : CHARACTERS[who].name;
}

function LineBeat({ who, calm, text, onNext, nextLabel }: { who: SceneWho; calm?: number; text: string; onNext: () => void; nextLabel: string }) {
  const name = useName(who);
  useEffect(() => {
    speak(spoken(text));
  }, [text]);
  return (
    <motion.div className="flex flex-1 flex-col gap-4" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <motion.div className="flex justify-center" initial={{ scale: 0.92 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 12 }}>
        <Portrait who={who} size={170} calm={calm} />
      </motion.div>
      <Card className="bg-white/90">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg text-violet-600">{name}</p>
            <p className="font-display text-2xl leading-snug text-slate-700">{text}</p>
          </div>
          <SpeakButton text={spoken(text)} />
        </div>
      </Card>
      <BigButton color="bg-gradient-to-b from-violet-400 to-violet-600 text-white" onClick={onNext} className="mt-auto">
        {nextLabel}
      </BigButton>
    </motion.div>
  );
}

/** 고르기: 고른 것에 다정한 대답. 추천이 아니면 "다시 골라 볼까?" */
function ChooseBeat({ who, calm, prompt, options, onNext, nextLabel }: { who: SceneWho; calm?: number; prompt: string; options: TaleOption[]; onNext: () => void; nextLabel: string }) {
  const name = useName(who);
  const [picked, setPicked] = useState<TaleOption | null>(null);
  useEffect(() => {
    speak(prompt);
  }, [prompt]);
  const pick = (o: TaleOption) => {
    setPicked(o);
    playSfx(o.ok ? "sparkle" : "pop");
    speak(o.reply);
  };
  return (
    <motion.div className="flex flex-1 flex-col gap-3" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="bg-white/90">
        <div className="flex items-center gap-3">
          <div className="shrink-0">
            <Portrait who={who} size={84} calm={calm} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-base text-violet-600">{name}</p>
            <p className="font-display text-xl leading-snug text-slate-700">{prompt}</p>
          </div>
          <SpeakButton text={prompt} />
        </div>
      </Card>
      <div className="flex flex-col gap-2">
        {options.map((o) => {
          const on = picked === o;
          return (
            <button
              key={o.label}
              type="button"
              onClick={() => pick(o)}
              disabled={picked?.ok}
              aria-pressed={on}
              className={`chunky font-display flex min-h-16 items-center gap-3 rounded-3xl px-4 text-left text-xl text-slate-700 transition ${on ? (o.ok ? "bg-gradient-to-b from-lime-100 to-emerald-200 ring-4 ring-emerald-300" : "bg-amber-50 ring-4 ring-amber-200") : "bg-white"} ${picked?.ok && !on ? "opacity-50" : ""}`}
            >
              <span aria-hidden className="text-3xl">
                {o.emoji}
              </span>
              {o.label}
            </button>
          );
        })}
      </div>
      <AnimatePresence mode="wait">
        {picked && (
          <motion.div key={picked.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status">
            <Card className={picked.ok ? "bg-emerald-50/95" : "bg-amber-50/95"}>
              <div className="flex items-start gap-2">
                <p className="font-display min-w-0 flex-1 text-xl leading-snug text-slate-700">
                  <span aria-hidden>{picked.ok ? "😊 " : "🤔 "}</span>
                  {picked.reply}
                </p>
                <SpeakButton text={picked.reply} />
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
      {picked?.ok ? (
        <BigButton color="bg-gradient-to-b from-violet-400 to-violet-600 text-white" onClick={onNext} className="mt-auto">
          {nextLabel}
        </BigButton>
      ) : picked ? (
        <BigButton onClick={() => setPicked(null)} className="mt-auto">
          다시 해볼까? 🔄
        </BigButton>
      ) : null}
    </motion.div>
  );
}
