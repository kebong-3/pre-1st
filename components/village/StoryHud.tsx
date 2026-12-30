"use client";

import { eul } from "@/lib/josa";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import Pet from "@/components/game/Pet";
import { usePetLook } from "@/components/game/usePetLook";
import { SpeakButton } from "@/components/ui";
import { playBgm } from "@/lib/bgm";
import { castLook, CHARACTERS } from "@/lib/cast";
import { FAIRY_BY_ID, foundFairies } from "@/lib/fairy";
import { LIFE_BY_ID } from "@/lib/life";
import { errandOf, thanksLines } from "@/lib/errand";
import { canGift, giftButton, giftLines, pickGift } from "@/lib/garden";
import { localDateKey, stageFromXp } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { CHAPTER_BY_ID, CHAPTERS, metPopo, storyPos, type Line } from "@/lib/story";
import { useAppStore } from "@/lib/store";
import { chapterLabel, parseTaleKey, stepIcon, stepTotal, TALE_BY_ID, taleHint, type TalePos } from "@/lib/tale";
import { finishTaleKey, useSchoolHat, useTalePos, type TaleAdvance } from "./taleState";
import { speak, stopSpeaking, toSpeakable } from "@/lib/tts";
import { BUILDING_BY_ID, dist, DREAM_STAND, findPath, reachablePoint, type Vec2 } from "@/lib/village";
import { useStoryUi } from "./storyUi";
import { player, useVillageUi, walkTo } from "./playerState";
import { PROLOGUE_ID } from "./Prologue";
import { useCinema } from "./cinema";

/** 마을 둘러보기(카메라 투어)를 본 표시 */
export const TOUR_ID = "tour";
import { npcBuildingNow, npcSpot, walkToNpc } from "./StoryWorld";
import { goToBuilding } from "./World";

/* ---------------- 대화창 ---------------- */

