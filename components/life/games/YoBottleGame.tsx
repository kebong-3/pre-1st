"use client";

import { motion } from "motion/react";
import { useId, useRef, useState } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { SvgHint, TargetGlow, inRect, type SvgDragInfo } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { useLater, useMoveSfx, usePull, useTurn, type Pt, type Rect } from "./eat/hands";
import { Arrow, DragThing, EatPet, Fly, Friend, Loop, Paw, PinchHand, PopIn, Room, Rot, SoundWord, TinyFace, roomBg } from "./eat/scene";

const game = LIFE_BY_ID.get("yobottle")!;
/** 위에서 본 병 입구 */
const C: Pt = [200, 290];
const R = 104;
const FULL = 330;
/** 옆에서 본 병(두 손으로 잡기) */
const BOTTLE: Rect = [140, 214, 120, 190];
const MOUTH: Pt = [148, 206];
const LID_BIN: Rect = [28, 232, 150, 96];
const BOTTLE_BIN: Rect = [222, 232, 150, 96];
const CREAM = "#FFE9C7";
const at = (deg: number, r = R): Pt => [C[0] + Math.cos((deg * Math.PI) / 180) * r, C[1] + Math.sin((deg * Math.PI) / 180) * r];

/**
 * 요구르트병.
 * 0 뚜껑 귀 들기(가운데를 누르면 통통) → 1 둘레 따라 떼기 → 2 두 손으로 → 3 기울여 마시기(하얀 수염) → 4 정리
 */
