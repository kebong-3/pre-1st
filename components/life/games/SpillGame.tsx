"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell from "../LifeShell";
import { SvgHint, SwipeArea, TargetGlow, inRect } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import type { Pt } from "@/lib/shapes";
import { Bob, Bubble, Cast, DragItem, Face, MyPet, Pad, Pop, Shine, Splat, T, origin, useBodyGame, useSoftSfx, useSvgRub, useSvgSwipe, type Box } from "./body/parts";
import { DROPS, MILK, SPREAD, allIn, dropAt, gather, sweep, type Drop } from "./body/sweep";

const game = LIFE_BY_ID.get("spill")!;
const PUDDLE: Box = [95, 185, 210, 150];
const LINE: Box = [60, 60, 280, 130];
/** 덮은 휴지 자리 */
const SHEETS: [number, number, number][] = [[158, 236, -12], [244, 250, 9], [196, 300, -3]];
const PUDDLE_SAYS = ["나는 우유 바다! 출렁출렁~", "으잉? 이불인가?", "꿀꺽, 나 작아진다~"];

/**
 * 흘린 것 닦기. 흘린 이를 탓하지 않는다.
 * 0 휴지 덮기 → 1 걸레로 바깥에서 안으로 → 2 헹구기 → 3 비틀어 짜기 → 4 널기
 */
