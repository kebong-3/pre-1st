"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell from "../LifeShell";
import { SvgHint, SwipeArea, TargetGlow, inRect } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { Bob, Bubble, DragItem, Face, MyPet, Pad, Pop, Shine, Splat, T, useBodyGame, useSoftSfx, useSvgSpin, useSvgSwipe, type Box } from "./body/parts";

const game = LIFE_BY_ID.get("sharpen")!;

/** 손잡이가 도는 가운데 */
const HUB: [number, number] = [308, 218];
const ARM = 58;
/** 이만큼 돌리면 다 깎인다(바퀴) */
const TURNS = 4;
const HOLE: Box = [70, 170, 110, 96];
const GRAB: Box = [120, 110, 160, 130];
const BIN: Box = [276, 330, 116, 126];
/** 가루가 쌓이는 자리(내 펫 머리 위): 꼬불꼬불 가발이 된다 */
const CURLS: [number, number, number][] = [[52, 344, 0], [80, 336, 40], [34, 360, 200], [98, 352, 120], [66, 326, 260], [44, 332, 90], [92, 334, 310], [70, 312, 20]];

/**
 * 돌리는 연필깎이.
 * 0 구멍에 곧게 쏙 → 1 몸통 잡기 → 2 손잡이 빙글빙글(헛돌면 끝) → 3 연필 빼기 → 4 가루통 비우기
 */
