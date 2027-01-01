"use client";

import { useRef, useState } from "react";
import { mixPaint } from "@/lib/labs";
import { playSfx } from "@/lib/sfx";
import type { LabProps } from "../LabPlay";
import { ball, CANVAS, emojiAt, spotIn, useScene } from "./useScene";

type Blot = { x: number; y: number; r: number; c: string; seed: number; age: number; dry: number };
const PAINTS = [
  { name: "빨강", look: "from-red-400 to-red-600 [--chunky:#b02a37]" },
  { name: "노랑", look: "from-yellow-300 to-amber-400 [--chunky:#d9a406]" },
  { name: "파랑", look: "from-sky-400 to-blue-600 [--chunky:#1c5fb8]" },
] as const;
const SAY: Record<string, string> = { 주황: "에헴! 귤이 됐네!", 초록: "개구리 색이다! 개굴!", 보라: "포도 주스 색이야. 꿀꺽!", 똥색: "으하하! 똥색이다, 똥색!", 빨강: "새빨간 내 뿔 색이야!", 노랑: "병아리 색! 삐약!", 파랑: "풍덩, 바다 색!" };
const NEED = 6;

/** 물감 세 가지를 떨어뜨려 섞고(마지막 세 방울만 남는다) 종이를 눌러 철퍽. 튈 때마다 다해에게도 묻는다 */
export default function PaintPlay({ tell, enough }: LabProps) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [drops, setDrops] = useState<number[]>([]);
  const blots = useRef<Blot[]>([]);
  const n = useRef(0);
  const shake = useRef(0);
  const count = (k: number) => drops.filter((d) => d === k).length;
  const mix = mixPaint(count(0), count(1), count(2));
  const color = `rgb(${mix.rgb.join(",")})`;

  useScene(cv, (c, w, h, dt, t) => {
    shake.current = Math.max(0, shake.current - dt * 3);
    c.save();
    c.translate(Math.sin(t * 60) * shake.current * 6, 0);
    c.fillStyle = "#FFFEF8";
    c.fillRect(0, 0, w, h);
    for (const b of blots.current) {
      b.age += dt;
      const k = Math.min(1, b.age * 9);
      const r = b.r * (k < 1 ? k * 1.2 : 1);
      ball(c, b.x, b.y, r, b.c);
      for (let i = 0; i < 9; i++) {
        const a = b.seed + i * 0.7;
        const far = r * (1.05 + ((i * 37 + b.seed * 10) % 7) / 9);
        ball(c, b.x + Math.cos(a) * far, b.y + Math.sin(a) * far, r * (0.12 + ((i * 13) % 5) / 26), b.c);
      }
      // 주르륵 흘러내린다
      b.dry = Math.min(1, b.dry + dt * 0.35);
      c.fillStyle = b.c;
      for (const k2 of [-0.45, 0.1, 0.5]) {
        const len = r * (0.8 + Math.abs(k2)) * b.dry * 1.5;
        c.fillRect(b.x + r * k2 - 4, b.y + r * 0.5, 8, len);
        ball(c, b.x + r * k2, b.y + r * 0.5 + len, 6, b.c);
      }
      // 얼룩이 눈을 떴다
      if (b.r > 60) {
        for (const s of [-1, 1]) {
          ball(c, b.x + s * r * 0.3, b.y - r * 0.1, r * 0.17, "#FFFFFF");
          ball(c, b.x + s * r * 0.3 + Math.sin(t * 2 + b.seed) * 3, b.y - r * 0.1, r * 0.08, "#2B2140");
        }
      }
    }
    if (!blots.current.length) emojiAt(c, "👆", w / 2, h * 0.5 + Math.sin(t * 4) * 10, 56);
    c.restore();
  });

  const add = (k: number) => {
    playSfx("squirt");
    const next = [...drops, k].slice(-3);
    setDrops(next);
    const m = mixPaint(next.filter((d) => d === 0).length, next.filter((d) => d === 1).length, next.filter((d) => d === 2).length);
    if (m.name !== mix.name) tell(SAY[m.name]);
  };
  const splat = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drops.length) {
      playSfx("boing");
      tell("먼저 아래에서 물감을 하나 골라 봐!");
      return;
    }
    const { x, y } = spotIn(e);
    n.current++;
    blots.current.push({ x, y, r: 26 + Math.min(70, n.current * 7) * (0.7 + Math.random() * 0.5), c: color, seed: Math.random() * 6, age: 0, dry: 0 });
    if (blots.current.length > 26) blots.current.shift();
    shake.current = Math.min(1, n.current / 8);
    playSfx("splash");
    if (n.current === 3) tell("에헴! 내 뿔에도 튀었네? 더 크게 철퍽!");
    if (n.current === NEED) {
      playSfx("yay");
      tell("얼룩이 눈을 떴어! 나랑 닮았는걸?");
      enough();
    }
    if (n.current === 14) tell("우리 학교가 무지개가 되겠다! 으하하!");
  };
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="relative min-h-0 flex-1">
        <canvas ref={cv} onPointerDown={splat} className={`${CANVAS} touch-none`} role="img" aria-label="커다란 종이. 누르면 물감이 튀어요" />
        <div className="pointer-events-none absolute right-3 bottom-3 grid size-24 place-items-center rounded-full border-[6px] border-white shadow-xl transition-colors duration-300" style={{ backgroundColor: color }}>
          <span className="font-display rounded-full bg-white/90 px-2 text-lg text-slate-700">{drops.length ? mix.name : "텅"}</span>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {PAINTS.map((p, k) => (
          <button key={p.name} type="button" onClick={() => add(k)} className={`chunky font-display min-h-20 rounded-[26px] bg-gradient-to-b text-2xl text-white ${p.look}`}>
            <span className="text-outline">💧 {p.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