export default function SpillGame({ onAgain }: { onAgain: () => void }) {
  const { flow, s, win, isWon, later } = useBodyGame(game);
  const svg = useRef<SVGSVGElement>(null);
  const soft = useSoftSfx(200);
  const [sheets, setSheets] = useState(0);
  const [drops, setDrops] = useState<Drop[]>(DROPS);
  const dropsRef = useRef<Drop[]>(DROPS);
  const [rag, setRag] = useState<Pt>({ x: 322, y: 392 });
  const ragRef = useRef<Pt | null>(null);
  const [rinse, setRinse] = useState(0);
  const rinseRef = useRef(0);
  const [twist, setTwist] = useState(0);
  const [wrings, setWrings] = useState(0);
  const [hung, setHung] = useState(false);

  const dropSheet = (p: Pt) => {
    if (isWon()) return false;
    if (!inRect(p, PUDDLE, 45)) {
      flow.miss("휴지는 하얀 우유 위에 살포시 덮어 보자.");
      return false;
    }
    playSfx("slurp");
    setSheets(sheets + 1);
    if (sheets + 1 >= 3) win();
    return true;
  };

  const setMilk = (next: Drop[]) => {
    const before = dropsRef.current.filter((d) => d.r === 0).length;
    const now = next.filter((d) => d.r === 0).length;
    if (now > before) playSfx("pop");
    dropsRef.current = next;
    setDrops(next);
    if (allIn(next)) win();
  };
  const wipe = useSvgRub(svg, {
    disabled: s !== 1,
    tap: 1,
    onRub: (d, p) => {
      if (s !== 1 || isWon()) return;
      const from = ragRef.current;
      ragRef.current = p;
      setRag(p);
      if (d === 1) setMilk(gather(dropsRef.current, p));
      else if (from && d > 0) {
        soft("wipe");
        setMilk(sweep(dropsRef.current, from, p));
      }
    },
    onUp: () => {
      ragRef.current = null;
    },
  });

  const rub = useSvgRub(svg, {
    disabled: s !== 2,
    tap: 170,
    onRub: (d) => {
      if (s !== 2 || isWon()) return;
      rinseRef.current = Math.min(1, rinseRef.current + d / 700);
      setRinse(rinseRef.current);
      if (d > 0) soft("splash");
      if (rinseRef.current >= 1) win();
    },
  });

  const wring = useSvgSwipe(svg, {
    dir: "down",
    length: 85,
    disabled: s !== 3 || wrings >= 2,
    tapAt: [[0, 60, 400, 400]],
    onProgress: (t) => {
      if (isWon()) return;
      if (t > twist) soft("squirt");
      setTwist(t);
    },
    onDone: () => {
      if (isWon()) return;
      playSfx("squirt");
      const n = wrings + 1;
      setWrings(n);
      if (n >= 2) {
        // 물줄기가 반짝 아저씨 얼굴로 찍
        later(() => playSfx("splash"), 250);
        win(2400);
      } else later(() => setTwist(0), 350);
    },
  });

  const help = () => {
    if (s === 0) {
      setSheets(3);
      win();
    } else if (s === 1) setMilk(DROPS.map((d) => ({ ...d, r: 0 })));
    else if (s === 2) {
      setRinse(1);
      win();
    } else if (s === 3) {
      setTwist(1);
      setWrings(2);
      win(2000);
    } else if (s === 4) {
      setHung(true);
      win();
    }
  };

  const far = drops.find((d) => d.r > 0);
  let hint: { from: [number, number]; to?: [number, number] } | null = null;
  if (s === 0 && sheets < 3) hint = { from: [330, 96], to: [SHEETS[sheets][0], SHEETS[sheets][1]] };
  else if (s === 1 && far) {
    const q = dropAt({ ...far, r: far.r + 14 });
    hint = { from: [q.x, q.y], to: [MILK.x, MILK.y] };
  } else if (s === 2) hint = { from: [140, 300], to: [260, 300] };
  else if (s === 3 && wrings < 2) hint = { from: [300, 190], to: [300, 270] };
  else if (s === 4 && !hung) hint = { from: [120, 340], to: [200, 130] };

  const inCount = drops.filter((d) => d.r === 0).length;
  const spreading = s === 1 && drops.some((d) => d.r > SPREAD - 6);
  const floor = s <= 1 || s === 4;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-amber-50 to-lime-50">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="교실 바닥 닦기">
        <rect x={0} y={0} width={400} height={470} fill={floor ? "#F2D5A6" : "#FFF6E5"} />
        {floor ? (
          [0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M0 ${i * 80 + 60}H400M${(i % 2) * 90 + 90} ${i * 80 - 20}v80M${(i % 2) * 90 + 280} ${i * 80 - 20}v80`} stroke="#E3BD84" strokeWidth={4} />)
        ) : (
          <>
            <rect x={0} y={380} width={400} height={90} fill="#D9E8C8" />
            <rect x={0} y={376} width={400} height={8} fill="#B7CF9C" />
          </>
        )}

        {/* 0 덮기 · 1 모으기 */}
        {s <= 1 && (
          <g>
            {/* 넘어진 컵 */}
            <g transform="rotate(-74 70 190)">
              <path d="M44 150H96L90 214H50Z" fill="#D0EBFF" stroke="#74C0FC" strokeWidth={4} />
              <Face x={70} y={184} k={0.8} mood="giggle" />
            </g>
            <motion.g animate={{ scale: s === 0 ? 1 - sheets * 0.14 : 0.45 + inCount * 0.05 }} transition={{ type: "spring", stiffness: 120, damping: 12 }} style={origin(MILK.x, MILK.y)}>
              <path d="M96 262q-8 -44 40 -54q22 -36 68 -20q52 -18 74 22q42 14 28 56q-2 44 -52 46q-30 30 -72 10q-70 12 -86 -60Z" fill="#fff" stroke="#E3E8ED" strokeWidth={4} />
              {(s === 1 || sheets === 0) && <Face x={200} y={256} k={1.7} mood={s === 1 ? (spreading ? "giggle" : "wow") : "smile"} />}
            </motion.g>
            {s === 0 && <Bubble x={204} y={196} text={PUDDLE_SAYS[Math.min(2, sheets)]} />}
            {s === 0 &&
              SHEETS.slice(0, sheets).map(([x, y, r], i) => (
                <motion.g key={i} initial={{ scale: 1.3, opacity: 0.5 }} animate={{ scale: 1, opacity: 1 }} style={origin(x, y)}>
                  <g transform={`translate(${x} ${y}) rotate(${r})`}>
                    <rect x={-48} y={-36} width={96} height={72} rx={6} fill="#F8FBFF" stroke="#C5D3E0" strokeWidth={3} />
                    <motion.ellipse initial={{ rx: 4, ry: 3 }} animate={{ rx: 38, ry: 27 }} transition={{ duration: 0.9 }} cx={0} cy={0} fill="#DDEBF7" />
                    <Face x={0} y={0} k={0.9} mood="giggle" />
                  </g>
                </motion.g>
              ))}
            {s === 0 && sheets < 3 && (
              <g>
                <rect x={274} y={52} width={112} height={88} rx={16} fill="#B197FC" stroke="#845EF7" strokeWidth={4} />
                <T x={330} y={132} size={17} fill="#fff">
                  휴지
                </T>
                <DragItem key={sheets} svg={svg} at={[330, 92]} hit={[110, 90]} label="휴지 한 장" onDrop={dropSheet}>
                  <rect x={-44} y={-32} width={88} height={56} rx={6} fill="#fff" stroke="#CED4DA" strokeWidth={3} />
                  <path d="M-30 -10q12 -8 24 0t24 0" stroke="#E9ECEF" strokeWidth={3} fill="none" />
                </DragItem>
                <TargetGlow rect={PUDDLE} />
              </g>
            )}
            {s === 1 && (
              <g>
                {drops.map((d, i) => {
                  if (d.r === 0) return null;
                  const q = dropAt(d);
                  return (
                    <g key={i}>
                      <ellipse cx={q.x} cy={q.y} rx={25} ry={21} fill="#fff" stroke="#DDE4EA" strokeWidth={3} />
                      <Face x={q.x} y={q.y - 1} k={0.7} mood={d.r > SPREAD - 6 ? "giggle" : "smile"} />
                      <path d={`M${q.x - Math.cos(d.a) * 32} ${q.y - Math.sin(d.a) * 28}l${-Math.cos(d.a) * 16} ${-Math.sin(d.a) * 14}`} stroke="#74C0FC" strokeWidth={6} strokeLinecap="round" />
                    </g>
                  );
                })}
                <g transform={`translate(${rag.x} ${rag.y})`} pointerEvents="none">
                  <Rag wet={inCount / 6} />
                </g>
                <Bubble x={200} y={92} text={spreading ? "어어, 밖으로 밀면 번진다~" : `${inCount} / 6 모았어`} size={19} />
              </g>
            )}
            <MyPet x={-14} y={328} size={146} mood={sheets >= 3 && s === 0 ? "cheer" : spreading ? "surprised" : "happy"} />
          </g>
        )}

        {/* 2 헹구기 · 3 짜기 */}
        {(s === 2 || s === 3) && (
          <g>
            {s === 2 && (
              <g>
                <g transform={`translate(${200 + Math.sin(rinse * 45) * 34} ${268 + Math.cos(rinse * 30) * 8}) scale(1.35)`}>
                  <Rag wet={1 - rinse} mood={rinse > 0 ? "giggle" : "smile"} />
                </g>
                <Bubble x={200} y={176} text={rinse === 0 ? "나 좀 씻겨 줘!" : rinse < 0.6 ? "으히히, 간지러워~" : "하얀 우유야, 안녕!"} />
              </g>
            )}
            <path d="M82 276H318L296 418Q200 440 104 418Z" fill="#4DABF7" stroke="#1C7ED6" strokeWidth={5} />
            <ellipse cx={200} cy={278} rx={118} ry={26} fill={`rgb(${174 + 60 * rinse},${222 + 22 * rinse},250)`} stroke="#1C7ED6" strokeWidth={5} opacity={s === 2 ? 0.82 : 1} />
            {s === 2 &&
              Array.from({ length: Math.ceil(rinse * 12) }, (_, i) => <circle key={i} cx={110 + ((i * 53) % 180)} cy={266 + ((i * 17) % 26)} r={7 + (i % 3) * 4} fill="#fff" opacity={0.9} />)}
            <T x={200} y={364} size={24} fill="#fff">
              물통
            </T>
            {s === 3 && (
              <g>
                <g transform="translate(200 160)">
                  <Twisted t={twist} />
                </g>
                {twist > 0.15 &&
                  [0, 1, 2, 3].map((i) => (
                    <motion.path key={i} d="M0 0q-9 14 0 18q9 -4 0 -18Z" fill="#4DABF7" initial={{ x: 164 + i * 24, y: 190 }} animate={{ y: [190, 262], opacity: [1, 1, 0] }} transition={{ duration: 0.55, repeat: Infinity, delay: i * 0.13 }} />
                  ))}
                <Cast id="banjjak" x={274} y={318} size={134} mood={wrings >= 2 ? "surprised" : "happy"} />
                {wrings >= 2 && (
                  <g>
                    <motion.path d="M262 176Q330 190 342 352" stroke="#74C0FC" strokeWidth={13} strokeLinecap="round" fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25 }} />
                    <Splat x={342} y={366} items={["💧", "💦", "💧", "💦", "💧"]} r={56} />
                    <Bubble x={334} y={318} text={"푸하하!\n아저씨 세수했네!"} />
                  </g>
                )}
                {wrings < 2 && <Bubble x={200} y={96} text={wrings === 0 ? "비틀어 꾹!" : "한 번 더, 꾹!"} />}
              </g>
            )}
            <MyPet x={-22} y={326} size={150} mood={rinse >= 1 && s === 2 ? "cheer" : wrings >= 2 ? "giggle" : "happy"} />
          </g>
        )}

        {/* 4 널기 */}
        {s === 4 && (
          <g>
            <path d="M24 50V190M376 50V190" stroke="#B5835A" strokeWidth={12} strokeLinecap="round" />
            <path d={`M24 76Q200 ${hung ? 104 : 90} 376 76`} stroke="#fff" strokeWidth={6} fill="none" />
            <g opacity={0.9}>
              <path d="M84 84h44v46q-22 12 -44 0Z" fill="#FFC9DE" stroke="#F783AC" strokeWidth={3} />
              <path d="M286 84h40v52h-40Z" fill="#C3FAE8" stroke="#38D9A9" strokeWidth={3} />
            </g>
            <TargetGlow rect={[150, 78, 100, 100]} />
            {/* 거울 같은 바닥에 비친 내 펫 */}
            <ellipse cx={200} cy={404} rx={170} ry={44} fill="#fff" opacity={0.35} />
            <MyPet x={222} y={250} size={150} mood={hung ? "cheer" : "happy"} />
            <g opacity={0.24} transform="translate(0 768) scale(1 -1)">
              <MyPet x={222} y={250} size={150} animate={false} />
            </g>
            <Shine spots={[[70, 380], [150, 430], [350, 440]]} />
            {hung ? (
              <Pop at={[200, 92]}>
                <Bob rotate={5} dur={1.6} origin={[200, 92]}>
                  <g transform="translate(200 132) scale(1.05)">
                    <Rag wet={0} mood="giggle" />
                    <path d="M-28 -46v18M28 -46v18" stroke="#FF922B" strokeWidth={9} strokeLinecap="round" />
                  </g>
                </Bob>
                <Bubble x={200} y={196} below text="아, 바람 좋다~" />
              </Pop>
            ) : (
              <DragItem
                svg={svg}
                at={[120, 340]}
                hit={[130, 110]}
                label="깨끗한 걸레"
                onDrop={(p) => {
                  if (inRect(p, LINE, 30)) {
                    setHung(true);
                    playSfx("shelf");
                    win(2100);
                    return true;
                  }
                  flow.miss("걸레는 위에 있는 빨랫줄에 널어 보자.");
                  return false;
                }}
              >
                <g transform="scale(1.2)">
                  <Rag wet={0} />
                </g>
              </DragItem>
            )}
            {!hung && <Bubble x={120} y={284} text="나도 바람 쐬고 싶어!" size={18} />}
          </g>
        )}

        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${sheets}-${inCount}-${wrings}`} delay={5} />}
        <Pad drag={wipe} label="걸레로 쓱쓱" />
        <Pad drag={rub} label="걸레 헹구기" />
        <SwipeArea swipe={wring} label="걸레 비틀어 짜기" />
      </svg>
    </LifeShell>
  );
}

