"use client";

/** 몸·손끝 손놀이 열 가지가 함께 쓰는 그림과 손동작 */

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Pet, { type PetMood } from "@/components/game/Pet";
import { useMouth } from "@/components/game/useMouth";
import { usePetLook } from "@/components/game/usePetLook";
import { CHARACTERS, type CastId } from "@/lib/cast";
import type { LifeGame } from "@/lib/life";
import { stageFromXp, type Stage } from "@/lib/pet";
import { playSfx, type Sfx } from "@/lib/sfx";
import type { Pt } from "@/lib/shapes";
import { useAppStore } from "@/lib/store";
import { speak, speakWhenFree, toSpeakable } from "@/lib/tts";
import { useLifeSteps } from "../../LifeShell";
import { useSvgDrag, useSvgSwipe } from "../../kit";

export type Box = [number, number, number, number];
export type SvgRef = RefObject<SVGSVGElement | null>;
export const FONT = "var(--font-display)";

/* ---------------- 진행 ---------------- */

/**
 * 단계 진행 + 예약. win()은 한 단계에 한 번만 먹는다
 * (끌던 손가락이 다음 단계까지 이어져도 두 단계를 건너뛰지 않게).
 */
export function useBodyGame(game: LifeGame) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const won = useRef(-1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const cancels = useRef<(() => void)[]>([]);
  useEffect(() => {
    const t = timers.current;
    const c = cancels.current;
    return () => {
      t.forEach(clearTimeout);
      c.forEach((f) => f());
    };
  }, []);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  const { next, stepRef } = flow;
  const win = useCallback(
    (delay?: number) => {
      const at = stepRef.current;
      if (won.current >= at) return false;
      won.current = at;
      next(delay);
      return true;
    },
    [next, stepRef],
  );
  /** 이 단계를 이미 해냈는지(칭찬하는 동안 더 만져도 조용히) */
  const isWon = useCallback(() => won.current >= stepRef.current, [stepRef]);
  const say = useCallback((text: string, who: CastId, wait = false) => {
    if (wait) cancels.current.push(speakWhenFree(toSpeakable(text), 6000, who));
    else speak(toSpeakable(text), "ko-KR", {}, who);
  }, []);
  return { flow, s, win, isWon, later, say };
}

/** 같은 소리가 너무 잦지 않게 */
export function useSoftSfx(gap = 170) {
  const last = useRef(0);
  return useCallback(
    (k: Sfx) => {
      const now = performance.now();
      if (now - last.current < gap) return;
      last.current = now;
      playSfx(k);
    },
    [gap],
  );
}

/* ---------------- 글·말풍선 ---------------- */

export function T({ x, y, size = 18, fill = "#495057", anchor = "middle", children }: { x: number; y: number; size?: number; fill?: string; anchor?: "start" | "middle" | "end"; children: ReactNode }) {
  return (
    <text x={x} y={y} fontSize={size} fill={fill} textAnchor={anchor} fontFamily={FONT} pointerEvents="none">
      {children}
    </text>
  );
}

