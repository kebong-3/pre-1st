"use client";

/**
 * 생활 미니게임 공통 부품.
 * - 실패·제한시간 없음: 잘못 놓으면 제자리로 "통" 돌아가고 부드러운 말만 한다.
 * - 한 손가락만: 처음 닿은 pointerId 하나만 따라간다.
 * - 큰 손잡이: 끌 수 있는 물건은 보이는 그림보다 넓은 터치 영역(최소 64px).
 */

import { motion, useReducedMotion } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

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
import { playSfx } from "@/lib/sfx";

/* ---------------- 끌어다 놓기 ---------------- */

type DragProps = {
  /** 어디에 놓였는지 판단: data-drop 값(없으면 null)을 받아 받아들일지 돌려준다 */
  onDrop: (target: string | null) => boolean;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
  label: string;
  /** 끄는 중 */
  onDragStart?: () => void;
  /** 끄는 중 손가락 위치(화면 좌표) */
  onMove?: (x: number, y: number) => void;
};

/** 손가락으로 끌어 data-drop 칸에 놓는 물건. 받아들여지지 않으면 제자리로 돌아간다 */
export function Draggable({ onDrop, children, className = "", style, disabled, label, onDragStart, onMove }: DragProps) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; sx: number; sy: number } | null>(null);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const end = (e: React.PointerEvent) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    drag.current = null;
    setActive(false);
    // 끄는 물건 밑에 있는 칸 찾기
    const el = ref.current;
    if (el) el.style.pointerEvents = "none";
    const under = document.elementFromPoint(e.clientX, e.clientY);
    if (el) el.style.pointerEvents = "";
    const zone = under?.closest<HTMLElement>("[data-drop]")?.dataset.drop ?? null;
    const ok = onDrop(zone);
    setOff({ x: 0, y: 0 });
    if (!ok && zone) playSfx("boing");
  };

  return (
    <div
      ref={ref}
      role="button"
      aria-label={label}
      aria-disabled={disabled}
      className={`touch-none select-none ${disabled ? "" : "cursor-grab"} ${className}`}
      style={{
        ...style,
        transform: `translate(${off.x}px, ${off.y}px) scale(${active ? 1.12 : 1})`,
        transition: active ? "none" : "transform .35s cubic-bezier(.3,1.6,.5,1)",
        zIndex: active ? 60 : style?.zIndex,
        filter: active ? "drop-shadow(0 12px 14px rgba(0,0,0,.25))" : undefined,
      }}
      onPointerDown={(e) => {
        if (disabled || drag.current) return;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* 캡처가 안 되는 환경도 있다 */
        }
        drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY };
        setActive(true);
        playSfx("tick");
        onDragStart?.();
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        setOff({ x: e.clientX - d.sx, y: e.clientY - d.sy });
        onMove?.(e.clientX, e.clientY);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {children}
    </div>
  );
}

/** 놓는 칸 */
export function DropZone({ id, children, className = "", style, glow = false }: { id: string; children?: ReactNode; className?: string; style?: CSSProperties; glow?: boolean }) {
  return (
    <div data-drop={id} className={`${className} ${glow ? "drop-glow" : ""}`} style={style}>
      {children}
    </div>
  );
}

/* ---------------- 한 방향으로 쭉 밀기 ---------------- */

/**
 * 손잡이를 정해진 방향으로 밀면 0→1로 차오른다(지퍼·날개 펴기·당기기).
 * 손을 떼도 진행은 남는다(실패 없음). 1이 되면 onDone.
 */
export function SlideHandle({
  dir,
  length,
  onProgress,
  onDone,
  children,
  label,
  className = "",
  style,
}: {
  dir: "left" | "right" | "up" | "down";
  length: number;
  onProgress?: (t: number) => void;
  onDone: () => void;
  children: ReactNode;
  label: string;
  className?: string;
  style?: CSSProperties;
}) {
  const st = useRef<{ id: number; sx: number; sy: number; base: number } | null>(null);
  const [t, setT] = useState(0);
  const done = useRef(false);
  /** 톡으로도 조금씩(세 번이면 끝) */
  const bump = () => {
    if (done.current) return;
    const n = Math.min(1, t + 0.34);
    setT(n);
    onProgress?.(n);
    playSfx("tick");
    if (n >= 1) {
      done.current = true;
      onDone();
    }
  };
  const v = (dx: number, dy: number) => (dir === "left" ? -dx : dir === "right" ? dx : dir === "up" ? -dy : dy);
  const tx = dir === "left" ? -t * length : dir === "right" ? t * length : 0;
  const ty = dir === "up" ? -t * length : dir === "down" ? t * length : 0;
  return (
    <div
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(t * 100)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (done.current) return;
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", " "].includes(e.key)) {
          const n = Math.min(1, t + 0.34);
          setT(n);
          onProgress?.(n);
          if (n >= 1) {
            done.current = true;
            onDone();
          }
        }
      }}
      className={`absolute touch-none select-none ${className}`}
      style={{ ...style, transform: `translate(${tx}px, ${ty}px)` }}
      onPointerDown={(e) => {
        if (done.current || st.current) return;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* noop */
        }
        st.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, base: t };
      }}
      onPointerMove={(e) => {
        const s = st.current;
        if (!s || s.id !== e.pointerId || done.current) return;
        const n = Math.max(0, Math.min(1, s.base + v(e.clientX - s.sx, e.clientY - s.sy) / length));
        setT(n);
        onProgress?.(n);
        if (n >= 0.92) {
          done.current = true;
          setT(1);
          onProgress?.(1);
          st.current = null;
          onDone();
        }
      }}
      onPointerUp={(e) => {
        const s = st.current;
        if (s?.id !== e.pointerId) return;
        st.current = null;
        if (Math.hypot(e.clientX - s.sx, e.clientY - s.sy) < 10) bump();
      }}
      onPointerCancel={() => (st.current = null)}
    >
      {children}
    </div>
  );
}

