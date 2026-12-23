"use client";

/**
 * 「썰매 대소동」 화면: 언덕 고르기 → 짧은 이야기 → 썰매 고르기 → 직접 몰기 → 눈 더미에 쿵! → 끝 인사.
 * 손가락을 옆으로 밀면 움직이고, 톡 하면 폴짝. 시간 제한·점수·실패가 없다(lib/sled.ts).
 */

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import MyPet from "@/components/game/MyPet";
import Pet from "@/components/game/Pet";
import RewardPanel from "@/components/game/RewardPanel";
import { SpeakButton } from "@/components/ui";
import { playBgm } from "@/lib/bgm";
import { castLook, CHARACTERS, type CastId } from "@/lib/cast";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { COURSES, courseOpen, hop, RIDES, sledKey, songNote, startSim, steer, type Course, type Line, type RideId, type SledEvent } from "@/lib/sled";
import { useAppStore, useHydrated } from "@/lib/store";
import { speak, speakAs, stopSpeaking } from "@/lib/tts";
import type { SledRun } from "./SledScene";

const SledScene = dynamic(() => import("./SledScene"), { ssr: false });

type View = "pick" | "intro" | "ride" | "run" | "outro" | "end";

/** 태워 줬을 때 하는 말(짧게, 웃기게) */
const HOP_ON: Partial<Record<CastId, string>> = {
  popo: "삐약! 꽉 잡았어!",
  tori: "깡총! 선배도 탄다!",
  hotteok: "어흥! 간식 칸은 어디야?",
  kkokkal: "포항항! 모자 날아간다!",
  ttaeng: "땡! 출발!",
  nabi: "냐옹! 꼬리 조심!",
  nuri: "허허, 할아버지도 한번!",
  bangah: "아이고, 신난다!",
};
const BONK = ["으악, 눈사람이 됐다!", "코가 당근이야!", "안녕? 난 눈사람이야!", "차가워! 히히히!"];

const PILL = "chunky font-display flex min-h-16 items-center justify-center gap-2 rounded-3xl px-4 text-xl";
const GO = `${PILL} btn-shine bg-gradient-to-b from-lime-300 to-emerald-500 text-2xl text-white [--chunky:#2b8a3e]`;