export default function SharpenGame({ onAgain }: { onAgain: () => void }) {
  const { flow, s, win, isWon, later } = useBodyGame(game);
  const svg = useRef<SVGSVGElement>(null);
  const soft = useSoftSfx(150);
  const [pencilIn, setPencilIn] = useState(false);
  const [near, setNear] = useState(0);
  const [held, setHeld] = useState(false);
  const [rot, setRot] = useState(0);
  const [cut, setCut] = useState(0);
  const cutRef = useRef(0);
  const [out, setOut] = useState(0);
  const [emptied, setEmptied] = useState(false);

  const spin = useSvgSpin(svg, {
    cx: HUB[0],
    cy: HUB[1],
    disabled: s !== 2,
    tapTurn: 0.5,
    onTurn: (d) => {
      if (s !== 2) return;
      setRot((r) => r + d * 360);
      if (isWon()) return;
      // 어느 쪽으로 돌려도 깎인다
      cutRef.current = Math.min(1, cutRef.current + Math.abs(d) / TURNS);
      setCut(cutRef.current);
      soft("sharpen");
      if (cutRef.current >= 1) {
        playSfx("whoosh");
        win(2300);
      }
    },
  });

  const pull = useSvgSwipe(svg, {
    dir: "left",
    length: 110,
    disabled: s !== 3 || out >= 1,
    tapAt: [[0, 100, 400, 370]],
    onProgress: (t) => {
      if (!isWon()) setOut(t);
    },
    onDone: () => {
      if (isWon()) return;
      setOut(1);
      playSfx("sparkle");
      win(2100);
    },
  });

  const help = () => {
    if (s === 0) {
      setPencilIn(true);
      win();
    } else if (s === 1) {
      setHeld(true);
      win();
    } else if (s === 2) {
      setCut(1);
      setRot((r) => r + 360);
      win();
    } else if (s === 3) {
      setOut(1);
      win();
    } else if (s === 4) {
      setEmptied(true);
      win();
    }
  };

  let hint: { from: [number, number]; to?: [number, number] } | null = null;
  if (s === 0 && !pencilIn) hint = { from: [228, 400], to: [118, 218] };
  else if (s === 1 && !held) hint = { from: [318, 400], to: [200, 160] };
  else if (s === 3) hint = { from: [110, 218], to: [20, 218] };
  else if (s === 4 && !emptied) hint = { from: [200, 288], to: [334, 390] };

  const curls = Math.floor(cut * CURLS.length + 0.001);
  const wobble = s === 1 && !held;
  const loose = s === 2 && cut >= 1;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-sky-50 to-emerald-50">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="돌리는 연필깎이">
        <rect x={0} y={0} width={400} height={310} fill="#EFF8FF" />
        <rect x={24} y={24} width={118} height={74} rx={10} fill="#fff" stroke="#A5D8FF" strokeWidth={5} />
        <path d="M40 80L66 50L88 72L104 58L126 80Z" fill="#B2F2BB" />
        <circle cx={112} cy={46} r={9} fill="#FFE066" />
        <rect x={0} y={306} width={400} height={164} fill="#EBCB98" />
        <rect x={0} y={304} width={400} height={8} fill="#CFA466" />

        <Bob x={wobble ? 5 : 0} rotate={wobble ? 1.5 : 0} dur={0.22} origin={[200, 300]}>
          {/* 연필(구멍 속은 몸통에 가려진다) */}
          {pencilIn && !(s === 3 && out >= 1) && s <= 3 && (
            <g transform={`translate(${152 + cut * 14 - out * 96} 218)`}>
              <BigPencil sharp={cut} />
            </g>
          )}
          {/* 손잡이 축 */}
          <rect x={262} y={HUB[1] - 9} width={42} height={18} fill="#ADB5BD" stroke="#868E96" strokeWidth={3} />
          {/* 몸통 */}
          <path d="M132 170Q132 128 176 128H224Q268 128 268 170V306H132Z" fill="#FF8787" stroke="#E03131" strokeWidth={5} />
          <ellipse cx={136} cy={218} rx={10} ry={20} fill="#495057" />
          <Face x={192} y={178} k={1.6} mood={wobble ? "wow" : loose ? "giggle" : s === 2 && cut > 0 ? "ugh" : "smile"} />
          {/* 가루통 */}
          {s < 4 && <Drawer x={200} y={274} fill={cut} />}
          {s === 4 && <rect x={144} y={244} width={112} height={58} rx={8} fill="#C92A2A" />}

          {/* 손잡이: 손가락을 따라 빙글빙글 */}
          <motion.g animate={{ rotate: loose ? rot + 900 : rot }} initial={false} transition={loose ? { duration: 1.6, ease: "easeOut" } : { duration: 0 }} style={{ originX: `${HUB[0]}px`, originY: `${HUB[1]}px`, transformBox: "view-box" }}>
            <path d={`M${HUB[0]} ${HUB[1]}V${HUB[1] - ARM}`} stroke="#868E96" strokeWidth={16} strokeLinecap="round" />
            <path d={`M${HUB[0]} ${HUB[1]}V${HUB[1] - ARM}`} stroke="#DEE2E6" strokeWidth={8} strokeLinecap="round" />
            <circle cx={HUB[0]} cy={HUB[1]} r={14} fill="#ADB5BD" stroke="#868E96" strokeWidth={4} />
            <circle cx={HUB[0]} cy={HUB[1] - ARM} r={24} fill="#4DABF7" stroke="#1C7ED6" strokeWidth={5} />
            <circle cx={HUB[0] - 7} cy={HUB[1] - ARM - 8} r={5} fill="#fff" opacity={0.7} />
          </motion.g>
          {held && s <= 3 && (
            <Pop at={[196, 132]}>
              <Paw x={196} y={130} />
            </Pop>
          )}
        </Bob>

        {s === 2 && !loose && (
          <g pointerEvents="none">
            <circle cx={HUB[0]} cy={HUB[1]} r={84} fill="none" stroke="#FAB005" strokeWidth={6} strokeDasharray="16 12" opacity={0.8} />
            <path d={`M${HUB[0] + 8} ${HUB[1] + 68}l-18 16l18 16`} stroke="#FAB005" strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <rect x={150} y={24} width={226} height={26} rx={13} fill="#fff" />
            <rect x={150} y={24} width={Math.max(26, 226 * cut)} height={26} rx={13} fill="#69DB7C" />
            <T x={263} y={44} size={17} fill="#2B8A3E">
              {cut < 0.05 ? "돌돌돌" : cut < 0.5 ? "사각사각" : "조금만 더 돌돌"}
            </T>
          </g>
        )}
        {loose && <Bubble x={280} y={98} text="어? 헛돈다! 다 됐다!" size={21} />}
        {wobble && <Bubble x={210} y={118} text="덜덜덜~ 나 좀 잡아 줘!" />}

        {/* 내 펫과 꼬불꼬불 가발 */}
        <MyPet x={-8} y={302} size={168} mood={loose ? "surprised" : curls > 4 ? "giggle" : s === 3 && out >= 1 ? "cheer" : "happy"} />
        {s >= 2 &&
          !emptied &&
          CURLS.slice(0, s === 2 ? curls : 8).map(([x, y, r], i) => (
            <motion.g key={i} initial={{ x: 90, y: -90, opacity: 0 }} animate={{ x: 0, y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 160, damping: 13 }}>
              <Curl x={x} y={y} r={r} />
            </motion.g>
          ))}
        {s === 2 && curls >= 6 && !loose && <Bubble x={96} y={318} text="꼬불꼬불 가발이다!" size={17} />}

        {/* 0 연필 */}
        {s === 0 && !pencilIn && (
          <g>
            <TargetGlow rect={[104, 180, 60, 76]} />
            <DragItem
              svg={svg}
              at={[228, 400]}
              hit={[230, 110]}
              label="연필"
              onMoveAt={(p) => setNear(Math.max(0, Math.min(1, 1 - (Math.hypot(p.x - 118, p.y - 218) - 30) / 150)))}
              onLift={(up) => {
                if (!up) setNear(0);
              }}
              onDrop={(p) => {
                if (!inRect(p, HOLE, 34)) {
                  flow.miss("음… 까만 구멍에… 곧게 쏙 넣어 보자.");
                  return false;
                }
                setPencilIn(true);
                playSfx("pop");
                win();
                return true;
              }}
            >
              {/* 구멍에 가까울수록 곧게 펴진다 */}
              <g transform={`rotate(${-24 * (1 - near)}) translate(${70 - 58 * near} 0)`}>
                <BigPencil sharp={0} />
              </g>
            </DragItem>
          </g>
        )}

        {/* 1 잡아 주는 손 */}
        {s === 1 && !held && (
          <g>
            <TargetGlow rect={[140, 122, 120, 70]} />
            <DragItem
              svg={svg}
              at={[318, 400]}
              hit={[120, 110]}
              label="잡아 주는 손"
              onDrop={(p) => {
                if (!inRect(p, GRAB, 30)) {
                  flow.miss("손을… 빨간 몸통 위에… 올려 줘.");
                  return false;
                }
                setHeld(true);
                playSfx("knock");
                win();
                return true;
              }}
            >
              <Paw x={0} y={0} />
            </DragItem>
          </g>
        )}

        {/* 3 뾰족해진 연필 */}
        {s === 3 && out >= 1 && (
          <Pop at={[280, 390]}>
            <g transform="translate(378 398) scale(1.1)">
              <BigPencil sharp={1} />
            </g>
            <Shine spots={[[380, 372], [350, 440], [300, 366]]} />
            <Bubble x={290} y={376} text="뾰족! 준비 끝!" />
          </Pop>
        )}

        {/* 4 가루통 비우기 */}
        {s === 4 && (
          <g>
            <path d="M284 350H386L376 452H294Z" fill="#8CE99A" stroke="#2F9E44" strokeWidth={5} strokeLinejoin="round" />
            <rect x={276} y={336} width={118} height={20} rx={9} fill="#51CF66" stroke="#2F9E44" strokeWidth={4} />
            <Face x={335} y={398} k={1.3} mood={emptied ? "giggle" : "smile"} />
            <T x={335} y={440} size={18} fill="#1B5E2A">
              쓰레기통
            </T>
            <TargetGlow rect={BIN} />
            {!emptied ? (
              <DragItem
                svg={svg}
                at={[200, 274]}
                hit={[140, 96]}
                label="가루통"
                onDrop={(p) => {
                  if (!inRect(p, BIN, 40)) {
                    flow.miss("가루통을… 초록 쓰레기통 위로… 가져가자.");
                    return false;
                  }
                  setEmptied(true);
                  playSfx("rustle");
                  later(() => playSfx("burp"), 700);
                  win(2300);
                  return true;
                }}
              >
                <Drawer x={0} y={0} fill={1} />
              </DragItem>
            ) : (
              <g>
                <motion.g initial={{ x: 134, y: 26, rotate: 150 }} animate={{ x: 0, y: 0, rotate: 0 }} transition={{ delay: 0.5, duration: 0.5 }}>
                  <Drawer x={200} y={274} fill={0} />
                </motion.g>
                <Splat x={335} y={330} items={["🌀", "✨", "🌀", "✨"]} r={48} />
                <Bubble x={318} y={332} text="냠냠, 꺼억!" />
              </g>
            )}
          </g>
        )}

        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}`} delay={5} />}
        {s === 2 && !loose && <SvgHint from={[HUB[0] + 40, HUB[1] - 50]} to={[HUB[0] + 40, HUB[1] + 60]} resetKey="spin" delay={4} />}
        <Pad drag={spin} label="손잡이 돌리기" />
        <SwipeArea swipe={pull} label="연필 빼기" />
      </svg>
    </LifeShell>
  );
}

/** 누운 연필: 심 끝이 (0,0), 몸은 왼쪽으로. sharp 0 뭉툭 ~ 1 뾰족 */
function BigPencil({ sharp }: { sharp: number }) {
  const tip = -16 + sharp * 16;
  const flat = 9 * (1 - sharp) + 0.5;
  return (
    <g>
      <rect x={-186} y={-15} width={18} height={30} rx={6} fill="#FFA8C5" stroke="#E64980" strokeWidth={3} />
      <rect x={-170} y={-15} width={12} height={30} fill="#CED4DA" stroke="#868E96" strokeWidth={3} />
      <rect x={-158} y={-15} width={116} height={30} fill="#FFD43B" stroke="#E8A200" strokeWidth={3} />
      <path d="M-158 -5H-42M-158 6H-42" stroke="#F59F00" strokeWidth={3} />
      <path d={`M-42 -15L${tip} ${-flat}Q${tip + 4 * (1 - sharp)} 0 ${tip} ${flat}L-42 15Z`} fill="#FFE8CC" stroke="#E8A200" strokeWidth={3} strokeLinejoin="round" />
      <path d={`M${tip - 12} ${-flat - 3.6 * (sharp + 0.4)}L${tip} ${-flat}Q${tip + 6 * (1 - sharp)} 0 ${tip} ${flat}L${tip - 12} ${flat + 3.6 * (sharp + 0.4)}Z`} fill="#343A40" strokeLinejoin="round" />
    </g>
  );
}

function Drawer({ x, y, fill }: { x: number; y: number; fill: number }) {
  const n = Math.round(fill * 7);
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-54} y={-28} width={108} height={56} rx={9} fill="#E7F5FF" stroke="#74C0FC" strokeWidth={4} />
      {Array.from({ length: n }, (_, i) => (
        <Curl key={i} x={-38 + (i % 4) * 25} y={12 - Math.floor(i / 4) * 18} r={i * 70} k={0.6} />
      ))}
      <rect x={-18} y={18} width={36} height={12} rx={6} fill="#4DABF7" />
    </g>
  );
}

/** 돌돌 말린 연필 가루 */
function Curl({ x, y, r, k = 1 }: { x: number; y: number; r: number; k?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`} pointerEvents="none">
      <path d="M0 0q8 -8 14 0t-4 16q-20 6 -24 -12t14 -24q28 -4 30 22" stroke="#E8A200" strokeWidth={9} fill="none" strokeLinecap="round" />
      <path d="M0 0q8 -8 14 0t-4 16q-20 6 -24 -12t14 -24q28 -4 30 22" stroke="#FFE8CC" strokeWidth={5.5} fill="none" strokeLinecap="round" />
    </g>
  );
}

function Paw({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="#FFE0CC" stroke="#E9A886" strokeWidth={3.5}>
      {[-28, -9, 10, 29].map((dx, i) => (
        <rect key={dx} x={dx - 10} y={-4} width={20} height={i === 0 || i === 3 ? 32 : 40} rx={10} />
      ))}
      <ellipse cx={0} cy={-8} rx={42} ry={24} />
    </g>
  );
}
