"use client";

import { useMemo, useRef, useState } from "react";
import { BigButton, Card, Speakable } from "@/components/ui";
import { shuffle } from "@/lib/minigame";
import { stopSpeaking } from "@/lib/tts";
import { useAppStore } from "@/lib/store";
import type { Scenario, ScenarioChoice } from "@/lib/schema";

/**
 * 시나리오 하나를 플레이하는 재사용 조각(1학년의 하루에서 사용).
 * 권장 선택이면 completeScenario를 부르고 onNext 버튼을 보여 준다. 아니면 "다시 해볼까?"만.
 */
export default function ScenarioPlayer({ scenario, nextLabel, onNext }: { scenario: Scenario; nextLabel: string; onNext: () => void }) {
  return <Inner key={scenario.id} scenario={scenario} nextLabel={nextLabel} onNext={onNext} />;
}

function Inner({ scenario, nextLabel, onNext }: { scenario: Scenario; nextLabel: string; onNext: () => void }) {
  const completeScenario = useAppStore((s) => s.completeScenario);
  const order = useMemo(() => shuffle(scenario.choices).slice(0, 3), [scenario]);
  const [picked, setPicked] = useState<ScenarioChoice | null>(null);
  const lock = useRef(false);
  const nextRef = useRef(false);

  const choose = (c: ScenarioChoice) => {
    if (lock.current) return;
    lock.current = true;
    stopSpeaking();
    if (c.isRecommended) completeScenario(scenario.id);
    setPicked(c);
  };

  if (!picked) {
    return (
      <div className="flex flex-col gap-4">
        <Card className="bg-white">
          <Speakable text={scenario.situation} className="text-2xl font-semibold leading-relaxed" />
        </Card>
        <Speakable
          as="h2"
          text="너라면 어떻게 할까?"
          speakText={`너라면 어떻게 할까? ${order.map((c, i) => `${i + 1}번, ${c.label}`).join(". ")}`}
          className="font-display text-2xl text-slate-700"
        />
        <div className="flex flex-col gap-3">
          {order.map((c, i) => (
            <BigButton key={c.id} onClick={() => choose(c)} className="justify-start">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-200 text-xl" aria-hidden>
                {i + 1}
              </span>
              <span>{c.label}</span>
            </BigButton>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className={picked.isRecommended ? "bg-amber-50" : "bg-sky-50"}>
        <p className="mb-3 text-xl font-semibold text-gray-600">
          <span aria-hidden>{picked.isRecommended ? "😊 " : "🤔 "}</span>
          {picked.label}
        </p>
        <Speakable text={picked.feedback} className="text-2xl font-semibold leading-relaxed" />
      </Card>
      {picked.isRecommended ? (
        <BigButton
          color="bg-amber-300"
          onClick={() => {
            if (nextRef.current) return;
            nextRef.current = true;
            onNext();
          }}
          className="justify-center"
        >
          {nextLabel}
        </BigButton>
      ) : (
        <BigButton
          color="bg-sky-200"
          className="justify-center"
          onClick={() => {
            stopSpeaking();
            lock.current = false;
            setPicked(null);
          }}
        >
          🔄 다시 해볼까?
        </BigButton>
      )}
    </div>
  );
}