/* ---------------- 꾹 누르고 있기 ---------------- */

/** 누르고 있는 동안 차오른다(떼면 멈춤, 줄어들지 않음). 다 차면 onDone */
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
    loop();
  };
  const stop = () => {
    holding.current = false;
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
  const p = useRef<{ id: number; x: number; y: number; moved: number } | null>(null);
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
        if (p.current) return;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* noop */
        }
        p.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
      }}
      onPointerMove={(e) => {
        const s = p.current;
        if (!s || s.id !== e.pointerId || done.current) return;
        const d = Math.hypot(e.clientX - s.x, e.clientY - s.y);
        p.current = { ...s, x: e.clientX, y: e.clientY, moved: s.moved + d };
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
        const s = p.current;
        if (s?.id !== e.pointerId) return;
        p.current = null;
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
      onPointerCancel={() => (p.current = null)}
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
 * 끌기가 어려운 아이를 위해 톡으로도 된다(tap):
 * - "pick": 물건을 톡 → 들어 올림 → 놓을 곳을 톡 → 그 자리로 옮겨 놓음(물건을 다시 톡 하면 내려놓기)
 * - { dx, dy }: 톡 한 번이면 그만큼 끈 것으로 친다(고개 돌리기·날개 펴기 같은 한 방향 밀기)
 * - 없으면 예전처럼 톡도 onEnd(거의 0만큼 움직임)로 간다
 */
export function useSvgDrag(
  svg: React.RefObject<SVGSVGElement | null>,
  h: {
    onStart?: (p: SvgDragInfo) => void;
    onMove?: (p: SvgDragInfo) => void;
    onEnd?: (p: SvgDragInfo) => void;
    disabled?: boolean;
    tap?: "pick" | { dx: number; dy: number };
  },
) {
  const st = useRef<{ id: number; sx: number; sy: number; moved: number } | null>(null);
  const latest = useRef(h);
  useEffect(() => {
    latest.current = h;
  });
  /** 톡으로 들고 있는 동안: 다음 톡을 기다리는 리스너 정리 함수 */
  const held = useRef<(() => void) | null>(null);
  useEffect(() => () => held.current?.(), []);
  const toSvg = (cx: number, cy: number) => {
    const m = svg.current?.getScreenCTM();
    if (!m) return { x: cx, y: cy };
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };
  const info = (e: { clientX: number; clientY: number }): SvgDragInfo => {
    const p = toSvg(e.clientX, e.clientY);
    const s = st.current ?? { sx: p.x, sy: p.y };
    return { dx: p.x - s.sx, dy: p.y - s.sy, x: p.x, y: p.y };
  };
  /** 들고 있다가 다음 톡에 놓는다 */
  const hold = (el: Element, sx: number, sy: number) => {
    held.current?.();
    const onDown = (ev: PointerEvent) => {
      cleanup();
      ev.stopPropagation();
      ev.preventDefault();
      const p = toSvg(ev.clientX, ev.clientY);
      const inSvg = svg.current?.contains(ev.target as Node) ?? false;
      const onItem = el.contains(ev.target as Node);
      // 물건을 다시 톡 하거나 장면 밖을 누르면 제자리에 내려놓기
      const i = onItem || !inSvg ? { dx: 0, dy: 0, x: sx, y: sy } : { dx: p.x - sx, dy: p.y - sy, x: p.x, y: p.y };
      latest.current.onMove?.(i);
      latest.current.onEnd?.(i);
    };
    const cleanup = () => {
      document.removeEventListener("pointerdown", onDown, true);
      held.current = null;
    };
    // 지금 이 톡이 끝난 다음부터 받는다
    setTimeout(() => document.addEventListener("pointerdown", onDown, true), 0);
    held.current = cleanup;
  };
  return {
    style: { touchAction: "none" as const, cursor: h.disabled ? "default" : "grab" },
    onPointerDown: (e: React.PointerEvent<SVGElement>) => {
      if (h.disabled || st.current) return;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
      const p = toSvg(e.clientX, e.clientY);
      st.current = { id: e.pointerId, sx: p.x, sy: p.y, moved: 0 };
      h.onStart?.(info(e));
    },
    onPointerMove: (e: React.PointerEvent<SVGElement>) => {
      if (!st.current || st.current.id !== e.pointerId) return;
      const i = info(e);
      st.current.moved = Math.max(st.current.moved, Math.hypot(i.dx, i.dy));
      h.onMove?.(i);
    },
    onPointerUp: (e: React.PointerEvent<SVGElement>) => {
      const s = st.current;
      if (!s || s.id !== e.pointerId) return;
      const i = info(e);
      st.current = null;
      const tapped = Math.max(s.moved, Math.hypot(i.dx, i.dy)) < TAP_MOVE;
      if (tapped && h.tap === "pick") {
        hold(e.currentTarget, s.sx, s.sy);
        return;
      }
      if (tapped && h.tap && h.tap !== "pick") {
        const g = h.tap;
        const t = { dx: g.dx, dy: g.dy, x: s.sx + g.dx, y: s.sy + g.dy };
        h.onMove?.(t);
        h.onEnd?.(t);
        return;
      }
      h.onEnd?.(i);
    },
    onPointerCancel: (e: React.PointerEvent<SVGElement>) => {
      if (!st.current || st.current.id !== e.pointerId) return;
      const i = info(e);
      st.current = null;
      h.onEnd?.(i);
    },
  };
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
