"use client";

import { animate, motion, useMotionValue, type MotionValue } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { HoldButton, SvgHint, useSvgDrag } from "../kit";
import Pet, { type PetMood } from "@/components/game/Pet";
import { usePetLook } from "@/components/game/usePetLook";
import { CHARACTERS } from "@/lib/cast";
import { LIFE_BY_ID } from "@/lib/life";
import { PALETTES, stageFromXp, type Stage } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak } from "@/lib/tts";

const game = LIFE_BY_ID.get("crosswalk")!;

/** 내 펫: 크기·노란 발자국 위에 섰을 때의 자리 */
const SIZE = 104;
const K = SIZE / 240;
const FEET_Y = 410;
const OX = 200 - SIZE / 2;
const OY = FEET_Y - 214 * K;
/** 건너는 거리(아래 인도 → 위 인도) */
const CROSS_DY = 292;
/** 걷기 시작·끝 위치(발자국 기준) */
const WALK_FROM = -260;
const WALK_TO = 130;
const WALK_SPEED = 55;

/**
 * 횡단보도 건너기(서다·보다·손 들기·걷기).
 * 0 노란 발자국에서 멈춤 → 1 신호 보기(빨간불이면 기다리기) → 2 왼쪽 보기 → 3 오른쪽 보기 → 4 손 들기 → 5 꾹 눌러 걸어서 건너기
 * 차가 사람 쪽으로 다가오거나 빵빵하는 장면은 없다. 차는 처음부터 정지선 앞에 멈춰 있다.
 */
