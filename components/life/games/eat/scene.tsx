"use client";

/** 먹기 손놀이에서 함께 쓰는 그림: 방, 내 펫(입 벌리기·볼 빵빵), 친구, 손, 숟가락, 말풍선 */
import { motion, useReducedMotion } from "motion/react";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import Pet, { INK, type PetMood } from "@/components/game/Pet";
import { useMouth } from "@/components/game/useMouth";
import { usePetLook } from "@/components/game/usePetLook";
import { CHARACTERS, type CastId } from "@/lib/cast";
import { PALETTES, stageFromXp } from "@/lib/pet";
import { useAppStore } from "@/lib/store";
import { playSfx } from "@/lib/sfx";
import { useSvgDrag, type SvgDragInfo } from "../../kit";
import type { Pt } from "./hands";

/* ---------------- 방 ---------------- */

const ROOMS = {
  lunch: { wall: "#FFF4DC", stripe: "#FFE9BF", table: "#F2C48D", edge: "#D99C5B", bg: "from-amber-50 to-orange-100" },
  pink: { wall: "#FFF0F4", stripe: "#FFE0EA", table: "#F7CFA8", edge: "#DDA36C", bg: "from-pink-50 to-orange-100" },
  sky: { wall: "#E9F6FF", stripe: "#D3ECFD", table: "#EFC899", edge: "#D19C62", bg: "from-sky-100 to-amber-50" },
  green: { wall: "#F0FAE6", stripe: "#DFF3CC", table: "#EBC594", edge: "#CB985E", bg: "from-lime-50 to-amber-50" },
} as const;
export type RoomKind = keyof typeof ROOMS;
export const roomBg = (k: RoomKind) => ROOMS[k].bg;

/** 벽·창문·식탁. 그림판 밖까지 넉넉히 그려서 길쭉한 화면에서도 끊기지 않는다 */
export function Room({ kind, tableY = 300, window: win = true, behind }: { kind: RoomKind; tableY?: number; window?: boolean; behind?: ReactNode }) {
  const c = ROOMS[kind];
  return (
    <g pointerEvents="none">
      <rect x={-400} y={-400} width={1200} height={1400} fill={c.wall} />
      {Array.from({ length: 15 }, (_, i) => (
        <rect key={i} x={-280 + i * 64} y={-400} width={32} height={1400} fill={c.stripe} opacity={0.6} />
      ))}
      {win && (
        <g transform="translate(24 26)">
          <rect width={104} height={86} rx={16} fill="#fff" />
          <rect x={8} y={8} width={88} height={70} rx={10} fill="#BFE6FF" />
          <circle cx={74} cy={28} r={11} fill="#FFE066" />
          <path d="M8 62 Q30 44 52 60 T96 56 V68 Q96 78 86 78 H18 Q8 78 8 68Z" fill="#A9E34B" />
          <path d="M52 8 V78 M8 43 H96" stroke="#fff" strokeWidth={5} />
        </g>
      )}
      {/* 식탁 뒤에 앉은 친구들 */}
      {behind}
      <rect x={-400} y={tableY} width={1200} height={1000} fill={c.table} />
      <rect x={-400} y={tableY} width={1200} height={12} fill={c.edge} />
      <path d={`M-20 ${tableY + 62} H150 M210 ${tableY + 92} H430 M30 ${tableY + 132} H250`} stroke={c.edge} strokeWidth={3} strokeLinecap="round" opacity={0.35} />
    </g>
  );
}

/* ---------------- 움직임 ---------------- */

type LoopTo = { x?: number[]; y?: number[]; rotate?: number[]; scale?: number[]; opacity?: number[] };
/** 되풀이되는 작은 움직임(움직임 줄이기를 켜면 가만히) */
export function Loop({ to, dur = 1.2, delay = 0, children }: { to: LoopTo; dur?: number; delay?: number; children: ReactNode }) {
  const reduce = useReducedMotion();
  if (reduce) return <g>{children}</g>;
  return (
    <motion.g animate={to} transition={{ duration: dur, delay, repeat: Infinity, ease: "easeInOut" }}>
      {children}
    </motion.g>
  );
}

