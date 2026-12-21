"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BigButton, Card, SpeakButton, Speakable } from "@/components/ui";
import GameShell from "@/components/game/GameShell";
import RewardPanel from "@/components/game/RewardPanel";
import MiniGamePlayer from "@/components/minigame/MiniGamePlayer";
import { minigames, quests, SUBJECT_META } from "@/lib/content";
import { buildRound, questDoneCount, roundItemId, roundItemSkill, summarize, type Attempt, type QuestSummary, type RoundItem } from "@/lib/quest";
import { stopSpeaking } from "@/lib/tts";
import { XP } from "@/lib/pet";
import { eul, eun } from "@/lib/josa";
import { useAppStore, useHydrated } from "@/lib/store";
import type { Subject } from "@/lib/schema";

type View =
  | { screen: "subjects"; page: number }
  | {
      screen: "question";
      subject: Subject;
      items: RoundItem[];
      index: number;
      tried: number[];
      solved: boolean;
      attempts: Attempt[];
    }
  | { screen: "result"; subject: Subject; summary: QuestSummary; earned: number; count: number };

/** 공부 놀이 과목(한 화면에 모두) */
const SUBJECTS: Subject[] = ["korean", "math", "life", "english"];

export default function QuestClient() {
  const hydrated = useHydrated();
  const profile = useAppStore((s) => s.profile);
  const questResults = useAppStore((s) => s.progress.questResults);
  const recordQuest = useAppStore((s) => s.recordQuest);
  const [view, setView] = useState<View>({ screen: "subjects", page: 0 });
  const finishing = useRef(false);

  useLayoutEffect(
    () => () => {
      stopSpeaking();
      setView({ screen: "subjects", page: 0 });
    },
    [],
  );

  const start = (subject: Subject) => {
    stopSpeaking();
    finishing.current = false;
    setView({
      screen: "question",
      subject,
      items: buildRound(quests, minigames, subject, profile, questResults[subject]),
      index: 0,
      tried: [],
      solved: false,
      attempts: [],
    });
    window.scrollTo({ top: 0 });
  };

  // 추천에서 /quest#math 처럼 들어오면 바로 그 놀이를 시작
  useEffect(() => {
    if (!hydrated) return;
    const s = window.location.hash.slice(1);
    if (!(SUBJECTS as string[]).includes(s)) return;
    const id = requestAnimationFrame(() => {
      window.history.replaceState(null, "", window.location.pathname);
      start(s as Subject);
    });
    return () => cancelAnimationFrame(id);
    // start는 매 렌더 새로 만들어지지만 들어올 때 한 번만 실행하면 된다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const record = (attempt: Attempt) => {
    setView((v) => (v.screen === "question" && !v.solved ? { ...v, solved: true, attempts: [...v.attempts, attempt] } : v));
  };

  const answer = (choiceIndex: number) => {
    if (view.screen !== "question" || view.solved || view.tried.includes(choiceIndex)) return;
    const cur = view.items[view.index];
    if (cur.type !== "quiz") return;
    stopSpeaking();
    const tried = [...view.tried, choiceIndex];
    if (choiceIndex === cur.item.answerIndex) {
      setView({
        ...view,
        tried,
        solved: true,
        attempts: [...view.attempts, { itemId: cur.item.id, skill: cur.item.skill, firstTry: tried.length === 1, tries: tried.length }],
      });
    } else {
      setView({ ...view, tried });
    }
  };

  const next = () => {
    if (view.screen !== "question" || !view.solved) return;
    stopSpeaking();
    if (view.index + 1 < view.items.length) {
      setView({ ...view, index: view.index + 1, tried: [], solved: false });
      window.scrollTo({ top: 0 });
      return;
    }
    if (finishing.current) return;
    finishing.current = true;
    const summary = summarize(view.subject, view.attempts);
    const earned = recordQuest(view.subject, summary.firstTryCount, view.items.length);
    setView({ screen: "result", subject: view.subject, summary, earned, count: view.items.length });
    window.scrollTo({ top: 0 });
  };

  if (!hydrated) {
    return (
      <GameShell>
        <div className="font-display flex flex-1 items-center justify-center p-6 text-2xl text-slate-600">준비하고 있어요…</div>
      </GameShell>
    );
  }

  if (view.screen === "subjects") {
    // 과목 네 개를 한 화면에(넘기기 없이 2×2 큰 카드), 과목마다 해 본 문제 수
    return (
      <GameShell>
        <div className="flex flex-1 flex-col gap-5">
          <Speakable as="h1" text="어떤 놀이를 해 볼까?" className="font-display text-3xl text-slate-700" />
          <div className="grid grid-cols-2 gap-3">
            {SUBJECTS.map((s) => {
              const done = questDoneCount(questResults, s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => start(s)}
                  className={`chunky font-display flex min-h-40 flex-col items-center justify-center gap-2 rounded-[26px] p-3 text-center text-slate-700 transition focus-visible:outline-4 focus-visible:outline-amber-500 ${SUBJECT_META[s].color}`}
                >
                  <span className="flex size-16 items-center justify-center rounded-2xl bg-white text-4xl shadow-sm" aria-hidden>
                    {SUBJECT_META[s].emoji}
                  </span>
                  <span className="text-2xl leading-tight break-keep">{SUBJECT_META[s].label} 놀이</span>
                  <span className="rounded-full bg-white/80 px-3 py-0.5 text-base text-slate-600 break-keep">{done > 0 ? `✏️ ${done}문제 해 봤어` : "처음 해 봐요"}</span>
                </button>
              );
            })}
          </div>
        </div>
      </GameShell>
    );
  }

  if (view.screen === "result") {
    const { summary } = view;
    const label = SUBJECT_META[view.subject].label;
    const goodText = `${view.count}개 놀이를 끝까지 해냈어!${summary.goodSkills.length > 0 ? ` 특히 ${eul(summary.goodSkills.join(", "))} 잘했어.` : " 다시 골라 본 게 정말 멋져."}`;
    const practiceText = summary.practiceSkill
      ? `${eun(summary.practiceSkill)} 한 번 더 해 보면 더 쉬워질 거야.`
      : "다음엔 조금 더 어려운 것도 해 볼 수 있겠다!";
    return (
      <GameShell>
        <div className="flex flex-1 flex-col gap-5">
          <RewardPanel stars={view.earned} xp={XP.questRound} />
          <Card className="bg-amber-50">
            <h2 className="mb-2 text-xl font-bold text-gray-600">🌟 잘한 것</h2>
            <Speakable text={goodText} className="text-2xl font-semibold leading-relaxed" />
          </Card>
          <Card className="bg-sky-50">
            <h2 className="mb-2 text-xl font-bold text-gray-600">🌱 다음에 연습할 것</h2>
            <Speakable text={practiceText} className="text-2xl font-semibold leading-relaxed" />
          </Card>
          <Card>
            <h2 className="mb-2 text-lg font-bold text-gray-600">👪 어른이 해 줄 칭찬 한마디</h2>
            <p className="text-xl leading-relaxed">{summary.parentPraise}</p>
          </Card>
          <div className="flex flex-col gap-4">
            <BigButton color="bg-amber-300" onClick={() => start(view.subject)}>
              🔄 {label} 놀이 한 번 더
            </BigButton>
            <BigButton onClick={() => setView({ screen: "subjects", page: 0 })}>다른 놀이 고르기</BigButton>
          </div>
        </div>
      </GameShell>
    );
  }

  const cur = view.items[view.index];
  const meta = SUBJECT_META[view.subject];
  const last = view.index + 1 >= view.items.length;
  const nextLabel = last ? "다 했어! 결과 보기 ▶" : "다음 ▶";

  return (
    <GameShell focus>
      <div className="flex flex-1 flex-col gap-5">
        <div className="font-display flex flex-wrap items-center justify-between gap-2 rounded-full bg-white/80 px-4 py-1.5 text-lg text-slate-600">
          <span>
            <span aria-hidden>{meta.emoji}</span> {meta.label} 놀이
          </span>
          <span role="img" aria-label={`${view.items.length}개 중 ${view.index + 1}번째`} className="flex gap-1">
            {view.items.map((it, i) => (
              <span
                key={roundItemId(it)}
                className={`size-3 rounded-full ${i < view.index || (i === view.index && view.solved) ? "bg-amber-400" : i === view.index ? "bg-amber-200" : "bg-gray-200"}`}
              />
            ))}
          </span>
        </div>

        {cur.type === "game" ? (
          <MiniGamePlayer
            game={cur.game}
            onSolved={(r) => record({ itemId: cur.game.id, skill: roundItemSkill(cur), ...r })}
            nextLabel={nextLabel}
            onNext={next}
          />
        ) : (
          <QuizView view={view} item={cur.item} color={meta.color} answer={answer} next={next} nextLabel={nextLabel} />
        )}
      </div>
    </GameShell>
  );
}

