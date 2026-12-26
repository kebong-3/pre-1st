"use client";

/**
 * 생활 미니게임 공통 부품.
 * - 실패·제한시간 없음: 잘못 놓으면 제자리로 "통" 돌아가고 부드러운 말만 한다.
 * - 한 손가락만: 처음 닿은 pointerId 하나만 따라간다.
 * - 큰 손잡이: 끌 수 있는 물건은 보이는 그림보다 넓은 터치 영역(최소 64px).
 */

import { motion, useReducedMotion } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * 도움 손가락이 나오기까지 기다리는 시간 배율.
 * 이미 해 본 놀이는 2배로 늦게 나와서 스스로 먼저 해 볼 시간을 준다(LifeShell이 넣어 준다).
 */
export const HintDelayScale = createContext(1);

/**
 * 도움 상태(LifeShell이 단계마다 새로 넣어 준다).
 * - level: "선생님, 도와주세요!"를 몇 번 눌렀는지(1: 말+손가락 바로, 2: 목표 반짝, 3: 같이 하기)
 * - misses: 이번 단계에서 엉뚱한 곳에 놓은 횟수(2번이면 목표 반짝)
 * - miss(reason): 엉뚱한 곳에 놓았을 때 이유 한 문장을 말해 준다(같은 말을 바로 되풀이하지 않음)
 */
export type Assist = { level: number; misses: number; miss: (reason: string) => void };
export const AssistContext = createContext<Assist>({ level: 0, misses: 0, miss: () => {} });
export const useAssist = () => useContext(AssistContext);
/** 목표를 반짝여 보여 줄 때인지 */
export const useShowTarget = () => {
  const a = useAssist();
  return a.level >= 2 || a.misses >= 2;
};
import { SWIPE_END, SWIPE_NOW, swipeAmount, trackPointer, type Point, type SwipeDir } from "@/lib/pointer";
import { playSfx } from "@/lib/sfx";

/* ---------------- 꾹 누르고 있기 ---------------- */

