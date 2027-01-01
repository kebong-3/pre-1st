"use client";

/** 학교 네 주: 주 고르기 → 요일 고르기 → 종소리와 시계 → 학교 안을 걸어 다니는 한 교시 → … → 하루 끝 도장 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import MyPet from "@/components/game/MyPet";
import AnalogClock from "@/components/minigame/AnalogClock";
import StageClient from "@/components/stage/StageClient";
import { SpeakButton } from "@/components/ui";
import { playBgm } from "@/lib/bgm";
import { isLabId } from "@/lib/labs";
import { LIFE_BY_ID, type LifeId } from "@/lib/life";
import { inBloom, leafOut, leavesOut, palmParts } from "@/lib/palm-tree";
import { nextDayIndex, periodKey, periodStage, resumePeriod, SCHOOL_WEEKS, WEEK_NAMES, weekOf, withPalm, type SchoolDay } from "@/lib/school-week";
import { afterParty } from "@/lib/school-party";
import { afterHearing } from "@/lib/school-week4";
import { playSfx } from "@/lib/sfx";
import { useAppStore, useHydrated } from "@/lib/store";
import { speakAs, stopSpeaking } from "@/lib/tts";

type View = { at: "weeks" } | { at: "pick"; w: number } | { at: "bell" | "play"; w: number; day: number; n: number } | { at: "end"; w: number; day: number; liked: number | null };
const GREEN = "chunky font-display btn-shine flex min-h-20 w-full items-center justify-center gap-2 rounded-[28px] bg-gradient-to-b from-lime-300 to-emerald-500 px-4 text-2xl text-white [--chunky:#2b8a3e]";
const WHITE = "chunky font-display flex min-h-16 items-center justify-center gap-2 rounded-[24px] bg-white px-4 text-xl text-slate-700 [--chunky:#e2e8f0]";
const clockText = (t: { hour: number; minute: number }) => `${((t.hour + 11) % 12) + 1}시${t.minute ? " 30분" : ""}`;

export default function WeekClient() {
  const hydrated = useHydrated();
  if (!hydrated) return <main className="font-display fixed inset-0 grid place-items-center bg-amber-50 text-2xl text-slate-600">🏫 학교 가는 중…</main>;
  return <Week />;
}

/** 처음 보일 화면: /week?w=2면 그 주, 하던 하루가 있으면 그 주, 아니면 주 고르기 */
function firstView(): View {
  const asked = Number(new URLSearchParams(window.location.search).get("w")) - 1;
  if (SCHOOL_WEEKS[asked]) return { at: "pick", w: asked };
  const now = weekOf(useAppStore.getState().dayProgress?.dayId);
  return now >= 0 ? { at: "pick", w: now } : { at: "weeks" };
}

function Week() {
  const saveDayProgress = useAppStore((s) => s.saveDayProgress);
  const completeDay = useAppStore((s) => s.completeDay);
  const [view, setView] = useState<View>(firstView);
  /** 같은 교시가 두 번 끝나도 한 번만 넘긴다 */
  const finished = useRef("");

  if (view.at === "weeks") return <PickWeek onGo={(w) => setView({ at: "pick", w })} />;
  const { w } = view;
  const toPick = () => setView({ at: "pick", w });
  if (view.at === "pick") return <PickDay key={w} w={w} onGo={(day, n) => setView({ at: "bell", w, day, n })} onWeeks={() => setView({ at: "weeks" })} />;
  const day = SCHOOL_WEEKS[w][view.day];
  if (view.at === "end") return <DayEnd day={day} tree={w === 1} last={view.day === SCHOOL_WEEKS[w].length - 1 && w > 0} liked={view.liked} onLike={(liked) => setView({ ...view, liked })} onPick={w === 4 ? () => setView({ at: "weeks" }) : toPick} />;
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
        onBack={toPick}
      />
    );
  const key = periodKey(day, view.n);
  return (
    <Period
      key={key}
      day={day}
      n={view.n}
      onBack={toPick}
      onFinish={() => {
        if (finished.current === key) return;
        finished.current = key;
        if (view.n < day.periods.length - 1) {
          saveDayProgress({ dayId: day.id, sceneId: periodKey(day, view.n + 1) });
          setView({ at: "bell", w, day: view.day, n: view.n + 1 });
        } else {
          completeDay(day.id);
          setView({ at: "end", w, day: view.day, liked: null });
        }
      }}
    />
  );
}

