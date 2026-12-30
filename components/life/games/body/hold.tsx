"use client";

/** 꾹 누르기 단추와 두 줄 나누기: 말하기 놀이(SayGame)와 듣기 놀이(HearGame)가 함께 쓴다 */
import { useEffect, useRef, useState } from "react";
import { playSfx } from "@/lib/sfx";
import { T } from "./parts";

/** 열여섯 글자가 넘으면 가운데 띄어쓰기에서 두 줄로 */
export function wrap(t: string): string[] {
  if (t.length <= 15) return [t];
  const mid = t.length / 2;
  const cut = [...t].reduce((b, c, i) => (c === " " && Math.abs(i - mid) < Math.abs(b - mid) ? i : b), 0);
  return cut ? [t.slice(0, cut), t.slice(cut + 1)] : [t];
}

export type Hold = { v: number; down: () => void; up: () => void; tap: () => void };
/** 꾹 누르기: 누르는 동안 v가 0→1. 짧게 여러 번 눌러도 쌓여서 똑같이 된다 */
export function useHold({ on, full, enough, onLetGo, sound }: { on: boolean; full: number; enough: number; onLetGo: () => void; sound: "gulp" | "tick" }): Hold {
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

export function HoldButton({ hold, emoji, label, color }: { hold: Hold; emoji: string; label: string; color: string }) {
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
