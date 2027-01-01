"use client";

/** 공연: 대사가 저절로 이어지고, 아이는 언제든 인형을 잡고 흔들거나 소리 단추를 누른다 */

import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, type TargetAndTransition } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import GameShell from "@/components/game/GameShell";
import { useMouth } from "@/components/game/useMouth";
import { trackPointer } from "@/lib/pointer";
import { beatsOf, fill, PUPPET_VOICES, readMs, TAP_SHAKE, thingAt, THINGS, WAKE_AT, type Act, type Actor, type Beat, type Cast, type Names, type Story } from "@/lib/puppet";
import { playSfx, type Sfx } from "@/lib/sfx";
import { prepareLine, prepareToy, speak, speakAs, speakToy, stopSpeaking } from "@/lib/tts";
import Backdrop from "./Backdrop";
import { Doll, Oddity } from "./Doll";

/** dir: 가운데를 보는 쪽(왼쪽 배우 1, 오른쪽 배우 -1) */
const MOVES: Record<Act, (dir: number) => TargetAndTransition> = {
  hop: () => ({ y: [0, -56, 0, -26, 0], transition: { duration: 0.8 } }),
  spin: (d) => ({ rotate: [0, 360 * d, 720 * d], y: [0, -40, 0], transition: { duration: 1.1 } }),
  shake: () => ({ x: [0, -13, 13, -13, 13, -9, 9, 0], transition: { duration: 0.8 } }),
  fall: (d) => ({ rotate: [0, -12 * d, -92 * d, -86 * d, -90 * d, 0], y: [0, -30, 26, 16, 24, 0], transition: { duration: 1.9, times: [0, 0.15, 0.35, 0.42, 0.75, 1] } }),
  fly: (d) => ({ y: [0, -250, -220, 0, -18, 0], rotate: [0, 160 * d, 330 * d, 360 * d, 360 * d, 360 * d], transition: { duration: 1.5, times: [0, 0.3, 0.5, 0.82, 0.9, 1] } }),
  freeze: () => ({ x: [0, -2, 2, 0], transition: { duration: 0.18, repeat: Infinity } }),
  sleep: (d) => ({ rotate: [14 * d, 20 * d, 14 * d], y: [0, 5, 0], transition: { duration: 2.4, repeat: Infinity } }),
  flip: () => ({ rotate: 180, y: -24, transition: { type: "spring", stiffness: 200, damping: 11 } }),
  peek: (d) => ({ x: [0, 34 * d, 28 * d, 34 * d, 0], rotate: [0, 12 * d, 8 * d, 12 * d, 0], transition: { duration: 1.6 } }),
  bow: (d) => ({ rotate: [0, 48 * d, 0, 48 * d, 0], transition: { duration: 1.8 } }),
};
const REST: TargetAndTransition = { x: 0, y: 0, rotate: 0, transition: { type: "spring", stiffness: 260, damping: 16 } };

type Fx = { id: number; icons: string[] };
const EFFECTS: { id: string; emoji: string; label: string; sfx: Sfx; icons: string[]; act: Act }[] = [
  { id: "toot", emoji: "💨", label: "뿡!", sfx: "toot", icons: ["💨", "💨", "💩", "💨"], act: "fly" },
  { id: "pop", emoji: "🎊", label: "펑!", sfx: "cheer", icons: ["🎊", "⭐", "🎉", "🌸", "✨"], act: "hop" },
  { id: "quake", emoji: "🥁", label: "쿵!", sfx: "drum", icons: ["💥", "💫"], act: "fall" },
];