/** 누르고 있는 동안 차오른다(떼면 멈춤, 줄어들지 않음). 꾹 누르기 어려우면 톡톡 두드려도 찬다. 다 차면 onDone */
export function HoldButton({
  seconds = 1.6,
  onDone,
  onProgress,
  children,
  label,
  className = "",
}: {
  seconds?: number;
  onDone: () => void;
  onProgress?: (t: number) => void;
  children: ReactNode;
  label: string;
  className?: string;
}) {
  const [t, setT] = useState(0);
  const holding = useRef(false);
  const downAt = useRef(0);
  const tRef = useRef(0);
  const raf = useRef<number | null>(null);
  const finished = useRef(false);
  const cb = useRef({ onDone, onProgress });
  useEffect(() => {
    cb.current = { onDone, onProgress };
  });

  const loop = useCallback(() => {
    let last = performance.now();
    const tick = (now: number) => {
      if (!holding.current || finished.current) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      tRef.current = Math.min(1, tRef.current + dt / seconds);
      setT(tRef.current);
      cb.current.onProgress?.(tRef.current);
      if (tRef.current >= 1) {
        finished.current = true;
        holding.current = false;
        cb.current.onDone();
        return;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [seconds]);

  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
  }, []);

  const start = () => {
    if (finished.current || holding.current) return;
    holding.current = true;
    downAt.current = performance.now();
    loop();
  };
  const stop = () => {
    if (!holding.current) return;
    holding.current = false;
    if (finished.current || performance.now() - downAt.current > 300) return;
    tRef.current = Math.min(1, tRef.current + 0.1);
    setT(tRef.current);
    cb.current.onProgress?.(tRef.current);
    if (tRef.current >= 0.999) {
      finished.current = true;
      cb.current.onDone();
    }
  };

  return (
    <button
      type="button"
      aria-label={label}
      className={`chunky font-display relative min-h-20 touch-none overflow-hidden rounded-3xl bg-white px-6 text-2xl text-slate-700 select-none [--chunky:#cbd5e1] ${className}`}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="absolute inset-y-0 left-0 bg-gradient-to-r from-lime-200 to-emerald-300 transition-[width] duration-75" style={{ width: `${t * 100}%` }} aria-hidden />
      <span className="relative">{children}</span>
    </button>
  );
}

/* ---------------- 문지르기 ---------------- */

/**
 * 영역 위를 왔다 갔다 문지르면 차오른다(손 씻기 거품·지우개 등).
 * need: 필요한 이동 거리(px)
 */
export function RubArea({
  need = 900,
  onProgress,
  onDone,
  children,
  className = "",
  label,
}: {
  need?: number;
  onProgress?: (t: number) => void;
  onDone: () => void;
  children: ReactNode;
  className?: string;
  label: string;
}) {
  /** 두 손으로 같이 문질러도 된다: 닿은 손가락마다 따로 */
  const fingers = useRef(new Map<number, { x: number; y: number; moved: number }>());
  const total = useRef(0);
  const done = useRef(false);
  const lastSfx = useRef(0);
  return (
    <div
      role="button"
      aria-label={label}
      tabIndex={0}
      className={`touch-none select-none ${className}`}
      onKeyDown={(e) => {
        if (done.current || !(e.key === "Enter" || e.key === " ")) return;
        total.current += need / 5;
        const t = Math.min(1, total.current / need);
        onProgress?.(t);
        if (t >= 1) {
          done.current = true;
          onDone();
        }
      }}
      onPointerDown={(e) => {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* noop */
        }
        fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0 });
      }}
      onPointerMove={(e) => {
        const s = fingers.current.get(e.pointerId);
        if (!s || done.current) return;
        const d = Math.hypot(e.clientX - s.x, e.clientY - s.y);
        fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: s.moved + d });
        total.current += Math.min(d, 60);
        const t = Math.min(1, total.current / need);
        onProgress?.(t);
        const now = performance.now();
        if (now - lastSfx.current > 220) {
          lastSfx.current = now;
          playSfx("splash");
        }
        if (t >= 1) {
          done.current = true;
          onDone();
        }
      }}
      onPointerUp={(e) => {
        const s = fingers.current.get(e.pointerId);
        fingers.current.delete(e.pointerId);
        if (!s) return;
        // 문지르기가 어려우면 톡톡 두드려도 조금씩 찬다(여섯 번이면 끝)
        if (s.moved < 10 && !done.current) {
          total.current += need / 6;
          const t = Math.min(1, total.current / need);
          onProgress?.(t);
          playSfx("splash");
          if (t >= 0.999) {
            done.current = true;
            onDone();
          }
        }
      }}
      onPointerCancel={(e) => fingers.current.delete(e.pointerId)}
    >
      {children}
    </div>
  );
}

/* ---------------- 도움 손가락 ---------------- */

/**
 * 아무것도 안 하고 몇 초 지나면 "여기!" 하고 손가락이 움직여 보여 준다.
 * from → to (부모 기준 %). to가 없으면 톡톡 누르기.
 */
export function HintHand({ from, to, delay = 6, resetKey }: { from: [number, number]; to?: [number, number]; delay?: number; resetKey?: unknown }) {
  const reduce = useReducedMotion();
  const assist = useAssist();
  const k = `${String(resetKey)}:${assist.level}:${assist.misses}`;
  const scale = useContext(HintDelayScale);
  const wait = assist.level >= 1 || assist.misses >= 1 ? 0.2 : delay * scale;
  const [shownFor, setShownFor] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setShownFor(k), wait * 1000);
    return () => clearTimeout(t);
  }, [wait, k]);
  const show = shownFor === k;
  if (!show) return null;
  const [fx, fy] = from;
  const [tx, ty] = to ?? from;
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute z-50 text-5xl drop-shadow-lg"
      style={{ left: `${fx}%`, top: `${fy}%`, marginLeft: -10, marginTop: -6 }}
      initial={{ opacity: 0 }}
      animate={
        reduce
          ? { opacity: 1 }
          : to
            ? { opacity: [0, 1, 1, 0], left: [`${fx}%`, `${fx}%`, `${tx}%`, `${tx}%`], top: [`${fy}%`, `${fy}%`, `${ty}%`, `${ty}%`] }
            : { opacity: 1, scale: [1, 0.85, 1] }
      }
      transition={reduce ? { duration: 0.3 } : { duration: to ? 1.8 : 0.8, repeat: Infinity, repeatDelay: 0.5 }}
    >
      👆
    </motion.div>
  );
}

