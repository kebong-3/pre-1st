"use client";

/** 학교 한 주: 요일 고르기 → 종소리와 시계 → 학교 안을 걸어 다니는 한 교시 → … → 하루 끝 도장 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import MyPet from "@/components/game/MyPet";
import AnalogClock from "@/components/minigame/AnalogClock";
import StageClient from "@/components/stage/StageClient";
import { SpeakButton } from "@/components/ui";
import { playBgm } from "@/lib/bgm";
import { nextDayIndex, periodKey, periodStage, resumePeriod, SCHOOL_WEEK, type SchoolDay } from "@/lib/school-week";
import { playSfx } from "@/lib/sfx";
import { useAppStore, useHydrated } from "@/lib/store";
import { speakAs, stopSpeaking } from "@/lib/tts";

type View = { at: "pick" } | { at: "bell" | "play"; day: number; n: number } | { at: "end"; day: number; liked: number | null };
const GREEN = "chunky font-display btn-shine flex min-h-20 w-full items-center justify-center gap-2 rounded-[28px] bg-gradient-to-b from-lime-300 to-emerald-500 px-4 text-2xl text-white [--chunky:#2b8a3e]";
const WHITE = "chunky font-display flex min-h-16 items-center justify-center gap-2 rounded-[24px] bg-white px-4 text-xl text-slate-700 [--chunky:#e2e8f0]";
const clockText = (t: { hour: number; minute: number }) => `${t.hour}시${t.minute ? " 30분" : ""}`;

export default function WeekClient() {
  const hydrated = useHydrated();
  if (!hydrated) return <main className="font-display fixed inset-0 grid place-items-center bg-amber-50 text-2xl text-slate-600">🏫 학교 가는 중…</main>;
  return <Week />;
}

function Week() {
  const saveDayProgress = useAppStore((s) => s.saveDayProgress);
  const completeDay = useAppStore((s) => s.completeDay);
  const [view, setView] = useState<View>({ at: "pick" });
  /** 같은 교시가 두 번 끝나도 한 번만 넘긴다 */
  const finished = useRef("");

  if (view.at === "pick") return <PickDay onGo={(day, n) => setView({ at: "bell", day, n })} />;
  const day = SCHOOL_WEEK[view.day];
  if (view.at === "end") return <DayEnd day={day} liked={view.liked} onLike={(liked) => setView({ ...view, liked })} onPick={() => setView({ at: "pick" })} />;
  if (view.at === "bell")
    return (
      <Bell
        key={periodKey(day, view.n)}
        day={day}
        n={view.n}
        onGo={() => {
          finished.current = "";
          saveDayProgress({ dayId: day.id, sceneId: periodKey(day, view.n) });
          setView({ ...view, at: "play" });
        }}
        onBack={() => setView({ at: "pick" })}
      />
    );
  const st = periodStage(day, view.n);
  return (
    <StageClient
      key={st.id}
      st={st}
      land
      back={{ emoji: "🗓️", label: day.day, go: () => setView({ at: "pick" }) }}
      onFinish={() => {
        if (finished.current === st.id) return;
        finished.current = st.id;
        if (view.n < day.periods.length - 1) {
          saveDayProgress({ dayId: day.id, sceneId: periodKey(day, view.n + 1) });
          setView({ at: "bell", day: view.day, n: view.n + 1 });
        } else {
          completeDay(day.id);
          setView({ at: "end", day: view.day, liked: null });
        }
      }}
    />
  );
}

/* ---------- 요일 고르기 ---------- */

