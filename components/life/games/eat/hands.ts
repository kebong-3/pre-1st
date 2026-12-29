"use client";

/**
 * 먹기 손놀이에서 함께 쓰는 손동작.
 * 모두 kit.tsx의 useSvgDrag 위에 얹는다(손가락 하나, 창 전체에서 추적). 끌기가 어려우면 톡으로도 끝까지 된다.
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { inRect, useSvgDrag } from "../../kit";
import { playSfx, type Sfx } from "@/lib/sfx";

export type Pt = [number, number];
export type Rect = [number, number, number, number];
type Svg = RefObject<SVGSVGElement | null>;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const centerOf = (r: Rect): Pt => [r[0] + r[2] / 2, r[1] + r[3] / 2];

/** 단계마다 처음 값으로 돌아가는 값 */
export function useStepValue<T>(step: number, init: T): [T, (v: T) => void] {
  const [st, set] = useState<{ step: number; v: T }>({ step: -1, v: init });
  return [st.step === step ? st.v : init, (v: T) => set({ step, v })];
}

/** 조금 뒤에 하기(화면을 나가면 모두 취소) */
export function useLater() {
  const ts = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => ts.current.forEach(clearTimeout), []);
  return useCallback((fn: () => void, ms: number) => {
    ts.current.push(setTimeout(fn, ms));
  }, []);
}

/** 손을 움직이는 동안 드르륵 이어지는 소리(너무 촘촘하지 않게) */
export function useMoveSfx(gap = 170) {
  const last = useRef(0);
  return (kind: Sfx) => {
    const now = performance.now();
    if (now - last.current < gap) return;
    last.current = now;
    playSfx(kind);
  };
}

/* ---------------- 한쪽으로 당기기(뗐다가 이어서 해도 된다) ---------------- */

const UNIT: Record<"left" | "right" | "up" | "down", Pt> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/**
 * 뜯기·밀기처럼 조금씩 나아가는 동작. 손을 떼도 지금까지 한 만큼은 남는다.
 * onPull(t, speed): t는 0~1, speed는 초당 움직인 거리(viewBox 단위). onWrong: 다른 쪽으로 당겼을 때(한 번 끌 때 한 번)
 */
export function usePull(
  svg: Svg,
  h: {
    dir: "left" | "right" | "up" | "down";
    length: number;
    value: number;
    disabled: boolean;
    tapStep?: number;
    onPull: (t: number, speed: number) => void;
    onWrong?: () => void;
    onDone: () => void;
  },
) {
  const g = useRef({ base: 0, best: 0, done: false, wrong: false, at: 0, t: 0 });
  const [ux, uy] = UNIT[h.dir];
  const go = (t: number, speed: number) => {
    const m = g.current;
    if (m.done || t <= m.best) return;
    m.best = Math.min(1, t);
    h.onPull(m.best, speed);
    if (m.best >= 1) {
      m.done = true;
      h.onDone();
    }
  };
  return useSvgDrag(svg, {
    disabled: h.disabled,
    tap: () => null,
    onStart: () => {
      g.current = { base: h.value, best: h.value, done: false, wrong: false, at: 0, t: performance.now() };
    },
    onMove: ({ dx, dy }) => {
      const m = g.current;
      const along = dx * ux + dy * uy;
      const off = Math.abs(dx * uy) + Math.abs(dy * ux);
      const now = performance.now();
      const speed = Math.max(0, ((along - m.at) / Math.max(8, now - m.t)) * 1000);
      m.at = along;
      m.t = now;
      if (!m.wrong && h.onWrong && (along < -34 || (off > 60 && along < 24))) {
        m.wrong = true;
        h.onWrong();
      }
      go(m.base + along / h.length, speed);
    },
    onEnd: ({ dx, dy }) => {
      // 톡 하면 조금 나아간다
      if (Math.hypot(dx, dy) < 9) go(g.current.base + (h.tapStep ?? 0.34), 0);
    },
  });
}