/** 한 교시. 운동장의 손바닥 나무는 교시를 시작할 때의 모습으로 한 번 정한다(걷는 동안 무대가 바뀌지 않게) */
function Period({ day, n, onBack, onFinish }: { day: SchoolDay; n: number; onBack: () => void; onFinish: () => void }) {
  const [{ st, after }] = useState(() => {
    const base = periodStage(day, n);
    // 셋째 주에는 나무가 이미 활짝 피어 있다(이야기 속 모습 그대로)
    if (weekOf(day.id) === 3 && n === day.periods.length - 1) return { st: base, after: afterHearing(base, SCHOOL_WEEKS[3].indexOf(day)) };
    if (weekOf(day.id) === 4) return { st: base, after: afterParty(base, n) };
    if (weekOf(day.id) !== 1) return { st: base, after: undefined };
    const past = leavesOut(useAppStore.getState().lifeDone);
    const today = playsOf(day.periods[n]);
    // 첫날 아침에는 벌거숭이. 그 뒤로는 해 본 만큼(이번 교시에 돋을 잎까지)
    const bare = day.id === "week2-mon" && n < 2;
    const leaves = bare ? 0 : Math.max(1, new Set([...past, ...today]).size);
    const top = day.id === "week2-fri" && n >= 2;
    return {
      st: withPalm(base, palmParts(leaves, { top })),
      after: day.id === "week2-fri" && n === day.periods.length - 1 ? withPalm(base, palmParts(leaves, { top, bloom: true })) : undefined,
    };
  });
  return <StageClient st={st} after={after} land back={{ emoji: "🗓️", label: day.day, go: onBack }} onFinish={onFinish} />;
}
const playsOf = (p: SchoolDay["periods"][number]): LifeId[] => (p.quest.steps ?? []).flatMap((s) => (s.play && !isLabId(s.play) ? s.play : []));

/* ---------- 주 고르기 ---------- */

const WEEK_CARDS = [
  { emoji: "🏫", text: "구름 깜빡이랑 한 주", look: "from-amber-300 to-orange-400 [--chunky:#d9771c]" },
  { emoji: "🧦", text: "다해와 벌거숭이 나무", look: "from-lime-400 to-emerald-600 [--chunky:#2b8a3e]" },
  { emoji: "🎈", text: "꿀꺽 삼킨 말, 둥둥!", look: "from-sky-400 to-violet-500 [--chunky:#5f3dc4]" },
  { emoji: "👂", text: "산책 나간 귀를 잡아라!", look: "from-pink-400 to-rose-500 [--chunky:#c2255c]" },
  { emoji: "🌈", text: "깜빡이가 잔칫상을 꿀꺽!", look: "from-violet-400 to-purple-600 [--chunky:#5f3dc4]" },
];
const WEEKS_HELLO = "땡! 어느 주로 가 볼까?";
/** 한 화면에 두 주씩(선택지는 셋까지) */
const PER_PAGE = 2;
const PAGES = Math.ceil(SCHOOL_WEEKS.length / PER_PAGE);
const weeksOn = (page: number) => SCHOOL_WEEKS.map((week, w) => ({ week, w })).slice(page * PER_PAGE, (page + 1) * PER_PAGE);
const WEEK_ICONS = ["🏫", "🌳", "🎈", "👂", "🌈"];
const WEEK_HELLOS = ["땡! 학교에서 한 주를 보내 볼까?", "땡! 나무에 왜 잎이 안 돋을까? 가 보자!", "땡! 친구들이 자꾸 둥둥 떠올라! 왜 그럴까?", "땡! 어라? 귀들이 다리를 달고 산책을 나갔대!", "땡! 오늘은 온 학교 잔칫날! 깜빡이를 잘 봐!"];