export default function Show({ story, cast, names, onBack, onEnd }: { story: Story; cast: Cast; names: Names; onBack: () => void; onEnd: () => void }) {
  const reduce = useReducedMotion() ?? false;
  const [i, setI] = useState(-1);
  const [pick, setPick] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const [closing, setClosing] = useState(false);
  const [woke, setWoke] = useState(false);
  const [power, setPower] = useState(0);
  const [fx, setFx] = useState<Fx[]>([]);
  /** 아이가 누른 소리 단추의 몸짓: 대사 몸짓보다 먼저 */
  const [gag, setGag] = useState<{ act: Act; n: number } | null>(null);
  const count = useRef(0);
  const later = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const beats = useMemo(() => beatsOf(story, pick), [story, pick]);
  const beat: Beat | undefined = beats[i];
  const thing = THINGS[cast.t];
  const where = thingAt(beats, Math.max(0, i));
  const text = beat ? fill(beat.say, names) : "";

  const voiceOf = useCallback((w: "a" | "b" | "t") => (w === "t" ? thing.voice : PUPPET_VOICES[w === "a" ? cast.va : cast.vb].voice), [cast, thing]);
  const wait = (fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      later.current.delete(t);
      fn();
    }, ms);
    later.current.add(t);
  };
  useEffect(() => {
    const pending = later.current;
    return () => {
      pending.forEach(clearTimeout);
      stopSpeaking();
    };
  }, []);

  const next = useCallback(() => {
    setPower(0);
    setWoke(false);
    setGag(null);
    setI((n) => n + 1);
  }, []);

  // 막이 오르고 첫 대사
  useEffect(() => {
    playSfx("whistle");
    const t = setTimeout(next, 1300);
    return () => clearTimeout(t);
  }, [next]);

  // 대사 한 줄: 말하고, 다 말하면 다음으로
  useEffect(() => {
    if (i < 0 || asking) return;
    const b = beats[i];
    if (!b) {
      const t = setTimeout(() => {
        if (pick === null) {
          setAsking(true);
          speak(fill(story.ask, names));
        } else {
          setClosing(true);
          playSfx("clap");
        }
      }, 0);
      return () => clearTimeout(t);
    }
    let live = true;
    let t: ReturnType<typeof setTimeout> | undefined;
    const line = fill(b.say, names);
    const done = () => {
      if (!live) return;
      live = false;
      clearTimeout(guard);
      if (!b.wake) t = setTimeout(next, 420);
    };
    const guard = setTimeout(done, readMs(line) * 2 + 7000);
    if (b.sfx) playSfx(b.sfx);
    if (b.who === "t" && b.sfx !== thing.sfx && !b.sfx) playSfx(thing.sfx);
    const start = setTimeout(
      () => {
        const ok = b.who === "tell" ? speakAs("narrator", line, { onEnd: done }) : speakToy([{ text: line, voice: voiceOf(b.who) }], done);
        if (!ok) t = setTimeout(done, readMs(line));
        const n = beats[i + 1];
        if (n) {
          if (n.who === "tell") prepareLine("narrator", fill(n.say, names));
          else prepareToy(fill(n.say, names), voiceOf(n.who));
        }
      },
      b.sfx ? 260 : 60,
    );
    return () => {
      live = false;
      clearTimeout(t);
      clearTimeout(start);
      clearTimeout(guard);
    };
  }, [i, beats, asking, pick, story, names, next, thing, voiceOf]);

  // 커튼콜이 끝나면
  const ended = useRef(onEnd);
  useEffect(() => {
    ended.current = onEnd;
  }, [onEnd]);
  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(() => ended.current(), 1700);
    return () => clearTimeout(t);
  }, [closing]);

  const choose = (k: number) => {
    stopSpeaking();
    playSfx("pop");
    setPick(k);
    setAsking(false);
  };
  const shaken = (who: "a" | "b", d: number) => {
    if (beat?.wake !== who || woke) return;
    const p = Math.min(1, power + d / WAKE_AT);
    if (Math.floor(p * 6) > Math.floor(power * 6)) playSfx("squeak");
    setPower(p);
    if (p < 1) return;
    setWoke(true);
    stopSpeaking();
    playSfx("yay");
    burst(["⭐", "✨", "💫", "⭐"]);
    wait(next, 700);
  };
  const burst = (icons: string[]) => {
    const id = count.current++;
    setFx((l) => [...l.slice(-3), { id, icons }]);
    wait(() => setFx((l) => l.filter((f) => f.id !== id)), 1300);
  };
  const effect = (e: (typeof EFFECTS)[number]) => {
    playSfx(e.sfx);
    burst(e.icons);
    const n = count.current++;
    setGag({ act: e.act, n });
    wait(() => setGag((g) => (g?.n === n ? null : g)), 1600);
  };

  const speakerName = !beat || beat.who === "tell" ? null : beat.who === "t" ? names.t : `${PUPPET_VOICES[beat.who === "a" ? cast.va : cast.vb].name} ${names[beat.who]}`;
  const open = i >= 0 && !closing;
  const doll = (slot: "a" | "b") => {
    const v = PUPPET_VOICES[slot === "a" ? cast.va : cast.vb];
    const wake = beat?.wake === slot && !woke;
    return (
      <Puppet
        slot={slot}
        who={cast[slot]}
        label={names[slot]}
        scale={v.scale}
        talking={beat?.who === slot && !asking}
        act={woke && beat?.wake === slot ? "hop" : beat?.wake === slot ? beat.act?.[slot] : (gag?.act ?? beat?.act?.[slot])}
        turn={`${i}-${gag?.n ?? ""}-${woke}`}
        stuck={wake ? beat?.act?.[slot] : undefined}
        wake={wake ? power : null}
        reduce={reduce}
        onShake={(d) => shaken(slot, d)}
      />
    );
  };
  const spot = { off: { left: "50%", top: "-40%" }, mid: { left: "50%", top: "68%" }, a: { left: "25%", top: "27%" }, b: { left: "75%", top: "27%" }, sky: { left: "50%", top: "22%" } }[where.put];

  return (
    <GameShell focus hud={false}>
      <div className="flex flex-1 flex-col gap-3 pt-1">
        <div className="flex items-center gap-2">
          <button type="button" onClick={onBack} aria-label="무대 뒤로 돌아가기" className="chunky grid size-14 shrink-0 place-items-center rounded-full bg-white text-2xl text-slate-700 [--chunky:#e2e8f0]">
            ◀
          </button>
          <h1 className="font-display min-w-0 flex-1 truncate text-2xl text-slate-700">
            {story.emoji} {story.title}
          </h1>
        </div>

        {/* 무대 */}
        <motion.div
          animate={gag?.act === "fall" && !reduce ? { y: [0, 12, -8, 5, 0] } : { y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative min-h-80 flex-1 touch-none overflow-hidden rounded-[32px] shadow-[0_10px_28px_rgba(40,30,90,.28)] select-none"
          style={{ background: `linear-gradient(${story.back[0]},${story.back[1]})` }}
        >
          <div aria-hidden className="absolute inset-x-0 top-0 bottom-16 opacity-60" style={{ background: "radial-gradient(ellipse at 50% 30%,#fff 0,transparent 62%)" }} />
          <Backdrop id={story.id} />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-amber-700 to-amber-900" />
          {doll("a")}
          {doll("b")}
          <motion.button
            type="button"
            tabIndex={where.put === "off" ? -1 : 0}
            aria-hidden={where.put === "off"}
            aria-label={`${names.t}. 누르면 소리가 나요`}
            onClick={() => {
              playSfx(thing.sfx);
              burst([thing.emoji, "✨"]);
            }}
            initial={false}
            animate={{ ...spot, scale: where.big }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 170, damping: 13 }}
            className="absolute z-10 -ml-11 -mt-10 w-[88px]"
          >
            <Talker on={beat?.who === "t" && !asking} reduce={reduce}>
              <motion.span
                key={`${i}-${gag?.n ?? ""}`}
                className="block"
                animate={reduce ? undefined : gag ? MOVES[gag.act](1) : beat?.act?.t ? MOVES[beat.act.t](1) : beat?.who === "t" ? { rotate: [-7, 7, -7], transition: { repeat: Infinity, duration: 0.5 } } : REST}
              >
                <Oddity thing={thing} size={70} />
              </motion.span>
            </Talker>
          </motion.button>

          {/* 펑! 하고 튀어나오는 것 */}
          <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
            {fx.map((f) =>
              Array.from({ length: reduce ? 3 : 12 }, (_, k) => {
                const a = (k / 12) * Math.PI * 2 + f.id;
                const r = 26 + ((k * 37) % 24);
                return (
                  <motion.span key={`${f.id}-${k}`} className="absolute text-4xl" initial={{ left: "50%", top: "62%", scale: 0, opacity: 1 }} animate={{ left: `${50 + Math.cos(a) * r}%`, top: `${48 + Math.sin(a) * r}%`, scale: [0, 1.3, 1], rotate: k * 40, opacity: [1, 1, 0] }} transition={{ duration: 1.1, ease: "easeOut" }}>
                    {f.icons[k % f.icons.length]}
                  </motion.span>
                );
              }),
            )}
          </div>

          {/* 막 */}
          <div className="pointer-events-none absolute inset-0 z-30" aria-hidden>
            {(["left", "right"] as const).map((side) => (
              <motion.div
                key={side}
                initial={false}
                animate={{ x: open ? (side === "left" ? "-88%" : "88%") : 0 }}
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 60, damping: 14 }}
                className={`absolute top-0 h-full w-[51%] ${side === "left" ? "left-0" : "right-0"}`}
                style={{ background: "repeating-linear-gradient(90deg,#c2255c 0 16px,#e64980 16px 30px,#d6336c 30px 40px)" }}
              />
            ))}
            <div className="absolute inset-x-0 top-0 h-8" style={{ background: "radial-gradient(circle at 20px 0,#ffd43b 19px,transparent 20px) 0 0/40px 32px, linear-gradient(#f59f00 8px,transparent 8px)" }} />
          </div>
          <AnimatePresence>
            {closing && (
              <motion.p initial={{ scale: 0 }} animate={{ scale: 1 }} className="font-display absolute inset-0 z-40 grid place-items-center text-6xl text-white drop-shadow-lg">
                👏 끝! 👏
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>

        {asking ? (
          <div className="flex flex-col gap-2" role="group" aria-label="이야기 고르기">
            <p className="font-display text-center text-2xl break-keep text-slate-700">{fill(story.ask, names)}</p>
            <div className="grid grid-cols-3 gap-2">
              {story.picks.map((p, k) => (
                <button key={p.label} type="button" onClick={() => choose(k)} className="chunky font-display flex min-h-32 flex-col items-center justify-center gap-1 rounded-3xl bg-white px-1 text-lg leading-tight break-keep text-slate-700 [--chunky:#e2e8f0]">
                  <span aria-hidden className="text-4xl">
                    {p.emoji}
                  </span>
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="flex min-h-24 items-center gap-2 rounded-[28px] bg-white px-4 py-3 shadow-sm">
              <p className="min-w-0 flex-1" aria-live="polite">
                {speakerName && <span className="font-display block text-base text-rose-600">{speakerName}</span>}
                <span className="font-display text-xl leading-snug break-keep text-slate-800">{text || "곧 막이 올라가요!"}</span>
              </p>
              {beat && !beat.wake && !closing && (
                <button type="button" onClick={next} aria-label="다음 대사" className="chunky grid size-14 shrink-0 place-items-center rounded-full bg-rose-100 text-2xl text-rose-600 [--chunky:#efc4cf]">
                  ▶
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="소리 내기">
              {EFFECTS.map((e) => (
                <button key={e.id} type="button" disabled={closing} onClick={() => effect(e)} className="chunky font-display flex min-h-20 items-center justify-center gap-1 rounded-3xl bg-amber-200 text-2xl text-amber-900 [--chunky:#e0b94a]">
                  <span aria-hidden className="text-4xl">
                    {e.emoji}
                  </span>
                  {e.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </GameShell>
  );
}

/** 지금 말하는 것만 입을 움직인다 */
function Talker({ on, reduce, children }: { on: boolean; reduce: boolean; children: React.ReactNode }) {
  const box = useRef<HTMLSpanElement>(null);
  useMouth(box, on && !reduce);
  useEffect(() => {
    if (on) return;
    box.current?.style.setProperty("--talk", "0");
    box.current?.style.setProperty("--say", "0");
  }, [on]);
  return (
    <span ref={box} className="block">
      {children}
    </span>
  );
}

function Puppet({ slot, who, label, scale, talking, act, turn, stuck, wake, reduce, onShake }: { slot: "a" | "b"; who: Actor; label: string; scale: number; talking: boolean; act?: Act; turn: string; /** 깨워 주기를 기다리는 모습 */ stuck?: Act; /** 흔들어 깨우는 중이면 지금까지 흔든 만큼(0~1) */ wake: number | null; reduce: boolean; onShake: (px: number) => void }) {
  const dir = slot === "a" ? 1 : -1;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const tilt = useMotionValue(0);
  const [held, setHeld] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  const shake = useRef(onShake);
  useEffect(() => {
    shake.current = onShake;
  }, [onShake]);
  useEffect(() => () => stop.current?.(), []);
  const grab = (e: RPointerEvent) => {
    if (e.button > 0) return;
    e.preventDefault();
    stop.current?.();
    setHeld(true);
    playSfx("squeak");
    const from = { x: e.clientX - x.get(), y: e.clientY - y.get() };
    let last = { x: e.clientX, y: e.clientY };
    let moved = 0;
    const drop = () => {
      stop.current = null;
      setHeld(false);
      if (moved < 12) {
        // 톡 눌렀다: 폴짝
        shake.current(TAP_SHAKE);
        if (!reduce) animate(y, [0, -34, 0], { duration: 0.4 });
      } else playSfx("boing");
      const back = { type: "spring", stiffness: 320, damping: 9 } as const;
      animate(x, 0, back);
      if (moved >= 12 || reduce) animate(y, 0, back);
      animate(tilt, 0, back);
    };
    stop.current = trackPointer(e.pointerId, {
      move: (p) => {
        const dx = p.clientX - last.x;
        const d = Math.hypot(dx, p.clientY - last.y);
        last = { x: p.clientX, y: p.clientY };
        moved += d;
        x.set(Math.max(-90, Math.min(90, p.clientX - from.x)));
        y.set(Math.max(-210, Math.min(40, p.clientY - from.y)));
        if (!reduce) tilt.set(Math.max(-38, Math.min(38, tilt.get() * 0.8 + dx * 1.6)));
        shake.current(d);
      },
      up: drop,
      cancel: drop,
    });
  };
  const move = reduce ? REST : act ? MOVES[act](dir) : talking ? { rotate: [-4, 4, -4], y: [0, -7, 0], transition: { repeat: Infinity, duration: 0.55 } } : REST;
  return (
    <motion.div className="absolute bottom-6 z-[5] -ml-16 w-32" style={{ left: slot === "a" ? "25%" : "75%", x, y, rotate: tilt, transformOrigin: "50% 100%" }}>
      <div
        role="button"
        tabIndex={0}
        aria-label={`${label} 인형. 잡고 흔들어 봐`}
        onPointerDown={grab}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          playSfx("squeak");
          onShake(TAP_SHAKE);
        }}
        className="relative flex cursor-grab touch-none flex-col items-center rounded-3xl focus-visible:outline-4 focus-visible:outline-amber-500"
      >
        <motion.div key={turn} animate={move} style={{ transformOrigin: "50% 70%" }}>
          <motion.div initial={false} animate={{ scale: scale * (held ? 1.08 : 1) }} transition={{ type: "spring", stiffness: 300, damping: 12 }} style={{ transformOrigin: "50% 100%" }} className="relative">
            <Talker on={talking} reduce={reduce}>
              <Doll who={who} size={132} talking={talking} mood={held ? "surprised" : stuck === "sleep" ? "sleepy" : stuck ? "worried" : talking ? "cheer" : "happy"} />
            </Talker>
            {stuck === "sleep" && (
              <span aria-hidden className="absolute -top-4 -right-1 text-4xl">
                💤
              </span>
            )}
            {stuck === "freeze" && (
              <span aria-hidden className="absolute -inset-1 rounded-[28px] border-4 border-white/80 bg-sky-400/40 shadow-[inset_10px_10px_0_rgba(255,255,255,.45)]">
                <span className="absolute -right-3 -bottom-2 text-4xl">🧊</span>
              </span>
            )}
          </motion.div>
        </motion.div>
        <span aria-hidden className="-mt-1 h-16 w-3 rounded-b-full bg-gradient-to-r from-amber-200 to-amber-500" />
        {wake !== null && (
          <span className="pointer-events-none absolute -top-16 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1">
            <motion.span aria-hidden className="text-4xl" animate={reduce ? undefined : { x: [-18, 18, -18] }} transition={{ repeat: Infinity, duration: 0.5 }}>
              👋
            </motion.span>
            <span className="block h-4 w-24 overflow-hidden rounded-full border-2 border-white bg-white/60 shadow" role="progressbar" aria-label="흔든 만큼" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(wake * 100)}>
              <span className="block h-full rounded-full bg-lime-400" style={{ width: `${wake * 100}%` }} />
            </span>
          </span>
        )}
      </div>
    </motion.div>
  );
}
