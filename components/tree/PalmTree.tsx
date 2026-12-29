"use client";

/** 큰 손바닥 나무 그림: 다섯 손가락 같은 가지에 잎 스물한 장. 안 해 본 잎은 봉오리 */
import type { CSSProperties } from "react";
import type { LifeId } from "@/lib/life";
import { BRANCHES, leafOut, LEAVES } from "@/lib/palm-tree";
import css from "./tree.module.css";

type Spot = { id: LifeId; branch: number; x: number; y: number; a: number; /** 잔가지가 시작되는 가지 위의 자리 */ from: [number, number] };
const W = 360;
const H = 330;
/** 가지: 줄기 끝에서 위로 부챗살처럼(각도는 위쪽이 0) */
const RAYS = [
  { a: -80, len: 132 },
  { a: -43, len: 146 },
  { a: 0, len: 150 },
  { a: 43, len: 146 },
  { a: 80, len: 132 },
];
const BASE = { x: 180, y: 206 };
const rad = (d: number) => (d * Math.PI) / 180;
const SPOTS: Spot[] = BRANCHES.flatMap((b, bi) => {
  const { a, len } = RAYS[bi];
  const n = b.leaves.length;
  return b.leaves.map((id, i) => {
    const t = (n > 4 ? 0.44 : 0.5) + (i / (n - 1)) * (n > 4 ? 0.56 : 0.5);
    const side = i === n - 1 ? 0 : i % 2 ? 1 : -1;
    const off = side * 22;
    const on = (k: number): [number, number] => [BASE.x + Math.sin(rad(a)) * len * k, BASE.y - Math.cos(rad(a)) * len * k];
    return { id, branch: bi, x: BASE.x + Math.sin(rad(a)) * len * t + Math.cos(rad(a)) * off, y: BASE.y - Math.cos(rad(a)) * len * t + Math.sin(rad(a)) * off, a: a + side * 38, from: on(Math.max(0.3, t - 0.16)) };
  });
});
/** 톡 한 자리(그림 좌표)에서 가장 가까운 잎 */
export function leafNear(x: number, y: number): LifeId {
  return SPOTS.reduce((best, s) => (Math.hypot(s.x - x, s.y - y) < Math.hypot(best.x - x, best.y - y) ? s : best)).id;
}
/** 새 잎이 뽁뽁 돋는 사이(초). 많으면 촘촘하게 */
export const popGap = (n: number): number => Math.min(0.45, 2.6 / Math.max(1, n));
export const TREE_BOX = { w: W, h: H };

const GREENS = [
  ["#69db7c", "#2f9e44"],
  ["#8ce99a", "#37a04c"],
  ["#a9e34b", "#66a80f"],
  ["#51cf66", "#2b8a3e"],
];
const FINGERS: [number, number, number][] = [
  [-72, 15, 7.5],
  [-34, 20, 7.5],
  [0, 22, 8],
  [34, 20, 7.5],
  [72, 15, 7.5],
];

