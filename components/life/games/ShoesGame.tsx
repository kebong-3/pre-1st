"use client";

import { motion } from "motion/react";
import { useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { SvgHint, TargetGlow, inRect, shuffled, useSvgDrag, type SvgDragInfo } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { nextShoesRound, type SneakerLook } from "@/lib/schoolVariety";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { PetFace, useMySticker } from "./common";

const game = LIFE_BY_ID.get("shoes")!;

type Rect = [number, number, number, number];
type Side = "L" | "R";

/** 신발장 세 칸 */
const CUBBY_X = [40, 150, 260];
const CUBBY_Y = 36;
const CUBBY_W = 100;
const CUBBY_H = 112;
const CABINET: Rect = [28, 14, 344, 144];
/** 벗은 신발 자리(매트) */
const MAT: Rect = [100, 184, 200, 114];
const MAT_C: [number, number] = [200, 241];
/** 실내화 주머니 */
const BAG_C: [number, number] = [352, 246];
/** 발(위에서 내려다본 내 발) */
const FOOT: Record<Side, [number, number]> = { L: [150, 384], R: [250, 384] };
const FEET: Rect = [118, 328, 164, 112];
/** 왼쪽 = 하늘색, 오른쪽 = 분홍 */
const SIDE_COLOR: Record<Side, string> = { L: "#4DABF7", R: "#F06595" };
const SOCK: Record<Side, string> = { L: "#A5D8FF", R: "#FCC2D7" };
const OTHERS = ["🦊", "🐸", "🐼", "🦁", "🐨", "🐧", "🐯", "🐷"];

/** 왼발 모양(엄지가 오른쪽 = 몸 안쪽). 오른발은 좌우로 뒤집는다 */
const SHOE_PATH = "M 4 -54 C 24 -54 30 -38 28 -16 C 27 4 22 22 20 34 C 18 50 8 56 -2 56 C -14 56 -22 48 -22 34 C -22 20 -28 2 -28 -14 C -28 -34 -16 -54 4 -54 Z";

function cubbyAt(p: { x: number; y: number }) {
  if (!inRect(p, CABINET, 36)) return -1;
  return p.x < 145 ? 0 : p.x < 255 ? 1 : 2;
}
function footAt(p: { x: number; y: number }): Side | null {
  if (!inRect(p, FEET, 38)) return null;
  return p.x < 200 ? "L" : "R";
}

/**
 * 실내화 갈아신기 & 신발장.
 * 0 내 칸 찾기 → 1·2 운동화 한 짝씩 벗기 → 3 나란히 신발장에(뒤꿈치 보이게) → 4 실내화 주머니 → 5 왼발 → 6 오른발
 */
export default function ShoesGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const mine = useMySticker();
  /** 세 칸: 내 그림 + 친구 그림 둘(한 번만 섞음), 번호는 왼쪽부터 차례로 */
  const [cub] = useState(() => {
    const stickers = shuffled(OTHERS.filter((e) => e !== mine)).slice(0, 2);
    const mineAt = Math.floor(Math.random() * 3);
    stickers.splice(mineAt, 0, mine);
    const base = 3 + Math.floor(Math.random() * 15);
    return { stickers, mineAt, nums: [base, base + 1, base + 2] };
  });
  /** 실내화가 주머니에서 나올 때 왼쪽/오른쪽 자리가 판마다 바뀜 */
  const [swap] = useState(() => Math.random() < 0.5);
  /** 판마다 바뀌는 운동화·실내화 주머니 색 */
  const [round] = useState(nextShoesRound);
  const bag = round.bag;
  const [wrong, setWrong] = useState({ i: -1, n: 0 });
  const [nudge, setNudge] = useState(0);
  const [off, setOff] = useState<Record<Side, boolean>>({ L: false, R: false });
  const [inCubby, setInCubby] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [on, setOn] = useState<Record<Side, boolean>>({ L: false, R: false });

  const myX = CUBBY_X[cub.mineAt] + CUBBY_W / 2;
  const slotX: Record<Side, number> = { L: swap ? 240 : 160, R: swap ? 160 : 240 };

  /** 1단계에서는 아무 짝이나 하나, 2단계에서는 남은 짝 */
  const canOff = (side: Side) => !off[side] && ((s === 1 && !off.L && !off.R) || s === 2);

  function takeOff(side: Side, p: SvgDragInfo) {
    if (Math.hypot(p.dx, p.dy) < 20) return;
    setOff((o) => ({ ...o, [side]: true }));
    playSfx("pop");
    flow.next();
  }
  function wear(side: Side, p: SvgDragInfo) {
    const f = footAt(p);
    if (!f) {
      setNudge((n) => n + 1);
      flow.miss(side === "L" ? "실내화를 아래 왼발에 신겨 보자." : "실내화를 아래 오른발에 신겨 보자.");
      return;
    }
    if (f === side) {
      setOn((o) => ({ ...o, [side]: true }));
      playSfx("jump");
      flow.next();
    } else {
      setNudge((n) => n + 1);
      flow.miss("어? 발이 간질간질해. 반대 발에 신어 볼까?");
    }
  }

  // 운동화 벗기: 톡 한 번이면 쏙(끌어도 됨)
  const sneakerL = useDragItem(svg, !canOff("L"), (p) => takeOff("L", p), () => ({ dx: 0, dy: 60 }));
  const sneakerR = useDragItem(svg, !canOff("R"), (p) => takeOff("R", p), () => ({ dx: 0, dy: 60 }));
  const pair = useDragItem(svg, s !== 3 || inCubby, (p) => {
    const i = cubbyAt(p);
    if (i === cub.mineAt) {
      setInCubby(true);
      playSfx("drum");
      flow.next();
    } else if (i >= 0) {
      setNudge((n) => n + 1);
      flow.miss("어? 여기는 친구 칸이야. 내 그림 스티커가 붙은 칸을 찾아볼까?");
    } else {
      setNudge((n) => n + 1);
      flow.miss("운동화는 위쪽 신발장, 내 그림 스티커 칸에 넣어 보자.");
    }
  });
  const indoorL = useDragItem(svg, s !== 5 || on.L, (p) => wear("L", p));
  const indoorR = useDragItem(svg, s !== 6 || on.R, (p) => wear("R", p));

  function tapCubby(i: number) {
    if (s !== 0) return;
    if (i === cub.mineAt) {
      playSfx("ding");
      flow.next();
    } else {
      playSfx("boing");
      setWrong((w) => ({ i, n: w.n + 1 }));
      speak("여기는 친구 칸이야. 내 그림 스티커를 찾아볼까?");
    }
  }
  function tapBag() {
    if (s !== 4) return;
    setBagOpen(true);
    playSfx("whoosh");
    flow.next();
  }

  const help = () => {
    if (s === 0) tapCubby(cub.mineAt);
    else if (s === 1) {
      setOff((o) => ({ ...o, L: true }));
      flow.next();
    } else if (s === 2) {
      setOff({ L: true, R: true });
      flow.next();
    } else if (s === 3) {
      setInCubby(true);
      flow.next();
    } else if (s === 4) tapBag();
    else if (s === 5) {
      setOn((o) => ({ ...o, L: true }));
      flow.next();
    } else if (s === 6) {
      setOn({ L: true, R: true });
      flow.next();
    }
  };

  const hint = useMemo((): { from: [number, number]; to?: [number, number] } | null => {
    if (s === 0) return { from: [myX, 96] };
    if (s === 1) return { from: FOOT.L, to: [MAT_C[0] - 28, MAT_C[1]] };
    if (s === 2) return off.L ? { from: FOOT.R, to: [MAT_C[0] + 28, MAT_C[1]] } : { from: FOOT.L, to: [MAT_C[0] - 28, MAT_C[1]] };
    if (s === 3) return { from: MAT_C, to: [myX, 110] };
    if (s === 4) return { from: [BAG_C[0], BAG_C[1] - 6] };
    if (s === 5) return { from: [slotX.L, MAT_C[1]], to: FOOT.L };
    if (s === 6) return { from: [slotX.R, MAT_C[1]], to: FOOT.R };
    return null;
  }, [s, myX, off.L, slotX.L, slotX.R]);

  const anyOff = off.L || off.R;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-sky-50 to-amber-100">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="학교 현관 신발장">
        {/* 현관 벽과 바닥 */}
        <rect x={0} y={0} width={400} height={176} fill="#FFF4E6" />
        <rect x={0} y={176} width={400} height={294} fill="#F3E5D8" />
        {Array.from({ length: 6 }, (_, i) => (
          <line key={i} x1={0} y1={210 + i * 46} x2={400} y2={210 + i * 46} stroke="#E8D5C2" strokeWidth={2} />
        ))}

        {/* 신발장 */}
        <rect x={CABINET[0]} y={CABINET[1]} width={CABINET[2]} height={CABINET[3]} rx={14} fill="#E8C39E" stroke="#C99A6B" strokeWidth={4} />
        <text x={200} y={31} textAnchor="middle" fontSize={14} fill="#8B5E34" fontFamily="var(--font-display)">
          신발장
        </text>
        {CUBBY_X.map((x, i) => {
          const isMine = i === cub.mineAt;
          const found = isMine && s >= 1;
          return (
            <motion.g
              key={`${i}-${wrong.i === i ? wrong.n : 0}`}
              animate={wrong.i === i && wrong.n ? { x: [0, -6, 6, -4, 0] } : {}}
              transition={{ duration: 0.4 }}
            >
              <rect x={x} y={CUBBY_Y} width={CUBBY_W} height={CUBBY_H} rx={10} fill="#FBEBDA" stroke={found ? "#FAB005" : "#C99A6B"} strokeWidth={found ? 6 : 3} />
              <rect x={x + 6} y={CUBBY_Y + 80} width={CUBBY_W - 12} height={CUBBY_H - 84} rx={6} fill="#F1D9BF" />
              {/* 이름 대신 그림 스티커 + 번호 */}
              <rect x={x + 8} y={CUBBY_Y + 6} width={CUBBY_W - 16} height={36} rx={10} fill="#fff" stroke={found ? "#FAB005" : "#E9D3BC"} strokeWidth={2} />
              <text x={x + CUBBY_W / 2} y={CUBBY_Y + 32} textAnchor="middle" fontSize={22} fill="#495057" fontFamily="var(--font-display)">
                {cub.stickers[i]} {cub.nums[i]}
              </text>
              {/* 3단계: 뒤꿈치 보이게 넣는 자리(점선) */}
              {isMine && s === 3 && !inCubby && (
                <g>
                  <text x={x + CUBBY_W / 2} y={CUBBY_Y + 60} textAnchor="middle" fontSize={12} fill="#E8590C" fontFamily="var(--font-display)">
                    뒤꿈치가 안녕!
                  </text>
                  <HeelPair x={x + CUBBY_W / 2} y={CUBBY_Y + CUBBY_H - 6} ghost look={round.sneaker} />
                </g>
              )}
              {isMine && inCubby && (
                <motion.g initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 16 }}>
                  <HeelPair x={x + CUBBY_W / 2} y={CUBBY_Y + CUBBY_H - 6} look={round.sneaker} />
                </motion.g>
              )}
              {s === 0 && (
                <rect
                  x={x - 4}
                  y={CUBBY_Y - 8}
                  width={CUBBY_W + 8}
                  height={CUBBY_H + 16}
                  fill="transparent"
                  role="button"
                  aria-label={`${cub.nums[i]}번 칸`}
                  style={{ cursor: "pointer" }}
                  onClick={() => tapCubby(i)}
                />
              )}
            </motion.g>
          );
        })}

        {/* 벗은 신발 자리 */}
        <text x={200} y={179} textAnchor="middle" fontSize={13} fill="#A0785A" fontFamily="var(--font-display)">
          신발 벗는 자리
        </text>
        <rect x={MAT[0]} y={MAT[1]} width={MAT[2]} height={MAT[3]} rx={18} fill="#D3F9D8" stroke="#8CE99A" strokeWidth={3} strokeDasharray={anyOff || bagOpen ? undefined : "8 6"} />

        {/* 실내화 주머니 */}
        <g transform={`translate(${BAG_C[0]} ${BAG_C[1]})`} opacity={bagOpen ? 0.55 : 1}>
          <motion.g animate={s === 4 ? { rotate: [0, -4, 4, 0] } : { rotate: 0 }} transition={{ duration: 1.2, repeat: s === 4 ? Infinity : 0, repeatDelay: 0.8 }}>
            <path d="M -30 -30 Q -38 40 -26 46 L 26 46 Q 38 40 30 -30 Z" fill={bag.fill} stroke={bag.stroke} strokeWidth={3} />
            {bagOpen ? <ellipse cx={0} cy={-30} rx={30} ry={8} fill={bag.tie} opacity={0.35} /> : <path d="M -30 -30 Q 0 -42 30 -30" fill="none" stroke={bag.stroke} strokeWidth={3} />}
            <path d="M -8 -34 Q -22 -54 0 -52 Q 22 -54 8 -34" fill="none" stroke={bag.tie} strokeWidth={3} strokeLinecap="round" />
            <text x={0} y={8} textAnchor="middle" fontSize={24}>
              {mine}
            </text>
            <text x={0} y={34} textAnchor="middle" fontSize={13} fill={bag.tie} fontFamily="var(--font-display)">
              실내화
            </text>
          </motion.g>
          {s === 4 && <rect x={-40} y={-62} width={80} height={116} fill="transparent" role="button" aria-label="실내화 주머니" style={{ cursor: "pointer" }} onClick={tapBag} />}
        </g>

        {/* 내 발: 왼발 하늘색, 오른발 분홍 */}
        <rect x={92} y={318} width={216} height={124} rx={22} fill="#FFE8CC" opacity={0.8} />
        {(["L", "R"] as const).map((side) => (
          <g key={side}>
            <g transform={`translate(${FOOT[side][0]} ${FOOT[side][1]})`}>
              <g transform={side === "R" ? "scale(-0.9 0.9)" : "scale(0.9)"}>
                <path d={SHOE_PATH} fill={SOCK[side]} stroke={SIDE_COLOR[side]} strokeWidth={3} />
              </g>
            </g>
            <rect x={FOOT[side][0] - 34} y={445} width={68} height={24} rx={12} fill={SIDE_COLOR[side]} />
            <text x={FOOT[side][0]} y={463} textAnchor="middle" fontSize={16} fill="#fff" fontFamily="var(--font-display)">
              {side === "L" ? "왼발" : "오른발"}
            </text>
          </g>
        ))}

        {/* 신은 실내화 */}
        {(["L", "R"] as const).map(
          (side) =>
            on[side] && (
              <g key={`on-${side}`} transform={`translate(${FOOT[side][0]} ${FOOT[side][1]})`}>
                <motion.g initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 320, damping: 14 }}>
                  <IndoorShoe side={side} onFoot />
                  <text x={28} y={-48} fontSize={20}>
                    ✨
                  </text>
                </motion.g>
              </g>
            ),
        )}

        {/* 발에 신은 운동화 */}
        {!off.L && (
          <Movable key="sneaker-L-foot" at={FOOT.L} drag={sneakerL} label="왼발 운동화">
            <Sneaker side="L" onFoot look={round.sneaker} />
            <rect x={-38} y={-60} width={76} height={120} fill="transparent" />
          </Movable>
        )}
        {!off.R && (
          <Movable key="sneaker-R-foot" at={FOOT.R} drag={sneakerR} label="오른발 운동화">
            <Sneaker side="R" onFoot look={round.sneaker} />
            <rect x={-38} y={-60} width={76} height={120} fill="transparent" />
          </Movable>
        )}

        {/* 벗은 운동화: 두 짝이 손잡고 나란히 */}
        {anyOff && !inCubby && (
          <Movable key="sneaker-pair" at={MAT_C} drag={pair} label="운동화 한 켤레">
            {off.L && (
              <motion.g initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}>
                <g transform="translate(-29 0)">
                  <Sneaker side="L" look={round.sneaker} />
                </g>
              </motion.g>
            )}
            {off.R && (
              <motion.g initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}>
                <g transform="translate(29 0)">
                  <Sneaker side="R" look={round.sneaker} />
                </g>
              </motion.g>
            )}
            {s === 3 && <rect x={-66} y={-60} width={132} height={120} fill="transparent" />}
          </Movable>
        )}

        {/* 주머니에서 나온 실내화 */}
        {bagOpen && !on.L && (
          <Movable key="indoor-L" at={[slotX.L, MAT_C[1]]} drag={indoorL} label="왼쪽 실내화" dim={s !== 5}>
            <motion.g initial={{ x: BAG_C[0] - slotX.L, y: -20, scale: 0.4 }} animate={{ x: 0, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 220, damping: 16 }}>
              <IndoorShoe side="L" />
            </motion.g>
            <rect x={-38} y={-60} width={76} height={120} fill="transparent" />
          </Movable>
        )}
        {bagOpen && !on.R && (
          <Movable key="indoor-R" at={[slotX.R, MAT_C[1]]} drag={indoorR} label="오른쪽 실내화" dim={s !== 6}>
            <motion.g initial={{ x: BAG_C[0] - slotX.R, y: -20, scale: 0.4 }} animate={{ x: 0, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.12 }}>
              <IndoorShoe side="R" />
            </motion.g>
            <rect x={-38} y={-60} width={76} height={120} fill="transparent" />
          </Movable>
        )}

        {s === 3 && !inCubby && <TargetGlow rect={[CUBBY_X[cub.mineAt], CUBBY_Y, CUBBY_W, CUBBY_H]} pad={4} />}
        {(s === 5 || s === 6) && <TargetGlow rect={s === 5 ? [FEET[0], FEET[1], FEET[2] / 2, FEET[3]] : [FEET[0] + FEET[2] / 2, FEET[1], FEET[2] / 2, FEET[3]]} pad={6} />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${wrong.n}-${nudge}`} delay={s === 0 ? 7 : 5} />}
      </svg>
      <PetFace className="absolute bottom-1 left-1 z-20" size={72} mood={s >= 5 ? "cheer" : "happy"} />
    </LifeShell>
  );
}

/* ---------------- 끌기 도우미 ---------------- */

type DragItem = ReturnType<typeof useDragItem>;

/** 끌다가 놓으면 onDrop. 받아들이지 않으면 제자리로 '통' 돌아간다 */
function useDragItem(svg: RefObject<SVGSVGElement | null>, disabled: boolean, onDrop: (p: SvgDragInfo) => void, tap: "pick" | (() => { dx: number; dy: number }) = "pick") {
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const h = useSvgDrag(svg, {
    disabled,
    tap,
    onStart: () => {
      setDragging(true);
      playSfx("tick");
    },
    onMove: ({ dx, dy }) => setOff({ x: dx, y: dy }),
    onCancel: () => {
      setDragging(false);
      setOff({ x: 0, y: 0 });
    },
    onEnd: (p) => {
      setDragging(false);
      setOff({ x: 0, y: 0 });
      onDrop(p);
    },
  });
  return { off, dragging, h, disabled };
}

function Movable({ at, drag, label, dim = false, children }: { at: [number, number]; drag: DragItem; label: string; dim?: boolean; children: ReactNode }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]})`} opacity={dim ? 0.75 : 1}>
      <motion.g
        animate={{ x: drag.off.x, y: drag.off.y, scale: drag.dragging ? 1.08 : 1 }}
        transition={drag.dragging ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 17 }}
      >
        <g {...drag.h} role="button" aria-label={label} aria-disabled={drag.disabled}>
          {children}
        </g>
      </motion.g>
    </g>
  );
}

