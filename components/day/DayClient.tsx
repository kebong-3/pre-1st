"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import GameShell from "@/components/game/GameShell";
import MyPet from "@/components/game/MyPet";
import RewardPanel from "@/components/game/RewardPanel";
import MiniGamePlayer from "@/components/minigame/MiniGamePlayer";
import AnalogClock from "@/components/minigame/AnalogClock";
import ScenarioPlayer from "@/components/play/ScenarioPlayer";
import { BigButton, Card, Speakable } from "@/components/ui";
import { dayflows, minigameById, scenarioById } from "@/lib/content";
import { eul } from "@/lib/josa";
import { PLACE_META, resumeIndex, scenesFor } from "@/lib/day";
import { isWeekId } from "@/lib/school-week";
import { stageFromXp, XP, type Pet as PetData } from "@/lib/pet";
import { stopSpeaking } from "@/lib/tts";
import { useAppStore, useHydrated } from "@/lib/store";
import type { DayFlow, DayScene } from "@/lib/schema";

type View = { screen: "pick" } | { screen: "intro" } | { screen: "scene"; index: number } | { screen: "done" };

/** 하루가 하나뿐이면 고르기 화면 없이 바로 시작 화면 */
const FIRST: View = dayflows.length > 1 ? { screen: "pick" } : { screen: "intro" };
const introOf = (flow: DayFlow) => flow.intro ?? "아침부터 집에 갈 때까지, 나랑 같이 하루를 보내 볼까? 장소마다 작은 일이 기다리고 있어.";

