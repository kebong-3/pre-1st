"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell from "../LifeShell";
import { SvgHint } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx, type Sfx } from "@/lib/sfx";
import { circlePoints, samplePath, toPath, type Pt } from "@/lib/shapes";
import { Bob, Bubble, Cast, Face, MyPet, Pad, Pop, Shine, T, useBodyGame } from "./body/parts";
import { useFollow } from "./body/follow";

const game = LIFE_BY_ID.get("trace")!;

const at = (x: number, y: number): Pt => ({ x, y });
const ring = circlePoints(200, 250, 118);
const round = samplePath(ring);
/** 단계마다 따라갈 길. stops: 멈추는 모퉁이(동그라미는 반의반 바퀴) */
const PATHS = [
  { ...samplePath([at(56, 270), at(344, 270)]), sfx: "boing" as Sfx },
  { ...samplePath([at(200, 118), at(72, 350), at(328, 350), at(200, 118)]), sfx: "nom" as Sfx },
  { ...samplePath([at(84, 130), at(84, 360), at(316, 360), at(316, 130), at(84, 130)]), sfx: "open" as Sfx },
  { pts: round.pts, corners: [0, 18, 36, 54, 72].map((i) => round.corners[i]), sfx: "crunch" as Sfx },
];

/**
 * 선 따라 그리기. 0 곧은 선 → 1 세모 → 2 네모 → 3 동그라미.
 * 삐뚤어도 괜찮고, 다 그으면 아이가 그은 선 그대로 그림이 살아난다.
 */
export default function TraceLineGame({ onAgain }: { onAgain: () => void }) {
  const { flow, s, win, later } = useBodyGame(game);
  const svg = useRef<SVGSVGElement>(null);
  const k = Math.min(s, 3);
  const path = PATHS[k];
  const [stop, setStop] = useState<{ key: number; x: number; y: number } | null>(null);

  const line = useFollow(svg, {
    id: String(k),
    pts: path.pts,
    stops: path.corners.slice(1),
    disabled: s > 3,
    reach: 50,
    onStop: (i) => {
      if (k === 3) {
        playSfx("tick");
        return;
      }
      const p = path.pts[path.corners[i + 1]];
      playSfx("ding");
      setStop({ key: Date.now(), x: p.x, y: p.y });
      later(() => setStop(null), 1100);
    },
    onDone: () => {
      setStop(null);
      playSfx(path.sfx);
      win(2900);
    },
  });

  const help = () => {
    line.finish();
    playSfx(path.sfx);
    win(2300);
  };

  const here = path.pts[line.at];
  const goal = path.pts[line.nextStop];
  const lap = line.at / (path.pts.length - 1);
  const alive = line.done;
  const ink = line.ink.flat();

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-violet-50 to-sky-50">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="점선 따라 그리는 종이">
        <rect x={14} y={14} width={372} height={442} rx={24} fill="#fff" stroke="#E5DBFF" strokeWidth={6} />
        {Array.from({ length: 7 }, (_, i) => (
          <circle key={i} cx={56 + i * 48} cy={34} r={7} fill="#E5DBFF" />
        ))}

        {/* 살아난 그림의 색(아이가 그은 모양 그대로) */}
        {alive && k > 0 && (
          <motion.path d={toPath(ink, true)} fill={["", "#FFFDF3", "#495057", "#E8A65C"][k]} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} />
        )}

        {/* 점선 */}
        {!alive && <path d={toPath(path.pts)} stroke="#B197FC" strokeWidth={9} strokeDasharray="1 17" strokeLinecap="round" fill="none" />}
        {!alive && (
          <g>
            {path.corners.slice(1, -1).map((c) => {
              const p = path.pts[c];
              return k === 3 ? null : <circle key={c} cx={p.x} cy={p.y} r={17} fill={line.at >= c ? "#FFE066" : "#fff"} stroke="#FAB005" strokeWidth={5} />;
            })}
            {line.at === 0 && (
              <Bob y={-5} dur={0.8}>
                <circle cx={path.pts[0].x} cy={path.pts[0].y} r={20} fill="#69DB7C" stroke="#2F9E44" strokeWidth={5} />
                <T x={path.pts[0].x + (k === 0 ? 18 : 0)} y={path.pts[0].y - 30} size={19} fill="#2F9E44">
                  여기서 출발
                </T>
              </Bob>
            )}
          </g>
        )}

        {/* 아이가 그은 선 */}
        {line.ink.map((st, i) => (
          <path key={i} d={toPath(st)} stroke={alive ? ["#E8590C", "#495057", "#212529", "#A65A1B"][k] : "#7048E8"} strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ))}

        {!alive && (
          <g>
            <text x={goal.x} y={goal.y + 15} fontSize={42} textAnchor="middle" pointerEvents="none">
              ⭐
            </text>
            {line.at > 0 && <Snail x={here.x} y={here.y} left={goal.x < here.x - 4} />}
          </g>
        )}
        {stop && (
          <Pop key={stop.key} at={[stop.x, stop.y]}>
            <circle cx={stop.x} cy={stop.y} r={30} fill="none" stroke="#FF922B" strokeWidth={7} />
            <Bubble x={stop.x} y={stop.y - 30} text="멈췄다, 돌기!" size={20} fill="#FFE8CC" color="#C2410C" />
          </Pop>
        )}

        {alive && k === 0 && <Tightrope ink={ink} />}
        {alive && k === 1 && (
          <Pop at={[200, 290]}>
            <path d="M150 262H250V346H150Z" fill="#2B4A3A" />
            <path d="M158 270H242" stroke="#4C7A62" strokeWidth={4} strokeDasharray="9 7" />
            <Face x={200} y={302} k={1.7} mood="giggle" ink="#fff" />
            <circle cx={200} cy={206} r={7} fill="#E9ECEF" />
            <circle cx={176} cy={236} r={6} fill="#E9ECEF" />
            <circle cx={226} cy={238} r={6} fill="#E9ECEF" />
            <Bubble x={200} y={376} below text="나는 삼각김밥! 말랑~" size={21} fill="#FFF3BF" />
          </Pop>
        )}
        {alive && k === 2 && (
          <Pop at={[200, 245]}>
            <path d="M160 122L126 74M240 122L274 74" stroke="#495057" strokeWidth={8} strokeLinecap="round" />
            <circle cx={126} cy={72} r={9} fill="#FF6B6B" />
            <circle cx={274} cy={72} r={9} fill="#FF6B6B" />
            <rect x={104} y={150} width={192} height={166} rx={20} fill="#A5D8FF" />
            <circle cx={262} cy={184} r={17} fill="#FFE066" />
            <path d="M104 286Q150 252 200 280T296 276V296Q296 316 276 316H124Q104 316 104 296Z" fill="#8CE99A" />
            <MyPet x={128} y={168} size={144} mood="cheer" />
            <circle cx={262} cy={338} r={9} fill="#FFD43B" />
            <circle cx={290} cy={338} r={9} fill="#69DB7C" />
            <Bubble x={200} y={420} text="안녕! 나 텔레비전에 나왔어!" size={20} fill="#FFF3BF" />
          </Pop>
        )}
        {alive && k === 3 && (
          <Pop at={[200, 250]}>
            <ellipse cx={168} cy={214} rx={34} ry={20} fill="#C97F35" opacity={0.6} />
            <ellipse cx={244} cy={278} rx={38} ry={24} fill="#C97F35" opacity={0.6} />
            <Face x={200} y={244} k={2} mood="giggle" ink="#5C2E00" />
            <Bob y={-14} dur={1.2}>
              <path d="M150 116q-10 -14 0 -28t0 -26M200 108q-10 -14 0 -28t0 -26M250 116q-10 -14 0 -28t0 -26" stroke="#DEE2E6" strokeWidth={8} fill="none" strokeLinecap="round" />
            </Bob>
            <motion.g initial={{ x: 160 }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.4 }}>
              <Cast id="hotteok" x={236} y={296} size={160} mood="yummy" flip />
              <Bubble x={300} y={330} text="호떡이다! 한 입만~" size={19} fill="#FFF3BF" />
            </motion.g>
          </Pop>
        )}
        {alive && <Shine spots={[[60, 90], [340, 110], [50, 410]]} />}
        {!alive && <MyPet x={k === 0 ? 130 : 8} y={k === 0 ? 300 : 356} size={k === 0 ? 150 : 104} mood={lap > 0.6 ? "cheer" : "curious"} />}

        {!alive && <SvgHint from={[here.x, here.y]} to={[goal.x, goal.y]} resetKey={`${k}-${line.nextStop}`} delay={5} />}
        <Pad drag={line.drag} label="점선 따라 그리기" />
      </svg>
    </LifeShell>
  );
}

