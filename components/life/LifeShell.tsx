"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { flushSync } from "react-dom";
import { useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Pet from "@/components/game/Pet";
import TalkFace from "@/components/game/TalkFace";
import CastTag from "@/components/game/CastTag";
import RewardPanel from "@/components/game/RewardPanel";
import { SpeakButton } from "@/components/ui";
import { CHARACTERS, type CastId } from "@/lib/cast";
import { EAT_IDS, TREE_IDS, type LifeGame, type LifeId } from "@/lib/life";
import { LifeExit } from "./exit";
import { playSfx } from "@/lib/sfx";
import { stageFromXp, XP } from "@/lib/pet";
import { useAppStore } from "@/lib/store";
import { isSpeaking, prepareLine, speak, speakWhenFree, stopSpeaking, toSpeakable } from "@/lib/tts";
import { hasBatchim, iGa } from "@/lib/josa";
import { playBgm, type BgmTrack } from "@/lib/bgm";
import { usePetLook } from "@/components/game/usePetLook";
import { AssistContext, Burst, HintDelayScale, type Assist } from "./kit";
import { POPO_AFTER, metPopo, storyReturnFor } from "@/lib/story";
import { LIFE_AREA } from "@/lib/practice";

/** 이 놀이를 이끄는 이(없으면 보리 선생님) */
const hostOf = (game: LifeGame): CastId => game.host ?? "bori";
/** 놀이에 어울리는 음악 */
function bgmOf(id: LifeId): BgmTrack {
  if ((EAT_IDS as readonly LifeId[]).includes(id) || id === "milk" || id === "lunch") return "lunchroom";
  if (id === "hurt" || id.startsWith("say-") || id.startsWith("hear-")) return "tree";
  return ["pencilcase", "sharpen", "grip", "trace", "draw", "scissors"].includes(id) ? "school" : "minigame";
}
/** 부르는 말: 선생님이면 "선생님", 아니면 이름 */
const callOf = (game: LifeGame): string => {
  const name = CHARACTERS[hostOf(game)].name;
  return name.endsWith("선생님") ? "선생님" : name;
};
/** 친구를 부를 때 */
const HEY: Partial<Record<CastId, string>> = { popo: "포포야", kongi: "콩이야", sagak: "사각아", maekom: "매콤아", hotteok: "호떡아", kkokkal: "꼬깔아" };
/** ~이랑 / ~랑 */
const withOf = (game: LifeGame): string => `${callOf(game)}${hasBatchim(callOf(game)) ? "이랑" : "랑"}`;
const KIDS: CastId[] = ["popo", "tori", "kongi", "sagak", "maekom", "hotteok", "kkokkal", "dahae"];

/** 단계 진행: 다음 단계로 넘어가기 전에 칭찬을 잠깐 보여 준다(연타해도 한 번만) */
export function useLifeSteps(game: LifeGame) {
  const [step, setStep] = useState(0);
  const [toast, setToast] = useState<{ key: number; text: string } | null>(null);
  const stepRef = useRef(0);
  const busy = useRef(false);
  /** 이번 단계를 선생님이 같이 해 줬는지 */
  const helpedNow = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const next = useCallback(
    (delay = 1700) => {
      if (busy.current) return;
      busy.current = true;
      const s = stepRef.current;
      const praise = game.steps[s]?.praise ?? "잘했어!";
      const text = helpedNow.current ? `${withOf(game)} 같이 했어!` : praise;
      helpedNow.current = false;
      setToast({ key: Date.now(), text });
      playSfx("chime");
      // 칭찬도 소리로(글을 못 읽는 아이). 게임이 다른 말을 읽고 있으면 끊지 않는다
      if (!isSpeaking()) speak(toSpeakable(text), "ko-KR", {}, hostOf(game));
      timers.current.push(
        setTimeout(() => {
          stepRef.current = s + 1;
          // 화면과 손동작 처리를 한 번에 바꾼다: 그 사이에 들어온 앞 걸음의 손동작이 다음 걸음까지 해내지 않게
          flushSync(() => setStep(s + 1));
          busy.current = false;
        }, delay),
      );
      timers.current.push(setTimeout(() => setToast(null), delay + 500));
    },
    [game],
  );
  /** 지금 단계를 선생님이 같이 했다고 표시(다음 칭찬이 "같이 했어!"가 된다) */
  const markHelp = useCallback(() => {
    helpedNow.current = true;
  }, []);
  const isBusy = useCallback(() => busy.current, []);

  /** 이번 단계의 도움 단계(1 말+손가락, 2 목표 반짝, 3 같이 하기)와 엉뚱한 곳에 놓은 횟수. 단계가 바뀌면 처음부터 */
  const [assistState, setAssist] = useState({ step: -1, level: 0, misses: 0, last: "" });
  const assist = assistState.step === step ? assistState : { step, level: 0, misses: 0, last: "" };
  /** 엉뚱한 곳에 놓았을 때: 이유 한 문장(같은 말 되풀이 없이), 두 번째부터 목표 반짝 */
  /** 이번 단계에서 엉뚱한 곳에 놓은 횟수(보호자용 신호는 단계마다 두 번째에 한 번만) */
  /** 방금 들려준 이유 한마디: 잠깐 말풍선에도 보여 준다(소리를 끈 아이) */
  const [remark, setRemark] = useState<{ step: number; text: string } | null>(null);
  const remarkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (remarkTimer.current && clearTimeout(remarkTimer.current)), []);
  const missCount = useRef({ step: -1, n: 0 });
  const lastReason = useRef("");
  const miss = useCallback((reason: string) => {
    playSfx("boing");
    const at = stepRef.current;
    const mc = missCount.current.step === at ? missCount.current : { step: at, n: 0 };
    if (mc.n === 0) lastReason.current = "";
    missCount.current = { step: at, n: mc.n + 1 };
    if (mc.n + 1 === 2) useAppStore.getState().notePractice(LIFE_AREA[game.id], "miss");
    const n = mc.n + 1;
    const text = reason === lastReason.current ? "반짝이는 곳을 봐! 거기에 놓으면 돼." : n >= 2 ? `${reason} 반짝이는 곳을 봐!` : reason;
    lastReason.current = reason;
    speak(toSpeakable(text), "ko-KR", {}, hostOf(game));
    setRemark({ step: at, text });
    if (remarkTimer.current) clearTimeout(remarkTimer.current);
    remarkTimer.current = setTimeout(() => setRemark(null), 4200);
    setAssist((a) => {
      const base = a.step === at ? a : { step: at, level: 0, misses: 0, last: "" };
      return { ...base, misses: base.misses + 1, last: reason };
    });
  }, [game]);
  const setHelpLevel = useCallback((level: number) => {
    const at = stepRef.current;
    setAssist((a) => ({ ...(a.step === at ? a : { step: at, level: 0, misses: 0, last: "" }), level }));
  }, []);
  return { step, next, toast, finished: step >= game.steps.length, stepRef, isBusy, markHelp, assist, miss, setHelpLevel, remark: remark?.step === step ? remark.text : "" };
}