/* ---------------- 그림 ---------------- */

/** 운동화(위에서 본 모양, 앞코가 위) */
function Sneaker({ side, onFoot = false, look }: { side: Side; onFoot?: boolean; look: SneakerLook }) {
  return (
    <g transform={side === "R" ? "scale(-1 1)" : undefined}>
      <path d={SHOE_PATH} fill={look.fill} stroke={look.stroke} strokeWidth={3} />
      <path d="M 4 -54 C 22 -54 29 -40 28.5 -28 L -27.5 -28 C -27 -40 -16 -54 4 -54 Z" fill="#fff" opacity={0.9} />
      <ellipse cx={-1} cy={28} rx={14} ry={18} fill={onFoot ? SOCK[side] : look.inner} />
      {[-16, -6, 4].map((y) => (
        <line key={y} x1={-12} y1={y} x2={14} y2={y} stroke="#fff" strokeWidth={4} strokeLinecap="round" />
      ))}
      <rect x={-8} y={47} width={14} height={8} rx={3} fill="#FFD43B" />
    </g>
  );
}

/** 실내화(흰색, 띠 색깔로 왼/오 표시) */
function IndoorShoe({ side, onFoot = false }: { side: Side; onFoot?: boolean }) {
  return (
    <g>
      <g transform={side === "R" ? "scale(-1 1)" : undefined}>
        <path d={SHOE_PATH} fill="#fff" stroke="#ADB5BD" strokeWidth={3} />
        <ellipse cx={-1} cy={16} rx={16} ry={30} fill={onFoot ? SOCK[side] : "#F1F3F5"} />
        <rect x={-27} y={-28} width={56} height={22} rx={7} fill={SIDE_COLOR[side]} />
        <rect x={-6} y={46} width={12} height={8} rx={3} fill={SIDE_COLOR[side]} />
      </g>
      <text x={side === "L" ? 1 : -1} y={-11} textAnchor="middle" fontSize={15} fill="#fff" fontFamily="var(--font-display)">
        {side === "L" ? "왼" : "오"}
      </text>
    </g>
  );
}

/** 신발장 칸 속 한 켤레: 뒤꿈치가 바깥(내 쪽)으로 보인다 */
function HeelPair({ x, y, ghost = false, look }: { x: number; y: number; ghost?: boolean; look: SneakerLook }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[-19, 19].map((dx) => (
        <g key={dx} transform={`translate(${dx} 0)`}>
          {ghost ? (
            <rect x={-16} y={-40} width={32} height={40} rx={12} fill="none" stroke="#FAB005" strokeWidth={2.5} strokeDasharray="5 4" />
          ) : (
            <>
              <rect x={-16} y={-40} width={32} height={40} rx={12} fill={look.fill} stroke={look.stroke} strokeWidth={2.5} />
              <rect x={-16} y={-9} width={32} height={9} rx={4} fill="#fff" stroke={look.stroke} strokeWidth={2} />
              <rect x={-5} y={-40} width={10} height={14} rx={3} fill="#FFD43B" />
            </>
          )}
        </g>
      ))}
    </g>
  );
}
