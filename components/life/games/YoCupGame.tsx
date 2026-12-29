"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { SvgHint, TargetGlow, inRect, type SvgDragInfo } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { useFeed, useLater, useMoveSfx, usePull, type Pt, type Rect } from "./eat/hands";
import { Arrow, BigSpoon, Bubble, DragThing, EatPet, Fly, Loop, Paw, PinchHand, PopIn, Room, SideTag, SoundWord, TinyFace, roomBg } from "./eat/scene";

const game = LIFE_BY_ID.get("yocup")!;
/** 컵을 놓을 판판한 자리 */
const MAT: Rect = [214, 318, 160, 96];
/** 책상 위 컵(테두리 가운데) */
const CUP: Pt = [226, 292];
const HW = 66;
const CUP_BODY: Rect = [160, 286, 132, 110];
const PET2: Pt = [70, 232];
const FEED_CUP: Pt = [100, 300];
const FOOD: Rect = [48, 272, 104, 52];
const MOUTH: Pt = [282, 168];
const YO = "#FFF6EE";
const LINE = "#E8A5B8";

/**
 * 떠먹는 요구르트.
 * 0 판판한 데 놓기 → 1 컵 잡기 → 2 뚜껑을 몸 바깥쪽으로 살살(세면 내 코에 콕) → 3 반 접고 또 반(만두!) → 4 떠먹기(숨은 딸기)
 */
