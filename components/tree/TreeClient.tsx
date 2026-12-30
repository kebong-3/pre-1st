"use client";

/** 손바닥 나무: 제 손으로 해 본 일마다 잎이 한 장. 한 번에 세 장씩 넘겨 보고, 톡 하면 그 놀이로 간다 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Pet from "@/components/game/Pet";
import TalkFace from "@/components/game/TalkFace";
import Talk from "@/components/game/Talk";
import { useDayPart } from "@/components/game/useDayPart";
import { SpeakButton } from "@/components/ui";
import { playBgm } from "@/lib/bgm";
import { CHARACTERS } from "@/lib/cast";
import { LIFE_BY_ID, type LifeId } from "@/lib/life";
import { BLOOM_TALK, dahaeSays, firstPage, inBloom, LEAF_PAGES, leafKey, leafOut, neutiSays, newLeaves, playHref, type TreeSay } from "@/lib/palm-tree";
import { playSfx } from "@/lib/sfx";
import { useAppStore, useHydrated } from "@/lib/store";
import { speakAs, stopSpeaking } from "@/lib/tts";
import PalmTree, { leafNear, popGap, TREE_BOX } from "./PalmTree";
import css from "./tree.module.css";

const WHITE = "chunky font-display flex min-h-14 items-center justify-center gap-1.5 rounded-[22px] bg-white px-3 text-lg whitespace-nowrap text-slate-700 [--chunky:#e2e8f0]";
const SKY = {
  day: "linear-gradient(180deg,#74c0fc 0%,#d0ebff 46%,#fff9db 70%)",
  evening: "linear-gradient(180deg,#9775fa 0%,#ffa8a8 42%,#ffe8cc 70%)",
  night: "linear-gradient(180deg,#1b2a5c 0%,#3b4d8f 50%,#7687c4 72%)",
} as const;
const BLOOM_KEY = "tree-bloom";

export default function TreeClient() {
  const hydrated = useHydrated();
  if (!hydrated) return <main className="font-display fixed inset-0 grid place-items-center bg-lime-50 text-2xl text-slate-600">🌳 나무로 가는 중…</main>;
  return <Tree />;
}

function Tree() {
  const done = useAppStore((s) => s.lifeDone);
  const markStorySeen = useAppStore((s) => s.markStorySeen);
  const taught = useAppStore((s) => s.daysDone.includes("week2-fri"));
  const part = useDayPart();
  const reduce = Boolean(useReducedMotion());
  const bloom = inBloom(done);
  // 들어온 순간 새로 돋은 잎(기록해 두면 다음에는 그냥 달려 있다)
  const [fresh] = useState(() => newLeaves(done, useAppStore.getState().storySeen));
  const [firstBloom] = useState(() => bloom && !useAppStore.getState().storySeen.includes(BLOOM_KEY));
  const [page, setPage] = useState(() => firstPage(done, fresh));
  const [dir, setDir] = useState(1);
  const [poke, setPoke] = useState<{ id: LifeId; at: number } | null>(null);
  const now = { done, fresh, taught };
  const [say, setSay] = useState<TreeSay>(() => ({ who: "neuti", text: neutiSays(now)[0] }));
  const [talk, setTalk] = useState(-1);
  const turns = useRef({ neuti: 1, dahae: 0 });
  const [first] = useState(say);

  const tell = useCallback((line: TreeSay) => {
    setSay(line);
    speakAs(line.who, line.text);
  }, []);

  useEffect(() => {
    playBgm(bloom ? "bloom" : "tree");
    const gap = popGap(fresh.length) * 1000;
    const timers = fresh.map((id, i) => setTimeout(() => (playSfx("pop"), playSfx("xylo", i % 7)), 700 + i * gap));
    fresh.forEach((id) => markStorySeen(leafKey(id)));
    if (firstBloom) {
      timers.push(setTimeout(() => playSfx("cheer"), 1400 + fresh.length * gap));
      timers.push(setTimeout(() => setTalk(0), 4600 + fresh.length * gap));
    } else timers.push(setTimeout(() => speakAs(first.who, first.text), 600 + Math.min(3, fresh.length) * gap));
    return () => {
      timers.forEach(clearTimeout);
      stopSpeaking();
    };
  }, [fresh, firstBloom, bloom, first, markStorySeen]);

  const { branch, leaves } = LEAF_PAGES[page];
  const same = LEAF_PAGES.filter((p) => p.branch === branch);
  const open = (n: number) => {
    const next = (n + LEAF_PAGES.length) % LEAF_PAGES.length;
    if (next === page) return;
    setDir(n > page ? 1 : -1);
    setPage(next);
  };
  const turn = (d: number) => {
    playSfx("page");
    open(page + d);
    const p = LEAF_PAGES[(page + d + LEAF_PAGES.length) % LEAF_PAGES.length];
    speakAs("neuti", `${p.branch.day} 가지. ${p.leaves.map((id) => LIFE_BY_ID.get(id)!.title).join(", ")}`);
  };
  /** 나무 아무 데나 톡: 가까운 잎이 바스락하고 그 가지가 펼쳐진다 */
  const touch = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const k = Math.min(r.width / TREE_BOX.w, r.height / TREE_BOX.h);
    const x = (e.clientX - r.left - (r.width - TREE_BOX.w * k) / 2) / k;
    const y = (e.clientY - r.bottom) / k + TREE_BOX.h;
    const id = leafNear(x, y);
    playSfx("rustle");
    setPoke({ id, at: Date.now() });
    open(LEAF_PAGES.findIndex((p) => p.leaves.includes(id)));
    const g = LIFE_BY_ID.get(id)!;
    speakAs("neuti", leafOut(done, id) ? `‘${g.title}’ 잎이구나.` : `‘${g.title}’ 봉오리란다.`);
  };
  const chat = (who: "neuti" | "dahae") => {
    const lines = who === "neuti" ? neutiSays(now) : dahaeSays(now);
    playSfx(who === "dahae" ? "boing" : "pop");
    tell({ who, text: lines[turns.current[who]++ % lines.length] });
  };

  return (
    <main className="fixed inset-0 flex flex-col overflow-hidden select-none" style={{ background: SKY[part] }}>
      <h1 className="sr-only">손바닥 나무</h1>
      <Sky part={part} />
      <header className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        <Link href="/" onClick={() => playSfx("door")} className={WHITE}>
          🏡 마을로
        </Link>
        <Link href="/week?w=2" onClick={() => playSfx("bell")} className={WHITE}>
          🏫 나무 이야기
        </Link>
      </header>

      {/* 나무 */}
      <div className="relative z-[1] mx-auto min-h-[200px] w-full max-w-lg flex-1">
        <PalmTree done={done} fresh={fresh} now={leaves} poke={poke} bloom={bloom} crown={taught} />
        <button type="button" onClick={touch} aria-label="나뭇잎 톡 건드리기" className="absolute inset-0" />
        {(["neuti", "dahae"] as const).map((who) => {
          const c = CHARACTERS[who];
          return (
            <motion.button
              key={who}
              type="button"
              onClick={() => chat(who)}
              aria-label={`${c.name}에게 말 걸기`}
              animate={reduce ? undefined : who === "dahae" ? { rotate: [-3, 3, -3] } : { y: [0, -4, 0] }}
              transition={{ repeat: Infinity, duration: who === "dahae" ? 1.6 : 3.2, ease: "easeInOut" }}
              className={`absolute bottom-0 ${who === "neuti" ? "left-1" : "right-1"}`}
            >
              {say.who === who ? <TalkFace who={who} text={say.text} size={92} /> : <Pet color={c.color} species={c.species} stage={3} look={c.look} size={92} mood={bloom ? "cheer" : "happy"} />}
            </motion.button>
          );
        })}
      </div>

      {/* 말풍선 */}
      <div className="relative z-10 mx-auto w-full max-w-md px-3">
        <div className="glass-strong flex items-center gap-2 rounded-[24px] p-2 pl-4 shadow-lg" aria-live="polite">
          <p className="min-w-0 flex-1">
            <span className={`font-display block text-sm ${say.who === "dahae" ? "text-orange-700" : "text-emerald-700"}`}>{say.who === "pet" ? "" : CHARACTERS[say.who].name}</span>
            <span className="font-display block min-h-[2.6em] text-lg leading-[1.3] break-keep text-slate-800">{say.text}</span>
          </p>
          <SpeakButton text={say.text} who={say.who} />
        </div>
      </div>

      {/* 요일 가지 넘기기 */}
      <section className="relative z-10 mx-auto w-full max-w-md px-3 pt-2 pb-[max(12px,env(safe-area-inset-bottom))]" aria-label={`${branch.day} 가지`}>
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => turn(-1)} aria-label="이전 가지" className="chunky grid size-14 shrink-0 place-items-center rounded-full bg-white text-2xl text-slate-600 [--chunky:#e2e8f0]">
            ◀
          </button>
          <p className="font-display min-w-0 flex-1 rounded-2xl bg-white/90 px-2 py-1 text-center text-lg leading-tight break-keep text-slate-700">
            {branch.emoji} {branch.day} 가지
            <span aria-hidden className="ml-1 inline-flex gap-1 align-middle">
              {same.length > 1 && same.map((p) => <i key={p.leaves[0]} className={`size-2.5 rounded-full ${p.leaves === leaves ? "bg-emerald-500" : "bg-slate-300"}`} />)}
            </span>
            <span className="block text-base text-slate-500">{branch.title}</span>
          </p>
          <button type="button" onClick={() => turn(1)} aria-label="다음 가지" className="chunky grid size-14 shrink-0 place-items-center rounded-full bg-white text-2xl text-slate-600 [--chunky:#e2e8f0]">
            ▶
          </button>
        </div>
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.ul key={page} initial={reduce ? { opacity: 0 } : { x: dir * 160, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={reduce ? { opacity: 0 } : { x: -dir * 160, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 28 }} className="mt-2 flex justify-center gap-2">
            {leaves.map((id) => {
              const g = LIFE_BY_ID.get(id)!;
              const out = leafOut(done, id);
              return (
                <li key={id} className="w-1/3 min-w-0">
                  <Link href={playHref(id)} onClick={() => playSfx("open")} aria-label={`${g.title}. ${out ? "잎이 돋았어" : "아직 봉오리"}`} className={`chunky font-display relative flex h-full min-h-28 flex-col items-center justify-start gap-1 rounded-[24px] px-1 py-2 text-center ${out ? "bg-lime-200 text-lime-950 [--chunky:#a3d160]" : "bg-white text-slate-700 [--chunky:#e2e8f0]"}`}>
                    <span aria-hidden className="text-[42px] leading-none">
                      {g.emoji}
                    </span>
                    <span className="text-base leading-tight break-keep">{g.title}</span>
                    <span aria-hidden className="absolute top-1 right-1.5 text-xl">
                      {out ? (bloom ? "🌸" : "🌿") : "🌱"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </motion.ul>
        </AnimatePresence>
      </section>

      {talk >= 0 && (
        <Talk
          line={BLOOM_TALK[talk]}
          last={talk === BLOOM_TALK.length - 1}
          reduce={reduce}
          onNext={() => {
            playSfx("page");
            if (talk < BLOOM_TALK.length - 1) return setTalk(talk + 1);
            markStorySeen(BLOOM_KEY);
            stopSpeaking();
            playSfx("fanfare");
            setTalk(-1);
          }}
        />
      )}
    </main>
  );
}

/** 하늘·언덕 */
function Sky({ part }: { part: keyof typeof SKY }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {part === "night" ? (
        <>
          {Array.from({ length: 16 }, (_, i) => (
            <i key={i} className="star-twinkle absolute size-1.5 rounded-full bg-amber-100" style={{ left: `${(i * 37 + 9) % 97}%`, top: `${(i * 23 + 4) % 44}%`, animationDelay: `${i * 0.3}s` } as CSSProperties} />
          ))}
          <i className="absolute top-20 right-8 size-14 rounded-full bg-amber-100 shadow-[0_0_40px_12px_rgba(255,243,191,.5)]" />
        </>
      ) : (
        <>
          <i className={`absolute top-20 right-7 size-16 rounded-full ${part === "day" ? "bg-yellow-300 shadow-[0_0_50px_18px_rgba(255,224,102,.6)]" : "bg-orange-300 shadow-[0_0_50px_18px_rgba(255,146,43,.45)]"}`} />
          <i className={`${css.cloud} absolute top-24 left-4 h-7 w-24 rounded-full bg-white/80 shadow-[22px_-12px_0_4px_rgba(255,255,255,.8)]`} />
        </>
      )}
      <i className={`absolute -right-[20%] -bottom-10 -left-[20%] h-[58%] rounded-[50%_50%_0_0/26%_26%_0_0] ${part === "night" ? "bg-gradient-to-b from-emerald-800 to-emerald-950" : "bg-gradient-to-b from-lime-300 to-emerald-500"}`} />
    </div>
  );
}
