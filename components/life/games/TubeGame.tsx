"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { SvgHint, TargetGlow } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { useLater, useMoveSfx, usePull, type Pt } from "./eat/hands";
import { Bubble, EatPet, Fly, Friend, Loop, PinchHand, PopIn, Room, Rot, SoundWord, TinyFace, roomBg } from "./eat/scene";

const game = LIFE_BY_ID.get("tube")!;
const PINK = "#FF8FB1";
const DEEP = "#F06292";
/** 크게 본 요구르트 윗부분: 가운데 x, 뜯는 줄 y, 반쪽 너비 */
const CX = 214;
const TEAR = 176;
const HALF = 92;
/** 다해 코(방울이 붙는 자리): 단계마다 서 있는 곳이 다르다 */
const DAHAE: Record<number, Pt> = { 2: [350, 436], 3: [330, 366] };
const DAHAE_SIZE = 132;
/** 밀어 먹는 단계: 요구르트 입구 높이, 미는 길이 */
const TOP = 206;
const SQ = 184;
const noseOf = (step: number): Pt => [DAHAE[step][0], DAHAE[step][1] - 36];
const SQUIRT_LINES = ["앗 차가워! 딸기 코가 됐네!", "또 왔다! 이번엔 이마에 콕!", "으하하, 얼굴이 딸기밭이야!"];

/**
 * 짜 먹는 요구르트.
 * 0 세우기 → 1 홈 찾기 → 2 옆으로 살살 뜯기(세면 뿅) → 3 아래에서부터 밀어 먹기(세면 다해 코에 착)
 */
