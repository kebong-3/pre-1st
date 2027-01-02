"use client";

/**
 * 세 층짜리 학교.
 * - 둘러보기(roam): 마을에서 학교 건물로 들어왔을 때. 아무 방이나 들어가 논다.
 * - 하루 보내기: 하루 고르기 → 종소리와 시계 → 층을 오가며 할 일 → (방과후 교실 고르기) → 하루 끝.
 * 시간 제한은 없다. 하던 시간부터 이어 할 수 있다(dayProgress).
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { forgetInside } from "@/components/inside/returnStore";
import MyPet from "@/components/game/MyPet";
import AnalogClock from "@/components/minigame/AnalogClock";
import StageClient from "@/components/stage/StageClient";
import { SpeakButton } from "@/components/ui";
import { playBgm } from "@/lib/bgm";
import { floorStage, roomDoor, type FloorNo, type Side, type Start } from "@/lib/school-house";
import { clubsOf, goalRoom, isClubTime, nextSim, phaseOf, resumeSim, SIM_DAYS, simKey, simStage, startOf, type ClubId, type SimDay } from "@/lib/school-sim";
import { playSfx } from "@/lib/sfx";
import { useAppStore, useHydrated } from "@/lib/store";
import { speakAs, stopSpeaking } from "@/lib/tts";
import SchoolMap from "./SchoolMap";
import Stairs from "./Stairs";

const GREEN = "chunky font-display btn-shine flex min-h-20 w-full items-center justify-center gap-2 rounded-[28px] bg-gradient-to-b from-lime-300 to-emerald-500 px-4 text-2xl text-white [--chunky:#2b8a3e]";
const WHITE = "chunky font-display flex min-h-16 items-center justify-center gap-2 rounded-[24px] bg-white px-4 text-xl text-slate-700 [--chunky:#e2e8f0]";
const clock = (t: { hour: number; minute: number }) => `${((t.hour + 11) % 12) + 1}시${t.minute ? ` ${t.minute}분` : ""}`;

type Now = { day: SimDay; n: number; club: ClubId };
type View = { at: "roam" } | { at: "pick" } | ({ at: "club" | "bell" | "play" } & Now) | { at: "end"; day: SimDay };

export default function SchoolClient({ roam = false }: { roam?: boolean }) {
  const hydrated = useHydrated();
  if (!hydrated) return <main className="font-display fixed inset-0 grid place-items-center bg-amber-50 text-2xl text-slate-600">🏫 학교 가는 중…</main>;
  return <School roam={roam} />;
}

function School({ roam }: { roam: boolean }) {
  const pet = useAppStore((s) => s.pet);
  const save = useAppStore((s) => s.saveDayProgress);
  const complete = useAppStore((s) => s.completeDay);
  const finishFun = useAppStore((s) => s.finishFun);
  const [view, setView] = useState<View>({ at: roam ? "roam" : "pick" });
  /** 같은 시간이 두 번 끝나도 한 번만 넘긴다 */
  const over = useRef("");
  if (!pet)
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <Link href="/" className="chunky font-display rounded-3xl bg-amber-300 px-8 py-5 text-2xl [--chunky:#d9771c]">
          먼저 펫 친구를 만나러 가요 🥚
        </Link>
      </main>
    );
  const pick = () => setView({ at: "pick" });
  const open = (now: Now) => {
    save({ dayId: now.day.id, sceneId: simKey(now.day, now.n, now.club) });
    setView({ at: isClubTime(now.day, now.n) ? "club" : "bell", ...now });
  };
  if (view.at === "roam") return <Floors now={null} onDay={pick} onBack={null} onFinish={pick} />;
  if (view.at === "pick") return <PickDay onGo={open} onRoam={() => setView({ at: "roam" })} />;
  if (view.at === "end") return <DayEnd day={view.day} onPick={pick} onRoam={() => setView({ at: "roam" })} />;
  const { day, n, club } = view;
  if (view.at === "club")
    return (
      <PickClub
        day={day}
        onGo={(c) => {
          save({ dayId: day.id, sceneId: simKey(day, n, c) });
          setView({ at: "bell", day, n, club: c });
        }}
      />
    );
  if (view.at === "bell") return <Bell key={n} now={view} onGo={() => setView({ ...view, at: "play" })} onBack={pick} />;
  const key = simKey(day, n, club);
  return (
    <Floors
      key={key}
      now={{ day, n, club }}
      onDay={pick}
      onBack={pick}
      onFinish={() => {
        if (over.current === key) return;
        over.current = key;
        if (n < day.phases.length - 1) {
          open({ day, n: n + 1, club });
          return;
        }
        over.current = "";
        complete(day.id);
        finishFun(day.id);
        setView({ at: "end", day });
      }}
    />
  );
}

