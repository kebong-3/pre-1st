"use client";

/**
 * 2부 이야기 화면: 지금 퀘스트 단계가 "장면"이면 그 장면을, 다 한 장이면 모든 장면을 다시 보기로.
 * 장면 = 대화(큰 그림·이름·읽어 주기) · 놀이(MiniGamePlayer) · 고르기(3개까지, 다른 걸 고르면 다정한 설명 뒤 다시).
 * 장면이 끝나면 다음 퀘스트(마을에서 할 일)를 알려 주거나, 장이 끝났으면 도장.
 */

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import GameShell from "@/components/game/GameShell";
import Pet from "@/components/game/Pet";
import { usePetLook } from "@/components/game/usePetLook";
import MiniGamePlayer from "@/components/minigame/MiniGamePlayer";
import TalkFace from "@/components/game/TalkFace";
import { useSchoolHat, useTalePos } from "@/components/village/taleState";
import { BigButton, Card, SpeakButton, Speakable } from "@/components/ui";
import { castLook, CHARACTERS } from "@/lib/cast";
import { lookOf, taleHat } from "@/lib/decor";
import { eul } from "@/lib/josa";
import { minigameById } from "@/lib/content";
import { localDateKey, stageFromXp } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore, useHydrated } from "@/lib/store";
import { chapterLabel, FINALE_ID, PART_TITLE, stageAt, stagePair, stepIcon, TALE_BY_ID, taleBeats, type SceneWho, type Stage, type TaleBeat, type TaleOption } from "@/lib/tale";
import Mongle from "./Mongle";
import StageBackdrop from "./StageBackdrop";
import { prepareLine, speak, stopSpeaking } from "@/lib/tts";

type Plan = { mode: "quest"; index: number; beats: TaleBeat[] } | { mode: "replay"; beats: TaleBeat[] };
type View = { screen: "intro" } | { screen: "beat"; plan: Plan; i: number } | { screen: "done"; first: boolean } | { screen: "next"; icon: string; hint: string };

/** 무대 지시(괄호)는 읽지 않는다 */
const spoken = (t: string) => t.replace(/\([^)]*\)\s*/g, "").trim() || t;

