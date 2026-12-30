"use client";

import { useLayoutEffect, useState } from "react";
import GameShell from "@/components/game/GameShell";
import MyPet from "@/components/game/MyPet";
import { BigButton, Speakable } from "@/components/ui";
import { playSfx } from "@/lib/sfx";
import { useHydrated } from "@/lib/store";
import { stopSpeaking } from "@/lib/tts";
import Audition from "./Audition";
import GuessGame from "./GuessGame";
import MagicBox from "./MagicBox";

type View = "home" | "guess" | "box" | "pick";

/** 방송국의 목소리 놀이: 커튼 뒤 목소리 맞히기, 목소리 요술 상자, 안내 목소리 고르기 */
export default function VoiceClient() {
  const hydrated = useHydrated();
  const [view, setView] = useState<View>("home");
  useLayoutEffect(() => () => stopSpeaking(), []);
  const go = (v: View) => {
    stopSpeaking();
    playSfx("slide");
    setView(v);
  };
  if (!hydrated)
    return (
      <GameShell>
        <div className="font-display flex flex-1 items-center justify-center text-2xl text-slate-600">준비하고 있어요…</div>
      </GameShell>
    );
  if (view === "guess") return <GuessGame onHome={() => go("home")} onBox={() => go("box")} />;
  if (view === "box") return <MagicBox onHome={() => go("home")} />;
  if (view === "pick") return <Audition onHome={() => go("home")} />;
  return (
    <GameShell>
      <div className="flex flex-1 flex-col gap-3">
        <Speakable as="h1" text="🎭 목소리 놀이" speakText="목소리 놀이. 무엇을 해 볼까?" className="font-display text-3xl text-slate-700" />
        <div className="flex justify-center">
          <MyPet size={84} mood="wink" minStage={1} />
        </div>
        <BigButton onClick={() => go("guess")} color="bg-gradient-to-b from-rose-200 to-rose-300" className="min-h-20 py-2">
          <span className="text-5xl" aria-hidden>
            🎭
          </span>
          <span className="font-display text-2xl">
            누구 목소리게?
            <span className="block text-lg text-slate-600">커튼 뒤에 누가 있을까</span>
          </span>
        </BigButton>
        <BigButton onClick={() => go("box")} color="bg-gradient-to-b from-violet-200 to-violet-300" className="min-h-20 py-2">
          <span className="text-5xl" aria-hidden>
            🎛️
          </span>
          <span className="font-display text-2xl">
            목소리 요술 상자
            <span className="block text-lg text-slate-600">펫을 끌면 목소리가 변해</span>
          </span>
        </BigButton>
        <BigButton onClick={() => go("pick")} color="bg-gradient-to-b from-amber-200 to-amber-300" className="min-h-20 py-2">
          <span className="text-5xl" aria-hidden>
            🎤
          </span>
          <span className="font-display text-2xl">
            목소리 오디션
            <span className="block text-lg text-slate-600">누가 읽어 줄까?</span>
          </span>
        </BigButton>
      </div>
    </GameShell>
  );
}