function PickWeek({ onGo }: { onGo: (w: number) => void }) {
  const done = useAppStore((s) => s.daysDone);
  // 아직 다 보내지 않은 첫 주가 있는 쪽부터
  const [page, setPage] = useState(() => Math.floor(Math.max(0, SCHOOL_WEEKS.findIndex((week) => week.some((d) => !done.includes(d.id)))) / PER_PAGE));
  const weeks = weeksOn(page);
  const hello = `${WEEKS_HELLO} ${weeks.map(({ w }) => WEEK_NAMES[w]).join(", ")}!`;
  useEffect(() => playBgm("school"), []);
  useEffect(() => {
    const t = setTimeout(() => speakAs("ttaeng", hello), 500);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [hello]);
  return (
    <main className="fixed inset-0 flex flex-col overflow-y-auto bg-gradient-to-b from-amber-200 via-amber-50 to-lime-200 pb-[max(16px,env(safe-area-inset-bottom))]">
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        <Link href="/" onClick={() => playSfx("door")} className={WHITE}>
          🏡 마을로
        </Link>
        <h1 className="font-display text-2xl text-slate-800">🏫 학교 가기</h1>
      </header>
      <div className="mx-auto mt-3 flex w-full max-w-md items-center gap-2 px-3">
        <p className="font-display glass-strong flex-1 rounded-[24px] p-3 text-xl leading-snug break-keep text-slate-800">{WEEKS_HELLO}</p>
        <SpeakButton text={hello} who="ttaeng" />
      </div>
      <div className="mx-auto my-auto flex w-full max-w-md flex-col gap-4 px-3 py-4">
        {weeks.map(({ week, w }) => (
          <button
            key={w}
            type="button"
            onClick={() => {
              playSfx("bell");
              onGo(w);
            }}
            className={`chunky btn-shine flex min-h-36 w-full items-center gap-3 rounded-[30px] bg-gradient-to-b p-4 text-left text-white ${WEEK_CARDS[w].look}`}
          >
            <span aria-hidden className="text-6xl">
              {WEEK_CARDS[w].emoji}
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-display text-outline block text-3xl">{WEEK_NAMES[w]}</span>
              <span className="font-display block rounded-xl bg-black/25 px-2 py-1 text-lg leading-tight break-keep">{WEEK_CARDS[w].text}</span>
              <span className="mt-1.5 flex gap-1" role="img" aria-label={`해 본 요일 ${week.filter((d) => done.includes(d.id)).length}일`}>
                {week.map((d) => (
                  <span key={d.id} className={`font-display grid size-8 place-items-center rounded-full text-base ${done.includes(d.id) ? "bg-amber-300 text-amber-950" : "bg-white/85 text-slate-600"}`}>
                    {done.includes(d.id) ? d.emoji : d.day[0]}
                  </span>
                ))}
              </span>
            </span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            playSfx("page");
            setPage((page + 1) % PAGES);
          }}
          className={`${WHITE} w-full`}
        >
          {page + 1 < PAGES ? `${WEEK_NAMES[(page + 1) * PER_PAGE]}도 보기 ▶` : `◀ ${WEEK_NAMES[0]}부터 보기`}
        </button>
      </div>
    </main>
  );
}

/* ---------- 요일 고르기 ---------- */

function PickDay({ w, onGo, onWeeks }: { w: number; onGo: (day: number, n: number) => void; onWeeks: () => void }) {
  const week = SCHOOL_WEEKS[w];
  const done = useAppStore((s) => s.daysDone);
  const progress = useAppStore((s) => s.dayProgress);
  const reduce = Boolean(useReducedMotion());
  const [i, setI] = useState(() => nextDayIndex(done, progress, week));
  const [dir, setDir] = useState(1);
  const day = week[i];
  const resume = resumePeriod(day, progress);
  const count = week.filter((d) => done.includes(d.id)).length;
  const hello = count === week.length ? (week.length === 1 ? "땡그랑! 방귀 무지개 또 보러 갈까?" : "땡그랑! 한 주를 다 보냈네! 또 가고 싶은 요일은?") : WEEK_HELLOS[w];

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
    const n = (i + d + week.length) % week.length;
    setDir(d);
    setI(n);
    speakAs("ttaeng", `${week[n].day}. ${week[n].title}`);
  };

  return (
    <main className="fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-b from-amber-200 via-amber-50 to-lime-200">
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        <Link href="/" onClick={() => playSfx("door")} className={WHITE}>
          🏡 마을로
        </Link>
        <h1 className="sr-only">학교 {WEEK_NAMES[w]}</h1>
        <button
          type="button"
          onClick={() => {
            playSfx("page");
            onWeeks();
          }}
          aria-label={`${WEEK_NAMES[w]}. 다른 주 고르기`}
          className={WHITE}
        >
          {WEEK_ICONS[w]} {WEEK_NAMES[w]} ▾
        </button>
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
        {week.length > 1 && [-1, 1].map((d) => (
          <button key={d} type="button" onClick={() => turn(d)} aria-label={d < 0 ? "이전 요일" : "다음 요일"} className={`chunky absolute top-1/2 grid size-16 -translate-y-1/2 place-items-center rounded-full bg-white text-3xl text-slate-600 [--chunky:#e2e8f0] ${d < 0 ? "left-2" : "right-2"}`}>
            {d < 0 ? "◀" : "▶"}
          </button>
        ))}
      </div>
      <p className="font-display flex justify-center gap-2 py-2 text-xl" role="img" aria-label={`해 본 요일 ${count}일`}>
        {week.length > 1 && week.map((d) => (
          <span key={d.id} className={`grid size-11 place-items-center rounded-full ${done.includes(d.id) ? "bg-amber-400 text-amber-950" : "bg-white/80 text-slate-600"} ${d.id === day.id ? "scale-115 ring-4 ring-orange-400" : ""}`}>
            {d.day[0]}
          </span>
        ))}
      </p>
      <div className="mx-auto w-full max-w-md px-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        {w === 1 && (
          <Link href="/tree" onClick={() => playSfx("rustle")} className={`${WHITE} mb-3 w-full`}>
            🌳 손바닥 나무 보러 가기
          </Link>
        )}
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

function DayEnd({ day, tree, last, liked, onLike, onPick }: { day: SchoolDay; /** 둘째 주: 오늘 만난 손놀이 잎과 나무로 가는 길 */ tree: boolean; /** 한 주의 마지막 날(둘째 주는 꽃 핀 나무를 보러 간다) */ last: boolean; liked: number | null; onLike: (n: number) => void; onPick: () => void }) {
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
  const lifeDone = useAppStore((s) => s.lifeDone);
  /** 셋째 주는 꺼낸 말, 넷째 주는 끝까지 들은 말 */
  const word = day.word ?? day.heard;
  const wordTag = day.heard ? "끝까지 들은 말" : "오늘 꺼낸 말";
  const leaves = tree ? day.periods.flatMap(playsOf) : [];
  // 한 화면에 세 가지까지: 마지막 세 교시에서 고른다
  const picks = day.periods.map((p, k) => ({ ...p, k })).slice(-3);
  return (
    <main className="fixed inset-0 flex flex-col items-center gap-3 overflow-y-auto px-3 pt-[max(16px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))]" style={{ background: `linear-gradient(180deg, ${day.color}, #FFF9DB 70%)` }}>
      <div className="my-auto flex w-full max-w-md flex-col items-center gap-3">
        <motion.div initial={{ scale: 2.4, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} role="img" aria-label={`${day.day} 도장`} className={`font-display grid ${tree || word ? "size-24 border-[6px] text-xl" : "size-32 border-8 text-2xl"} place-items-center content-center rounded-full border-rose-400 bg-white/95 leading-tight text-rose-500 shadow-xl`}>
          <span className={tree || word ? "text-4xl" : "text-5xl"}>{day.emoji}</span>
          {day.day}
        </motion.div>
        {leaves.length > 0 ? (
          <ul className="flex flex-wrap justify-center gap-2" aria-label="오늘 만난 손놀이">
            {leaves.map((id) => (
              <li key={id} title={LIFE_BY_ID.get(id)!.title} className={`relative grid size-12 place-items-center rounded-full text-2xl shadow ${leafOut(lifeDone, id) ? "bg-lime-300" : "bg-white/70"}`}>
                {LIFE_BY_ID.get(id)!.emoji}
                <span aria-hidden className="absolute -right-1 -bottom-1 text-lg">
                  {leafOut(lifeDone, id) ? "🌿" : "🌱"}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {word && (
          <button
            type="button"
            onClick={() => {
              playSfx("pop");
              speakAs("pet", word);
            }}
            aria-label={`${wordTag}. ${word}`}
            className="chunky font-display relative min-h-16 rounded-[28px] bg-amber-300 px-5 py-2 text-center text-2xl break-keep text-amber-950 [--chunky:#e8a100]"
          >
            <span className="block text-base">
              {day.heard ? "🔔" : "🎈"} {wordTag}
            </span>
            {word}
          </button>
        )}
        <MyPet mood="cheer" size={leaves.length > 0 ? 76 : word ? 76 : 130} />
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
            {!last && (
              <button type="button" onClick={onPick} className={GREEN}>
                🗓️ 다음 요일 보기 ▶
              </button>
            )}
            {tree && (
              <Link href="/tree" onClick={() => playSfx("rustle")} className={last ? GREEN : `${WHITE} w-full`}>
                {inBloom(lifeDone) ? "🌸" : "🌳"} 손바닥 나무 보러 가기
              </Link>
            )}
            {last && (
              <button type="button" onClick={onPick} className={`${WHITE} w-full`}>
                🗓️ 다른 날 보기
              </button>
            )}
            <Link href="/" onClick={() => playSfx("door")} className={`${WHITE} w-full`}>
              🏡 마을로
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