export default function TaleClient({ id }: { id: string }) {
  const chapter = TALE_BY_ID.get(id);
  const [view, setView] = useState<View>({ screen: "intro" });
  const advanceTale = useAppStore((s) => s.advanceTale);
  const taleDone = useAppStore((s) => s.taleDone);
  const tp = useTalePos();
  const hydrated = useHydrated();
  useEffect(() => () => stopSpeaking(), []);
  if (!chapter) return null;
  if (!hydrated) return <GameShell>{null}</GameShell>;

  const done = taleDone.includes(chapter.id);
  const current = tp?.chapter.id === chapter.id ? tp : null;
  const sceneNow = current?.step.kind === "scene";

  const start = () => {
    playSfx("tick");
    if (current && current.step.kind === "scene") setView({ screen: "beat", plan: { mode: "quest", index: current.index, beats: current.step.beats }, i: 0 });
    else if (done) setView({ screen: "beat", plan: { mode: "replay", beats: taleBeats(chapter) }, i: 0 });
  };

  const next = (plan: Plan, i: number) => {
    stopSpeaking();
    if (i + 1 < plan.beats.length) {
      setView({ screen: "beat", plan, i: i + 1 });
      return;
    }
    if (plan.mode === "replay") {
      setView({ screen: "done", first: false });
      return;
    }
    const r = advanceTale(chapter.id, plan.index);
    if (r === "next") {
      const s = chapter.steps[plan.index + 1];
      playSfx("chime");
      setView({ screen: "next", icon: stepIcon(s), hint: s.hint });
      return;
    }
    playSfx("song");
    setView({ screen: "done", first: r === "done" });
  };

  if (view.screen === "intro") {
    const intro = `${chapterLabel(chapter)}, ${chapter.title}`;
    const waitText = current ? `지금 할 퀘스트: ${current.step.hint}` : "앞 이야기를 먼저 끝내면 열려. 마을에서 기다려 줘!";
    return (
      <GameShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <motion.span className="text-8xl" aria-hidden initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }}>
            {chapter.emoji}
          </motion.span>
          <p className="font-display text-lg text-violet-600">{chapter.part}부 「{PART_TITLE[chapter.part]}」</p>
          <Speakable as="h1" text={`${chapter.no}장 · ${chapter.title}`} speakText={intro} className="font-display text-3xl text-slate-700" />
          {sceneNow || done ? (
            <BigButton color="bg-gradient-to-b from-amber-300 to-orange-400 text-white" onClick={start} className="w-full max-w-sm">
              {sceneNow ? "시작 ▶" : "다시 보기 ▶"}
            </BigButton>
          ) : (
            <Card className="w-full max-w-sm">
              <Speakable text={waitText} className="font-display text-xl leading-snug text-slate-700" />
            </Card>
          )}
          <BigButton href="/" className="w-full max-w-sm">
            🏡 마을로
          </BigButton>
        </div>
      </GameShell>
    );
  }

  if (view.screen === "next") {
    return (
      <GameShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <motion.div className="grid size-32 place-items-center rounded-[36px] bg-gradient-to-b from-amber-100 to-orange-200 text-7xl shadow-xl ring-4 ring-white" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} aria-hidden>
            {view.icon}
          </motion.div>
          <p className="font-display text-2xl text-orange-600">✨ 새 퀘스트!</p>
          <Card className="w-full max-w-md">
            <Speakable text={view.hint} className="font-display text-2xl leading-snug text-slate-700" />
          </Card>
          <BigButton href="/" color="bg-gradient-to-b from-lime-300 to-emerald-500 text-white" className="w-full max-w-sm">
            🏡 마을로 가서 하기
          </BigButton>
        </div>
      </GameShell>
    );
  }

  if (view.screen === "done") {
    return (
      <GameShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <motion.div className="grid size-36 place-items-center rounded-full bg-gradient-to-b from-amber-200 to-orange-300 text-7xl shadow-xl" initial={{ scale: 2.2, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 12 }} aria-hidden>
            {chapter.stamp.icon}
          </motion.div>
          <Speakable as="h1" text={`${eul(chapter.stamp.label)} 받았어!`} className="font-display text-3xl text-slate-700" />
          <Card className="w-full max-w-md">
            <Speakable text={chapter.change} className="text-xl leading-relaxed text-slate-700" />
          </Card>
          {view.first && <p className="font-display text-lg text-amber-600">⭐ 별 1개를 받았어!</p>}
          <HatGift taleId={chapter.id} />
          {chapter.id === FINALE_ID && (
            <BigButton href="/ending" color="bg-gradient-to-b from-amber-300 to-orange-400 text-white" className="w-full max-w-sm">
              🎬 엔딩 보기
            </BigButton>
          )}
          <BigButton href="/" color="bg-gradient-to-b from-lime-300 to-emerald-500 text-white" className="w-full max-w-sm">
            🏡 마을로 돌아가기
          </BigButton>
        </div>
      </GameShell>
    );
  }

  const { plan, i } = view;
  const last = i === plan.beats.length - 1;
  const nextLabel = last ? (plan.mode === "quest" && chapter.steps[plan.index + 1] ? "마치기 ▶" : "도장 받기 ▶") : "다음 ▶";
  return (
    <GameShell focus>
      <div className="flex flex-1 flex-col gap-4">
        <div className="flex gap-1" aria-label={`${plan.beats.length}개 중 ${i + 1}번째`} role="img">
          {plan.beats.map((_, k) => (
            <span key={k} className={`h-2 flex-1 rounded-full ${k <= i ? "bg-amber-400" : "bg-white/70"}`} />
          ))}
        </div>
        <Beat key={plan.beats[i].kind === "mini" ? `m${i}` : "stage"} beats={plan.beats} i={i} stage={chapter.stage} onNext={() => next(plan, i)} nextLabel={nextLabel} />
      </div>
    </GameShell>
  );
}

