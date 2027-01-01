"use client";

import { useRef, useState } from "react";
import { playSfx, type Sfx } from "@/lib/sfx";
import type { LabProps } from "../LabPlay";
import { ball, CANVAS, emojiAt, spotIn, useScene } from "./useScene";

/** 악기 여섯. 지휘 막대가 지나가면 다음 음을 낸다(가락은 우리가 지은 것) */
const BAND: { e: string; sfx: Sfx; x: number; y: number }[] = [
  { e: "🎹", sfx: "piano", x: 0.2, y: 0.26 },
  { e: "🥁", sfx: "drum", x: 0.52, y: 0.18 },
  { e: "🎺", sfx: "toot", x: 0.82, y: 0.3 },
  { e: "🔔", sfx: "xylo", x: 0.2, y: 0.66 },
  { e: "🎻", sfx: "piano", x: 0.5, y: 0.54 },
  { e: "🪇", sfx: "clap", x: 0.82, y: 0.7 },
];
const TUNE = [0, 2, 4, 2, 5, 4, 2, 4, 1, 3, 5, 3, 6, 5, 4, 7, 4, 2, 4, 5, 7, 5, 4, 0];
type Note = { x: number; y: number; vx: number; vy: number; e: string; life: number };

export default function BandPlay({ tell, enough }: LabProps) {
  const cv = useRef<HTMLCanvasElement>(null);
  const s = useRef({ hop: BAND.map(() => 0), last: -1, at: 0, n: 0, notes: [] as Note[], stick: null as { x: number; y: number } | null, trail: [] as { x: number; y: number }[] });
  const [n, setN] = useState(0);

  useScene(cv, (c, w, h, dt, t) => {
    const q = s.current;
    const wild = Math.min(1, q.n / TUNE.length);
    c.fillStyle = "#FFE8CC";
    c.fillRect(0, h * 0.82, w, h * 0.18);
    BAND.forEach((b, i) => {
      q.hop[i] = Math.max(0, q.hop[i] - dt * 2.2);
      const k = q.hop[i];
      // 신이 날수록 악기가 커지고 빙글 돈다
      const size = Math.min(w, h) * (0.2 + wild * 0.07) * (1 + k * 0.45);
      const x = b.x * w + Math.sin(t * 2 + i) * wild * 18;
      const y = b.y * h - Math.sin(k * Math.PI) * (40 + wild * 60);
      ball(c, x, b.y * h + size * 0.55, size * 0.34, "rgba(120,80,40,.16)");
      emojiAt(c, b.e, x, y, size, Math.sin(k * 9) * 0.5 + (wild > 0.6 ? k * Math.PI * 2 : 0));
    });
    for (const m of q.notes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.vy += 60 * dt;
      m.life -= dt;
      c.globalAlpha = Math.max(0, Math.min(1, m.life));
      emojiAt(c, m.e, m.x, m.y, 34, Math.sin(m.life * 8) * 0.4);
      c.globalAlpha = 1;
    }
    q.notes = q.notes.filter((m) => m.life > 0);
    // 지휘 막대와 반짝이는 꼬리
    q.trail.forEach((p, i) => ball(c, p.x, p.y, (i / q.trail.length) * 11, `hsla(${(i * 24 + t * 90) % 360},95%,65%,.7)`));
    if (q.trail.length && (!q.stick || q.trail.length > 16)) q.trail.shift();
    const p = q.stick ?? { x: w / 2 + Math.sin(t * 2) * w * 0.3, y: h * 0.88 };
    c.strokeStyle = "#8A5A3C";
    c.lineWidth = 9;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.lineTo(p.x + 34, p.y + 52);
    c.stroke();
    ball(c, p.x, p.y, 10, "#FFD43B", "#FFFFFF");
  });

  const wave = (e: React.PointerEvent<HTMLCanvasElement>, first: boolean) => {
    const q = s.current;
    if (!first && !q.stick) return;
    const p = spotIn(e);
    q.stick = p;
    q.trail.push(p);
    const r = e.currentTarget.getBoundingClientRect();
    const near = BAND.findIndex((b) => Math.hypot(b.x * r.width - p.x, b.y * r.height - p.y) < Math.min(r.width, r.height) * 0.17);
    if (near < 0) {
      q.last = -1;
      return;
    }
    const now = performance.now();
    if ((near === q.last && !first) || now - q.at < 90) return;
    q.last = near;
    q.at = now;
    q.hop[near] = 1;
    const b = BAND[near];
    playSfx(b.sfx, TUNE[q.n % TUNE.length]);
    if (b.sfx !== "xylo" && b.sfx !== "piano") playSfx("xylo", TUNE[q.n % TUNE.length]);
    for (let i = 0; i < 2 + Math.floor(q.n / 8); i++) q.notes.push({ x: b.x * r.width, y: b.y * r.height, vx: (Math.random() - 0.5) * 220, vy: -90 - Math.random() * 160, e: "🎵🎶⭐💛".match(/./gu)![Math.floor(Math.random() * 4)], life: 1.5 });
    q.n++;
    setN(q.n);
    if (q.n === 8) tell("우와, 노래가 된다! 더 빨리, 더 빨리!");
    else if (q.n === 16) tell("악기들이 커지고 있어! 빙글빙글!");
    else if (q.n === TUNE.length) {
      playSfx("fanfare");
      tell("딸꾹? 지금 누가 딸꾹 했어! 나팔인가?");
      enough();
    }
  };
  const drop = () => {
    s.current.stick = null;
    s.current.last = -1;
  };
  return (
    <div className="flex h-full flex-col gap-2">
      <canvas
        ref={cv}
        onPointerDown={(e) => {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* 이미 놓은 손가락 */
          }
          wave(e, true);
        }}
        onPointerMove={(e) => wave(e, false)}
        onPointerUp={drop}
        onPointerCancel={drop}
        className={`${CANVAS} min-h-0 flex-1 touch-none`}
        role="img"
        aria-label="악기 여섯. 손가락으로 저으면 소리가 나요"
      />
      <p className="font-display text-center text-xl text-amber-900" aria-hidden>
        {"🎵".repeat(Math.min(8, Math.ceil(n / 3))) || "휘휘~"}
      </p>
    </div>
  );
}