/** 이야기 대화: 한 줄씩, 읽어 주고, "다음"을 누르면 넘어간다 */
export function StoryDialog() {
  const talk = useStoryUi((s) => s.talk);
  const close = useStoryUi((s) => s.close);
  const advanceStory = useAppStore((s) => s.advanceStory);
  const giftFruit = useAppStore((s) => s.giftFruit);
  // 이웃에게 줄 수 있는 과일(오늘 아직 안 줬고 바구니에 있을 때)
  const giftable = useAppStore((s) => {
    const id = talk?.gift;
    if (!id || !canGift(s.nature, s.garden, localDateKey(), id)) return null;
    return pickGift(s.nature, s.garden, id);
  });
  const [i, setI] = useState(0);
  const [prevTalk, setPrevTalk] = useState(talk);
  if (talk !== prevTalk) {
    setPrevTalk(talk);
    setI(0);
  }
  const line = talk?.lines[i];

  useEffect(() => {
    if (!line) return;
    playBgm("story");
    const t = setTimeout(() => speak(toSpeakable(stripStage(line.text)), "ko-KR", {}, line.who === "note" ? undefined : line.who), 200);
    return () => clearTimeout(t);
  }, [line]);

  if (!talk || !line) return null;
  const last = i >= talk.lines.length - 1;
  const next = () => {
    playSfx("pop");
    if (!last) {
      setI(i + 1);
      return;
    }
    stopSpeaking();
    if (talk.key && parseTaleKey(talk.key)) {
      close();
      announce(finishTaleKey(talk.key));
      return;
    }
    if (talk.key) advanceStory(talk.key);
    close();
  };
  const gift = () => {
    if (!talk.gift) return;
    const r = giftFruit(talk.gift);
    if (!r) return;
    playSfx("sparkle");
    stopSpeaking();
    // 오늘의 부탁이 이 이웃에게 과일 갖다 주기였다면 고맙다는 말까지
    const st = useAppStore.getState();
    const e = errandOf(localDateKey(), metPopo(st.chapterDone));
    const errandDone = e.who === talk.gift && e.want.kind === "fruit" && st.finishErrand();
    const lines = giftLines(talk.gift, r.fruit, r.favorite);
    useStoryUi.getState().open({ lines: errandDone ? [lines[0], ...thanksLines(e, 2)] : lines });
  };
  const giftBtn = last && giftable ? giftButton(giftable) : null;
  const go = last ? talk.go : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/25 p-3 pb-[calc(14px+env(safe-area-inset-bottom))]">
      <motion.div
        key={i}
        initial={{ y: 24, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 26 }}
        className="glass-strong relative w-full max-w-md rounded-[30px] p-4 pt-3 shadow-2xl"
        role="dialog"
        aria-label="이야기"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 얼굴은 창 위로 쏙 내밀고, 글은 창 너비를 다 쓴다(한 줄에 서너 글자씩 끊기지 않게) */}
        <div className="flex items-end gap-2">
          <div className="-mt-14 shrink-0 drop-shadow-lg">
            <Speaker who={line.who} />
          </div>
          <p className="font-display mb-1 rounded-full bg-violet-600 px-3 py-0.5 text-lg text-white">{nameOf(line.who)}</p>
          <span className="flex-1" />
          <SpeakButton text={stripStage(line.text)} who={line.who === "note" ? undefined : line.who} />
        </div>
        <p className="font-display mt-2 text-2xl leading-snug break-keep text-slate-800">{line.text}</p>
        {giftBtn && (
          <button
            type="button"
            onClick={gift}
            className="chunky font-display mt-3 flex min-h-16 w-full items-center justify-center gap-2 rounded-3xl bg-gradient-to-b from-amber-200 to-amber-300 px-5 text-2xl text-amber-900 [--chunky:#e8a33d]"
          >
            <span aria-hidden>🎁</span>
            <span aria-hidden className="text-3xl">
              {giftBtn.emoji}
            </span>
            {giftBtn.label}
          </button>
        )}
        {go && (
          <Link
            href={go.href}
            onClick={() => {
              playSfx("sparkle");
              stopSpeaking();
              if (talk.key && parseTaleKey(talk.key)) finishTaleKey(talk.key);
              close();
            }}
            className="chunky btn-shine font-display mt-3 flex min-h-16 w-full items-center justify-center gap-2 rounded-3xl bg-gradient-to-b from-orange-300 to-orange-500 px-5 text-2xl text-white [--chunky:#d9480f]"
          >
            {go.label}
          </Link>
        )}
        <div className="mt-3 flex items-center gap-2">
          <div className="flex flex-1 gap-1" aria-hidden>
            {talk.lines.map((_, k) => (
              <span key={k} className={`h-2 flex-1 rounded-full ${k <= i ? "bg-violet-400" : "bg-slate-200"}`} />
            ))}
          </div>
          <button type="button" onClick={next} className="chunky btn-shine font-display min-h-16 min-w-36 rounded-3xl bg-gradient-to-b from-violet-400 to-violet-600 px-6 text-2xl text-white [--chunky:#5f3dc4]" autoFocus>
            {last ? (go ? "나중에" : "좋아! 👍") : "다음 ▶"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/** 퀘스트가 나아가면: 다음 할 일 알림, 장이 끝났으면 도장 화면 */
function announce(r: TaleAdvance) {
  if (!r) return;
  const ui = useStoryUi.getState();
  if (r.kind === "done") {
    playSfx("song");
    ui.setCelebrate(r.id);
    return;
  }
  playSfx("chime");
  ui.showToast({ icon: r.icon, title: "새 퀘스트!", text: r.hint });
  setTimeout(() => speak(`새 퀘스트! ${r.hint}`), 300);
}

/** 새로 만난 새싹 요정을 마을에 돌아왔을 때 한 번 알려 준다(여럿이면 한 번에) */
export function FairyWatcher() {
  const lifeDone = useAppStore((s) => s.lifeDone);
  const daysDone = useAppStore((s) => s.daysDone);
  const taleDone = useAppStore((s) => s.taleDone);
  const seen = useAppStore((s) => s.fairiesSeen);
  const seeFairies = useAppStore((s) => s.seeFairies);
  const fresh = useMemo(() => foundFairies({ lifeDone, daysDone, taleDone }).filter((id) => !seen.includes(id)), [lifeDone, daysDone, taleDone, seen]);
  useEffect(() => {
    if (!fresh.length) return;
    const t = setTimeout(() => {
      const f = FAIRY_BY_ID.get(fresh[0])!;
      const many = fresh.length > 1;
      const title = many ? `새싹 요정 ${fresh.length}명을 만났어!` : `${eul(f.name)} 만났어!`;
      const text = many ? "도감에서 요정들을 만나 봐!" : f.says;
      playSfx("sparkle");
      useStoryUi.getState().showToast({ icon: many ? "🧚" : f.emoji, title, text });
      speak(`${title} ${text}`);
      seeFairies(fresh);
    }, 1800);
    return () => clearTimeout(t);
  }, [fresh, seeFairies]);
  return null;
}

/** 위쪽에 4초 동안 뜨는 퀘스트 알림 */
export function QuestToastView() {
  const toast = useStoryUi((s) => s.toast);
  const reduce = useReducedMotion();
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t0 = setTimeout(() => setShown(toast.at), 0);
    const t1 = setTimeout(() => setShown(null), 4200);
    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
    };
  }, [toast]);
  return (
    <AnimatePresence>
      {toast && shown === toast.at && (
        <motion.div
          key={toast.at}
          role="status"
          initial={reduce ? { opacity: 0 } : { y: -40, opacity: 0, scale: 0.9 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ opacity: 0, y: reduce ? 0 : -30 }}
          transition={{ type: "spring", stiffness: 320, damping: 22 }}
          className="pointer-events-none fixed inset-x-3 top-44 z-40 mx-auto flex max-w-sm items-center gap-3 rounded-[26px] bg-gradient-to-b from-amber-100 to-orange-200 p-3 shadow-2xl ring-4 ring-white"
        >
          <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-4xl">
            {toast.icon}
          </span>
          <span className="min-w-0">
            <span className="font-display block text-base text-orange-700">✨ {toast.title}</span>
            <span className="font-display block text-xl leading-snug text-slate-700">{toast.text}</span>
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** 2부 한 장을 마을에서 끝냈을 때: 도장이 쿵! */
export function TaleCelebrate() {
  const id = useStoryUi((s) => s.celebrate);
  const setCelebrate = useStoryUi((s) => s.setCelebrate);
  const c = id ? TALE_BY_ID.get(id) : null;
  useEffect(() => {
    if (!c) return;
    playSfx("fanfare");
    const t = setTimeout(() => speak(`${eul(c.stamp.label)} 받았어! ${c.change}`), 500);
    return () => clearTimeout(t);
  }, [c]);
  if (!c) return null;
  const closeIt = () => {
    playSfx("pop");
    stopSpeaking();
    setCelebrate(null);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <motion.div
        role="dialog"
        aria-label={`${chapterLabel(c)} 끝`}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="glass-strong w-full max-w-sm rounded-[32px] p-5 text-center shadow-2xl"
      >
        <p className="font-display text-lg text-orange-600">
          {chapterLabel(c)} 「{c.title}」 끝!
        </p>
        <motion.div
          aria-hidden
          className="mx-auto my-3 grid size-32 place-items-center rounded-full bg-gradient-to-b from-amber-200 to-orange-300 text-7xl shadow-xl"
          initial={{ scale: 2.4, rotate: -25, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.25 }}
        >
          {c.stamp.icon}
        </motion.div>
        <div className="flex items-start gap-2 text-left">
          <p className="font-display min-w-0 flex-1 text-xl leading-snug text-slate-700">
            {eul(c.stamp.label)} 받았어! {c.change}
          </p>
          <SpeakButton text={`${eul(c.stamp.label)} 받았어! ${c.change}`} />
        </div>
        <p className="font-display mt-2 text-lg text-amber-600">⭐ 별 하나와 경험치를 받았어!</p>
        <button type="button" onClick={closeIt} autoFocus className="chunky btn-shine font-display mt-4 min-h-16 w-full rounded-3xl bg-gradient-to-b from-lime-300 to-emerald-500 text-2xl text-white [--chunky:#2b8a3e]">
          좋아! 👍
        </button>
      </motion.div>
    </div>
  );
}

function stripStage(t: string) {
  return t.replace(/\([^)]*\)\s*/g, "").trim() || t;
}

function nameOf(who: Line["who"]) {
  if (who === "note") return "당근 쪽지";
  if (who === "pet") return useAppStore.getState().pet?.name ?? "나";
  return CHARACTERS[who].name;
}

function Speaker({ who }: { who: Line["who"] }) {
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const look = usePetLook();
  const school = useSchoolHat();
  if (who === "note") {
    return <span className="grid size-24 shrink-0 place-items-center rounded-3xl bg-orange-100 text-6xl">🥕</span>;
  }
  if (who === "pet") {
    return pet ? <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} look={look} size={104} mood="cheer" /> : null;
  }
  const c = CHARACTERS[who];
  return <Pet color={c.color} species={c.species} stage={3} look={castLook(who, localDateKey(), school)} size={104} mood="happy" />;
}

/* ---------------- 지금 할 일 ---------------- */

const DONE_TEXT = "🌸 새싹 종이 울렸어! 1학년 준비 완료! 수첩에서 다시 해 볼 수 있어.";

/** 안내 줄의 네모 단추: 글이 들어갈 자리를 넉넉히 남기게 위아래로 쌓는다 */
const GO_BTN = "chunky btn-shine font-display grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-b text-base leading-none text-white";
function GoFace({ label }: { label: string }) {
  return (
    <span className="flex flex-col items-center gap-0.5">
      <span aria-hidden className="text-xl leading-none">
        ▶
      </span>
      {label}
    </span>
  );
}

/** 화면 위: 장 제목·지금 할 일·새싹 잎. "길 안내"를 누르면 그곳으로 걸어간다 */
/** 2부 퀘스트 안내 줄: [장 아이콘] 할 일(모은 개수) 🔊 가기 */
function TaleTracker({ tp, found }: { tp: TalePos; found: number[] }) {
  const st = tp.step;
  const hint = taleHint(tp, found.length);
  const icon = stepIcon(st);
  const total = stepTotal(st);
  const btn = `${GO_BTN} from-amber-300 to-orange-500 [--chunky:#d9480f]`;
  const go = () => {
    playSfx("tick");
    useVillageUi.getState().markWalked();
    if (st.kind === "talk") walkToNpc(st.npc, npcBuildingNow(st.npc), true);
    else if (st.kind === "deliver") {
      // 아직 못 받은 이웃 가운데 가장 가까운 이웃에게
      const left = st.npcs.filter((_, i) => !found.includes(i));
      if (!left.length) return;
      const where = left.map((id) => ({ id, at: npcBuildingNow(id) }));
      const near = where.reduce((a, b) => (dist(player.pos, npcSpot(a.id, a.at)) < dist(player.pos, npcSpot(b.id, b.at)) ? a : b));
      walkToNpc(near.id, near.at, true);
    }
    else if (st.kind === "fetch") {
      // 아직 못 찾은 것 가운데 가장 가까운 것 쪽으로(마지막 한 걸음은 아이가 톡!)
      const left = st.spots.filter((_, i) => !found.includes(i));
      if (!left.length) return;
      const near = left.reduce((a, b) => (dist(player.pos, a) < dist(player.pos, b) ? a : b));
      const d = dist(player.pos, near);
      const t = d > 1.8 ? 1 - 1.6 / d : 0;
      const stop: Vec2 = [player.pos[0] + (near[0] - player.pos[0]) * t, player.pos[1] + (near[1] - player.pos[1]) * t];
      walkTo(findPath(player.pos, reachablePoint(player.pos, stop)), null, { quick: true });
    }
  };
  return (
    <div className="mx-auto mt-2 max-w-md px-3">
      <div className="flex items-center gap-2 rounded-[24px] bg-white p-1.5 shadow-lg ring-2 ring-orange-200">
        <span className="relative grid h-14 w-12 shrink-0 place-items-center rounded-2xl bg-orange-100 text-2xl" aria-label={`${chapterLabel(tp.chapter)} ${tp.chapter.title}`} role="img">
          <span aria-hidden>{icon}</span>
          <span className="font-display absolute -top-1 -left-1 rounded-full bg-orange-500 px-1.5 text-xs text-white" aria-hidden>
            {chapterLabel(tp.chapter)}
          </span>
          {total > 0 && (
            <span className="font-display absolute -right-1 -bottom-1 rounded-full bg-white px-1.5 text-sm text-orange-600 shadow" aria-hidden>
              {Math.min(found.length, total)}/{total}
            </span>
          )}
        </span>
        <p className="font-display line-clamp-3 min-w-0 flex-1 text-base leading-tight break-keep text-slate-700">{st.hint}</p>
        <SpeakButton text={stripStage(hint)} />
        {st.kind === "scene" ? (
          <Link href={`/tale/${tp.chapter.id}`} onClick={() => playSfx("tick")} className={btn}>
            <GoFace label="보기" />
          </Link>
        ) : (
          <button type="button" onClick={go} className={btn}>
            <GoFace label="가기" />
          </button>
        )}
      </div>
    </div>
  );
}

const DREAM_TEXT = "꿈 숲 놀이터가 열렸어! 무지개 다리를 건너 나무집·큰 그네·모래성에서 놀자";

/** 2부까지 다 끝낸 뒤: 꿈 숲 놀이터로 가는 안내 줄 */
function DreamTracker() {
  const go = () => {
    playSfx("tick");
    useVillageUi.getState().markWalked();
    walkTo(findPath(player.pos, DREAM_STAND), null, { quick: true });
  };
  return (
    <div className="mx-auto mt-2 max-w-md px-3">
      <div className="flex items-center gap-2 rounded-[24px] bg-white p-1.5 shadow-lg ring-2 ring-emerald-200">
        <span className="grid h-14 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-2xl" role="img" aria-label="꿈 숲 놀이터">
          <span aria-hidden>🌳</span>
        </span>
        <p className="font-display line-clamp-3 min-w-0 flex-1 text-base leading-tight break-keep text-slate-700">{DREAM_TEXT}</p>
        <SpeakButton text={DREAM_TEXT} />
        <button
          type="button"
          onClick={go}
          className={`${GO_BTN} from-emerald-300 to-emerald-500 [--chunky:#2b8a3e]`}
        >
          <GoFace label="가기" />
        </button>
      </div>
    </div>
  );
}

export function QuestTracker() {
  const chapterDone = useAppStore((s) => s.chapterDone);
  const storyStep = useAppStore((s) => s.storyStep);
  const pos = useMemo(() => storyPos(chapterDone, storyStep), [chapterDone, storyStep]);
  const [open, setOpen] = useState(false);
  const tp = useTalePos();
  const found = useAppStore((st) => st.taleFound);
  const dream = useAppStore((st) => st.taleDone.includes("t6"));
  // 맨 처음에는 "가기"가 눈에 띄게
  const first = chapterDone.length === 0 && storyStep === 0;
  const walked = useVillageUi((st) => st.walked);
  const s = pos.step;

  // 1부를 다 했으면 2부 퀘스트 안내, 2부도 끝났으면 꿈 숲 놀이터로
  if ((!pos.chapter || !s) && tp) return <TaleTracker tp={tp} found={found} />;
  if ((!pos.chapter || !s) && dream) return <DreamTracker />;
  if (!pos.chapter || !s) {
    return (
      <div className="mx-auto mt-2 flex max-w-md items-center gap-2 px-3">
        <p className="font-display flex-1 rounded-3xl bg-white px-4 py-2 text-lg text-slate-700 shadow-lg">{DONE_TEXT}</p>
        <SpeakButton text={DONE_TEXT} />
      </div>
    );
  }
  const go = () => {
    playSfx("tick");
    useVillageUi.getState().markWalked();
    if (s.type === "talk") walkToNpc(s.npc, s.at, true);
    else goToBuilding(BUILDING_BY_ID.get(s.type === "visit" ? s.building : s.at)!, true);
  };
  const icon = s.type === "talk" ? "💬" : s.type === "play" ? (LIFE_BY_ID.get(s.game)?.emoji ?? "⭐") : "🚶";

  return (
    <div className="mx-auto mt-2 max-w-md px-3">
      <div className="rounded-[24px] bg-white p-1.5 shadow-lg">
        {/* 한 줄: [장·아이콘(누르면 펼침)] 할 일 🔊 가기 — 마을을 가리지 않게 작게 */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={`${pos.chapter.no}장 ${pos.chapter.title}, 새싹 잎 ${pos.leaves}장`}
            className="relative grid h-14 w-12 shrink-0 place-items-center rounded-2xl bg-amber-100 text-2xl"
          >
            <span aria-hidden>{icon}</span>
            <span className="font-display absolute -top-1 -left-1 rounded-full bg-violet-600 px-1.5 text-xs text-white" aria-hidden>
              {pos.chapter.no}장
            </span>
          </button>
          <p className="font-display line-clamp-3 min-w-0 flex-1 text-base leading-tight break-keep text-slate-700">{s.hint}</p>
          <SpeakButton text={s.hint} />
          <button type="button" onClick={go} className={`${GO_BTN} from-lime-300 to-emerald-500 [--chunky:#2b8a3e] ${first && !walked ? "ring-4 ring-amber-300 motion-safe:animate-pulse" : ""}`}>
            <GoFace label="가기" />
          </button>
        </div>
        {open && (
          <div className="mt-1 flex items-center gap-2 px-2 pb-1">
            <span className="font-display min-w-0 flex-1 text-base leading-tight text-slate-700">
              {pos.chapter.no}장 · {pos.chapter.title}
            </span>
            <Leaves n={pos.leaves} />
          </div>
        )}
      </div>
    </div>
  );
}

function Leaves({ n }: { n: number }) {
  return (
    <span className="flex shrink-0 items-center gap-0.5" role="img" aria-label={`새싹 잎 8장 중 ${n}장`}>
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} className={`text-sm ${i < n ? "" : "opacity-25 grayscale"}`} aria-hidden>
          🌱
        </span>
      ))}
    </span>
  );
}

