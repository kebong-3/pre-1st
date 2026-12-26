"use client";

import { motion } from "motion/react";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { SvgHint, TargetGlow, inRect, shuffled, useSvgDrag, type SvgDragInfo } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { nextLockerRound, titleSize, type LockerBook, type PencilLook } from "@/lib/schoolVariety";
import { playSfx } from "@/lib/sfx";
import { PetFace, useMySticker } from "./common";

const game = LIFE_BY_ID.get("locker")!;

type Rect = [number, number, number, number];
/** 판마다 고른 책(큰 책 둘, 작은 공책 하나). id는 0·1·2 자리 번호 */
type Book = Omit<LockerBook, "id"> & { id: number };
const BIG = { w: 54, h: 104 };
const SMALL = { w: 48, h: 70 };

/** 사물함 안쪽: 왼쪽 큰 자리(하늘색) / 오른쪽 작은 자리(분홍) */
const LOCKER: Rect = [30, 40, 340, 122];
const BIG_SLOTS: [number, number][] = [
  [88, 106],
  [148, 106],
];
const SMALL_SLOT: [number, number] = [285, 123];
/** 바닥에 쏟아진 책 자리 */
const FLOOR_X = [75, 200, 325];
const BOOK_Y = 348;
/** 서랍(꺼낸 서랍 바구니)과 앞쪽 필통 자리 */
const TRAY: Rect = [76, 196, 228, 96];
const PENCIL_SPOT: Rect = [132, 238, 116, 46];
const PENCIL_C: [number, number] = [190, 261];
const PENCIL_HOME: [number, number] = [118, 436];
const WRAP_HOME: [number, number] = [290, 436];
const TRASH: Rect = [322, 200, 66, 92];
const TRASH_C: [number, number] = [355, 246];

function zoneAt(p: { x: number; y: number }): "big" | "small" | null {
  if (!inRect(p, LOCKER, 36)) return null;
  return p.x < 200 ? "big" : "small";
}

/**
 * 사물함·책상 서랍 정리.
 * 0 서랍 꺼내기 → 1 누운 책 세우기 → 2 크기대로 넣기 → 3 필통은 서랍 앞쪽 → 4 구겨진 종이는 쓰레기통
 */