/** (x, y)를 가운데로 두고 돌리기. ease가 있으면 살짝 넘어갔다 돌아온다 */
export function Rot({ deg, x = 0, y = 0, ms = 90, bouncy = false, children }: { deg: number; x?: number; y?: number; ms?: number; bouncy?: boolean; children: ReactNode }) {
  return <g style={{ transform: `rotate(${deg}deg)`, transformOrigin: `${x}px ${y}px`, transformBox: "view-box", transition: `transform ${bouncy ? 420 : ms}ms ${bouncy ? "cubic-bezier(.3,1.9,.5,1)" : "linear"}` }}>{children}</g>;
}

/** 나타날 때 통통 튀어나온다 */
export function PopIn({ x = 0, y = 0, delay = 0, from = 0.2, children }: { x?: number; y?: number; delay?: number; from?: number; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <g transform={`translate(${x} ${y})`}>
      <motion.g initial={reduce ? false : { scale: from, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 13, delay }}>
        {children}
      </motion.g>
    </g>
  );
}

/** 포물선으로 날아간다(콩·요구르트 방울) */
export function Fly({ from, to, peak = 80, dur = 0.8, spin = 360, onEnd, children }: { from: Pt; to: Pt; peak?: number; dur?: number; spin?: number; onEnd?: () => void; children: ReactNode }) {
  const top = Math.min(from[1], to[1]) - peak;
  return (
    <motion.g
      initial={{ x: from[0], y: from[1], rotate: 0 }}
      animate={{ x: [from[0], (from[0] + to[0]) / 2, to[0]], y: [from[1], top, to[1]], rotate: spin }}
      transition={{ duration: dur, x: { duration: dur, ease: "linear" }, y: { duration: dur, ease: ["easeOut", "easeIn"] } }}
      onAnimationComplete={onEnd}
    >
      {children}
    </motion.g>
  );
}

/** 떠오르며 사라지는 소리 글자(아삭! 쪼르르!) */
export function SoundWord({ k, x, y, text, color = "#E8590C", size = 30 }: { k: number | string; x: number; y: number; text: string; color?: string; size?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <motion.text
        key={k}
        initial={{ y: 8, opacity: 0, scale: 0.5 }}
        animate={{ y: -34, opacity: [0, 1, 1, 0], scale: 1.1 }}
        transition={{ duration: 1.1 }}
        textAnchor="middle"
        fontSize={size}
        fill={color}
        stroke="#fff"
        strokeWidth={6}
        paintOrder="stroke"
        fontFamily="var(--font-display)"
      >
        {text}
      </motion.text>
    </g>
  );
}

/** 말풍선(꼬리는 아래쪽 tail 자리로) */
export function Bubble({ x, y, text, tail = 0, tone = "#495057", size = 18 }: { x: number; y: number; text: string; tail?: number; tone?: string; size?: number }) {
  const w = [...text].reduce((n, ch) => n + (/[\s.,!?~…]/.test(ch) ? 0.42 : 0.96), 0) * size + 30;
  // 그림판 밖으로 나가지 않게
  const cx = Math.max(w / 2 + 6, Math.min(394 - w / 2, x));
  const t = Math.max(-w / 2 + 18, Math.min(w / 2 - 18, x + tail - cx));
  return (
    <PopIn x={cx} y={y} key={text}>
      <g pointerEvents="none">
        <path d={`M${t - 9} 15 L${t + (tail > 0 ? 8 : tail < 0 ? -8 : 0)} 34 L${t + 9} 15Z`} fill="#fff" stroke="#DEE2E6" strokeWidth={3} strokeLinejoin="round" />
        <rect x={-w / 2} y={-19} width={w} height={38} rx={19} fill="#fff" stroke="#DEE2E6" strokeWidth={3} />
        <rect x={t - 10} y={10} width={20} height={7} fill="#fff" />
        <text textAnchor="middle" y={size * 0.36} fontSize={size} fill={tone} fontFamily="var(--font-display)">
          {text}
        </text>
      </g>
    </PopIn>
  );
}

/* ---------------- 내 펫 ---------------- */

const BODY_ANIM: Partial<Record<PetMood, string>> = { cheer: "pet-jump", giggle: "pet-giggle", dizzy: "pet-sway", love: "pet-squish", yummy: "pet-squish" };
const BEAKS = ["chick", "penguin"];

/** 내 펫의 색(손·입 그림에 쓴다) */
export function useMyPaint() {
  const pet = useAppStore((s) => s.pet);
  return PALETTES[pet?.color ?? "peach"];
}

/**
 * 장면 속 내 펫. (x, y)는 "입"이 있을 자리.
 * open: 입 벌리기 0~1, puff: 볼 빵빵 0~1, red: 얼굴 빨개짐 0~1, chew: 우물우물
 */