export default function CrosswalkGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const advanced = useRef<Set<number>>(new Set());
  const lastStep = useRef(0);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pet = useAppStore((st) => st.pet);
  const xp = useAppStore((st) => st.xp);
  const petLook = usePetLook();
  const pal = PALETTES[pet?.color ?? "peach"];

  const px = useMotionValue(WALK_FROM);
  const [stopped, setStopped] = useState(false);
  const [light, setLight] = useState<"red" | "green">("red");
  const [waiting, setWaiting] = useState(false);
  const [look, setLook] = useState({ step: -1, v: 0 });
  const [raise, setRaise] = useState({ step: -1, v: 0 });
  const [cross, setCross] = useState(0);
  const [arrived, setArrived] = useState(false);

  const lookV = look.step === s ? look.v : 0;
  const raiseV = s === 4 ? (raise.step === 4 ? raise.v : 0) : s >= 5 ? 1 : 0;
  const seenLeft = s === 3 || s === 4 || (s === 2 && lookV <= -1);
  const seenRight = s === 4 || (s === 3 && lookV >= 1);

  /** 같은 단계는 한 번만 넘어간다(기다리기 타이머·도와주기가 겹쳐도) */
  function finishStep(st: number, delay?: number) {
    if (advanced.current.has(st)) return;
    advanced.current.add(st);
    flow.next(delay);
  }
  function later(fn: () => void, ms: number) {
    timers.current.push(setTimeout(fn, ms));
  }

  /* 0. 멈춰! */
  function stop() {
    if (s !== 0 || stopped) return;
    setStopped(true);
    const at = px.get();
    if (at > 6) {
      playSfx("boing");
      speak("앗, 조금 지나갔네. 뒤로 살금살금, 노란 발자국 위에 서자.");
      animate(px, 0, { duration: 1.1, ease: "easeInOut", onComplete: () => finishStep(0) });
    } else {
      playSfx("ding");
      animate(px, 0, { duration: Math.max(0.35, -at / WALK_SPEED), ease: "easeOut", onComplete: () => finishStep(0) });
    }
  }

  /* 1. 신호 보기 */
  function answer(c: "red" | "green") {
    if (s !== 1 || waiting || light === "green") return;
    setWaiting(true);
    playSfx(c === "red" ? "ding" : "pop");
    speak(c === "red" ? "맞아, 빨간불이야. 초록불이 될 때까지 같이 기다리자." : "잠깐, 빨간불이네. 같이 기다리자.");
    later(() => {
      setLight("green");
      setWaiting(false);
      playSfx("ding");
      speak("초록불이 켜졌어!");
      finishStep(1, 1500);
    }, 4200);
  }

  /* 2·3. 고개 돌리기 */
  const lookDrag = useSvgDrag(svg, {
    disabled: (s !== 2 && s !== 3) || Math.abs(lookV) >= 1,
    // 톡 한 번이면 그쪽으로 고개를 돌린다
    tap: { dx: s === 2 ? -60 : 60, dy: 0 },
    onMove: ({ dx }) => {
      const v = s === 2 ? Math.max(-1, Math.min(0, dx / 60)) : Math.max(0, Math.min(1, dx / 60));
      setLook({ step: s, v });
    },
    onEnd: ({ dx }) => {
      const v = dx / 60;
      if ((s === 2 && v <= -0.65) || (s === 3 && v >= 0.65)) {
        setLook({ step: s, v: s === 2 ? -1 : 1 });
        playSfx("ding");
        finishStep(s);
      } else {
        setLook({ step: s, v: 0 });
        if ((s === 2 && v >= 0.65) || (s === 3 && v <= -0.65)) flow.miss(s === 2 ? "먼저 왼쪽을 봐야 해. 왼쪽으로 고개를 돌려 볼까?" : "이번에는 오른쪽을 볼 차례야.");
      }
    },
  });

  /* 4. 손 들기 */
  const armDrag = useSvgDrag(svg, {
    disabled: s !== 4 || raiseV >= 1,
    tap: { dx: 0, dy: -80 },
    onMove: ({ dy }) => setRaise({ step: 4, v: Math.max(0, Math.min(1, -dy / 80)) }),
    onEnd: ({ dy }) => {
      if (-dy / 80 > 0.65) {
        setRaise({ step: 4, v: 1 });
        playSfx("jump");
        finishStep(4);
      } else {
        setRaise({ step: 4, v: 0 });
      }
    },
  });

  /* 5. 건너기 */
  function arrive() {
    if (arrived) return;
    setCross(1);
    setArrived(true);
    playSfx("sparkle");
    speak("잘 건넜어요! 천천히 걸어서 정말 멋져요.");
    finishStep(5, 1800);
  }

  const help = () => {
    if (s === 0) stop();
    else if (s === 1) {
      setLight("green");
      setWaiting(false);
      finishStep(1);
    } else if (s === 2 || s === 3) {
      setLook({ step: s, v: s === 2 ? -1 : 1 });
      finishStep(s);
    } else if (s === 4) {
      setRaise({ step: 4, v: 1 });
      finishStep(4);
    } else if (s === 5) arrive();
  };

  const mood: PetMood = s === 0 ? (stopped ? "happy" : "idle") : s === 1 ? "happy" : s === 2 || s === 3 ? "curious" : raiseV >= 1 ? (arrived ? "cheer" : "proud") : "happy";
  const bob = s === 5 && !arrived ? -Math.abs(Math.sin(cross * 40)) * 5 : 0;
  const headX = 200;
  const headY = OY + 130 * K;

  const hint = useMemo((): { from: [number, number]; to?: [number, number] } | null => {
    if (s === 2) return { from: [headX + 10, headY], to: [headX - 70, headY] };
    if (s === 3) return { from: [headX - 10, headY], to: [headX + 70, headY] };
    if (s === 4) return { from: [OX + 210 * K, OY + 182 * K], to: [OX + 214 * K, OY + 4 * K - 20] };
    return null;
  }, [s, headY]);

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-lime-50 to-sky-100">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="학교 앞 횡단보도">
        <WalkIn px={px} active={s === 0 && !stopped} />

        {/* 건너편 인도 */}
        <rect x={0} y={0} width={400} height={130} fill="#FFF4E0" />
        <rect x={0} y={122} width={400} height={8} fill="#E9D8BE" />
        <g transform="translate(14 30)">
          <circle cx={22} cy={22} r={24} fill="#B2F2BB" />
          <circle cx={40} cy={34} r={18} fill="#8CE99A" />
          <rect x={26} y={44} width={8} height={44} rx={3} fill="#C9935A" />
        </g>
        <rect x={160} y={14} width={78} height={30} rx={10} fill="#fff" stroke="#FFC078" strokeWidth={3} />
        <text x={199} y={35} textAnchor="middle" fontSize={16} fill="#E8590C" fontFamily="var(--font-display)">
          학교 🏫
        </text>

        {/* 신호등(보행자) */}
        <rect x={101} y={60} width={8} height={66} rx={3} fill="#868E96" />
        <rect x={78} y={4} width={54} height={92} rx={12} fill="#495057" />
        <circle cx={105} cy={28} r={18} fill={light === "red" ? "#FF8787" : "#5C5F66"} />
        <text x={105} y={36} textAnchor="middle" fontSize={20} opacity={light === "red" ? 1 : 0.35}>
          🧍
        </text>
        <circle cx={105} cy={72} r={18} fill={light === "green" ? "#69DB7C" : "#5C5F66"} />
        <text x={105} y={80} textAnchor="middle" fontSize={20} opacity={light === "green" ? 1 : 0.35}>
          🚶
        </text>
        {s === 1 && (
          <motion.circle cx={105} cy={50} r={44} fill="none" stroke="#FFD43B" strokeWidth={5} animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 1.4, repeat: Infinity }} />
        )}

        {/* 누리 할아버지 */}
        <g transform="translate(288 16)" pointerEvents="none">
          <Pet color={CHARACTERS.nuri.color} species={CHARACTERS.nuri.species} stage={3} look={CHARACTERS.nuri.look} size={96} mood={arrived ? "cheer" : "happy"} />
        </g>
        <g transform="translate(372 30)">
          <rect x={0} y={0} width={4} height={60} fill="#868E96" />
          <rect x={4} y={0} width={22} height={16} rx={3} fill="#FFD43B" />
        </g>

        {/* 찻길 */}
        <rect x={0} y={130} width={400} height={208} fill="#C5CDD8" />
        <line x1={0} y1={234} x2={140} y2={234} stroke="#FFE066" strokeWidth={4} strokeDasharray="18 12" />
        <line x1={260} y1={234} x2={400} y2={234} stroke="#FFE066" strokeWidth={4} strokeDasharray="18 12" />
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={150} y={140 + i * 24} width={100} height={13} rx={3} fill="#fff" />
        ))}
        <line x1={138} y1={238} x2={138} y2={336} stroke="#fff" strokeWidth={5} />
        <line x1={262} y1={132} x2={262} y2={230} stroke="#fff" strokeWidth={5} />

        {/* 멈춰 있는 차(운전하는 분이 웃고 있어요) */}
        <Car x={22} y={258} dir={1} body="#A5D8FF" dark="#4DABF7" seen={seenLeft} focus={s === 2} />
        <Car x={270} y={154} dir={-1} body="#FFD8A8" dark="#FFA94D" seen={seenRight} focus={s === 3} />

        {/* 가까운 인도 */}
        <rect x={0} y={338} width={400} height={132} fill="#FFF8EC" />
        <rect x={0} y={338} width={400} height={8} fill="#E9D8BE" />
        <g>
          <rect x={158} y={398} width={84} height={46} rx={14} fill="#FFF3BF" />
          {[
            [184, 422, -8],
            [216, 422, 8],
          ].map(([x, y, r], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
              <ellipse cx={0} cy={4} rx={10} ry={14} fill="#FFD43B" />
              {[-7, -2, 3, 8].map((tx) => (
                <circle key={tx} cx={tx} cy={-14} r={3} fill="#FFD43B" />
              ))}
            </g>
          ))}
          {s === 0 && (
            <motion.rect x={152} y={392} width={96} height={58} rx={18} fill="none" stroke="#FAB005" strokeWidth={4} animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 1.2, repeat: Infinity }} />
          )}
        </g>

        {/* 시선 */}
        {(s === 2 || s === 3) && Math.abs(lookV) > 0.3 && (
          <line x1={headX} y1={headY} x2={lookV < 0 ? 90 : 320} y2={lookV < 0 ? 280 : 180} stroke="#845EF7" strokeWidth={3} strokeDasharray="6 8" opacity={Math.abs(lookV)} />
        )}

        {/* 기다리는 동안 나비 */}
        {waiting && (
          <g transform="translate(240 330)" pointerEvents="none">
            <motion.text x={0} y={0} fontSize={28} animate={{ x: [0, 30, -20, 10, 0], y: [0, -24, -40, -14, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}>
              🦋
            </motion.text>
          </g>
        )}

        {/* 내 펫 */}
        <motion.g style={{ x: px }}>
          <g transform={`translate(0 ${-CROSS_DY * cross + bob})`}>
            <g transform={`rotate(${lookV * 8} 200 ${FEET_Y})`} pointerEvents="none">
              <g transform={`translate(${OX} ${OY})`}>
                <Pet color={pet?.color ?? "peach"} species={pet?.species ?? "mochi"} stage={Math.max(1, stageFromXp(xp)) as Stage} look={petLook} size={SIZE} mood={mood} gaze={{ x: lookV, y: 0 }} animate={raiseV <= 0} />
              </g>
            </g>
            {s >= 4 && <Arm v={raiseV} color={pal.base} dark={pal.dark} />}
            {s === 4 && raiseV < 1 && <ArmHandle v={raiseV} drag={armDrag} />}
            {(s === 2 || s === 3) && Math.abs(lookV) < 1 && (
              <g {...lookDrag}>
                <circle cx={headX} cy={headY} r={58} fill="transparent" />
                <g transform={`translate(${headX + (s === 2 ? -56 : 56)} ${headY - 34})`} pointerEvents="none">
                  <motion.text x={0} y={0} textAnchor="middle" fontSize={30} animate={{ x: s === 2 ? [0, -12, 0] : [0, 12, 0] }} transition={{ duration: 1, repeat: Infinity }}>
                    {s === 2 ? "⬅️" : "➡️"}
                  </motion.text>
                </g>
                <text x={headX} y={headY - 52} textAnchor="middle" fontSize={22} pointerEvents="none">
                  👀
                </text>
              </g>
            )}
          </g>
        </motion.g>

        {s === 5 && !arrived && (
          <Bubble x={250} y={118} w={140} lines={["천천히 오렴~"]} tail={[330, 100]} />
        )}
        {arrived && <Bubble x={236} y={118} w={156} lines={["잘 건넜어요!"]} tail={[330, 100]} />}

        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}`} delay={5} />}
      </svg>

      {s === 0 && !stopped && (
        <div className="absolute inset-x-4 bottom-2 z-30">
          <button
            type="button"
            onClick={stop}
            className="chunky btn-shine font-display min-h-20 w-full rounded-3xl bg-gradient-to-b from-amber-300 to-orange-400 text-3xl text-white [--chunky:#d9771c]"
          >
            멈춰! ✋
          </button>
        </div>
      )}
      {s === 1 && !waiting && light === "red" && (
        <div className="absolute inset-x-4 bottom-2 z-30 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => answer("red")} className="chunky font-display min-h-16 rounded-3xl bg-white text-2xl text-slate-700 [--chunky:#e2e8f0]">
            🔴 빨간불
          </button>
          <button type="button" onClick={() => answer("green")} className="chunky font-display min-h-16 rounded-3xl bg-white text-2xl text-slate-700 [--chunky:#e2e8f0]">
            🟢 초록불
          </button>
        </div>
      )}
      {s === 1 && waiting && (
        <div className="pointer-events-none absolute inset-x-4 bottom-3 z-30 flex justify-center">
          <p className="font-display rounded-full bg-white/90 px-5 py-2 text-xl text-slate-600 shadow">🦋 같이 기다리는 중…</p>
        </div>
      )}
      {s === 5 && !arrived && (
        <div className="absolute inset-x-4 bottom-2 z-30">
          <HoldButton
            seconds={4.5}
            label="꾹 누르면 걸어가요"
            onProgress={(t) => {
              setCross(t);
              const n = Math.floor(t * 9);
              if (n > lastStep.current) {
                lastStep.current = n;
                playSfx("tick");
              }
            }}
            onDone={arrive}
            className="w-full"
          >
            꾹 누르면 걸어가요 🚶
          </HoldButton>
        </div>
      )}
    </LifeShell>
  );
}

/** 화면에 나오면 펫이 발자국 쪽으로 천천히 걸어온다 */
function WalkIn({ px, active }: { px: MotionValue<number>; active: boolean }) {
  useEffect(() => {
    if (!active) return;
    const c = animate(px, WALK_TO, { duration: Math.max(0.5, (WALK_TO - px.get()) / WALK_SPEED), ease: "linear" });
    return () => c.stop();
  }, [px, active]);
  return null;
}

/** 들어 올리는 팔(어깨 → 손) */
function Arm({ v, color, dark }: { v: number; color: string; dark: string }) {
  const sx = OX + 190 * K;
  const sy = OY + 140 * K;
  const hx = OX + (205 + 9 * v) * K;
  const hy = OY + (182 - 178 * v) * K;
  return (
    <g pointerEvents="none">
      <line x1={sx} y1={sy} x2={hx} y2={hy} stroke={dark} strokeOpacity={0.5} strokeWidth={24 * K + 4} strokeLinecap="round" />
      <line x1={sx} y1={sy} x2={hx} y2={hy} stroke={color} strokeWidth={24 * K} strokeLinecap="round" />
      <circle cx={hx} cy={hy} r={15 * K} fill={color} stroke={dark} strokeOpacity={0.6} strokeWidth={2} />
      {v >= 1 && (
        <text x={hx + 14} y={hy - 6} fontSize={22}>
          ✋
        </text>
      )}
    </g>
  );
}

function ArmHandle({ v, drag }: { v: number; drag: ReturnType<typeof useSvgDrag> }) {
  const hx = OX + (205 + 9 * v) * K;
  const hy = OY + (182 - 178 * v) * K;
  return (
    <g {...drag}>
      <circle cx={hx} cy={hy} r={42} fill="transparent" />
      <motion.circle cx={hx + 26} cy={hy - 4} r={20} fill="#fff" stroke="#FFD43B" strokeWidth={4} animate={{ opacity: [0.6, 1, 0.6] }} transition={{ duration: 1.2, repeat: Infinity }} pointerEvents="none" />
      <text x={hx + 26} y={hy + 4} textAnchor="middle" fontSize={20} pointerEvents="none">
        ✋
      </text>
      <g transform={`translate(${hx + 26} ${hy - 36})`} pointerEvents="none">
        <motion.text x={0} y={0} textAnchor="middle" fontSize={24} animate={{ y: [0, -10, 0] }} transition={{ duration: 1, repeat: Infinity }}>
          ⬆️
        </motion.text>
      </g>
    </g>
  );
}

/** 정지선 앞에 멈춰 있는 차. 운전하는 분은 웃고, 보면 손을 흔들어 준다 */
function Car({ x, y, dir, body, dark, seen, focus }: { x: number; y: number; dir: 1 | -1; body: string; dark: string; seen: boolean; focus: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      {focus && !seen && <motion.rect x={-8} y={-10} width={124} height={76} rx={20} fill="#FFF3BF" animate={{ opacity: [0.2, 0.8, 0.2] }} transition={{ duration: 1.2, repeat: Infinity }} />}
      <g transform={dir === 1 ? undefined : "translate(108 0) scale(-1 1)"}>
        <rect x={0} y={22} width={108} height={30} rx={13} fill={body} stroke={dark} strokeWidth={3} />
        <path d="M22 24 Q30 2 54 2 L66 2 Q80 2 88 24Z" fill={body} stroke={dark} strokeWidth={3} strokeLinejoin="round" />
        <path d="M58 6 L66 6 Q76 6 82 22 L58 22Z" fill="#E7F5FF" />
        <path d="M30 22 Q36 6 52 6 L52 22Z" fill="#E7F5FF" />
        <circle cx={66} cy={15} r={7} fill="#FFE0CC" />
        <circle cx={104} cy={34} r={4} fill="#FFF3BF" stroke={dark} strokeWidth={1.5} />
        <circle cx={26} cy={54} r={10} fill="#495057" />
        <circle cx={26} cy={54} r={4} fill="#ADB5BD" />
        <circle cx={84} cy={54} r={10} fill="#495057" />
        <circle cx={84} cy={54} r={4} fill="#ADB5BD" />
      </g>
      {/* 운전하는 분 얼굴(뒤집지 않고 그린다) */}
      <g transform={`translate(${dir === 1 ? 66 : 42} 15)`}>
        <circle cx={-2.5} cy={-1.5} r={1.2} fill="#343A40" />
        <circle cx={2.5} cy={-1.5} r={1.2} fill="#343A40" />
        <path d="M-3 2 Q0 5 3 2" stroke="#343A40" strokeWidth={1.4} fill="none" strokeLinecap="round" />
      </g>
      {seen && (
        <motion.g initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} style={{ originX: "54px", originY: "-14px" }}>
          <rect x={10} y={-34} width={88} height={26} rx={13} fill="#fff" stroke="#51CF66" strokeWidth={3} />
          <text x={54} y={-16} textAnchor="middle" fontSize={14} fill="#2B8A3E" fontFamily="var(--font-display)">
            ✓ 멈췄어요
          </text>
          <text x={dir === 1 ? 78 : 30} y={6} fontSize={16} textAnchor="middle">
            👋
          </text>
        </motion.g>
      )}
    </g>
  );
}

function Bubble({ x, y, w, lines, tail }: { x: number; y: number; w: number; lines: string[]; tail: [number, number] }) {
  const h = lines.length * 24 + 14;
  const bx = Math.max(x + 18, Math.min(x + w - 18, tail[0]));
  const by = tail[1] < y ? y : y + h;
  return (
    <motion.g key={lines.join("/")} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} style={{ originX: `${x + w / 2}px`, originY: `${y + h / 2}px` }} pointerEvents="none">
      <path d={`M${bx - 10} ${by} L${tail[0]} ${tail[1]} L${bx + 10} ${by}Z`} fill="#fff" stroke="#74C0FC" strokeWidth={3} strokeLinejoin="round" />
      <rect x={x} y={y} width={w} height={h} rx={16} fill="#fff" stroke="#74C0FC" strokeWidth={3} />
      <path d={`M${bx - 8} ${by} L${bx + 8} ${by}`} stroke="#fff" strokeWidth={5} />
      {lines.map((l, i) => (
        <text key={i} x={x + w / 2} y={y + 28 + i * 24} textAnchor="middle" fontSize={18} fill="#1C7ED6" fontFamily="var(--font-display)">
          {l}
        </text>
      ))}
    </motion.g>
  );
}