export default function LockerGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const mine = useMySticker();
  const [num] = useState(() => 1 + Math.floor(Math.random() * 24));
  /** 판마다 바뀌는 교과서·공책·필통 색 */
  const [round] = useState(nextLockerRound);
  const BOOKS: Book[] = round.books.map((b, i) => ({ ...b, id: i }));
  /** 바닥에 쏟아지는 책 순서(한 번만 섞음) */
  const [order] = useState(() => shuffled([0, 1, 2]));
  const [open, setOpen] = useState(false);
  const [upright, setUpright] = useState([false, false, false]);
  /** 책이 들어간 자리(큰 책은 0·1, 작은 책은 0), 아직이면 null */
  const [slot, setSlot] = useState<(number | null)[]>([null, null, null]);
  const [pencilIn, setPencilIn] = useState(false);
  const [trashed, setTrashed] = useState(false);
  const [nudge, setNudge] = useState(0);

  const floorX = (id: number) => FLOOR_X[order.indexOf(id)];
  const bigPlaced = slot.filter((v, i) => v !== null && BOOKS[i].big).length;

  function dropBook(id: number, p: SvgDragInfo) {
    const z = zoneAt(p);
    const b = BOOKS[id];
    if (!z) {
      setNudge((n) => n + 1);
      flow.miss(b.big ? "큰 책은 위쪽 사물함 왼쪽 넓은 자리에 넣어 보자." : "작은 책은 위쪽 사물함 오른쪽 자리에 넣어 보자.");
      return;
    }
    if ((z === "big") !== b.big) {
      setNudge((n) => n + 1);
      flow.miss(b.big ? "어? 큰 책이 꽉 끼어서 안 들어가네. 큰 자리에 넣어 볼까?" : "어? 작은 책이 넓은 자리에서 쓰러지겠어. 작은 자리에 넣어 볼까?");
      return;
    }
    const ns = [...slot];
    ns[id] = b.big ? bigPlaced : 0;
    setSlot(ns);
    playSfx("pop");
    if (ns.every((v) => v !== null)) flow.next();
  }

  const book0 = useDragItem(svg, s !== 2 || slot[0] !== null, (p) => dropBook(0, p));
  const book1 = useDragItem(svg, s !== 2 || slot[1] !== null, (p) => dropBook(1, p));
  const book2 = useDragItem(svg, s !== 2 || slot[2] !== null, (p) => dropBook(2, p));
  const bookDrags = [book0, book1, book2];

  const pencil = useDragItem(svg, s !== 3 || pencilIn, (p) => {
    if (inRect(p, PENCIL_SPOT, 50) || inRect(p, TRAY, 20)) {
      setPencilIn(true);
      playSfx("drum");
      flow.next();
    } else if (inRect(p, TRASH, 36)) {
      setNudge((n) => n + 1);
      flow.miss("어? 필통은 내 소중한 친구야. 서랍 앞쪽 필통 자리에 넣어 줄까?");
    } else {
      setNudge((n) => n + 1);
      flow.miss("필통은 서랍 앞쪽 필통 자리에 넣어 보자.");
    }
  });
  const wrapper = useDragItem(svg, s !== 4 || trashed, (p) => {
    if (inRect(p, TRASH, 50)) {
      setTrashed(true);
      playSfx("whoosh");
      flow.next();
    } else if (inRect(p, TRAY, 20) || inRect(p, LOCKER, 20)) {
      setNudge((n) => n + 1);
      flow.miss("구겨진 종이는 서랍에 두지 말고 쓰레기통에 쏙 넣어 볼까?");
    } else {
      setNudge((n) => n + 1);
      flow.miss("구겨진 종이는 오른쪽 쓰레기통에 넣어 보자.");
    }
  });

  function tapDrawer() {
    if (s !== 0) return;
    setOpen(true);
    playSfx("whoosh");
    flow.next();
  }
  function tapBook(id: number) {
    if (s !== 1 || upright[id]) return;
    const nu = upright.map((u, i) => u || i === id);
    setUpright(nu);
    playSfx("pop");
    if (nu.every(Boolean)) flow.next();
  }

  const help = () => {
    if (s === 0) tapDrawer();
    else if (s === 1) {
      setUpright([true, true, true]);
      flow.next();
    } else if (s === 2) {
      setSlot([0, 1, 0]);
      flow.next();
    } else if (s === 3) {
      setPencilIn(true);
      flow.next();
    } else if (s === 4) {
      setTrashed(true);
      flow.next();
    }
  };

  const hint = ((): { from: [number, number]; to?: [number, number] } | null => {
    if (s === 0) return { from: [190, 236] };
    if (s === 1) {
      const id = [0, 1, 2].find((i) => !upright[i]);
      return id === undefined ? null : { from: [floorX(id), BOOK_Y] };
    }
    if (s === 2) {
      const id = [0, 1, 2].find((i) => slot[i] === null);
      if (id === undefined) return null;
      const to = BOOKS[id].big ? BIG_SLOTS[Math.min(1, bigPlaced)] : SMALL_SLOT;
      return { from: [floorX(id), BOOK_Y], to };
    }
    if (s === 3) return { from: PENCIL_HOME, to: PENCIL_C };
    if (s === 4) return { from: WRAP_HOME, to: [TRASH_C[0], TRASH_C[1] - 20] };
    return null;
  })();

  const placedCount = slot.filter((v) => v !== null).length;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-violet-50 to-amber-50">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="교실 사물함과 책상 서랍">
        {/* 교실 벽과 바닥 */}
        <rect x={0} y={0} width={400} height={300} fill="#FFF9DB" />
        <rect x={0} y={300} width={400} height={170} fill="#F1E3D3" />
        <rect x={0} y={300} width={400} height={6} fill="#E3CDB5" />

        {/* 사물함 */}
        <rect x={20} y={6} width={360} height={182} rx={16} fill="#FFE8CC" stroke="#FFA94D" strokeWidth={4} />
        <rect x={120} y={12} width={160} height={24} rx={10} fill="#fff" stroke="#FFC078" strokeWidth={2} />
        <text x={200} y={30} textAnchor="middle" fontSize={16} fill="#495057" fontFamily="var(--font-display)">
          {mine} {num}번 · 내 사물함
        </text>
        <rect x={LOCKER[0]} y={LOCKER[1]} width={LOCKER[2]} height={LOCKER[3]} rx={10} fill="#FFF4E6" />
        <rect x={36} y={44} width={158} height={114} rx={10} fill="#E7F5FF" stroke="#74C0FC" strokeWidth={2.5} />
        <rect x={206} y={44} width={158} height={114} rx={10} fill="#FFF0F6" stroke="#F783AC" strokeWidth={2.5} />
        {/* 자리 윤곽(점선) */}
        {BIG_SLOTS.map(([x, y], i) => (
          <rect key={i} x={x - BIG.w / 2} y={y - BIG.h / 2} width={BIG.w} height={BIG.h} rx={6} fill="#fff" fillOpacity={0.6} stroke="#4DABF7" strokeWidth={2} strokeDasharray="6 5" />
        ))}
        <rect x={SMALL_SLOT[0] - SMALL.w / 2} y={SMALL_SLOT[1] - SMALL.h / 2} width={SMALL.w} height={SMALL.h} rx={6} fill="#fff" fillOpacity={0.6} stroke="#F06595" strokeWidth={2} strokeDasharray="6 5" />
        <text x={285} y={70} textAnchor="middle" fontSize={12} fill="#D6336C" fontFamily="var(--font-display)">
          💗 분홍 칸 = 작은 책
        </text>
        {/* 왼쪽/오른쪽: 손 그림 + 색 */}
        <g transform="translate(50 182) scale(-1 1)">
          <text x={0} y={0} fontSize={16}>
            ✋
          </text>
        </g>
        <text x={54} y={181} fontSize={14} fill="#1C7ED6" fontFamily="var(--font-display)">
          왼쪽 · 큰 자리
        </text>
        <text x={344} y={181} textAnchor="end" fontSize={14} fill="#D6336C" fontFamily="var(--font-display)">
          오른쪽 · 작은 자리
        </text>
        <text x={346} y={182} fontSize={16}>
          ✋
        </text>

        {/* 사물함에 들어간 책: 책 제목이 보이게 서 있다 */}
        {BOOKS.map((b) => {
          const sl = slot[b.id];
          if (sl === null) return null;
          const [x, y] = b.big ? BIG_SLOTS[sl] : SMALL_SLOT;
          return (
            <g key={`in-${b.id}`} transform={`translate(${x} ${y})`}>
              <motion.g initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 320, damping: 15 }}>
                <BookArt b={b} />
              </motion.g>
            </g>
          );
        })}

        {/* 책상 서랍 */}
        {!open ? (
          <g>
            <rect x={60} y={186} width={260} height={14} rx={5} fill="#E3B47B" />
            <motion.g animate={{ rotate: [0, -1.5, 1.5, 0] }} transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 0.6 }}>
              <rect x={TRAY[0]} y={200} width={TRAY[2]} height={86} rx={10} fill="#E5DBFF" stroke="#9775FA" strokeWidth={3} />
              <rect x={TRAY[0] + 12} y={208} width={TRAY[2] - 24} height={30} rx={6} fill="#B197FC" opacity={0.5} />
              {/* 삐죽 튀어나온 물건들 */}
              <rect x={100} y={222} width={70} height={30} rx={4} fill={BOOKS[0].color} stroke={BOOKS[0].band} strokeWidth={2} transform="rotate(-14 135 237)" />
              <rect x={160} y={226} width={60} height={26} rx={4} fill={BOOKS[2].color} stroke={BOOKS[2].band} strokeWidth={2} transform="rotate(10 190 239)" />
              <rect x={214} y={220} width={66} height={28} rx={4} fill={BOOKS[1].color} stroke={BOOKS[1].band} strokeWidth={2} transform="rotate(-6 247 234)" />
              <path d="M 250 214 l 8 -10 l 8 10 l 8 -10 l 8 10 l -2 22 l -28 0 Z" fill="#FFD43B" stroke="#F08C00" strokeWidth={2} />
              <text x={190} y={274} textAnchor="middle" fontSize={18} fill="#7048E8" fontFamily="var(--font-display)">
                뒤죽박죽 서랍
              </text>
            </motion.g>
            {s === 0 && <rect x={TRAY[0] - 10} y={180} width={TRAY[2] + 20} height={116} fill="transparent" role="button" aria-label="뒤죽박죽 서랍" style={{ cursor: "pointer" }} onClick={tapDrawer} />}
          </g>
        ) : (
          <motion.g initial={{ y: -20, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}>
            <polygon points="100,196 280,196 304,292 76,292" fill="#E5DBFF" stroke="#9775FA" strokeWidth={3} strokeLinejoin="round" />
            <polygon points="108,204 272,204 292,284 88,284" fill="#F3F0FF" />
            <text x={190} y={224} textAnchor="middle" fontSize={13} fill="#9775FA" fontFamily="var(--font-display)">
              서랍
            </text>
            {!pencilIn && (
              <g>
                <rect x={PENCIL_SPOT[0]} y={PENCIL_SPOT[1]} width={PENCIL_SPOT[2]} height={PENCIL_SPOT[3]} rx={16} fill="#fff" fillOpacity={0.8} stroke="#9775FA" strokeWidth={2.5} strokeDasharray="6 5" />
                <text x={PENCIL_C[0]} y={PENCIL_C[1] + 6} textAnchor="middle" fontSize={15} fill="#7048E8" fontFamily="var(--font-display)">
                  ✏️ 필통 자리
                </text>
              </g>
            )}
            {pencilIn && (
              <g transform={`translate(${PENCIL_C[0]} ${PENCIL_C[1]})`}>
                <motion.g initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 320, damping: 14 }}>
                  <PencilCase look={round.pencil} />
                </motion.g>
              </g>
            )}
          </motion.g>
        )}

        {/* 쓰레기통 */}
        <g transform={`translate(${TRASH_C[0]} ${TRASH_C[1]})`}>
          {trashed && (
            <motion.g initial={{ y: -40, opacity: 0 }} animate={{ y: -30, opacity: 1 }}>
              <path d="M -14 -8 l 6 -8 l 6 8 l 6 -8 l 6 8 l 4 10 l -30 0 Z" fill="#FFD43B" stroke="#F08C00" strokeWidth={2} />
            </motion.g>
          )}
          <path d="M -28 -30 L 28 -30 L 22 44 L -22 44 Z" fill="#B2F2BB" stroke="#40C057" strokeWidth={3} strokeLinejoin="round" />
          {[-12, 0, 12].map((x) => (
            <line key={x} x1={x} y1={-18} x2={x * 0.85} y2={34} stroke="#8CE99A" strokeWidth={4} strokeLinecap="round" />
          ))}
          <motion.g animate={trashed ? { rotate: [0, -18, 0] } : { rotate: 0 }} transition={{ duration: 0.5 }}>
            <rect x={-33} y={-42} width={66} height={14} rx={6} fill="#8CE99A" stroke="#40C057" strokeWidth={3} />
          </motion.g>
          <rect x={-25} y={0} width={50} height={20} rx={6} fill="#fff" opacity={0.85} />
          <text x={0} y={15} textAnchor="middle" fontSize={12} fill="#2B8A3E" fontFamily="var(--font-display)">
            쓰레기통
          </text>
        </g>

        {/* 바닥에 꺼낸 물건들 */}
        {open &&
          BOOKS.map((b, i) =>
            slot[b.id] !== null ? null : (
              <Movable key={`floor-${b.id}`} at={[floorX(b.id), BOOK_Y]} drag={bookDrags[b.id]} label={`${b.title} 책`}>
                <motion.g initial={{ y: -130, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 15, delay: i * 0.08 }}>
                  <g onClick={() => tapBook(b.id)} style={s === 1 && !upright[b.id] ? { cursor: "pointer" } : undefined}>
                    <motion.g initial={false} animate={{ rotate: upright[b.id] ? 0 : 90 }} transition={{ type: "spring", stiffness: 260, damping: 13 }}>
                      <BookArt b={b} />
                    </motion.g>
                    <rect x={-56} y={-56} width={112} height={112} fill="transparent" />
                  </g>
                </motion.g>
              </Movable>
            ),
          )}
        {open && !pencilIn && (
          <Movable key="pencil-floor" at={PENCIL_HOME} drag={pencil} label="필통" dim={s < 3}>
            <motion.g initial={{ y: -200, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.25 }}>
              <PencilCase look={round.pencil} />
              <rect x={-62} y={-32} width={124} height={64} fill="transparent" />
            </motion.g>
          </Movable>
        )}
        {open && !trashed && (
          <Movable key="wrapper-floor" at={WRAP_HOME} drag={wrapper} label="구겨진 종이" dim={s < 4}>
            <motion.g initial={{ y: -200, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.32 }}>
              <Wrapper />
              <rect x={-38} y={-36} width={76} height={72} fill="transparent" />
            </motion.g>
          </Movable>
        )}

        {s === 2 && <TargetGlow rect={LOCKER} />}
        {s === 3 && !pencilIn && <TargetGlow rect={PENCIL_SPOT} />}
        {s === 4 && !trashed && <TargetGlow rect={TRASH} />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${nudge}-${placedCount}-${upright.filter(Boolean).length}`} delay={s === 0 ? 6 : 5} />}
      </svg>
      <PetFace className="absolute top-[42%] left-0 z-20" size={60} mood={s >= 4 ? "cheer" : "happy"} />
    </LifeShell>
  );
}

/* ---------------- 끌기 도우미 ---------------- */

type DragItem = ReturnType<typeof useDragItem>;

/** 끌다가 놓으면 onDrop. 받아들이지 않으면 제자리로 '통' 돌아간다 */
function useDragItem(svg: RefObject<SVGSVGElement | null>, disabled: boolean, onDrop: (p: SvgDragInfo) => void) {
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const h = useSvgDrag(svg, {
    disabled,
    tap: "pick",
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

/** 서 있는 책(제목이 보이게). 가운데 (0,0) 기준 */
function BookArt({ b }: { b: Book }) {
  const { w, h } = b.big ? BIG : SMALL;
  return (
    <g>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={b.color} stroke={b.band} strokeWidth={3} />
      <rect x={-w / 2 + 2} y={-h / 2 + 10} width={w - 4} height={9} fill={b.band} opacity={0.75} />
      <rect x={-w / 2 + 2} y={h / 2 - 16} width={w - 4} height={6} fill={b.band} opacity={0.45} />
      <text x={0} y={b.big ? 6 : 5} textAnchor="middle" fontSize={titleSize(b)} fill="#495057" fontFamily="var(--font-display)">
        {b.title}
      </text>
    </g>
  );
}

function PencilCase({ look }: { look: PencilLook }) {
  return (
    <g>
      <rect x={-55} y={-22} width={110} height={44} rx={18} fill={look.fill} stroke={look.stroke} strokeWidth={3} />
      <line x1={-44} y1={-9} x2={40} y2={-9} stroke={look.line} strokeWidth={2} strokeDasharray="4 3" />
      <circle cx={44} cy={-9} r={5} fill="#FFD43B" stroke="#F08C00" strokeWidth={1.5} />
      <text x={0} y={14} textAnchor="middle" fontSize={15} fill={look.text} fontFamily="var(--font-display)">
        ✏️ 필통
      </text>
    </g>
  );
}

function Wrapper() {
  return (
    <g>
      <path
        d="M -30 -26 L -22 -31 L -14 -26 L -6 -31 L 2 -26 L 10 -31 L 18 -26 L 26 -31 L 32 -26 L 30 28 L 22 33 L 14 28 L 6 33 L -2 28 L -10 33 L -18 28 L -26 33 L -32 28 Z"
        fill="#F8F9FA"
        stroke="#ADB5BD"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <path d="M -18 -14 L -4 -4 L -12 8 M 8 -16 L 16 0 L 4 12" fill="none" stroke="#CED4DA" strokeWidth={2} strokeLinecap="round" />
      <text x={0} y={16} textAnchor="middle" fontSize={15} fill="#868E96" fontFamily="var(--font-display)">
        종이
      </text>
    </g>
  );
}