/** 장을 끝내면 꼬깔이가 주는 모자: 바로 씌워 볼 수 있다 */
function HatGift({ taleId }: { taleId: string }) {
  const hat = taleHat(taleId);
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const worn = useAppStore((s) => s.outfit.hat);
  const setOutfit = useAppStore((s) => s.setOutfit);
  if (!hat || !pet) return null;
  const on = worn === hat.id;
  return (
    <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.4, type: "spring" }} className="flex w-full max-w-md items-center gap-3 rounded-3xl bg-white p-3 shadow-lg ring-4 ring-pink-200">
      <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} look={lookOf({ hat: hat.id })} size={88} mood="cheer" />
      <div className="flex flex-1 flex-col items-start gap-2 text-left">
        <Speakable text={`꼬깔이가 ${eul(hat.label)} 선물했어!`} className="font-display text-lg text-violet-700" />
        <button
          type="button"
          onClick={() => {
            setOutfit("hat", on ? null : hat.id);
            playSfx("pop");
          }}
          className="font-display min-h-14 rounded-2xl bg-violet-100 px-4 text-lg text-violet-700"
        >
          {on ? "✅ 쓰고 있어 (벗기)" : `${hat.icon} 지금 씌워 보기`}
        </button>
      </div>
    </motion.div>
  );
}

function Beat({ beats, i, stage, onNext, nextLabel }: { beats: TaleBeat[]; i: number; stage: Stage; onNext: () => void; nextLabel: string }) {
  const beat = beats[i];
  /** 고르기에 답한 말: 그 말에 맞게 얼굴도 바뀐다 */
  const [reply, setReply] = useState<{ i: number; text: string } | null>(null);
  if (beat.kind === "mini") {
    const g = minigameById.get(beat.id);
    if (!g) return <BigButton onClick={onNext}>{nextLabel}</BigButton>;
    return <MiniGamePlayer game={g} nextLabel={nextLabel} onNext={onNext} />;
  }
  const pair = stagePair(beats, i);
  const bg = stageAt(beats, i, stage);
  const calm = mongleCalm(beats, i);
  // 무대(배경·인물)는 그대로 두고 대화창만 바뀐다
  const line = reply?.i === i ? reply.text : beat.kind === "choose" ? beat.prompt : beat.text;
  return (
    <VnStage bg={bg} pair={pair} line={line} calm={calm} beatKey={String(i)}>
      {beat.kind === "choose" ? (
        <ChooseBody key={i} who={beat.who} prompt={beat.prompt} options={beat.options} onReply={(text) => setReply({ i, text })} onNext={onNext} nextLabel={nextLabel} />
      ) : (
        <LineBody key={i} who={beat.who} text={beat.text} after={beats[i + 1]} onNext={onNext} nextLabel={nextLabel} />
      )}
    </VnStage>
  );
}

/** 몽글이가 지금까지 얼마나 마음이 놓였는지(무대에 듣는 이로 서 있을 때도 같은 모습) */
function mongleCalm(beats: TaleBeat[], i: number): number {
  for (let k = i; k >= 0; k--) {
    const b = beats[k];
    if (b.kind !== "mini" && b.calm !== undefined) return b.calm;
  }
  return 0;
}

/** 말하는 이의 큰 그림: 지금 하는 말(text)에 맞는 얼굴. 듣는 이는 편안한 얼굴 */
function Portrait({ who, size, text, calm = 0 }: { who: SceneWho; size: number; text?: string; calm?: number }) {
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const look = usePetLook();
  const school = useSchoolHat();
  if (who === "mongle") return <Mongle calm={calm} size={size} />;
  if (text) return <TalkFace who={who} text={text} size={size} />;
  if (who === "pet") return pet ? <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} look={look} size={size} mood="happy" /> : null;
  const c = CHARACTERS[who];
  return <Pet color={c.color} species={c.species} stage={3} look={castLook(c.id, localDateKey(), school)} size={size} mood="happy" />;
}

function useName(who: SceneWho) {
  const pet = useAppStore((s) => s.pet);
  return who === "pet" ? (pet?.name ?? "나") : who === "mongle" ? "몽글이" : CHARACTERS[who].name;
}