/* ---------- 층을 오가며 걷기 ---------- */

type Place = { f: FloorNo; start: Start; from: number; visit: number };

function Floors({ now: given, onDay, onBack, onFinish }: { now: Now | null; onDay: () => void; onBack: (() => void) | null; onFinish: () => void }) {
  // 화면이 다시 그려져도 무대가 새로 만들어지지 않게 처음 것을 붙잡는다
  const [now] = useState(given);
  const phase = now ? phaseOf(now.day, now.n, now.club) : null;
  const [place, setPlace] = useState<Place>(() => {
    const s = now ? startOf(now.day, now.n, now.club) : { f: 1 as FloorNo, side: "door" as const };
    return { f: s.f, start: s.side, from: 0, visit: 0 };
  });
  const [climb, setClimb] = useState<{ to: FloorNo; start: Start } | null>(null);
  const [map, setMap] = useState(false);
  const [done, setDone] = useState(0);
  const doneRef = useRef(0);
  const st = useMemo(() => {
    if (!now) return floorStage(place.f, place.start);
    const made = simStage(now.day, now.n, now.club, place.from, place.f, place.start);
    // 처음 들어올 때만 이야기를 들려준다(층을 옮겼다 돌아오면 바로 걷기)
    return place.visit ? { ...made, intro: undefined } : made;
  }, [now, place]);
  const total = phase?.steps.length ?? 0;
  /** 마지막 할 일을 마치고 마무리 말이 나오기 전에 층을 옮기면 바로 다음 시간으로 */
  const leaveFloor = (to: FloorNo, start: Start) => {
    if (total && doneRef.current >= total) return onFinish();
    setMap(false);
    setClimb({ to, start });
  };
  const onFloor = (to: FloorNo, stairs: string) => leaveFloor(to, stairs.slice(-1) as Side);
  const onStep = (i: number) => {
    doneRef.current = place.from + i + 1;
    setDone(doneRef.current);
  };
  const arrive = () => {
    if (!climb) return;
    setPlace((p) => ({ f: climb.to, start: climb.start, from: doneRef.current, visit: p.visit + 1 }));
    setClimb(null);
  };
  const goal = useMemo(() => (now && map ? goalRoom(now.day, now.n, now.club, done) : null), [now, map, done]);

  return (
    <>
      <StageClient
        key={`${place.f}-${place.visit}`}
        st={st}
        land
        onFloor={onFloor}
        onStep={onStep}
        onFinish={onFinish}
        tally={total ? { from: place.from, total } : undefined}
        back={onBack ? { emoji: "🗓️", label: "하루", go: onBack } : { emoji: "🎒", label: "하루 보내기", go: onDay }}
        hud={
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setMap(true);
            }}
            aria-label={`학교 안내도. 지금 ${place.f}층`}
            className="chunky font-display pointer-events-auto inline-flex min-h-14 items-center gap-1.5 rounded-[20px] bg-white px-3 text-lg text-slate-700 [--chunky:#e2e8f0]"
          >
            <span aria-hidden className="text-2xl">
              🗺️
            </span>
            {place.f}층{phase ? ` · ${clock(phase.time)}` : ""}
          </button>
        }
      />
      {map && (
        <SchoolMap
          here={place.f}
          goal={goal}
          onClose={() => setMap(false)}
          onGo={(f, room) => {
            playSfx("pop");
            const at = roomDoor(f, room);
            if (f !== place.f) return leaveFloor(f, at);
            setMap(false);
            if (total && doneRef.current >= total) return;
            setPlace((p) => ({ f, start: at, from: doneRef.current, visit: p.visit + 1 }));
          }}
        />
      )}
      {climb && <Stairs from={place.f} to={climb.to} onDone={arrive} />}
    </>
  );
}

/* ---------- 하루 고르기 ---------- */

const HELLO = "땡! 오늘은 학교에서 무슨 일이 생길까?";