export default function YoCupGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const later = useLater();
  const moveSfx = useMoveSfx(170);
  const [word, setWord] = useState({ k: 0, text: "", x: 0, y: 0 });
  const say = (text: string, x: number, y: number) => setWord((w) => ({ k: w.k + 1, text, x, y }));

  const [placed, setPlaced] = useState(false);
  const place = (p: SvgDragInfo) => {
    if (!inRect(p, MAT, 30)) return flow.miss("거기는 흔들흔들해. 판판한 깔개 위에 놓아 볼까?");
    setPlaced(true);
    playSfx("drum");
    flow.next();
  };

  const [held, setHeld] = useState(false);
  const hold = (p: SvgDragInfo) => {
    if (!inRect(p, CUP_BODY, 26)) return flow.miss("손을 컵 옆에 대고 꼭 잡아 볼까?");
    setHeld(true);
    playSfx("pop");
    flow.next();
  };

  const [peel, setPeel] = useState(0);
  const [jump, setJump] = useState(0);
  const [drop, setDrop] = useState<{ k: number; from: Pt } | null>(null);
  const [nose, setNose] = useState(false);
  const lastDrop = useRef(0);
  const sepX = CUP[0] - HW + peel * HW * 2;
  const pull = usePull(svg, {
    dir: "right",
    length: 215,
    value: peel,
    disabled: s !== 2 || peel >= 1,
    tapStep: 0.25,
    onPull: (t, speed) => {
      setPeel(t);
      moveSfx("peel");
      const now = performance.now();
      if (speed > 950 && t > 0.1 && now - lastDrop.current > 2200) {
        lastDrop.current = now;
        playSfx("squirt");
        setJump((n) => n + 1);
        say("뿅!", CUP[0], CUP[1] - 60);
        setDrop({ k: now, from: [CUP[0] - HW + t * HW * 2, CUP[1] - 8] });
      }
    },
    onWrong: () => {
      setJump((n) => n + 1);
      flow.miss("몸 쪽으로 당기면 옷에 튈라… 바깥쪽으로 살살.");
    },
    onDone: () => {
      playSfx("pop");
      flow.next();
    },
  });

  const [folds, setFolds] = useState(0);
  const [fold, setFold] = useState(0);
  const folding = usePull(svg, {
    dir: folds === 0 ? "left" : "up",
    length: 130,
    value: fold,
    disabled: s !== 3 || folds >= 2,
    tapStep: 0.5,
    onPull: (t) => {
      setFold(t);
      moveSfx("page");
    },
    onDone: () => {
      playSfx("pop");
      setFold(0);
      setFolds(folds + 1);
      if (folds + 1 >= 2) {
        later(() => playSfx("boing"), 300);
        flow.next(2300);
      }
    },
  });

  const [puff, setPuff] = useState(0);
  const eat = useFeed(svg, {
    active: s === 4,
    home: [196, 356],
    food: FOOD,
    mouth: MOUTH,
    count: 3,
    onLoad: (i) => {
      playSfx(i === 2 ? "find" : "pop");
      if (i === 2) speak("어… 딸기가… 숨어 있었네!", "ko-KR", {}, "sagak");
    },
    onBite: (i) => {
      playSfx(i === 2 ? "nom" : "slurp");
      setPuff(0.35 + i * 0.32);
      say(["앙!", "냠!", "아아앙!"][i], 282, 96);
    },
    onDone: () => flow.next(2100),
    onEmpty: () => speak("음… 숟가락이… 비었어. 먼저 떠 볼까?", "ko-KR", {}, "sagak"),
    onShake: () => {
      playSfx("boing");
      speak("앗… 출렁. 천천히…", "ko-KR", {}, "sagak");
    },
  });

  const help = () => {
    if (s === 0) {
      setPlaced(true);
      flow.next();
    } else if (s === 1) {
      setHeld(true);
      flow.next();
    } else if (s === 2) {
      setPeel(1);
      playSfx("peel");
      flow.next();
    } else if (s === 3) {
      setFold(0);
      setFolds(2);
      playSfx("page");
      flow.next(2300);
    } else if (s === 4) {
      setPuff(1);
      playSfx("nom");
      flow.next();
    }
  };

  /** 떼어 낸 뚜껑 끝(손이 잡은 곳) */
  const tip: Pt = [CUP[0] - HW - 16 + peel * 238, CUP[1] - 6 - Math.sin(Math.min(1, peel * 1.15) * Math.PI * 0.72) * 88];
  const hint: { from: Pt; to?: Pt } | null =
    s === 0 && !placed
      ? { from: [92, 262], to: [294, 352] }
      : s === 1 && !held
        ? { from: [338, 428], to: [284, 340] }
        : s === 2 && peel < 1
          ? { from: tip, to: [tip[0] + 215, tip[1]] }
          : s === 3 && folds < 2
            ? folds === 0
              ? { from: [270, 310], to: [140, 310] }
              : { from: [150, 370], to: [150, 240] }
            : s === 4 && eat.bites < 3
              ? { from: [eat.x + 82, eat.y + 62], to: eat.loaded ? MOUTH : [100, 298] }
              : null;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg={roomBg("pink")}>
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full overflow-visible" preserveAspectRatio="xMidYMid meet" role="img" aria-label="떠먹는 요구르트">
        {s === 0 && (
          <>
            <Room kind="pink" tableY={246} window={false} behind={<EatPet x={234} y={202} size={196} mood={placed ? "cheer" : "worried"} />} />
            <Mat />
            {/* 흔들흔들 책 탑 */}
            <Loop to={placed ? {} : { rotate: [-3, 3, -3] }} dur={1.3}>
              {["#74C0FC", "#FFD43B", "#8CE99A", "#FFA8A8"].map((c, i) => (
                <g key={c} transform={`translate(${92 + (i % 2 ? 9 : -7)} ${410 - i * 25}) rotate(${i % 2 ? 4 : -3})`}>
                  <rect x={-66} y={-13} width={132} height={25} rx={6} fill={c} stroke="#495057" strokeOpacity={0.35} strokeWidth={3} />
                  <rect x={-58} y={-7} width={100} height={13} rx={3} fill="#fff" />
                </g>
              ))}
            </Loop>
            {placed ? (
              <PopIn x={294} y={290} from={0.8}>
                <Cup lid mood="yum" />
              </PopIn>
            ) : (
              <DragThing svg={svg} x={92} y={224} label="요구르트 컵" onDrop={place}>
                <Loop to={{ rotate: [-7, 7, -7] }} dur={1.3}>
                  <rect x={-76} y={-30} width={152} height={140} fill="transparent" />
                  <Cup lid mood="wow" />
                </Loop>
              </DragThing>
            )}
            {!placed && <Bubble x={112} y={176} text="어어어…!" size={20} tone="#E64980" />}
            <TargetGlow rect={MAT} />
          </>
        )}

        {(s === 1 || s === 2) && (
          <>
            <Room kind="pink" tableY={284} window={false} behind={<EatPet x={PET2[0]} y={PET2[1]} size={200} mood={drop ? "surprised" : nose ? "giggle" : s === 1 && !held ? "curious" : "idle"} gaze={{ x: 1, y: 0.4 }}>{nose && <PopIn x={120} y={150}><path d="M-15 -2 Q-17 -14 -2 -14 Q15 -16 15 -3 Q18 8 6 9 Q3 20 -2 11 Q-15 12 -15 -2Z" fill="#fff" stroke={LINE} strokeWidth={3} /></PopIn>}</EatPet>} />
            <g transform="translate(-68 -6)">
              <Mat />
            </g>
            <g transform={`translate(${CUP[0]} ${CUP[1]})`}>
              <motion.g key={jump} animate={jump ? { y: [0, -16, 0, -5, 0], rotate: [0, -4, 4, 0] } : held ? {} : { rotate: [-2, 2, -2] }} transition={jump || held ? { duration: 0.5 } : { duration: 1.2, repeat: Infinity }}>
                <Cup lid={s === 1} mood={drop ? "wow" : peel >= 1 ? "yum" : held ? "smile" : "wow"} />
              </motion.g>
            </g>
            {s === 1 && !held && (
              <DragThing svg={svg} x={338} y={424} label="내 손" onDrop={hold}>
                <circle r={46} fill="#fff" opacity={0.6} />
                <Paw scale={1.15} />
              </DragThing>
            )}
            {held && (
              <g transform={`translate(${CUP[0] + 52} ${CUP[1] + 62})`} pointerEvents="none">
                <Paw scale={1.15} />
              </g>
            )}
            {s === 1 && <TargetGlow rect={CUP_BODY} />}
            {s === 2 && (
              <>
                {peel < 1 && (
                  <g pointerEvents="none">
                    {/* 붙어 있는 뚜껑 */}
                    <path d={`M${sepX} ${CUP[1]} H${CUP[0] + HW + 4}`} stroke="#94A3B3" strokeWidth={11} strokeLinecap="round" />
                    <path d={`M${sepX} ${CUP[1] - 1} H${CUP[0] + HW + 3}`} stroke="#DDE5EC" strokeWidth={6} strokeLinecap="round" />
                    {/* 떼어진 뚜껑 */}
                    <path d={`M${sepX} ${CUP[1]} Q${sepX - 20 + peel * 26} ${(tip[1] + CUP[1]) / 2 - 24} ${tip[0]} ${tip[1]}`} fill="none" stroke="#94A3B3" strokeWidth={11} strokeLinecap="round" />
                    <path d={`M${sepX} ${CUP[1]} Q${sepX - 20 + peel * 26} ${(tip[1] + CUP[1]) / 2 - 24} ${tip[0]} ${tip[1]}`} fill="none" stroke="#F8FAFC" strokeWidth={6} strokeLinecap="round" />
                    <g transform={`translate(${tip[0]} ${tip[1]}) rotate(${-150 + peel * 90}) scale(.86)`}>
                      <PinchHand tight={0.9} />
                    </g>
                  </g>
                )}
                {peel < 1 && (
                  <>
                    <SideTag x={74} y={112} text="◀ 몸 쪽" good={false} dim />
                    <SideTag x={312} y={132} text="바깥쪽 ▶" good />
                    <Arrow x={320} y={176} color="#37B24D" />
                  </>
                )}
                {drop && (
                  <Fly
                    key={drop.k}
                    from={drop.from}
                    to={[PET2[0], PET2[1] - 8]}
                    peak={60}
                    dur={0.6}
                    onEnd={() => {
                      setDrop(null);
                      setNose(true);
                      playSfx("boing");
                      speak("코에… 콕. 조금 더… 살살…", "ko-KR", {}, "sagak");
                    }}
                  >
                    <circle r={12} fill="#fff" stroke={LINE} strokeWidth={3} />
                  </Fly>
                )}
                <g {...pull} role="button" aria-label="뚜껑을 바깥쪽으로 당기기">
                  <rect x={-200} y={-60} width={800} height={700} fill="transparent" />
                </g>
              </>
            )}
          </>
        )}

        {s === 3 && (
          <>
            <Room kind="pink" tableY={186} behind={<EatPet x={240} y={150} size={176} mood={folds >= 2 ? "giggle" : "curious"} gaze={{ x: 0, y: 1 }} />} />
            <Lid folds={folds} fold={fold} />
            {folds === 0 && <Arrow x={300} y={210} deg={180} />}
            {folds === 1 && <Arrow x={260} y={330} deg={-90} />}
            {folds >= 2 && <Bubble x={230} y={214} text="나 만두 아니야!" tail={-40} tone="#C2255C" size={21} />}
            <g {...folding} role="button" aria-label="뚜껑 접기">
              <rect x={-200} y={-60} width={800} height={700} fill="transparent" />
            </g>
          </>
        )}

        {s === 4 && (
          <>
            <Room kind="pink" tableY={206} behind={<EatPet x={MOUTH[0]} y={MOUTH[1]} size={196} open={eat.near} gaze={eat.gaze} puff={puff} chew={puff > 0} mood={puff > 0 ? "yummy" : "idle"} />} />
            <g transform={`translate(${FEED_CUP[0]} ${FEED_CUP[1]})`}>
              <Cup mood={eat.loaded ? "yum" : "smile"} level={1 - eat.bites * 0.25} />
            </g>
            <TargetGlow rect={eat.loaded ? [MOUTH[0] - 42, MOUTH[1] - 34, 84, 68] : FOOD} />
            <g {...eat.drag} role="button" aria-label="숟가락">
              <BigSpoon x={eat.x} y={eat.y} tilt={eat.tilt}>
                {eat.loaded && (
                  <g>
                    <path d="M-25 0 Q-26 -20 -8 -20 Q0 -34 10 -21 Q28 -18 24 2 Q0 13 -25 0Z" fill={YO} stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
                    {eat.bites === 2 && (
                      <PopIn x={0} y={-24}>
                        <path d="M0 24 C-22 10 -22 -12 0 -10 C22 -12 22 10 0 24Z" fill="#FA5252" stroke="#C92A2A" strokeWidth={2.5} />
                        <path d="M-10 -10 L0 -18 L10 -10 L0 -5Z" fill="#69DB7C" stroke="#2B8A3E" strokeWidth={2} />
                        <TinyFace s={0.62} mood="shy" />
                      </PopIn>
                    )}
                  </g>
                )}
              </BigSpoon>
            </g>
            {eat.loaded && eat.bites === 2 && <Bubble x={eat.x} y={Math.max(60, eat.y - 82)} text="앗, 들켰다!" tone="#C92A2A" />}
          </>
        )}

        {word.k > 0 && <SoundWord k={word.k} x={word.x} y={word.y} text={word.text} color="#D6336C" />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${jump}-${folds}-${eat.bites}${eat.loaded}`} delay={5} />}
      </svg>
    </LifeShell>
  );
}

/** 판판한 깔개 */
function Mat() {
  const [x, y, w, h] = MAT;
  return (
    <g pointerEvents="none">
      <ellipse cx={x + w / 2} cy={y + h / 2 + 24} rx={w / 2 + 12} ry={h / 2 - 8} fill="#D0EBFF" stroke="#74C0FC" strokeWidth={4} />
      <ellipse cx={x + w / 2} cy={y + h / 2 + 24} rx={w / 2 - 6} ry={h / 2 - 22} fill="none" stroke="#fff" strokeWidth={4} strokeDasharray="10 8" />
    </g>
  );
}

/** 컵(테두리 가운데가 0,0) */
function Cup({ lid = false, mood, level = 1 }: { lid?: boolean; mood: "smile" | "wow" | "yum"; level?: number }) {
  return (
    <g>
      <ellipse cy={104} rx={48} ry={9} fill="#000" opacity={0.12} />
      <ellipse rx={HW} ry={17} fill="#FFE3EC" stroke={LINE} strokeWidth={4} />
      {!lid && <ellipse cy={3 + (1 - level) * 10} rx={HW - 8 - (1 - level) * 6} ry={12} fill={YO} />}
      <path d={`M${-HW} 0 A${HW} 17 0 0 0 ${HW} 0 L${HW - 14} 92 Q0 112 ${-HW + 14} 92Z`} fill="#FFB3C9" stroke={LINE} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M${-HW + 5} 34 A${HW} 17 0 0 0 ${HW - 5} 34 L${HW - 10} 66 A${HW - 8} 16 0 0 1 ${-HW + 10} 66Z`} fill="#fff" />
      <TinyFace y={58} s={1.05} mood={mood} />
      {lid && (
        <g>
          <ellipse cy={-3} rx={HW + 4} ry={18} fill="#DDE5EC" stroke="#94A3B3" strokeWidth={4} />
          <ellipse cx={-14} cy={-7} rx={28} ry={6} fill="#fff" opacity={0.85} />
          <path d={`M${-HW} -9 Q${-HW - 24} -10 ${-HW - 20} 4 Q${-HW - 10} 12 ${-HW + 2} 5Z`} fill="#FFE066" stroke="#F59F00" strokeWidth={3.5} strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

/** 떼어 낸 뚜껑 접기: 오른쪽 반을 왼쪽으로, 아래 반을 위로 */
function Lid({ folds, fold }: { folds: number; fold: number }) {
  const [cx, cy, r] = [200, 312, 100];
  const inside = "#FFF6EE";
  const back = "#CBD6E0";
  const st = { stroke: "#94A3B3", strokeWidth: 4, strokeLinejoin: "round" as const };
  return (
    <g transform={`translate(${cx} ${cy})`} pointerEvents="none">
      <ellipse cx={folds ? -40 : -40 * fold} cy={10} rx={folds ? 66 : r + 6 - fold * 40} ry={folds >= 2 ? 50 : r} fill="#000" opacity={0.08} />
      {folds === 0 && (
        <>
          <path d={`M0 ${-r} A${r} ${r} 0 0 0 0 ${r}Z`} fill={inside} {...st} />
          <path d="M-62 -22 Q-40 -46 -20 -20 T-30 30 Q-60 40 -62 -22Z" fill="#FFD0DE" />
          <g transform={`scale(${1 - 2 * fold} ${1 + Math.sin(fold * Math.PI) * 0.08})`}>
            <path d={`M0 ${-r} A${r} ${r} 0 0 1 0 ${r}Z`} fill={fold > 0.5 ? back : inside} {...st} />
            {fold <= 0.5 && <path d="M28 6 Q56 -18 66 16 T36 44 Q20 34 28 6Z" fill="#FFD0DE" />}
            <path d={`M${r - 3} -14 Q${r + 22} -12 ${r + 20} 2 Q${r + 14} 14 ${r - 3} 12Z`} fill="#FFE066" stroke="#F59F00" strokeWidth={3.5} />
          </g>
          <path d={`M0 ${-r} V${r}`} stroke="#94A3B3" strokeWidth={3} strokeDasharray="8 8" />
        </>
      )}
      {folds === 1 && (
        <>
          <path d={`M0 ${-r} A${r} ${r} 0 0 0 ${-r} 0 H0Z`} fill={back} {...st} />
          <g transform={`scale(1 ${1 - 2 * fold})`}>
            <path d={`M0 ${r} A${r} ${r} 0 0 1 ${-r} 0 H0Z`} fill={back} {...st} />
          </g>
          <path d={`M${-r} 0 H0`} stroke="#fff" strokeWidth={3} strokeDasharray="8 8" />
        </>
      )}
      {folds >= 2 && (
        <PopIn from={0.6}>
          <path d={`M0 ${-r} A${r} ${r} 0 0 0 ${-r} 0 H0Z`} fill="#E3EAF0" {...st} />
          <path d={`M-14 ${-r + 16} Q${-r + 26} ${-r + 26} ${-r + 16} -14`} fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" strokeDasharray="10 12" />
          <TinyFace x={-38} y={-36} s={1.15} mood="shy" />
        </PopIn>
      )}
    </g>
  );
}
