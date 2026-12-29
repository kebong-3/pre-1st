"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { SvgHint, TargetGlow, inRect, useSvgDrag, type SvgDragInfo } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { clamp, useFeed, useLater, useMoveSfx, useTurn, type Pt, type Rect } from "./eat/hands";
import { BigSpoon, Bubble, DragThing, EatPet, Fly, Loop, Paw, PopIn, Room, SoundWord, TinyFace, roomBg } from "./eat/scene";

const game = LIFE_BY_ID.get("kiwi")!;
const C: Pt = [200, 276];
/** 껍질까지 / 초록 속 */
const R = 104;
const FLESH = 88;
const AREA: Rect = [C[0] - R, C[1] - R, R * 2, R * 2];
const FOOD: Rect = [50, 304, 104, 56];
const MOUTH: Pt = [282, 226];
const HAT: Pt = [282, 158];
const GREEN = "#A5D64B";
const SKIN = "#9C6B3F";
const at = (deg: number, r: number): Pt => [C[0] + Math.cos((deg * Math.PI) / 180) * r, C[1] + Math.sin((deg * Math.PI) / 180) * r];

/**
 * 키위 퍼먹기.
 * 0 한 손으로 쥐기(간질간질) → 1 껍질 바로 옆에 숟가락 쏙 → 2 빙 돌리기(키위가 어질어질) → 3 퍼먹기(껍질이 모자로)
 */
