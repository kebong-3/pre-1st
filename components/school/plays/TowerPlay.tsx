"use client";

import { useRef } from "react";
import { BLOCK_W, lands, TOWER_GOAL } from "@/lib/labs";
import { RAINBOW } from "@/lib/stage-kit";
import { playSfx } from "@/lib/sfx";
import type { LabProps } from "../LabPlay";
import { ball, CANVAS, emojiAt, useScene } from "./useScene";

const H = 54;
type Fly = { x: number; y: number; vx: number; vy: number; a: number; va: number; c: string };

/** 왔다 갔다 하는 블록을 톡 눌러 떨어뜨린다. 빗나간 블록은 데굴데굴 굴러가고 바로 하나 더. 다 쌓으면 할머니가 에취! */
export default function TowerPlay({ tell, enough }: LabProps) {
  const cv = useRef<HTMLCanvasElement>(null);
  const s = useRef({ tower: [] as number[], drop: null as { x: number; y: number; v: number } | null, swing: 0, fly: [] as Fly[], miss: 0, sneeze: 0, cam: 0, over: false, squash: 0 });

  useScene(cv, (c, w, h, dt, t) => {
    const q = s.current;
    const base = h - 34;
    const topN = q.tower.length;
    // 탑이 높아지면 화면도 따라 올라간다
    const want = Math.max(0, topN * H - (h - 34 - H * 4.2));
    q.cam += (want - q.cam) * Math.min(1, dt * 4);
    q.squash = Math.max(0, q.squash - dt * 4);
    q.swing += dt * (q.miss > 1 ? 0.9 : 1.5);
    const mx = w / 2;
    const reach = Math.min(w / 2 - BLOCK_W / 2 - 8, 130);
    const craneX = Math.sin(q.swing) * reach;
    c.save();
    c.translate(0, q.cam);
    c.fillStyle = "#B2F2BB";
    c.fillRect(0, base, w, 60);
    // 구름과 별: 높이 오를수록 하늘
    for (let i = 0; i < 9; i++) emojiAt(c, i < 4 ? "☁️" : "⭐", ((i * 97) % 300) + 20 + Math.sin(t + i) * 10, base - 190 - i * 70, 42);
    const brick = (x: number, y: number, color: string, i: number, k = 1) => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(x - (BLOCK_W / 2) * (2 - k), y - H * k, BLOCK_W * (2 - k), H * k, 14);
      c.fill();
      c.strokeStyle = "rgba(255,255,255,.85)";
      c.lineWidth = 4;
      c.stroke();
      for (const e of [-1, 1]) ball(c, x + e * 15, y - H * 0.58 * k, 5, "#2B2140");
      c.strokeStyle = "#2B2140";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(x, y - H * 0.42 * k, i % 2 ? 7 : 5, 0.1, Math.PI - 0.1);
      c.stroke();
    };
    const lean = Math.sin(t * 2.2) * topN * 0.9;
    q.tower.forEach((x, i) => brick(mx + x + (lean * i) / 4, base - i * H, RAINBOW[i % 7], i, i === topN - 1 ? 1 - q.squash * 0.35 : 1));
    if (q.drop) {
      q.drop.v += 1500 * dt;
      q.drop.y += q.drop.v * dt;
      const floor = base - topN * H;
      if (q.drop.y >= floor) {
        const x = q.drop.x;
        q.drop = null;
        if (lands(x, q.tower.at(-1) ?? 0)) {
          q.tower.push(x);
          q.miss = 0;
          q.squash = 1;
          playSfx("xylo", Math.min(7, q.tower.length));
          playSfx("click");
          const n = q.tower.length;
          if (n === 3) tell("흔들흔들! 탑이 춤을 추는구나.");
          if (n === TOWER_GOAL) {
            q.over = true;
            q.sneeze = 2.2;
            tell("에, 에… 콧속이 간질간질하구나…");
          }
        } else {
          q.miss++;
          playSfx("boing");
          q.fly.push({ x: mx + x, y: floor - H / 2, vx: x < (q.tower.at(-1) ?? 0) ? -170 : 170, vy: -220, a: 0, va: 6, c: RAINBOW[topN % 7] });
          tell("데구르르! 하나 더 줄게. 탑 바로 위에서 톡!");
        }
      } else brick(mx + q.drop.x, q.drop.y, RAINBOW[topN % 7], topN);
    } else if (!q.over) {
      const y = base - topN * H - 150;
      c.strokeStyle = "#868E96";
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(mx + craneX, y - H - 400);
      c.lineTo(mx + craneX, y - H);
      c.stroke();
      // 어디로 떨어질지 점선
      c.setLineDash([8, 10]);
      c.strokeStyle = lands(craneX, q.tower.at(-1) ?? 0) ? "#51CF66" : "#CED4DA";
      c.beginPath();
      c.moveTo(mx + craneX, y);
      c.lineTo(mx + craneX, base - topN * H);
      c.stroke();
      c.setLineDash([]);
      brick(mx + craneX, y, RAINBOW[topN % 7], topN);
    }
    if (q.sneeze > 0) {
      q.sneeze -= dt;
      if (q.sneeze <= 0) {
        // 에취! 와르르
        q.fly.push(...q.tower.map((x, i): Fly => ({ x: mx + x, y: base - i * H - H / 2, vx: 120 + Math.random() * 380, vy: -260 - Math.random() * 380, a: 0, va: 4 + Math.random() * 8, c: RAINBOW[i % 7] })));
        q.tower = [];
        playSfx("whoosh");
        playSfx("crack");
        playSfx("cheer");
        tell("에취이이! 아이고, 내 재채기에 와르르! 하하하!");
        enough();
      }
    }
    for (const f of q.fly) {
      f.vy += 900 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.a += f.va * dt;
      if (f.y > base - H / 2 && f.vy > 0) {
        f.vy *= -0.45;
        f.y = base - H / 2;
        f.vx *= 0.8;
        f.va *= 0.7;
      }
      c.save();
      c.translate(f.x, f.y);
      c.rotate(f.a);
      brick(0, H / 2, f.c, 1);
      c.restore();
    }
    q.fly = q.fly.filter((f) => f.x < w + 90 && f.x > -90).slice(-14);
    if (q.over && !q.tower.length && Math.abs(q.cam) < 4 && q.fly.every((f) => Math.abs(f.vy) < 60)) {
      // 더 쌓고 싶으면 이어서
      q.over = false;
      q.miss = 0;
    }
    c.restore();
  });
  const tap = () => {
    const q = s.current;
    if (q.drop || q.over) return;
    const el = cv.current!;
    const reach = Math.min(el.clientWidth / 2 - BLOCK_W / 2 - 8, 130);
    q.drop = { x: Math.sin(q.swing) * reach, y: el.clientHeight - 34 - q.tower.length * H - 150, v: 60 };
    playSfx("swing");
  };
  return (
    <div className="flex h-full flex-col gap-2">
      <canvas ref={cv} onPointerDown={tap} className={`${CANVAS} min-h-0 flex-1 touch-none`} role="img" aria-label="블록탑. 누르면 블록이 떨어져요" />
      <button type="button" onClick={tap} className="chunky font-display min-h-20 w-full rounded-[26px] bg-gradient-to-b from-amber-300 to-orange-400 text-2xl text-white [--chunky:#d9771c]">
        👇 톡! 떨어뜨리기
      </button>
    </div>
  );
}
