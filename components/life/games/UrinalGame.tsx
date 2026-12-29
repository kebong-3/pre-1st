"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell from "../LifeShell";
import { HoldButton, SvgHint, SwipeArea, TargetGlow, useSvgDrag } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import BackPet from "./body/BackPet";
import { Bob, Bubble, Face, MyPet, Pad, Pop, Shine, T, useBodyGame, useSoftSfx, useSvgRub, useSvgSwipe } from "./body/parts";

const game = LIFE_BY_ID.get("urinal")!;

const FAR = 448;
const NEAR = 356;
/** 바지 단추: 이만큼 내리면 알맞다 / 이만큼 넘으면 셔츠 병아리가 붙잡는다 */
const ENOUGH = 20;
const OVER = 74;
const BELT_Y = 222;
const FOAM = Array.from({ length: 22 }, (_, i) => {
  const a = i * 2.399963;
  const r = 14 + (i % 6) * 13;
  return { x: 200 + Math.cos(a) * r * 1.5, y: 318 + Math.sin(a) * r * 0.62, r: 9 + (i % 4) * 4 };
});

/**
 * 서서 쉬하기(몸은 그리지 않는다: 뒷모습, 옷 입은 채).
 * 0 발자국까지 바짝 → 1 바지는 앞만 살짝 → 2 기다리기 → 3 옷 정리 → 4 물 내리기 → 5 손 씻기
 */