/* ---------------- 반짝 축하 ---------------- */

export function Burst({ show, emoji = ["⭐", "✨", "💖"] }: { show: boolean; emoji?: string[] }) {
  const reduce = useReducedMotion();
  if (!show || reduce) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-50 overflow-hidden">
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="absolute top-1/2 left-1/2 text-3xl"
            initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
            animate={{ x: Math.cos(a) * 160, y: Math.sin(a) * 160, opacity: 0, scale: 1.2 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
          >
            {emoji[i % emoji.length]}
          </motion.span>
        );
      })}
    </div>
  );
}

/** 0~1 진행 막대(장면 안에서 쓰는 작은 것) */
export function Meter({ t, color = "from-sky-300 to-blue-400", label }: { t: number; color?: string; label: string }) {
  return (
    <div className="h-5 w-full overflow-hidden rounded-full bg-white/80 shadow-inner" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(t * 100)}>
      <div className={`h-full rounded-full bg-gradient-to-r ${color} transition-[width] duration-150`} style={{ width: `${Math.max(4, t * 100)}%` }} />
    </div>
  );
}

/** 섞기(결정적이지 않아도 되는 화면용) */
export function shuffled<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------------- SVG 안에서 끌기 ---------------- */

export type SvgDragInfo = { dx: number; dy: number; x: number; y: number };

/** 이만큼(viewBox 단위)보다 덜 움직이고 떼면 "톡"으로 본다 */
const TAP_MOVE = 9;

/**
 * SVG 좌표(viewBox 단위)로 끄는 손잡이. 처음 닿은 손가락 하나만.
 * 손가락은 창 전체에서 따라간다(trackPointer): 끄는 도중 손잡이가 사라지거나 꺼져도 onEnd가 꼭 불린다.
 * 끌기가 어려운 아이를 위해 톡으로도 된다(tap):
 * - "pick": 물건을 톡 → 들어 올림 → 놓을 곳을 톡 → 그 자리로 옮겨 놓음(들어 올린 물건을 바로 끌어도 된다)
 * - 함수: 톡 한 자리를 받아, 그만큼 끈 것으로 칠 값을 돌려준다(null이면 그냥 톡)
 * onCancel: 전화·화면 전환 등으로 끊겼을 때 조용히 제자리(없으면 onEnd)
 */
