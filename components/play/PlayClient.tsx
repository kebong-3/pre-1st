"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { BigButton, Card, Speakable } from "@/components/ui";
import GameShell from "@/components/game/GameShell";
import RewardPanel from "@/components/game/RewardPanel";
import { feedbackMood, sceneOf } from "@/lib/scene";
import SceneArt from "./SceneArt";
import { CATEGORY_META, CATEGORY_ORDER, scenarioById, scenarios } from "@/lib/content";
import { matchesConditions } from "@/lib/conditions";
import { stopSpeaking } from "@/lib/tts";
import { XP } from "@/lib/pet";
import { useAppStore, useHydrated } from "@/lib/store";
import { SCENARIO_AREA } from "@/lib/practice";
import type { Scenario, ScenarioCategory, ScenarioChoice } from "@/lib/schema";

const PAGE_SIZE = 3;

type View =
  | { screen: "categories" }
  | { screen: "scenario"; id: string; order: string[]; phase: "situation" }
  | { screen: "scenario"; id: string; order: string[]; phase: "feedback"; choiceId: string; earned: number };

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function PlayClient() {
  const hydrated = useHydrated();
  const profile = useAppStore((s) => s.profile);
  const completed = useAppStore((s) => s.progress.completedScenarioIds);
  const completeScenario = useAppStore((s) => s.completeScenario);

  const [view, setView] = useState<View>({ screen: "categories" });
  const [page, setPage] = useState(0);
  const lock = useRef(false);
  /** 이 장면에서 처음 고른 것을 이미 적었는지(다시 고르기는 세지 않음) */
  const firstPick = useRef<string | null>(null);
  /** 이 장면에서 이미 골라 본 덜 좋은 선택(다시 고를 때 살짝 표시) */
  const [tried, setTried] = useState<string[]>([]);

  // 다른 화면으로 갔다가 돌아오면 카테고리 선택부터 다시
  useLayoutEffect(
    () => () => {
      stopSpeaking();
      setView({ screen: "categories" });
    },
    [],
  );

  const available = useMemo(
    () => scenarios.filter((s) => matchesConditions(s.conditions, profile)),
    [profile],
  );

  const byCategory = useMemo(() => {
    const m = new Map<ScenarioCategory, Scenario[]>();
    for (const c of CATEGORY_ORDER) m.set(c, available.filter((s) => s.category === c));
    return m;
  }, [available]);

  const visibleCategories = CATEGORY_ORDER.filter((c) => (byCategory.get(c)?.length ?? 0) > 0);
  const pageCount = Math.max(1, Math.ceil(visibleCategories.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);

  const startScenario = (id: string) => {
    const s = scenarioById.get(id);
    if (!s) return;
    stopSpeaking();
    lock.current = false;
    firstPick.current = null;
    setTried([]);
    setView({ screen: "scenario", id, order: shuffle(s.choices.map((c) => c.id)), phase: "situation" });
    window.scrollTo({ top: 0 });
  };

  const startCategory = (c: ScenarioCategory) => {
    const list = byCategory.get(c) ?? [];
    const next = list.find((s) => !completed.includes(s.id)) ?? list[0];
    if (next) startScenario(next.id);
  };

  const choose = (choice: ScenarioChoice) => {
    if (view.screen !== "scenario" || view.phase !== "situation" || lock.current) return;
    lock.current = true;
    stopSpeaking();
    // 처음 고른 것이 덜 좋은 선택이면 보호자용 연습 신호로만 적는다(아이 화면에는 안 보임)
    if (firstPick.current !== view.id) {
      firstPick.current = view.id;
      const sc = scenarioById.get(view.id);
      if (!choice.isRecommended && sc) useAppStore.getState().notePractice(SCENARIO_AREA[sc.category], "pick");
    }
    if (!choice.isRecommended) setTried((t) => (t.includes(choice.id) ? t : [...t, choice.id]));
    const earned = choice.isRecommended ? completeScenario(view.id) : 0;
    setView({ ...view, phase: "feedback", choiceId: choice.id, earned });
  };

  const retry = () => {
    if (view.screen !== "scenario") return;
    stopSpeaking();
    lock.current = false;
    setView({ screen: "scenario", id: view.id, order: view.order, phase: "situation" });
  };

  const backToCategories = () => {
    stopSpeaking();
    setView({ screen: "categories" });
  };

  if (!hydrated) {
    return (
      <GameShell>
                <div className="font-display flex flex-1 items-center justify-center p-6 text-2xl text-slate-600">준비하고 있어요…</div>
      </GameShell>
    );
  }

  /* ---------- 카테고리 선택 ---------- */
  if (view.screen === "categories") {
    const shown = visibleCategories.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
    return (
      <GameShell>
                <div className="flex flex-1 flex-col gap-5">
          <Speakable as="h1" text="오늘은 어디로 가 볼까?" className="text-3xl font-extrabold" />
          {shown.length === 0 ? (
            <Card>
              <Speakable text="지금은 고를 수 있는 이야기가 없어. 어른에게 설정을 같이 봐 달라고 해 볼까?" className="text-2xl" />
            </Card>
          ) : (
            <div className="flex flex-col gap-4">
              {shown.map((c) => {
                const meta = CATEGORY_META[c];
                const list = byCategory.get(c) ?? [];
                const done = list.filter((s) => completed.includes(s.id)).length;
                return (
                  <BigButton key={c} color={meta.color} onClick={() => startCategory(c)} className="min-h-24 justify-between">
                    <span className="flex items-center gap-3">
                      <span className="text-4xl" aria-hidden>
                        {meta.emoji}
                      </span>
                      {meta.label}
                    </span>
                    <span className="text-xl font-semibold text-gray-600" role="img" aria-label={`${list.length}개 중 ${done}개 했어요`}>
                      {"⭐".repeat(done)}
                      {"☆".repeat(list.length - done)}
                    </span>
                  </BigButton>
                );
              })}
            </div>
          )}
          {pageCount > 1 && (
            <nav className="mt-auto flex items-center justify-between gap-3" aria-label="장소 넘기기">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={safePage === 0}
                className="min-h-14 min-w-28 rounded-full bg-white px-5 text-xl font-bold shadow-sm disabled:opacity-30"
              >
                ◀ 앞
              </button>
              <span className="text-lg text-gray-600">
                {safePage + 1} / {pageCount}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                disabled={safePage >= pageCount - 1}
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

  /* ---------- 시나리오 ---------- */
  const scenario = scenarioById.get(view.id);
  if (!scenario) {
    return (
      <GameShell>
                <div className="flex flex-1 flex-col gap-5">
          <BigButton onClick={backToCategories}>다른 곳 고르기</BigButton>
        </div>
      </GameShell>
    );
  }
  const meta = CATEGORY_META[scenario.category];
  const orderedChoices = view.order
    .map((id) => scenario.choices.find((c) => c.id === id))
    .filter((c): c is ScenarioChoice => Boolean(c))
    .slice(0, 3);

  const header = (
    <div className="font-display flex w-fit max-w-full flex-wrap items-center gap-2 rounded-full bg-white/80 px-4 py-1 text-lg text-slate-600">
      <span aria-hidden>{meta.emoji}</span>
      {meta.label} · {scenario.title}
    </div>
  );

  if (view.phase === "situation") {
    return (
      <GameShell focus>
                <div className="flex flex-1 flex-col gap-5">
          {header}
          <SceneArt scene={sceneOf(scenario.id, scenario.category)} antId={scenario.id} />
          <Card className={meta.color}>
            <Speakable text={scenario.situation} className="text-2xl leading-relaxed font-semibold" />
          </Card>
          <Speakable
            as="h2"
            text={tried.length ? "이번에는 다른 걸 골라 볼까?" : "너라면 어떻게 할까?"}
            speakText={`${tried.length ? "이번에는 다른 걸 골라 볼까?" : "너라면 어떻게 할까?"} ${orderedChoices.map((c, i) => `${i + 1}번, ${c.label}`).join(". ")}`}
            className="text-2xl font-bold"
          />
          <div className="flex flex-col gap-4">
            {orderedChoices.map((c, i) => (
              <div key={c.id} className="flex items-center gap-3">
                <BigButton
                  onClick={() => choose(c)}
                  color={tried.includes(c.id) ? "bg-stone-100 text-stone-500" : undefined}
                  className="flex-1 justify-start"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-200 text-xl" aria-hidden>
                    {i + 1}
                  </span>
                  <span className="flex flex-col items-start">
                    {c.label}
                    {tried.includes(c.id) && <span className="text-base font-semibold">🤔 아까 골라 봤어</span>}
                  </span>
                </BigButton>
              </div>
            ))}
          </div>
        </div>
      </GameShell>
    );
  }

  /* ---------- 피드백 ---------- */
  const choice = scenario.choices.find((c) => c.id === view.choiceId);
  if (!choice) return null;

  const nextId = (() => {
    if (choice.nextScenarioId) {
      const n = scenarioById.get(choice.nextScenarioId);
      if (n && matchesConditions(n.conditions, profile)) return n.id;
    }
    const list = byCategory.get(scenario.category) ?? [];
    const idx = list.findIndex((s) => s.id === scenario.id);
    const rest = [...list.slice(idx + 1), ...list.slice(0, idx)];
    return (rest.find((s) => !completed.includes(s.id)) ?? rest[0])?.id;
  })();

  return (
    <GameShell focus>
            <div className="flex flex-1 flex-col gap-5">
        {header}
        <SceneArt scene={sceneOf(scenario.id, scenario.category)} mood={feedbackMood(choice.isRecommended)} />
        <Card className={choice.isRecommended ? "bg-amber-50" : "bg-sky-50"}>
          <p className="mb-3 text-xl font-semibold text-gray-600">
            <span aria-hidden>{choice.isRecommended ? "😊 " : "🤔 "}</span>
            {choice.label}
          </p>
          <Speakable text={choice.feedback} className="text-2xl leading-relaxed font-semibold" />
        </Card>
        {choice.isRecommended ? (
          <>
            <RewardPanel stars={view.earned} xp={view.earned > 0 ? XP.scenarioFirst : XP.scenarioReplay} />
            <div className="flex flex-col gap-4">
              {nextId && (
                <BigButton color="bg-amber-300" onClick={() => startScenario(nextId)}>
                  다음 이야기 ▶
                </BigButton>
              )}
              <BigButton onClick={backToCategories}>다른 곳 고르기</BigButton>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <BigButton color="bg-sky-200" onClick={retry}>
              🔄 다시 해볼까?
            </BigButton>
          </div>
        )}
      </div>
    </GameShell>
  );
}
