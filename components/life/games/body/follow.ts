"use client";

import { useRef, useState } from "react";
import { follow, type Pt } from "@/lib/shapes";
import { useSoftSfx, useSvgDraw, type SvgRef } from "./parts";

type State = { id: string; at: number; ink: Pt[][] };

/**
 * 길 따라가기. pts: 길의 점들, stops: 멈춤 자리(꼭짓점)의 번호들.
 * 손을 떼었다가 이어 가도 되고, 톡 하면 다음 멈춤 자리까지 간다.
 * id가 바뀌면 처음부터.
 */
export function useFollow(svg: SvgRef, h: { id: string; pts: Pt[]; stops: number[]; disabled: boolean; reach?: number; onStop?: (stop: number) => void; onDone: () => void }) {
  const soft = useSoftSfx(180);
  const [st, setSt] = useState<State>({ id: h.id, at: 0, ink: [] });
  const live = useRef<State>({ id: h.id, at: 0, ink: [] });
  const cur = st.id === h.id ? st : { id: h.id, at: 0, ink: [] };
  const end = h.pts.length - 1;

  const read = (): State => (live.current.id === h.id ? live.current : { id: h.id, at: 0, ink: [] });
  const save = (n: State) => {
    const before = read().at;
    live.current = n;
    setSt(n);
    if (n.at === before) return;
    h.stops.forEach((s, i) => {
      if (s > before && s <= n.at && s < end) h.onStop?.(i);
    });
    if (n.at >= end) h.onDone();
  };

  const drag = useSvgDraw(svg, {
    disabled: h.disabled || cur.at >= end,
    onPoint: (p, prev) => {
      if (h.disabled) return;
      const s = read();
      if (s.at >= end) return;
      const ink = prev && s.ink.length ? [...s.ink.slice(0, -1), [...s.ink[s.ink.length - 1], p]] : [...s.ink, [p]];
      if (prev) soft("scribble");
      save({ id: h.id, at: prev ? follow(h.pts, s.at, prev, p, h.reach) : s.at, ink });
    },
    onTap: () => {
      const s = read();
      if (h.disabled || s.at >= end) return;
      const next = h.stops.find((x) => x > s.at) ?? end;
      soft("scribble");
      // 톡으로 간 길은 곧은 선으로 이어 준다(방금 찍힌 점은 지운다)
      save({ id: h.id, at: next, ink: [...s.ink.filter((k) => k.length > 1), h.pts.slice(s.at, next + 1)] });
    },
  });

  const finish = () => {
    const s = read();
    if (s.at < end) live.current = { id: h.id, at: end, ink: [...s.ink, h.pts.slice(s.at)] };
    setSt(live.current);
  };
  const nextStop = h.stops.find((x) => x > cur.at) ?? end;
  return {
    drag: { ...drag, "data-path": h.disabled || cur.at >= end ? undefined : h.pts.slice(cur.at).map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(" ") },
    at: cur.at,
    ink: cur.ink,
    nextStop,
    done: cur.at >= end,
    finish,
  };
}
