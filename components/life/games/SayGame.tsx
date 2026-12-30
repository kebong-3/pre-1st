"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { PetMood } from "@/components/game/Pet";
import { LIFE_BY_ID, type SayId } from "@/lib/life";
import { balloonsAt, SAY_TALK, syllables } from "@/lib/life-say";
import { playSfx } from "@/lib/sfx";
import { speakAs } from "@/lib/tts";
import LifeShell from "../LifeShell";
import { SvgHint } from "../kit";
import { Bob, Bubble, Cast, MyPet, Pad, Pop, Splat, T, origin, useBodyGame, useSvgRub } from "./body/parts";

const COLORS = ["#FF8787", "#FFA94D", "#FFD43B", "#69DB7C", "#74C0FC", "#B197FC", "#F783AC"];
/** 배를 이만큼 문지르면 글자가 다 나온다 */
const RUB = 900;
/** 글자 풍선 세 자리 */
const SPOTS: [number, number][] = [[78, 350], [200, 384], [322, 350]];
const LATER = ["나는 조금 이따가!", "아직 내 차례 아니야, 히히!", "통! 다른 풍선 먼저!"];

/**
 * 삼킨 말 꺼내기: 0 배 간질이기 → 1 글자 풍선 차례로 → 2 숨 크게, 뿌우웅 → 3 네 목소리로(마이크는 쓰지 않는다).
 * 어느 걸음에도 틀림이 없다. 다른 글자는 통 튀어 자리를 바꿀 뿐이다.
 */