export default function YoBottleGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const later = useLater();
  const moveSfx = useMoveSfx(170);
  const [word, setWord] = useState({ k: 0, text: "", x: 0, y: 0 });
  const say = (text: string, x: number, y: number) => setWord((w) => ({ k: w.k + 1, text, x, y }));

  const [ear, setEar] = useState(0);
  const [boing, setBoing] = useState(0);
  const lift = usePull(svg, {
    dir: "up",
    length: 64,
    value: ear,
    disabled: s !== 0 || ear >= 1,
    tapStep: 0.5,
    onPull: (t) => {
      setEar(t);
      moveSfx("tick");
    },
    onDone: () => {
      playSfx("peel");
      flow.next();
    },
  });
  const poke = () => {
    if (s !== 0 || ear >= 1) return;
    setBoing((n) => n + 1);
    say("통!", C[0], C[1] - 40);
    flow.miss("가운데는 통통 튀기만 하네. 끝에 나온 귀를 들어 보자.");
  };

  /* 둘레를 따라 떼기: 어느 쪽으로 돌아도 된다 */
  const [peel, setPeel] = useState({ deg: 0, dir: 1 });
  const pr = useRef({ deg: 0, dir: 0 });
  const addPeel = (d: number) => {
    const m = pr.current;
    if (m.deg >= FULL) return;
    if (m.dir === 0) {
      if (Math.abs(d) < 0.4) return;
      m.dir = d > 0 ? 1 : -1;
    }
    m.deg = Math.min(FULL, Math.max(m.deg, m.deg + d * m.dir));
    setPeel({ deg: m.deg, dir: m.dir });
    moveSfx("peel");
    if (m.deg >= FULL) {
      playSfx("pop");
      say("톡!", C[0], C[1] - 60);
      flow.next(2000);
    }
  };
  const turn = useTurn(svg, { cx: C[0], cy: C[1], disabled: s !== 1 || peel.deg >= FULL, onTurn: addPeel, onTap: () => addPeel(58 * (pr.current.dir || 1)) });

  const [hands, setHands] = useState({ l: false, r: false });
  const both = hands.l && hands.r;
  const dropHand = (p: SvgDragInfo) => {
    if (both) return;
    if (!inRect(p, BOTTLE, 30)) return flow.miss("손을 병 옆에 가져가서 감싸 보자.");
    const left = p.x < 200 ? !hands.l : hands.r;
    const n = left ? { ...hands, l: true } : { ...hands, r: true };
    setHands(n);
    playSfx("pop");
    if (n.l && n.r) flow.next();
    else speak("한 손은 흔들흔들! 다른 손도 감싸 보렴.", "ko-KR", {}, "banjjak");
  };

  const [drink, setDrink] = useState(0);
  const gulps = useRef(0);
  const [beard, setBeard] = useState(false);
  const tip = usePull(svg, {
    dir: "up",
    length: 190,
    value: drink,
    disabled: s !== 3 || drink >= 1,
    tapStep: 0.2,
    onPull: (t) => {
      setDrink(t);
      const n = Math.floor(t * 5);
      if (n > gulps.current) {
        gulps.current = n;
        playSfx("gulp");
        say("꿀꺽!", 78, 140);
      }
    },
    onDone: () => {
      setBeard(true);
      later(() => playSfx("burp"), 700);
      later(() => say("꺼억!", 230, 150), 700);
      flow.next(2600);
    },
  });

  const [put, setPut] = useState({ lid: false, bottle: false });
  const drop = (what: "lid" | "bottle", p: SvgDragInfo) => {
    if (!inRect(p, what === "lid" ? LID_BIN : BOTTLE_BIN, 24)) return flow.miss(what === "lid" ? "뚜껑은 뚜껑 그림이 있는 통에 쏙!" : "병은 병 그림이 있는 통에 쏙!");
    const n = { ...put, [what]: true };
    setPut(n);
    playSfx(what === "lid" ? "coin" : "drum");
    if (n.lid && n.bottle) flow.next();
  };

  const help = () => {
    if (s === 0) {
      setEar(1);
      flow.next();
    } else if (s === 1) {
      pr.current = { deg: FULL, dir: pr.current.dir || 1 };
      setPeel({ ...pr.current });
      playSfx("peel");
      flow.next();
    } else if (s === 2) {
      setHands({ l: true, r: true });
      flow.next();
    } else if (s === 3) {
      setDrink(1);
      setBeard(true);
      playSfx("gulp");
      flow.next();
    } else if (s === 4) {
      setPut({ lid: true, bottle: true });
      flow.next();
    }
  };

  const open = peel.deg >= FULL;
  const hint: { from: Pt; to?: Pt } | null =
    s === 0 && ear < 1
      ? { from: [C[0] + R + 26, C[1]], to: [C[0] + R + 26, C[1] - 70] }
      : s === 1 && !open
        ? { from: at(peel.deg * peel.dir), to: at((peel.deg + 70) * peel.dir) }
        : s === 2 && !both
          ? hands.l
            ? { from: [318, 424], to: [242, 320] }
            : { from: hands.r ? [82, 424] : [82, 424], to: [158, 320] }
          : s === 3 && drink < 1
            ? { from: [300, 380], to: [300, 190] }
            : s === 4
              ? !put.lid
                ? { from: [110, 410], to: [103, 280] }
                : !put.bottle
                  ? { from: [290, 404], to: [297, 280] }
                  : null
              : null;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg={roomBg("sky")}>
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full overflow-visible" preserveAspectRatio="xMidYMid meet" role="img" aria-label="요구르트병">
        {s <= 1 && (
          <>
            <Room kind="sky" tableY={156} behind={<EatPet x={232} y={128} size={160} mood={s === 1 && open ? "cheer" : boing ? "giggle" : "curious"} gaze={{ x: 0, y: 1 }} />} />
            <ellipse cx={C[0] + 5} cy={C[1] + 12} rx={R + 24} ry={R + 20} fill="#000" opacity={0.12} />
            <circle cx={C[0]} cy={C[1]} r={R + 16} fill="#FFF7EA" stroke="#E3C79B" strokeWidth={4} />
            <circle cx={C[0]} cy={C[1]} r={R - 6} fill={CREAM} stroke="#E3C79B" strokeWidth={3} />
            {(peel.deg > 90 || open) && (
              <PopIn x={C[0]} y={C[1] - 6} from={0.5}>
                <TinyFace s={2} mood={open ? "yum" : "wow"} />
              </PopIn>
            )}
            <motion.g key={boing} animate={boing ? { scale: [1, 0.9, 1.08, 0.97, 1] } : {}} transition={{ duration: 0.6 }}>
              {!open && <Foil deg={peel.deg} dir={peel.dir} ear={ear} />}
            </motion.g>
            {open && (
              <Fly from={[C[0], C[1]]} to={[430, 540]} peak={130} dur={1.1} spin={400}>
                <circle r={R * 0.86} fill="#E8EEF4" stroke="#94A3B3" strokeWidth={4} />
                <path d="M-46 -30 Q0 -60 46 -30" stroke="#fff" strokeWidth={9} fill="none" strokeLinecap="round" />
              </Fly>
            )}
            {s === 0 && (
              <>
                <circle cx={C[0]} cy={C[1]} r={R - 16} fill="transparent" onClick={poke} role="button" aria-label="뚜껑 가운데" />
                <Arrow x={C[0] + R + 30} y={C[1] - 104} deg={-90} />
                <TargetGlow rect={[C[0] + R - 6, C[1] - 34, 60, 68]} />
                <g {...lift} role="button" aria-label="뚜껑 귀 들기">
                  <rect x={C[0] + R - 12} y={150} width={260} height={280} fill="transparent" />
                </g>
              </>
            )}
            {s === 1 && !open && (
              <>
                <g transform={`translate(${at(peel.deg * peel.dir, R + 12).join(" ")}) rotate(${peel.deg * peel.dir - 90})`} pointerEvents="none">
                  <g transform="scale(.8)">
                    <PinchHand tight={0.8} />
                  </g>
                </g>
                <g {...turn} role="button" aria-label="둘레를 따라 떼기">
                  <rect x={-200} y={-60} width={800} height={700} fill="transparent" />
                </g>
              </>
            )}
          </>
        )}

        {s === 2 && (
          <>
            <Room kind="sky" tableY={196} behind={<EatPet x={200} y={158} size={190} mood={both ? "proud" : hands.l || hands.r ? "surprised" : "happy"} />} />
            <motion.g animate={{ rotate: both ? 0 : hands.l || hands.r ? [-5, 5, -5] : 0 }} transition={both ? { duration: 0.2 } : { duration: 0.9, repeat: Infinity }}>
              <Bottle x={200} y={222} level={1} mood={both ? "yum" : hands.l || hands.r ? "wow" : "smile"} />
            </motion.g>
            {hands.l && (
              <g transform="translate(146 322)">
                <Paw flip scale={1.2} />
              </g>
            )}
            {hands.r && (
              <g transform="translate(254 322)">
                <Paw scale={1.2} />
              </g>
            )}
            {[
              { k: "l", x: 82, on: hands.l },
              { k: "r", x: 318, on: hands.r },
            ].map((h) =>
              h.on ? null : (
                <DragThing key={h.k} svg={svg} x={h.x} y={424} label={h.k === "l" ? "왼손" : "오른손"} onDrop={dropHand}>
                  <circle r={44} fill="#fff" opacity={0.6} />
                  <Paw flip={h.k === "l"} scale={1.1} />
                </DragThing>
              ),
            )}
            <TargetGlow rect={BOTTLE} />
          </>
        )}

        {s === 3 && (
          <>
            <Room kind="sky" tableY={256} window={false} behind={<EatPet x={MOUTH[0]} y={MOUTH[1]} size={236} open={beard ? 0 : 0.3} puff={beard ? 0 : drink > 0 ? 0.35 + drink * 0.4 : 0} beard={beard} mood={beard ? "proud" : "idle"} gaze={{ x: 0.8, y: 0.4 }} />} />
            {!beard && (
              <g transform={`translate(${MOUTH[0] + 4} ${MOUTH[1] + 6})`}>
                <Rot deg={-(38 + drink * 84)} ms={140}>
                  <g transform="translate(0 4) scale(.92)">
                    <Bottle x={0} y={0} level={1 - drink} tilt={-(38 + drink * 84)} mood={drink > 0.7 ? "dizzy" : "wow"} />
                    <g transform="translate(-52 104)">
                      <Paw flip scale={0.95} />
                    </g>
                    <g transform="translate(52 104)">
                      <Paw scale={0.95} />
                    </g>
                  </g>
                </Rot>
              </g>
            )}
            {beard && (
              <PopIn x={308} y={262}>
                <Bottle x={0} y={0} level={0} mood="yum" />
              </PopIn>
            )}
            {drink < 1 && <Arrow x={350} y={360} deg={-90} />}
            <g {...tip} role="button" aria-label="병 기울이기">
              <rect x={-200} y={-60} width={800} height={700} fill="transparent" />
            </g>
          </>
        )}

        {s === 4 && (
          <>
            <Room kind="sky" tableY={342} window={false} behind={<><EatPet x={118} y={166} size={150} beard mood="happy" /><Friend id="banjjak" x={290} y={214} size={176} mood={put.lid && put.bottle ? "cheer" : "happy"} /></>} />
            <Box r={LID_BIN} color="#FFE066" line="#F59F00" text="뚜껑" full={put.lid}>
              <circle r={15} fill="#E8EEF4" stroke="#94A3B3" strokeWidth={3} />
            </Box>
            <Box r={BOTTLE_BIN} color="#8CE99A" line="#2F9E44" text="병" full={put.bottle}>
              <g transform="scale(.2) translate(0 -84)">
                <Bottle x={0} y={0} level={0} mood={null} />
              </g>
            </Box>
            <TargetGlow rect={put.lid ? BOTTLE_BIN : LID_BIN} />
            {!put.lid && (
              <DragThing svg={svg} x={110} y={410} label="뚜껑" onDrop={(p) => drop("lid", p)}>
                <circle r={46} fill="transparent" />
                <ellipse cy={6} rx={40} ry={34} fill="#000" opacity={0.1} />
                <path d="M-36 0 Q-38 -32 0 -34 Q34 -34 36 -6 L54 -2 L40 10 Q32 32 0 33 Q-34 32 -36 0Z" fill="#E8EEF4" stroke="#94A3B3" strokeWidth={3.5} strokeLinejoin="round" />
                <TinyFace mood="smile" />
              </DragThing>
            )}
            {!put.bottle && (
              <DragThing svg={svg} x={290} y={404} label="빈 병" onDrop={(p) => drop("bottle", p)}>
                <circle r={50} fill="transparent" />
                <g transform="scale(.56) translate(0 -88)">
                  <Bottle x={0} y={0} level={0} mood="smile" />
                </g>
              </DragThing>
            )}
          </>
        )}

        {word.k > 0 && <SoundWord k={word.k} x={word.x} y={word.y} text={word.text} color="#1971C2" />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${boing}-${Math.floor(peel.deg / 60)}-${hands.l}${hands.r}-${put.lid}${put.bottle}`} delay={5} />}
      </svg>
    </LifeShell>
  );
}

/**
 * 은박 뚜껑. 뗀 만큼(deg) 접히는 금을 따라 뒤로 젖혀진다.
 * 아직 붙은 조각과, 금에 비춰 접혀 넘어온 조각을 따로 그린다.
 */
function Foil({ deg, dir, ear }: { deg: number; dir: number; ear: number }) {
  const a = at(0);
  const b = at(deg * dir);
  const sweep = dir > 0 ? 0 : 1;
  const big = deg > 180 ? 1 : 0;
  return (
    <g pointerEvents="none">
      {deg < 1 ? (
        <circle cx={C[0]} cy={C[1]} r={R} fill="#DDE5EC" stroke="#94A3B3" strokeWidth={4} />
      ) : (
        <>
          <path d={`M${a} A${R} ${R} 0 ${1 - big} ${sweep} ${b}Z`} fill="#DDE5EC" stroke="#94A3B3" strokeWidth={4} strokeLinejoin="round" />
          <path d={`M${a} A${R} ${R} 0 ${big} ${sweep} ${b}Z`} fill="#F8FAFC" stroke="#94A3B3" strokeWidth={4} strokeLinejoin="round" opacity={0.95} />
        </>
      )}
      {deg < 1 && (
        <g>
          <path d={`M${C[0] - 70} ${C[1] - 40} Q${C[0] - 40} ${C[1] - 82} ${C[0] + 10} ${C[1] - 82}`} stroke="#fff" strokeWidth={11} fill="none" strokeLinecap="round" />
          <circle cx={C[0]} cy={C[1]} r={R - 14} fill="none" stroke="#B9C6D2" strokeWidth={3} strokeDasharray="4 9" strokeLinecap="round" />
          <TinyFace x={C[0]} y={C[1]} s={1.9} mood={ear > 0.2 ? "wow" : "smile"} />
          {/* 뚜껑 귀 */}
          <g transform={`translate(${C[0] + R - 6} ${C[1]})`}>
            <path d={`M0 -24 Q${30 + ear * 6} ${-22 - ear * 34} ${46 - ear * 14} ${-ear * 62} Q${30 + ear * 10} ${22 - ear * 44} 0 24Z`} fill="#FFE066" stroke="#F59F00" strokeWidth={4} strokeLinejoin="round" />
          </g>
        </g>
      )}
    </g>
  );
}

const SHAPE = "M-24 0 H24 V20 Q24 32 36 42 Q50 54 46 74 Q42 84 46 96 Q52 112 48 160 Q46 178 28 178 H-28 Q-46 178 -48 160 Q-52 112 -46 96 Q-42 84 -46 74 Q-50 54 -36 42 Q-24 32 -24 20Z";

/** 작은 요구르트병(입구 가운데가 x, y). tilt만큼 기울어져도 속의 요구르트는 바닥과 나란하다 */
function Bottle({ x, y, level, tilt = 0, mood }: { x: number; y: number; level: number; tilt?: number; mood: "smile" | "wow" | "yum" | "dizzy" | null }) {
  const id = useId().replace(/:/g, "");
  const rad = (tilt * Math.PI) / 180;
  const ys = (
    [
      [-24, 0],
      [24, 0],
      [-48, 170],
      [48, 170],
    ] as Pt[]
  ).map(([a, b]) => a * Math.sin(rad) + b * Math.cos(rad));
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  const surface = bottom - level * 0.84 * (bottom - top);
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <clipPath id={id}>
          <path d={SHAPE} />
        </clipPath>
      </defs>
      <path d={SHAPE} fill="#FFFDF7" />
      {level > 0.01 && (
        <g clipPath={`url(#${id})`}>
          <g transform={`rotate(${-tilt})`}>
            <rect x={-260} y={surface} width={520} height={400} fill={CREAM} />
            <path d={`M-260 ${surface} H260`} stroke="#fff" strokeWidth={5} />
          </g>
        </g>
      )}
      <rect x={-49} y={100} width={98} height={46} fill="#FF8787" clipPath={`url(#${id})`} />
      <path d={SHAPE} fill="none" stroke="#D9B98A" strokeWidth={4} strokeLinejoin="round" />
      <path d="M-34 60 Q-38 76 -34 90" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" />
      {mood && <TinyFace y={121} s={1.15} mood={mood} />}
      <ellipse rx={24} ry={5} fill={level > 0.3 ? CREAM : "#EFE3CF"} stroke="#D9B98A" strokeWidth={3.5} />
    </g>
  );
}

function Box({ r, color, line, text, full, children }: { r: Rect; color: string; line: string; text: string; full: boolean; children: React.ReactNode }) {
  const [x, y, w, h] = r;
  return (
    <g pointerEvents="none">
      <path d={`M${x} ${y} H${x + w} L${x + w - 10} ${y + h} Q${x + w / 2} ${y + h + 8} ${x + 10} ${y + h}Z`} fill={color} stroke={line} strokeWidth={4} strokeLinejoin="round" />
      <rect x={x - 5} y={y - 7} width={w + 10} height={15} rx={7} fill={line} />
      <Loop to={full ? { scale: [1, 1.12, 1] } : { scale: [1, 1, 1] }} dur={0.6}>
        <g transform={`translate(${x + w / 2 - 34} ${y + h / 2 + 10})`}>
          <circle r={27} fill="#fff" />
          {children}
        </g>
      </Loop>
      <text x={x + w / 2 + 30} y={y + h / 2 + 18} textAnchor="middle" fontSize={24} fill="#495057" fontFamily="var(--font-display)">
        {text}
      </text>
    </g>
  );
}
