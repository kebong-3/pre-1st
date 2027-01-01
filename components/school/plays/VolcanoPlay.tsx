"use client";

import { useEffect, useRef, useState } from "react";
import MyPet from "@/components/game/MyPet";
import { eruption, type Foam } from "@/lib/labs";
import { playSfx } from "@/lib/sfx";
import type { LabProps } from "../LabPlay";
import { ball, CANVAS, useScene } from "./useScene";

const TINTS = ["#FFFFFF", "#F3F0FF", "#E5DBFF", "#D0EBFF", "#FFDEEB", "#FFF3BF"];
const SPOONS = 3;
/** 터질 때마다 점점 어처구니없어진다 */
const BOOM = ["부글부글! 거품이 펫을 태웠어요!", "우와아! 거품이 천장까지 갔어요!", "어머나! 거품에 눈이 생겼어요!"];

/** 가루를 콕콕 → 식초를 꾹 → 거품이 차오르고 펫이 파도를 탄다. 세 번째에는 거품이 눈을 뜬다 */
export default function VolcanoPlay({ tell, enough }: LabProps) {
  const cv = useRef<HTMLCanvasElement>(null);
  const raft = useRef<HTMLDivElement>(null);
  const sim = useRef({ foam: [] as Foam[], level: 0, want: 0, pour: 0, holding: false, owe: 0, fizz: 0 });
  const [spoons, setSpoons] = useState(0);
  const [round, setRound] = useState(0);
  const [boiling, setBoiling] = useState(false);
  const state = useRef({ spoons: 0, round: 0, busy: false });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const boom = () => {
    const s = state.current;
    s.busy = true;
    setBoiling(true);
    const n = s.round;
    sim.current.want = [0.45, 0.72, 0.95][Math.min(2, n)];
    sim.current.owe += eruption(s.spoons, 1) * (1 + n * 0.5);
    playSfx("fire");
    playSfx("bubble");
    tell(BOOM[Math.min(2, n)]);
    timers.current.push(
      setTimeout(() => playSfx("burp"), 1100),
      setTimeout(() => {
        sim.current.want = n >= 2 ? 0.55 : 0;
        sim.current.pour = 0;
        sim.current.holding = false;
        s.busy = false;
        s.round = n + 1;
        s.spoons = 0;
        setRound(n + 1);
        setSpoons(0);
        setBoiling(false);
        if (n >= 1) enough();
        tell(n === 0 ? "한 번 더! 이번엔 더 크게 터뜨려 볼까요?" : n === 1 ? "한 번만 더 하면 무슨 일이 생길까요?" : "거품이 살아났어요! 이름을 지어 줄까요?");
      }, 4200),
    );
  };

  useScene(cv, (c, w, h, dt, t) => {
    const s = sim.current;
    const st = state.current;
    const top = h * 0.46;
    const mx = w / 2;
    // 붓는 동안 차오르고, 다 부으면 펑
    if (s.holding && !st.busy && st.spoons > 0) {
      s.pour = Math.min(1, s.pour + dt / 1.7);
      s.owe += dt * 26;
      s.fizz += dt;
      if (s.fizz > 0.22) {
        s.fizz = 0;
        playSfx("pour");
      }
      if (s.pour >= 1) boom();
    }
    s.level += (s.want - s.level) * Math.min(1, dt * 1.5);
    // 산
    c.fillStyle = "#8D6748";
    c.beginPath();
    c.moveTo(mx - w * 0.42, h);
    c.quadraticCurveTo(mx - w * 0.16, h * 0.74, mx - 44, top);
    c.lineTo(mx + 44, top);
    c.quadraticCurveTo(mx + w * 0.16, h * 0.74, mx + w * 0.42, h);
    c.fill();
    c.fillStyle = "#A98467";
    c.beginPath();
    c.ellipse(mx, top, 46, 13, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = s.pour > 0 || st.busy ? "#FF6B6B" : "#5F3DC4";
    c.beginPath();
    c.ellipse(mx, top, 36, 9, 0, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < st.spoons; i++) ball(c, mx - 18 + i * 18, top - 2, 8, "#FFFFFF");
    // 산의 얼굴: 간지러워서 점점 커지는 입
    const g = st.busy ? 1 : s.pour;
    for (const k of [-1, 1]) {
      ball(c, mx + k * 30, h * 0.68, 13, "#FFFFFF");
      ball(c, mx + k * 30 + Math.sin(t * (2 + g * 20)) * 3, h * 0.68, 7, "#2B2140");
    }
    c.fillStyle = "#5C2E2E";
    c.beginPath();
    c.ellipse(mx, h * 0.77, 12 + g * 20, 5 + g * 22, 0, 0, Math.PI * 2);
    c.fill();
    // 거품 알갱이
    while (s.owe >= 1 && s.foam.length < 230) {
      s.owe--;
      const big = st.busy ? 1 : 0.5;
      s.foam.push({ x: mx + (Math.random() - 0.5) * 50, y: top, vx: (Math.random() - 0.5) * 260 * big, vy: -(160 + Math.random() * 420 * big), r: 7 + Math.random() * 20 * big, c: TINTS[Math.floor(Math.random() * TINTS.length)], life: 2.6 });
    }
    for (const f of s.foam) {
      f.vy += 430 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.life -= dt;
      ball(c, f.x, f.y, f.r * Math.min(1, f.life), f.c, "rgba(151,117,250,.35)");
    }
    s.foam = s.foam.filter((f) => f.life > 0 && f.y < h + 30);
    // 차오르는 거품 바다
    const y = h - s.level * h * 0.94;
    if (s.level > 0.01) {
      c.fillStyle = "#F3F0FF";
      c.fillRect(0, y, w, h - y + 2);
      for (let i = 0; i < 13; i++) ball(c, (i / 12) * w, y + Math.sin(t * 2 + i * 1.3) * 7, 22 + ((i * 7) % 13), TINTS[i % TINTS.length]);
      // 바다 속에서 보글보글 떠오르는 방울
      for (let i = 0; i < 26; i++) {
        const by = h - ((t * (22 + (i % 5) * 11) + i * 53) % Math.max(1, h - y));
        ball(c, ((i * 83) % 100) / 100 * w + Math.sin(t * 2 + i) * 8, by, 7 + (i % 6) * 4, TINTS[(i % 5) + 1], "rgba(255,255,255,.9)");
      }
      if (st.round >= 2) {
        // 부글이가 눈을 떴다
        for (const k of [-1, 1]) {
          ball(c, mx + k * 42, y + 62, 25, "#FFFFFF", "#9775FA");
          const shut = Math.sin(t * 1.1) > 0.96;
          ball(c, mx + k * 42 + Math.sin(t) * 7, y + 62, shut ? 2 : 13, "#2B2140");
        }
        c.strokeStyle = "#7950F2";
        c.lineWidth = 6;
        c.lineCap = "round";
        c.beginPath();
        c.arc(mx, y + 88, 24, 0.2, Math.PI - 0.2);
        c.stroke();
      }
    }
    if (raft.current) {
      const ride = Math.max(s.level * 0.94 * h - 24, 6);
      raft.current.style.transform = `translate(${s.level > 0.05 ? Math.sin(t * 1.9) * w * 0.26 : -w * 0.34}px, ${-ride + Math.sin(t * 3) * 6}px) rotate(${s.level > 0.05 ? Math.sin(t * 3) * 16 : 0}deg)`;
    }
  });

  const spoon = () => {
    const s = state.current;
    if (s.busy || s.spoons >= SPOONS) return;
    s.spoons++;
    setSpoons(s.spoons);
    playSfx("pop", s.spoons * 2);
    if (s.spoons === SPOONS) tell("좋아요! 이제 식초를 꾹 눌러 부어요.");
  };
  const hold = (on: boolean) => {
    sim.current.holding = on;
    // 꾹 누르기가 어려우면 톡톡 해도 찬다
    if (on && spoons > 0) sim.current.pour = Math.min(0.96, sim.current.pour + 0.1);
  };
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[30px]">
        <canvas ref={cv} className={CANVAS} role="img" aria-label={`화산 모형. 가루 ${spoons}숟갈, ${round}번 터졌어요`} />
        <div ref={raft} className="pointer-events-none absolute bottom-0 left-1/2 -ml-12">
          <MyPet mood="cheer" size={96} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={spoon} disabled={boiling || spoons >= SPOONS} className="chunky font-display min-h-20 rounded-[26px] bg-white text-xl text-slate-700 [--chunky:#cbd5e1] disabled:opacity-60">
          🥄 하얀 가루 {spoons}/{SPOONS}
        </button>
        <button
          type="button"
          disabled={boiling || spoons === 0}
          onPointerDown={() => hold(true)}
          onPointerUp={() => hold(false)}
          onPointerLeave={() => hold(false)}
          onPointerCancel={() => hold(false)}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && hold(true)}
          onKeyUp={() => hold(false)}
          onContextMenu={(e) => e.preventDefault()}
          className="chunky font-display min-h-20 touch-none rounded-[26px] bg-gradient-to-b from-violet-400 to-purple-600 text-xl text-white [--chunky:#5f3dc4] disabled:opacity-60"
        >
          🍶 식초 꾹!
        </button>
      </div>
    </div>
  );
}