export default function SayGame({ id, onAgain }: { id: SayId; onAgain: () => void }) {
  const game = LIFE_BY_ID.get(id)!;
  const talk = SAY_TALK[id];
  const letters = syllables(talk);
  const { flow, s, win, isWon, later } = useBodyGame(game);
  const reduce = useReducedMotion();
  const svg = useRef<SVGSVGElement>(null);
  const [rub, setRub] = useState(0);
  const rubbed = useRef(0);
  const [got, setGot] = useState(0);
  const [oops, setOops] = useState<{ at: number; n: number } | null>(null);
  const [out, setOut] = useState<"" | "fly" | "land">("");
  const [heard, setHeard] = useState(false);

  /* ---------- 0 간질간질 ---------- */
  const tickle = (d: number) => {
    if (s !== 0 || isWon()) return;
    const was = rubbed.current;
    rubbed.current += d;
    const step = Math.floor(rubbed.current / 150);
    if (step > Math.floor(was / 150)) playSfx(step % 2 ? "bubble" : "squeak", step);
    const at = (v: number) => Math.min(2, Math.floor((v / RUB) * 3));
    if (at(rubbed.current) !== at(was) || was === 0) speakAs(talk.who, talk.think[at(rubbed.current)]);
    setRub(Math.min(1, rubbed.current / RUB));
    if (rubbed.current >= RUB) win(1500);
  };
  const rubDrag = useSvgRub(svg, { disabled: s !== 0, tap: 190, onRub: tickle });

  /* ---------- 1 글자 풍선 ---------- */
  const three = got < letters.length ? balloonsAt(talk, got) : [];
  const tapBalloon = (i: number) => {
    if (s !== 1 || isWon() || got >= letters.length) return;
    if (three[i] !== letters[got]) {
      playSfx("boing");
      setOops({ at: i, n: (oops?.n ?? 0) + 1 });
      return;
    }
    playSfx("pop", got);
    setOops(null);
    setGot(got + 1);
    if (got + 1 < letters.length) speakAs(talk.who, letters[got]);
    else {
      later(() => speakAs(talk.who, talk.words.join(" ")), 250);
      win(2300);
    }
  };

  /* ---------- 2 숨 크게 · 3 네 목소리로: 꾹 누르기 ---------- */
  const shout = () => {
    if (s !== 2 || out) return;
    setOut("fly");
    playSfx("toot");
    later(() => speakAs(talk.who, `${talk.words.join(" ")}!`), 500);
    later(() => {
      setOut("land");
      playSfx("boing");
    }, 2100);
    later(() => speakAs(talk.reply.who, talk.reply.text), 2700);
    later(() => win(1700), 5000);
  };
  const cheer = () => {
    if (s !== 3 || heard) return;
    setHeard(true);
    playSfx("yay");
    win(2200);
  };
  const breath = useHold({ on: s === 2 && !out, full: 1.3, enough: 0.45, onLetGo: shout, sound: "gulp" });
  const voice = useHold({ on: s === 3 && !heard, full: 1.8, enough: 0.5, onLetGo: cheer, sound: "tick" });

  const help = () => {
    if (s === 0) {
      rubbed.current = RUB - 1;
      tickle(2);
    } else if (s === 1) {
      setGot(letters.length);
      speakAs(talk.who, talk.words.join(" "));
      win(2300);
    } else if (s === 2) shout();
    else cheer();
  };

  /** 배가 부푼 만큼(1이면 빵빵): 말이 나올수록 홀쭉해지고 내려온다 */
  const fat = s === 0 ? 1 : s === 1 ? 1 - (got / letters.length) * 0.45 : s === 2 && !out ? 0.5 + breath.v * 0.75 : 0;
  const floatY = s === 0 ? 0 : s === 1 ? (got / letters.length) * 14 : 10;
  const mood: PetMood = s === 0 ? (rub > 0.6 ? "cheer" : rub > 0 ? "surprised" : "worried") : s === 1 ? "happy" : out === "fly" ? "surprised" : out || s === 3 ? "cheer" : "proud";
  const answer = s === 1 && got < letters.length ? three.indexOf(letters[got]) : -1;
  const big = talk.words.join(" ");

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-sky-200 to-violet-100">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="말을 삼켜서 떠오른 친구">
        {[[40, 60, 1], [330, 40, 1.2], [350, 190, 0.8], [24, 226, 0.9]].map(([x, y, k], i) => (
          <Bob key={i} x={8} dur={5 + i}>
            <path transform={`translate(${x} ${y}) scale(${k})`} d="M-34 12a15 15 0 0 1 4-29 21 21 0 0 1 39-5 17 17 0 0 1 26 17 10 10 0 0 1-2 17Z" fill="#fff" opacity={0.75} />
          </Bob>
        ))}

        {/* 말을 삼킨 친구 */}
        {s < 3 && (
          <motion.g
            style={origin(200, 170)}
            animate={
              out === "fly"
                ? reduce ? { y: 40 } : { x: [0, 110, -120, 100, -80, 40, 0], y: [0, -90, -40, 30, -70, 20, 30], rotate: [0, 160, 330, 520, 640, 700, 720] }
                : { x: 0, y: out === "land" ? 40 : floatY, rotate: out === "land" ? 720 : 0 }
            }
            transition={out === "fly" ? { duration: 2, ease: "easeInOut" } : { type: "spring", stiffness: 160, damping: 13 }}
          >
            <Bob y={out ? 0 : -9} rotate={out ? 0 : 2.5} dur={2.4} origin={[200, 170]}>
              <motion.g style={origin(200, 190)} animate={{ scaleX: 1 + fat * 0.5, scaleY: 1 + fat * 0.26 }} transition={{ type: "spring", stiffness: 260, damping: 12 }}>
                {talk.who === "pet" ? <MyPet x={105} y={62} size={190} mood={mood} /> : <Cast id={talk.who} x={105} y={62} size={190} mood={mood} />}
              </motion.g>
              {s === 0 && letters.map((c, i) => (rub > (i + 1) / (letters.length + 1) ? <Mini key={i} c={c} i={i} n={letters.length} /> : null))}
            </Bob>
          </motion.g>
        )}
        {s === 0 && !flow.toast && <Bubble x={200} y={66} text={talk.think[rub === 0 ? 0 : Math.min(2, Math.floor(rub * 3))]} size={20} />}
        {s === 0 && (
          <g>
            <rect x={60} y={430} width={280} height={22} rx={11} fill="#fff" />
            <rect x={63} y={433} width={Math.max(16, 274 * rub)} height={16} rx={8} fill="#FF8FA3" />
            <text x={200} y={420} fontSize={34} textAnchor="middle" aria-hidden>
              🫳
            </text>
            <Pad drag={rubDrag} label="배 문지르기" />
          </g>
        )}

        {/* 모인 말 */}
        {((s === 1 && got < letters.length) || (s === 2 && !out)) && <Slots words={talk.words} got={s === 2 ? letters.length : got} />}
        {s === 1 && (
          <g>
            {three.map((c, i) => (
              <Balloon key={`${got}-${c}`} at={SPOTS[i]} c={c} color={COLORS[(got + i * 2) % COLORS.length]} bump={oops?.at === i ? oops.n : 0} glow={i === answer && (oops?.n ?? 0) >= 2} onTap={() => tapBalloon(i)} />
            ))}
            {oops && !flow.toast && <Bubble key={oops.n} x={SPOTS[oops.at][0]} y={SPOTS[oops.at][1] - 58} text={LATER[oops.n % LATER.length]} size={18} />}
          </g>
        )}

        {/* 숨 크게 */}
        {s === 2 && !out && <HoldButton hold={breath} emoji="🫁" label={breath.v >= 1 ? "이제 손을 떼 봐!" : breath.v > 0 ? "더 크게, 더 크게!" : "꾹 누르고 있기"} color="#4DABF7" />}
        {s === 2 && out === "fly" && <Splat x={200} y={230} items={["💨", "🎵", "💨", "✨", "💨"]} r={130} size={34} />}
        {((s === 2 && out) || (s === 1 && got >= letters.length)) && (
          <Pop at={[200, 330]}>
            <rect x={20} y={296} width={360} height={64} rx={30} fill="#FFE066" stroke="#FAB005" strokeWidth={4} />
            <T x={200} y={338} size={29} fill="#5C3D00">
              {big}!
            </T>
          </Pop>
        )}
        {s === 2 && out === "land" && (
          <g>
            <Cast id={talk.reply.who} x={0} y={362} size={104} mood="cheer" />
            <Pop at={[250, 410]} delay={0.5}>
              <path d="M112 404L88 412L112 422Z" fill="#fff" />
              <rect x={106} y={376} width={286} height={72} rx={24} fill="#fff" />
              {wrap(talk.reply.text).map((l, i, a) => (
                <T key={i} x={249} y={(a.length > 1 ? 406 : 419) + i * 27} size={19}>
                  {l}
                </T>
              ))}
            </Pop>
          </g>
        )}

        {/* 네 목소리로 */}
        {s === 3 && (
          <g>
            {[0, 1, 2, 3].map((i) =>
              voice.v > i / 4 || heard ? (
                <motion.path key={i} d={`M${244 + i * 34} ${196 - i * 24}Q${274 + i * 40} 232 ${244 + i * 34} ${268 + i * 24}`} fill="none" stroke={COLORS[i + 1]} strokeWidth={12} strokeLinecap="round" initial={{ opacity: 0.2 }} animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.12 }} />
              ) : null,
            )}
            <MyPet x={14} y={156} size={146} mood={heard ? "love" : voice.v > 0 ? "cheer" : "happy"} />
            <motion.text x={196} y={262} fontSize={72} textAnchor="middle" style={origin(196, 232)} animate={{ scale: 1 + voice.v * 0.35, rotate: voice.v > 0 ? [-4, 4, -4] : 0 }} transition={{ duration: 0.3 }} aria-hidden>
              📣
            </motion.text>
            <rect x={20} y={76} width={360} height={74} rx={34} fill="#FFE066" stroke="#FAB005" strokeWidth={4} />
            <T x={200} y={124} size={33} fill="#5C3D00">
              {big}!
            </T>
            {heard ? (
              <g>
                <Bob y={-14} dur={0.6}>
                  <Cast id={talk.who === "pet" ? "popo" : talk.who} x={40} y={350} size={104} mood="cheer" />
                  <Cast id="kongi" x={148} y={344} size={104} mood="cheer" />
                  <Cast id="sagak" x={256} y={350} size={104} mood="cheer" />
                </Bob>
                <Splat x={200} y={330} items={["🎉", "💛", "👏", "🎵", "💛", "👏"]} r={150} size={30} />
              </g>
            ) : (
              <HoldButton hold={voice} emoji="🗣️" label={voice.v > 0.5 ? "들린다, 들려!" : "꾹 누르고 말하기"} color="#F06595" />
            )}
          </g>
        )}

        {s === 0 && rub === 0 && <SvgHint from={[150, 180]} to={[250, 180]} resetKey="rub" delay={2.5} />}
        {answer >= 0 && <SvgHint from={SPOTS[answer]} resetKey={`${got}-${oops?.n ?? 0}`} delay={5} />}
      </svg>
    </LifeShell>
  );
}