export function EatPet({
  x,
  y,
  size = 170,
  mood = "idle",
  open = 0,
  puff = 0,
  red = 0,
  chew = false,
  gaze,
  beard = false,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  mood?: PetMood;
  open?: number;
  puff?: number;
  red?: number;
  chew?: boolean;
  gaze?: { x: number; y: number };
  beard?: boolean;
  /** 펫 그림 좌표(240×240)로 얼굴 위에 덧그릴 것 */
  children?: ReactNode;
}) {
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const look = usePetLook();
  const reduce = useReducedMotion();
  if (!pet) return null;
  const stage = stageFromXp(xp);
  const k = stage === 1 ? 0.8 : stage === 2 ? 0.9 : 1;
  const f = size / 240;
  const p = PALETTES[pet.color];
  const beak = BEAKS.includes(pet.species);
  // 입을 벌릴 때는 눈이 동그래진 얼굴로
  const face: PetMood = open > 0.12 ? (open > 0.7 ? "surprised" : mood === "surprised" ? mood : "idle") : mood;
  const mouthY = 214 + (158 - 214) * k;
  const cheekR = 9 + puff * 19;
  const chewing = chew && !reduce;
  return (
    <g transform={`translate(${x - 120 * f} ${y - mouthY * f})`} pointerEvents="none">
      <Pet color={pet.color} species={pet.species} stage={stage} look={look} size={size} mood={face} gaze={gaze} />
      <svg viewBox="0 0 240 240" width={size} height={size} className="overflow-visible">
        <g className={BODY_ANIM[face] ?? "pet-bob"} style={{ transformOrigin: "120px 214px" }}>
          <g transform={`translate(120 214) scale(${k}) translate(-120 -214)`}>
            {red > 0 && (
              <g opacity={0.35 + red * 0.55}>
                {[72, 168].map((cx) => (
                  <g key={cx}>
                    <ellipse cx={cx} cy={158} rx={26} ry={19} fill="#FF4D3D" opacity={0.45} />
                    <ellipse cx={cx} cy={158} rx={18} ry={12} fill="#FF3B2F" />
                  </g>
                ))}
              </g>
            )}
            {puff > 0.02 &&
              [72, 168].map((cx, i) => (
                <motion.g key={cx} animate={chewing ? { scale: i ? [1, 0.86, 1.1, 1] : [1.1, 1, 0.86, 1.1], y: i ? [0, -3, 2, 0] : [2, 0, -3, 2] } : { scale: 1, y: 0 }} transition={chewing ? { duration: 0.55, repeat: Infinity } : { type: "spring", stiffness: 300, damping: 10 }}>
                  <circle cx={cx} cy={157} r={cheekR} fill={p.light} stroke={p.dark} strokeOpacity={0.4} strokeWidth={2.5} />
                  <ellipse cx={cx} cy={160} rx={cheekR * 0.6} ry={cheekR * 0.4} fill={p.cheek} opacity={0.75} />
                  <ellipse cx={cx - cheekR * 0.3} cy={157 - cheekR * 0.5} rx={cheekR * 0.24} ry={cheekR * 0.14} fill="#fff" opacity={0.8} />
                </motion.g>
              ))}
            {open > 0.12 && (
              <g transform={`translate(120 ${beak ? 158 : 160})`}>
                <ellipse rx={12 + open * 12} ry={7 + open * 15} fill={beak ? "#B3402A" : INK} stroke={beak ? "#FFA62B" : "none"} strokeWidth={6} />
                <ellipse cy={4 + open * 9} rx={8 + open * 7} ry={3 + open * 5} fill="#FF7A8A" />
              </g>
            )}
            {beard && (
              <g>
                <path d="M94 164 Q106 152 120 160 Q134 152 146 164 Q136 176 120 169 Q104 176 94 164Z" fill="#fff" stroke="#E9ECEF" strokeWidth={2} />
              </g>
            )}
            {children}
          </g>
        </g>
      </svg>
    </g>
  );
}