export function useSvgDrag(
  svg: React.RefObject<SVGSVGElement | null>,
  h: {
    onStart?: (p: SvgDragInfo) => void;
    onMove?: (p: SvgDragInfo) => void;
    onEnd?: (p: SvgDragInfo) => void;
    onCancel?: () => void;
    disabled?: boolean;
    tap?: "pick" | ((p: { x: number; y: number }) => { dx: number; dy: number } | null);
  },
) {
  const st = useRef<{ sx: number; sy: number; moved: number; last: SvgDragInfo; stop: () => void } | null>(null);
  const latest = useRef(h);
  useEffect(() => {
    latest.current = h;
  });
  /** 톡으로 들고 있는 동안: 다음 톡을 기다리는 리스너 정리 함수 */
  const held = useRef<(() => void) | null>(null);
  useEffect(
    () => () => {
      held.current?.();
      st.current?.stop();
      st.current = null;
    },
    [],
  );
  const toSvg = (cx: number, cy: number) => {
    const m = svg.current?.getScreenCTM();
    if (!m) return { x: cx, y: cy };
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };
  const giveUp = (last: SvgDragInfo) => {
    if (latest.current.onCancel) latest.current.onCancel();
    else latest.current.onEnd?.(last);
  };
  /** 들고 있다가 다음 톡에 놓는다 */
  const hold = (el: Element, sx: number, sy: number) => {
    held.current?.();
    const onDown = (ev: PointerEvent) => {
      const t = ev.target as Element;
      // 들고 있는 물건을 다시 만졌다: 그대로 이어서 끌 수 있게 넘긴다
      if (el.contains(t)) return;
      cleanup();
      const back = { dx: 0, dy: 0, x: sx, y: sy };
      // 다른 물건을 만졌거나 장면 밖을 눌렀다: 조용히 내려놓고, 그 손가락은 원래 일을 하게 둔다
      if (t.closest?.("[data-drag]") || !svg.current?.contains(t)) {
        giveUp(back);
        return;
      }
      ev.stopPropagation();
      ev.preventDefault();
      const p = toSvg(ev.clientX, ev.clientY);
      const i = { dx: p.x - sx, dy: p.y - sy, x: p.x, y: p.y };
      latest.current.onMove?.(i);
      latest.current.onEnd?.(i);
    };
    const cleanup = () => {
      clearTimeout(timer);
      document.removeEventListener("pointerdown", onDown, true);
      held.current = null;
    };
    // 지금 이 톡이 끝난 다음부터 받는다
    const timer = setTimeout(() => document.addEventListener("pointerdown", onDown, true), 0);
    held.current = cleanup;
  };
  const begin = (e: React.PointerEvent<SVGElement>) => {
    if (h.disabled) return;
    if (st.current) {
      // 두 번째 손가락은 무시. 다만 새로 닿은 첫 손가락이면 앞의 것은 놓친 신호이므로 새로 시작한다
      if (!e.isPrimary) return;
      st.current.stop();
      st.current = null;
    }
    const wasHeld = held.current !== null;
    held.current?.();
    const el = e.currentTarget;
    const p = toSvg(e.clientX, e.clientY);
    const info = (q: Point): SvgDragInfo => {
      const v = toSvg(q.clientX, q.clientY);
      return { dx: v.x - p.x, dy: v.y - p.y, x: v.x, y: v.y };
    };
    const first: SvgDragInfo = { dx: 0, dy: 0, x: p.x, y: p.y };
    const me = {
      sx: p.x,
      sy: p.y,
      moved: 0,
      last: first,
      stop: trackPointer(e.pointerId, {
        move: (q) => {
          const i = info(q);
          me.last = i;
          me.moved = Math.max(me.moved, Math.hypot(i.dx, i.dy));
          latest.current.onMove?.(i);
        },
        up: (q) => {
          const i = info(q);
          st.current = null;
          const c = latest.current;
          if (Math.max(me.moved, Math.hypot(i.dx, i.dy)) < TAP_MOVE) {
            if (c.tap === "pick") {
              // 들고 있던 물건을 또 톡 하면 내려놓기
              if (wasHeld) giveUp(first);
              else hold(el, me.sx, me.sy);
              return;
            }
            const g = c.tap?.(p);
            if (g) {
              const t = { ...g, x: p.x + g.dx, y: p.y + g.dy };
              c.onMove?.(t);
              latest.current.onEnd?.(t);
              return;
            }
          }
          c.onEnd?.(i);
        },
        cancel: () => {
          st.current = null;
          giveUp(me.last);
        },
      }),
    };
    st.current = me;
    latest.current.onStart?.(first);
  };
  return {
    style: { touchAction: "none" as const, cursor: h.disabled ? "default" : "grab" },
    "data-drag": h.disabled ? undefined : "",
    onPointerDown: begin,
  };
}

/* ---------------- SVG 장면에서 한 방향으로 밀기 ---------------- */

type Box = [number, number, number, number];

/**
 * 고개 돌리기·손 들기·날개 펴기·지퍼처럼 한쪽으로 미는 동작.
 * 화면 아무 데서나 밀어도 되고, 충분히 밀면 손을 떼지 않아도 바로 된다. tapAt 자리를 톡 해도 된다.
 * 돌려준 값을 <SwipeArea>에 넣는다(장면의 맨 위에 그릴 것).
 */