export default function TubeGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const later = useLater();
  const moveSfx = useMoveSfx(150);
  /** 홈이 있는 쪽: 판마다 바뀐다 */
  const [side] = useState<1 | -1>(() => (Math.random() < 0.5 ? 1 : -1));
  const [up, setUp] = useState(0);
  const [shake, setShake] = useState(0);
  const [tear, setTear] = useState(0);
  const [push, setPush] = useState(0);
  const [word, setWord] = useState({ k: 0, text: "", x: 0, y: 0 });
  /** 날아가는 중인 방울, 다해 얼굴에 붙은 방울 수 */
  const [blob, setBlob] = useState<{ k: number; from: Pt } | null>(null);
  const [stuck, setStuck] = useState(0);
  const lastBlob = useRef(0);
  const gulps = useRef(0);
  const [puff, setPuff] = useState(0);

  const say = (text: string, x: number, y: number) => setWord((w) => ({ k: w.k + 1, text, x, y }));

  /** 세게 하면 뿅! 다해 얼굴에 착 */
  const squirt = (from: Pt) => {
    const now = performance.now();
    if (now - lastBlob.current < 1700) return;
    lastBlob.current = now;
    playSfx("squirt");
    say("뿅!", from[0], from[1] - 20);
    setBlob({ k: now, from });
  };
  const landed = () => {
    setBlob(null);
    playSfx("boing");
    setStuck((n) => {
      const m = Math.min(3, n + 1);
      speak(SQUIRT_LINES[m - 1], "ko-KR", {}, "dahae");
      return m;
    });
  };

  /* 0 세우기 */
  const stand = usePull(svg, {
    dir: "up",
    length: 190,
    value: up,
    disabled: s !== 0 || up >= 1,
    tapStep: 0.5,
    onPull: (t) => {
      setUp(t);
      moveSfx("tick");
    },
    onDone: () => {
      playSfx("jump");
      say("벌떡!", 130, 120);
      flow.next();
    },
  });

  /* 1 홈 찾기 */
  const [found, setFound] = useState(false);
  const tapEdge = (which: 1 | -1) => {
    if (s !== 1 || found) return;
    if (which !== side) {
      setShake((n) => n + 1);
      flow.miss("여기는 매끈매끈하네. 쏙 들어간 홈을 찾아볼까?");
      return;
    }
    setFound(true);
    playSfx("ding");
    flow.next(1400);
  };

  /* 2 옆으로 뜯기 */
  const rip = usePull(svg, {
    dir: side < 0 ? "right" : "left",
    length: 170,
    value: tear,
    disabled: s !== 2 || tear >= 1,
    tapStep: 0.25,
    onPull: (t, speed) => {
      setTear(t);
      moveSfx("peel");
      if (speed > 950 && t > 0.15) squirt([CX + side * HALF * (1 - 2 * t), TEAR - 6]);
    },
    onWrong: () => {
      setShake((n) => n + 1);
      flow.miss("그쪽으로는 꿈쩍도 안 해! 홈에서 옆으로 찍!");
    },
    onDone: () => {
      playSfx("pop");
      say("찌이익!", CX, 90);
      flow.next();
    },
  });

  /* 3 아래에서 밀어 먹기 */
  const squeeze = usePull(svg, {
    dir: "up",
    length: SQ,
    value: push,
    disabled: s !== 3 || push >= 1,
    tapStep: 0.2,
    onPull: (t, speed) => {
      setPush(t);
      moveSfx("squirt");
      if (speed > 950) squirt([146, 184]);
      if (Math.floor(t * 4) > gulps.current) {
        gulps.current = Math.floor(t * 4);
        playSfx("gulp");
        setPuff(0.3 + gulps.current * 0.17);
      }
    },
    onWrong: () => flow.miss("아래로 가면 안 나와. 맨 아래를 잡고 위로 살살!"),
    onDone: () => {
      setPuff(1);
      later(() => {
        playSfx("burp");
        say("뿌우웅!", 146, 400);
      }, 700);
      flow.next(2300);
    },
  });

  const help = () => {
    if (s === 0) {
      setUp(1);
      flow.next();
    } else if (s === 1) {
      setFound(true);
      flow.next();
    } else if (s === 2) {
      setTear(1);
      playSfx("peel");
      flow.next();
    } else if (s === 3) {
      setPush(1);
      setPuff(1);
      playSfx("gulp");
      flow.next(2300);
    }
  };

  const tearX = CX + side * HALF * (1 - 2 * tear);
  const freeX = CX + side * (HALF + 10) - side * tear * 26;
  const freeY = TEAR - 30 - tear * 58;
  const handY = 416 - push * SQ;
  const hint: { from: Pt; to?: Pt } | null =
    s === 0 && up < 1
      ? { from: [300, 380], to: [300, 230] }
      : s === 1 && !found
        ? { from: [CX + side * HALF, TEAR] }
        : s === 2 && tear < 1
          ? { from: [freeX, freeY + 10], to: [freeX - side * 170, freeY + 10] }
          : s === 3 && push < 1
            ? { from: [146, handY], to: [146, handY - SQ] }
            : null;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg={roomBg("pink")}>
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full overflow-visible" preserveAspectRatio="xMidYMid meet" role="img" aria-label="간식 시간 책상">
        <Room
          kind="pink"
          tableY={s === 0 ? 226 : s === 3 ? 208 : 372}
          window={s === 0}
          behind={
            s === 0 ? (
              <EatPet x={270} y={186} size={190} mood={up >= 1 ? "cheer" : "curious"} gaze={{ x: -0.6, y: 1 }} />
            ) : s === 3 ? (
              <EatPet x={146} y={160} size={204} open={push >= 1 ? 0 : 0.45} puff={puff} chew={puff > 0} mood={push >= 1 ? "yummy" : "idle"} gaze={{ x: 0, y: 1 }} />
            ) : null
          }
        />

        {/* 0 누운 요구르트 세우기 */}
        {s === 0 && (
          <g>
            <ellipse cx={130 + (1 - up) * 100} cy={424} rx={60 + (1 - up) * 90} ry={11} fill="#000" opacity={0.12} />
            <Rot deg={90 * (1 - up)} x={130} y={420} bouncy={up >= 1}>
              <Tube x={130} top={176} bottom={420} mood={up >= 1 ? "wow" : up > 0.1 ? "smile" : "sleep"} flip={up < 0.6 ? -90 : 0} />
            </Rot>
            {up < 0.1 && (
              <g transform="translate(250 344)">
                <Loop to={{ y: [0, -9, 0], opacity: [0.3, 1, 0.3] }} dur={2}>
                  <text fontSize={24} fill="#7C6CF0" fontFamily="var(--font-display)">
                    쿨쿨
                  </text>
                </Loop>
              </g>
            )}
            <g transform="translate(330 300)" pointerEvents="none">
              {up < 1 && (
                <Loop to={{ y: [14, -14, 14] }} dur={1.3}>
                  <path d="M0 -30 L24 0 H10 V30 H-10 V0 H-24Z" fill="#fff" stroke={DEEP} strokeWidth={5} strokeLinejoin="round" />
                </Loop>
              )}
            </g>
          </g>
        )}

        {/* 1·2 윗부분을 크게 */}
        {(s === 1 || s === 2) && (
          <g>
            {s === 1 && <EatPet x={62} y={400} size={150} mood={found ? "cheer" : shake ? "surprised" : "curious"} gaze={{ x: 0.7, y: -1 }} />}
            {s === 2 && <EatPet x={58} y={402} size={150} mood={tear >= 1 ? "cheer" : blob ? "surprised" : "curious"} gaze={{ x: 0.7, y: -1 }} />}
            <motion.g key={shake} animate={shake ? { x: [0, -7, 7, -4, 0] } : {}} transition={{ duration: 0.4 }}>
              {/* 몸통 */}
              <path d={`M${CX - HALF} ${TEAR} Q${CX - HALF - 12} 330 ${CX - HALF + 8} 560 H${CX + HALF - 8} Q${CX + HALF + 12} 330 ${CX + HALF} ${TEAR}Z`} fill={PINK} stroke={DEEP} strokeWidth={5} strokeLinejoin="round" />
              <path d={`M${CX - HALF + 18} 226 Q${CX - HALF + 6} 340 ${CX - HALF + 20} 480`} stroke="#FFC2D4" strokeWidth={14} fill="none" strokeLinecap="round" />
              <Berry x={CX + 6} y={312} s={1.9} mood={s === 2 ? (tear >= 1 ? "yum" : tear > 0 ? "wow" : "smile") : found ? "yum" : "smile"} />
              {/* 뜯긴 곳으로 보이는 요구르트 */}
              {tear > 0 && <ellipse cx={(CX + side * HALF + tearX) / 2} cy={TEAR + 2} rx={Math.abs(CX + side * HALF - tearX) / 2} ry={10} fill="#FFF0F5" stroke={DEEP} strokeWidth={3} />}
              {/* 아직 붙어 있는 띠 */}
              {tear < 1 && <Strip x0={tearX} x1={CX - side * HALF} />}
              {/* 뜯겨서 말려 올라간 띠 */}
              {tear > 0 && tear < 1 && <path d={`M${tearX} ${TEAR} L${tearX} ${TEAR - 60} Q${(tearX + freeX) / 2} ${freeY - 40} ${freeX} ${freeY - 26} L${freeX} ${freeY + 26} Q${(tearX + freeX) / 2} ${TEAR - 14} ${tearX} ${TEAR}Z`} fill="#FFD0DE" stroke={DEEP} strokeWidth={4} strokeLinejoin="round" />}
              {tear < 1 && <path d={`M${tearX} ${TEAR} H${CX - side * HALF}`} stroke="#fff" strokeWidth={5} strokeDasharray="12 9" strokeLinecap="round" />}
              {/* 홈 */}
              {tear === 0 && (
                <g>
                  <path d={`M${CX + side * (HALF + 5)} ${TEAR - 17} L${CX + side * (HALF - 24)} ${TEAR} L${CX + side * (HALF + 5)} ${TEAR + 17}Z`} fill="#FFF3F7" stroke={DEEP} strokeWidth={4} strokeLinejoin="round" />
                  {s === 1 && (
                    <g transform={`translate(${CX + side * (HALF + 16)} ${TEAR - 34})`}>
                      <Loop to={{ opacity: [0.1, 1, 0.1], scale: [0.8, 1.2, 0.8] }} dur={1.6}>
                        <text textAnchor="middle" fontSize={24}>
                          ✨
                        </text>
                      </Loop>
                    </g>
                  )}
                </g>
              )}
            </motion.g>
            {tear >= 1 && (
              <Fly from={[tearX, TEAR - 40]} to={[CX - side * 170, 560]} peak={70} dur={1.1} spin={side * -300}>
                <rect x={-80} y={-26} width={160} height={52} rx={8} fill="#FFD0DE" stroke={DEEP} strokeWidth={4} />
              </Fly>
            )}
            {s === 1 && !found && (
              <>
                <rect x={CX - HALF - 60} y={90} width={HALF + 58} height={190} fill="transparent" role="button" aria-label="왼쪽 끝" onClick={() => tapEdge(-1)} style={{ cursor: "pointer" }} />
                <rect x={CX + 2} y={90} width={HALF + 58} height={190} fill="transparent" role="button" aria-label="오른쪽 끝" onClick={() => tapEdge(1)} style={{ cursor: "pointer" }} />
                <TargetGlow rect={[CX + side * HALF - 28, TEAR - 28, 56, 56]} />
              </>
            )}
            {s === 2 && (
              <>
                <Friend id="dahae" x={DAHAE[2][0]} y={DAHAE[2][1]} size={DAHAE_SIZE} mood={blob ? "surprised" : stuck ? "giggle" : "curious"}>
                  <Splats n={stuck} />
                </Friend>
                {tear < 1 && (
                  <>
                    <g transform={`translate(${CX} 78)`} pointerEvents="none">
                      <Loop to={{ x: [side * 26, -side * 26, side * 26] }} dur={1.5}>
                        <path d={side < 0 ? "M34 0 L6 -22 V-9 H-34 V9 H6 V22Z" : "M-34 0 L-6 -22 V-9 H34 V9 H-6 V22Z"} fill="#fff" stroke={DEEP} strokeWidth={5} strokeLinejoin="round" />
                      </Loop>
                    </g>
                    <g transform={`translate(${freeX} ${freeY + 6}) rotate(${side < 0 ? 14 : -14})`} pointerEvents="none">
                      <PinchHand tight={0.6} />
                    </g>
                  </>
                )}
                <g {...rip} role="button" aria-label="옆으로 뜯기">
                  <rect x={-200} y={-100} width={800} height={480} fill="transparent" />
                </g>
              </>
            )}
          </g>
        )}

        {/* 3 밀어 먹기 */}
        {s === 3 && (
          <g>
            <Friend id="dahae" x={DAHAE[3][0]} y={DAHAE[3][1]} size={DAHAE_SIZE} mood={blob ? "surprised" : stuck ? "giggle" : "curious"}>
              <Splats n={stuck} />
            </Friend>
            <Bubble key={stuck} x={300} y={250} tail={16} size={16} text={stuck ? "내 코 맛있겠지?" : "꽉 쥐면 뿅이야!"} tone="#D9480F" />
            <Squeezed push={push} />
            {push < 1 && (
              <g transform={`translate(146 ${handY})`} pointerEvents="none">
                <PinchHand tight={1} />
              </g>
            )}
            <g {...squeeze} role="button" aria-label="아래에서 위로 밀기">
              <rect x={-200} y={180} width={800} height={420} fill="transparent" />
            </g>
          </g>
        )}

        {blob && (s === 2 || s === 3) && (
          <Fly key={blob.k} from={blob.from} to={noseOf(s)} peak={60} dur={0.7} onEnd={landed}>
            <path d="M-13 0 Q-14 -14 2 -14 Q16 -12 13 2 Q8 14 -4 12 Q-13 10 -13 0Z" fill="#FFB3C9" stroke={DEEP} strokeWidth={3} />
          </Fly>
        )}
        {word.k > 0 && <SoundWord k={word.k} x={word.x} y={word.y} text={word.text} color={DEEP} />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${shake}-${up >= 1}`} delay={5} />}
        {/* 0 세우기: 장면 어디든 위로 */}
        {s === 0 && up < 1 && (
          <g {...stand} role="button" aria-label="위로 세우기">
            <rect x={-200} y={-100} width={800} height={700} fill="transparent" />
          </g>
        )}
      </svg>
    </LifeShell>
  );
}

/** 뜯는 띠(붙어 있는 부분) */
function Strip({ x0, x1 }: { x0: number; x1: number }) {
  const l = Math.min(x0, x1);
  const w = Math.abs(x1 - x0);
  return (
    <g>
      <rect x={l} y={TEAR - 60} width={w} height={62} fill="#FFD0DE" stroke={DEEP} strokeWidth={5} strokeLinejoin="round" />
      {Array.from({ length: Math.max(0, Math.floor((w - 12) / 15)) }, (_, i) => (
        <path key={i} d={`M${l + 13 + i * 15} ${TEAR - 50} V${TEAR - 16}`} stroke="#F9A8C0" strokeWidth={4} strokeLinecap="round" />
      ))}
    </g>
  );
}

function Berry({ x, y, s = 1, mood }: { x: number; y: number; s?: number; mood: "smile" | "sleep" | "wow" | "yum" }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 32 C-30 14 -30 -16 -12 -18 Q0 -18 0 -14 Q0 -18 12 -18 C30 -16 30 14 0 32Z" fill="#FA5252" stroke="#C92A2A" strokeWidth={2.5} />
      <path d="M-14 -18 Q-6 -30 0 -20 Q6 -30 14 -18 Q6 -10 0 -14 Q-6 -10 -14 -18Z" fill="#69DB7C" stroke="#2B8A3E" strokeWidth={2} strokeLinejoin="round" />
      {(
        [
          [-15, 12],
          [14, 13],
          [0, 22],
        ] as Pt[]
      ).map(([a, b]) => (
        <ellipse key={a} cx={a} cy={b} rx={1.6} ry={2.4} fill="#FFE066" />
      ))}
      <TinyFace y={-2} s={0.8} mood={mood} />
    </g>
  );
}

/** 온전한 요구르트 한 개 */
function Tube({ x, top, bottom, mood, flip }: { x: number; top: number; bottom: number; mood: "smile" | "sleep" | "wow"; flip: number }) {
  return (
    <g>
      <rect x={x - 34} y={top} width={68} height={bottom - top} rx={12} fill={PINK} stroke={DEEP} strokeWidth={4} />
      <rect x={x - 34} y={top} width={68} height={26} rx={6} fill="#FFD0DE" stroke={DEEP} strokeWidth={4} />
      <rect x={x - 34} y={bottom - 22} width={68} height={22} rx={6} fill="#FFD0DE" stroke={DEEP} strokeWidth={4} />
      <path d={`M${x - 20} ${top + 42} V${bottom - 40}`} stroke="#FFC2D4" strokeWidth={9} strokeLinecap="round" />
      <Rot deg={flip} x={x + 4} y={(top + bottom) / 2} ms={240}>
        <Berry x={x + 4} y={(top + bottom) / 2} s={1.05} mood={mood} />
      </Rot>
    </g>
  );
}

/** 밀어 올린 만큼 아래가 납작해지는 요구르트 */
function Squeezed({ push }: { push: number }) {
  const top = TOP;
  const h = push >= 1 ? top : 416 - push * SQ;
  const fat = 34 + (push < 1 ? 5 + push * 6 : 0);
  return (
    <g>
      {/* 다 밀린 아래쪽은 납작 */}
      <path d={`M${146 - 27} ${h} Q${146 - 13} ${(h + 430) / 2} ${146 - 25} 436 H${146 + 25} Q${146 + 13} ${(h + 430) / 2} ${146 + 27} ${h}Z`} fill="#FFC2D4" stroke={DEEP} strokeWidth={4} strokeLinejoin="round" />
      {push > 0.25 && <path d={`M${146 - 8} ${h + 40} V424 M${146 + 8} ${h + 60} V418`} stroke="#F48FB1" strokeWidth={3} strokeLinecap="round" />}
      {/* 아직 통통한 위쪽 */}
      {push < 1 && <path d={`M${146 - 30} ${top} Q${146 - fat - 6} ${(top + h) / 2} ${146 - 27} ${h} H${146 + 27} Q${146 + fat + 6} ${(top + h) / 2} ${146 + 30} ${top}Z`} fill={PINK} stroke={DEEP} strokeWidth={4} strokeLinejoin="round" />}
      {push < 0.72 && <Berry x={146} y={(top + h) / 2 - 6} s={Math.max(0.55, 1.05 - push * 0.6)} mood={push > 0 ? "wow" : "smile"} />}
      {/* 입으로 들어가는 요구르트 */}
      {push > 0 && push < 1 && <path d={`M126 ${top + 2} Q122 ${top - 26} 134 ${top - 36} Q146 ${top - 46} 158 ${top - 36} Q170 ${top - 26} 166 ${top + 2}Z`} fill="#FFE0EA" stroke="#F8A5C0" strokeWidth={3} />}
      <ellipse cx={146} cy={top} rx={30} ry={7} fill="#FFF0F5" stroke={DEEP} strokeWidth={4} />
      {push >= 1 && (
        <PopIn x={146} y={330}>
          <TinyFace s={1.1} mood="dizzy" />
        </PopIn>
      )}
    </g>
  );
}

/** 다해 얼굴에 붙은 요구르트(펫 그림 좌표) */
function Splats({ n }: { n: number }) {
  const at: [number, number, number][] = [
    [120, 152, 1.15],
    [150, 108, 1.3],
    [78, 172, 1.1],
  ];
  return (
    <g>
      {at.slice(0, n).map(([x, y, k], i) => (
        <PopIn key={i} x={x} y={y}>
          <path transform={`scale(${k})`} d="M-16 -2 Q-18 -15 -3 -15 Q14 -18 16 -4 Q20 8 7 9 Q5 22 -1 12 Q-15 14 -16 -2Z" fill="#FFB3C9" stroke={DEEP} strokeWidth={3} />
        </PopIn>
      ))}
    </g>
  );
}