type Props = {
  game: LifeGame;
  flow: ReturnType<typeof useLifeSteps>;
  /** "도와주세요": 선생님이 지금 단계를 같이 해 준다 */
  onHelp: () => void;
  children: ReactNode;
  /** 장면 배경 */
  bg?: string;
  /** 한 번 더(처음부터) */
  onAgain: () => void;
};

export default function LifeShell({ game, flow, onHelp, children, onAgain, bg = "from-sky-100 to-amber-50" }: Props) {
  // 처음 하는 놀이면 다해 도깨비의 소동부터
  const [phase, setPhase] = useState<"oops" | "intro" | "play">(() => (game.oops && !useAppStore.getState().lifeDone[game.id] ? "oops" : "intro"));
  const [helping, setHelping] = useState(false);
  /** 선생님이랑 같이 하기: 마지막 한 번은 아이가 직접 톡(이 단계 번호를 기다림) */
  const [waitTap, setLastTap] = useState<number | null>(null);
  // 그 사이 단계가 넘어갔으면(아이가 스스로 해냄) 기다리지 않는다
  const lastTap = waitTap !== null && waitTap === flow.step ? waitTap : null;
  const finishTogether = () => {
    if (lastTap === null) return;
    const at = lastTap;
    setLastTap(null);
    if (flow.stepRef.current !== at || flow.isBusy()) return;
    playSfx("pop");
    flow.markHelp();
    onHelp();
  };
  const [helps, setHelps] = useState(0);
  const cur = flow.assist;
  const assistValue: Assist = { level: cur.level, misses: cur.misses, miss: flow.miss };
  // 이미 해 본 놀이면 도움 손가락을 늦게(처음 들어올 때 값으로 고정: 끝나고 기록이 바뀌어도 그대로)
  const [replay] = useState(() => (useAppStore.getState().lifeDone[game.id] ?? 0) > 0);
  const teacher = CHARACTERS[hostOf(game)];
  const call = callOf(game);
  const withCall = withOf(game);
  const kid = KIDS.includes(teacher.id as CastId);
  const almost = `${iGa(call)} 거의 다 했어. 마지막은 네가 톡 눌러 줘!`;
  const say = phase === "intro" ? `${game.intro} ${game.calm}` : flow.finished ? "" : game.steps[flow.step].say;

  const bubble = helping ? `좋아, 같이 해 보자! ${iGa(call)} 도와줄게.` : lastTap !== null ? almost : flow.remark || say;

  // 자리마다 다른 음악: 다해의 소동 → 급식실·교실·나무 아래·놀이
  useEffect(() => {
    playBgm(phase === "oops" ? "mischief" : bgmOf(game.id));
  }, [phase, game.id]);

  // 단계가 바뀌면 선생님 말을 읽어 준다(화면을 이미 한 번 눌렀으므로 소리가 난다)
  useEffect(() => {
    if (phase !== "play" || flow.finished) return;
    // 게임이 읽고 있는 말(칭찬·친구 대답)이 끝난 뒤에 읽는다
    let cancel = () => {};
    const t = setTimeout(() => {
      cancel = speakWhenFree(toSpeakable(game.steps[flow.step].say), 7000, hostOf(game));
    }, 250);
    // 놀이하는 동안 칭찬과 다음 걸음 말을 미리 만들어 둔다
    const ahead = setTimeout(() => {
      prepareLine(hostOf(game), toSpeakable(game.steps[flow.step].praise ?? "잘했어!"));
      prepareLine(hostOf(game), toSpeakable(game.steps[flow.step + 1]?.say ?? ""));
    }, 2500);
    return () => {
      clearTimeout(t);
      clearTimeout(ahead);
      cancel();
    };
  }, [phase, flow.step, flow.finished, game]);
  useEffect(() => () => stopSpeaking(), []);

  const help = () => {
    if (helping || lastTap !== null || flow.isBusy()) return;
    const at = flow.stepRef.current;
    // 1번: 말로 다시 + 도움 손가락 바로, 2번: 놓을 곳 반짝, 3번: 선생님이랑 같이 하기
    if (cur.level < 2) {
      const level = cur.level + 1;
      flow.setHelpLevel(level);
      playSfx("pop");
      const step = game.steps[at];
      speak(
        toSpeakable(level === 1 ? `${step.say} 손가락이 알려 주는 대로 해 봐.` : "반짝이는 곳을 봐! 끌기가 어려우면 톡 누르고, 놓을 곳을 톡 눌러도 돼."),
        "ko-KR",
        {},
        hostOf(game),
      );
      return;
    }
    flow.setHelpLevel(3);
    useAppStore.getState().notePractice(LIFE_AREA[game.id], "help");
    setHelps((n) => n + 1);
    setHelping(true);
    playSfx("pop");
    speak(`좋아, 같이 해 보자! ${almost}`, "ko-KR", {}, hostOf(game));
    setTimeout(() => {
      // 기다리는 사이 아이가 스스로 해냈으면 대신 하지 않는다. 아니면 마지막 톡은 아이 몫
      if (flow.stepRef.current === at && !flow.isBusy()) setLastTap(at);
      setHelping(false);
    }, 1200);
  };

  return (
    <div className={`fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-b ${bg}`}>
      {/* 위: 나가기 · 제목 · 단계 점 */}
      <header className="relative z-40 flex items-center gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        <BackButton />
        <div className="min-w-0 flex-1">
          <p className="font-display truncate text-xl text-slate-700">
            {game.emoji} {game.title}
          </p>
          {phase === "play" && (
            <div className="mt-1 flex gap-1" role="img" aria-label={`${game.steps.length}단계 중 ${Math.min(flow.step + 1, game.steps.length)}단계`}>
              {game.steps.map((_, i) => (
                <span key={i} className={`h-2.5 flex-1 rounded-full transition-colors ${i < flow.step ? "bg-emerald-400" : i === flow.step ? "bg-amber-400" : "bg-white/80"}`} />
              ))}
            </div>
          )}
        </div>
      </header>

      {phase === "oops" ? (
        <Oops oops={game.oops!} onNext={() => setPhase("intro")} />
      ) : phase === "intro" ? (
        <Intro game={game} onStart={() => setPhase("play")} />
      ) : flow.finished ? (
        <Finish game={game} helps={helps} onAgain={onAgain} />
      ) : (
        <>
          {/* 장면 */}
          {/* touch-none: 그림(SVG) 안의 물건은 touch-action이 안 먹는 브라우저가 있어, 장면 전체에서 스크롤로 손가락을 빼앗기지 않게 한다 */}
          <div onContextMenu={(e) => e.preventDefault()} className={`relative mx-auto min-h-0 w-full max-w-lg flex-1 touch-none select-none [-webkit-touch-callout:none] ${helping ? "pointer-events-none" : ""}`}>
            <HintDelayScale.Provider value={replay ? 2 : 1}>
              <AssistContext.Provider value={assistValue}>
                <div className="absolute inset-0">{children}</div>
              </AssistContext.Provider>
            </HintDelayScale.Provider>
            {lastTap !== null && (
              <div className="absolute inset-0 z-30 grid place-items-center bg-white/30">
                <motion.button
                  type="button"
                  onClick={finishTogether}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: [1, 1.08, 1], opacity: 1 }}
                  transition={{ scale: { repeat: Infinity, duration: 1.1 }, opacity: { duration: 0.2 } }}
                  className="chunky font-display flex min-h-28 min-w-56 flex-col items-center justify-center rounded-[2rem] bg-gradient-to-b from-amber-300 to-orange-400 px-6 text-2xl text-white shadow-xl [--chunky:#d9771c]"
                >
                  <span className="text-5xl" aria-hidden>
                    👆
                  </span>
                  마지막은 내가 톡!
                </motion.button>
              </div>
            )}
          </div>

          {/* 칭찬 */}
          <AnimatePresence>
            {flow.toast && (
              <motion.div
                key={flow.toast.key}
                initial={{ scale: 0.6, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="pointer-events-none absolute inset-x-0 top-24 z-50 flex justify-center px-4"
                role="status"
              >
                <p className="font-display rounded-full bg-white/95 px-5 py-2 text-xl text-balance text-emerald-600 shadow-xl">⭐ {flow.toast.text}</p>
              </motion.div>
            )}
          </AnimatePresence>
          <Burst show={Boolean(flow.toast)} />

          {/* 아래: 선생님 말 + 도와주세요 */}
          <footer className="relative z-40 mx-auto w-full max-w-lg px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            <div className="glass-strong flex items-center gap-2 rounded-[26px] p-2 shadow-lg">
              <div className="shrink-0">
                <TalkFace who={teacher.id} text={flow.toast?.text ?? bubble} size={72} own />
              </div>
              <div className="min-w-0 flex-1">
                <CastTag id={teacher.id} className="text-sm" />
                <p className="font-display text-lg leading-snug text-slate-700">{bubble}</p>
              </div>
              <SpeakButton text={say} who={teacher.id} />
            </div>
            <button
              type="button"
              onClick={help}
              disabled={helping || Boolean(flow.toast)}
              className="chunky font-display mt-2 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white/90 text-lg text-slate-600 [--chunky:#e2e8f0] disabled:opacity-60"
            >
              <span className="text-2xl" aria-hidden>
                🙋
              </span>
              {cur.level === 0 ? kid ? `${HEY[teacher.id as CastId] ?? call}, 도와줘!` : `${call}, 도와주세요!` : cur.level === 1 ? `어디에 하는지 보여 ${kid ? "줘" : "주세요"}!` : `${withCall} 같이 ${kid ? "할래" : "할래요"}!`}
            </button>
          </footer>
        </>
      )}
    </div>
  );
}

