"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell from "../LifeShell";
import { SvgHint, useSvgDrag } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { samplePath, toPath, type Pt } from "@/lib/shapes";
import { Bob, Bubble, DragItem, Face, MyPet, Pad, Pop, Shine, T, origin, useBodyGame, useSoftSfx } from "./body/parts";
import { useFollow } from "./body/follow";

const game = LIFE_BY_ID.get("grip")!;

/** 연필 끝과 몸통 방향 */
const TIP: Pt = { x: 106, y: 352 };
const U = { x: 0.6, y: -0.8 };
const N = { x: 0.8, y: 0.6 };
const on = (d: number, side: number): Pt => ({ x: TIP.x + U.x * d + N.x * side, y: TIP.y + U.y * d + N.y * side });
const PALM: Pt = { x: 326, y: 312 };

type FingerId = "thumb" | "index" | "middle";
type Finger = { id: FingerId; name: string; rest: Pt; slot: Pt; bend: Pt; w: number; color: string; dark: string };
const FINGERS: Finger[] = [
  { id: "middle", name: "가운뎃손가락", rest: { x: 300, y: 424 }, slot: on(84, 42), bend: { x: 266, y: 358 }, w: 48, color: "#B2F2BB", dark: "#40C057" },
  { id: "index", name: "검지", rest: { x: 340, y: 186 }, slot: on(118, -38), bend: { x: 262, y: 166 }, w: 48, color: "#A5D8FF", dark: "#339AF0" },
  { id: "thumb", name: "엄지", rest: { x: 226, y: 398 }, slot: on(152, 26), bend: { x: 270, y: 276 }, w: 56, color: "#FFC9C9", dark: "#FF6B6B" },
];
/** 힘: 이 사이면 알맞다 */
const SOFT = 0.34;
const HARD = 0.66;
const KNOB = (v: number) => 62 + v * 276;
const LINE = samplePath([
  { x: 70, y: 372 },
  { x: 318, y: 372 },
]);

/**
 * 연필 바르게 잡기.
 * 0 엄지·검지 자리 → 1 가운뎃손가락 받치기 → 2 힘 맞추기 → 3 짧은 줄 긋기
 */