/** 말풍선. x·y는 꼬리 끝, 풍선은 그 위에(below면 아래에) 뜬다. 화면 밖으로 나가지 않게 스스로 옮긴다 */
export function Bubble({ x, y, text, size = 19, below = false, fill = "#fff", color = "#495057", free = false }: { /** 움직이는 것에 붙은 말풍선: 화면 가장자리로 옮기지 않는다 */ free?: boolean; x: number; y: number; text: string; size?: number; below?: boolean; fill?: string; color?: string }) {
  const lines = text.split("\n");
  const w = Math.max(...lines.map((l) => [...l].reduce((n, c) => n + (/[ .,!?~…'"]/.test(c) ? 0.42 : 0.94), 0))) * size + 30;
  const h = lines.length * size * 1.25 + 18;
  const left = free ? x - w / 2 : Math.max(6, Math.min(394 - w, x - w / 2));
  const top = below ? y + 14 : y - 14 - h;
  const tx = Math.max(left + 18, Math.min(left + w - 18, x));
  return (
    <motion.g key={text} pointerEvents="none" initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 320, damping: 16 }}>
      <path d={below ? `M${tx - 11} ${top + 4}L${x} ${y}L${tx + 11} ${top + 4}Z` : `M${tx - 11} ${top + h - 4}L${x} ${y}L${tx + 11} ${top + h - 4}Z`} fill={fill} />
      <rect x={left} y={top} width={w} height={h} rx={Math.min(22, h / 2)} fill={fill} />
      {lines.map((l, i) => (
        <T key={i} x={left + w / 2} y={top + 9 + size * (0.98 + i * 1.25)} size={size} fill={color}>
          {l}
        </T>
      ))}
    </motion.g>
  );
}

/* ---------------- 움직임 ---------------- */

/** 돌거나 커질 때의 중심(장면 좌표). 그냥 originX px는 그림 상자 기준이라 어긋난다 */
export const origin = (x: number, y: number) => ({ originX: `${x}px`, originY: `${y}px`, transformBox: "view-box" as const });

/** 계속 까딱까딱(움직임 줄이기를 켜면 가만히) */
export function Bob({ children, x = 0, y = 0, rotate = 0, dur = 1.2, origin: at }: { children: ReactNode; x?: number; y?: number; rotate?: number; dur?: number; origin?: [number, number] }) {
  const reduce = useReducedMotion();
  return (
    <motion.g
      style={at ? origin(at[0], at[1]) : undefined}
      animate={reduce ? {} : { x: [0, x, 0], y: [0, y, 0], rotate: [-rotate, rotate, -rotate] }}
      transition={{ duration: dur, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.g>
  );
}

/** 뿅 나타나기 */
export function Pop({ children, at, delay = 0 }: { children: ReactNode; at?: [number, number]; delay?: number }) {
  return (
    <motion.g
      style={at ? origin(at[0], at[1]) : undefined}
      initial={{ scale: 0.2, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay, type: "spring", stiffness: 300, damping: 13 }}
    >
      {children}
    </motion.g>
  );
}

/** 사방으로 튀는 조각(한 번) */
export function Splat({ x, y, items, r = 90, size = 24 }: { x: number; y: number; items: string[]; r?: number; size?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      {items.map((e, i) => {
        const a = (i / items.length) * Math.PI * 2 - 0.4;
        return (
          <motion.text key={i} textAnchor="middle" fontSize={size} initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(a) * r, y: [0, Math.sin(a) * r - 26, Math.sin(a) * r + 26], opacity: [1, 1, 0], rotate: 200 }} transition={{ duration: 1.1, ease: "easeOut" }}>
            {e}
          </motion.text>
        );
      })}
    </g>
  );
}

/* ---------------- 친구들(SVG 안) ---------------- */

export function MyPet({ x, y, size, mood = "happy", animate = true, earless }: { x: number; y: number; size: number; mood?: PetMood; animate?: boolean; /** 귀가 산책 나간 모습 */ earless?: boolean }) {
  const pet = useAppStore((st) => st.pet);
  const xp = useAppStore((st) => st.xp);
  const look = usePetLook();
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <Pet color={pet?.color ?? "peach"} species={pet?.species ?? "mochi"} stage={Math.max(1, stageFromXp(xp)) as Stage} look={look} size={size} mood={mood} animate={animate} earless={earless} />
    </g>
  );
}

export function Cast({ id, x, y, size, mood = "happy", flip = false, animate = true, earless }: { id: CastId; x: number; y: number; size: number; mood?: PetMood; flip?: boolean; animate?: boolean; earless?: boolean }) {
  const c = CHARACTERS[id];
  const mouth = useRef<SVGGElement>(null);
  useMouth(mouth, animate, id);
  return (
    <g ref={mouth} transform={`translate(${flip ? x + size : x} ${y})${flip ? " scale(-1 1)" : ""}`} pointerEvents="none">
      <Pet color={c.color} species={c.species} stage={2} look={c.look} size={size} mood={mood} animate={animate} talking earless={earless} />
    </g>
  );
}

/** 물건에 붙이는 작은 얼굴. face: 웃음·놀람·끙·졸림 */
export function Face({ x, y, k = 1, mood = "smile", ink = "#4A3B52" }: { x: number; y: number; k?: number; mood?: "smile" | "wow" | "ugh" | "sleepy" | "giggle"; ink?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} pointerEvents="none">
      {mood === "ugh" ? (
        <path d="M-17 -6L-9 -1L-17 4M17 -6L9 -1L17 4" stroke={ink} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ) : mood === "sleepy" || mood === "giggle" ? (
        <path d={mood === "giggle" ? "M-18 1Q-12 -7 -6 1M6 1Q12 -7 18 1" : "M-18 -2Q-12 5 -6 -2M6 -2Q12 5 18 -2"} stroke={ink} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      ) : (
        <>
          <circle cx={-12} cy={-1} r={mood === "wow" ? 6 : 4.4} fill={ink} />
          <circle cx={12} cy={-1} r={mood === "wow" ? 6 : 4.4} fill={ink} />
          <circle cx={-10.5} cy={-2.6} r={1.6} fill="#fff" />
          <circle cx={13.5} cy={-2.6} r={1.6} fill="#fff" />
        </>
      )}
      <circle cx={-20} cy={7} r={4.5} fill="#FF8FA3" opacity={0.55} />
      <circle cx={20} cy={7} r={4.5} fill="#FF8FA3" opacity={0.55} />
      {mood === "wow" ? (
        <ellipse cx={0} cy={11} rx={4.5} ry={6} fill={ink} />
      ) : mood === "ugh" ? (
        <path d="M-7 12Q-3 7 0 11Q3 15 7 10" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
      ) : mood === "giggle" ? (
        <path d="M-7 7Q0 19 7 7Z" fill={ink} />
      ) : (
        <path d="M-6 8Q0 14 6 8" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
      )}
    </g>
  );
}

/* ---------------- 끄는 물건 ---------------- */

/**
 * 끌거나, 톡 → 놓을 곳 톡으로 옮기는 물건. 아이들(children)은 (0,0)을 가운데로 그린다.
 * onDrop이 true면 그 자리에 놓인 것(그림을 치우는 건 부모), 아니면 통 하고 제자리로.
 */
export function DragItem({
  svg,
  at,
  hit = [90, 90],
  disabled = false,
  onDrop,
  onMoveAt,
  onLift,
  label,
  children,
}: {
  svg: SvgRef;
  at: [number, number];
  hit?: [number, number];
  disabled?: boolean;
  onDrop: (p: Pt) => boolean | void;
  onMoveAt?: (p: Pt) => void;
  onLift?: (up: boolean) => void;
  label: string;
  children: ReactNode;
}) {
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [up, setUp] = useState(false);
  const lift = (v: boolean) => {
    setUp(v);
    onLift?.(v);
  };
  const drag = useSvgDrag(svg, {
    disabled,
    tap: "pick",
    onStart: () => {
      playSfx("click");
      lift(true);
    },
    onMove: ({ dx, dy, x, y }) => {
      setOff({ x: dx, y: dy });
      onMoveAt?.({ x, y });
    },
    onCancel: () => {
      lift(false);
      setOff({ x: 0, y: 0 });
    },
    onEnd: (p) => {
      lift(false);
      if (!onDrop({ x: p.x, y: p.y })) setOff({ x: 0, y: 0 });
    },
  });
  return (
    <g transform={`translate(${at[0]} ${at[1]})`} {...drag} role="button" aria-label={label}>
      <motion.g animate={{ x: off.x, y: off.y, scale: up ? 1.1 : 1 }} transition={up ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 18 }}>
        <rect x={-hit[0] / 2} y={-hit[1] / 2} width={hit[0]} height={hit[1]} rx={20} fill="transparent" stroke={up ? "#FACC15" : "none"} strokeWidth={4} strokeDasharray="10 7" />
        {children}
      </motion.g>
    </g>
  );
}