const BACK: Record<string, { emoji: string; say: string; go: string }> = {
  "/notebook": { emoji: "📒", say: "수첩으로 돌아가기", go: "📒 수첩으로" },
  "/tree": { emoji: "🌳", say: "손바닥 나무로 돌아가기", go: "🌳 나무로" },
  "/": { emoji: "🏡", say: "마을로 돌아가기", go: "🏡 마을로" },
};

function useBack() {
  return storyReturnFor(useSearchParams().get("from"));
}

function BackButton() {
  const back = useBack();
  const exit = useContext(LifeExit);
  if (exit)
    return (
      <button type="button" onClick={() => exit(false)} aria-label="이야기로 돌아가기" className="chunky grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-2xl [--chunky:#e2e8f0]">
        🏫
      </button>
    );
  return (
    <Link href={back} aria-label={BACK[back].say} className="chunky grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-2xl [--chunky:#e2e8f0]">
      {BACK[back].emoji}
    </Link>
  );
}

/** 다해 도깨비가 대신 해 주려다 벌어진 소동(처음 한 번) */
function Oops({ oops, onNext }: { oops: { emoji: string; text: string }; onNext: () => void }) {
  useEffect(() => {
    playSfx("magic");
    const t = setTimeout(() => playSfx("boing"), 700);
    const cancel = speakWhenFree(toSpeakable(oops.text), 1500, "dahae");
    return () => {
      clearTimeout(t);
      cancel();
    };
  }, [oops.text]);
  return (
    <main className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col items-center px-5 pb-[max(16px,env(safe-area-inset-bottom))]">
      <div className="flex min-h-0 w-full flex-1 flex-col items-center overflow-y-auto">
        <div className="my-auto flex w-full flex-col items-center gap-3 py-2">
      <motion.p aria-hidden initial={{ scale: 0.2, rotate: -40 }} animate={{ scale: [0.2, 1.5, 1], rotate: [-40, 25, -8, 0] }} transition={{ duration: 0.9 }} className="text-[clamp(56px,13dvh,130px)] leading-none whitespace-nowrap">
        {oops.emoji}
      </motion.p>
      <motion.div animate={{ rotate: [-5, 5, -5], y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 0.8 }}>
        <TalkFace who="dahae" text={oops.text} size={118} stage={4} own />
      </motion.div>
      <div className="glass-strong flex w-full items-center gap-2 rounded-[26px] p-3 shadow">
        <div className="min-w-0 flex-1">
          <CastTag id="dahae" className="text-sm" />
          <p className="font-display text-xl leading-snug break-keep text-slate-700">{oops.text}</p>
        </div>
        <SpeakButton text={oops.text} who="dahae" />
      </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          playSfx("pop");
          onNext();
        }}
        className="chunky btn-shine font-display mt-2 min-h-20 w-full shrink-0 rounded-[28px] bg-gradient-to-b from-sky-300 to-blue-500 text-3xl text-white [--chunky:#1c5fb8]"
      >
        내가 해 볼게! ▶
      </button>
    </main>
  );
}