/** 이름표 색: 펫은 주황, 손님(몽글이)은 하늘, 이웃은 보라 */
const plateColor = (who: SceneWho) => (who === "pet" ? "bg-orange-700" : who === "mongle" ? "bg-sky-700" : "bg-violet-600");

type Pair = ReturnType<typeof stagePair>;

/* ---------- RPG 대화 무대: 배경 + 서 있는 인물 + 아래 대화창 ---------- */

function VnStage({ bg, pair, line, calm, beatKey, children }: { bg: Stage; pair: Pair; /** 지금 하는 말(표정·입 모양) */ line: string; calm: number; beatKey: string; children: ReactNode }) {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden rounded-[32px] shadow-xl ring-4 ring-white/80">
      <StageBackdrop stage={bg} />
      <div className="relative flex min-h-56 flex-1 items-end justify-between px-1">
        <Actor who={pair.left} active={!!pair.left && pair.left === pair.speaker} line={line} calm={calm} beatKey={beatKey} side="left" />
        <Actor who={pair.right} active={!!pair.right && pair.right === pair.speaker} line={line} calm={calm} beatKey={beatKey} side="right" />
      </div>
      <div className="relative flex flex-col gap-2 p-3 pt-0">{children}</div>
    </div>
  );
}

/** 무대 위 인물: 말하는 이는 크게·밝게·통통, 듣는 이는 작게·살짝 어둡게 */
function Actor({ who, active, line, calm, beatKey, side }: { who: SceneWho | null; active: boolean; line: string; calm: number; beatKey: string; side: "left" | "right" }) {
  const reduce = useReducedMotion();
  return (
    <div className={`relative flex w-1/2 ${side === "left" ? "justify-start" : "justify-end"}`}>
      <AnimatePresence mode="popLayout">
        {who && (
          <motion.div
            key={who}
            className="relative flex flex-col items-center"
            initial={reduce ? false : { opacity: 0, x: side === "left" ? -60 : 60 }}
            animate={{ opacity: active ? 1 : 0.75, x: 0, scale: active ? 1 : 0.82, filter: active ? "brightness(1)" : "brightness(0.72) saturate(0.8)" }}
            exit={reduce ? undefined : { opacity: 0, x: side === "left" ? -60 : 60 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            style={{ transformOrigin: "bottom center" }}
          >
            <motion.div key={active ? beatKey : "idle"} initial={false} animate={active && !reduce ? { y: [0, -16, 0, -6, 0] } : { y: 0 }} transition={{ duration: 0.55 }}>
              <Portrait who={who} size={176} calm={calm} text={active ? line : undefined} />
            </motion.div>
            <span className="absolute -bottom-1 h-4 w-28 rounded-[50%] bg-black/15 blur-[2px]" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** 글자가 한 자씩 나온다(움직임 줄이기면 한 번에) */
function useTyped(text: string) {
  const reduce = useReducedMotion();
  const chars = [...text];
  const [n, setN] = useState(reduce ? chars.length : 0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setN((v) => (v >= chars.length ? v : v + 1)), 38);
    return () => clearInterval(t);
  }, [reduce, chars.length]);
  const shown = reduce ? chars.length : n;
  return { typed: chars.slice(0, shown).join(""), done: shown >= chars.length, finish: () => setN(chars.length) };
}

/** 아래 대화창: 이름표 + 글자 + 읽어 주기 + 다음 */
function DialogBox({ who, text, action, onAction, tone = "plain" }: { who: SceneWho; text: string; action?: string; onAction?: () => void; tone?: "plain" | "ok" | "retry" }) {
  const name = useName(who);
  const { typed, done, finish } = useTyped(text);
  const press = () => {
    if (!done) finish();
    else onAction?.();
  };
  const ring = tone === "ok" ? "border-emerald-300" : tone === "retry" ? "border-amber-300" : "border-violet-300";
  return (
    <div className={`relative mt-4 rounded-3xl border-4 ${ring} bg-white/95 px-4 pb-3 pt-6 shadow-xl`} onClick={action ? press : finish}>
      <span className={`font-display absolute -top-4 left-4 max-w-[calc(100%-6rem)] rounded-full ${plateColor(who)} px-4 py-1 text-lg text-white shadow break-keep`}>
        {name}
        {/* 이웃은 역할 꼬리표도: "보리 선생님 · 담임 선생님" */}
        {who !== "pet" && who !== "mongle" && <span className="ml-1 text-sm opacity-85">· {CHARACTERS[who].tag}</span>}
      </span>
      <div className="absolute -top-7 right-3" onClick={(e) => e.stopPropagation()}>
        <SpeakButton text={spoken(text)} who={who} />
      </div>
      <p className="font-display relative text-2xl leading-snug text-slate-700">
        <span className="sr-only">{text}</span>
        <span aria-hidden className="invisible">
          {text}
        </span>
        <span aria-hidden className="absolute inset-0">
          {typed}
          {!done && <span className="animate-pulse text-violet-400">▍</span>}
        </span>
      </p>
      {action && (
        <div className="mt-2 flex justify-end">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              press();
            }}
            className={`chunky font-display min-h-14 rounded-full px-6 text-xl text-white ${tone === "retry" ? "bg-gradient-to-b from-amber-400 to-orange-500" : "bg-gradient-to-b from-violet-400 to-violet-600"}`}
          >
            {action}
          </button>
        </div>
      )}
    </div>
  );
}

function LineBody({ who, text, after, onNext, nextLabel }: { who: SceneWho; text: string; after?: TaleBeat; onNext: () => void; nextLabel: string }) {
  useEffect(() => {
    speak(spoken(text), "ko-KR", {}, who);
    if (after?.kind === "line") prepareLine(after.who, spoken(after.text));
    else if (after?.kind === "choose") prepareLine(after.who, after.prompt);
  }, [text, who, after]);
  return <DialogBox who={who} text={text} action={nextLabel} onAction={onNext} />;
}

/** 고르기: 대화창 위에 선택지. 고른 것에 다정한 대답(대화창), 추천이 아니면 "다시 해볼까?" */
function ChooseBody({ who, prompt, options, onReply, onNext, nextLabel }: { who: SceneWho; prompt: string; options: TaleOption[]; onReply: (text: string) => void; onNext: () => void; nextLabel: string }) {
  const [picked, setPicked] = useState<TaleOption | null>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    speak(prompt, "ko-KR", {}, who);
  }, [prompt, who]);
  const pick = (o: TaleOption) => {
    setPicked(o);
    onReply(o.reply);
    playSfx(o.ok ? "sparkle" : "pop");
    speak(o.reply, "ko-KR", {}, who);
  };
  return (
    <>
      {!picked?.ok && (
        <ul className="flex flex-col gap-2" aria-label="고르기">
          {options.map((o, k) => {
            const on = picked === o;
            return (
              <motion.li key={o.label} initial={reduce ? false : { opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reduce ? 0 : 0.15 + k * 0.08 }}>
                <button
                  type="button"
                  onClick={() => pick(o)}
                  disabled={!!picked}
                  aria-pressed={on}
                  className={`chunky font-display flex min-h-14 w-full items-center gap-3 rounded-2xl border-4 px-3 text-left text-lg leading-snug text-slate-700 transition ${on ? "border-amber-300 bg-amber-50" : "border-white bg-white/95"} ${picked && !on ? "opacity-60" : ""}`}
                >
                  <span aria-hidden className="text-violet-500">
                    ▶
                  </span>
                  <span aria-hidden className="text-2xl">
                    {o.emoji}
                  </span>
                  {o.label}
                </button>
              </motion.li>
            );
          })}
        </ul>
      )}
      <div role="status">
        {picked ? (
          <DialogBox
            key={picked.label}
            who={who}
            text={picked.reply}
            tone={picked.ok ? "ok" : "retry"}
            action={picked.ok ? nextLabel : "다시 해볼까? 🔄"}
            onAction={picked.ok ? onNext : () => setPicked(null)}
          />
        ) : (
          <DialogBox who={who} text={prompt} />
        )}
      </div>
    </>
  );
}