export default function SledClient() {
  const hydrated = useHydrated();
  const pet = useAppStore((s) => s.pet);
  const seen = useAppStore((s) => s.storySeen);
  const reduce = Boolean(useReducedMotion());
  const [course, setCourse] = useState<Course>(COURSES[0]);
  const [view, setView] = useState<View>("pick");
  const [ride, setRide] = useState<RideId>("wood");
  const [line, setLine] = useState(0);
  const [round, setRound] = useState(0);
  const [riders, setRiders] = useState<CastId[]>([]);
  const [coins, setCoins] = useState(0);
  const [shout, setShout] = useState<{ who: CastId | "pet"; text: string; at: number } | null>(null);
  const [first, setFirst] = useState(false);
  const [guide, setGuide] = useState(true);
  const run = useRef<SledRun>({ sim: startSim(), running: false, endAt: 0 });
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = useCallback((ms: number, fn: () => void) => void timers.current.push(setTimeout(fn, ms)), []);
  const hopK = RIDES.find((r) => r.id === ride)!.hop;

  useEffect(() => {
    const list = timers.current;
    playBgm("minigame");
    return () => {
      list.forEach(clearTimeout);
      stopSpeaking();
    };
  }, []);

  const say = useCallback(
    (who: CastId | "pet", text: string) => {
      const at = performance.now();
      setShout({ who, text, at });
      speakAs(who, text);
      later(1700, () => setShout((s) => (s?.at === at ? null : s)));
    },
    [later],
  );

  const onEvents = useCallback(
    (list: SledEvent[]) => {
      const m = run.current.sim;
      for (const e of list) {
        if (e.t === "coin") {
          playSfx("xylo", songNote(m.coins - 1));
          setCoins(m.coins);
        } else if (e.t === "friend") {
          const who = course.items[e.i!].who!;
          playSfx("yay");
          setRiders([...m.riders]);
          say(who, HOP_ON[who] ?? "야호!");
        } else if (e.t === "crash") {
          playSfx("boing");
          later(120, () => playSfx("pop"));
          say("pet", BONK[e.i! % BONK.length]);
        } else if (e.t === "ramp") {
          playSfx("jump");
          later(90, () => playSfx("whoosh"));
        } else if (e.t === "land") playSfx("bounce");
        else if (e.t === "boost") playSfx("slide");
        else if (e.t === "caught") {
          playSfx("drum");
          say("pet", "데굴데굴! 눈덩이 속이야!");
        } else if (e.t === "finish") {
          playSfx("drum");
          later(80, () => playSfx("splash"));
          later(1700, () => playSfx("pop"));
          later(2300, () => playSfx("cheer"));
          stopSpeaking();
          setShout(null);
          // 못 태운 친구도 배로 미끄러져 와서 끝에는 다 같이 있다
          setRiders(course.items.filter((i) => i.kind === "friend").map((i) => i.who!));
          setFirst(useAppStore.getState().finishFun(sledKey(course.id)));
          later(4600, () => {
            setLine(0);
            setView("outro");
          });
        }
      }
    },
    [course, later, say],
  );

  const reset = (c: Course, next: View) => {
    timers.current.forEach(clearTimeout);
    timers.current.length = 0;
    run.current = { sim: startSim(), running: false, endAt: 0 };
    stopSpeaking();
    setCourse(c);
    setRound((n) => n + 1);
    setRiders([]);
    setCoins(0);
    setShout(null);
    setLine(0);
    setView(next);
  };
  const go = (id: RideId) => {
    setRide(id);
    setView("run");
    setGuide(true);
    playSfx("whistle");
    speak("손가락을 옆으로 밀면 썰매가 움직여! 톡 하면 폴짝!");
    later(700, () => {
      run.current.running = true;
    });
    later(6500, () => setGuide(false));
  };

  // 키보드로도 몰 수 있다
  useEffect(() => {
    if (view !== "run") return;
    const key = (e: KeyboardEvent) => {
      const m = run.current.sim;
      if (e.key === "ArrowLeft") steer(m, -1.1);
      else if (e.key === "ArrowRight") steer(m, 1.1);
      else if (e.key === " " || e.key === "ArrowUp") {
        if (e.target instanceof HTMLElement && e.target.closest("a,button")) return;
        e.preventDefault();
        if (hop(m, hopK)) playSfx("jump");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [view, hopK]);

  if (!hydrated) return <div className="min-h-dvh bg-sky-200" aria-busy="true" />;
  if (!pet)
    return (
      <div className="grid min-h-dvh place-items-center bg-sky-200 p-6">
        <Link href="/" className={GO}>
          🥚 알부터 만나러 가기 ▶
        </Link>
      </div>
    );

  const crew = course.items.filter((i) => i.kind === "friend").map((i) => i.who!);
  const lines = view === "outro" ? course.outro : course.intro;
  const now = lines[Math.min(line, lines.length - 1)];
  const nextLine = () => {
    playSfx("pop");
    if (line + 1 < lines.length) setLine(line + 1);
    else setView(view === "outro" ? "end" : "ride");
  };
  const upcoming = COURSES[course.no];

  return (
    <div className="fixed inset-0 overflow-hidden bg-sky-200 select-none">
      <div className="absolute inset-0">
        <SledScene key={round} course={course} ride={ride} runRef={run} reduce={reduce} hopK={hopK} onEvents={onEvents} />
      </div>

      {view === "run" && (
        <div
          className="absolute inset-0 z-10"
          style={{ touchAction: "none" }}
          data-testid="sled-pad"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, moved: 0 };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const dx = e.clientX - d.x;
            d.moved += Math.abs(dx);
            d.x = e.clientX;
            // 화면 폭의 2/3만 밀어도 끝에서 끝까지
            steer(run.current.sim, (dx / Math.min(520, window.innerWidth)) * 11);
            if (d.moved > 40) setGuide(false);
          }}
          onPointerUp={() => {
            if (drag.current && drag.current.moved < 12 && hop(run.current.sim, hopK)) playSfx("jump");
            drag.current = null;
          }}
          onPointerCancel={() => (drag.current = null)}
        />
      )}

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 mx-auto flex max-w-md items-start gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        <Link href="/" onClick={() => playSfx("pop")} className="chunky font-display pointer-events-auto flex min-h-14 items-center rounded-2xl bg-white px-3 text-lg text-slate-700 [--chunky:#e2e8f0]">
          🏡 마을
        </Link>
        <span className="flex-1" />
        {view === "run" && (
          <div className="flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 shadow-md" role="img" aria-label={`태운 친구 ${riders.length}명, 모은 ${course.coinName} ${coins}개`}>
            {crew.map((w) => {
              const c = CHARACTERS[w];
              return <Pet key={w} color={c.color} species={c.species} stage={2} size={38} animate={false} silhouette={!riders.includes(w)} look={castLook(w, localDateKey())} />;
            })}
          </div>
        )}
      </div>

      {/* 달리는 중 외침 */}
      <AnimatePresence>
        {view === "run" && shout && (
          <motion.div
            key={shout.at}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-x-0 top-[17%] z-20 flex justify-center px-4"
          >
            <p className="font-display rounded-3xl bg-white px-5 py-3 text-2xl text-slate-800 shadow-xl">{shout.text}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {view === "run" && guide && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[12%] z-20 flex flex-col items-center gap-2" aria-hidden>
          <motion.span className="text-7xl drop-shadow-lg" animate={reduce ? undefined : { x: [-70, 70, -70] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}>
            👆
          </motion.span>
          <p className="font-display rounded-full bg-white/95 px-5 py-2 text-xl text-slate-700 shadow-lg">◀ 옆으로 밀기 ▶ · 톡 하면 폴짝!</p>
        </div>
      )}

      {/* 언덕 고르기 */}
      {view === "pick" && (
        <Sheet>
          <Say text="썰매 대소동! 어느 언덕으로 갈까?" />
          <div className="mt-3 flex flex-col gap-2">
            {COURSES.map((c) => {
              const open = courseOpen(seen, c);
              const done = seen.includes(sledKey(c.id));
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-disabled={!open}
                  onClick={() => {
                    if (!open) {
                      playSfx("boing");
                      speak("앞 언덕을 먼저 타면 열려!");
                      return;
                    }
                    playSfx("pop");
                    reset(c, "intro");
                  }}
                  className={`${PILL} min-h-20 justify-start ${open ? "bg-white text-slate-700 [--chunky:#cbd5e1]" : "bg-slate-100 text-slate-500 [--chunky:#cbd5e1]"}`}
                >
                  <span className="text-4xl" aria-hidden>
                    {open ? c.emoji : "🔒"}
                  </span>
                  <span className="flex-1 text-left leading-tight">
                    {c.title}
                    {!open && <span className="block text-base">앞 언덕을 타면 열려</span>}
                  </span>
                  {done && <span className="text-base text-emerald-600">타 봤어 ✔</span>}
                </button>
              );
            })}
          </div>
        </Sheet>
      )}

      {/* 이야기(앞·뒤) */}
      {(view === "intro" || view === "outro") && <Talk key={`${view}-${line}`} line={now} reduce={reduce} last={line + 1 >= lines.length} onNext={nextLine} />}

      {/* 썰매 고르기 */}
      {view === "ride" && (
        <Sheet>
          <Say text="무엇을 타고 갈까?" />
          <div className="mt-3 grid grid-cols-3 gap-2">
            {RIDES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => go(r.id)}
                aria-label={r.name}
                className="chunky font-display flex min-h-36 flex-col items-center justify-center gap-2 rounded-3xl bg-gradient-to-b from-white to-amber-50 px-1 text-lg text-slate-700 [--chunky:#f5b041]"
              >
                <motion.span className="text-6xl" aria-hidden animate={reduce ? undefined : { rotate: [-6, 6, -6] }} transition={{ duration: 1.4, repeat: Infinity }}>
                  {r.emoji}
                </motion.span>
                {r.name}
              </button>
            ))}
          </div>
        </Sheet>
      )}

      {view === "end" && (
        <Sheet>
          <Say text={coins > 0 ? `신나게 달렸다! ${course.coinName}도 ${coins}개 주웠어!` : "신나게 달렸다! 친구들도 다 모였어!"} />
          {first && (
            <div className="mt-2">
              <RewardPanel stars={1} />
            </div>
          )}
          <div className="mt-3 flex flex-col gap-2">
            {upcoming ? (
              <button type="button" onClick={() => reset(upcoming, "intro")} className={GO}>
                {upcoming.emoji} 다음 언덕 가자! ▶
              </button>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => reset(course, "ride")} className={`${PILL} bg-gradient-to-b from-amber-300 to-orange-400 text-white [--chunky:#d9771c]`}>
                🛷 또 탈래!
              </button>
              <Link href="/" onClick={() => playSfx("pop")} className={`${PILL} bg-white text-slate-600 [--chunky:#e2e8f0]`}>
                🏡 마을로
              </Link>
            </div>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function Sheet({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-x-0 bottom-[calc(14px+env(safe-area-inset-bottom))] z-20 px-3">
      <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="glass-strong mx-auto max-w-md rounded-[30px] p-4 shadow-2xl">
        {children}
      </motion.div>
    </div>
  );
}

function Say({ text }: { text: string }) {
  useEffect(() => void speak(text), [text]);
  return (
    <div className="flex items-center gap-2">
      <p className="font-display flex-1 text-2xl leading-snug text-slate-700">{text}</p>
      <SpeakButton text={text} />
    </div>
  );
}

/** 큰 얼굴이 나오는 대화. 어디를 눌러도 넘어간다 */
function Talk({ line, last, reduce, onNext }: { line: Line; last: boolean; reduce: boolean; onNext: () => void }) {
  const name = useAppStore((s) => s.pet?.name ?? "펫");
  const c = line.who === "pet" ? null : CHARACTERS[line.who];
  useEffect(() => void speakAs(line.who, line.text), [line]);
  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-end px-3 pb-[calc(14px+env(safe-area-inset-bottom))]" onClick={onNext}>
      <div className="mx-auto w-full max-w-md">
        <motion.div initial={reduce ? false : { y: 60, scale: 0.7, rotate: -8 }} animate={{ y: 0, scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 13 }} className="-mb-5 ml-2 w-fit">
          {c ? <Pet color={c.color} species={c.species} stage={2} mood="surprised" size={190} look={castLook(c.id, localDateKey())} /> : <MyPet size={190} mood="cheer" minStage={1} />}
        </motion.div>
        <div className="glass-strong relative rounded-[30px] p-4 pt-6 shadow-2xl">
          <span className="font-display absolute -top-4 left-5 rounded-full bg-violet-500 px-4 py-1 text-lg text-white shadow">{c?.name ?? name}</span>
          <div className="flex items-start gap-2">
            <p className="font-display min-h-20 flex-1 text-2xl leading-snug text-slate-800" aria-live="polite">
              {line.text}
            </p>
            <span onClick={(e) => e.stopPropagation()}>
              <SpeakButton text={line.text} who={line.who} />
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNext();
            }}
            className={`${GO} mt-2 w-full`}
          >
            {last ? "좋아! ▶" : "다음 ▶"}
          </button>
        </div>
      </div>
    </div>
  );
}