/* ---------------- 빙글빙글 돌리기 ---------------- */

/** 가운데(cx, cy)를 두고 돌린 만큼(도) 알려 준다. 톡 하면 onTap */
export function useTurn(svg: Svg, h: { cx: number; cy: number; disabled: boolean; onStart?: () => void; onTurn: (deg: number) => void; onTap: () => void }) {
  const g = useRef({ a: 0, moved: 0 });
  const angle = (p: { x: number; y: number }) => (Math.atan2(p.y - h.cy, p.x - h.cx) * 180) / Math.PI;
  return useSvgDrag(svg, {
    disabled: h.disabled,
    onStart: (p) => {
      g.current = { a: angle(p), moved: 0 };
      h.onStart?.();
    },
    onMove: (p) => {
      const a = angle(p);
      let d = a - g.current.a;
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      g.current.a = a;
      g.current.moved += Math.abs(d);
      // 한가운데를 지나가며 휙 뒤집힌 것은 돌린 것으로 치지 않는다
      if (Math.abs(d) < 70) h.onTurn(d);
    },
    onEnd: (p) => {
      if (g.current.moved < 5 && Math.hypot(p.dx, p.dy) < 9) h.onTap();
    },
  });
}

/* ---------------- 문지르기 ---------------- */

/** 장면 위를 문지른 만큼 찬다. 톡톡 두드려도 여섯 번이면 끝 */
export function useRub(svg: Svg, h: { need: number; value: number; disabled: boolean; onRub: (t: number, p: { x: number; y: number }) => void; onDone: () => void }) {
  const g = useRef({ x: 0, y: 0, t: 0, done: false });
  const add = (d: number, p: { x: number; y: number }) => {
    const m = g.current;
    if (m.done) return;
    m.t = Math.min(1, m.t + d);
    h.onRub(m.t, p);
    if (m.t >= 0.999) {
      m.done = true;
      h.onDone();
    }
  };
  return useSvgDrag(svg, {
    disabled: h.disabled,
    onStart: (p) => {
      g.current = { x: p.x, y: p.y, t: h.value, done: false };
    },
    onMove: (p) => {
      const d = Math.hypot(p.x - g.current.x, p.y - g.current.y);
      g.current.x = p.x;
      g.current.y = p.y;
      add(Math.min(d, 60) / h.need, p);
    },
    onEnd: (p) => {
      if (Math.hypot(p.dx, p.dy) < 9 && g.current.t - h.value < 0.05) add(1 / 6, p);
    },
  });
}

/* ---------------- 떠서(집어서) 입으로 ---------------- */

/**
 * 숟가락·젓가락 끝을 음식에 대면 담기고, 입에 대면 먹는다.
 * 끝(x, y)이 닿아도 되고, 손가락을 그 자리에 놓아도 된다. 놓으면 그 자리에 가만히 있어서 나눠 옮겨도 된다.
 * 톡 → 음식 톡 → 다시 톡 → 입 톡 으로도 된다.
 */