function PickDay({ onGo }: { onGo: (day: number, n: number) => void }) {
  const done = useAppStore((s) => s.daysDone);
  const progress = useAppStore((s) => s.dayProgress);
  const reduce = Boolean(useReducedMotion());
  const [i, setI] = useState(() => nextDayIndex(done, progress));
  const [dir, setDir] = useState(1);
  const day = SCHOOL_WEEK[i];
  const resume = resumePeriod(day, progress);
  const count = SCHOOL_WEEK.filter((d) => done.includes(d.id)).length;
  const hello = count === SCHOOL_WEEK.length ? "땡그랑! 한 주를 다 보냈네! 또 가고 싶은 요일은?" : "땡! 학교에서 한 주를 보내 볼까?";

  useEffect(() => {
    playBgm("school");
    const t = setTimeout(() => speakAs("ttaeng", hello), 500);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [hello]);

  const turn = (d: number) => {
    playSfx("page");
    const n = (i + d + SCHOOL_WEEK.length) % SCHOOL_WEEK.length;
    setDir(d);
    setI(n);
    speakAs("ttaeng", `${SCHOOL_WEEK[n].day}. ${SCHOOL_WEEK[n].title}`);
  };

  return (
    <main className="fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-b from-amber-200 via-amber-50 to-lime-200">
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        <Link href="/" onClick={() => playSfx("door")} className={WHITE}>
          🏡 마을로
        </Link>
        <h1 className="font-display text-2xl text-slate-800">🏫 학교 한 주</h1>
      </header>
      <div className="mx-auto mt-3 flex w-full max-w-md items-center gap-2 px-3">
        <p className="font-display glass-strong flex-1 rounded-[24px] p-3 text-xl leading-snug break-keep text-slate-800">{hello}</p>
        <SpeakButton text={hello} who="ttaeng" />
      </div>
      <div className="relative mx-auto flex min-h-0 w-full max-w-md flex-1 items-center justify-center px-3 py-2">
        <AnimatePresence mode="popLayout" custom={dir} initial={false}>
          <motion.section
            key={day.id}
            initial={reduce ? { opacity: 0 } : { x: dir * 260, rotate: dir * 8, opacity: 0 }}
            animate={{ x: 0, rotate: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { x: -dir * 260, rotate: -dir * 8, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="relative w-[74%] rounded-[34px] border-[6px] border-white p-3 text-center shadow-2xl"
            style={{ backgroundColor: day.color }}
          >
            <p className="font-display text-outline text-3xl text-white">{day.day}</p>
            <motion.span aria-hidden animate={reduce ? undefined : { y: [0, -10, 0], rotate: [-4, 4, -4] }} transition={{ repeat: Infinity, duration: 3 }} className="block text-[clamp(44px,10dvh,96px)] leading-tight drop-shadow-lg">
              {day.emoji}
            </motion.span>
            <h2 className="font-display rounded-2xl bg-white/95 px-2 py-1 text-2xl break-keep text-slate-800">{day.title}</h2>
            <p className="font-display mt-2 rounded-2xl bg-black/35 px-2 py-1 text-lg break-keep text-white">{day.tease}</p>
            <p className="mt-2 text-2xl" role="img" aria-label={`오늘 할 일 ${day.periods.length}가지`}>
              {day.periods.map((p, k) => (
                <span key={k} className={`mx-0.5 inline-grid size-10 place-items-center rounded-full ${k < resume ? "bg-amber-300" : "bg-white/80"}`}>
                  {p.emoji}
                </span>
              ))}
            </p>
            {done.includes(day.id) && <span className="font-display absolute -top-4 -right-4 grid size-20 rotate-12 place-items-center rounded-full border-4 border-red-500 bg-white text-lg leading-tight text-red-500">해냈어!</span>}
          </motion.section>
        </AnimatePresence>
        {[-1, 1].map((d) => (
          <button key={d} type="button" onClick={() => turn(d)} aria-label={d < 0 ? "이전 요일" : "다음 요일"} className={`chunky absolute top-1/2 grid size-16 -translate-y-1/2 place-items-center rounded-full bg-white text-3xl text-slate-600 [--chunky:#e2e8f0] ${d < 0 ? "left-2" : "right-2"}`}>
            {d < 0 ? "◀" : "▶"}
          </button>
        ))}
      </div>
      <p className="font-display flex justify-center gap-2 py-2 text-xl" role="img" aria-label={`해 본 요일 ${count}일`}>
        {SCHOOL_WEEK.map((d) => (
          <span key={d.id} className={`grid size-11 place-items-center rounded-full ${done.includes(d.id) ? "bg-amber-400 text-amber-950" : "bg-white/80 text-slate-600"} ${d.id === day.id ? "scale-115 ring-4 ring-orange-400" : ""}`}>
            {d.day[0]}
          </span>
        ))}
      </p>
      <div className="mx-auto w-full max-w-md px-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        <button type="button" onClick={() => onGo(i, resume)} className={GREEN}>
          {resume > 0 ? `▶ ${day.day} 이어 하기` : `🎒 ${day.day} 학교 가자!`}
        </button>
      </div>
    </main>
  );
}

/* ---------- 딩동댕동: 몇 시, 무슨 시간 ---------- */

function Bell({ day, n, onGo, onBack }: { day: SchoolDay; n: number; onGo: () => void; onBack: () => void }) {
  const reduce = Boolean(useReducedMotion());
  const p = day.periods[n];
  const text = `${clockText(p.time)}. ${p.title}!`;
  useEffect(() => {
    playSfx("bell");
    const t = setTimeout(() => speakAs("bori", text), 900);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [text]);
  return (
    <main className="fixed inset-0 flex flex-col items-center overflow-y-auto px-3 pt-[max(10px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))]" style={{ background: `linear-gradient(180deg, ${day.color}, #FFF9DB 75%)` }}>
      <button type="button" onClick={onBack} className={`${WHITE} self-start`}>
        🗓️ {day.day}
      </button>
      <div className="my-auto flex w-full max-w-md flex-col items-center gap-3 py-3">
        <motion.p animate={reduce ? undefined : { rotate: [-14, 14, -10, 10, 0] }} transition={{ duration: 1.1 }} className="origin-top text-6xl" aria-hidden>
          🔔
        </motion.p>
        <motion.div initial={reduce ? false : { scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>
          <AnalogClock hour={p.time.hour} minute={p.time.minute} size={190} />
        </motion.div>
        <div className="glass-strong flex w-full items-center gap-2 rounded-[26px] p-4">
          <div className="flex-1 text-center">
            <p className="font-display text-xl text-slate-600">{clockText(p.time)}</p>
            <h1 className="font-display text-3xl break-keep text-slate-800">
              {p.emoji} {p.title}
            </h1>
          </div>
          <SpeakButton text={text} who="bori" />
        </div>
        <ol className="flex gap-2" aria-label={`${day.periods.length}가지 가운데 ${n + 1}번째`}>
          {day.periods.map((q, k) => (
            <li key={k} className={`grid size-12 place-items-center rounded-full text-2xl ${k < n ? "bg-amber-300" : k === n ? "scale-115 bg-white ring-4 ring-orange-400" : "bg-white/60"}`}>
              {q.emoji}
            </li>
          ))}
        </ol>
      </div>
      <button type="button" onClick={onGo} className={`${GREEN} max-w-md`}>
        좋아, 가자! ▶
      </button>
    </main>
  );
}

/* ---------- 하루 끝 ---------- */

const LIKED = ["그거 나도 제일 좋았어!", "맞아, 정말 신났지! 히히.", "또 하고 싶다! 그치?"];

function DayEnd({ day, liked, onLike, onPick }: { day: SchoolDay; liked: number | null; onLike: (n: number) => void; onPick: () => void }) {
  const ask = "오늘 뭐가 제일 좋았어?";
  const reply = liked === null ? "" : `${day.periods[liked].title.replace(/^\d교시 /, "")}? ${LIKED[liked % LIKED.length]}`;
  useEffect(() => {
    playSfx("fanfare");
    const t = setTimeout(() => speakAs("pet", `${day.bye} ${ask}`), 900);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [day]);
  // 한 화면에 세 가지까지: 마지막 세 교시에서 고른다
  const picks = day.periods.map((p, k) => ({ ...p, k })).slice(-3);
  return (
    <main className="fixed inset-0 flex flex-col items-center gap-3 overflow-y-auto px-3 pt-[max(16px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))]" style={{ background: `linear-gradient(180deg, ${day.color}, #FFF9DB 70%)` }}>
      <div className="my-auto flex w-full max-w-md flex-col items-center gap-3">
        <motion.div initial={{ scale: 2.4, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} role="img" aria-label={`${day.day} 도장`} className="font-display grid size-32 place-items-center content-center rounded-full border-8 border-rose-400 bg-white/95 text-2xl leading-tight text-rose-500 shadow-xl">
          <span className="text-5xl">{day.emoji}</span>
          {day.day}
        </motion.div>
        <MyPet mood="cheer" size={130} />
        <div className="glass-strong flex w-full items-center gap-2 rounded-[26px] p-4">
          <p className="font-display flex-1 text-xl leading-snug break-keep text-slate-800">
            {liked === null ? (
              <>
                {day.bye}
                <br />
                {ask}
              </>
            ) : (
              reply
            )}
          </p>
          <SpeakButton text={liked === null ? `${day.bye} ${ask}` : reply} who="pet" />
        </div>
        {liked === null ? (
          picks.map((p) => (
            <button
              key={p.k}
              type="button"
              onClick={() => {
                playSfx("yay");
                onLike(p.k);
                speakAs("pet", `${p.title.replace(/^\d교시 /, "")}? ${LIKED[p.k % LIKED.length]}`);
              }}
              className={`${WHITE} w-full text-2xl`}
            >
              <span aria-hidden className="text-3xl">
                {p.emoji}
              </span>
              {p.title.replace(/^\d교시 /, "")}
            </button>
          ))
        ) : (
          <>
            <button type="button" onClick={onPick} className={GREEN}>
              🗓️ 다음 요일 보기 ▶
            </button>
            <Link href="/" onClick={() => playSfx("door")} className={`${WHITE} w-full`}>
              🏡 마을로
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