/** 열여섯 글자가 넘으면 가운데 띄어쓰기에서 두 줄로 */
function wrap(t: string): string[] {
  if (t.length <= 15) return [t];
  const mid = t.length / 2;
  const cut = [...t].reduce((b, c, i) => (c === " " && Math.abs(i - mid) < Math.abs(b - mid) ? i : b), 0);
  return cut ? [t.slice(0, cut), t.slice(cut + 1)] : [t];
}

type Hold = { v: number; down: () => void; up: () => void; tap: () => void };
/** 꾹 누르기: 누르는 동안 v가 0→1. 짧게 여러 번 눌러도 쌓여서 똑같이 된다 */
function useHold({ on, full, enough, onLetGo, sound }: { on: boolean; full: number; enough: number; onLetGo: () => void; sound: "gulp" | "tick" }): Hold {
  const [v, setV] = useState(0);
  const val = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  const add = (d: number) => {
    val.current = Math.min(1, val.current + d);
    setV(val.current);
  };
  return {
    v,
    down: () => {
      if (!on || timer.current) return;
      let n = 0;
      add(0.14);
      timer.current = setInterval(() => {
        add(0.05 / full);
        if (n++ % 6 === 0 && val.current < 1) playSfx(sound, Math.floor(val.current * 7));
      }, 50);
    },
    up: () => {
      if (!timer.current) return;
      stop();
      if (on && val.current >= enough) onLetGo();
    },
    tap: () => {
      if (!on) return;
      add(0.25);
      playSfx(sound);
      if (val.current >= enough) onLetGo();
    },
  };
}