/* ---------------- 빙글빙글 돌리기 ---------------- */

/**
 * (cx, cy) 둘레로 원을 그리면 돌아간다. onTurn(바퀴 수: 시계 방향 +).
 * 톡 하면 tapTurn만큼 돌아간다.
 */
export function useSvgSpin(svg: SvgRef, h: { cx: number; cy: number; disabled: boolean; tapTurn: number; onTurn: (turns: number) => void; onRelease?: () => void }) {
  const last = useRef<number | null>(null);
  const angle = (p: Pt) => (Math.hypot(p.x - h.cx, p.y - h.cy) < 14 ? null : Math.atan2(p.y - h.cy, p.x - h.cx));
  const drag = useSvgDrag(svg, {
    disabled: h.disabled,
    tap: () => {
      h.onTurn(h.tapTurn);
      return null;
    },
    onStart: (p) => {
      last.current = angle(p);
    },
    onMove: (p) => {
      const a = angle(p);
      if (a === null) return;
      if (last.current !== null) {
        let d = a - last.current;
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        if (Math.abs(d) > 0.002) h.onTurn(d / (Math.PI * 2));
      }
      last.current = a;
    },
    onEnd: () => {
      last.current = null;
      h.onRelease?.();
    },
  });
  return { ...drag, "data-spin": h.disabled ? undefined : `${h.cx},${h.cy}` };
}

