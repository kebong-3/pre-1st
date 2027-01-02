"use client";

import { useRef } from "react";
import { flickStep, type Stone } from "@/lib/labs";
import { playSfx } from "@/lib/sfx";
import type { LabProps } from "../LabPlay";
import { ball, CANVAS, emojiAt, spotIn, useScene } from "./useScene";

const PAD = 26;
const HOME = [-0.28, 0, 0.28];
const line = (round: number, w: number, h: number): Stone[] => {
  const foe = (x: number, y: number, r: number): Stone => ({ x: w * x, y: h * y, vx: 0, vy: 0, r, mine: false });
  if (round === 0) return [foe(0.3, 0.3, 24), foe(0.5, 0.24, 24), foe(0.7, 0.3, 24)];
  if (round === 1) return [foe(0.24, 0.34, 20), foe(0.4, 0.22, 20), foe(0.6, 0.22, 20), foe(0.76, 0.34, 20), foe(0.5, 0.4, 30)];
  return [foe(0.5, 0.3, 64)];
};

/** 알까기: 내 돌을 손가락으로 쓱 밀면 그쪽으로 날아가 까만 돌을 판 밖으로 통! 내 돌은 떨어져도 다시 걸어 들어온다. 상대 차례·승패 없음 */
export default function FlickPlay({ tell, enough }: LabProps) {
  const cv = useRef<HTMLCanvasElement>(null);
  const s = useRef({ stones: [] as Stone[], round: 0, drag: null as { i: number; x: number; y: number } | null, gone: [] as { x: number; y: number; vx: number; vy: number; r: number; a: number; mine: boolean }[], wait: 0, shake: 0, hits: 0 });
  const mine = (w: number, h: number): Stone[] => HOME.map((k) => ({ x: w * (0.5 + k), y: h * 0.8, vx: 0, vy: 0, r: 26, mine: true }));

  useScene(cv, (c, w, h, dt, t) => {
    const q = s.current;
    if (!q.stones.length) q.stones = [...line(q.round, w, h), ...mine(w, h)];
    const box = { x0: PAD, y0: PAD, x1: w - PAD, y1: h - PAD };
    const bumps = flickStep(q.stones, dt);
    if (bumps > 60) {
      playSfx("tick");
      q.shake = Math.min(1, q.shake + bumps / 900);
      if (bumps > 380) playSfx("knock");
    }
    q.shake = Math.max(0, q.shake - dt * 3);
    q.stones = q.stones.filter((p) => {
      if (p.x > box.x0 - 4 && p.x < box.x1 + 4 && p.y > box.y0 - 4 && p.y < box.y1 + 4) return true;
      q.gone.push({ x: p.x, y: p.y, vx: p.vx * 0.5, vy: -260, r: p.r, a: 0, mine: p.mine });
      playSfx(p.mine ? "slide" : "pop");
      if (p.mine) tell("앗, 내 돌도 퐁당! 괜찮아, 금방 걸어온단다.");
      else if (p.r > 50) {
        // 대장 돌은 터지며 꼬마 돌이 우르르
        for (let i = 0; i < 16; i++) q.gone.push({ x: p.x, y: p.y, vx: Math.cos(i) * 260, vy: -300 - (i % 5) * 80, r: 9, a: i, mine: i % 2 === 0 });
        playSfx("fanfare");
      }
      return false;
    });
    if (q.drag && !q.stones[q.drag.i]?.mine) q.drag = null;
    const still = q.stones.every((p) => Math.hypot(p.vx, p.vy) < 12);
    if (still && q.stones.filter((p) => p.mine).length < 3 && !q.drag) {
      for (const k of HOME) {
        const x = w * (0.5 + k);
        if (q.stones.filter((p) => p.mine).length < 3 && q.stones.every((p) => Math.hypot(p.x - x, p.y - h * 0.8) > p.r + 28)) q.stones.push({ x, y: h * 0.8, vx: 0, vy: 0, r: 26, mine: true });
      }
    }
    if (!q.stones.some((p) => !p.mine)) {
      q.wait += dt;
      if (q.wait > 1.3) {
        q.wait = 0;
        q.round++;
        q.drag = null;
        if (q.round === 1) tell("허허, 잘하는구나! 이번에는 다섯이 왔네.");
        else if (q.round === 2) tell("쿵! 대장 돌이 나타났다! 여러 번 밀어 보렴.");
        else {
          tell("펑! 대장 돌이 꼬마 돌로 쪼개졌네! 하하하!");
          enough();
        }
        q.round %= 3;
        q.stones = [...line(q.round, w, h), ...mine(w, h)];
        playSfx("magic");
      }
    }
    c.save();
    c.translate(Math.sin(t * 70) * q.shake * 7, 0);
    // 나무 판
    c.fillStyle = "#E8B468";
    c.beginPath();
    c.roundRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0, 24);
    c.fill();
    c.strokeStyle = "#B9824A";
    c.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      const x = box.x0 + ((box.x1 - box.x0) * i) / 6;
      const y = box.y0 + ((box.y1 - box.y0) * i) / 6;
      c.beginPath();
      c.moveTo(x, box.y0 + 10);
      c.lineTo(x, box.y1 - 10);
      c.moveTo(box.x0 + 10, y);
      c.lineTo(box.x1 - 10, y);
      c.stroke();
    }
    const face = (x: number, y: number, r: number, own: boolean, fast: boolean) => {
      ball(c, x, y + r * 0.16, r, "rgba(70,40,10,.3)");
      ball(c, x, y, r, own ? "#FFFFFF" : "#343A40", own ? "#CED4DA" : "#151A1E");
      const e = own ? "#2B2140" : "#FFFFFF";
      for (const k of [-1, 1]) ball(c, x + k * r * 0.34, y - r * 0.12, r * (fast ? 0.2 : 0.12), e);
      c.strokeStyle = e;
      c.lineWidth = Math.max(2, r * 0.08);
      c.beginPath();
      if (fast) c.arc(x, y + r * 0.36, r * 0.16, 0, Math.PI * 2);
      else c.arc(x, y + r * 0.16, r * 0.26, 0.2, Math.PI - 0.2);
      c.stroke();
    };
    q.stones.forEach((p, i) => {
      const held = q.drag?.i === i;
      if (p.mine && still && !q.drag) {
        c.strokeStyle = `rgba(255,212,59,${0.6 + Math.sin(t * 5) * 0.35})`;
        c.lineWidth = 5;
        c.beginPath();
        c.arc(p.x, p.y, p.r + 7, 0, Math.PI * 2);
        c.stroke();
      }
      face(p.x, p.y, p.r * (held ? 1.12 : 1), p.mine, Math.hypot(p.vx, p.vy) > 130);
    });
    if (q.drag) {
      const p = q.stones[q.drag.i];
      const dx = q.drag.x - p.x;
      const dy = q.drag.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 14) for (let i = 1; i <= 6; i++) ball(c, p.x + (dx * i * 1.6) / 6, p.y + (dy * i * 1.6) / 6, 9 - i, "#FF6B6B");
    }
    for (const g of q.gone) {
      g.vy += 1100 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.a += dt * 9;
      c.save();
      c.translate(g.x, g.y);
      c.rotate(g.a);
      face(0, 0, g.r, g.mine, true);
      c.restore();
    }
    q.gone = q.gone.filter((g) => g.y < h + 90).slice(-40);
    if (!q.stones.some((p) => !p.mine)) emojiAt(c, "🎉", w / 2, h * 0.36, 70 + Math.sin(t * 9) * 8);
    c.restore();
  });
  const shoot = (p: Stone, dx: number, dy: number, k: number) => {
    const d = Math.hypot(dx, dy) || 1;
    const v = Math.min(1250, 420 + d * k);
    p.vx = (dx / d) * v;
    p.vy = (dy / d) * v;
    playSfx("swing");
  };
  const drop = () => {
    const q = s.current;
    const g = q.drag;
    q.drag = null;
    const p = g && q.stones[g.i];
    if (!g || !p?.mine) return;
    const dx = g.x - p.x;
    const dy = g.y - p.y;
    if (Math.hypot(dx, dy) > 14) shoot(p, dx, dy, 5);
    else tell("돌을 누른 채 까만 돌 쪽으로 쓱 밀어 보렴!");
  };
  /** 끌기가 어려운 손을 위한 단추: 가까운 까만 돌로 */
  const auto = () => {
    const q = s.current;
    const foes = q.stones.filter((p) => !p.mine);
    const me = q.stones.filter((p) => p.mine && Math.hypot(p.vx, p.vy) < 12);
    if (!foes.length || !me.length) return;
    const p = me[q.hits++ % me.length];
    const f = [...foes].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    shoot(p, f.x - p.x, f.y - p.y, 2.6);
  };
  return (
    <div className="flex h-full flex-col gap-2">
      <canvas
        ref={cv}
        className={`${CANVAS} min-h-0 flex-1 touch-none`}
        role="img"
        aria-label="알까기 판. 하얀 돌을 까만 돌 쪽으로 밀어요"
        onPointerDown={(e) => {
          const at = spotIn(e);
          const q = s.current;
          const near = q.stones.map((p, i) => ({ i, d: p.mine ? Math.hypot(p.x - at.x, p.y - at.y) : Infinity })).sort((a, b) => a.d - b.d)[0];
          if (!near || near.d > 80) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          q.stones[near.i].vx = q.stones[near.i].vy = 0;
          q.drag = { i: near.i, ...at };
          playSfx("click");
        }}
        onPointerMove={(e) => {
          const q = s.current;
          if (q.drag) q.drag = { i: q.drag.i, ...spotIn(e) };
        }}
        onPointerUp={drop}
        onPointerCancel={drop}
      />
      <button type="button" onClick={auto} className="chunky font-display min-h-16 w-full rounded-[26px] bg-gradient-to-b from-amber-300 to-orange-400 text-2xl text-white [--chunky:#d9771c]">
        👉 톡! 쏘기
      </button>
    </div>
  );
}
