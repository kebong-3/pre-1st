"use client";

import { motion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import GameShell from "@/components/game/GameShell";
import Pet from "@/components/game/Pet";
import MiniGamePlayer from "@/components/minigame/MiniGamePlayer";
import { BigButton, Speakable } from "@/components/ui";
import { minigameById, radioEpisodes } from "@/lib/content";
import { stageFromXp, XP } from "@/lib/pet";
import { extraWaitMs, subtitleMs } from "@/lib/radio";
import { speak, stopSpeaking } from "@/lib/tts";
import { useAppStore, useHydrated } from "@/lib/store";
import type { RadioEpisode } from "@/lib/schema";

const PAGE = 3;

export default function RadioClient() {
  const hydrated = useHydrated();
  const radioDone = useAppStore((s) => s.radioDone);
  const [page, setPage] = useState(0);
  const [epId, setEpId] = useState<string | null>(null);

  useLayoutEffect(
    () => () => {
      stopSpeaking();
      setEpId(null);
    },
    [],
  );

  if (!hydrated) {
    return (
      <GameShell>
        <div className="font-display flex flex-1 items-center justify-center text-2xl text-slate-600">준비하고 있어요…</div>
      </GameShell>
    );
  }

  const ep = radioEpisodes.find((e) => e.id === epId);
  if (ep) return <Player key={ep.id} ep={ep} onClose={() => setEpId(null)} />;

  const pages = Math.ceil(radioEpisodes.length / PAGE);
  const shown = radioEpisodes.slice(page * PAGE, page * PAGE + PAGE);
  return (
    <GameShell>
      <div className="flex flex-1 flex-col gap-4">
        <Speakable as="h1" text="📻 펫 라디오" speakText="펫 라디오. 어떤 이야기를 들어 볼까?" className="font-display text-3xl text-slate-700" />
        <div className="flex flex-col gap-3" role="group" aria-label="라디오 고르기">
          {shown.map((e) => (
            <BigButton key={e.id} onClick={() => setEpId(e.id)} className="min-h-24 justify-between">
              <span className="flex items-center gap-3">
                <span className="text-4xl" aria-hidden>
                  {e.emoji}
                </span>
                <span className="font-display text-2xl">{e.title}</span>
              </span>
              {radioDone.includes(e.id) && (
                <span className="text-lg text-slate-500" role="img" aria-label="들었어">
                  ✅
                </span>
              )}
            </BigButton>
          ))}
        </div>
        {pages > 1 && (
          <nav className="mt-auto flex items-center justify-between gap-3" aria-label="이야기 넘기기">
            <button type="button" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="min-h-14 min-w-28 rounded-full bg-white px-5 text-xl font-bold shadow-sm disabled:opacity-30">
              ◀ 앞
            </button>
            <span className="text-lg text-slate-600">
              {page + 1} / {pages}
            </span>
            <button type="button" onClick={() => setPage((p) => Math.min(pages - 1, p + 1))} disabled={page >= pages - 1} className="min-h-14 min-w-28 rounded-full bg-white px-5 text-xl font-bold shadow-sm disabled:opacity-30">
              다음 ▶
            </button>
          </nav>
        )}
      </div>
    </GameShell>
  );
}

type Phase = "listen" | "game" | "done";

function Player({ ep, onClose }: { ep: RadioEpisode; onClose: () => void }) {
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const finishRadio = useAppStore((s) => s.finishRadio);
  const [line, setLine] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [phase, setPhase] = useState<Phase>("listen");
  /** 재생 세대: 멈추거나 넘길 때마다 올려서 늦게 온 onEnd·타이머를 무시 */
  const gen = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lineRefs = useRef<(HTMLLIElement | null)[]>([]);
  const game = ep.minigameId ? minigameById.get(ep.minigameId) : undefined;

  const halt = useCallback(() => {
    gen.current++;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    stopSpeaking();
  }, []);

  const finish = useCallback(() => {
    halt();
    setPlaying(false);
    finishRadio(ep.id);
    setPhase(game ? "game" : "done");
    window.scrollTo({ top: 0 });
  }, [halt, finishRadio, ep.id, game]);

  const playFrom = useCallback(
    (start: number) => {
      halt();
      const my = gen.current;
      setPlaying(true);
      const run = (i: number) => {
        if (gen.current !== my) return;
        setLine(i);
        const started = Date.now();
        let moved = false;
        const advance = () => {
          if (gen.current !== my || moved) return;
          moved = true;
          timer.current = null;
          if (i + 1 < ep.lines.length) run(i + 1);
          else finish();
        };
        const ok = speak(ep.lines[i], "ko-KR", {
          onEnd: () => {
            if (gen.current !== my) return;
            const wait = extraWaitMs(ep.lines[i], Date.now() - started);
            if (wait > 0) timer.current = setTimeout(advance, wait);
            else advance();
          },
        }, "dj");
        // 음성이 없으면 자막만으로 글자 수에 맞춰 넘어간다
        if (!ok) {
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(advance, subtitleMs(ep.lines[i]));
        }
      };
      run(start);
    },
    [ep.lines, finish, halt],
  );

  // 화면을 떠나면 반드시 멈춘다
  useEffect(() => halt, [halt]);

  useEffect(() => {
    lineRefs.current[line]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [line]);

  const stage = stageFromXp(xp);

  if (phase === "game" && game) {
    return (
      <GameShell>
        <div className="flex flex-1 flex-col gap-4">
          <p className="font-display w-fit rounded-full bg-white/80 px-4 py-1 text-lg text-slate-600">
            {ep.emoji} {ep.title} · 들은 이야기로 놀이 한 판!
          </p>
          <MiniGamePlayer game={game} nextLabel="다 했어! ✨" onNext={() => setPhase("done")} />
        </div>
      </GameShell>
    );
  }

  if (phase === "done") {
    return (
      <GameShell>
        <div className="flex flex-1 flex-col items-center gap-5 text-center">
          <Speakable as="h1" text={`「${ep.title}」 끝까지 들었어!`} className="font-display text-3xl text-slate-700" />
          {pet && <Pet color={pet.color} species={pet.species} stage={stage} mood="cheer" size={160} />}
          <p className="font-display rounded-full bg-emerald-100 px-4 py-1 text-xl text-emerald-700">🌱 처음 들으면 +{XP.radio} 성장</p>
          <div className="mt-auto flex w-full flex-col gap-3">
            <BigButton color="bg-amber-300" className="justify-center" onClick={onClose}>
              다른 이야기 듣기
            </BigButton>
            <BigButton href="/" className="justify-center">
              🏠 홈으로
            </BigButton>
          </div>
        </div>
      </GameShell>
    );
  }

  return (
    <GameShell>
      <div className="flex flex-1 flex-col gap-4">
        <div className="relative flex h-40 items-end justify-center overflow-hidden rounded-[28px] bg-gradient-to-br from-violet-200 to-sky-200 shadow-[0_8px_24px_rgba(40,30,90,.15)]">
          <span className="font-display absolute top-3 left-4 rounded-full bg-white/85 px-3 text-lg text-slate-700">
            📻 {ep.emoji} {ep.title}
          </span>
          <span className={`absolute top-3 right-4 rounded-full px-3 text-base font-bold ${playing ? "bg-rose-400 text-white" : "bg-white/80 text-slate-500"}`}>
            {playing ? "● ON AIR" : "쉬는 중"}
          </span>
          {pet && (
            <motion.div animate={playing ? { y: [0, -6, 0] } : {}} transition={{ repeat: Infinity, duration: 0.8 }}>
              <Pet color={pet.color} species={pet.species} stage={stage} mood={playing ? "happy" : "idle"} size={110} animate={false} />
            </motion.div>
          )}
        </div>
        <ol className="glass flex max-h-[42vh] flex-col gap-2 overflow-y-auto rounded-[28px] p-3" aria-label="자막">
          {ep.lines.map((t, i) => (
            <li
              key={i}
              ref={(el) => {
                lineRefs.current[i] = el;
              }}
              aria-current={i === line ? "true" : undefined}
              className={`font-display rounded-2xl px-3 py-2 text-xl leading-relaxed transition-colors ${
                i === line ? "bg-amber-100 text-slate-800 shadow-sm" : i < line ? "text-slate-400" : "text-slate-600"
              }`}
            >
              {t}
            </li>
          ))}
        </ol>
        <div className="mt-auto flex gap-3">
          <button
            type="button"
            onClick={() => {
              if (playing) {
                halt();
                setPlaying(false);
              } else playFrom(line);
            }}
            className={`chunky font-display min-h-16 flex-[2] rounded-3xl text-2xl ${playing ? "bg-sky-200 [--chunky:#7cb8e0]" : "bg-amber-300 [--chunky:#d9a21c]"}`}
          >
            {playing ? "⏸ 잠깐 멈춤" : line === 0 ? "▶ 듣기" : "▶ 이어 듣기"}
          </button>
          <button
            type="button"
            onClick={() => {
              const wasPlaying = playing;
              if (line + 1 >= ep.lines.length) {
                finish();
                return;
              }
              if (wasPlaying) playFrom(line + 1);
              else {
                halt();
                setLine(line + 1);
              }
            }}
            className="chunky font-display min-h-16 flex-1 rounded-3xl bg-white text-xl [--chunky:#e2e8f0]"
          >
            {line + 1 >= ep.lines.length ? "끝 ✨" : "다음 줄 ▶"}
          </button>
        </div>
      </div>
    </GameShell>
  );
}