/** 지금까지 온 자리에 있는 달팽이 */
function Snail({ x, y, left }: { x: number; y: number; left: boolean }) {
  return (
    <g transform={`translate(${x} ${y})${left ? " scale(-1 1)" : ""}`} pointerEvents="none">
      <path d="M-24 10Q-20 14 10 12Q26 12 24 -8Q22 -20 14 -14Q12 2 -10 4Z" fill="#FFE8A3" stroke="#E8A200" strokeWidth={3} strokeLinejoin="round" />
      <path d="M16 -16L12 -28M22 -14L26 -26" stroke="#E8A200" strokeWidth={3} strokeLinecap="round" />
      <circle cx={-6} cy={-6} r={16} fill="#FFA8C5" stroke="#E64980" strokeWidth={3.5} />
      <path d="M-6 -6q6 -4 6 3q-3 8 -12 3q-5 -9 5 -13" stroke="#E64980" strokeWidth={3} fill="none" strokeLinecap="round" />
      <circle cx={17} cy={-7} r={2.6} fill="#4A3B52" />
    </g>
  );
}

/** 곧은 선은 줄타기 줄이 된다: 삐뚤면 삐뚠 대로 오르락내리락 */
function Tightrope({ ink }: { ink: Pt[] }) {
  const pick = Array.from({ length: 9 }, (_, i) => ink[Math.round((i / 8) * (ink.length - 1))] ?? at(200, 270));
  return (
    <g>
      <path d="M56 270V420M344 270V420" stroke="#B5835A" strokeWidth={14} strokeLinecap="round" />
      <motion.g initial={{ x: pick[0].x - 65, y: pick[0].y - 118 }} animate={{ x: pick.map((p) => p.x - 65), y: pick.map((p) => p.y - 118) }} transition={{ duration: 2.4, ease: "easeInOut" }}>
        <path d="M-14 84H144" stroke="#E8590C" strokeWidth={7} strokeLinecap="round" />
        <circle cx={-14} cy={84} r={9} fill="#FFD43B" />
        <circle cx={144} cy={84} r={9} fill="#FFD43B" />
        <MyPet x={0} y={0} size={130} mood="surprised" />
      </motion.g>
      <Bubble x={200} y={420} text="우와아, 줄타기다!" size={22} fill="#FFF3BF" />
    </g>
  );
}
