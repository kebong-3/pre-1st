"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell from "../LifeShell";
import { SvgHint, SwipeArea, TargetGlow, inRect, useSvgDrag } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import type { Pt } from "@/lib/shapes";
import { CORNER, SIDE, START, V, bladeY, paperAt } from "./body/cut";
import { Bob, Bubble, Cast, DragItem, Face, MyPet, Pad, Pop, Shine, T, origin, useBodyGame, useSvgSpin, useSvgSwipe, type Box } from "./body/parts";

const game = LIFE_BY_ID.get("scissors")!;

const SMALL: Pt = { x: 123, y: 266 };
const BIG: Pt = { x: 277, y: 268 };
/** 한 변을 이만큼 나눠 싹둑 */
const SNIPS = 7;
const KONGI: Box = [236, 190, 150, 190];

/**
 * 선 따라 오리기.
 * 0 손가락 구멍 → 1 첫 변 → 2·3 종이를 돌리고 다음 변 → 4 날 모으기 → 5 손잡이 쪽으로 건네기
 */
export default function ScissorsGame({ onAgain }: { onAgain: () => void }) {
  const { flow, s, win, isWon, later } = useBodyGame(game);
  const svg = useRef<SVGSVGElement>(null);
  const [inHole, setInHole] = useState({ thumb: false, rest: false });
  /** 단계마다 새로: 종이를 돌린 만큼, 자른 만큼 */
  const [work, setWork] = useState({ step: 0, turn: 0, cut: 0 });
  const live = useRef({ step: 0, turn: 0, cut: 0 });
  const base = useRef(0);
  const [shut, setShut] = useState(0);
  const [flip, setFlip] = useState(0);
  const flipRef = useRef(0);
  const [given, setGiven] = useState(false);

  const cutting = s >= 1 && s <= 3;
  const edge = Math.max(0, Math.min(2, s - 1));
  const w = work.step === s ? work : { step: s, turn: s === 1 ? 1 : 0, cut: 0 };
  const read = () => (live.current.step === s ? live.current : { step: s, turn: s === 1 ? 1 : 0, cut: 0 });
  const save = (n: { step: number; turn: number; cut: number }) => {
    live.current = n;
    setWork(n);
  };

  const cutTo = (v: number) => {
    const c = read();
    if (!cutting || isWon() || c.turn < 1) return;
    const n = Math.max(c.cut, Math.min(1, v));
    if (Math.floor(n * SNIPS) > Math.floor(c.cut * SNIPS)) playSfx("snip");
    save({ ...c, cut: n });
    if (n >= 0.985) {
      save({ ...c, cut: 1 });
      if (s === 3) {
        later(() => playSfx("magic"), 350);
        win(3000);
      } else win();
    }
  };
  const cut = useSvgDrag(svg, {
    disabled: !cutting || w.turn < 1 || w.cut >= 1,
    tap: () => {
      cutTo(read().cut + 1 / 6 + 0.001);
      return null;
    },
    onStart: () => {
      base.current = read().cut;
    },
    onMove: ({ dy }) => cutTo(base.current - dy / SIDE),
  });

  const turnPaper = useSvgSpin(svg, {
    cx: 200,
    cy: 250,
    disabled: !(s === 2 || s === 3) || w.turn >= 1,
    tapTurn: 0.17,
    onTurn: (d) => {
      const c = read();
      if (!(s === 2 || s === 3) || c.turn >= 1 || isWon()) return;
      const n = Math.min(1, c.turn + Math.abs(d) * 3);
      if (Math.floor(n * 5) > Math.floor(c.turn * 5)) playSfx("page");
      save({ ...c, turn: n });
      if (n >= 1) playSfx("ding");
    },
  });

  const close = useSvgSwipe(svg, {
    dir: "down",
    length: 90,
    disabled: s !== 4 || shut >= 1,
    tapAt: [[0, 60, 400, 400]],
    onProgress: (t) => {
      if (!isWon()) setShut(t);
    },
    onDone: () => {
      if (isWon()) return;
      setShut(1);
      playSfx("snip");
      win();
    },
  });

  const flipIt = useSvgSpin(svg, {
    cx: 130,
    cy: 300,
    disabled: s !== 5 || flip >= 1,
    tapTurn: 0.26,
    onTurn: (d) => {
      if (s !== 5 || flipRef.current >= 1 || isWon()) return;
      flipRef.current = Math.min(1, flipRef.current + Math.abs(d) * 2);
      setFlip(flipRef.current);
      if (flipRef.current >= 1) playSfx("ding");
    },
  });

  const help = () => {
    if (s === 0) {
      setInHole({ thumb: true, rest: true });
      win();
    } else if (cutting) {
      save({ step: s, turn: 1, cut: 1 });
      playSfx("snip");
      win(s === 3 ? 2600 : undefined);
    } else if (s === 4) {
      setShut(1);
      win();
    } else {
      flipRef.current = 1;
      setFlip(1);
      setGiven(true);
      win(2300);
    }
  };

  const dropFinger = (which: "thumb" | "rest", q: Pt) => {
    if (isWon()) return false;
    const small = Math.hypot(q.x - SMALL.x, q.y - SMALL.y);
    const big = Math.hypot(q.x - BIG.x, q.y - BIG.y);
    if (Math.min(small, big) > 72) {
      flow.miss("가위 손잡이에 있는 동그란 구멍에 쏙 넣어요.");
      return false;
    }
    if (small < big !== (which === "thumb")) {
      flow.miss(which === "thumb" ? "거긴 큰 구멍이라 헐렁헐렁! 엄지는 작은 구멍이에요." : "꾸욱, 작은 구멍은 비좁대요. 큰 구멍으로 가요.");
      return false;
    }
    playSfx("pop");
    const next = { ...inHole, [which]: true };
    setInHole(next);
    if (next.thumb && next.rest) win();
    return true;
  };

  let hint: { from: [number, number]; to?: [number, number] } | null = null;
  if (s === 0) hint = !inHole.thumb ? { from: [76, 408], to: [SMALL.x, SMALL.y] } : !inHole.rest ? { from: [316, 408], to: [BIG.x, BIG.y] } : null;
  else if (cutting && w.turn < 1) hint = { from: [290, 200], to: [290, 310] };
  else if (cutting && w.cut < 1) hint = { from: [START.x, bladeY(edge, 1, w.cut) + 40], to: [START.x, CORNER.y + 30] };
  else if (s === 4) hint = { from: [250, 170], to: [250, 260] };
  else if (s === 5 && flip < 1) hint = { from: [190, 230], to: [190, 360] };
  else if (s === 5 && !given) hint = { from: [130, 300], to: [300, 300] };

  const hatOn = s >= 4 || (s === 3 && w.cut >= 1);
  const paper = paperAt(edge, w.turn);
  const y = bladeY(edge, w.turn, w.cut);
  const snip = Math.abs(Math.cos(w.cut * SNIPS * Math.PI));

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-teal-50 to-amber-50">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="가위로 세모 오리기">
        <rect x={0} y={0} width={400} height={470} fill="#E9F7F1" />
        <path d="M0 0H400V470H0Z" fill="none" stroke="#CDEADF" strokeWidth={16} />

        {/* 0 손가락 자리 */}
        {s === 0 && (
          <g>
            <g transform="translate(200 172)">
              <Scissors open={26} k={1.45} mood={inHole.thumb && inHole.rest ? "giggle" : "smile"} />
            </g>
            <Hole at={SMALL} r={27} label="작은 구멍" on={inHole.thumb} color="#FF6B6B" />
            <Hole at={BIG} r={33} label="큰 구멍" on={inHole.rest} color="#339AF0" />
            {inHole.thumb && <Fingers at={SMALL} n={1} mood="giggle" />}
            {inHole.rest && <Fingers at={BIG} n={3} mood="giggle" />}
            {!inHole.thumb && (
              <DragItem svg={svg} at={[76, 408]} hit={[120, 110]} label="엄지" onDrop={(q) => dropFinger("thumb", q)}>
                <Fingers at={{ x: 0, y: -10 }} n={1} mood="smile" />
                <T x={0} y={50} size={20} fill="#C92A2A">
                  엄지
                </T>
              </DragItem>
            )}
            {!inHole.rest && (
              <DragItem svg={svg} at={[316, 408]} hit={[150, 110]} label="다른 손가락들" onDrop={(q) => dropFinger("rest", q)}>
                <Fingers at={{ x: 0, y: -10 }} n={3} mood="smile" />
                <T x={0} y={50} size={20} fill="#1864AB">
                  다른 손가락들
                </T>
              </DragItem>
            )}
            <MyPet x={-14} y={6} size={140} mood="curious" />
          </g>
        )}

        {/* 1~3 오리기 */}
        {cutting && (
          <g>
            <motion.g animate={hatOn ? { opacity: 0, y: 160 } : { opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
              <g transform={`translate(${paper.x} ${paper.y}) rotate(${paper.rotate}) translate(${-paper.pivot.x} ${-paper.pivot.y})`}>
                <Paper edge={edge} cut={w.cut} />
              </g>
            </motion.g>
            {!hatOn && (
              <g transform={`translate(${START.x} ${y + 34})`} pointerEvents="none">
                <Scissors open={w.turn < 1 ? 6 : 8 + snip * 24} k={0.86} mood={w.turn < 1 ? "smile" : w.cut > 0 ? "giggle" : "smile"} />
              </g>
            )}
            {w.turn < 1 && (
              <g pointerEvents="none">
                <path d="M96 176A130 130 0 0 1 304 176" stroke="#FAB005" strokeWidth={9} strokeDasharray="18 12" fill="none" strokeLinecap="round" />
                <path d="M284 170L308 182L306 154" stroke="#FAB005" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <Bubble x={200} y={100} text="빙글~ 나를 돌려 줘!" size={20} />
              </g>
            )}
            {!hatOn && w.turn >= 1 && w.cut > 0.12 && w.cut < 1 && <Bubble x={320} y={y + 10} text={["싹둑!", "싹둑싹둑!", "사각!"][Math.floor(w.cut * SNIPS) % 3]} size={19} fill="#FFF3BF" />}
            {!hatOn && <MyPet x={-18} y={344} size={132} mood={w.cut >= 1 ? "cheer" : "happy"} />}
            {hatOn && (
              <g>
                <HatPet x={90} y={190} size={220} fresh />
                <Shine spots={[[90, 170], [320, 190], [330, 330], [70, 330]]} />
                <Bubble x={200} y={436} text="짠! 고깔모자다!" size={24} fill="#FFF3BF" />
              </g>
            )}
          </g>
        )}

        {/* 4 날 모으기 */}
        {s === 4 && (
          <g>
            <g transform="translate(196 206) rotate(90)">
              <Scissors open={46 * (1 - shut)} k={1.35} mood={shut >= 1 ? "sleepy" : "wow"} oneSide />
            </g>
            <Bubble x={150} y={94} text={shut >= 1 ? "합!" : "아아아~ 입 다물게 해 줘!"} size={20} />
            {shut < 1 && (
              <Bob y={18} dur={1}>
                <path d="M330 92V138M312 122L330 144L348 122" stroke="#FAB005" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </Bob>
            )}
            <HatPet x={214} y={262} size={190} />
          </g>
        )}

        {/* 5 건네기 */}
        {s === 5 && (
          <g>
            <Cast id="kongi" x={214} y={176} size={200} mood={given ? "love" : flip >= 1 ? "cheer" : "surprised"} />
            <Bubble x={300} y={188} text={given ? "고마워고마워!" : flip >= 1 ? "손잡이다! 이리 줘!" : "있잖아, 뾰족한 쪽이야!"} size={19} />
            <HatPet x={-14} y={6} size={160} />
            {flip >= 1 && !given && <TargetGlow rect={KONGI} />}
            {!given && flip < 1 && (
              <g transform={`translate(130 300) rotate(${90 + 180 * flip})`}>
                <Scissors open={0} k={0.95} mood="smile" />
              </g>
            )}
            {!given && flip < 1 && (
              <g pointerEvents="none">
                <path d="M46 372A112 112 0 0 0 214 372" stroke="#FAB005" strokeWidth={9} strokeDasharray="18 12" fill="none" strokeLinecap="round" />
                <path d="M50 398L44 370L72 376" stroke="#FAB005" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
            {!given && flip >= 1 && (
              <DragItem
                svg={svg}
                at={[130, 300]}
                hit={[220, 120]}
                label="날을 모은 가위"
                onDrop={(q) => {
                  if (!inRect(q, KONGI, 24)) {
                    flow.miss("오른쪽에 있는 콩이한테 건네줘요.");
                    return false;
                  }
                  setGiven(true);
                  playSfx("yay");
                  win(2400);
                  return true;
                }}
              >
                <g transform="rotate(-90)">
                  <Scissors open={0} k={0.95} mood="sleepy" />
                </g>
              </DragItem>
            )}
            {given && (
              <Pop at={[250, 330]}>
                <g transform="translate(236 338) rotate(-90)">
                  <Scissors open={0} k={0.8} mood="giggle" />
                </g>
                <Shine spots={[[120, 250], [370, 250], [180, 400]]} />
              </Pop>
            )}
          </g>
        )}

        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${w.turn >= 1}-${Math.floor(w.cut * 3)}-${inHole.thumb}-${flip >= 1}`} delay={5} />}
        <Pad drag={cut} label="가위로 오리기" />
        <Pad drag={turnPaper} label="종이 돌리기" />
        <SwipeArea swipe={close} label="가위 날 모으기" />
        <Pad drag={flipIt} label="가위 돌리기" />
      </svg>
    </LifeShell>
  );
}

/** 색종이(세모 점선). 종이 좌표계로 그린다 */
function Paper({ edge, cut }: { edge: number; cut: number }) {
  const mid = { x: (V[0].x + V[2].x) / 3, y: -SIDE / 2 };
  const a = V[edge];
  const b = V[(edge + 1) % 3];
  const slit = "#5B7F72";
  return (
    <g>
      <rect x={mid.x - 150} y={mid.y - 158} width={300} height={316} rx={12} fill="#A5D8FF" stroke="#4DABF7" strokeWidth={4} />
      {[-100, -40, 20, 80].map((d) => (
        <path key={d} d={`M${mid.x - 150} ${mid.y + d}H${mid.x + 150}`} stroke="#D0EBFF" strokeWidth={7} />
      ))}
      <path d={`M${V[0].x} ${V[0].y}L${V[1].x} ${V[1].y}L${V[2].x} ${V[2].y}Z`} fill="#FFD6E7" stroke="#E64980" strokeWidth={5} strokeDasharray="4 12" strokeLinecap="round" strokeLinejoin="round" />
      <Face x={mid.x} y={mid.y} k={1.3} mood="giggle" />
      {/* 종이 끝에서 들어온 자리와 이미 자른 곳 */}
      <path d={`M0 ${mid.y + 158}V0`} stroke={slit} strokeWidth={7} />
      {edge >= 1 && <path d={`M${V[0].x} ${V[0].y}L${V[1].x} ${V[1].y}`} stroke={slit} strokeWidth={7} strokeLinecap="round" />}
      {edge >= 2 && <path d={`M${V[1].x} ${V[1].y}L${V[2].x} ${V[2].y}`} stroke={slit} strokeWidth={7} strokeLinecap="round" />}
      {cut > 0 && <path d={`M${a.x} ${a.y}L${a.x + (b.x - a.x) * cut} ${a.y + (b.y - a.y) * cut}`} stroke={slit} strokeWidth={7} strokeLinecap="round" />}
    </g>
  );
}

/** 끝이 둥근 가위. 날이 위, 축이 (0,0). open: 벌린 각도 */
function Scissors({ open, k, mood, oneSide = false }: { open: number; k: number; mood: "smile" | "giggle" | "wow" | "sleepy"; oneSide?: boolean }) {
  const a = oneSide ? -open : -open / 2;
  const b = oneSide ? 0 : open / 2;
  const half = (r: number, flipX: 1 | -1, big: boolean) => (
    <g transform={`rotate(${r}) scale(${flipX} 1)`}>
      <path d="M-7 8L-3 -84Q4 -98 11 -84L9 8Z" fill="#E9ECEF" stroke="#868E96" strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M5 6Q18 26 26 40" stroke="#FF922B" strokeWidth={15} strokeLinecap="round" fill="none" />
      <ellipse cx={38} cy={70} rx={big ? 28 : 23} ry={big ? 32 : 24} fill="none" stroke="#FF922B" strokeWidth={12} />
    </g>
  );
  return (
    <g transform={`scale(${k})`} pointerEvents="none">
      {half(b, -1, false)}
      {half(a, 1, true)}
      <circle r={17} fill="#FFD43B" stroke="#F08C00" strokeWidth={3.5} />
      <Face x={0} y={-1} k={0.6} mood={mood} />
    </g>
  );
}

function Hole({ at, r, label, on, color }: { at: Pt; r: number; label: string; on: boolean; color: string }) {
  return (
    <g pointerEvents="none">
      {!on && (
        <Bob y={-3} dur={0.9}>
          <circle cx={at.x} cy={at.y} r={r} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={5} strokeDasharray="10 8" />
        </Bob>
      )}
      <T x={at.x} y={at.y + 72} size={18} fill={color}>
        {label}
      </T>
    </g>
  );
}

function Fingers({ at, n, mood }: { at: Pt; n: number; mood: "smile" | "giggle" }) {
  return (
    <g transform={`translate(${at.x} ${at.y})`} pointerEvents="none">
      {Array.from({ length: n }, (_, i) => {
        const x = (i - (n - 1) / 2) * 25;
        return <rect key={i} x={x - (n === 1 ? 21 : 13)} y={-30 - (i === 1 ? 7 : 0)} width={n === 1 ? 42 : 26} height={64} rx={n === 1 ? 21 : 13} fill="#FFE0CC" stroke="#E9A886" strokeWidth={4} />;
      })}
      <Face x={0} y={-6} k={0.85} mood={mood} />
    </g>
  );
}

/** 오린 세모를 고깔모자로 쓴 내 펫 */
function HatPet({ x, y, size, fresh = false }: { x: number; y: number; size: number; fresh?: boolean }) {
  const hx = x + size / 2;
  const hy = y + size * 0.34;
  const w = size * 0.2;
  const h = size * 0.36;
  return (
    <g pointerEvents="none">
      <MyPet x={x} y={y} size={size} mood="cheer" />
      <motion.g initial={fresh ? { y: -120, rotate: -260, scale: 2 } : false} animate={{ y: 0, rotate: 8, scale: 1 }} transition={{ type: "spring", stiffness: 90, damping: 11 }} style={origin(hx, hy)}>
        <path d={`M${hx - w} ${hy}L${hx} ${hy - h}L${hx + w} ${hy}Q${hx} ${hy + 10} ${hx - w} ${hy}Z`} fill="#FFD6E7" stroke="#E64980" strokeWidth={5} strokeLinejoin="round" />
        <circle cx={hx - w * 0.3} cy={hy - h * 0.2} r={5} fill="#4DABF7" />
        <circle cx={hx + w * 0.3} cy={hy - h * 0.28} r={5} fill="#69DB7C" />
        <circle cx={hx} cy={hy - h * 0.55} r={5} fill="#FFD43B" />
        <circle cx={hx} cy={hy - h} r={10} fill="#FFD43B" stroke="#F08C00" strokeWidth={3} />
      </motion.g>
    </g>
  );
}