function PickDay({ onGo, onRoam }: { onGo: (now: Now) => void; onRoam: () => void }) {
  const done = useAppStore((s) => s.daysDone);
  const progress = useAppStore((s) => s.dayProgress);
  const reduce = Boolean(useReducedMotion());
  const saved = resumeSim(progress);
  const [i, setI] = useState(() => (saved ? SIM_DAYS.indexOf(saved.day) : nextSim(done)));
  const [dir, setDir] = useState(1);
  const day = SIM_DAYS[i];
  const resume = saved?.day === day && saved.n > 0 ? saved : null;
  useEffect(() => {
    playBgm("school");
    const t = setTimeout(() => speakAs("ttaeng", HELLO), 500);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, []);
  const turn = (d: number) => {
    playSfx("page");
    const n = (i + d + SIM_DAYS.length) % SIM_DAYS.length;
    setDir(d);
    setI(n);
    speakAs("ttaeng", `${SIM_DAYS[n].title}. ${SIM_DAYS[n].tease}`);
  };
  return (
    <main className="fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-b from-sky-300 via-amber-50 to-lime-200">
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        <Link
          href="/"
          onClick={() => {
            forgetInside();
            playSfx("door");
          }}
          className={WHITE}
        >
          🏡 마을로
        </Link>
        <h1 className="sr-only">학교의 하루</h1>
        <Link href="/week" onClick={() => playSfx("page")} className={WHITE}>
          📖 학교 한 주
        </Link>
      </header>
      <div className="mx-auto mt-3 flex w-full max-w-md items-center gap-2 px-3">
        <p className="font-display glass-strong flex-1 rounded-[24px] p-3 text-xl leading-snug break-keep text-slate-800">{HELLO}</p>
        <SpeakButton text={HELLO} who="ttaeng" />
      </div>
      <div className="relative mx-auto flex min-h-0 w-full max-w-md flex-1 items-center justify-center px-3 py-2">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.section
            key={day.id}
            initial={reduce ? { opacity: 0 } : { x: dir * 260, rotate: dir * 8, opacity: 0 }}
            animate={{ x: 0, rotate: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { x: -dir * 260, rotate: -dir * 8, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="relative w-[74%] rounded-[34px] border-[6px] border-white p-3 text-center shadow-2xl"
            style={{ backgroundColor: day.color }}
          >
            <motion.span aria-hidden animate={reduce ? undefined : { y: [0, -10, 0], rotate: [-4, 4, -4] }} transition={{ repeat: Infinity, duration: 3 }} className="block text-[clamp(52px,13dvh,120px)] leading-tight drop-shadow-lg">
              {day.emoji}
            </motion.span>
            <h2 className="font-display rounded-2xl bg-white/95 px-2 py-1 text-2xl break-keep text-slate-800">{day.title}</h2>
            <p className="font-display mt-2 rounded-2xl bg-black/35 px-2 py-1 text-lg break-keep text-white">{day.tease}</p>
            {done.includes(day.id) && <span className="font-display absolute -top-4 -right-4 grid size-20 rotate-12 place-items-center rounded-full border-4 border-red-500 bg-white text-lg leading-tight text-red-500">해냈어!</span>}
          </motion.section>
        </AnimatePresence>
        {[-1, 1].map((d) => (
          <button key={d} type="button" onClick={() => turn(d)} aria-label={d < 0 ? "이전 하루" : "다음 하루"} className={`chunky absolute top-1/2 grid size-16 -translate-y-1/2 place-items-center rounded-full bg-white text-3xl text-slate-600 [--chunky:#e2e8f0] ${d < 0 ? "left-2" : "right-2"}`}>
            {d < 0 ? "◀" : "▶"}
          </button>
        ))}
      </div>
      <div className="mx-auto flex w-full max-w-md flex-col gap-3 px-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        <button type="button" onClick={() => onGo(resume ?? { day, n: 0, club: "cook" })} className={GREEN}>
          {resume ? "▶ 이어 하기" : "🎒 학교 가자!"}
        </button>
        <button type="button" onClick={onRoam} className={`${WHITE} w-full`}>
          👀 그냥 둘러보기
        </button>
      </div>
    </main>
  );
}

/* ---------- 방과후 교실 고르기 ---------- */

const CLUB_ASK = "오늘은 어느 방과후 교실에 갈까요?";
function PickClub({ day, onGo }: { day: SimDay; onGo: (c: ClubId) => void }) {
  useEffect(() => {
    playSfx("bell");
    const t = setTimeout(() => speakAs("bori", CLUB_ASK), 700);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, []);
  return (
    <main className="fixed inset-0 flex flex-col overflow-y-auto bg-gradient-to-b from-orange-200 via-amber-50 to-sky-200 px-3 pt-[max(16px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))]">
      <div className="mx-auto my-auto flex w-full max-w-md flex-col gap-4">
        <div className="glass-strong flex items-center gap-2 rounded-[26px] p-4">
          <h1 className="font-display flex-1 text-2xl break-keep text-slate-800">{CLUB_ASK}</h1>
          <SpeakButton text={CLUB_ASK} who="bori" />
        </div>
        {clubsOf(day).map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              playSfx("yay");
              onGo(c.id);
            }}
            className={`chunky btn-shine flex min-h-28 w-full items-center gap-4 rounded-[30px] bg-gradient-to-b p-4 text-left text-white ${c.color}`}
          >
            <span aria-hidden className="text-6xl">
              {c.emoji}
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-display text-outline block text-2xl">{c.name}</span>
              <span className="font-display mt-1 block rounded-xl bg-black/25 px-2 py-1 text-lg leading-tight break-keep">{c.text}</span>
            </span>
          </button>
        ))}
      </div>
    </main>
  );
}

/* ---------- 딩동댕동 ---------- */

function Bell({ now, onGo, onBack }: { now: Now; onGo: () => void; onBack: () => void }) {
  const reduce = Boolean(useReducedMotion());
  const { day, n, club } = now;
  const p = phaseOf(day, n, club);
  const text = `${clock(p.time)}. ${p.title}!`;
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
        🗓️ 하루
      </button>
      <div className="my-auto flex w-full max-w-md flex-col items-center gap-3 py-3">
        <motion.div initial={reduce ? false : { scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>
          <AnalogClock hour={p.time.hour} minute={p.time.minute} size={190} />
        </motion.div>
        <div className="glass-strong flex w-full items-center gap-2 rounded-[26px] p-4">
          <div className="flex-1 text-center">
            <p className="font-display text-xl text-slate-600">{clock(p.time)}</p>
            <h1 className="font-display text-3xl break-keep text-slate-800">
              {p.emoji} {p.title}
            </h1>
          </div>
          <SpeakButton text={text} who="bori" />
        </div>
        <ol className="flex flex-wrap justify-center gap-1.5" aria-label={`${day.phases.length}가지 가운데 ${n + 1}번째`}>
          {day.phases.map((_, k) => (
            <li key={k} className={`grid size-10 place-items-center rounded-full text-xl ${k < n ? "bg-amber-300" : k === n ? "scale-115 bg-white ring-4 ring-orange-400" : "bg-white/60"}`}>
              {phaseOf(day, k, club).emoji}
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

function DayEnd({ day, onPick, onRoam }: { day: SimDay; onPick: () => void; onRoam: () => void }) {
  useEffect(() => {
    playSfx("fanfare");
    const t = setTimeout(() => speakAs("pet", day.bye), 900);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [day]);
  return (
    <main className="fixed inset-0 flex flex-col items-center gap-3 overflow-y-auto px-3 pt-[max(16px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))]" style={{ background: `linear-gradient(180deg, ${day.color}, #FFF9DB 70%)` }}>
      <div className="my-auto flex w-full max-w-md flex-col items-center gap-4">
        <motion.div initial={{ scale: 2.4, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} role="img" aria-label="하루 도장" className="font-display grid size-32 place-items-center content-center rounded-full border-8 border-rose-400 bg-white/95 text-xl leading-tight text-rose-500 shadow-xl">
          <span className="text-5xl">{day.emoji}</span>
          하루 끝!
        </motion.div>
        <MyPet mood="cheer" size={130} />
        <div className="glass-strong flex w-full items-center gap-2 rounded-[26px] p-4">
          <p className="font-display flex-1 text-xl leading-snug break-keep text-slate-800">{day.bye}</p>
          <SpeakButton text={day.bye} who="pet" />
        </div>
        <button type="button" onClick={onPick} className={GREEN}>
          🗓️ 다른 하루 보내기 ▶
        </button>
        <button type="button" onClick={onRoam} className={`${WHITE} w-full`}>
          👀 학교 둘러보기
        </button>
        <Link href="/" onClick={() => playSfx("door")} className={`${WHITE} w-full`}>
          🏡 마을로
        </Link>
      </div>
    </main>
  );
}