/** 이야기 친구(가운데 x, 발 y) */
export function Friend({ id, x, y, size = 100, mood = "happy", children }: { id: CastId; x: number; y: number; size?: number; mood?: PetMood; children?: ReactNode }) {
  const c = CHARACTERS[id];
  const f = size / 240;
  const mouth = useRef<SVGGElement>(null);
  useMouth(mouth, true, id);
  return (
    <g ref={mouth} transform={`translate(${x - 120 * f} ${y - 218 * f})`} pointerEvents="none">
      <Pet color={c.color} species={c.species} stage={3} look={c.look} size={size} mood={mood} talking />
      {children && (
        <svg viewBox="0 0 240 240" width={size} height={size} className="overflow-visible">
          <g className={BODY_ANIM[mood] ?? "pet-bob"} style={{ transformOrigin: "120px 214px" }}>
            {children}
          </g>
        </svg>
      )}
    </g>
  );
}

/* ---------------- 손 ---------------- */

/** 감싸 쥐는 손(손바닥 가운데가 0,0). 손가락은 왼쪽으로, flip이면 오른쪽으로 */
export function Paw({ flip = false, scale = 1, back = false }: { flip?: boolean; scale?: number; back?: boolean }) {
  const p = useMyPaint();
  const s = { fill: p.base, stroke: p.dark, strokeWidth: 3.5, strokeLinejoin: "round" as const };
  return (
    <g transform={`scale(${flip ? -scale : scale} ${scale})`}>
      {back ? (
        // 물건 뒤로 돌아간 엄지만
        <rect x={-34} y={-24} width={40} height={22} rx={11} {...s} />
      ) : (
        <>
          <rect x={-10} y={-30} width={54} height={62} rx={26} {...s} />
          {[-24, -7, 10].map((y, i) => (
            <rect key={y} x={-34 + (i === 1 ? -4 : 0)} y={y} width={46} height={19} rx={9.5} {...s} />
          ))}
          <ellipse cx={24} cy={-8} rx={9} ry={13} fill={p.light} opacity={0.7} />
        </>
      )}
    </g>
  );
}

/** 두 손가락으로 꼭 집은 손(집은 곳이 0,0, 팔은 아래쪽). 엄지와 검지가 동그라미를 만든다 */
export function PinchHand({ tight = 0 }: { tight?: number }) {
  const p = useMyPaint();
  const gap = 15 - tight * 6;
  const paths = [`M${-gap} 4 Q-44 16 -30 58`, `M${gap} 4 Q46 18 30 56`];
  return (
    <g>
      {paths.map((d) => (
        <path key={d} d={d} fill="none" stroke={p.dark} strokeWidth={27} strokeLinecap="round" />
      ))}
      <path d="M-42 62 Q-40 40 0 42 Q42 40 42 66 Q42 100 0 100 Q-42 100 -42 62Z" fill={p.base} stroke={p.dark} strokeWidth={3.5} />
      {paths.map((d) => (
        <path key={d} d={d} fill="none" stroke={p.base} strokeWidth={20} strokeLinecap="round" />
      ))}
      <path d={`M${-gap - 2} 0 L${-gap - 8} 5 M${gap + 2} 0 L${gap + 8} 5`} stroke={p.light} strokeWidth={6} strokeLinecap="round" />
      <ellipse cx={-8} cy={74} rx={17} ry={10} fill={p.light} opacity={0.7} />
    </g>
  );
}

/* ---------------- 숟가락 ---------------- */

/** 어른 숟가락. 떠먹는 끝이 (0,0), 손잡이는 오른쪽 아래로 길쭉하다 */
export function BigSpoon({ x, y, tilt = 0, angle = 38, hand = true, children }: { x: number; y: number; tilt?: number; angle?: number; hand?: boolean; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Rot deg={tilt} ms={160}>
        <g transform={`rotate(${angle})`}>
          <path d="M18 -5 Q60 -3 110 -5 L176 -9 Q188 0 176 9 L110 5 Q60 3 18 5Z" fill="#DDE5EC" stroke="#94A3B3" strokeWidth={3} strokeLinejoin="round" />
          <path d="M60 -1 H168" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.9} />
        </g>
        <ellipse rx={27} ry={17} fill="#E9EEF3" stroke="#94A3B3" strokeWidth={3} transform={`rotate(${angle / 3})`} />
        <ellipse cy={2} rx={19} ry={10} fill="#C5D0DA" transform={`rotate(${angle / 3})`} />
        {children}
        {hand && (
          <g transform={`rotate(${angle}) translate(100 4) rotate(${-angle + 8})`}>
            <Paw scale={0.86} />
          </g>
        )}
      </Rot>
      {/* 넉넉히 잡히게 */}
      <g transform={`rotate(${angle})`}>
        <rect x={-34} y={-42} width={224} height={84} rx={40} fill="transparent" />
      </g>
    </g>
  );
}