export function useSvgSwipe(
  svg: React.RefObject<SVGSVGElement | null>,
  h: { dir: SwipeDir; length: number; disabled: boolean; tapAt: Box[]; onProgress: (t: number) => void; onDone: () => void; onWrong?: () => void },
) {
  const finished = useRef(false);
  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    h.onProgress(1);
    h.onDone();
  };
  const end = (d: { dx: number; dy: number }) => {
    if (finished.current) return;
    const v = swipeAmount(h.dir, h.length, d);
    if (v >= SWIPE_END) finish();
    else {
      h.onProgress(0);
      if (v <= -0.6) h.onWrong?.();
    }
  };
  const drag = useSvgDrag(svg, {
    disabled: h.disabled,
    tap: (p) => (h.tapAt.some((r) => inRect(p, r, 0)) ? { dx: h.dir === "left" ? -h.length : h.dir === "right" ? h.length : 0, dy: h.dir === "up" ? -h.length : h.dir === "down" ? h.length : 0 } : null),
    onStart: () => {
      finished.current = false;
    },
    onMove: (d) => {
      if (finished.current) return;
      const v = swipeAmount(h.dir, h.length, d);
      if (v >= SWIPE_NOW) finish();
      else h.onProgress(Math.max(0, v));
    },
    onEnd: end,
  });
  return { ...drag, disabled: h.disabled };
}

/** 밀기를 받는 투명한 판: 장면 전체(옆 여백까지)를 덮는다 */
export function SwipeArea({ swipe, label }: { swipe: ReturnType<typeof useSvgSwipe>; label: string }) {
  const { disabled, ...drag } = swipe;
  if (disabled) return null;
  return <rect x={-600} y={-600} width={1600} height={1700} fill="transparent" role="button" aria-label={label} {...drag} />;
}

/** 목표 자리 반짝(두 번 엉뚱한 곳에 놓았거나 도움 2번째) */
export function TargetGlow({ rect, show, pad = 10 }: { rect: [number, number, number, number]; show?: boolean; pad?: number }) {
  const auto = useShowTarget();
  const reduce = useReducedMotion();
  if (!(show ?? auto)) return null;
  const [x, y, w, hh] = rect;
  return (
    <motion.rect
      pointerEvents="none"
      x={x - pad}
      y={y - pad}
      width={w + pad * 2}
      height={hh + pad * 2}
      rx={18}
      fill="rgba(253,224,71,.25)"
      stroke="#FACC15"
      strokeWidth={6}
      strokeDasharray="14 8"
      initial={{ opacity: 0 }}
      animate={reduce ? { opacity: 1 } : { opacity: [0.35, 1, 0.35] }}
      transition={reduce ? { duration: 0.2 } : { duration: 1.1, repeat: Infinity }}
    />
  );
}

/** 점이 사각형(x, y, w, h) 안(여유 pad 포함)인지 */
export function inRect(p: { x: number; y: number }, r: [number, number, number, number], pad = 30) {
  return p.x > r[0] - pad && p.x < r[0] + r[2] + pad && p.y > r[1] - pad && p.y < r[1] + r[3] + pad;
}

/** SVG 안의 도움 손가락: 가만히 있으면 몇 초 뒤 동작을 보여 준다(SVG 좌표) */
export function SvgHint({ from, to, delay = 6, resetKey }: { from: [number, number]; to?: [number, number]; delay?: number; resetKey?: unknown }) {
  const reduce = useReducedMotion();
  const assist = useAssist();
  const k = `${String(resetKey)}:${assist.level}:${assist.misses}`;
  const scale = useContext(HintDelayScale);
  const wait = assist.level >= 1 || assist.misses >= 1 ? 0.2 : delay * scale;
  const [shownFor, setShownFor] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setShownFor(k), wait * 1000);
    return () => clearTimeout(t);
  }, [wait, k]);
  const show = shownFor === k;
  if (!show) return null;
  const [fx, fy] = from;
  const [tx, ty] = to ?? from;
  return (
    <motion.g
      pointerEvents="none"
      data-hint={[fx, fy, tx, ty].join()}
      initial={{ opacity: 0, x: fx, y: fy }}
      animate={
        reduce ? { opacity: 1, x: fx, y: fy } : to ? { opacity: [0, 1, 1, 0], x: [fx, fx, tx, tx], y: [fy, fy, ty, ty] } : { opacity: 1, scale: [1, 0.85, 1] }
      }
      transition={reduce ? { duration: 0.3 } : { duration: to ? 1.8 : 0.8, repeat: Infinity, repeatDelay: 0.4 }}
    >
      <text x={-12} y={34} fontSize={48} style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.3))" }}>
        👆
      </text>
    </motion.g>
  );
}
