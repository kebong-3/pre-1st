"use client";

import { useLayoutEffect, useMemo, useState } from "react";
import GameShell from "@/components/game/GameShell";
import RewardPanel from "@/components/game/RewardPanel";
import { BigButton, Speakable } from "@/components/ui";
import { CHARACTERS } from "@/lib/cast";
import { shuffleCast, STORIES, STORY_PAGE, THINGS, type Cast, type Names, type Story } from "@/lib/puppet";
import { playSfx } from "@/lib/sfx";
import { useAppStore, useHydrated } from "@/lib/store";
import { stopSpeaking } from "@/lib/tts";
import Backstage from "./Backstage";
import Show from "./Show";

type View = "story" | "back" | "show" | "end";
const COLORS = ["bg-gradient-to-b from-orange-200 to-orange-300", "bg-gradient-to-b from-lime-200 to-lime-300", "bg-gradient-to-b from-sky-200 to-sky-300"];

/** 엉터리 인형극: 이야기 고르기 → 배우·목소리·물건 섞기 → 공연(잡고 흔들기) → 커튼콜 */
export default function PuppetClient() {
  const hydrated = useHydrated();
  const petName = useAppStore((s) => s.pet?.name ?? "내 펫");
  const seen = useAppStore((s) => s.storySeen);
  const [view, setView] = useState<View>("story");
  const [story, setStory] = useState<Story>(STORIES[0]);
  const [cast, setCast] = useState<Cast>({ a: "pet", b: "popo", va: 0, vb: 1, t: 0 });
  /** 안 올린 이야기가 있는 첫 묶음부터 보여 준다 */
  const [page, setPage] = useState<number | null>(null);
  const [star, setStar] = useState(0);
  useLayoutEffect(() => () => stopSpeaking(), []);
  const names = useMemo<Names>(() => {
    const of = (w: Cast["a"]) => (w === "pet" ? petName : CHARACTERS[w].name);
    return { a: of(cast.a), b: of(cast.b), t: THINGS[cast.t].name, cry: THINGS[cast.t].cry };
  }, [cast, petName]);
  const pages = Math.ceil(STORIES.length / STORY_PAGE);
  const shelf = page ?? Math.max(0, Math.floor(STORIES.findIndex((s) => !seen.includes(`show:${s.id}`)) / STORY_PAGE));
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
  if (view === "back") return <Backstage story={story} cast={cast} names={names} onCast={setCast} onBack={() => go("story")} onStart={() => go("show")} />;
  if (view === "show")
    return (
      <Show
        story={story}
        cast={cast}
        names={names}
        onBack={() => go("back")}
        onEnd={() => {
          setStar(useAppStore.getState().finishFun(`show:${story.id}`) ? 1 : 0);
          setView("end");
        }}
      />
    );
  if (view === "end")
    return (
      <GameShell focus>
        <div className="flex flex-1 flex-col gap-4">
          <Speakable as="h1" text="짝짝짝! 멋진 공연이었어!" speakText="짝짝짝! 멋진 공연이었어! 배우를 바꾸면 이야기도 달라져." className="font-display text-3xl text-slate-700" />
          <RewardPanel stars={star} />
          <div className="mt-auto flex flex-col gap-3">
            <BigButton
              onClick={() => {
                setCast(shuffleCast(cast));
                go("back");
              }}
              color="btn-shine bg-gradient-to-b from-pink-300 to-fuchsia-500 text-white"
            >
              🎰 배우 바꿔서 또!
            </BigButton>
            <BigButton onClick={() => go("show")} color="bg-amber-200">
              🔁 똑같이 한 번 더
            </BigButton>
            <BigButton onClick={() => go("story")}>🎪 다른 이야기</BigButton>
          </div>
        </div>
      </GameShell>
    );
  return (
    <GameShell>
      <div className="flex flex-1 flex-col gap-3">
        <Speakable as="h1" text="🎪 엉터리 인형극" speakText="엉터리 인형극! 어떤 이야기를 올려 볼까?" className="font-display text-3xl text-slate-700" />
        {STORIES.slice(shelf * STORY_PAGE, (shelf + 1) * STORY_PAGE).map((s, i) => (
          <BigButton
            key={s.id}
            onClick={() => {
              setStory(s);
              setCast(shuffleCast(cast));
              go("back");
            }}
            color={COLORS[i]}
            className="min-h-24 py-2"
          >
            <span className="text-5xl" aria-hidden>
              {s.emoji}
            </span>
            <span className="font-display text-2xl break-keep">
              {s.title}
              {seen.includes(`show:${s.id}`) && <span className="block text-lg text-slate-600">👏 공연했어!</span>}
            </span>
          </BigButton>
        ))}
        <BigButton
          onClick={() => {
            playSfx("page");
            setPage((shelf + 1) % pages);
          }}
          color="bg-white"
        >
          📚 다음 이야기 {shelf + 1}/{pages}
        </BigButton>
      </div>
    </GameShell>
  );
}