export default function DayClient() {
  const hydrated = useHydrated();
  const profile = useAppStore((s) => s.profile);
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const dayProgress = useAppStore((s) => s.dayProgress);
  const dayStamps = useAppStore((s) => s.dayStamps);
  const saveDayProgress = useAppStore((s) => s.saveDayProgress);
  const completeDay = useAppStore((s) => s.completeDay);
  const daysDone = useAppStore((s) => s.daysDone);
  const [view, setView] = useState<View>(FIRST);
  const [flowId, setFlowId] = useState(dayflows[0].id);
  /** 같은 장면에서 "다음"이 두 번 불려도 한 번만 처리(완주 도장 중복 방지) */
  const advanced = useRef(-1);

  useLayoutEffect(
    () => () => {
      stopSpeaking();
      setView(FIRST);
    },
    [],
  );

  if (!hydrated) {
    return (
      <GameShell>
        <div className="font-display flex flex-1 items-center justify-center p-6 text-2xl text-slate-600">준비하고 있어요…</div>
      </GameShell>
    );
  }

  const FLOW = dayflows.find((f) => f.id === flowId) ?? dayflows[0];
  const scenes = scenesFor(FLOW, profile);
  const stage = stageFromXp(xp);
  const shell = (place: DayScene["place"] | null) => (FLOW.weather === "rain" ? "rain" : place === "after" ? "sunset" : "day");

  const pickAgain = () => {
    stopSpeaking();
    setView({ screen: "pick" });
    window.scrollTo({ top: 0 });
  };

  if (view.screen === "pick") {
    return (
      <GameShell>
        <div className="flex flex-1 flex-col items-center gap-5">
          <Speakable as="h1" text="🗓️ 어떤 하루를 보낼까?" speakText="어떤 하루를 보낼까? 하나를 골라 봐." className="font-display text-3xl text-slate-700" />
          {pet && <MyPet mood="happy" size={130} />}
          <Link href="/week" onClick={() => stopSpeaking()} className="chunky btn-shine flex min-h-28 w-full items-center gap-3 rounded-[28px] bg-gradient-to-b from-amber-300 to-orange-400 p-4 text-white [--chunky:#d9771c]">
            <span className="text-6xl" aria-hidden>
              🏫
            </span>
            <span className="flex flex-1 flex-col gap-1">
              <span className="font-display text-outline text-2xl">걸어 다니는 학교 한 주</span>
              <span className="font-display w-fit rounded-full bg-white/90 px-3 text-lg text-orange-800">{isWeekId(dayProgress?.dayId) ? "▶ 하던 곳부터" : "월화수목금, 직접 걸어가자!"}</span>
            </span>
          </Link>
          <ul className="flex w-full flex-col gap-3">
            {dayflows.slice(0, 2).map((f) => {
              const resume = dayProgress?.dayId === f.id && resumeIndex(f, profile, dayProgress.sceneId) > 0;
              const done = daysDone.includes(f.id);
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setFlowId(f.id);
                      setView({ screen: "intro" });
                      window.scrollTo({ top: 0 });
                    }}
                    className={`glass flex min-h-[88px] w-full items-center gap-3 rounded-[28px] p-4 text-left shadow-[0_8px_24px_rgba(40,30,90,.12)] active:scale-[.98] ${f.weather === "rain" ? "bg-sky-100/80" : "bg-amber-50/80"}`}
                  >
                    <span className="text-5xl" aria-hidden>
                      {f.emoji ?? "🎒"}
                    </span>
                    <span className="flex flex-1 flex-col gap-1">
                      <span className="font-display text-2xl text-slate-700">{f.title}</span>
                      <span className="flex flex-wrap gap-1 text-base">
                        {resume && <span className="rounded-full bg-amber-200 px-2 text-amber-900">▶ 하던 곳부터</span>}
                        {done && <span className="rounded-full bg-emerald-100 px-2 text-emerald-800">🏅 해 봤어</span>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="font-display rounded-full bg-white/80 px-4 py-1 text-lg text-slate-600" role="img" aria-label={`하루 완주 도장 ${dayStamps}개`}>
            🏅 하루 완주 도장 {dayStamps}개
          </p>
        </div>
      </GameShell>
    );
  }

  const goTo = (index: number) => {
    advanced.current = -1;
    stopSpeaking();
    saveDayProgress({ dayId: FLOW.id, sceneId: scenes[index].id });
    setView({ screen: "scene", index });
    window.scrollTo({ top: 0 });
  };

  const next = (index: number) => {
    if (advanced.current === index) return;
    advanced.current = index;
    if (index + 1 < scenes.length) {
      goTo(index + 1);
      return;
    }
    stopSpeaking();
    completeDay(FLOW.id);
    setView({ screen: "done" });
    window.scrollTo({ top: 0 });
  };

  if (view.screen === "intro") {
    const resumable = dayProgress?.dayId === FLOW.id ? resumeIndex(FLOW, profile, dayProgress.sceneId) : 0;
    return (
      <GameShell scene={shell(null)}>
        <div className="flex flex-1 flex-col items-center gap-5">
          <Speakable as="h1" text={`${FLOW.emoji ?? "🎒"} ${FLOW.title}`} speakText={`${FLOW.title}. ${introOf(FLOW)}`} className="font-display text-3xl text-slate-700" />
          {pet && (
            <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}>
              <MyPet mood="happy" size={180} />
            </motion.div>
          )}
          <Card className="w-full">
            <Speakable text={introOf(FLOW)} className="text-xl leading-relaxed" />
            <ol className="mt-3 flex flex-wrap gap-1" aria-label="오늘 갈 곳">
              {scenes.map((s) => (
                <li key={s.id} className="rounded-full bg-white px-2 py-1 text-xl" title={s.title} aria-label={s.title}>
                  {PLACE_META[s.place].emoji}
                </li>
              ))}
            </ol>
          </Card>
          {dayflows.length === 1 && (
            <p className="font-display rounded-full bg-white/80 px-4 py-1 text-lg text-slate-600" role="img" aria-label={`하루 완주 도장 ${dayStamps}개`}>
              🏅 하루 완주 도장 {dayStamps}개
            </p>
          )}
          <div className="flex w-full flex-col gap-3">
            {resumable > 0 ? (
              <>
                <BigButton color="bg-amber-300" className="justify-center" onClick={() => goTo(resumable)}>
                  ▶ 이어 하기 ({resumable + 1}/{scenes.length})
                </BigButton>
                <BigButton className="justify-center" onClick={() => goTo(0)}>
                  처음부터 하기
                </BigButton>
              </>
            ) : (
              <BigButton color="bg-amber-300" className="justify-center" onClick={() => goTo(0)}>
                출발! ▶
              </BigButton>
            )}
            {dayflows.length > 1 && (
              <BigButton className="justify-center" onClick={pickAgain}>
                🗓️ 다른 하루 고르기
              </BigButton>
            )}
          </div>
        </div>
      </GameShell>
    );
  }

  if (view.screen === "done") {
    return (
      <GameShell scene={FLOW.weather === "rain" ? "day" : "sunset"}>
        <div className="flex flex-1 flex-col items-center gap-5 text-center">
          {FLOW.weather === "rain" && <Speakable text="🌈 비가 그치고 무지개가 떴어!" className="font-display rounded-full bg-white/80 px-4 py-1 text-xl text-sky-700" />}
          <motion.div
            initial={{ scale: 2.4, rotate: -30, opacity: 0 }}
            animate={{ scale: 1, rotate: -8, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 14 }}
            className="font-display grid size-40 place-items-center rounded-full border-8 border-rose-400 bg-white/90 text-2xl text-rose-500 shadow-xl"
            role="img"
            aria-label="하루 완주 도장"
          >
            <span>
              하루 완주!
              <br />
              <span className="text-5xl">🏅</span>
            </span>
          </motion.div>
          <Speakable as="h1" text={`${eul(FLOW.title)} 끝까지 해냈어!`} className="font-display text-3xl text-slate-700" />
          {/* 보상은 하나로: 펫·성장·도장 한 줄(lib/rewards.ts) */}
          <div className="w-full text-left">
            <RewardPanel stars={0} xp={XP.dayComplete} collect={{ what: "도장", name: `하루 완주 ${dayStamps}번째`, where: "수첩", emoji: "🏅" }} />
          </div>
          <Card className="w-full">
            <Speakable text="오늘 배운 것 중에 집에서 해 볼 수 있는 걸 하나 골라서 어른이랑 연습해 볼까?" className="text-xl leading-relaxed" />
          </Card>
          <div className="flex w-full flex-col gap-3">
            <BigButton href="/" color="bg-amber-300" className="justify-center">
              🏠 홈으로
            </BigButton>
            <BigButton className="justify-center" onClick={() => goTo(0)}>
              하루 다시 하기
            </BigButton>
            {dayflows.length > 1 && (
              <BigButton className="justify-center" onClick={pickAgain}>
                🗓️ 다른 하루 고르기
              </BigButton>
            )}
          </div>
        </div>
      </GameShell>
    );
  }

  const index = Math.min(view.index, scenes.length - 1);
  const scene = scenes[index];
  const last = index + 1 >= scenes.length;
  return (
    <GameShell focus scene={shell(scene.place)}>
      <div className="flex flex-1 flex-col gap-4">
        <ol className="flex justify-center gap-1" aria-label={`${scenes.length}곳 중 ${index + 1}번째`}>
          {scenes.map((s, i) => (
            <li key={s.id} className={`h-2.5 rounded-full transition-all ${i < index ? "w-4 bg-amber-400" : i === index ? "w-8 bg-amber-500" : "w-4 bg-white/80"}`} />
          ))}
        </ol>
        <PlaceBanner scene={scene} pet={pet} stage={stage} />
        <Card className="bg-white/90">
          <Speakable text={scene.narration} className="font-display text-xl leading-relaxed text-slate-700" />
        </Card>
        <Activity scene={scene} last={last} onNext={() => next(index)} />
      </div>
    </GameShell>
  );
}

function PlaceBanner({ scene, pet }: { scene: DayScene; pet: PetData | null; stage: ReturnType<typeof stageFromXp> }) {
  const meta = PLACE_META[scene.place];
  return (
    <motion.section
      key={scene.id}
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      className={`relative flex h-36 items-end justify-between overflow-hidden rounded-[28px] bg-gradient-to-br ${meta.from} ${meta.to} p-3 shadow-[0_8px_24px_rgba(40,30,90,.15)]`}
    >
      <div className="flex flex-col gap-1">
        <span className="font-display w-fit rounded-full bg-white/80 px-3 text-lg text-slate-700">
          {meta.emoji} {scene.title}
        </span>
        <span className="text-3xl tracking-widest" aria-hidden>
          {meta.deco}
        </span>
      </div>
      {pet && (
        <motion.div className="absolute bottom-1 left-1/2 -translate-x-1/2" animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1.2 }}>
          <MyPet mood="happy" size={84} animate={false} />
        </motion.div>
      )}
      <div className="rounded-full bg-white/70 p-1" role="img" aria-label={`${scene.time.hour}시${scene.time.minute ? " 30분" : ""}`}>
        <AnalogClock hour={scene.time.hour} minute={scene.time.minute} size={64} />
      </div>
    </motion.section>
  );
}

function Activity({ scene, last, onNext }: { scene: DayScene; last: boolean; onNext: () => void }) {
  const label = last ? "하루 끝! 🏅" : "다음 장소로 ▶";
  if (scene.activity.type === "scenario") {
    const s = scenarioById.get(scene.activity.id);
    if (!s) return <BigButton onClick={onNext}>{label}</BigButton>;
    return <ScenarioPlayer scenario={s} nextLabel={label} onNext={onNext} />;
  }
  const g = minigameById.get(scene.activity.id);
  if (!g) return <BigButton onClick={onNext}>{label}</BigButton>;
  return <MiniGamePlayer game={g} nextLabel={label} onNext={onNext} />;
}