function HoldButton({ hold, emoji, label, color }: { hold: Hold; emoji: string; label: string; color: string }) {
  return (
    <g
      role="button"
      aria-label={label}
      tabIndex={0}
      style={{ cursor: "pointer", touchAction: "none", outline: "none" }}
      className="focus-visible:[&>circle]:stroke-amber-400"
      onPointerDown={(e) => {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* 이미 놓은 손가락 */
        }
        hold.down();
      }}
      onPointerUp={hold.up}
      onPointerCancel={hold.up}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") hold.tap();
      }}
    >
      <circle cx={200} cy={386} r={74} fill="#fff" />
      <circle cx={200} cy={386} r={64} fill={color} opacity={0.25} />
      <circle cx={200} cy={386} r={10 + 54 * hold.v} fill={color} />
      <circle cx={200} cy={386} r={69} fill="none" stroke={color} strokeWidth={9} strokeDasharray={`${434 * hold.v} 434`} strokeLinecap="round" transform="rotate(-90 200 386)" />
      <text x={200} y={404} fontSize={52} textAnchor="middle" pointerEvents="none">
        {emoji}
      </text>
      <rect x={86} y={278} width={228} height={38} rx={19} fill="#fff" />
      <T x={200} y={305} size={21} fill="#343A40">
        {label}
      </T>
    </g>
  );
}

