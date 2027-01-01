"use client";

/**
 * 걸어 다니는 공간 화면. 손가락을 대고 끌면 걷고, 톡 누르면 그곳으로 가고, 폴짝·만지기 버튼이 있다.
 * 건물 안(room)과 새 나라(land)가 같은 화면을 쓴다. 시간 제한·실패가 없다.
 */
import { Earless } from "@/components/game/earless";
import TalkFace from "@/components/game/TalkFace";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Talk from "@/components/game/Talk";
import { forgetInside, rememberInside } from "@/components/inside/returnStore";
import { SpeakButton } from "@/components/ui";
import { playBgm } from "@/lib/bgm";
import { CHARACTERS, type CastId } from "@/lib/cast";
import { insideHref, type InsideId } from "@/lib/inside";
import { isLabId } from "@/lib/labs";
import { playSfx, type Sfx } from "@/lib/sfx";
import type { Stage, Step, Thing } from "@/lib/stage";
import { landKey } from "@/lib/land-stars";
import { useAppStore, useHydrated } from "@/lib/store";
import { speakAs, stopSpeaking } from "@/lib/tts";
import { steer, doAct, getOff, kindOf, progressOf, startSimulation, totalOf, walkToSpot, type Ev, type Sim } from "./sim";
import type { StageApi } from "./StageScene";

const StageScene = dynamic(() => import("./StageScene"), { ssr: false });
const loadLife = () => import("@/components/life/LifeClient");
/** 이야기 도중에 겹쳐 여는 손놀이 */
const LifeClient = dynamic(loadLife, { ssr: false, loading: () => <p className="font-display grid min-h-dvh place-items-center text-2xl text-slate-600">준비하는 중…</p> });

const LabPlay = dynamic(() => import("@/components/school/LabPlay"), { ssr: false, loading: () => <p className="font-display grid min-h-dvh place-items-center text-2xl text-slate-600">준비하는 중…</p> });

/** friend: 줄 서서 따라오는 이름 없는 친구들 */
type Who = CastId | "pet" | "friend";
const PILL = "chunky font-display flex min-h-16 items-center justify-center gap-2 rounded-3xl px-4 text-xl";
const WHOOPS: Record<string, string[]> = {
  bounce: ["우와아아!", "뿅!", "하늘까지 간다!"],
  trick: ["야호오오!", "두 손 번쩍!", "빙글!"],
  save: ["어흥! 막았다!", "배로 통!", "꼬리로 막기!"],
  pump: ["더 높이!", "슝!", "구름이 보여!"],
};
/** 손놀이를 하다 도중에 나왔을 때 */
const LATER_OK = ["괜찮아, 하고 싶을 때 또 하자!", "좋아, 나중에 또 해 보자! 이야기는 계속돼.", "그럴 때도 있지! 자, 다음으로 가 보자."];
const CATCH = ["잡았다! 히히!", "폭! 안았다!", "요 녀석, 간지럽지?", "헥헥, 드디어 잡았다!"];
/** 골을 넣을 때마다 벌어지는 일 */
const GOAL_LINES: { who: Who; text: string }[] = [
  { who: "hotteok", text: "어흥! 골이다! 어… 공이 커지고 있어?" },
  { who: "popo", text: "삐약! 이번엔 수박이 됐어!" },
  { who: "hotteok", text: "어흥, 어지러워… 빙글빙글 돌고 있어!" },
  { who: "hotteok", text: "어흥! 간식을 먹었더니 내가 커졌다!" },
  { who: "popo", text: "삐약삐약! 다섯 골! 최고로 신난다!" },
];