export default function GripGame({ onAgain }: { onAgain: () => void }) {
  const { flow, s, win, isWon } = useBodyGame(game);
  const svg = useRef<SVGSVGElement>(null);
  const soft = useSoftSfx(260);
  const [placed, setPlaced] = useState<FingerId[]>([]);
  const [moving, setMoving] = useState<{ id: FingerId; p: Pt } | null>(null);
  const [force, setForce] = useState(1);
  const forceRef = useRef(1);

  const place = (f: Finger, p: Pt) => {
    setMoving(null);
    if (isWon()) return false;
    if (Math.hypot(p.x - f.slot.x, p.y - f.slot.y) > 58) {
      const d = (p.x - TIP.x) * U.x + (p.y - TIP.y) * U.y;
      const side = Math.abs((p.x - TIP.x) * N.x + (p.y - TIP.y) * N.y);
      flow.miss(side < 70 && d < 62 ? "거긴 뾰족한 끝이에요! 조금 위로 올라가요." : side < 70 && d > 205 ? "너무 위를 잡으면 연필이 휘청휘청! 조금 아래로요." : "연필 위에 같은 색 동그라미를 찾아봐요.");
      return false;
    }
    playSfx("pop");
    const next = [...placed, f.id];
    setPlaced(next);
    if (s === 0 ? next.includes("thumb") && next.includes("index") : next.includes("middle")) win();
    return true;
  };

  const squeeze = useSvgDrag(svg, {
    disabled: s !== 2,
    tap: () => {
      if (isWon()) return null;
      forceRef.current = 0.5;
      setForce(0.5);
      win();
      return null;
    },
    onMove: ({ x }) => {
      if (s !== 2 || isWon()) return;
      const v = Math.max(0, Math.min(1, (x - 62) / 276));
      forceRef.current = v;
      setForce(v);
      if (v > HARD || v < SOFT) soft(v > HARD ? "squeak" : "slide");
    },
    onEnd: () => {
      if (s !== 2 || isWon()) return;
      const v = forceRef.current;
      if (v >= SOFT && v <= HARD) win();
      else flow.miss(v > HARD ? "끄응! 연필이 답답하대요. 힘을 조금 빼 볼까요?" : "미끌! 연필이 도망가요. 조금만 더 잡아 볼까요?");
    },
  });

  const line = useFollow(svg, { id: "line", pts: LINE.pts, stops: LINE.corners.slice(1), disabled: s !== 3, onDone: () => win(2500) });

  const help = () => {
    if (s === 0) {
      setPlaced(["thumb", "index"]);
      win();
    } else if (s === 1) {
      setPlaced(["thumb", "index", "middle"]);
      win();
    } else if (s === 2) {
      setForce(0.5);
      win();
    } else {
      line.finish();
      win();
    }
  };

  const todo = FINGERS.filter((f) => !placed.includes(f.id) && (s === 0 ? f.id !== "middle" : s === 1 && f.id === "middle")).reverse();
  let hint: { from: [number, number]; to?: [number, number] } | null = null;
  if (todo[0]) hint = { from: [todo[0].rest.x, todo[0].rest.y], to: [todo[0].slot.x, todo[0].slot.y] };
  else if (s === 2) hint = { from: [KNOB(force), 430], to: [KNOB(0.5), 430] };
  else if (s === 3 && !line.done) hint = { from: [LINE.pts[line.at].x, 372], to: [318, 372] };

  const f = s === 2 ? force : 0.5;
  const tight = f > HARD ? (f - HARD) / (1 - HARD) : 0;
  const loose = f < SOFT ? (SOFT - f) / SOFT : 0;
  const mood = tight > 0 ? "ugh" : loose > 0 ? "wow" : s >= 2 ? "giggle" : "smile";
  /** 3단계: 연필 끝이 선을 따라간다 */
  const last = line.ink.at(-1)?.at(-1);
  const head: Pt = line.done ? LINE.pts[LINE.pts.length - 1] : last ? { x: Math.max(50, Math.min(330, last.x)), y: Math.max(330, Math.min(410, last.y)) } : LINE.pts[0];
  const inkEnd = line.ink.at(-1)?.at(-1) ?? LINE.pts[0];

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-amber-50 to-sky-50">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="연필 잡는 손">
        <rect x={0} y={0} width={400} height={470} fill="#FFF8E8" />
        <rect x={16} y={s === 3 ? 230 : 300} width={368} height={s === 3 ? 226 : 156} rx={16} fill="#fff" stroke="#E9DDC7" strokeWidth={4} />
        {s < 3 && <MyPet x={-12} y={12} size={150} mood={tight > 0 ? "worried" : loose > 0 ? "surprised" : flow.toast ? "cheer" : "curious"} />}

        {s < 3 && (
          <motion.g animate={{ x: -loose * 34 * U.x, y: -loose * 34 * U.y }} transition={{ duration: 0.12 }}>
            {/* 연필 뒤로 가는 가운뎃손가락 */}
            <FingerArt f={FINGERS[0]} tip={tipOf(FINGERS[0], placed, moving)} tight={tight} face={s === 1 || placed.includes("middle")} />
            <Bob x={tight * 3} dur={0.15}>
              <PencilArt mood={mood} bend={tight} />
            </Bob>
            {todo.map((x) => (
              <Bob key={x.id} y={-3} dur={0.8}>
                <circle cx={x.slot.x} cy={x.slot.y} r={30} fill={x.color} fillOpacity={0.55} stroke={x.dark} strokeWidth={6} strokeDasharray="11 8" />
              </Bob>
            ))}
            {/* 손바닥 */}
            <circle cx={PALM.x} cy={PALM.y} r={62} fill="#FFE0CC" stroke="#E9A886" strokeWidth={5} />
            <FingerArt f={FINGERS[1]} tip={tipOf(FINGERS[1], placed, moving)} tight={tight} face />
            <FingerArt f={FINGERS[2]} tip={tipOf(FINGERS[2], placed, moving)} tight={tight} face />
            <circle cx={PALM.x + 6} cy={PALM.y} r={42} fill="#FFE0CC" />
          </motion.g>
        )}

        {/* 손가락 이름표와 끄는 자리 */}
        {todo.map((x) => (
          <g key={x.id}>
            {moving?.id !== x.id && (
              <T x={x.id === "middle" ? 196 : x.rest.x} y={x.id === "index" ? x.rest.y - 40 : x.rest.y + (x.id === "thumb" ? 50 : 8)} size={20} fill={x.dark}>
                {x.name}
              </T>
            )}
            <DragItem svg={svg} at={[x.rest.x, x.rest.y]} hit={[92, 92]} label={x.name} onMoveAt={(p) => setMoving({ id: x.id, p })} onLift={(up) => !up && setMoving(null)} onDrop={(p) => place(x, p)}>
              <g />
            </DragItem>
          </g>
        ))}

        {/* 2 힘 조절 */}
        {s === 2 && (
          <g>
            <rect x={36} y={412} width={328} height={36} rx={18} fill="#F1F3F5" stroke="#CED4DA" strokeWidth={3} />
            <rect x={KNOB(SOFT)} y={412} width={KNOB(HARD) - KNOB(SOFT)} height={36} fill="#B2F2BB" stroke="#51CF66" strokeWidth={3} />
            <T x={72} y={402} size={18} fill="#1C7ED6">
              살살
            </T>
            <T x={200} y={402} size={18} fill="#2B8A3E">
              알맞게
            </T>
            <T x={330} y={402} size={18} fill="#E03131">
              꽈악
            </T>
            <circle cx={KNOB(force)} cy={430} r={30} fill="#FFD43B" stroke="#F08C00" strokeWidth={5} />
            <Face x={KNOB(force)} y={428} k={0.85} mood={tight > 0 ? "ugh" : loose > 0 ? "wow" : "giggle"} />
            <Bubble x={262} y={96} text={tight > 0.7 ? "끄으응! 숨 막혀!" : tight > 0 ? "끙… 조금 답답해" : loose > 0 ? "어어, 미끌미끌~" : "아, 편하다!"} size={21} />
            {tight > 0.7 && (
              <Bob x={3} dur={0.2}>
                <text x={352} y={56} fontSize={30}>
                  💢
                </text>
              </Bob>
            )}
          </g>
        )}

        {/* 3 줄 긋기 */}
        {s === 3 && (
          <g>
            <path d={toPath(LINE.pts)} stroke="#CED4DA" strokeWidth={10} strokeDasharray="2 16" strokeLinecap="round" />
            <circle cx={70} cy={372} r={15} fill="#69DB7C" stroke="#2F9E44" strokeWidth={4} />
            <Bob rotate={10} dur={1} origin={[326, 372]}>
              <text x={326} y={386} fontSize={42} textAnchor="middle">
                ⭐
              </text>
            </Bob>
            {line.ink.map((k, i) => (
              <path key={i} d={toPath(k)} stroke={line.done ? "#51CF66" : "#495057"} strokeWidth={line.done ? 24 : 9} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ transition: "stroke-width .5s" }} />
            ))}
            {line.done ? (
              <Pop at={[inkEnd.x, inkEnd.y]}>
                {/* 그은 줄이 애벌레로 */}
                {[0, 1, 2, 3, 4].map((i) => (
                  <Bob key={i} y={5} dur={0.4 + i * 0.05}>
                    <path d={`M${92 + i * 44} 384v18`} stroke="#2F9E44" strokeWidth={7} strokeLinecap="round" />
                  </Bob>
                ))}
                <circle cx={inkEnd.x} cy={inkEnd.y - 8} r={29} fill="#69DB7C" stroke="#2F9E44" strokeWidth={4} />
                <path d={`M${inkEnd.x - 10} ${inkEnd.y - 35}q-4 -16 -14 -18M${inkEnd.x + 10} ${inkEnd.y - 35}q4 -16 14 -18`} stroke="#2F9E44" strokeWidth={5} fill="none" strokeLinecap="round" />
                <Face x={inkEnd.x} y={inkEnd.y - 9} mood="giggle" />
                <Bubble x={250} y={318} text="꼬물꼬물~ 고마워!" size={21} />
                <Shine spots={[[60, 340], [150, 440], [270, 436]]} />
              </Pop>
            ) : (
              <g transform={`translate(${head.x} ${head.y}) scale(0.62) translate(${-TIP.x} ${-TIP.y})`}>
                <FingerArt f={FINGERS[0]} tip={FINGERS[0].slot} tight={0} face />
                <PencilArt mood="giggle" bend={0} />
                <circle cx={PALM.x} cy={PALM.y} r={62} fill="#FFE0CC" stroke="#E9A886" strokeWidth={5} />
                <FingerArt f={FINGERS[1]} tip={FINGERS[1].slot} tight={0} face />
                <FingerArt f={FINGERS[2]} tip={FINGERS[2].slot} tight={0} face />
                <circle cx={PALM.x + 6} cy={PALM.y} r={42} fill="#FFE0CC" />
              </g>
            )}
            <MyPet x={line.done ? 10 : 250} y={line.done ? 150 : 20} size={150} mood={line.done ? "cheer" : "curious"} />
          </g>
        )}

        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${placed.length}`} delay={6} />}
        <Pad drag={squeeze} label="힘 맞추기" />
        <Pad drag={line.drag} label="줄 긋기" />
      </svg>
    </LifeShell>
  );
}

const tipOf = (f: Finger, placed: FingerId[], moving: { id: FingerId; p: Pt } | null): Pt => (placed.includes(f.id) ? f.slot : moving?.id === f.id ? moving.p : f.rest);

/** 손바닥에서 뻗은 손가락. 끝을 끌면 쭉 따라온다 */
function FingerArt({ f, tip, tight, face }: { f: Finger; tip: Pt; tight: number; face: boolean }) {
  const atSlot = tip === f.slot;
  const mid = atSlot ? f.bend : { x: (tip.x + PALM.x) / 2, y: (tip.y + PALM.y) / 2 };
  const d = `M${PALM.x} ${PALM.y}Q${mid.x} ${mid.y} ${tip.x} ${tip.y}`;
  return (
    <g pointerEvents="none">
      <path d={d} stroke="#E9A886" strokeWidth={f.w + 8} fill="none" strokeLinecap="round" />
      <path d={d} stroke={tight > 0.4 ? "#FFC9B8" : "#FFE0CC"} strokeWidth={f.w} fill="none" strokeLinecap="round" />
      <circle cx={tip.x} cy={tip.y} r={f.w / 2 - 3} fill={f.color} stroke={f.dark} strokeWidth={3} />
      {face && <Face x={tip.x} y={tip.y} k={0.78} mood={tight > 0 ? "ugh" : atSlot ? "giggle" : "smile"} />}
    </g>
  );
}

/** 비스듬한 큰 연필(끝이 TIP). bend: 꽉 쥐면 살짝 휜다 */
function PencilArt({ mood, bend }: { mood: "smile" | "ugh" | "wow" | "giggle"; bend: number }) {
  const b = bend * 16;
  return (
    <g transform={`translate(${TIP.x} ${TIP.y}) rotate(-53.13)`} pointerEvents="none">
      <path d={`M58 -25Q190 ${-25 - b} 330 -25V25Q190 ${25 - b} 58 25Z`} fill="#FFD43B" stroke="#E8A200" strokeWidth={5} strokeLinejoin="round" />
      <path d={`M60 -8Q190 ${-8 - b} 328 -8M60 10Q190 ${10 - b} 328 10`} stroke="#F59F00" strokeWidth={4} fill="none" />
      <path d="M58 -25L0 0L58 25Q48 12 58 0Q48 -12 58 -25Z" fill="#FFE8CC" stroke="#E8A200" strokeWidth={5} strokeLinejoin="round" />
      <path d="M22 -9.5L0 0L22 9.5Z" fill="#343A40" />
      <rect x={330} y={-25} width={16} height={50} fill="#CED4DA" stroke="#868E96" strokeWidth={4} />
      <motion.g animate={{ x: bend > 0.85 ? 26 : 0, rotate: bend > 0.85 ? 20 : 0 }} style={origin(360, 0)}>
        <rect x={346} y={-24} width={30} height={48} rx={12} fill="#FFA8C5" stroke="#E64980" strokeWidth={4} />
      </motion.g>
      <g transform={`translate(262 ${-b * 0.8}) rotate(53.13)`}>
        <Face x={0} y={0} k={1.25} mood={mood} />
      </g>
    </g>
  );
}