/** 손바닥 잎 한 장(아래 0,0에 꼭지) */
function HandLeaf({ fill, line }: { fill: string; line: string }) {
  const tip = (a: number, r: number) => [Math.sin(rad(a)) * r, -11 - Math.cos(rad(a)) * r];
  const shape = (color: string, grow: number) => (
    <g stroke={color} strokeLinecap="round" fill={color}>
      {FINGERS.map(([a, r, w]) => (
        <line key={a} x1={0} y1={-11} x2={tip(a, r)[0]} y2={tip(a, r)[1]} strokeWidth={w + grow} />
      ))}
      <ellipse cx={0} cy={-10} rx={8.5 + grow / 2} ry={8 + grow / 2} stroke="none" />
    </g>
  );
  return (
    <>
      <line x1={0} y1={2} x2={0} y2={-6} stroke={line} strokeWidth={3} strokeLinecap="round" />
      {shape(line, 3)}
      {shape(fill, 0)}
      <g stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1.4} strokeLinecap="round">
        {FINGERS.map(([a, r]) => (
          <line key={a} x1={0} y1={-8} x2={tip(a, r * 0.8)[0]} y2={tip(a, r * 0.8)[1]} />
        ))}
      </g>
    </>
  );
}
function Bud() {
  return (
    <>
      <path d="M0 3 C-8 -2 -7 -13 0 -19 C7 -13 8 -2 0 3Z" fill="#d8f5a2" stroke="#74b816" strokeWidth={2} />
      <path d="M0 -19 C-4 -15 -4 -10 0 -7 C4 -10 4 -15 0 -19Z" fill="#ffc9de" />
      <path d="M-6 0 Q0 -7 6 0" fill="none" stroke="#74b816" strokeWidth={2} strokeLinecap="round" />
    </>
  );
}
function Flower({ pink }: { pink: boolean }) {
  return (
    <>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx={0} cy={-7.5} rx={5} ry={7.5} transform={`rotate(${a})`} fill={pink ? "#ff8fb1" : "#ffdeeb"} stroke={pink ? "#e64980" : "#f783ac"} strokeWidth={1} />
      ))}
      <circle r={4} fill="#ffe066" stroke="#f59f00" strokeWidth={1} />
    </>
  );
}