/** 간질일 때 배에서 나오는 작은 글자 풍선 */
function Mini({ c, i, n }: { c: string; i: number; n: number }) {
  const a = Math.PI * (1.06 + (i / Math.max(1, n - 1)) * 0.88) + (i % 2 ? 0.06 : -0.06);
  const x = 200 + Math.cos(a) * 158;
  const y = 250 + Math.sin(a) * (i % 2 ? 92 : 124) + 60;
  return (
    <motion.g initial={{ x: 200, y: 210, scale: 0.1 }} animate={{ x, y, scale: 1 }} transition={{ type: "spring", stiffness: 140, damping: 11 }}>
      <circle r={22} fill={COLORS[i % COLORS.length]} stroke="#fff" strokeWidth={4} />
      <T x={0} y={9} size={25} fill="#3B2A4A">
        {c}
      </T>
    </motion.g>
  );
}

function Balloon({ at, c, color, bump, glow, onTap }: { at: [number, number]; c: string; color: string; bump: number; glow: boolean; onTap: () => void }) {
  return (
    <g role="button" aria-label={`글자 풍선 ${c}`} onClick={onTap} style={{ cursor: "pointer" }}>
      <Pop at={at}>
        <Bob y={-10} x={at[0] < 200 ? 5 : -5} dur={2 + at[0] / 400}>
          <motion.g key={bump} style={origin(at[0], at[1])} animate={bump ? { scale: [1, 1.25, 0.85, 1.08, 1], rotate: [0, -14, 12, -5, 0] } : { scale: glow ? [1, 1.12, 1] : 1 }} transition={bump ? { duration: 0.6 } : { repeat: glow ? Infinity : 0, duration: 0.9 }}>
            <path d={`M${at[0]} ${at[1] + 52}q-10 20 4 40`} stroke="#868E96" strokeWidth={3} fill="none" />
            <path d={`M${at[0] - 9} ${at[1] + 58}h18l-9 -12Z`} fill={color} />
            <ellipse cx={at[0]} cy={at[1]} rx={47} ry={52} fill={color} stroke={glow ? "#FAB005" : "#fff"} strokeWidth={glow ? 8 : 5} />
            <ellipse cx={at[0] - 17} cy={at[1] - 24} rx={10} ry={14} fill="#fff" opacity={0.6} transform={`rotate(30 ${at[0] - 17} ${at[1] - 24})`} />
            <T x={at[0]} y={at[1] + 18} size={52} fill="#3B2A4A">
              {c}
            </T>
          </motion.g>
        </Bob>
      </Pop>
    </g>
  );
}

/** 위쪽 말풍선: 어절마다 띄어서 글자 칸 */
function Slots({ words, got }: { words: string[]; got: number }) {
  const n = words.join("").length;
  const w = Math.min(42, 360 / (n + (words.length - 1) * 0.45));
  const wide = w * (n + (words.length - 1) * 0.45);
  const cells = words.flatMap((word, k) => [...word].map((c) => ({ c, k })));
  return (
    <g pointerEvents="none">
      <rect x={200 - wide / 2 - 12} y={8} width={wide + 24} height={58} rx={26} fill="#fff" stroke="#FAB005" strokeWidth={4} />
      {cells.map(({ c, k }, i) => {
        const x = 200 - wide / 2 + w * (i + k * 0.45) + w / 2;
        return i < got ? (
          <Pop key={i} at={[x, 37]}>
            <T x={x} y={48} size={Math.min(32, w * 0.86)} fill="#C2410C">
              {c}
            </T>
          </Pop>
        ) : (
          <circle key={i} cx={x} cy={37} r={i === got ? 9 : 6} fill={i === got ? "#FAB005" : "#DEE2E6"} />
        );
      })}
    </g>
  );
}
