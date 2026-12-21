"use client";

import { useState } from "react";
import { SpeakButton } from "@/components/ui";
import { VOICES } from "@/lib/voices";
import { CHARACTERS } from "@/lib/cast";
import { playSfx } from "@/lib/sfx";
import { letterBookLine, LETTERS, senderName } from "@/lib/letters";
import { CONSTELLATIONS } from "@/lib/stars";
import { useAppStore } from "@/lib/store";
import { speak } from "@/lib/tts";
import { neighborCards, neighborLine, sunflowerRow, villageIntro, type NeighborCard } from "@/lib/villageBook";
import Pet from "./Pet";
import PlayedList from "@/components/village/PlayedList";

/** 마을 살이 기록: 피운 해바라기, 선물한 이웃(좋아하는 과일), 들어준 부탁. 내 기록만 */
export default function VillageBook() {
  const garden = useAppStore((s) => s.garden);
  const errand = useAppStore((s) => s.errand);
  const stars = useAppStore((s) => s.starsFound);
  const lettersRead = useAppStore((s) => s.lettersRead);
  const ants = useAppStore((s) => s.ants.length);
  const [open, setOpen] = useState<string | null>(null);
  const cards = neighborCards(garden);
  const intro = villageIntro(garden, errand);
  const flowers = sunflowerRow(garden.bloomed);
  const tap = (c: NeighborCard) => {
    playSfx("pop");
    setOpen(c.id);
    speak(neighborLine(c), "ko-KR", {}, c.id);
  };
  const opened = cards.find((c) => c.id === open);
  return (
    <section className="glass mt-4 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(40,30,90,.12)]">
      <div className="flex items-center gap-2">
        <h2 className="font-display flex-1 text-xl text-slate-700">🏡 마을 살이 기록</h2>
        <SpeakButton text={intro} />
      </div>
      <p className="mt-1 text-base text-slate-500">{intro}</p>

      <h3 className="font-display mt-3 text-base text-slate-600">🌻 피운 해바라기</h3>
      <div className="mt-1 flex min-h-12 flex-wrap items-center gap-1 rounded-2xl bg-white/70 px-3 py-2" role="img" aria-label={`피운 해바라기 ${garden.bloomed}송이`}>
        {flowers ? (
          <>
            {Array.from({ length: flowers }, (_, i) => (
              <span key={i} className="text-3xl" aria-hidden>
                🌻
              </span>
            ))}
            {garden.bloomed > flowers && <span className="font-display text-lg text-slate-600">+{garden.bloomed - flowers}</span>}
          </>
        ) : (
          <span className="text-base text-slate-500">학교 텃밭에 씨앗을 심어 봐!</span>
        )}
      </div>

      <PlayedList />

      <h3 className="font-display mt-3 text-base text-slate-600">🐜 찾은 꼬물이</h3>
      <p className="mt-1 flex min-h-12 items-center rounded-2xl bg-white/70 px-3 py-2 text-base text-slate-600">
        {ants ? `숨은 개미 꼬물이를 ${ants}번 찾았어!` : "마을이랑 학교 탐험 그림 속에 작은 개미가 숨어 있대. 찾아볼래?"}
      </p>

      <h3 className="font-display mt-3 text-base text-slate-600">💌 이웃 친구</h3>
      <ul className="mt-1 grid grid-cols-3 gap-2">
        {cards.map((c) => {
          const ch = CHARACTERS[c.id];
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => tap(c)}
                aria-label={neighborLine(c)}
                className={`relative flex min-h-[112px] w-full flex-col items-center justify-center rounded-2xl p-1 ${c.gifts ? "bg-white shadow" : "bg-slate-200/70"} ${open === c.id ? "ring-4 ring-amber-300" : ""}`}
              >
                <Pet color={ch.color} species={ch.species} stage={3} size={60} animate={false} silhouette={!c.gifts} look={ch.look} />
                <span className="font-display text-center text-[13px] leading-tight text-slate-600">{ch.name}</span>
                {c.favorite && (
                  <span className="absolute top-1 right-1 rounded-full bg-amber-100 px-1 text-xl" aria-hidden>
                    {c.favorite}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {opened && (
        <p className="font-display mt-2 rounded-2xl bg-amber-50 p-3 text-lg leading-snug text-slate-700" aria-live="polite">
          {neighborLine(opened)}
          <span className="mt-1 block text-base text-slate-500">🔊 {VOICES[opened.id].about}</span>
        </p>
      )}

      <h3 className="font-display mt-3 text-base text-slate-600">✨ 이어 본 별자리</h3>
      <ul className="mt-1 grid grid-cols-4 gap-2">
        {CONSTELLATIONS.map((c) => {
          const got = stars.includes(c.id);
          return (
            <li
              key={c.id}
              className={`flex min-h-[80px] flex-col items-center justify-center rounded-2xl p-1 ${got ? "bg-indigo-900 text-yellow-200 shadow" : "bg-slate-200/70 text-slate-500"}`}
              aria-label={got ? `${c.name} 별자리` : "아직 못 이은 별자리"}
            >
              <span className={`text-3xl ${got ? "" : "opacity-30 grayscale"}`} aria-hidden>
                {got ? c.emoji : "❔"}
              </span>
              <span className="font-display text-center text-[13px] leading-tight">{got ? c.name : "???"}</span>
            </li>
          );
        })}
      </ul>

      <h3 className="font-display mt-3 text-base text-slate-600">💌 받은 편지</h3>
      <p className="font-display mt-1 text-base text-slate-600">{letterBookLine(lettersRead)}</p>
      <ul className="mt-1 grid grid-cols-4 gap-2">
        {LETTERS.map((l) => {
          const got = lettersRead.includes(l.id);
          return (
            <li key={l.id}>
              {got ? (
                <button
                  type="button"
                  onClick={() => {
                    playSfx("pop");
                    speak(`${senderName(l)}의 편지. ${l.text}`);
                  }}
                  aria-label={`${senderName(l)}의 편지 다시 듣기`}
                  className="flex min-h-[72px] w-full flex-col items-center justify-center rounded-2xl bg-rose-50 p-1 shadow"
                >
                  <span className="text-3xl" aria-hidden>
                    {l.emoji}
                  </span>
                  <span className="font-display text-center text-[13px] leading-tight text-slate-600">{l.word}</span>
                </button>
              ) : (
                <span className="flex min-h-[72px] items-center justify-center rounded-2xl bg-slate-200/70 text-3xl opacity-40" role="img" aria-label="아직 안 온 편지">
                  ✉️
                </span>
              )}
            </li>
          );
        })}
      </ul>

      <h3 className="font-display mt-3 text-base text-slate-600">📮 들어준 부탁</h3>
      <p className="font-display mt-1 rounded-2xl bg-white/70 px-3 py-2 text-lg text-slate-700">
        {errand.total ? `${errand.total}번! 이웃들이 고마워해.` : "마을 화면의 📮 부탁을 눌러 봐."}
      </p>
    </section>
  );
}