function Rag({ wet, mood = "smile" }: { wet: number; mood?: "smile" | "giggle" }) {
  return (
    <g>
      <path d="M-46 -28q10 -8 22 0t24 0t24 0t20 0q6 14 0 28t0 26q-12 8 -24 0t-22 0t-22 0t-22 0q-6 -14 0 -28t0 -26Z" fill="#FFC078" stroke="#F08C00" strokeWidth={3.5} />
      <path d="M-38 -14H40M-40 14H40" stroke="#FFA94D" strokeWidth={4} />
      {wet > 0 && <ellipse cx={4} cy={2} rx={12 + wet * 24} ry={8 + wet * 14} fill="#fff" opacity={0.75} />}
      <Face x={0} y={-2} mood={mood} />
    </g>
  );
}

/** 비튼 걸레: t만큼 꽈배기가 된다 */
function Twisted({ t }: { t: number }) {
  const w = 86 - t * 14;
  const h = 38 - t * 17;
  return (
    <g>
      <path d={`M${-w} ${-h}Q0 ${-h + t * 14} ${w} ${-h}V${h}Q0 ${h - t * 14} ${-w} ${h}Z`} fill="#FFC078" stroke="#F08C00" strokeWidth={4} strokeLinejoin="round" />
      {[-3, -2, -1, 0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${i * 20 - t * 16} ${-h + 4}L${i * 20 + t * 16} ${h - 4}`} stroke="#F59F00" strokeWidth={4} strokeLinecap="round" opacity={0.35 + t * 0.6} />
      ))}
      <Face x={0} y={0} k={1.1} mood={t > 0.15 ? "ugh" : "smile"} />
      {[-1, 1].map((d) => (
        <g key={d} transform={`translate(${d * (w + 6)} 0) rotate(${d * t * 75})`}>
          <circle r={27} fill="#FFE0CC" stroke="#E9A886" strokeWidth={4} />
          {[-15, 0, 15].map((y) => (
            <ellipse key={y} cx={-d * 17} cy={y} rx={12} ry={8} fill="#FFE0CC" stroke="#E9A886" strokeWidth={3} />
          ))}
        </g>
      ))}
    </g>
  );
}
