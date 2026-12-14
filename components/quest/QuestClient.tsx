"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { BigButton, Card, SpeakButton, Speakable } from "@/components/ui";
import GameShell from "@/components/game/GameShell";
import RewardPanel from "@/components/game/RewardPanel";
import { quests, SUBJECT_META } from "@/lib/content";
import { pickQuestItems, summarize, type Attempt, type QuestSummary } from "@/lib/quest";
import { stopSpeaking } from "@/lib/tts";
import { XP } from "@/lib/pet";
import { eul, eun } from "@/lib/josa";
import { useAppStore, useHydrated } from "@/lib/store";
import type { QuestItem, Subject } from "@/lib/schema";

type View =
  | { screen: "subjects" }
  | {
      screen: "question";
      subject: Subject;
      items: QuestItem[];
      index: number;
      tried: number[];
      solved: boolean;
      attempts: Attempt[];
    }
  | { screen: "result"; subject: Subject; summary: QuestSummary; earned: number };

const SUBJECTS: Subject[] = ["korean", "math", "english"];

export default function QuestClient() {
  const hydrated = useHydrated();
  const profile = useAppStore((s) => s.profile);
  const recordQuest = useAppStore((s) => s.recordQuest);
  const [view, setView] = useState<View>({ screen: "subjects" });
  const finishing = useRef(false);

  useLayoutEffect(
    () => () => {
      stopSpeaking();
      setView({ screen: "subjects" });
    },
    [],
  );

  const start = (subject: Subject) => {
    stopSpeaking();
    finishing.current = false;
    setView({
      screen: "question",
      subject,
      items: pickQuestItems(quests, subject, profile),
      index: 0,
      tried: [],
      solved: false,
      attempts: [],
    });
  };

  const answer = (choiceIndex: number) => {
    if (view.screen !== "question" || view.solved || view.tried.includes(choiceIndex)) return;
    stopSpeaking();
    const item = view.items[view.index];
    const tried = [...view.tried, choiceIndex];
    if (choiceIndex === item.answerIndex) {
      const attempt: Attempt = { itemId: item.id, skill: item.skill, firstTry: tried.length === 1, tries: tried.length };
      setView({ ...view, tried, solved: true, attempts: [...view.attempts, attempt] });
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
    setView({ screen: "result", subject: view.subject, summary, earned });
  };

  if (!hydrated) {
    return (
      <GameShell>
                <div className="font-display flex flex-1 items-center justify-center p-6 text-2xl text-slate-600">준비하고 있어요…</div>
      </GameShell>
    );
  }

  if (view.screen === "subjects") {
    return (
      <GameShell>
                <div className="flex flex-1 flex-col gap-5">
          <Speakable as="h1" text="어떤 놀이를 해 볼까?" className="text-3xl font-extrabold" />
          <div className="flex flex-col gap-4">
            {SUBJECTS.map((s) => (
              <BigButton key={s} color={SUBJECT_META[s].color} onClick={() => start(s)} className="min-h-24 justify-start">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-3xl" aria-hidden>
                  {SUBJECT_META[s].emoji}
                </span>
                {SUBJECT_META[s].label} 놀이
              </BigButton>
            ))}
          </div>
        </div>
      </GameShell>
    );
  }

  if (view.screen === "result") {
    const { summary } = view;
    const label = SUBJECT_META[view.subject].label;
    const goodText = `열 문제를 끝까지 해냈어!${summary.goodSkills.length > 0 ? ` 특히 ${eul(summary.goodSkills.join(", "))} 잘했어.` : " 틀려도 다시 골라 본 게 정말 멋져."}`;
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
            <BigButton onClick={() => setView({ screen: "subjects" })}>다른 놀이 고르기</BigButton>
          </div>
        </div>
      </GameShell>
    );
  }

  const item = view.items[view.index];
  const meta = SUBJECT_META[view.subject];
  const wrongOnce = !view.solved && view.tried.length > 0;

  return (
    <GameShell>
            <div className="flex flex-1 flex-col gap-5">
        <div className="font-display flex flex-wrap items-center justify-between gap-2 rounded-full bg-white/80 px-4 py-1.5 text-lg text-slate-600">
          <span>
            <span aria-hidden>{meta.emoji}</span> {meta.label} 놀이
          </span>
          <span aria-label={`${view.items.length}개 중 ${view.index + 1}번째`} className="flex gap-1">
            {view.items.map((it, i) => (
              <span key={it.id} className={`size-3 rounded-full ${i < view.index || (i === view.index && view.solved) ? "bg-amber-400" : i === view.index ? "bg-amber-200" : "bg-gray-200"}`} />
            ))}
          </span>
        </div>

        <Card className={meta.color}>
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
              {view.index + 1 < view.items.length ? "다음 문제 ▶" : "다 했어! 결과 보기 ▶"}
            </BigButton>
          </>
        )}
      </div>
    </GameShell>
  );
}