export default function KiwiGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const later = useLater();
  const moveSfx = useMoveSfx(200);
  const [word, setWord] = useState({ k: 0, text: "", x: 0, y: 0 });
  const say = (text: string, x: number, y: number) => setWord((w) => ({ k: w.k + 1, text, x, y }));

  const [held, setHeld] = useState(false);
  const [rolled, setRolled] = useState(0);
  const grab = (p: SvgDragInfo) => {
    if (!inRect(p, AREA, 20)) return flow.miss("손을 키위한테 가져가서 감싸 볼까?");
    setHeld(true);
    playSfx("squeak");
    say("간질간질!", 96, 150);
    flow.next(2000);
  };

  /* 1 숟가락 넣기: 껍질과 초록 속 사이 */
  const [spoon, setSpoon] = useState<{ x: number; y: number }>({ x: 300, y: 400 });
  const [inDeg, setInDeg] = useState<number | null>(null);
  const [bump, setBump] = useState(0);
  const insert = (p: { x: number; y: number }) => {
    const d = Math.hypot(p.x - C[0], p.y - C[1]);
    if (d > R + 34) return setSpoon({ x: 300, y: 400 });
    if (d < 54) {
      setBump((n) => n + 1);
      setSpoon({ x: 300, y: 400 });
      flow.miss("가운데 말고, 갈색 껍질 바로 옆에 쏙!");
      return;
    }
    const deg = (Math.atan2(p.y - C[1], p.x - C[0]) * 180) / Math.PI;
    setInDeg(deg);
    playSfx("pop");
    say("쏙!", p.x, p.y - 30);
    flow.next();
  };
  const poke = useSvgDrag(svg, {
    disabled: s !== 1 || inDeg !== null,
    tap: "pick",
    onStart: () => playSfx("tick"),
    onMove: (p) => {
      // 숟가락 끝이 손가락을 따라온다
      if (Math.hypot(p.dx, p.dy) > 9) setSpoon({ x: p.x, y: p.y });
    },
    onCancel: () => setSpoon({ x: 300, y: 400 }),
    onEnd: (p) => {
      if (Math.hypot(p.dx, p.dy) > 9) insert(p);
    },
  });

  /* 2 빙 돌리기 */
  const start = inDeg ?? 30;
  const [turned, setTurned] = useState(0);
  const tr = useRef(0);
  const [popped, setPopped] = useState(false);
  const addTurn = (d: number) => {
    if (Math.abs(tr.current) >= 360) return;
    // 어느 쪽으로 돌려도 된다. 되돌아가도 자른 곳은 그대로
    const next = tr.current + d;
    if (tr.current !== 0 && Math.sign(next) !== Math.sign(tr.current)) return;
    if (Math.abs(next) < Math.abs(tr.current)) return;
    tr.current = clamp(next, -360, 360);
    setTurned(tr.current);
    moveSfx("squirt");
    if (Math.abs(tr.current) >= 360) {
      setPopped(true);
      playSfx("jump");
      say("뿅!", C[0], 150);
      flow.next(2300);
    }
  };
  const turn = useTurn(svg, { cx: C[0], cy: C[1], disabled: s !== 2 || popped, onTurn: addTurn, onTap: () => addTurn(62 * (Math.sign(tr.current) || 1)) });

  /* 3 퍼먹기 */
  const [puff, setPuff] = useState(0);
  const [sour, setSour] = useState(false);
  const [hat, setHat] = useState<"no" | "fly" | "on">("no");
  const eat = useFeed(svg, {
    active: s === 3,
    home: [196, 380],
    food: FOOD,
    mouth: MOUTH,
    count: 3,
    onLoad: () => playSfx("squirt"),
    onBite: (i) => {
      playSfx("slurp");
      setPuff(0.35 + i * 0.32);
      if (i === 0) {
        setSour(true);
        say("으, 새콤!", 116, 196);
        later(() => setSour(false), 1500);
      } else say(i === 1 ? "달콤!" : "냠냠냠!", 116, 196);
    },
    onDone: () => {
      later(() => {
        setHat("fly");
        playSfx("whoosh");
      }, 500);
      flow.next(3200);
    },
    onEmpty: () => speak("숟가락이 비었네? 키위를 먼저 떠 볼까?", "ko-KR", {}, "nabi"),
  });

  const help = () => {
    if (s === 0) {
      setHeld(true);
      playSfx("squeak");
      flow.next();
    } else if (s === 1) {
      setInDeg(30);
      playSfx("pop");
      flow.next();
    } else if (s === 2) {
      tr.current = 360;
      setTurned(360);
      setPopped(true);
      playSfx("jump");
      flow.next(2000);
    } else if (s === 3) {
      setPuff(1);
      setHat("fly");
      playSfx("slurp");
      flow.next(2600);
    }
  };

  const cur = start + turned;
  const hint: { from: Pt; to?: Pt } | null =
    s === 0 && !held
      ? { from: [92, 424], to: [116, 290] }
      : s === 1 && inDeg === null
        ? { from: [370, 440], to: at(20, 92) }
        : s === 2 && !popped
          ? { from: at(cur, FLESH), to: at(cur + 70 * (Math.sign(turned) || 1), FLESH) }
          : s === 3 && eat.bites < 3
            ? { from: [eat.x + 82, eat.y + 62], to: eat.loaded ? MOUTH : [100, 332] }
            : null;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg={roomBg("green")}>
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full overflow-visible" preserveAspectRatio="xMidYMid meet" role="img" aria-label="반쪽 키위">
        {s <= 2 && (
          <>
            <Room kind="green" tableY={150} behind={<EatPet x={230} y={122} size={162} mood={s === 0 && held ? "giggle" : popped ? "cheer" : s === 2 && Math.abs(turned) > 200 ? "surprised" : "curious"} gaze={{ x: 0, y: 1 }} />} />
            {/* 키위 반쪽 */}
            <g onClick={() => s === 0 && !held && (setRolled(rolled + 1), playSfx("boing"))}>
              <motion.g key={rolled} animate={held ? { x: 0, rotate: 0 } : rolled ? { x: [0, 46, -30, 12, 0], rotate: [0, 60, -40, 14, 0] } : { x: [-14, 14, -14], rotate: [-12, 12, -12] }} transition={held ? { duration: 0.2 } : rolled ? { duration: 1.2 } : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }}>
                <KiwiHalf face={s === 2 ? (popped ? null : Math.abs(turned) > 150 ? "dizzy" : "wow") : held ? "yum" : "smile"} hollow={popped} bump={bump} />
              </motion.g>
            </g>
            {s === 2 && !popped && Math.abs(turned) > 1 && <path d={arc(start, turned)} fill="none" stroke="#5C7F17" strokeWidth={9} strokeLinecap="round" />}
            {popped && (
              <g transform={`translate(${C[0]} ${C[1]})`} pointerEvents="none">
                <motion.g initial={{ y: 0, rotate: 0 }} animate={{ y: [0, -120, -14, -34, -14], rotate: 360 }} transition={{ duration: 1.1, times: [0, 0.4, 0.75, 0.88, 1] }}>
                  <circle r={FLESH - 6} fill={GREEN} stroke="#6E9A1F" strokeWidth={4} />
                  <Core />
                  <TinyFace s={1.7} y={-4} mood="yum" />
                </motion.g>
              </g>
            )}
            {held && (
              <g transform={`translate(${C[0] - R + 4} ${C[1] + 26})`} pointerEvents="none">
                <Paw flip scale={1.3} />
              </g>
            )}
            {s === 0 && !held && (
              <DragThing svg={svg} x={92} y={420} label="내 손" onDrop={grab}>
                <circle r={48} fill="#fff" opacity={0.6} />
                <Paw flip scale={1.2} />
              </DragThing>
            )}
            {s === 0 && <TargetGlow rect={AREA} pad={2} />}
            {s === 1 && inDeg === null && (
              <>
                <g pointerEvents="none">
                  <Loop to={{ opacity: [0.35, 1, 0.35] }} dur={1.3}>
                    <circle cx={C[0]} cy={C[1]} r={FLESH + 2} fill="none" stroke="#FFD43B" strokeWidth={13} strokeDasharray="18 14" />
                  </Loop>
                </g>
                <g {...poke} role="button" aria-label="숟가락">
                  <BigSpoon x={spoon.x} y={spoon.y} />
                  <rect x={spoon.x - 40} y={spoon.y - 40} width={150} height={120} rx={40} fill="transparent" />
                </g>
              </>
            )}
            {s === 1 && inDeg !== null && (
              <g pointerEvents="none">
                <BigSpoon x={at(inDeg, FLESH)[0]} y={at(inDeg, FLESH)[1]} />
              </g>
            )}
            {s === 2 && !popped && (
              <>
                <g transform={`translate(${at(cur, FLESH).join(" ")}) rotate(${cur})`} pointerEvents="none">
                  <BigSpoon x={0} y={0} angle={0} />
                </g>
                <g {...turn} role="button" aria-label="숟가락 빙 돌리기">
                  <rect x={-200} y={-60} width={800} height={700} fill="transparent" />
                </g>
              </>
            )}
          </>
        )}

        {s === 3 && (
          <>
            <Room
              kind="green"
              tableY={264}
              behind={
                <EatPet x={MOUTH[0]} y={MOUTH[1]} size={196} open={eat.near} gaze={eat.gaze} puff={puff} chew={puff > 0 && !sour} mood={sour ? "dizzy" : hat === "on" ? "proud" : puff > 0 ? "yummy" : "idle"}>
                  {hat === "on" && (
                    <PopIn x={120} y={86} from={0.8}>
                      <g transform="scale(1 -1)">
                        <Shell w={118} />
                      </g>
                    </PopIn>
                  )}
                </EatPet>
              }
            />
            {hat === "no" && (
              <g transform="translate(102 334)">
                <ellipse cy={74} rx={52} ry={8} fill="#000" opacity={0.12} />
                {eat.bites < 3 && <path d={`M-52 2 Q-50 ${-42 + eat.bites * 14} 0 ${-46 + eat.bites * 15} Q50 ${-42 + eat.bites * 14} 52 2 Q0 20 -52 2Z`} fill={GREEN} stroke="#6E9A1F" strokeWidth={3} />}
                {eat.bites < 2 && [-26, -8, 10, 28].map((x, i) => <ellipse key={x} cx={x} cy={-16 - (i % 2) * 7 + eat.bites * 10} rx={2.6} ry={4} fill="#33290F" />)}
                <Shell w={124} />
                <TinyFace y={40} s={1.1} mood={eat.bites >= 3 ? "wow" : eat.loaded ? "yum" : "smile"} />
              </g>
            )}
            {hat === "fly" && (
              <Fly
                from={[102, 334]}
                to={HAT}
                peak={70}
                dur={0.9}
                spin={540}
                onEnd={() => {
                  setHat("on");
                  playSfx("boing");
                }}
              >
                <Shell w={110} />
              </Fly>
            )}
            <TargetGlow rect={eat.loaded ? [MOUTH[0] - 42, MOUTH[1] - 34, 84, 68] : FOOD} />
            {eat.bites < 3 && (
              <g {...eat.drag} role="button" aria-label="숟가락">
                <BigSpoon x={eat.x} y={eat.y} tilt={eat.tilt}>
                  {eat.loaded && (
                    <g>
                      <path d="M-24 0 Q-24 -24 0 -26 Q24 -24 24 0 Q0 12 -24 0Z" fill={GREEN} stroke="#6E9A1F" strokeWidth={3} />
                      <TinyFace y={-11} s={0.75} mood="wow" />
                    </g>
                  )}
                </BigSpoon>
              </g>
            )}
            {hat === "on" && <Bubble x={104} y={200} tail={70} text="그릇이 모자가 됐네!" tone="#5C7F17" />}
          </>
        )}

        {word.k > 0 && <SoundWord k={word.k} x={word.x} y={word.y} text={word.text} color="#5C940D" />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${rolled}-${bump}-${Math.floor(Math.abs(turned) / 60)}-${eat.bites}${eat.loaded}`} delay={5} />}
      </svg>
    </LifeShell>
  );
}

/** 자른 자리(시작 각도에서 돌린 만큼) */
function arc(start: number, turned: number): string {
  const d = clamp(turned, -359, 359);
  const [x0, y0] = at(start, FLESH);
  const [x1, y1] = at(start + d, FLESH);
  return `M${x0} ${y0} A${FLESH} ${FLESH} 0 ${Math.abs(d) > 180 ? 1 : 0} ${d > 0 ? 1 : 0} ${x1} ${y1}`;
}

function Core() {
  return (
    <g>
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2;
        const r = i % 2 ? 50 : 58;
        return <ellipse key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r} rx={3.4} ry={6} fill="#33290F" transform={`rotate(${(i / 18) * 360 + 90} ${Math.cos(a) * r} ${Math.sin(a) * r})`} />;
      })}
      <ellipse rx={38} ry={34} fill="#F3F8D3" />
    </g>
  );
}

/** 자른 면이 보이는 키위 반쪽 */
function KiwiHalf({ face, hollow, bump }: { face: "smile" | "yum" | "wow" | "dizzy" | null; hollow: boolean; bump: number }) {
  return (
    <g transform={`translate(${C[0]} ${C[1]})`}>
      <ellipse cx={4} cy={16} rx={R + 4} ry={R} fill="#000" opacity={0.12} />
      {/* 복슬복슬한 털 */}
      {Array.from({ length: 40 }, (_, i) => {
        const a = (i / 40) * Math.PI * 2;
        return <path key={i} d={`M${Math.cos(a) * (R - 6)} ${Math.sin(a) * (R - 6)} L${Math.cos(a + 0.05) * (R + 9)} ${Math.sin(a + 0.05) * (R + 9)}`} stroke="#7A4F2B" strokeWidth={4} strokeLinecap="round" />;
      })}
      <circle r={R} fill={SKIN} stroke="#7A4F2B" strokeWidth={4} />
      {hollow ? (
        <>
          <circle r={FLESH + 4} fill="#C99A63" />
          <ellipse cy={10} rx={FLESH - 12} ry={FLESH - 18} fill="#B5834C" />
        </>
      ) : (
        <motion.g key={bump} animate={bump ? { scale: [1, 0.93, 1.05, 1] } : {}} transition={{ duration: 0.5 }}>
          <circle r={FLESH + 2} fill={GREEN} stroke="#C8E68A" strokeWidth={5} />
          <Core />
          {face && <TinyFace s={1.7} y={-4} mood={face} />}
        </motion.g>
      )}
    </g>
  );
}

/** 옆에서 본 껍질 그릇(테두리 가운데가 0,0) */
function Shell({ w }: { w: number }) {
  const r = w / 2;
  return (
    <g>
      <ellipse rx={r} ry={r * 0.24} fill="#C99A63" stroke="#7A4F2B" strokeWidth={3.5} />
      <path d={`M${-r} 0 A${r} ${r * 0.24} 0 0 0 ${r} 0 Q${r * 0.96} ${r * 1.15} 0 ${r * 1.18} Q${-r * 0.96} ${r * 1.15} ${-r} 0Z`} fill={SKIN} stroke="#7A4F2B" strokeWidth={3.5} strokeLinejoin="round" />
      <path d={`M${-r * 0.7} ${r * 0.6} l-5 7 M${r * 0.7} ${r * 0.6} l5 7 M${-r * 0.3} ${r} l-3 8 M${r * 0.3} ${r} l3 8 M${-r * 0.5} ${r * 0.34} l-4 6 M${r * 0.52} ${r * 0.34} l4 6`} stroke="#7A4F2B" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}