function Intro({ game, onStart }: { game: LifeGame; onStart: () => void }) {
  const teacher = CHARACTERS[hostOf(game)];
  const [popo] = useState(() => metPopo(useAppStore.getState().chapterDone));
  const text = `${game.intro} ${game.calm}`;
  // 들어오자마자 읽어 준다(앞 화면에서 이미 눌렀으므로 소리가 난다)
  useEffect(() => speakWhenFree(toSpeakable(text), 1500, hostOf(game)), [text, game]);
  return (
    <main className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col items-center px-5 pb-[max(16px,env(safe-area-inset-bottom))]">
      <div className="flex min-h-0 w-full flex-1 flex-col items-center overflow-y-auto">
        <div className="my-auto flex w-full flex-col items-center gap-3 py-3">
          <motion.div initial={{ scale: 0.5, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 12 }} className="grid size-[clamp(88px,17dvh,144px)] shrink-0 place-items-center rounded-[36px] bg-white text-[clamp(52px,10dvh,92px)] leading-none shadow-xl">
            {game.emoji}
          </motion.div>
          <h1 className="font-display text-center text-3xl break-keep text-slate-700 min-[400px]:text-4xl">{game.title}</h1>
          <div className="glass-strong w-full rounded-[26px] p-3 shadow">
            <div className="flex items-center gap-2">
              <TalkFace who={teacher.id} text={text} size={84} own />
              <CastTag id={teacher.id} className="min-w-0 flex-1 text-base" />
              <SpeakButton text={text} who={teacher.id} />
            </div>
            <p className="font-display mt-1 px-1 text-xl leading-snug break-keep text-slate-700">
              {game.intro} <span className="text-violet-600">{game.calm}</span>
            </p>
          </div>
          {popo && !game.after && <FriendSays who="popo" text="나도 옆에서 보고 따라 해 볼게!" />}
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          playSfx("pop");
          onStart();
        }}
        className="chunky btn-shine font-display mt-2 min-h-20 w-full shrink-0 rounded-[28px] bg-gradient-to-b from-amber-300 to-orange-400 text-3xl text-white [--chunky:#d9771c]"
      >
        해 볼래! ▶
      </button>
    </main>
  );
}

