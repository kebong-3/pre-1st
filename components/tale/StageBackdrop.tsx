"use client";

/**
 * RPG 대화 무대의 배경 그림(장면마다 다르게). 꾸밈 그림이라 화면 읽기에서는 숨긴다.
 * 아래쪽 1/4은 인물이 서는 바닥, 그 위가 벽·하늘.
 */

import { motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import type { Stage } from "@/lib/tale";

const W = 400;
const H = 520;
const FLOOR = 390;

export default function StageBackdrop({ stage }: { stage: Stage }) {
  const reduce = useReducedMotion();
  // 처음 배경은 바로, 장면 중에 배경이 바뀌면 살짝 페이드
  const [first] = useState(stage);
  const fade = stage !== first;
  return (
    <motion.svg
      key={stage}
      aria-hidden
      className="absolute inset-0 size-full"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      initial={reduce || !fade ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {stage === "village" && <Village />}
      {stage === "snow" && <Snow reduce={!!reduce} />}
      {stage === "home" && <Home />}
      {stage === "night" && <Night />}
      {stage === "dream" && <Dream />}
      {stage === "train" && <Train />}
      {stage === "school" && <School />}
      {stage === "classroom" && <Classroom />}
    </motion.svg>
  );
}

function Sky({ top, bottom, id }: { top: string; bottom: string; id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id})`} />
    </>
  );
}

function Cloud({ x, y, s = 1, fill = "#fff" }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <ellipse cx="0" cy="0" rx="34" ry="16" />
      <circle cx="-14" cy="-10" r="16" />
      <circle cx="12" cy="-14" r="20" />
    </g>
  );
}

function Stars({ n = 18, seed = 3, maxY = 260 }: { n?: number; seed?: number; maxY?: number }) {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = Math.sin((i + 1) * 12.9898 * seed) * 43758.5453;
    const b = Math.sin((i + 1) * 78.233 * seed) * 12345.678;
    return [(a - Math.floor(a)) * W, (b - Math.floor(b)) * maxY, i % 3 === 0 ? 2.6 : 1.6] as const;
  });
  return (
    <g fill="#FFF9DB">
      {pts.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} opacity={0.6 + (i % 4) * 0.1} />
      ))}
    </g>
  );
}

function Floor({ color, line }: { color: string; line: string }) {
  return (
    <>
      <rect y={FLOOR} width={W} height={H - FLOOR} fill={color} />
      <rect y={FLOOR} width={W} height="6" fill={line} />
    </>
  );
}

/* ---------- 장면들 ---------- */

function Village() {
  return (
    <>
      <Sky id="sk-v" top="#8FD3FF" bottom="#DDF3FF" />
      <circle cx="330" cy="80" r="34" fill="#FFE58F" />
      <Cloud x={90} y={90} />
      <Cloud x={250} y={140} s={0.8} />
      <ellipse cx="80" cy="360" rx="200" ry="70" fill="#9BE07A" />
      <ellipse cx="330" cy="370" rx="200" ry="80" fill="#7FD15E" />
      <g transform="translate(250 270)">
        <rect width="70" height="56" fill="#FFF3E0" />
        <path d="M-8 0 L35 -34 L78 0Z" fill="#FF8A80" />
        <rect x="26" y="26" width="18" height="30" fill="#C48A5A" />
      </g>
      <Floor color="#B9E58F" line="#A3D977" />
    </>
  );
}

function Snow({ reduce }: { reduce: boolean }) {
  return (
    <>
      <Sky id="sk-s" top="#B8DBFF" bottom="#F1F8FF" />
      <Cloud x={80} y={80} fill="#F8FBFF" />
      <Cloud x={300} y={60} s={1.2} fill="#F8FBFF" />
      <ellipse cx="60" cy="350" rx="190" ry="80" fill="#FFFFFF" />
      <ellipse cx="350" cy="340" rx="200" ry="90" fill="#F4F9FF" />
      {[60, 120, 320].map((x, i) => (
        <g key={x} transform={`translate(${x} ${300 - i * 8})`}>
          <path d="M0 -60 L22 0 L-22 0Z" fill="#2F9E6E" />
          <path d="M0 -60 L12 -28 L-12 -28Z" fill="#FFFFFF" />
          <rect x="-4" y="0" width="8" height="12" fill="#8D6E63" />
        </g>
      ))}
      {/* 커다란 발자국 */}
      {[0, 1, 2].map((k) => (
        <g key={k} transform={`translate(${140 + k * 60} ${430 + (k % 2) * 18})`} fill="#D6E6F5">
          <ellipse rx="16" ry="11" />
          <circle cx="-12" cy="-14" r="5" />
          <circle cx="0" cy="-18" r="5" />
          <circle cx="12" cy="-14" r="5" />
        </g>
      ))}
      <Floor color="#FFFFFF" line="#E7F1FB" />
      <g fill="#FFFFFF" opacity="0.9">
        {Array.from({ length: 22 }, (_, i) => (
          <circle key={i} cx={(i * 73) % W} cy={(i * 47) % FLOOR} r={i % 3 ? 2.5 : 4}>
            {!reduce && <animate attributeName="cy" from={(i * 47) % FLOOR} to={((i * 47) % FLOOR) + 140} dur={`${4 + (i % 4)}s`} repeatCount="indefinite" />}
          </circle>
        ))}
      </g>
    </>
  );
}

function Window({ x, y, w = 110, h = 120, children }: { x: number; y: number; w?: number; h?: number; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-8" y="-8" width={w + 16} height={h + 16} rx="10" fill="#A9744F" />
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {children}
      </svg>
      <rect x={w / 2 - 3} width="6" height={h} fill="#A9744F" />
      <rect y={h / 2 - 3} width={w} height="6" fill="#A9744F" />
    </g>
  );
}

function Home() {
  return (
    <>
      <rect width={W} height={H} fill="#FFE8C7" />
      <g fill="#FFDDB0">
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={i * 44} width="20" height={FLOOR} />
        ))}
      </g>
      <Window x={40} y={90}>
        <rect width="110" height="120" fill="#BFE6FF" />
        <circle cx="80" cy="30" r="14" fill="#FFE58F" />
        <ellipse cx="40" cy="120" rx="70" ry="30" fill="#9BE07A" />
      </Window>
      {/* 선반과 그릇 */}
      <rect x="230" y="150" width="140" height="10" rx="4" fill="#A9744F" />
      {[250, 290, 330].map((x, i) => (
        <path key={x} d={`M${x - 14} 138 Q${x} 156 ${x + 14} 138Z`} fill={["#FF8A80", "#74C0FC", "#FFD43B"][i]} />
      ))}
      <rect x="250" y="230" width="100" height="10" rx="4" fill="#A9744F" />
      <text x="300" y="224" fontSize="30" textAnchor="middle">🪴</text>
      <Floor color="#D9A066" line="#C48A5A" />
      <g stroke="#C48A5A" strokeWidth="3">
        {[60, 160, 260, 360].map((x) => (
          <line key={x} x1={x} y1={FLOOR + 6} x2={x - 30} y2={H} />
        ))}
      </g>
      <ellipse cx="200" cy="470" rx="150" ry="26" fill="#FF8FAB" opacity="0.55" />
    </>
  );
}

function Night() {
  return (
    <>
      <rect width={W} height={H} fill="#3B3F7A" />
      <g fill="#454A8C">
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={i * 44} width="20" height={FLOOR} />
        ))}
      </g>
      <Window x={140} y={70} w={130} h={130}>
        <rect width="130" height="130" fill="#1E2257" />
        <Stars n={14} seed={5} maxY={130} />
        <circle cx="95" cy="35" r="16" fill="#FFF3BF" />
        <circle cx="102" cy="30" r="14" fill="#1E2257" />
      </Window>
      {/* 머리맡 스탠드 불빛 */}
      <circle cx="350" cy="300" r="70" fill="#FFD8A8" opacity="0.18" />
      <path d="M335 280 L365 280 L372 305 L328 305Z" fill="#FFD8A8" />
      <rect x="347" y="305" width="6" height="40" fill="#E9C46A" />
      {/* 이불 */}
      <Floor color="#2E3266" line="#262A57" />
      <rect x="10" y="350" width="170" height="70" rx="26" fill="#91A7FF" />
      <rect x="10" y="345" width="60" height="34" rx="14" fill="#FFFFFF" />
      {/* 가방 */}
      <rect x="300" y="360" width="56" height="58" rx="14" fill="#FF8787" />
      <rect x="312" y="348" width="32" height="20" rx="10" fill="none" stroke="#FF8787" strokeWidth="6" />
    </>
  );
}

function Dream() {
  return (
    <>
      <Sky id="sk-d" top="#C7B8FF" bottom="#FFD6EC" />
      <Stars n={10} seed={7} maxY={200} />
      <Cloud x={70} y={110} fill="#FFF0FA" />
      <Cloud x={320} y={80} s={0.9} fill="#FFF0FA" />
      {/* 하늘로 이어진 빨간 실 */}
      <path d="M320 380 C300 260 360 180 300 0" stroke="#FF4D5E" strokeWidth="4" fill="none" />
      {[[70, 300, "#FFB3D9"], [140, 320, "#D0B3FF"], [340, 310, "#FFB3D9"]].map(([x, y, c]) => (
        <g key={String(x)}>
          <rect x={Number(x) - 6} y={Number(y)} width="12" height="70" fill="#A9744F" />
          <circle cx={Number(x)} cy={Number(y) - 10} r="40" fill={String(c)} />
          <circle cx={Number(x) + 22} cy={Number(y) + 6} r="26" fill={String(c)} />
        </g>
      ))}
      <Floor color="#A8E6A1" line="#8FD98A" />
      <g fontSize="18">
        {[40, 120, 210, 280, 370].map((x, i) => (
          <text key={x} x={x} y={430 + (i % 2) * 40}>🌼</text>
        ))}
      </g>
    </>
  );
}

function Train() {
  return (
    <>
      <rect width={W} height={H} fill="#5A3E8C" />
      {[30, 215].map((x) => (
        <g key={x}>
          <rect x={x - 8} y="62" width="171" height="186" rx="40" fill="#E9C46A" />
          <rect x={x} y="70" width="155" height="170" rx="34" fill="#24205A" />
          <svg x={x} y="70" width="155" height="170">
            <Stars n={12} seed={x / 10} maxY={170} />
            <Cloud x={90} y={130} s={0.8} fill="#4C4690" />
          </svg>
        </g>
      ))}
      <rect y="260" width={W} height="12" fill="#E9C46A" />
      <Floor color="#7A2E3B" line="#5E2230" />
      <rect y="300" width={W} height="90" fill="#C2405A" />
      <g fill="#A83250">
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={10 + k * 100} y="310" width="80" height="70" rx="14" />
        ))}
      </g>
    </>
  );
}

function School() {
  return (
    <>
      <Sky id="sk-sc" top="#8FD3FF" bottom="#FFF1F5" />
      <Cloud x={70} y={70} />
      <g transform="translate(110 130)">
        <rect width="180" height="200" fill="#FFF6E5" />
        <path d="M-14 0 L90 -50 L194 0Z" fill="#FF8A80" />
        <circle cx="90" cy="-14" r="16" fill="#FFFFFF" stroke="#FF8A80" strokeWidth="4" />
        {[20, 70, 120].map((x) => [30, 90].map((y) => <rect key={`${x}${y}`} x={x} y={y} width="36" height="34" rx="6" fill="#9AD7FF" />))}
        <rect x="70" y="140" width="40" height="60" rx="8" fill="#FFB86B" />
      </g>
      {/* 입학 현수막 */}
      <rect x="120" y="96" width="160" height="26" rx="8" fill="#FFFFFF" />
      <text x="200" y="115" fontSize="15" textAnchor="middle" fill="#E64980" fontWeight="bold">🌸 입학을 축하해요 🌸</text>
      {[30, 370].map((x) => (
        <g key={x}>
          <rect x={x - 5} y="250" width="10" height="120" fill="#A9744F" />
          <circle cx={x} cy="240" r="46" fill="#FFC9DE" />
          <circle cx={x + (x < 200 ? 26 : -26)} cy="262" r="30" fill="#FFB3D0" />
        </g>
      ))}
      <Floor color="#E9DCC9" line="#D8C7AE" />
    </>
  );
}

function Classroom() {
  return (
    <>
      <rect width={W} height={H} fill="#FFF4DC" />
      <rect x="40" y="70" width="320" height="150" rx="10" fill="#A9744F" />
      <rect x="50" y="80" width="300" height="130" rx="6" fill="#2F6B4F" />
      <text x="200" y="135" fontSize="28" textAnchor="middle" fill="#FFFFFF" fontWeight="bold">1학년 1반</text>
      <text x="200" y="175" fontSize="18" textAnchor="middle" fill="#FFE8A3">만나서 반가워요 ♡</text>
      <rect x="150" y="214" width="100" height="8" rx="3" fill="#D9C4A0" />
      {/* 게시판 그림들 */}
      {[60, 150, 240, 330].map((x, i) => (
        <rect key={x} x={x - 22} y="250" width="44" height="40" rx="4" fill={["#FFD43B", "#74C0FC", "#FF8FAB", "#8CE99A"][i]} transform={`rotate(${(i % 2 ? 4 : -4)} ${x} 270)`} />
      ))}
      <Floor color="#E0B77F" line="#C99A5B" />
      {/* 책상 */}
      {[90, 310].map((x) => (
        <g key={x}>
          <rect x={x - 50} y="420" width="100" height="14" rx="4" fill="#C48A5A" />
          <rect x={x - 44} y="434" width="8" height="60" fill="#8D6E63" />
          <rect x={x + 36} y="434" width="8" height="60" fill="#8D6E63" />
        </g>
      ))}
    </>
  );
}
