"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import GameShell from "@/components/game/GameShell";
import MyPet from "@/components/game/MyPet";
import { useMouth } from "@/components/game/useMouth";
import { BigButton, SpeakButton } from "@/components/ui";
import { trackPointer } from "@/lib/pointer";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak, speakToy, stopSpeaking } from "@/lib/tts";
import { dialVoice, HIDDEN, hiddenAt, hiddenKey, TONES, TOY_LINES, type Dial, type HiddenVoice } from "@/lib/voice-play";

const clamp1 = (v: number) => Math.min(1, Math.max(-1, v));
const HOW = "내 펫을 잡고 끌어 봐! 위로 가면 커다란 목소리, 아래로 가면 조그만 목소리. 옆으로 가면 느려지고 빨라져!";
/** 돌림 합창: 앞 목소리가 끝나기 조금 전에 다음 목소리가 들어온다 */
const OVERLAP = -420;

/** 펫을 끌어 몸집·빠르기를 바꾸고, 놓으면 그 목소리로 말한다. 숨은 목소리 여섯을 찾으면 다 같이 합창 */
export default function MagicBox({ onHome }: { onHome: () => void }) {
  const reduce = useReducedMotion() ?? false;
  const seen = useAppStore((s) => s.storySeen);
  const mark = useAppStore((s) => s.markStorySeen);
  const finishFun = useAppStore((s) => s.finishFun);
  const [dial, setDial] = useState<Dial>({ x: 0, y: 0, tone: "plain" });
  const [held, setHeld] = useState(false);
  const [k, setK] = useState(0);
  const [news, setNews] = useState<HiddenVoice | null>(null);
  /** 합창 중에 지금 나오는 모습들 */
  const [choir, setChoir] = useState(false);
  const pad = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const live = useRef(dial);
  const stopDrag = useRef<(() => void) | null>(null);
  const line = TOY_LINES[k % TOY_LINES.length];
  const found = HIDDEN.filter((h) => seen.includes(hiddenKey(h.id)));
  const here = hiddenAt(dial);
  const all = found.length === HIDDEN.length;
  useMouth(face, !reduce);

  useEffect(() => {
    const t = setTimeout(() => speak(HOW), 500);
    return () => {
      clearTimeout(t);
      stopDrag.current?.();
      stopSpeaking();
    };
  }, []);

  const say = useCallback(
    (d: Dial, text: string) => {
      setChoir(false);
      const hit = hiddenAt(d);
      const fresh = hit && !useAppStore.getState().storySeen.includes(hiddenKey(hit.id)) ? hit : null;
      const done = () => {
        if (!fresh) return;
        mark(hiddenKey(fresh.id));
        setNews(fresh);
        playSfx("discover");
        speak(fresh.cheer);
      };
      if (!speakToy([{ text, voice: dialVoice(d) }], done)) done();
    },
    [mark],
  );

  const move = (d: Partial<Dial>) => {
    const n = { ...live.current, ...d };
    // 숨은 목소리 자리를 지날 때 톡
    if (hiddenAt(n)?.id !== hiddenAt(live.current)?.id) playSfx("tick");
    live.current = n;
    setDial(n);
    return n;
  };
  const grab = (e: RPointerEvent) => {
    if (e.button > 0 || !pad.current) return;
    e.preventDefault();
    stopSpeaking();
    stopDrag.current?.();
    setNews(null);
    setHeld(true);
    playSfx("squeak");
    const box = pad.current.getBoundingClientRect();
    const to = (p: { clientX: number; clientY: number }) => ({
      x: clamp1(((p.clientX - box.left) / box.width - 0.5) * 2.5),
      y: clamp1((0.5 - (p.clientY - box.top) / box.height) * 2.5),
    });
    const drop = () => {
      setHeld(false);
      stopDrag.current = null;
      playSfx("boing");
      say(live.current, line.text);
    };
    stopDrag.current = trackPointer(e.pointerId, { move: (p) => void move(to(p)), up: drop, cancel: drop });
  };
  const keys = (e: KeyboardEvent) => {
    const step: Record<string, [number, number]> = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, 0.25], ArrowDown: [0, -0.25] };
    const s = step[e.key];
    if (s) {
      e.preventDefault();
      move({ x: clamp1(live.current.x + s[0]), y: clamp1(live.current.y + s[1]) });
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      say(live.current, line.text);
    }
  };
  const chorus = () => {
    setNews(null);
    setChoir(true);
    playSfx("fanfare");
    const first = finishFun("voice:choir");
    speakToy(
      HIDDEN.map((h) => ({ text: line.text, voice: dialVoice(h.dial), gapAfter: OVERLAP })),
      () => {
        setChoir(false);
        if (first) speak("와! 여섯 목소리가 한꺼번에! 너는 목소리 마술사야!");
      },
    );
  };

  // 커질수록 판 밖으로 나가지 않게 가운데 쪽으로
  const scale = dial.y >= 0 ? 1 + dial.y * 0.5 : 1 + dial.y * 0.45;
  const reach = 37 - Math.max(0, dial.y) * 15;
  return (
    <GameShell focus>
      <div className="flex flex-1 flex-col gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={onHome} aria-label="목소리 놀이로 돌아가기" className="chunky grid size-14 shrink-0 place-items-center rounded-full bg-white text-2xl text-slate-700 [--chunky:#e2e8f0]">
            ◀
          </button>
          <h1 className="font-display flex-1 text-2xl text-slate-700">목소리 요술 상자</h1>
          <SpeakButton text={HOW} />
        </div>

        {/* 할 말 */}
        <div className="flex items-center gap-2">
          <p className="font-display min-w-0 flex-1 rounded-3xl bg-white px-4 py-3 text-xl leading-snug break-keep text-slate-800 shadow-sm" aria-live="polite">
            <span aria-hidden>{line.emoji} </span>
            {line.text}
          </p>
          <button
            type="button"
            onClick={() => {
              playSfx("page");
              const n = k + 1;
              setK(n);
              say(live.current, TOY_LINES[n % TOY_LINES.length].text);
            }}
            aria-label="다른 말 하기"
            className="chunky grid size-16 shrink-0 place-items-center rounded-3xl bg-white text-3xl [--chunky:#e2e8f0]"
          >
            🎲
          </button>
        </div>

        {/* 끄는 판 */}
        <div ref={pad} className="relative min-h-64 flex-1 touch-none select-none overflow-hidden rounded-[32px] bg-gradient-to-b from-sky-300 via-violet-200 to-lime-200 shadow-[inset_0_0_0_4px_rgba(255,255,255,.7)]">
          <span aria-hidden className="absolute left-1/2 top-2 -translate-x-1/2 text-4xl">⛰️</span>
          <span aria-hidden className="absolute bottom-2 left-1/2 -translate-x-1/2 text-3xl">🐜</span>
          <span aria-hidden className="absolute left-2 top-1/2 -translate-y-1/2 text-4xl">🐢</span>
          <span aria-hidden className="absolute right-2 top-1/2 -translate-y-1/2 -scale-x-100 text-4xl">🐇</span>
          {choir ? (
            <div className="absolute inset-0 grid grid-cols-3 place-items-center p-3" aria-hidden>
              {HIDDEN.map((h, i) => (
                <motion.span key={h.id} className="relative" animate={reduce ? undefined : { y: [0, -16, 0], rotate: [-6, 6, -6] }} transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.12 }}>
                  <MyPet size={h.dial.y > 0.5 ? 104 : h.dial.y < -0.5 ? 52 : 78} mood="cheer" minStage={1} animate={false} />
                  <span className="absolute -right-2 -top-2 text-3xl">{h.emoji}</span>
                </motion.span>
              ))}
            </div>
          ) : (
            <div className="absolute" style={{ left: `${50 + dial.x * reach}%`, top: `${54 - dial.y * (dial.y > 0 ? 3 : 26)}%`, transform: "translate(-50%,-50%)" }}>
              <motion.div
                ref={face}
                role="button"
                tabIndex={0}
                aria-label="내 펫. 끌어서 목소리를 바꿔 봐"
                onPointerDown={grab}
                onKeyDown={keys}
                animate={{ scaleX: scale, scaleY: held && !reduce ? scale * 1.08 : scale, rotate: held && !reduce ? dial.x * 14 : 0 }}
                transition={{ type: "spring", stiffness: 320, damping: held ? 24 : 9 }}
                className="relative cursor-grab touch-none rounded-full p-2 focus-visible:outline-4 focus-visible:outline-amber-500"
              >
                <MyPet size={124} mood={held ? "surprised" : dial.tone === "robot" ? "idle" : "happy"} minStage={1} talking animate={!held} />
                <AnimatePresence>
                  {here && (
                    <motion.span key={here.id} aria-hidden initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="pointer-events-none absolute -right-1 -top-2 text-5xl drop-shadow">
                      {found.includes(here) || held ? here.emoji : "❔"}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>
          )}
          <AnimatePresence>
            {news && (
              <motion.p initial={{ y: dial.y < 0 ? -40 : 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} role="status" className={`font-display pointer-events-none absolute inset-x-3 ${dial.y < 0 ? "top-3" : "bottom-3"} rounded-3xl bg-amber-200 px-4 py-2 text-center text-xl text-amber-900 shadow-lg`}>
                {news.emoji} {news.name} 목소리 발견!
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* 말투 */}
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="말투">
          {TONES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={dial.tone === t.id}
              onClick={() => {
                playSfx("click");
                setNews(null);
                say(move({ tone: t.id }), line.text);
              }}
              className={`chunky font-display flex min-h-16 flex-col items-center justify-center rounded-3xl text-lg leading-tight text-slate-700 [--chunky:#d8cdf0] ${dial.tone === t.id ? "bg-violet-300" : "bg-white"}`}
            >
              <span aria-hidden className="text-2xl leading-none">
                {t.emoji}
              </span>
              {t.label}
            </button>
          ))}
        </div>

        {/* 찾은 목소리 */}
        <ul className="grid grid-cols-6 gap-1" aria-label={`숨은 목소리 ${HIDDEN.length}개 가운데 ${found.length}개 찾음`}>
          {HIDDEN.map((h) => {
            const got = found.includes(h);
            return (
              <li key={h.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (got) {
                      playSfx("pop");
                      say(move(h.dial), line.text);
                    } else speak(`힌트! ${h.hint}.`);
                  }}
                  aria-label={got ? `${h.name} 목소리로 말하기` : `못 찾은 목소리. 힌트: ${h.hint}`}
                  className={`grid min-h-14 w-full place-items-center rounded-2xl text-3xl ${got ? "bg-white shadow-sm" : "bg-slate-300/50"}`}
                >
                  <span className={got ? "" : "opacity-30 brightness-0"}>{h.emoji}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {all && (
          <BigButton onClick={chorus} color="btn-shine bg-gradient-to-b from-pink-300 to-fuchsia-500 text-white" className="justify-center">
            🎶 여섯 목소리 합창!
          </BigButton>
        )}
      </div>
    </GameShell>
  );
}