function Finish({ game, helps, onAgain }: { game: LifeGame; helps: number; onAgain: () => void }) {
  const back = useBack();
  const exit = useContext(LifeExit);
  const leaf = TREE_IDS.includes(game.id);
  const finishLife = useAppStore((s) => s.finishLife);
  const advanceStory = useAppStore((s) => s.advanceStory);
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const look = usePetLook();
  const [first, setFirst] = useState<boolean | null>(null);
  const [tip, setTip] = useState(false);
  const saved = useRef(false);
  // 놀이를 마치기 전 기록으로 판단(1장 책가방을 끝낸 순간엔 아직 포포를 안 만났다)
  const [popoLine] = useState(() => (metPopo(useAppStore.getState().chapterDone) ? POPO_AFTER[game.id] : undefined));
  const after: { who: CastId; text: string } | undefined = game.after ?? (popoLine ? { who: "popo", text: popoLine } : undefined);
  const lines = [
    game.done,
    helps === 0
      ? "끝까지 혼자 해 본 네가 정말 자랑스러워!"
      : helps * 2 > game.steps.length
        ? `${withOf(game)} 같이 끝까지 해 봤어! 다음엔 네가 ${callOf(game)}한테 보여 줄래?`
        : "어려울 때 도와 달라고 말한 것도 정말 잘한 거야!",
  ];

  useEffect(() => {
    if (saved.current) return;
    saved.current = true;
    setFirst(finishLife(game.id).first);
    advanceStory(`play:${game.id}`);
    playSfx("sparkle");
    playBgm("celebrate");
    const cancels = [speakWhenFree(toSpeakable(lines.join(" ")), 7000, hostOf(game))];
    // 친구 말은 칭찬을 다 읽은 뒤에
    const t = setTimeout(() => {
      if (after) cancels.push(speakWhenFree(toSpeakable(after.text), 15000, after.who));
    }, 800);
    return () => {
      clearTimeout(t);
      cancels.forEach((c) => c());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="relative mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-4 overflow-y-auto px-5 pt-4 pb-4">
      <Burst show emoji={["⭐", "🎉", game.sticker.emoji]} />
      {pet && (
        <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} look={look} size={exit ? 120 : 150} mood="cheer" />
        </motion.div>
      )}
      <div className="glass-strong w-full rounded-[28px] p-4 text-center shadow-lg">
        <p className="font-display text-2xl leading-snug text-slate-700">{lines[0]}</p>
        <p className="font-display mt-2 text-lg text-violet-600">{lines[1]}</p>
        <div className="mt-2 flex justify-center">
          <SpeakButton text={lines.join(" ")} who={hostOf(game)} />
        </div>
      </div>
      {after && <FriendSays who={after.who} text={after.text} delay={1.2} />}
      {leaf && first && <p className="font-display rounded-full bg-lime-100 px-5 py-2 text-xl text-lime-900">🖐️ 손바닥 나무에 새 잎이 돋았어!</p>}
      {/* 보상은 하나로(별·성장·스티커 한 줄, lib/rewards.ts) */}
      {first !== null && (
        <div className="w-full">
          <RewardPanel stars={first ? 1 : 0} xp={first ? XP.lifeFirst : XP.lifeReplay} collect={first ? { what: "스티커", name: game.sticker.name, where: "수첩", emoji: game.sticker.emoji } : undefined} />
        </div>
      )}
      {/* 작은 휴대폰에서도 나가는 단추는 늘 보이게 아래에 붙여 둔다 */}
      <div className="sticky -bottom-4 z-20 -mx-5 grid w-screen max-w-md grid-cols-2 gap-2 bg-gradient-to-t from-violet-100 from-75% to-violet-100/0 px-5 pt-6 pb-5">
        <button type="button" onClick={onAgain} className="chunky font-display flex min-h-16 items-center justify-center rounded-3xl bg-white text-xl text-slate-700 [--chunky:#e2e8f0]">
          🔁 한 번 더
        </button>
        {exit ? (
          <button type="button" onClick={() => exit(true)} className="chunky btn-shine font-display flex min-h-16 items-center justify-center rounded-3xl bg-gradient-to-b from-emerald-300 to-teal-500 text-xl text-white [--chunky:#0f8f74]">
            이야기로 ▶
          </button>
        ) : (
          <Link href={back} className="chunky btn-shine font-display flex min-h-16 items-center justify-center rounded-3xl bg-gradient-to-b from-emerald-300 to-teal-500 text-xl text-white [--chunky:#0f8f74]">
            {BACK[back].go}
          </Link>
        )}
      </div>
      <button type="button" onClick={() => setTip(!tip)} className="font-display min-h-14 w-full rounded-2xl bg-white/70 px-4 text-base text-slate-600">
        👨‍👩‍👧 어른과 함께 진짜로 해 보기 {tip ? "▲" : "▼"}
      </button>
      {tip && (
        <div className="w-full rounded-2xl bg-white px-4 py-3 text-base leading-relaxed text-slate-700">
          <p>{game.parentTip}</p>
          {game.vary && <p className="mt-2 text-slate-500">💡 {game.vary}</p>}
        </div>
      )}
    </main>
  );
}

/** 친구가 옆에서 한마디(포포는 이야기에서 만난 뒤에만) */
function FriendSays({ who, text, delay = 0.4 }: { who: CastId; text: string; delay?: number }) {
  return (
    <motion.div initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay, type: "spring", stiffness: 260, damping: 16 }} className="flex w-full items-center gap-2">
      <TalkFace who={who} text={text} size={72} stage={2} own />
      <p className="font-display flex-1 rounded-3xl rounded-bl-md bg-yellow-50 px-4 py-2 text-lg leading-snug text-amber-800 shadow">
        <CastTag id={who} tone="amber" className="text-sm" />
        <br />
        {text}
      </p>
    </motion.div>
  );
}