export function useFeed(
  svg: Svg,
  h: {
    active: boolean;
    /** 숟가락 끝이 처음 있는 곳 */
    home: Pt;
    food: Rect;
    mouth: Pt;
    /** 몇 번 먹으면 끝인지 */
    count: number;
    /** 담겼다(i번째). false를 돌려주면 담기지 않는다 */
    onLoad: (i: number) => void;
    onBite: (i: number) => void;
    onDone: () => void;
    /** 빈 숟가락을 입에 가져갔다 */
    onEmpty?: () => void;
    /** 담긴 채로 옮기는 중(0 음식 ~ 1 입). true를 돌려주면 떨어뜨린다 */
    onCarry?: (t: number, i: number, at: Pt) => boolean;
    /** 너무 세게 움직였다 */
    onShake?: () => void;
  },
) {
  type S = { x: number; y: number; loaded: boolean; bites: number; tilt: number };
  const [st, setSt] = useState<S>({ x: h.home[0], y: h.home[1], loaded: false, bites: 0, tilt: 0 });
  const cur = useRef<S>(st);
  const g = useRef({ x: 0, y: 0, lx: 0, ly: 0, t: 0, still: true, told: false, shook: 0 });
  const put = (p: Partial<S>) => {
    cur.current = { ...cur.current, ...p };
    setSt(cur.current);
  };
  const distMouth = (x: number, y: number) => Math.hypot(x - h.mouth[0], y - h.mouth[1]);
  const [fx, fy] = centerOf(h.food);
  const span = Math.max(1, Math.hypot(fx - h.mouth[0], fy - h.mouth[1]));

  const load = () => {
    if (cur.current.loaded || cur.current.bites >= h.count) return;
    put({ loaded: true });
    h.onLoad(cur.current.bites);
  };
  const bite = () => {
    const i = cur.current.bites;
    if (!cur.current.loaded || i >= h.count) return;
    put({ loaded: false, bites: i + 1 });
    h.onBite(i);
    if (i + 1 >= h.count) h.onDone();
  };
  const touch = (x: number, y: number, pad: number) => {
    if (!cur.current.loaded) {
      if (inRect({ x, y }, h.food, pad)) load();
      else if (!g.current.told && distMouth(x, y) < 40 && h.onEmpty && cur.current.bites < h.count) {
        g.current.told = true;
        h.onEmpty();
      }
      return;
    }
    if (h.onCarry?.(clamp(1 - distMouth(x, y) / span), cur.current.bites, [x, y])) {
      // 떨어뜨린 뒤에도 손은 그대로 이어서 다시 뜰 수 있다
      g.current.told = true;
      put({ loaded: false });
      return;
    }
    if (distMouth(x, y) < 44 + pad) bite();
  };
  const drag = useSvgDrag(svg, {
    disabled: !h.active,
    tap: "pick",
    onStart: (p) => {
      g.current = { x: cur.current.x, y: cur.current.y, lx: p.x, ly: p.y, t: performance.now(), still: true, told: false, shook: 0 };
      playSfx("tick");
    },
    onMove: (p) => {
      const m = g.current;
      const now = performance.now();
      const jump = Math.hypot(p.x - m.lx, p.y - m.ly);
      // 들고 있다가 다른 곳을 톡 했다: 숟가락 끝이 그 자리로
      const tapped = m.still && jump > 45 && now - m.t > 120;
      if (!tapped && Math.hypot(p.dx, p.dy) > 9) m.still = false;
      const x = tapped ? p.x : m.x + p.dx;
      const y = tapped ? p.y : m.y + p.dy;
      const v = (jump / Math.max(8, now - m.t)) * 1000;
      const vx = ((p.x - m.lx) / Math.max(8, now - m.t)) * 1000;
      m.lx = p.x;
      m.ly = p.y;
      m.t = now;
      put({ x: clamp(x, 10, 390), y: clamp(y, 20, 450), tilt: clamp(vx / 60, -14, 14) });
      if (cur.current.loaded && v > 1500 && !tapped && now - m.shook > 700) {
        m.shook = now;
        h.onShake?.();
      }
      touch(x, y, 0);
    },
    onCancel: () => put({ tilt: 0 }),
    onEnd: (p) => {
      put({ tilt: 0 });
      // 손가락을 음식이나 입 위에 놓았으면 그것도 된 것
      if (Math.hypot(p.dx, p.dy) > 20) touch(p.x, p.y, 10);
    },
  });
  /** 입이 벌어지는 정도: 담긴 숟가락이 가까울수록 크게 */
  const near = st.loaded ? clamp(1 - (distMouth(st.x, st.y) - 50) / 130) : 0;
  const gaze = { x: clamp((st.x - h.mouth[0]) / 120, -1, 1), y: clamp((st.y - h.mouth[1]) / 120, -1, 1) };
  return { ...st, near, gaze, drag };
}