/* ---------------- 장 끝 축하 ---------------- */

export function ChapterReward() {
  const id = useAppStore((s) => s.pendingReward);
  const clear = useAppStore((s) => s.clearReward);
  const chapterDone = useAppStore((s) => s.chapterDone);
  const reduce = useReducedMotion();
  const ch = id ? CHAPTER_BY_ID.get(id) : undefined;
  const [page, setPage] = useState(0);
  const spoke = useRef<string | null>(null);
  const finale = ch?.no === 8;
  const pages = useMemo(() => {
    if (!ch) return [];
    const base = [
      { icon: ch.stamp.icon, title: `${ch.no}장 끝! 「${ch.stamp.label}」 쾅!`, text: `새싹 종에 잎이 돋았어! 이제 잎 ${chapterDone.length}장이야.` },
      { icon: "🏡", title: "마을이 바뀌었어!", text: ch.change },
      { icon: "💌", title: "포포의 편지", text: ch.letter },
    ];
    if (finale) {
      base.push(
        { icon: "🔔", title: "땡그랑! 땡그랑!", text: "새싹 종이 울렸어! 마을 친구들이 모두 운동장에 모였어." },
        { icon: "🌸", title: "입학식", text: "보리 선생님: 새싹 초등학교 1학년이 된 걸 축하해요! 포포: 같이 가자!" },
      );
    }
    return base;
  }, [ch, chapterDone.length, finale]);

  const cur = pages[page];
  useEffect(() => {
    if (!cur) return;
    const k = `${id}-${page}`;
    if (spoke.current === k) return;
    spoke.current = k;
    playSfx(page === 0 ? "fanfare" : "chime");
    playBgm("celebrate");
    const t = setTimeout(() => speak(toSpeakable(`${cur.title} ${cur.text}`)), 300);
    return () => clearTimeout(t);
  }, [cur, id, page]);

  if (!ch || !cur) return null;
  const last = page >= pages.length - 1;
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-gradient-to-b from-amber-100/90 to-pink-100/90 p-5">
      {!reduce && <Petals many={finale && page >= 3} />}
      <AnimatePresence mode="wait">
        <motion.div
          key={page}
          initial={{ scale: 0.6, opacity: 0, rotate: -6 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 16 }}
          className="relative w-full max-w-sm rounded-[34px] bg-white p-6 text-center shadow-2xl"
          role="dialog"
          aria-label={cur.title}
        >
          <div className="mx-auto grid size-28 place-items-center rounded-full border-8 border-amber-300 bg-amber-50 text-7xl shadow-inner">{cur.icon}</div>
          <h2 className="font-display mt-4 text-3xl leading-tight text-slate-700">{cur.title}</h2>
          <p className="font-display mt-3 text-xl leading-snug text-slate-600">{cur.text}</p>
          <div className="mt-3 flex justify-center">
            <SpeakButton text={`${cur.title} ${cur.text}`} />
          </div>
          <button
            type="button"
            onClick={() => {
              if (last) {
                stopSpeaking();
                setPage(0);
                clear();
              } else setPage(page + 1);
            }}
            className="chunky btn-shine font-display mt-4 min-h-16 w-full rounded-3xl bg-gradient-to-b from-amber-300 to-orange-400 text-2xl text-white [--chunky:#d9771c]"
          >
            {last ? (finale ? "1학년, 출발! 🎒" : "다음 이야기로 ▶") : "다음 ▶"}
          </button>
          {last && (
            <Link href="/notebook" onClick={() => clear()} className="font-display mt-2 flex min-h-14 items-center justify-center rounded-2xl text-lg text-violet-600">
              📒 탐험 수첩 보기
            </Link>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Petals({ many }: { many: boolean }) {
  const items = useMemo(() => Array.from({ length: many ? 30 : 12 }, (_, i) => ({ x: (i * 37) % 100, d: 4 + ((i * 13) % 5), delay: (i * 0.37) % 4, e: many ? "🌸" : ["⭐", "🌱", "✨"][i % 3] })), [many]);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {items.map((p, i) => (
        <motion.span key={i} className="absolute -top-10 text-3xl" style={{ left: `${p.x}%` }} animate={{ y: ["0vh", "110vh"], rotate: [0, 360] }} transition={{ duration: p.d, delay: p.delay, repeat: Infinity, ease: "linear" }}>
          {p.e}
        </motion.span>
      ))}
    </div>
  );
}

/** 처음 들어온 아이에게: 땡글이가 먼저 말을 건다(1장 첫 목표, 한 번만) */
export function useStoryAutoStart() {
  const chapterDone = useAppStore((s) => s.chapterDone);
  const storyStep = useAppStore((s) => s.storyStep);
  const seen = useAppStore((s) => s.storySeen);
  const markSeen = useAppStore((s) => s.markStorySeen);
  const shot = useCinema((s) => s.shot);
  const toured = useRef(false);
  useEffect(() => {
    // 스노볼 프롤로그 → 마을 둘러보기(카메라 투어) → 꼬깔이·땡글이가 말을 건다
    if (chapterDone.length || storyStep || seen.includes("opening") || !seen.includes(PROLOGUE_ID)) return;
    if (!seen.includes(TOUR_ID)) {
      if (shot !== null) {
        toured.current = true;
        return;
      }
      if (toured.current) {
        markSeen(TOUR_ID);
        return;
      }
      const t = setTimeout(() => {
        toured.current = true;
        useCinema.getState().start();
      }, 900);
      return () => clearTimeout(t);
    }
    if (shot !== null) return;
    const t = setTimeout(() => {
      markSeen("opening");
      useStoryUi.getState().open({
        lines: [
          { who: "kkokkal", text: "포항항! 새 친구다! 나는 꼬깔이야. 스노볼 마을에 온 걸 환영해!" },
          { who: "ttaeng", text: "땡… 땡… 여기야, 여기! 학교 지붕 위!" },
          { who: "ttaeng", text: "학교 앞으로 와 줄래? 위의 초록 '가기' 버튼을 눌러 봐!" },
        ],
      });
    }, 1200);
    return () => clearTimeout(t);
  }, [chapterDone.length, storyStep, seen, markSeen, shot]);
}

export const ALL_CHAPTERS = CHAPTERS;