export default function PalmTree({ done, fresh, now, poke, bloom, crown }: { done: Record<string, number>; /** 방금 돋은 잎 */ fresh: readonly LifeId[]; /** 지금 펼친 쪽의 잎 */ now: readonly LifeId[]; /** 톡 한 잎 */ poke: { id: LifeId; at: number } | null; bloom: boolean; /** 꼭대기에 다해의 첫 잎 */ crown: boolean }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax meet" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id="palm-bark" x1="0" x2="1">
          <stop offset="0" stopColor="#b9814a" />
          <stop offset="0.55" stopColor="#9c6636" />
          <stop offset="1" stopColor="#7d4f28" />
        </linearGradient>
        <radialGradient id="palm-shine">
          <stop offset="0" stopColor="#fff9c4" />
          <stop offset="1" stopColor="#fff9c4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={180} cy={320} rx={96} ry={9} fill="#1b4332" opacity={0.22} />
      {/* 줄기: 손목처럼. 아이들과 함께 웃는 얼굴 */}
      <path d="M150 322 C160 288 154 250 153 212 C160 196 200 196 207 212 C206 250 200 288 210 322 Q196 312 180 318 Q164 312 150 322Z" fill="url(#palm-bark)" stroke="#6b4423" strokeWidth={2.5} strokeLinejoin="round" />
      <g stroke="#7d4f28" strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.6}>
        <path d="M163 280 q4 10 1 20 M196 284 q-3 8 0 18 M192 222 q3 5 2 12" />
      </g>
      {/* 가지(바람에 천천히) */}
      {RAYS.map(({ a, len }, bi) => {
        const ex = BASE.x + Math.sin(rad(a)) * len;
        const ey = BASE.y - Math.cos(rad(a)) * len;
        const mx = BASE.x + Math.sin(rad(a * 0.55)) * len * 0.5;
        const my = BASE.y - Math.cos(rad(a * 0.55)) * len * 0.5;
        const on = BRANCHES[bi].leaves.some((id) => now.includes(id));
        return (
          <g key={a} className={css.branch} style={{ transformOrigin: `${BASE.x}px ${BASE.y}px`, "--dur": `${4 + bi * 0.6}s`, "--delay": `${-bi * 1.3}s` } as CSSProperties}>
            <path d={`M${BASE.x} ${BASE.y + 14} Q${mx} ${my} ${ex} ${ey}`} fill="none" stroke="#7d4f28" strokeWidth={13} strokeLinecap="round" />
            <path d={`M${BASE.x} ${BASE.y + 14} Q${mx} ${my} ${ex} ${ey}`} fill="none" stroke={on ? "#d9a066" : "#a9713f"} strokeWidth={8} strokeLinecap="round" />
            {SPOTS.filter((s) => s.branch === bi).map((s) => (
              <line key={`t-${s.id}`} x1={s.from[0]} y1={s.from[1]} x2={s.x} y2={s.y} stroke="#8a5a30" strokeWidth={4} strokeLinecap="round" />
            ))}
            {SPOTS.filter((s) => s.branch === bi).map((s) => {
              const i = LEAVES.indexOf(s.id);
              const out = leafOut(done, s.id);
              const order = fresh.indexOf(s.id);
              const here = now.includes(s.id);
              const [fill, line] = GREENS[i % GREENS.length];
              return (
                <g key={s.id} transform={`translate(${s.x} ${s.y})`}>
                  {here && <circle cy={-6} r={27} fill="url(#palm-shine)" className={css.glow} />}
                  <g transform={`rotate(${s.a}) scale(${out ? (here ? 1.36 : 1.16) : here ? 1.3 : 1})`}>
                    <g key={poke?.id === s.id ? poke.at : 0} className={poke?.id === s.id ? css.shake : undefined}>
                      <g className={order >= 0 ? css.pop : undefined} style={{ "--delay": `${0.7 + order * popGap(fresh.length)}s` } as CSSProperties}>
                        <g className={css.leaf} style={{ "--dur": `${1.8 + (i % 5) * 0.35}s`, "--delay": `${-i * 0.37}s` } as CSSProperties}>
                          {out ? <HandLeaf fill={fill} line={line} /> : <Bud />}
                          {bloom && (
                            <g transform="translate(9 -8) scale(.95)">
                              <g className={css.pop} style={{ "--delay": `${1 + i * 0.12}s` } as CSSProperties}>
                                <Flower pink={i % 2 === 0} />
                              </g>
                            </g>
                          )}
                        </g>
                      </g>
                    </g>
                  </g>
                </g>
              );
            })}
          </g>
        );
      })}
      {crown && (
        <g transform={`translate(${BASE.x} ${BASE.y - 158}) scale(1.35)`}>
          <circle cy={-12} r={30} fill="url(#palm-shine)" className={css.glow} />
          <g className={css.leaf} style={{ "--dur": "2.4s", "--delay": "0s" } as CSSProperties}>
            <HandLeaf fill="#ffd43b" line="#e67700" />
          </g>
        </g>
      )}
      {/* 가지가 모이는 손바닥 */}
      <ellipse cx={180} cy={214} rx={25} ry={14} fill="url(#palm-bark)" />
      <g className="pet-blink" style={{ transformOrigin: "180px 246px" }}>
        <ellipse cx={170} cy={246} rx={4} ry={5.5} fill="#3b2412" />
        <ellipse cx={190} cy={246} rx={4} ry={5.5} fill="#3b2412" />
        <circle cx={171.4} cy={244} r={1.4} fill="#fff" />
        <circle cx={191.4} cy={244} r={1.4} fill="#fff" />
      </g>
      <path d="M172 257 Q180 265 188 257" fill="none" stroke="#3b2412" strokeWidth={2.6} strokeLinecap="round" />
      <ellipse cx={163} cy={255} rx={5} ry={3} fill="#ff8787" opacity={0.6} />
      <ellipse cx={197} cy={255} rx={5} ry={3} fill="#ff8787" opacity={0.6} />
      {bloom &&
        Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={`translate(${18 + ((i * 67) % 330)} 0)`}>
            <ellipse className={css.petal} rx={5} ry={3.4} fill={i % 2 ? "#ffc9de" : "#ff8fb1"} style={{ "--dur": `${6 + (i % 4) * 1.4}s`, "--delay": `${2 + i * 0.6}s`, "--dx": `${(i % 2 ? -1 : 1) * (20 + (i % 3) * 14)}px` } as CSSProperties} />
          </g>
        ))}
    </svg>
  );
}