/* ---------------- 끌 수 있는 물건 ---------------- */

/** 끌어다 놓기. 받아 주지 않으면 제자리로 통 돌아간다 */
export function DragThing({ svg, x, y, label, disabled = false, onDrop, onMove, children }: { svg: RefObject<SVGSVGElement | null>; x: number; y: number; label: string; disabled?: boolean; onDrop: (p: SvgDragInfo) => void; onMove?: (p: SvgDragInfo) => void; children: ReactNode }) {
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const reset = () => {
    setActive(false);
    setOff({ x: 0, y: 0 });
  };
  const drag = useSvgDrag(svg, {
    disabled,
    tap: "pick",
    onStart: () => {
      setActive(true);
      playSfx("tick");
    },
    onMove: (p) => {
      setOff({ x: p.dx, y: p.dy });
      onMove?.(p);
    },
    onCancel: reset,
    onEnd: (p) => {
      reset();
      onDrop(p);
    },
  });
  return (
    <g transform={`translate(${x} ${y})`} role="button" aria-label={label} {...drag}>
      <motion.g animate={{ x: off.x, y: off.y, scale: active ? 1.07 : 1 }} transition={active ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 18 }}>
        {children}
      </motion.g>
    </g>
  );
}

/** 물건에 붙이는 얼굴(눈 두 개와 입). mood에 따라 표정이 바뀐다 */
export function TinyFace({ x = 0, y = 0, s = 1, mood = "smile" }: { x?: number; y?: number; s?: number; mood?: "smile" | "sleep" | "wow" | "yum" | "dizzy" | "shy" }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} pointerEvents="none">
      {mood === "sleep" ? (
        <path d="M-13 0 Q-9 4 -5 0 M5 0 Q9 4 13 0" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      ) : mood === "yum" || mood === "shy" ? (
        <path d="M-14 1 Q-9 -6 -4 1 M4 1 Q9 -6 14 1" stroke={INK} strokeWidth={2.8} fill="none" strokeLinecap="round" />
      ) : mood === "dizzy" ? (
        <path d="M-13 -4 L-5 4 M-5 -4 L-13 4 M5 -4 L13 4 M13 -4 L5 4" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
      ) : (
        <>
          <circle cx={-9} r={mood === "wow" ? 5 : 3.8} fill={INK} />
          <circle cx={9} r={mood === "wow" ? 5 : 3.8} fill={INK} />
          <circle cx={-10} cy={-1.5} r={1.5} fill="#fff" />
          <circle cx={8} cy={-1.5} r={1.5} fill="#fff" />
        </>
      )}
      {mood === "wow" ? <ellipse cy={11} rx={3.6} ry={4.6} fill={INK} /> : mood === "sleep" ? <ellipse cy={9} rx={2.4} ry={2} fill={INK} /> : mood === "dizzy" ? <path d="M-6 11 Q-3 7 0 11 T6 11" stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" /> : <path d="M-5 7 Q0 13 5 7" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />}
      <ellipse cx={-17} cy={8} rx={4.5} ry={2.8} fill="#FF8FA3" opacity={0.7} />
      <ellipse cx={17} cy={8} rx={4.5} ry={2.8} fill="#FF8FA3" opacity={0.7} />
    </g>
  );
}

/** 그릇 옆면(앞쪽 테두리는 음식 위에 덮는다) */
export function BowlBack({ x, y, w = 130, color = "#fff", line = "#CED4DA" }: { x: number; y: number; w?: number; color?: string; line?: string }) {
  return <ellipse cx={x} cy={y} rx={w / 2} ry={w * 0.16} fill={color} stroke={line} strokeWidth={3} />;
}
export function BowlFront({ x, y, w = 130, h = 62, color = "#fff", line = "#CED4DA", children }: { x: number; y: number; w?: number; h?: number; color?: string; line?: string; children?: ReactNode }) {
  const r = w / 2;
  return (
    <g>
      <ellipse cx={x} cy={y + h + 4} rx={r * 0.6} ry={7} fill="#000" opacity={0.1} />
      <path d={`M${x - r} ${y} A${r} ${w * 0.16} 0 0 0 ${x + r} ${y} Q${x + r * 0.9} ${y + h} ${x + r * 0.4} ${y + h} H${x - r * 0.4} Q${x - r * 0.9} ${y + h} ${x - r} ${y}Z`} fill={color} stroke={line} strokeWidth={3} strokeLinejoin="round" />
      {children}
    </g>
  );
}