export default function UrinalGame({ onAgain }: { onAgain: () => void }) {
  const { flow, s, win, isWon, later, say } = useBodyGame(game);
  const svg = useRef<SVGSVGElement>(null);
  const soft = useSoftSfx(420);
  const [y, setY] = useState(FAR);
  const yRef = useRef(FAR);
  const base = useRef(FAR);
  const [drops, setDrops] = useState(0);
  const [belt, setBelt] = useState(0);
  const beltRef = useRef(0);
  const [grab, setGrab] = useState(false);
  const [pee, setPee] = useState(0);
  const [flushed, setFlushed] = useState(false);
  const [foam, setFoam] = useState(0);
  const foamRef = useRef(0);

  const moveY = (v: number) => {
    if (Math.abs(Math.floor(v / 24) - Math.floor(yRef.current / 24)) >= 1) playSfx("step");
    yRef.current = v;
    setY(v);
  };
  const moveBelt = (v: number) => {
    beltRef.current = v;
    setBelt(v);
  };

  /* 0 바짝 서기 */
  const walk = useSvgDrag(svg, {
    disabled: s !== 0,
    tap: () => {
      if (isWon()) return null;
      moveY(NEAR);
      win();
      return null;
    },
    onStart: () => {
      base.current = yRef.current;
    },
    onMove: ({ dy }) => {
      if (s !== 0 || isWon()) return;
      moveY(Math.max(NEAR, Math.min(FAR, base.current + dy)));
    },
    onEnd: () => {
      if (s !== 0 || isWon()) return;
      if (yRef.current <= NEAR + 16) {
        moveY(NEAR);
        win();
      } else if (yRef.current < FAR - 12) {
        setDrops((n) => n + 1);
        flow.miss("어이쿠, 여기선 물방울이 바닥에 톡! 한 발짝만 더 가 볼까?");
      }
    },
  });

  /* 1 앞만 살짝 */
  const pants = useSvgDrag(svg, {
    disabled: s !== 1 || grab,
    tap: () => {
      if (isWon()) return null;
      moveBelt(44);
      win();
      return null;
    },
    onStart: () => {
      base.current = beltRef.current;
    },
    onMove: ({ dy }) => {
      if (s !== 1 || isWon() || grab) return;
      const v = Math.max(0, base.current + dy);
      moveBelt(Math.min(OVER + 4, v));
      soft("rustle");
      if (v > OVER) {
        setGrab(true);
        playSfx("boing");
        say("어어, 거기까지! 셔츠 병아리가 바지를 꼭 붙잡았네. 앞만 살짝이면 돼.", "banjjak");
        later(() => {
          moveBelt(0);
          setGrab(false);
        }, 1900);
      }
    },
    onEnd: () => {
      if (s !== 1 || isWon() || grab) return;
      if (beltRef.current >= ENOUGH) win();
    },
  });

  /* 3 올리기 */
  const upSwipe = useSvgSwipe(svg, {
    dir: "up",
    length: 80,
    disabled: s !== 3 || belt <= 0,
    tapAt: [[0, 0, 400, 470]],
    onProgress: (t) => {
      if (!isWon()) setBelt(44 * (1 - t));
    },
    onDone: () => {
      if (isWon()) return;
      moveBelt(0);
      playSfx("zip");
      win();
    },
  });

  const flush = () => {
    if (s !== 4 || flushed) return;
    setFlushed(true);
    playSfx("flush");
    later(() => win(), 1100);
  };

  /* 5 손 씻기 */
  const rub = useSvgRub(svg, {
    disabled: s !== 5,
    tap: 170,
    onRub: (d) => {
      if (s !== 5 || isWon()) return;
      foamRef.current = Math.min(1, foamRef.current + d / 750);
      setFoam(foamRef.current);
      if (d > 0) soft("bubble");
      if (foamRef.current >= 1) win();
    },
  });

  const help = () => {
    if (s === 0) {
      moveY(NEAR);
      win();
    } else if (s === 1) {
      setGrab(false);
      moveBelt(44);
      win();
    } else if (s === 2) {
      setPee(1);
      win();
    } else if (s === 3) {
      moveBelt(0);
      win();
    } else if (s === 4) {
      setFlushed(true);
      playSfx("flush");
      win();
    } else if (s === 5) {
      setFoam(1);
      win();
    }
  };

  let hint: { from: [number, number]; to?: [number, number] } | null = null;
  if (s === 0) hint = { from: [200, y - 60], to: [200, NEAR - 60] };
  else if (s === 1 && !grab) hint = { from: [318, BELT_Y + belt], to: [318, BELT_Y + 46] };
  else if (s === 3) hint = { from: [318, BELT_Y + 60], to: [318, BELT_Y - 30] };
  else if (s === 4 && !flushed) hint = { from: [200, 58] };
  else if (s === 5) hint = { from: [140, 320], to: [260, 320] };

  if (s >= 5)
    return (
      <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-sky-100 to-cyan-50">
        <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="세면대에서 손 씻기">
          <Wall />
          <rect x={110} y={20} width={180} height={130} rx={20} fill="#D6F0FF" stroke="#fff" strokeWidth={8} />
          <MyPet x={122} y={6} size={156} mood={foam > 0.6 ? "cheer" : "happy"} />
          {foam > 0.55 && (
            <Pop at={[200, 60]}>
              {[-26, -8, 12, 28].map((dx, i) => (
                <circle key={dx} cx={200 + dx} cy={58 - (i % 2) * 12} r={16} fill="#fff" stroke="#D0EBFF" strokeWidth={2} />
              ))}
              <Bubble x={266} y={66} text="거품 모자!" size={18} />
            </Pop>
          )}
          <rect x={40} y={240} width={320} height={170} rx={46} fill="#fff" stroke="#CED4DA" strokeWidth={5} />
          <ellipse cx={200} cy={320} rx={136} ry={68} fill="#E7F5FF" />
          <path d="M200 236V196q0 -18 26 -18" stroke="#ADB5BD" strokeWidth={18} fill="none" strokeLinecap="round" />
          <path d="M200 238V300" stroke="#8ED1F5" strokeWidth={16} strokeLinecap="round" opacity={0.8} />
          <g transform={`translate(${Math.sin(foam * 40) * 10} 0)`}>
            <Hand x={168} y={326} r={-18} />
          </g>
          <g transform={`translate(${-Math.sin(foam * 40) * 10} 0)`}>
            <Hand x={236} y={322} r={18} />
          </g>
          {FOAM.slice(0, Math.ceil(foam * FOAM.length)).map((f, i) => (
            <circle key={i} cx={f.x} cy={f.y} r={f.r} fill="#fff" stroke="#BDE6FB" strokeWidth={2} opacity={0.94} />
          ))}
          <T x={200} y={446} size={20} fill="#1C7ED6">
            👐 쓱쓱 문질문질
          </T>
          {hint && <SvgHint from={hint.from} to={hint.to} resetKey={5} delay={4} />}
          <Pad drag={rub} label="손 문지르기" />
        </svg>
      </LifeShell>
    );

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-sky-100 to-cyan-50">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="학교 화장실, 뒤에서 본 내 펫">
        <Wall />
        {/* 물 내리는 단추와 소변기 */}
        <path d="M200 90V126" stroke="#ADB5BD" strokeWidth={14} />
        <path d="M138 128Q200 104 262 128L270 262Q268 316 200 322Q132 316 130 262Z" fill="#fff" stroke="#CED4DA" strokeWidth={5} />
        <path d="M156 146Q200 128 244 146L248 246Q240 282 200 284Q160 282 152 246Z" fill="#E3F4FD" />
        <g onClick={flush} role="button" aria-label="물 내리는 단추" style={{ cursor: "pointer" }}>
          <rect x={150} y={8} width={100} height={98} fill="transparent" />
          <circle cx={200} cy={58} r={34} fill={s === 4 && !flushed ? "#4DABF7" : "#CED4DA"} stroke="#fff" strokeWidth={6} />
          <T x={200} y={67} size={24} fill="#fff">
            물
          </T>
        </g>
        {/* 발자국 */}
        <g transform={`translate(200 ${NEAR})`}>
          <rect x={-66} y={-26} width={132} height={44} rx={14} fill="#FFF3BF" stroke="#FAB005" strokeWidth={3} />
          <ellipse cx={-24} cy={-4} rx={14} ry={18} fill="#FAB005" />
          <ellipse cx={24} cy={-4} rx={14} ry={18} fill="#FAB005" />
        </g>
        {s === 0 && <TargetGlow rect={[134, NEAR - 26, 132, 44]} />}
        {drops > 0 && s === 0 && (
          <motion.g key={drops} initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <path d="M318 376q-20 28 0 34q20 -6 0 -34Z" fill="#8ED1F5" stroke="#4DABF7" strokeWidth={3} />
            <Face x={318} y={398} k={0.55} mood="giggle" />
            <Bubble x={318} y={372} text={"히히,\n한 발짝 더!"} size={17} />
          </motion.g>
        )}
        <g transform={`translate(0 ${belt > OVER ? 3 : 0})`}>
          <BackPet x={200} y={s === 0 ? y : NEAR} k={0.98} grab={grab} humming={s === 2 && pee > 0} mood={s === 3 && belt === 0 ? "giggle" : "smile"} />
        </g>
        {grab && <Bubble x={124} y={206} text={"안 돼! 뒤는 그대로!"} size={21} fill="#FFF3BF" color="#A65A00" />}
        {s === 2 && pee > 0 && (
          <Bob y={-16} rotate={6} dur={0.9} origin={[110, 150]}>
            <T x={96} y={140} size={34} fill="#F783AC">
              ♪
            </T>
            <T x={128} y={110} size={26} fill="#4DABF7">
              ♬
            </T>
          </Bob>
        )}

        {/* 옷 그림: 바지 앞자락만 살짝 */}
        {(s === 1 || s === 3) && (
          <Pop at={[318, 260]}>
            <rect x={256} y={150} width={124} height={206} rx={24} fill="#fff" stroke="#74C0FC" strokeWidth={4} />
            <T x={318} y={178} size={18} fill="#1C7ED6">
              바지 앞쪽
            </T>
            <rect x={268} y={BELT_Y + ENOUGH - 4} width={100} height={OVER - ENOUGH - 12} rx={12} fill="#D3F9D8" stroke="#51CF66" strokeWidth={3} strokeDasharray="7 6" />
            <T x={318} y={345} size={16} fill="#2F9E44">
              {s === 1 ? "초록까지만!" : "위로 쏙!"}
            </T>
            <path d={`M276 ${BELT_Y}Q318 ${BELT_Y + belt * 1.5} 360 ${BELT_Y}L364 318H326L318 ${Math.max(284, BELT_Y + belt + 26)}L310 318H272Z`} fill="#4C6EF5" fillOpacity={0.85} stroke="#364FC7" strokeWidth={3} strokeLinejoin="round" />
            <path d={`M276 ${BELT_Y}Q318 ${BELT_Y - 9} 360 ${BELT_Y}`} stroke="#364FC7" strokeWidth={7} fill="none" strokeLinecap="round" />
            <circle cx={318} cy={BELT_Y + belt * 0.75} r={17} fill="#FFD43B" stroke="#F08C00" strokeWidth={4} />
            <circle cx={313} cy={BELT_Y + belt * 0.75} r={2.5} fill="#A65A00" />
            <circle cx={323} cy={BELT_Y + belt * 0.75} r={2.5} fill="#A65A00" />
          </Pop>
        )}

        {/* 과녁 파리 스티커 */}
        {(s === 2 || s === 4) && (
          <g>
            <circle cx={326} cy={180} r={58} fill={flushed ? "#BDE6FB" : "#fff"} stroke="#74C0FC" strokeWidth={5} />
            <motion.g animate={flushed ? { x: [-10, 26, -26, 10], y: [0, -14, 8, 0], rotate: [0, 16, -16, 0] } : {}} transition={{ duration: 1.2 }}>
              <path d="M284 206q14 -16 28 0t28 0t28 0" stroke="#4DABF7" strokeWidth={7} fill="none" strokeLinecap="round" />
              <ellipse cx={308} cy={166} rx={16} ry={10} fill="#D0EBFF" transform="rotate(-30 308 166)" />
              <ellipse cx={344} cy={166} rx={16} ry={10} fill="#D0EBFF" transform="rotate(30 344 166)" />
              <circle cx={326} cy={180} r={21} fill="#868E96" />
              <Face x={326} y={179} k={0.75} mood={flushed || pee > 0.5 ? "giggle" : "smile"} ink="#fff" />
            </motion.g>
            <Bubble x={322} y={124} text={flushed ? "야호, 파도다!" : pee > 0 ? "간질간질~" : "난 파리 스티커!"} size={17} />
          </g>
        )}
        {s === 3 && belt === 0 && <Bubble x={200} y={210} text="정리 끝, 삐약!" fill="#FFF3BF" color="#A65A00" />}
        {s === 4 && flushed && <Shine spots={[[120, 160], [150, 60], [262, 110]]} />}

        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${drops}-${grab}`} delay={5} />}
        <Pad drag={walk} label="발자국까지 걸어가기" />
        <Pad drag={pants} label="바지 앞만 살짝 내리기" />
        <SwipeArea swipe={upSwipe} label="바지 올리기" />
      </svg>
      {s === 2 && (
        <div className="absolute inset-x-4 bottom-2 z-30">
          <HoldButton
            seconds={2.6}
            label="꾹 누르고 기다리기"
            onProgress={(t) => {
              setPee(t);
              soft("pour");
            }}
            onDone={() => win()}
            className="w-full"
          >
            꾹 누르고 쉬이~ 🎵
          </HoldButton>
        </div>
      )}
    </LifeShell>
  );
}

function Wall() {
  return (
    <g>
      <rect x={0} y={0} width={400} height={340} fill="#EAF6FB" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M0 ${i * 68}H400M${i * 80 + 40} 0V340`} stroke="#D3EAF4" strokeWidth={3} />
      ))}
      <rect x={0} y={336} width={400} height={134} fill="#C9DDE6" />
      <rect x={0} y={334} width={400} height={8} fill="#A9C6D3" />
    </g>
  );
}

function Hand({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`} fill="#FFE0CC" stroke="#E9A886" strokeWidth={3}>
      {[-22, -7, 8, 22].map((dx, i) => (
        <rect key={dx} x={dx - 8} y={-46 - (i === 1 || i === 2 ? 8 : 0)} width={16} height={40} rx={8} />
      ))}
      <ellipse cx={0} cy={6} rx={34} ry={30} />
    </g>
  );
}
