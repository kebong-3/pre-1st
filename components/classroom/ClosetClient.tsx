"use client";

import { motion } from "motion/react";
import { useLayoutEffect, useState } from "react";
import GameShell from "@/components/game/GameShell";
import Pet from "@/components/game/Pet";
import { useDecorSnapshot, usePetLook } from "@/components/game/usePetLook";
import { SpeakButton, Speakable } from "@/components/ui";
import { DECOR, isEarned, needHint, PARTS, type DecorItem, type DecorPart } from "@/lib/decor";
import { eul } from "@/lib/josa";
import { playSfx } from "@/lib/sfx";
import { stopSpeaking } from "@/lib/tts";
import { useAppStore, useHydrated } from "@/lib/store";

const PAGE = 3;

/** 펫 꾸미기: 모자·가방·이름표 칸을 고르고, 한 화면에 3개씩 */
export default function ClosetClient() {
  const hydrated = useHydrated();
  const pet = useAppStore((s) => s.pet);
  const outfit = useAppStore((s) => s.outfit);
  const setOutfit = useAppStore((s) => s.setOutfit);
  const snap = useDecorSnapshot();
  const look = usePetLook();
  const [part, setPart] = useState<DecorPart>("hat");
  const [page, setPage] = useState(0);
  const [line, setLine] = useState("무엇을 꾸며 볼까? 한 번 더 누르면 벗을 수 있어.");
  const [bump, setBump] = useState(0);

  useLayoutEffect(() => () => stopSpeaking(), []);

  if (!hydrated || !pet) {
    return (
      <GameShell>
        <div className="font-display flex flex-1 items-center justify-center text-2xl text-slate-600">{hydrated ? "먼저 홈에서 알을 골라 줘!" : "준비하고 있어요…"}</div>
      </GameShell>
    );
  }

  const items = DECOR.filter((d) => d.part === part);
  const pages = Math.ceil(items.length / PAGE);
  const shown = items.slice(page * PAGE, page * PAGE + PAGE);

  const choose = (d: DecorItem) => {
    stopSpeaking();
    if (!isEarned(d, snap)) {
      setLine(`${d.label}: ${needHint(d, pet.name)}`);
      return;
    }
    const wearing = outfit[d.part] === d.id;
    setOutfit(d.part, wearing ? null : d.id);
    playSfx(wearing ? "pop" : "chime");
    setBump((b) => b + 1);
    setLine(wearing ? `${eul(d.label)} 벗었어.` : `${eul(d.label)} 해 봤어! 잘 어울려!`);
  };

  return (
    <GameShell>
      <div className="flex flex-1 flex-col gap-3">
        <Speakable as="h1" text={`🎨 ${pet.name} 꾸미기`} className="font-display text-3xl text-slate-700" />
        <div className="relative flex justify-center rounded-[28px] bg-gradient-to-b from-violet-100 to-pink-100 py-2 shadow-inner">
          <motion.div key={bump} animate={bump ? { scale: [1, 1.08, 1], rotate: [0, -4, 4, 0] } : {}} transition={{ duration: 0.45 }}>
            <Pet color={pet.color} stage={snap.stage} mood="happy" size={180} look={look} />
          </motion.div>
        </div>
        <div className="glass flex items-start gap-2 rounded-3xl p-3" aria-live="polite">
          <p className="font-display flex-1 text-lg leading-snug text-slate-700">{line}</p>
          <SpeakButton text={line} />
        </div>
        <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="꾸밀 곳">
          {PARTS.map((p) => (
            <button
              key={p.part}
              type="button"
              role="tab"
              aria-selected={part === p.part}
              onClick={() => {
                setPart(p.part);
                setPage(0);
              }}
              className={`font-display min-h-14 rounded-2xl text-lg ${part === p.part ? "bg-violet-500 text-white shadow" : "bg-white/80 text-slate-600"}`}
            >
              {p.emoji} {p.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="고르기">
          {shown.map((d) => {
            const earned = isEarned(d, snap);
            const wearing = outfit[d.part] === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => choose(d)}
                aria-pressed={wearing}
                aria-label={`${d.label}${earned ? (wearing ? ", 하고 있어요" : "") : ", 아직이에요"}`}
                className={`chunky flex min-h-28 flex-col items-center justify-center gap-1 rounded-3xl px-1 [--chunky:#e2e8f0] ${
                  wearing ? "bg-amber-100 ring-4 ring-amber-300" : "bg-white"
                } ${earned ? "" : "opacity-50 grayscale"}`}
              >
                <span className="text-4xl" aria-hidden style={d.hat ? { color: d.hat.top } : undefined}>
                  {d.hat ? <HatSwatch top={d.hat.top} rim={d.hat.rim} /> : d.icon}
                </span>
                <span className="font-display text-sm leading-tight text-slate-700">{earned ? d.label : "🌱 아직"}</span>
              </button>
            );
          })}
        </div>
        {pages > 1 && (
          <nav className="flex items-center justify-between gap-3" aria-label="넘기기">
            <button type="button" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="min-h-14 min-w-24 rounded-full bg-white px-4 text-xl font-bold shadow-sm disabled:opacity-30">
              ◀ 앞
            </button>
            <span className="text-lg text-slate-600">
              {page + 1} / {pages}
            </span>
            <button type="button" onClick={() => setPage((p) => Math.min(pages - 1, p + 1))} disabled={page >= pages - 1} className="min-h-14 min-w-24 rounded-full bg-white px-4 text-xl font-bold shadow-sm disabled:opacity-30">
              다음 ▶
            </button>
          </nav>
        )}
      </div>
    </GameShell>
  );
}

function HatSwatch({ top, rim }: { top: string; rim: string }) {
  return (
    <svg viewBox="0 0 60 40" width="52" height="36" aria-hidden>
      <path d="M10 28 C10 4 50 4 50 28 C42 24 18 24 10 28Z" fill={top} />
      <path d="M4 30 C20 22 40 22 56 30 C56 34 52 36 48 35 C36 30 24 30 12 35 C8 36 4 34 4 30Z" fill={rim} />
    </svg>
  );
}