export default function StageClient({ st, after, land, onNext, onFinish, onFloor, onStep, tally, hud, back }: { st: Stage; /** 이야기가 끝나는 순간부터 보여 줄 모습(물건 모양만 다른 같은 무대) */ after?: Stage; land: boolean; /** 다음 이야기로(없으면 단추를 안 보인다) */ onNext?: () => void; /** 이야기가 끝나면 상 화면 대신 부른다(학교 한 주) */ onFinish?: () => void; /** 계단을 밟았을 때 */ onFloor?: (to: 1 | 2 | 3, stairs: string) => void; /** 할 일 하나를 마쳤을 때(이 무대 안의 번호) */ onStep?: (i: number) => void; /** 여러 층에 걸친 할 일 수(이 무대 앞에서 한 것, 모두) */ tally?: { from: number; total: number }; /** 오른쪽 위 추가 단추 */ hud?: React.ReactNode; /** 왼쪽 위 돌아가기 */ back?: { emoji: string; label: string; go: () => void } }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const pet = useAppStore((s) => s.pet);
  const finishFun = useAppStore((s) => s.finishFun);
  const reduce = Boolean(useReducedMotion());
  const [first] = useState(() => startSimulation(st));
  const simRef = useRef<Sim>(first);
  const apiRef = useRef<StageApi | null>(null);
  const [near, setNear] = useState<string | null>(null);
  /** 막 들어선 방 이름 */
  const [zone, setZone] = useState<{ i: number; at: number } | null>(null);
  const [mode, setMode] = useState<Sim["mode"]>("walk");
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);
  const [held, setHeld] = useState(-1);
  const [say, setSay] = useState<{ who: Who; text: string; at: number } | null>(null);
  const [talk, setTalk] = useState<{ lines: { who: CastId | "pet"; text: string }[]; i: number; end: boolean } | null>(null);
  const [reward, setReward] = useState<"star" | "again" | null>(null);
  const [guide, setGuide] = useState(true);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  /** 겹쳐 여는 손놀이(ready면 화면이 열려 있다). last면 끝난 뒤 마무리 대화로 이어진다 */
  const [play, setPlay] = useState<{ step: Step; last: boolean; ready: boolean } | null>(null);
  const busy = useRef(false);
  const exits = useRef(0);
  const drag = useRef<{ id: number; x: number; y: number; at: number; moved: boolean } | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const talks = useRef(0);
  const kind = kindOf(st);
  const total = totalOf(st);
  const doneKey = land ? landKey(st.id) : `room-${st.id}`;

  const later = useCallback((ms: number, fn: () => void) => void timers.current.push(setTimeout(fn, ms)), []);
  const speakOut = useCallback((who: Who, text: string, ms = 4200) => {
    if (busy.current) return;
    const at = performance.now();
    setSay({ who, text, at });
    speakAs(who === "friend" ? "classmate" : who, text);
    timers.current.push(setTimeout(() => setSay((s) => (s?.at === at ? null : s)), ms));
  }, []);
  const askQuest = useCallback(() => {
    const s = simRef.current;
    const q = st.quest;
    const held = kind === "carry" && s.carry >= 0 ? q.items[s.carry] : null;
    const text = kind === "steps" ? q.steps![Math.min(s.step, q.steps!.length - 1)].tip : held ? `이 물건은 ${held.toName}! 화살표를 따라가 보자!` : q.ask;
    speakOut(kind === "steps" || held || (land && !total) ? "pet" : (st.npcs[0]?.who ?? "pet"), text, 6000);
  }, [speakOut, st, kind, land, total]);

  useEffect(() => {
    const list = timers.current;
    if (process.env.NODE_ENV !== "production") (window as unknown as { __stage?: Sim }).__stage = simRef.current;
    playSfx(/^week\d?-/.test(st.id) ? "bell" : land ? "whistle" : "door");
    playBgm(st.bgm ?? "school");
    const seen = useAppStore.getState().storySeen;
    if (st.quest.steps?.some((q) => q.play)) void loadLife();
    const introKey = `intro-${st.id}`;
    const t = setTimeout(() => {
      if (st.intro && !seen.includes(introKey) && !seen.includes(landKey(st.id))) {
        simRef.current.paused = true;
        setTalk({ lines: st.intro, i: 0, end: false });
      } else {
        speakOut(st.hello.who, st.hello.text, 5200);
        list.push(setTimeout(askQuest, 7000));
      }
    }, 900);
    list.push(t, setTimeout(() => setGuide(false), 9000));
    return () => {
      list.forEach(clearTimeout);
      stopSpeaking();
    };
  }, [st, land, speakOut, askQuest]);

  // 글자판으로도 걷기
  useEffect(() => {
    const keys = new Set<string>();
    const set = () => {
      const k = (a: string, b: string) => (keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0);
      steer(simRef.current, k("ArrowRight", "ArrowLeft"), k("ArrowDown", "ArrowUp"));
    };
    const down = (e: KeyboardEvent) => {
      if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        keys.add(e.key);
        set();
      }
    };
    const up = (e: KeyboardEvent) => {
      keys.delete(e.key);
      set();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const goActivity = useCallback(
    (href: string) => {
      simRef.current.paused = true;
      playSfx("open");
      later(420, () => {
        stopSpeaking();
        const from = st.home ?? (st.id as InsideId);
        rememberInside(from);
        router.push(insideHref(href, from));
      });
    },
    [later, router, st.home, st.id],
  );

  /** 할 일을 다 했을 때: 꽃가루 → 마무리 대화 */
  const finale = useCallback(() => {
    playSfx("fanfare");
    setDone(true);
    apiRef.current?.burst("🌸⭐✨🎉💖", 40, true);
    later(900, () => apiRef.current?.burst("🌸⭐✨🎉💖", 40, true));
    later(2600, () => {
      simRef.current.paused = true;
      setTalk({ lines: st.quest.done, i: 0, end: true });
    });
  }, [later, st]);

  /** 걷기를 멈추고 이 자리의 손놀이를 연다 */
  const openPlay = useCallback(
    (step: Step, last: boolean) => {
      const s = simRef.current;
      s.paused = true;
      s.path = [];
      s.goal = null;
      s.input = { x: 0, z: 0 };
      busy.current = true;
      drag.current = null;
      setStick(null);
      setSay(null);
      setPlay({ step, last, ready: false });
      later(750, () => {
        stopSpeaking();
        playSfx("open");
        setPlay({ step, last, ready: true });
      });
    },
    [later],
  );
  /** 손놀이가 끝났거나 도중에 나왔다: 그 단계의 말을 이어서 하고 계속 걷는다 */
  const closePlay = (finished: boolean) => {
    if (!play || !busy.current) return;
    const { step, last } = play;
    busy.current = false;
    setPlay(null);
    const s = simRef.current;
    s.input = { x: 0, z: 0 };
    s.jump = false;
    s.paused = last;
    playSfx("whoosh");
    later(60, () => playBgm(st.bgm ?? "school"));
    if (!finished) later(150, () => speakOut("pet", LATER_OK[exits.current++ % LATER_OK.length], 2600));
    const wait = finished ? 350 : 2800;
    later(wait, () => {
      if (finished) apiRef.current?.burst(`${step.emoji}✨`, 10);
      speakOut(step.who, step.text, 5200);
    });
    if (last)
      later(wait + 3400, () => {
        s.paused = false;
        finale();
      });
  };

  const handle = useCallback(
    (list: Ev[]) => {
      const s = simRef.current;
      const at = list.find((e) => e.t === "step");
      const opens = at?.t === "step" ? st.quest.steps![at.i] : null;
      const stairs = list.find((e) => e.t === "act" && e.thing.act.t === "floor");
      if (stairs?.t === "act" && stairs.thing.act.t === "floor") {
        // 층을 옮기는 동안은 걷기를 멈추고, 이 층의 마무리는 하지 않는다
        s.paused = true;
        setSay(null);
        playSfx("step");
        onFloor?.(stairs.thing.act.to, stairs.thing.id);
        return;
      }
      const pickLine = (k: string) => WHOOPS[k][Math.floor(Math.random() * WHOOPS[k].length)];
      for (const e of list) {
        if (e.t === "jump") playSfx("jump");
        else if (e.t === "bounce") {
          playSfx("boing");
          if (Math.random() < 0.3) speakOut("pet", pickLine("bounce"), 1300);
        } else if (e.t === "touch") playSfx("kick");
        else if (e.t === "trick") {
          playSfx("yay");
          apiRef.current?.burst("✨🎉", 6);
          speakOut("pet", pickLine("trick"), 1200);
        } else if (e.t === "pump") {
          playSfx("swing");
          speakOut("pet", pickLine("pump"), 1100);
        } else if (e.t === "save") {
          playSfx("boing");
          speakOut("hotteok", pickLine("save"), 1500);
        } else if (e.t === "off") {
          playSfx("whoosh");
          setMode("walk");
        } else if (e.t === "near") {
          setNear(e.id);
          if (e.id) playSfx("tick");
        } else if (e.t === "pick") {
          playSfx("xylo", total - 1 - e.left);
          playSfx("coin");
          apiRef.current?.burst(st.quest.items[e.i].emoji, 6);
          setCount(progressOf(s));
          const it = st.quest.items[e.i];
          if (it.say) {
            speakOut(it.who || kind === "line" ? "friend" : "pet", it.say, 2600);
            if (e.left === 0) later(2700, () => speakOut("pet", kind === "line" ? `모두 모였다! ${st.quest.toName}까지 출발!` : `다 모았다! 이제 ${st.quest.toName} 쪽으로 가자!`, 5000));
          } else if (e.left === 0) {
            playSfx("treasure");
            speakOut("pet", `다 모았다! 이제 ${st.quest.toName} 쪽으로 가자!`, 5000);
          } else speakOut("pet", kind === "chase" ? CATCH[e.i % CATCH.length] : `${st.quest.name} 찾았다!`, 1600);
        } else if (e.t === "take") {
          const it = st.quest.items[e.i];
          playSfx("coin");
          setHeld(e.i);
          speakOut("pet", `영차! 다음은 ${it.toName}! 화살표를 따라가자!`, 3600);
        } else if (e.t === "give") {
          const it = st.quest.items[e.i];
          playSfx("ding");
          playSfx("yay");
          apiRef.current?.burst(`${it.emoji}💖`, 10);
          setCount(progressOf(s));
          setHeld(-1);
          const n = it.to!.startsWith("npc:") ? st.npcs[Number(it.to!.slice(4))].who : "pet";
          speakOut(n, it.thanks!, 3400);
        } else if (e.t === "wrong") {
          playSfx("boing");
          speakOut("pet", `이 물건은 ${st.quest.items[e.i].toName}! 화살표를 따라가 볼까?`, 3600);
        } else if (e.t === "step") {
          const q = st.quest.steps![e.i];
          playSfx("ding");
          apiRef.current?.burst(`${q.emoji}✨`, 10);
          setCount(progressOf(s));
          onStep?.(e.i);
          if (q.play) openPlay(q, e.i === total - 1);
          else if (e.i < total - 1) later(q.to.startsWith("npc:") ? 0 : 2300, () => speakOut(q.who, q.text, 5200));
        } else if (e.t === "wait") {
          playSfx("whistle");
          speakOut("nuri", "잠깐, 빨간불이네. 같이 기다리자꾸나.", 3600);
        } else if (e.t === "green") {
          playSfx("chime");
          speakOut("nuri", "초록불이다! 왼쪽 오른쪽 보고, 손을 번쩍!", 3600);
        } else if (e.t === "goal") {
          playSfx("goal");
          later(300, () => playSfx("cheer"));
          apiRef.current?.burst("⚽🎉⭐🎊", 26, true);
          setCount(progressOf(s));
          const l = GOAL_LINES[(e.n - 1) % GOAL_LINES.length];
          later(700, () => speakOut(l.who, l.text, 3400));
        } else if (e.t === "zone") setZone({ i: e.i, at: performance.now() });
        else if (e.t === "act") act(e.thing);
        else if (e.t === "talk") {
          const n = st.npcs[e.npc];
          playSfx("pop");
          speakOut(n.who, n.lines[talks.current++ % n.lines.length], 5000);
        } else if (e.t === "exit") {
          playSfx("door");
          forgetInside();
          router.push("/");
        } else if (e.t === "questdone") {
          // 마지막 자리에 손놀이가 있으면 그것이 끝난 뒤에(closePlay)
          if (!opens?.play) finale();
        }
      }
      function act(thing: Thing) {
        const a = thing.act;
        playSfx(thing.sfx as Sfx, thing.sfx === "xylo" ? 4 : 0);
        if (a.t === "go") {
          goActivity(a.href);
          return;
        }
        if (thing.burst) apiRef.current?.burst(thing.burst, 10);
        if (a.t !== "say" && a.t !== "launch" && a.t !== "lamp" && a.t !== "floor") setMode(a.t);
        if (!opens?.play) speakOut(land ? "pet" : st.hello.who, thing.line, 3600);
      }
    },
    [goActivity, land, later, router, speakOut, finale, openPlay, onFloor, onStep, st, total, kind],
  );

  const nextTalk = () => {
    if (!talk) return;
    playSfx("page");
    if (talk.i < talk.lines.length - 1) return setTalk({ ...talk, i: talk.i + 1 });
    setTalk(null);
    stopSpeaking();
    if (talk.end) {
      if (onFinish) return onFinish();
      const star = finishFun(doneKey);
      playSfx(star ? "find" : "yay");
      setReward(star ? "star" : "again");
    } else {
      simRef.current.paused = false;
      askQuest();
    }
  };

  const down = (e: React.PointerEvent) => {
    if ((drag.current && !e.isPrimary) || talk || reward || play) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* 이미 놓은 손가락 */
    }
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), moved: false };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    let dx = e.clientX - d.x;
    let dy = e.clientY - d.y;
    const len = Math.hypot(dx, dy);
    if (!d.moved && len < 12) return;
    d.moved = true;
    if (guide) setGuide(false);
    const max = 56;
    if (len > max) {
      dx *= max / len;
      dy *= max / len;
    }
    steer(simRef.current, dx / max, dy / max);
    setStick({ x: d.x, y: d.y, dx, dy });
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setStick(null);
    simRef.current.input = { x: 0, z: 0 };
    if (!d.moved && e.type === "pointerup") {
      const r = e.currentTarget.getBoundingClientRect();
      apiRef.current?.tap(e.clientX - r.left, e.clientY - r.top);
    }
  };

  const things = st.things;
  const nearThing = near ? things.find((t) => t.id === near) : null;
  const nearNpc = near?.startsWith("npc:") ? st.npcs[Number(near.slice(4))] : null;
  // 다 모은 것·들고 있는 물건을 건네줄 곳, 지금 차례인 곳
  const holding = kind === "carry" && held >= 0 && !done ? st.quest.items[held] : null;
  const bring = Boolean(near && !done && !st.pitch && (kind === "carry" ? holding?.to === near : kind !== "steps" && total > 0 && near === st.quest.to && count >= total));
  const stepNow = kind === "steps" && !done ? st.quest.steps![count] : null;
  const goSpots = things.filter((t) => t.act.t === "go");
  const button = (() => {
    if (mode === "ride") return { emoji: "🙌", label: "야호!" };
    if (mode === "swing") return { emoji: "🦵", label: "더 높이!" };
    if (mode === "sit") return { emoji: "🐾", label: "일어나기" };
    return { emoji: st.pitch ? "🦶" : st.swim ? "🫧" : st.air ? "🎈" : "🐾", label: st.pitch ? "뻥!" : st.swim ? "헤엄" : st.air ? "둥실" : "폴짝" };
  })();
  const actLabel = bring ? { emoji: holding?.emoji ?? st.quest.emoji, label: st.quest.go ?? (kind === "line" ? "다 왔다!" : "가져다주기") } : nearThing ? { emoji: nearThing.emoji, label: nearThing.label } : nearNpc ? { emoji: "💬", label: nearNpc.who === "pet" ? "말하기" : CHARACTERS[nearNpc.who].name } : near === "exit" ? { emoji: "🚪", label: "나가기" } : null;
  const petName = pet?.name ?? "펫";

  /** 귀가 산책 나간 이(대화 얼굴에서도 귀를 뗀다) */
  const earless = (who: string) => (who === "pet" ? (st.bare ?? 0) : (st.npcs.find((n) => n.who === who)?.bare ?? 0)) > count;

  return (
    <>
    <Earless.Provider value={earless}>
    <main className="fixed inset-0 overflow-hidden bg-sky-100 select-none" style={{ touchAction: "none" }} inert={Boolean(play?.ready)}>
      <div className="absolute inset-0" style={{ touchAction: "none" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}>
        {hydrated && <StageScene st={done && after ? after : st} simRef={simRef} apiRef={apiRef} onEvents={handle} reduce={reduce} rest={Boolean(play?.ready)} />}
      </div>
      {stick && (
        <div aria-hidden className="pointer-events-none absolute size-32 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white/70 bg-white/25" style={{ left: stick.x, top: stick.y }}>
          <span className="absolute top-1/2 left-1/2 size-14 rounded-full bg-white/90 shadow-lg" style={{ transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))` }} />
        </div>
      )}

      {/* 위: 나가기 · 모은 것 */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto flex max-w-lg items-start justify-between gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        <Link
          href={land ? "/land" : "/"}
          onClick={(e) => {
            if (back) {
              e.preventDefault();
              playSfx("page");
              back.go();
              return;
            }
            forgetInside();
            playSfx("door");
          }}
          className="chunky font-display pointer-events-auto inline-flex min-h-16 items-center gap-1.5 rounded-[22px] bg-white px-4 text-xl whitespace-nowrap text-slate-700 [--chunky:#e2e8f0]"
        >
          <span aria-hidden className="text-2xl">
            {back?.emoji ?? (land ? "🚂" : "🚪")}
          </span>
          {back?.label ?? (land ? "기차역" : "나가기")}
        </Link>
        <div className="flex flex-col items-end gap-2">
          {total > 0 && (
            <button type="button" onClick={askQuest} aria-label={`${st.quest.name} ${count}개. ${st.quest.ask}`} className="chunky font-display pointer-events-auto inline-flex min-h-16 items-center gap-2 rounded-[22px] bg-amber-100 px-4 text-xl text-amber-900 [--chunky:#f2c77c]">
              <span aria-hidden className="text-2xl">
                {done ? "🌟" : (stepNow?.emoji ?? holding?.emoji ?? st.quest.emoji)}
              </span>
              {(tally?.from ?? 0) + count} / {tally?.total ?? total}
            </button>
          )}
          {hud}
          {!land &&
            mode === "walk" &&
            goSpots.map((g) => (
              <button key={g.id} type="button" onClick={() => walkToSpot(simRef.current, [g.x, g.z], g.id)} className="chunky font-display btn-shine pointer-events-auto inline-flex min-h-14 items-center gap-1.5 rounded-[20px] bg-gradient-to-b from-amber-300 to-orange-400 px-3 text-lg text-white [--chunky:#d9771c]">
                <span aria-hidden>{g.emoji}</span>
                {g.label} ▶
              </button>
            ))}
        </div>
      </header>

      {/* 들어선 방 이름 */}
      {zone && !talk && !reward && st.zones && (
        <p key={zone.at} className="zone-sign font-display pointer-events-none absolute inset-x-0 top-[calc(max(10px,env(safe-area-inset-top))+154px)] z-10 mx-auto w-fit rounded-[22px] border-4 border-white bg-amber-300 px-5 py-2 text-2xl text-amber-950 shadow-lg" role="status">
          {st.zones[zone.i].emoji} {st.zones[zone.i].name}
        </p>
      )}

      {/* 말풍선 */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(122px+env(safe-area-inset-bottom))] z-10 px-3" aria-live="polite">
        <AnimatePresence>
          {say && !talk && !reward && (
            <motion.div key={say.at} initial={{ y: 18, opacity: 0, scale: 0.92 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 24 }} className="glass-strong mx-auto flex max-w-md items-center gap-2 rounded-[26px] p-3 shadow-xl">
              {say.who !== "friend" && (
                <span className="-my-1 shrink-0">
                  <TalkFace who={say.who} text={say.text} size={72} own />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <span className="font-display text-base text-violet-600">{say.who === "pet" ? petName : say.who === "friend" ? "친구" : CHARACTERS[say.who].name}</span>
                <p className="font-display text-lg leading-snug min-[400px]:text-xl break-keep text-slate-800">{say.text}</p>
              </div>
              <span className="pointer-events-auto">
                <SpeakButton text={say.text} who={say.who} />
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 아래: 만지기 · 폴짝 */}
      {!talk && !reward && !play && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[calc(16px+env(safe-area-inset-bottom))] z-10 mx-auto flex max-w-lg items-end justify-between gap-3 px-3">
          {mode === "walk" && actLabel ? (
            <button type="button" onClick={() => near && handle(doAct(simRef.current, near))} className="chunky font-display btn-shine pointer-events-auto flex min-h-20 min-w-0 flex-1 items-center justify-center gap-2 rounded-[28px] bg-gradient-to-b from-lime-300 to-emerald-500 px-4 text-2xl leading-tight break-keep text-white [--chunky:#2b8a3e]">
              <span aria-hidden className="text-3xl">
                {actLabel.emoji}
              </span>
              {actLabel.label}
            </button>
          ) : mode === "swing" ? (
            <button
              type="button"
              onClick={() => {
                if (getOff(simRef.current)) {
                  setMode("walk");
                  playSfx("whoosh");
                  speakOut("pet", "날아간다아아!", 1600);
                }
              }}
              className="chunky font-display pointer-events-auto flex min-h-20 flex-1 items-center justify-center gap-2 rounded-[28px] bg-white px-4 text-2xl text-slate-700 [--chunky:#e2e8f0]"
            >
              🦅 휙 내리기
            </button>
          ) : guide ? (
            <p className="font-display glass-strong flex min-h-16 flex-1 items-center rounded-[24px] px-4 text-lg leading-snug break-keep text-slate-700">👆 화면을 끌면 걸어가!</p>
          ) : (
            <span className="flex-1" />
          )}
          <button
            type="button"
            onPointerDown={() => (simRef.current.jump = true)}
            onClick={(e) => {
              if (e.detail === 0) simRef.current.jump = true;
            }}
            className="chunky font-display pointer-events-auto grid size-24 shrink-0 place-items-center content-center rounded-full bg-gradient-to-b from-sky-300 to-blue-500 text-lg leading-none text-white [--chunky:#1c5fb8]"
          >
            <span aria-hidden className="text-4xl">
              {button.emoji}
            </span>
            {button.label}
          </button>
        </div>
      )}

      {talk && <Talk line={talk.lines[talk.i]} next={talk.lines[talk.i + 1]} last={talk.i === talk.lines.length - 1} reduce={reduce} onNext={nextTalk} />}
      {reward && (
        <div className="absolute inset-x-0 bottom-[calc(14px+env(safe-area-inset-bottom))] z-20 px-3">
          <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="glass-strong mx-auto max-w-md rounded-[30px] p-4 text-center shadow-2xl">
            <p className="font-display text-3xl text-slate-800">{reward === "star" ? land ? "⭐ 처음 별을 찾았어!" : "⭐ 별을 받았어!" : "🎉 또 해냈어!"}</p>
            {onNext && (
              <button type="button" onClick={onNext} className={`${PILL} btn-shine mt-3 w-full bg-gradient-to-b from-lime-300 to-emerald-500 text-2xl text-white [--chunky:#2b8a3e]`}>
                📖 다음 이야기 ▶
              </button>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setReward(null);
                  simRef.current.paused = false;
                  playSfx("pop");
                }}
                className={`${PILL} bg-gradient-to-b from-amber-300 to-orange-400 text-white [--chunky:#d9771c]`}
              >
                🎈 더 놀기
              </button>
              <Link href={land ? "/land" : "/"} onClick={() => playSfx("door")} className={`${PILL} bg-white text-slate-600 [--chunky:#e2e8f0]`}>
                {land ? "🚂 기차역" : "🏡 마을로"}
              </Link>
            </div>
          </motion.div>
        </div>
      )}
      {!hydrated && <p className="font-display absolute inset-0 grid place-items-center text-2xl text-slate-600">{st.emoji} 가는 중…</p>}
    </main>
    </Earless.Provider>
    {play?.ready && play.step.play && (
      <div className="fixed inset-0 z-50 bg-amber-50">
        <Suspense fallback={null}>
          {isLabId(play.step.play) ? <LabPlay id={play.step.play} onExit={closePlay} /> : <LifeClient id={play.step.play} onExit={closePlay} />}
        </Suspense>
      </div>
    )}
    </>
  );
}
