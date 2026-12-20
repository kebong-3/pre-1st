"use client";

/**
 * 2부 한 장 재생: 시작 → 조각(대화·놀이·고르기)을 차례로 → 도장.
 * 대화는 한 줄씩 큰 그림·이름·읽어 주기. 놀이·고르기는 기존 틀(MiniGamePlayer·ScenarioPlayer)을 그대로 쓴다.
 */

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import GameShell from "@/components/game/GameShell";
import Pet from "@/components/game/Pet";
import { usePetLook } from "@/components/game/usePetLook";
import MiniGamePlayer from "@/components/minigame/MiniGamePlayer";
import ScenarioPlayer from "@/components/play/ScenarioPlayer";
import { BigButton, Card, SpeakButton, Speakable } from "@/components/ui";
import { castLook, CHARACTERS, type CastId } from "@/lib/cast";
import { minigameById, scenarioById } from "@/lib/content";
import { localDateKey, stageFromXp } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { TALE_BY_ID, type TaleBeat } from "@/lib/tale";
import { speak, stopSpeaking } from "@/lib/tts";

type View = { screen: "intro" } | { screen: "beat"; i: number } | { screen: "done"; first: boolean };

/** 무대 지시(괄호)는 읽지 않는다 */
const spoken = (t: string) => t.replace(/\([^)]*\)\s*/g, "").trim() || t;

export default function TaleClient({ id }: { id: string }) {
  const chapter = TALE_BY_ID.get(id);
  const [view, setView] = useState<View>({ screen: "intro" });
  const completeTale = useAppStore((s) => s.completeTale);
  useEffect(() => () => stopSpeaking(), []);
  if (!chapter) return null;
  const beats = chapter.beats;

  const next = (i: number) => {
    stopSpeaking();
    if (i + 1 < beats.length) setView({ screen: "beat", i: i + 1 });
    else {
      const first = completeTale(chapter.id);
      playSfx("song");
      setView({ screen: "done", first });
    }
  };

  if (view.screen === "intro") {
    const intro = `2부 ${chapter.no}장, ${chapter.title}`;
    return (
      <GameShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <motion.span className="text-8xl" aria-hidden initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }}>
            {chapter.emoji}
          </motion.span>
          <p className="font-display text-lg text-violet-600">2부 「배고픈 호떡이와 열두 그릇 떡국」</p>
          <Speakable as="h1" text={`${chapter.no}장 · ${chapter.title}`} speakText={intro} className="font-display text-3xl text-slate-700" />
          <BigButton color="bg-gradient-to-b from-amber-300 to-orange-400 text-white" onClick={() => setView({ screen: "beat", i: 0 })} className="w-full max-w-sm">
            시작 ▶
          </BigButton>
          <BigButton href="/" className="w-full max-w-sm">
            🏡 마을로
          </BigButton>
        </div>
      </GameShell>
    );
  }

  if (view.screen === "done") {
    return (
      <GameShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <motion.div className="grid size-36 place-items-center rounded-full bg-gradient-to-b from-amber-200 to-orange-300 text-7xl shadow-xl" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} aria-hidden>
            {chapter.stamp.icon}
          </motion.div>
          <Speakable as="h1" text={`${chapter.stamp.label}을 받았어!`} className="font-display text-3xl text-slate-700" />
          <Card className="w-full max-w-md">
            <Speakable text={chapter.change} className="text-xl leading-relaxed text-slate-700" />
          </Card>
          {view.first && <p className="font-display text-lg text-amber-600">⭐ 별 하나와 경험치를 받았어!</p>}
          <BigButton href="/" color="bg-gradient-to-b from-lime-300 to-emerald-500 text-white" className="w-full max-w-sm">
            🏡 마을로 돌아가기
          </BigButton>
        </div>
      </GameShell>
    );
  }

  const beat = beats[view.i];
  return (
    <GameShell>
      <div className="flex flex-1 flex-col gap-4">
        <div className="flex gap-1" aria-label={`${beats.length}개 중 ${view.i + 1}번째`} role="img">
          {beats.map((_, k) => (
            <span key={k} className={`h-2 flex-1 rounded-full ${k <= view.i ? "bg-amber-400" : "bg-white/70"}`} />
          ))}
        </div>
        <Beat key={view.i} beat={beat} onNext={() => next(view.i)} last={view.i === beats.length - 1} />
      </div>
    </GameShell>
  );
}

function Beat({ beat, onNext, last }: { beat: TaleBeat; onNext: () => void; last: boolean }) {
  if (beat.kind === "mini") {
    const g = minigameById.get(beat.id);
    if (!g) return <BigButton onClick={onNext}>다음 ▶</BigButton>;
    return <MiniGamePlayer game={g} nextLabel={last ? "도장 받기 ▶" : "다음 ▶"} onNext={onNext} />;
  }
  if (beat.kind === "scenario") {
    const s = scenarioById.get(beat.id);
    if (!s) return <BigButton onClick={onNext}>다음 ▶</BigButton>;
    return <ScenarioPlayer scenario={s} nextLabel={last ? "도장 받기 ▶" : "다음 ▶"} onNext={onNext} />;
  }
  return <LineBeat who={beat.who} text={beat.text} onNext={onNext} last={last} />;
}

function LineBeat({ who, text, onNext, last }: { who: CastId | "pet"; text: string; onNext: () => void; last: boolean }) {
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const look = usePetLook();
  useEffect(() => {
    speak(spoken(text));
  }, [text]);
  const name = who === "pet" ? (pet?.name ?? "나") : CHARACTERS[who].name;
  const c = who === "pet" ? null : CHARACTERS[who];
  return (
    <motion.div className="flex flex-1 flex-col gap-4" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex justify-center">
        {c ? (
          <Pet color={c.color} species={c.species} stage={3} look={castLook(c.id, localDateKey())} size={170} mood={who === "hotteok" ? "yummy" : "happy"} />
        ) : pet ? (
          <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} look={look} size={170} mood="cheer" />
        ) : null}
      </div>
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
        {last ? "도장 받기 ▶" : "다음 ▶"}
      </BigButton>
    </motion.div>
  );
}