/* ---------------- 문지르기(SVG 안) ---------------- */

/** 문지른 거리만큼 onRub(늘어난 거리, 손가락 자리). 톡은 tap 거리만큼으로 친다 */
export function useSvgRub(svg: SvgRef, h: { disabled: boolean; tap: number; onRub: (d: number, p: Pt) => void; onUp?: () => void }) {
  const last = useRef<Pt | null>(null);
  return useSvgDrag(svg, {
    disabled: h.disabled,
    tap: (p) => {
      h.onRub(h.tap, p);
      return null;
    },
    onStart: (p) => {
      last.current = p;
      h.onRub(0, p);
    },
    onMove: (p) => {
      const l = last.current ?? p;
      last.current = p;
      h.onRub(Math.min(70, Math.hypot(p.x - l.x, p.y - l.y)), p);
    },
    onEnd: () => {
      last.current = null;
      h.onUp?.();
    },
  });
}

/* ---------------- 그리기 ---------------- */

/** 손가락이 지나간 자리를 획으로 모은다. 톡은 점 하나짜리 획으로 남는다 */
export function useSvgDraw(svg: SvgRef, h: { disabled: boolean; onPoint: (p: Pt, prev: Pt | null) => void; onTap?: (p: Pt) => void; onUp?: () => void }) {
  const last = useRef<Pt | null>(null);
  return useSvgDrag(svg, {
    disabled: h.disabled,
    tap: (p) => {
      h.onTap?.(p);
      return null;
    },
    onStart: ({ x, y }) => {
      last.current = { x, y };
      h.onPoint({ x, y }, null);
    },
    onMove: ({ x, y }) => {
      const l = last.current;
      if (!l || Math.hypot(x - l.x, y - l.y) < 3.5) return;
      last.current = { x, y };
      h.onPoint({ x, y }, l);
    },
    onEnd: () => {
      last.current = null;
      h.onUp?.();
    },
  });
}

/** 손짓을 받는 투명한 판(장면 맨 위) */
export function Pad({ drag, label, box = [-600, -600, 1600, 1700] }: { drag: ReturnType<typeof useSvgDrag>; label: string; box?: Box }) {
  if (!drag["data-drag"] && drag["data-drag"] !== "") return null;
  return <rect x={box[0]} y={box[1]} width={box[2]} height={box[3]} fill="transparent" role="button" aria-label={label} {...drag} />;
}

export { useSvgSwipe };

/** 반짝반짝 */
export function Shine({ spots }: { spots: [number, number][] }) {
  return (
    <>
      {spots.map(([x, y], i) => (
        <Pop key={i} at={[x, y]} delay={i * 0.12}>
          <text x={x} y={y} fontSize={24} textAnchor="middle" pointerEvents="none">
            ✨
          </text>
        </Pop>
      ))}
    </>
  );
}