function QuizView({
  view,
  item,
  color,
  answer,
  next,
  nextLabel,
}: {
  view: Extract<View, { screen: "question" }>;
  item: Extract<RoundItem, { type: "quiz" }>["item"];
  color: string;
  answer: (i: number) => void;
  next: () => void;
  nextLabel: string;
}) {
  const wrongOnce = !view.solved && view.tried.length > 0;
  return (
    <>
      <Card className={color}>
        <div className="flex items-start gap-3">
          <p className="flex-1 text-3xl font-bold leading-relaxed">{item.prompt}</p>
          <div className="flex flex-col gap-2">
            <SpeakButton text={item.prompt} />
            {item.promptAudio && <SpeakButton text={item.promptAudio} lang="en-US" label="영어로 듣기" />}
          </div>
        </div>
        {item.promptAudio && <p className="mt-2 text-base text-gray-600">아래쪽 🔊 버튼은 영어로 읽어 줘요</p>}
      </Card>

      <div className="flex flex-col gap-4" role="group" aria-label="답 고르기">
        {item.choices.map((c, i) => {
          const isTried = view.tried.includes(i);
          const isAnswer = view.solved && i === item.answerIndex;
          return (
            <BigButton
              key={`${item.id}-${i}`}
              onClick={() => answer(i)}
              disabled={view.solved ? !isAnswer : isTried}
              color={isAnswer ? "bg-amber-200 ring-4 ring-amber-400" : "bg-white"}
              className="min-h-20 justify-center text-3xl"
              ariaLabel={c}
            >
              {c}
            </BigButton>
          );
        })}
      </div>

      {wrongOnce && (
        <Card className="bg-sky-50">
          <Speakable text="음, 다른 것도 한번 볼까? 다시 해볼까?" className="text-2xl font-semibold" />
        </Card>
      )}

      {view.solved && (
        <>
          <Card className="bg-amber-50">
            <p className="mb-2 text-2xl font-bold">😊 {item.praise}</p>
            <Speakable text={item.explanation} speakText={`${item.praise} ${item.explanation}`} className="text-xl leading-relaxed" />
          </Card>
          <BigButton color="bg-amber-300" onClick={next}>
            {nextLabel}
          </BigButton>
        </>
      )}
    </>
  );
}
