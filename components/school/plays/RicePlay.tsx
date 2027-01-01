"use client";

import { useRef } from "react";
import { playSfx } from "@/lib/sfx";
import type { LabProps } from "../LabPlay";
import { ball, CANVAS, emojiAt, spotIn, useScene } from "./useScene";

/** 작은 것부터 붙는다. size가 주먹밥 반지름보다 작으면 착! */
const THINGS: [string, number, number, number][] = [
  ["🟡", 0.3, 0.2, 9], ["🫛", 0.7, 0.3, 10], ["🌽", 0.2, 0.55, 13], ["🥕", 0.78, 0.6, 16], ["🧀", 0.45, 0.82, 19], ["🥄", 0.14, 0.82, 23],
  ["🧦", 0.85, 0.85, 27], ["🍳", 0.86, 0.14, 32], ["🎩", 0.14, 0.14, 38], ["🪑", 0.5, 0.1, 46], ["🐯", 0.55, 0.48, 56],
];
const SAY: Record<string, string> = { "🥕": "당근이 착! 아삭아삭!", "🧦": "포항항! 양말은 먹는 거 아니야!", "🎩": "앗, 내 모자! 모자까지 붙었어!", "🪑": "의자도 붙었다! 주먹밥이 집채만 해!", "🐯": "어흥! 나 여기 붙었어! 간지러워!" };

/** 끌면 데굴데굴 구르며 커진다. 아직 큰 물건에는 통! 하고 튕기기만 한다 */
export default function RicePlay({ tell, enough }: LabProps) {
  const cv = useRef<HTMLCanvasElement>(null);
  const s = useRef({ x: -1, y: -1, r: 15, turn: 0, aim: null as { x: number; y: number } | null, stuck: [] as { e: string; a: number; far: number; size: number }[], free: THINGS.map(([e, x, y, size]) => ({ e, x, y, size, on: true, hop: 0 })), bump: 0 });
  useScene(cv, (c, w, h, dt, t) => {
    const q = s.current;
    if (q.x < 0) [q.x, q.y] = [w / 2, h * 0.64];
    const K = Math.min(w, h) / 380;
    if (q.aim) {
      const dx = q.aim.x - q.x;
      const dy = q.aim.y - q.y;
      const d = Math.hypot(dx, dy);
      const go = Math.min(d, dt * 420);
      if (d > 2) {
        q.x += (dx / d) * go;
        q.y += (dy / d) * go;
        q.turn += ((dx >= 0 ? 1 : -1) * go) / q.r;
        q.r = Math.min(58, q.r + go * 0.0035);
      }
    }
    const R = q.r * K;
    q.x = Math.max(R, Math.min(w - R, q.x));
    q.y = Math.max(R, Math.min(h - R, q.y));
    // 식탁 무늬
    c.fillStyle = "#FFF9DB";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#FFEC99";
    for (let i = 0; i * 64 < w + h; i++) c.fillRect(i * 64, 0, 30, h);
    q.bump = Math.max(0, q.bump - dt);
    const next = q.free.find((f) => f.on);
    for (const f of q.free) {
      if (!f.on) continue;
      f.hop = Math.max(0, f.hop - dt * 2);
      const fx = f.x * w;
      const fy = f.y * h;
      if (f === next) ball(c, fx, fy, (f.size + 16) * K + Math.sin(t * 5) * 4, "rgba(255,212,59,.45)");
      emojiAt(c, f.e, fx, fy - Math.sin(f.hop * Math.PI) * 26, Math.max(30, f.size * 2.1 * K), Math.sin(t * 2 + f.x * 9) * 0.1);
      if (Math.hypot(fx - q.x, fy - q.y) > R + f.size * K) continue;
      if (f.size <= q.r + 4) {
        f.on = false;
        q.stuck.push({ e: f.e, a: Math.atan2(fy - q.y, fx - q.x) - q.turn, far: 0.8, size: f.size });
        q.r = Math.min(58, Math.max(q.r + 3.5, f.size + 4));
        playSfx("pop", Math.min(7, q.stuck.length));
        playSfx(f.e === "🐯" ? "cheer" : "nom");
        if (SAY[f.e]) tell(SAY[f.e], f.e === "🐯" ? "hotteok" : undefined);
        if (f.e === "🎩") enough();
        if (f.e === "🐯") playSfx("fanfare");
      } else if (!q.bump) {
        q.bump = 0.5;
        f.hop = 1;
        playSfx("boing");
      }
    }
    ball(c, q.x + 5, q.y + R * 0.3, R, "rgba(120,80,40,.18)");
    ball(c, q.x, q.y, R, "#FFFFFF", "#DEE2E6");
    c.save();
    c.beginPath();
    c.arc(q.x, q.y, R, 0, Math.PI * 2);
    c.clip();
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4 + q.turn;
      const far = R * Math.sqrt(i / 22);
      c.fillStyle = "#F1F3F5";
      c.beginPath();
      c.ellipse(q.x + Math.cos(a) * far, q.y + Math.sin(a) * far, R * 0.13, R * 0.07, a, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#343A40";
    c.translate(q.x, q.y);
    c.rotate(q.turn);
    c.fillRect(-R * 0.42, R * 0.3, R * 0.84, R);
    c.restore();
    for (const k of q.stuck) emojiAt(c, k.e, q.x + Math.cos(k.a + q.turn) * R * k.far, q.y + Math.sin(k.a + q.turn) * R * k.far, Math.max(20, k.size * 1.7 * K), k.a + q.turn);
    for (const k of [-1, 1]) ball(c, q.x + k * R * 0.28, q.y - R * 0.1, Math.max(2.5, R * 0.1), "#2B2140");
    if (!q.aim && q.stuck.length === 0) emojiAt(c, "👆", q.x + 26 + Math.sin(t * 3) * 24, q.y + 50, 46);
  });
  const aim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    s.current.aim = spotIn(e);
  };
  return (
    <canvas
      ref={cv}
      onPointerDown={(e) => {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* 이미 놓은 손가락 */
        }
        aim(e);
      }}
      onPointerMove={(e) => s.current.aim && (e.buttons > 0 || e.pointerType === "touch") && aim(e)}
      className={`${CANVAS} touch-none`}
      role="img"
      aria-label="식탁 위 주먹밥. 끌면 굴러가며 커져요"
    />
  );
}