/**
 * 가져가면 바로 되는 물건(사과를 입으로, 채소를 코로). target 가까이(r) 가면 놓지 않아도 onArrive.
 * 톡 → 갈 곳 톡 으로도 된다. onNear: 얼마나 가까운지 0~1(입 벌리기에 쓴다)
 */
export function BringThing({ svg, x, y, target, r = 56, label, disabled = false, onArrive, onNear, children }: { svg: RefObject<SVGSVGElement | null>; x: number; y: number; target: Pt; r?: number; label: string; disabled?: boolean; onArrive: () => void; onNear?: (t: number) => void; children: ReactNode }) {
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const [there, setThere] = useState(false);
  const reset = () => {
    setActive(false);
    setOff({ x: 0, y: 0 });
    onNear?.(0);
  };
  const arrive = () => {
    if (there) return;
    setThere(true);
    reset();
    onArrive();
  };
  const drag = useSvgDrag(svg, {
    disabled: disabled || there,
    tap: "pick",
    onStart: () => {
      setActive(true);
      playSfx("tick");
    },
    onMove: (p) => {
      if (there) return;
      setOff({ x: p.dx, y: p.dy });
      const d = Math.hypot(x + p.dx - target[0], y + p.dy - target[1]);
      onNear?.(Math.max(0, Math.min(1, 1 - (d - r) / 130)));
      if (d < r) arrive();
    },
    onCancel: reset,
    onEnd: (p) => {
      if (there) return;
      // 손가락을 갈 곳 위에 놓았어도 된 것
      if (Math.hypot(p.dx, p.dy) > 20 && Math.hypot(p.x - target[0], p.y - target[1]) < r + 26) arrive();
      else reset();
    },
  });
  return (
    <g transform={`translate(${x} ${y})`} role="button" aria-label={label} {...drag}>
      <motion.g animate={{ x: off.x, y: off.y, scale: active ? 1.05 : 1 }} transition={active ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 18 }}>
        {children}
      </motion.g>
    </g>
  );
}

/** 아래에 놓이는 큰 고르기 단추(세 개까지) */
export function Choices({ items, picked, onPick }: { items: { id: string; emoji: string; label: string }[]; picked: string | null; onPick: (id: string) => void }) {
  return (
    <div className="absolute inset-x-3 bottom-2 z-30 grid grid-cols-3 gap-2">
      {items.map((c) => (
        <button
          key={c.id}
          type="button"
          disabled={picked !== null}
          onClick={() => onPick(c.id)}
          className={`chunky font-display flex min-h-24 flex-col items-center justify-center rounded-3xl px-1 py-2 text-lg leading-tight break-keep text-slate-700 [--chunky:#cbd5e1] ${picked === c.id ? "bg-amber-200" : "bg-white"} ${picked && picked !== c.id ? "opacity-50" : ""}`}
        >
          <span className="text-4xl" aria-hidden>
            {c.emoji}
          </span>
          {c.label}
        </button>
      ))}
    </div>
  );
}

/** 두꺼운 화살표 */
export function Arrow({ x, y, deg = 0, color = "#F08C00" }: { x: number; y: number; deg?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${deg})`} pointerEvents="none">
      <Loop to={{ x: [-10, 10, -10] }} dur={1.2}>
        <path d="M-34 -9 H6 V-22 L34 0 L6 22 V9 H-34Z" fill="#fff" stroke={color} strokeWidth={5} strokeLinejoin="round" />
      </Loop>
    </g>
  );
}

/** 이쪽·저쪽을 알려 주는 이름표 */
export function SideTag({ x, y, text, good, dim = false }: { x: number; y: number; text: string; good: boolean; dim?: boolean }) {
  const w = [...text].length * 17 + 26;
  return (
    <g transform={`translate(${x} ${y})`} opacity={dim ? 0.35 : 1} pointerEvents="none">
      <rect x={-w / 2} y={-18} width={w} height={36} rx={18} fill={good ? "#D3F9D8" : "#FFE3E3"} stroke={good ? "#51CF66" : "#FFA8A8"} strokeWidth={3} />
      <text textAnchor="middle" y={8} fontSize={20} fill={good ? "#2B8A3E" : "#C92A2A"} fontFamily="var(--font-display)">
        {text}
      </text>
    </g>
  );
}
