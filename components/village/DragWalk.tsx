"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { trackPointer } from "@/lib/pointer";
import { useCinema } from "./cinema";
import { endTravel, player, useVillageUi } from "./playerState";
import { useStoryUi } from "./storyUi";

/** 조이스틱 반지름(px) */
const MAX = 56;

/** 마을 화면을 끌면 그쪽으로 걸어간다(톡 누르기는 그대로 3D가 받는다) */
export default function DragWalk({ children }: { children: ReactNode }) {
  const stop = useRef<(() => void) | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const end = () => {
    stop.current = null;
    player.stick = null;
    setStick(null);
  };
  useEffect(
    () => () => {
      stop.current?.();
      player.stick = null;
    },
    [],
  );
  return (
    <div
      className="absolute inset-0 select-none"
      style={{ touchAction: "none" }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (stop.current && !e.isPrimary) return;
        stop.current?.();
        end();
        const x = e.clientX;
        const y = e.clientY;
        let moved = false;
        stop.current = trackPointer(e.pointerId, {
          move: (p) => {
            let dx = p.clientX - x;
            let dy = p.clientY - y;
            const len = Math.hypot(dx, dy);
            if (!moved && len < 12) return;
            if (useStoryUi.getState().talk || useCinema.getState().shot !== null) {
              if (moved) {
                player.stick = null;
                setStick(null);
              }
              return;
            }
            if (!moved) {
              moved = true;
              player.path = [];
              player.onArrive = null;
              endTravel();
              useVillageUi.getState().markWalked();
            }
            if (len > MAX) {
              dx *= MAX / len;
              dy *= MAX / len;
            }
            player.stick = len < 6 ? null : [dx / MAX, dy / MAX];
            setStick({ x, y, dx, dy });
          },
          up: end,
          cancel: end,
        });
      }}
    >
      {children}
      {stick && (
        <div aria-hidden className="pointer-events-none absolute size-32 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white/70 bg-white/25" style={{ left: stick.x, top: stick.y }}>
          <span className="absolute top-1/2 left-1/2 size-14 rounded-full bg-white/90 shadow-lg" style={{ transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))` }} />
        </div>
      )}
    </div>
  );
}
