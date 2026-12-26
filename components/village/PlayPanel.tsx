"use client";

/**
 * 마을 미니 놀이 화면(2D): 큰 단추로 바로 논다. 점수·실패·시간 제한 없음.
 * - 실로폰: 큰 색 건반 8개(두 줄), 「반짝반짝 작은 별」·「무지개 계단」 따라 치기(다음 건반이 반짝, 틀려도 그 소리만)
 * - 그네: "밀기"를 누를 때마다 더 높이 / 시소: "쿵!" → 곰 친구가 쿵 / 뺑뺑이: "돌리기"
 * - 처음 하는 놀이 한 줄 안내 · 끝냈을 때 작은 칭찬
 * - 빨리 가는 중: "바로 도착" 단추(화면을 두 번 톡 해도 바로 도착)
 */

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { SpeakButton } from "@/components/ui";
import { pushSeesaw, pushSpin, pushSwing, SONGS, songPress, SPIN_MAX, swingLevel, type SongPlay } from "@/lib/minigames-village";
import { XYLO_COLORS, XYLO_NAMES } from "@/lib/playthings";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { player, skipTravel, useTravelUi } from "./playerState";
import { praisePlay, rides, usePlayUi, type Panel } from "./playUi";
import { ringBar, xyloCheer } from "./Playthings";

const STOP = "chunky font-display min-h-16 rounded-2xl bg-white text-lg text-slate-600 [--chunky:#e2e8f0]";
const BIG = "chunky btn-shine font-display flex min-h-16 items-center justify-center gap-2 rounded-2xl text-xl text-white";

/** 아래 놀이 판: 지금 하는 놀이에 맞는 단추 */
export default function PlayPanel() {
  const panel = usePlayUi((s) => s.panel);
  if (!panel) return null;
  return (
    <motion.div key={panel} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="glass-strong rounded-[28px] p-3 shadow-lg" role="dialog" aria-label={TITLE[panel]}>
      {panel === "xylo" ? <XyloPad /> : <RidePad kind={panel} />}
    </motion.div>
  );
}

const TITLE: Record<Panel, string> = { xylo: "실로폰", swing: "그네", seesaw: "시소", spin: "뺑뺑이" };

function Head({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2">
      <p className="font-display flex-1 text-lg leading-snug text-slate-700">{text}</p>
      <SpeakButton text={text} />
    </div>
  );
}

/* ---------- 실로폰 ---------- */

function XyloPad() {
  const [song, setSong] = useState<SongPlay | null>(null);
  const [hit, setHit] = useState<{ i: number; at: number } | null>(null);
  const close = () => {
    playSfx("pop");
    usePlayUi.getState().close();
  };
  const press = (i: number) => {
    ringBar(i, !song);
    setHit((h) => ({ i, at: (h?.at ?? 0) + 1 }));
    if (!song) return;
    const r = songPress(song, i);
    if (r.done) {
      setSong(null);
      setTimeout(() => xyloCheer(`${song.song.name} 완성! 정말 멋진 연주야!`), 450);
    } else setSong(r.next);
  };
  const want = song ? song.song.notes[song.at] : -1;
  const text = song ? `${song.song.emoji} ${song.song.name}: 반짝이는 건반을 눌러 봐! (${song.at}/${song.song.notes.length})` : "건반을 눌러 봐! 노래를 골라 따라 쳐도 돼.";
  return (
    <>
      <Head text={text} />
      <div className="mt-2 grid grid-cols-4 gap-2">
        {XYLO_COLORS.map((c, i) => {
          const glow = i === want;
          const pressed = hit?.i === i;
          return (
            <motion.button
              key={`${i}-${pressed ? hit?.at : 0}`}
              type="button"
              aria-label={`${XYLO_NAMES[i]}${i === 7 ? "(높은 도)" : ""}${glow ? ", 다음에 칠 건반" : ""}`}
              onPointerDown={(e) => {
                e.preventDefault();
                press(i);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  press(i);
                }
              }}
              initial={pressed ? { scale: 0.9 } : false}
              animate={{ scale: 1 }}
              className={`font-display relative flex min-h-[72px] flex-col items-center justify-center rounded-2xl text-2xl text-white shadow-[0_5px_0_rgba(0,0,0,0.18)] ${glow ? "z-10 ring-4 ring-white outline-4 outline-amber-400 motion-safe:animate-pulse" : ""}`}
              style={{ background: c, touchAction: "manipulation" }}
            >
              <span className="drop-shadow">{XYLO_NAMES[i]}</span>
              {glow && (
                <span className="absolute -top-3 text-2xl" aria-hidden>
                  👇
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {SONGS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              playSfx("pop");
              setSong({ song: s, at: 0 });
              speak(`${s.name}! 반짝이는 건반을 차례로 눌러 봐.`);
            }}
            className={`chunky font-display min-h-16 rounded-2xl px-1 text-base leading-tight text-slate-700 [--chunky:#e2e8f0] ${song?.song.id === s.id ? "bg-amber-100 ring-2 ring-amber-400" : "bg-white"}`}
          >
            <span className="text-2xl" aria-hidden>
              {s.emoji}
            </span>
            <br />
            {s.name}
          </button>
        ))}
        <button type="button" onClick={close} className={STOP}>
          그만
        </button>
      </div>
    </>
  );
}

/* ---------- 그네·시소·뺑뺑이 ---------- */

const RIDE_TEXT: Record<Exclude<Panel, "xylo">, { say: string; btn: string; emoji: string; color: string }> = {
  swing: { say: "'밀기'를 누를 때마다 그네가 더 높이!", btn: "밀기!", emoji: "🫸", color: "from-sky-300 to-blue-500 [--chunky:#1c5fd9]" },
  seesaw: { say: "'쿵!'을 누르면 내려가. 곰 친구도 쿵 하고 눌러 줄 거야.", btn: "쿵!", emoji: "⬇️", color: "from-amber-300 to-orange-500 [--chunky:#d9480f]" },
  spin: { say: "'돌리기'를 누르면 빙글빙글!", btn: "돌리기", emoji: "🌀", color: "from-fuchsia-300 to-violet-500 [--chunky:#7048e8]" },
};

function RidePad({ kind }: { kind: Exclude<Panel, "xylo"> }) {
  const t = RIDE_TEXT[kind];
  const [level, setLevel] = useState(0);
  // 높이 막대: 그네는 점점 줄어드니 가끔 다시 잰다
  useEffect(() => {
    const id = setInterval(() => setLevel(kind === "swing" ? swingLevel(rides.swing) : kind === "spin" ? rides.spin.speed / SPIN_MAX : Math.min(1, rides.pushes / 5)), 250);
    return () => clearInterval(id);
  }, [kind]);
  const push = () => {
    const now = performance.now();
    rides.lastPush = now;
    rides.pushes += 1;
    if (kind === "swing") {
      rides.swing = pushSwing(rides.swing);
      playSfx("swing");
      if (swingLevel(rides.swing) >= 0.99) praisePlay("swing");
    } else if (kind === "spin") {
      rides.spin = pushSpin(rides.spin);
      playSfx("whoosh");
      if (rides.spin.speed >= SPIN_MAX - 0.01) praisePlay("spin");
    } else {
      rides.seesaw = pushSeesaw(rides.seesaw, now / 1000);
      playSfx("bounce");
      if (rides.pushes === 5) praisePlay("seesaw");
    }
  };
  const stop = () => {
    playSfx("pop");
    rides.leave = true;
    usePlayUi.getState().close();
  };
  const dots = 5;
  const lit = Math.round(level * dots);
  return (
    <>
      <Head text={t.say} />
      <div className="mt-1 flex items-center justify-center gap-1 text-2xl" role="img" aria-label={`높이 ${lit} / ${dots}`}>
        {Array.from({ length: dots }, (_, i) => (
          <span key={i} aria-hidden className={i < lit ? "" : "opacity-25 grayscale"}>
            {i === dots - 1 ? "☁️" : kind === "spin" ? "🌀" : "⭐"}
          </span>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            push();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              push();
            }
          }}
          style={{ touchAction: "manipulation" }}
          className={`${BIG} col-span-2 bg-gradient-to-b ${t.color} active:translate-y-1`}
        >
          <span className="text-3xl" aria-hidden>
            {t.emoji}
          </span>
          {t.btn}
        </button>
        <button type="button" onClick={stop} className={STOP}>
          {kind === "swing" ? "휙 뛰기" : "그만"}
        </button>
      </div>
    </>
  );
}

/* ---------- 처음 안내·칭찬 ---------- */

/** 처음 하는 놀이: 어떻게 하는지 한 줄 / 끝냈을 때: 작은 칭찬 */
export function PlayToast() {
  const intro = usePlayUi((s) => s.intro);
  const praise = usePlayUi((s) => s.praise);
  const panel = usePlayUi((s) => s.panel);
  // 놀이 판이 열려 있으면 판 안에 설명이 있으니 안내 말풍선은 겹치지 않게 숨긴다(소리로는 읽어 줌)
  const show = praise ? { key: `p${praise.at}`, text: praise.text, icon: "🌟", cls: "bg-amber-50 ring-amber-300" } : intro && !panel ? { key: `i${intro.id}`, text: intro.text, icon: "💡", cls: "bg-white ring-sky-200" } : null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[23%] z-30 flex justify-center px-3">
      <AnimatePresence mode="wait">
        {show && (
          <motion.div
            key={show.key}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0, y: -10 }}
            className={`pointer-events-auto flex max-w-md items-center gap-2 rounded-3xl px-4 py-2 shadow-xl ring-2 ${show.cls}`}
            role="status"
          >
            <span className="text-3xl" aria-hidden>
              {show.icon}
            </span>
            <p className="font-display text-lg leading-snug text-slate-700">{show.text}</p>
            <SpeakButton text={show.text} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- 빨리 가는 중: 바로 도착 ---------- */

/** 단추로 빨리 가는 중이면 "바로 도착" 단추. 화면(마을)을 두 번 톡 해도 바로 도착 */
export function TravelPill() {
  const on = useTravelUi((s) => s.on);
  useEffect(() => {
    if (!on) return;
    let last = 0;
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.tagName !== "CANVAS") return;
      const now = performance.now();
      if (now - last < 450) {
        skipTravel();
        last = 0;
      } else last = now;
    };
    window.addEventListener("pointerdown", down);
    return () => window.removeEventListener("pointerdown", down);
  }, [on]);
  return (
    <AnimatePresence>
      {on && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-2 flex items-center justify-center gap-2">
          <p className="font-display rounded-full bg-white/90 px-3 py-2 text-base text-slate-600 shadow">🐾 가는 중… 두 번 톡 하면 바로!</p>
          <button
            type="button"
            onClick={() => {
              if (player.path.length) skipTravel();
            }}
            className="chunky btn-shine font-display min-h-14 rounded-full bg-gradient-to-b from-lime-300 to-emerald-500 px-4 text-lg text-white [--chunky:#2b8a3e]"
          >
            ⏩ 바로 도착
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
