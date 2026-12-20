"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { SvgHint, TargetGlow, inRect, shuffled, useSvgDrag, type SvgDragInfo } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { eun } from "@/lib/josa";
import { PetFace } from "./common";

const game = LIFE_BY_ID.get("bag")!;

type Rect = [number, number, number, number];
type Pt = [number, number];

/* 책상(필통 채우기) */
const CASE: Rect = [90, 318, 220, 100];
const CASE_C: Pt = [200, 366];
const PENCIL_X = [95, 175, 255];
const PENCIL_Y = 200;
const SHARP: Pt = [348, 215];
const ERASER_AT: Pt = [200, 205];

/* 가방 */
const MAIN: Rect = [175, 170, 170, 230];
const MAIN_C: Pt = [260, 290];
const SIDE: Rect = [342, 285, 46, 105];
const SIDE_C: Pt = [365, 335];
const SHELF: Rect = [175, 36, 215, 76];
const SLOT_X = 78;
const SLOT_Y = [165, 262, 359];
const ZIP_X0 = 192;
const ZIP_X1 = 328;
const ZIP_Y = 196;
const DOOR: Rect = [18, 140, 112, 250];

/** book: 큰 책(등 쪽), pcase: 필통, water: 옆 주머니 물건 */
type NeedId = "book" | "pcase" | "water";
type Thing = { kind: "need"; id: NeedId; emoji: string; label: string } | { kind: "toy"; id: string; emoji: string; label: string };

/** 판마다 알림장 준비물이 조금씩 바뀐다(잘 읽는 아이도 알림장을 꼭 보게) */
type Book = { emoji: string; label: string; short: string; fill: string; stroke: string };
const BOOKS: Book[] = [
  { emoji: "📕", label: "국어책", short: "국어", fill: "#FF6B6B", stroke: "#E03131" },
  { emoji: "📘", label: "수학책", short: "수학", fill: "#4DABF7", stroke: "#1C7ED6" },
  { emoji: "📗", label: "통합 교과서", short: "통합", fill: "#69DB7C", stroke: "#2F9E44" },
];
type Side = { kind: "bottle" | "umbrella"; emoji: string; label: string; wrong: string };
const SIDES: Side[] = [
  { kind: "bottle", emoji: "💧", label: "물통", wrong: "물통은 옆 주머니에 넣으면 꺼내기 쉬워!" },
  { kind: "umbrella", emoji: "☂️", label: "작은 우산", wrong: "작은 우산은 옆 주머니에 꽂아 두면 비 올 때 금방 꺼내!" },
];
const TOYS = [
  { id: "bear", emoji: "🧸", label: "곰 인형" },
  { id: "game", emoji: "🎮", label: "게임기" },
  { id: "car", emoji: "🚗", label: "장난감 차" },
  { id: "dino", emoji: "🦖", label: "공룡 인형" },
];
const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

type Round = { book: Book; side: Side; note: { id: NeedId; emoji: string; label: string }[]; things: Thing[]; toyEmoji: Record<string, string> };
function makeRound(): Round {
  const book = pick(BOOKS);
  const side = pick(SIDES);
  const toys = shuffled(TOYS).slice(0, 2);
  const note: Round["note"] = [
    { id: "book", emoji: book.emoji, label: book.label },
    { id: "pcase", emoji: "✏️", label: "필통" },
    { id: "water", emoji: side.emoji, label: side.label },
  ];
  // 5개 중 장난감은 2개뿐이라 처음 보이는 3개에는 늘 준비물이 하나 이상 있다
  const things = shuffled<Thing>([...note.map((n) => ({ kind: "need" as const, ...n })), ...toys.map((t) => ({ kind: "toy" as const, ...t }))]);
  return { book, side, note, things, toyEmoji: Object.fromEntries(TOYS.map((t) => [t.id, t.emoji])) };
}
const WRONG_SPOT: Record<"book" | "pcase", string> = {
  book: "큰 책은 가방 안, 등 쪽에 넣어 볼까?",
  pcase: "필통은 가방 안에 쏙 넣어 볼까?",
};

type Pencil = { id: number; sharp: boolean; inCase: boolean };
const PENCILS: Pencil[] = [
  { id: 0, sharp: true, inCase: false },
  { id: 1, sharp: false, inCase: false },
  { id: 2, sharp: true, inCase: false },
  { id: 3, sharp: true, inCase: false },
];

/** 손가락이 있는 칸: 칸 안이면 그 칸, 아니면 여유(pad) 안에서 가장 가까운 칸 */
function zoneAt(p: { x: number; y: number }, zones: Record<string, Rect>, pad = 38): string | null {
  for (const [id, r] of Object.entries(zones)) if (inRect(p, r, 0)) return id;
  let best: string | null = null;
  let bd = Infinity;
  for (const [id, r] of Object.entries(zones)) {
    if (!inRect(p, r, pad)) continue;
    const d = Math.hypot(p.x - (r[0] + r[2] / 2), p.y - (r[1] + r[3] / 2));
    if (d < bd) {
      bd = d;
      best = id;
    }
  }
  return best;
}

/**
 * 책가방 싸기(전날 밤, 우리 집).
 * 0 알림장 보기 → 1 연필 3자루 → 2 지우개 → 3 알림장 물건만 가방에 → 4 지퍼 → 5 현관에 두기
 */
export default function BagGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };

  const [round] = useState(makeRound);
  const { note: NOTE, things: THINGS } = round;
  const [noteOpen, setNoteOpen] = useState(false);
  const [pencils, setPencils] = useState<Pencil[]>(PENCILS);
  const [sharpening, setSharpening] = useState<number | null>(null);
  const [eraser, setEraser] = useState(false);
  const [inBag, setInBag] = useState<Record<NeedId, boolean>>({ book: false, pcase: false, water: false });
  const [shelf, setShelf] = useState<string[]>([]);
  const [zip, setZip] = useState(0);
  const [atDoor, setAtDoor] = useState(false);
  const [tries, setTries] = useState(0);

  const inCount = pencils.filter((p) => p.inCase).length;
  const visiblePencils = pencils.filter((p) => !p.inCase).slice(0, 3);
  const isDone = (t: Thing) => (t.kind === "need" ? inBag[t.id] : shelf.includes(t.id));
  const visibleThings = THINGS.filter((t) => !isDone(t)).slice(0, 3);

  /* 0 알림장 */
  const openNote = () => {
    if (s !== 0 || noteOpen) return;
    setNoteOpen(true);
    playSfx("pop");
    speak(`내일 준비물은 ${round.book.label}, 필통, ${round.side.label}이에요.`);
    flow.next(3200);
  };

  /* 1 연필 */
  const sharpen = (id: number) => {
    if (s !== 1 || sharpening !== null) return;
    const pen = pencils.find((p) => p.id === id);
    if (!pen || pen.sharp) return;
    setSharpening(id);
    playSfx("crack");
    speak("드르륵 드르륵!");
    later(() => playSfx("tick"), 350);
    later(() => playSfx("tick"), 650);
    later(() => {
      setPencils((ps) => ps.map((p) => (p.id === id ? { ...p, sharp: true } : p)));
      setSharpening(null);
      playSfx("ding");
      speak("뾰족해졌다!");
    }, 1100);
  };
  const dropPencil = (id: number, p: SvgDragInfo) => {
    if (s !== 1) return;
    const pen = pencils.find((q) => q.id === id);
    if (!pen || pen.inCase) return;
    if (!pen.sharp) {
      setTries((n) => n + 1);
      flow.miss("이 연필은 끝이 뭉툭하네. 톡 누르면 연필깎이로 깎을 수 있어!");
      return;
    }
    if (!inRect(p, CASE, 60)) {
      flow.miss("연필은 보라색 필통에 넣어 보자.");
      return;
    }
    setPencils((ps) => ps.map((q) => (q.id === id ? { ...q, inCase: true } : q)));
    playSfx("pop");
    if (inCount + 1 >= 3) flow.next();
  };

  /* 2 지우개 */
  const dropEraser = (p: SvgDragInfo) => {
    if (s !== 2 || eraser) return;
    if (!inRect(p, CASE, 60)) {
      flow.miss("지우개도 필통에 쏙 넣어 보자.");
      return;
    }
    setEraser(true);
    playSfx("pop");
    flow.next();
  };

  /* 3 가방에 넣기 */
  const dropThing = (t: Thing, p: SvgDragInfo) => {
    if (s !== 3) return;
    const z = zoneAt(p, { main: MAIN, side: SIDE, shelf: SHELF });
    if (t.kind === "toy") {
      if (z === "main" || z === "side") {
        setShelf((sh) => (sh.includes(t.id) ? sh : [...sh, t.id]));
        playSfx("boing");
        speak("이건 집에서 기다리라고 할까?");
      } else if (z === "shelf") {
        setShelf((sh) => (sh.includes(t.id) ? sh : [...sh, t.id]));
        playSfx("pop");
        speak("집에서 기다려 줘!");
      } else flow.miss("장난감은 위쪽 선반에 올려 둘까?");
      return;
    }
    if (z === null) {
      flow.miss(t.id === "water" ? `${eun(t.label)} 가방 옆주머니에 넣어 보자.` : `${eun(t.label)} 가방 안에 넣어 보자.`);
      return;
    }
    if (z === "shelf") {
      setTries((n) => n + 1);
      flow.miss("이건 알림장에 있는 거야. 가방에 넣어 줄래?");
      return;
    }
    const want = t.id === "water" ? "side" : "main";
    if (z !== want) {
      setTries((n) => n + 1);
      flow.miss(t.id === "water" ? round.side.wrong : WRONG_SPOT[t.id]);
      return;
    }
    const nb = { ...inBag, [t.id]: true };
    setInBag(nb);
    playSfx("pop");
    if (t.id === "book") speak("큰 책은 등 쪽에 딱!");
    if (nb.book && nb.pcase && nb.water) flow.next();
  };

  /* 4 지퍼 */
  const pushZip = (x: number) => {
    if (s !== 4 || zip >= 1) return;
    const t = Math.max(zip, Math.min(1, (x - ZIP_X0) / (ZIP_X1 - ZIP_X0)));
    if (Math.floor(t * 4) > Math.floor(zip * 4)) playSfx("tick");
    if (t >= 0.92) {
      setZip(1);
      playSfx("whoosh");
      flow.next();
    } else setZip(t);
  };
  const zipDrag = useSvgDrag(svg, {
    disabled: s !== 4 || zip >= 1,
    onMove: ({ x }) => pushZip(x),
    onEnd: ({ x }) => pushZip(x),
    tap: { dx: ZIP_X1 - ZIP_X0, dy: 0 },
  });

  /* 5 현관 */
  const dropBag = (p: SvgDragInfo) => {
    if (s !== 5 || atDoor) return;
    if (inRect(p, DOOR, 60)) {
      setAtDoor(true);
      playSfx("drum");
      flow.next();
    } else flow.miss("가방은 현관문 앞에 놓아 두자.");
  };

  const help = () => {
    if (s === 0) openNote();
    else if (s === 1) {
      setSharpening(null);
      setPencils((ps) => {
        let need = 3 - ps.filter((p) => p.inCase).length;
        return ps.map((p) => {
          if (p.inCase || need <= 0) return p;
          need -= 1;
          return { ...p, sharp: true, inCase: true };
        });
      });
      flow.next();
    } else if (s === 2) {
      setEraser(true);
      flow.next();
    } else if (s === 3) {
      setInBag({ book: true, pcase: true, water: true });
      setShelf(THINGS.filter((t) => t.kind === "toy").map((t) => t.id));
      flow.next();
    } else if (s === 4) {
      setZip(1);
      flow.next();
    } else if (s === 5) {
      setAtDoor(true);
      flow.next();
    }
  };

  /* 도움 손가락 */
  let hint: { from: Pt; to?: Pt } | null = null;
  if (s === 0 && !noteOpen) hint = { from: [200, 250] };
  else if (s === 1) {
    const i = visiblePencils.findIndex((p) => p.sharp && p.id !== sharpening);
    hint = i >= 0 ? { from: [PENCIL_X[i], PENCIL_Y], to: CASE_C } : { from: [PENCIL_X[0], PENCIL_Y] };
  } else if (s === 2 && !eraser) hint = { from: ERASER_AT, to: CASE_C };
  else if (s === 3) {
    const i = visibleThings.findIndex((t) => t.kind === "need");
    if (i >= 0) {
      const t = visibleThings[i];
      hint = { from: [SLOT_X, SLOT_Y[i]], to: t.id === "water" ? SIDE_C : MAIN_C };
    }
  } else if (s === 4) hint = { from: [ZIP_X0, ZIP_Y], to: [ZIP_X1, ZIP_Y] };
  else if (s === 5 && !atDoor) hint = { from: [270, 300], to: [74, 280] };
  const progress = `${s}-${inCount}-${eraser}-${visibleThings.length}-${tries}-${Math.round(zip * 4)}-${sharpening}`;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-indigo-100 to-amber-50">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="내 방에서 책가방 싸기">
        {/* 방 */}
        <rect x={0} y={0} width={400} height={470} fill="#FFF4E6" />
        {s <= 2 ? (
          <>
            {/* 밤 창문 */}
            <rect x={300} y={14} width={86} height={74} rx={12} fill="#4C6EF5" stroke="#fff" strokeWidth={6} />
            <line x1={343} y1={14} x2={343} y2={88} stroke="#fff" strokeWidth={4} />
            <text x={322} y={52} fontSize={26} textAnchor="middle" dominantBaseline="central">
              🌙
            </text>
            <text x={366} y={40} fontSize={14} textAnchor="middle" dominantBaseline="central">
              ⭐
            </text>
            {/* 책상 */}
            <rect x={0} y={104} width={400} height={366} fill="#F6D6A8" />
            <rect x={0} y={104} width={400} height={8} fill="#E8B77D" />
          </>
        ) : (
          <>
            <rect x={0} y={392} width={400} height={78} fill="#F3D9B1" />
            <ellipse cx={270} cy={420} rx={120} ry={22} fill="#FFD8E4" />
          </>
        )}

        {/* 알림장(작게, 확인표) */}
        {s >= 1 && (
          <g transform="translate(10 10)">
            <rect x={0} y={0} width={150} height={68} rx={14} fill="#FFF9DB" stroke="#FAB005" strokeWidth={3} />
            <text x={75} y={18} textAnchor="middle" fontSize={14} fill="#E67700" fontFamily="var(--font-display)">
              📒 알림장
            </text>
            {NOTE.map((n, i) => (
              <g key={n.id} transform={`translate(${30 + i * 45} 46)`}>
                <text textAnchor="middle" dominantBaseline="central" fontSize={24}>
                  {n.emoji}
                </text>
                {inBag[n.id] && (
                  <motion.text initial={{ scale: 0 }} animate={{ scale: 1 }} x={12} y={8} textAnchor="middle" dominantBaseline="central" fontSize={18}>
                    ✅
                  </motion.text>
                )}
              </g>
            ))}
          </g>
        )}

        {/* 0 알림장 보기 */}
        {s === 0 &&
          (!noteOpen ? (
            <g onClick={openNote} role="button" aria-label="알림장 열기" style={{ cursor: "pointer" }}>
              <motion.g animate={{ y: [0, -6, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>
                <rect x={115} y={140} width={170} height={210} rx={18} fill="#FFD43B" stroke="#F59F00" strokeWidth={5} />
                <rect x={115} y={140} width={22} height={210} rx={8} fill="#F59F00" />
                <rect x={152} y={168} width={116} height={42} rx={12} fill="#fff" />
                <text x={210} y={196} textAnchor="middle" fontSize={24} fill="#E67700" fontFamily="var(--font-display)">
                  알림장
                </text>
                <text x={210} y={285} textAnchor="middle" dominantBaseline="central" fontSize={70}>
                  📒
                </text>
              </motion.g>
            </g>
          ) : (
            <motion.g initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}>
              <rect x={25} y={130} width={350} height={250} rx={22} fill="#fff" stroke="#FFD43B" strokeWidth={6} />
              {[0, 1, 2, 3].map((i) => (
                <line key={i} x1={45} x2={355} y1={200 + i * 44} y2={200 + i * 44} stroke="#E7F5FF" strokeWidth={2} />
              ))}
              <text x={200} y={170} textAnchor="middle" fontSize={24} fill="#E67700" fontFamily="var(--font-display)">
                내일 준비물
              </text>
              {NOTE.map((n, i) => (
                <g key={n.id} transform={`translate(${90 + i * 110} 272)`}>
                  <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + i * 0.35, type: "spring", stiffness: 300, damping: 14 }}>
                    <rect x={-48} y={-62} width={96} height={124} rx={18} fill="#FFF9DB" stroke="#FFE066" strokeWidth={3} />
                    {n.id === "pcase" ? (
                      <g transform="translate(0 -12)">
                        <Pouch />
                      </g>
                    ) : (
                      <text y={-12} textAnchor="middle" dominantBaseline="central" fontSize={48}>
                        {n.emoji}
                      </text>
                    )}
                    <text y={44} textAnchor="middle" fontSize={20} fill="#495057" fontFamily="var(--font-display)">
                      {n.label}
                    </text>
                  </motion.g>
                </g>
              ))}
            </motion.g>
          ))}

        {/* 1·2 필통 채우기 */}
        {(s === 1 || s === 2) && (
          <>
            <OpenCase pencils={inCount} eraser={eraser} />
            {s === 1 && (
              <g transform="translate(200 444)">
                <rect x={-58} y={-18} width={116} height={36} rx={18} fill="#fff" stroke="#B197FC" strokeWidth={3} />
                <text y={8} textAnchor="middle" fontSize={22} fill="#7048E8" fontFamily="var(--font-display)">
                  연필 {Math.min(inCount, 3)}/3
                </text>
              </g>
            )}
          </>
        )}
        {s === 1 && (
          <>
            {/* 연필깎이 */}
            <g transform={`translate(${SHARP[0]} ${SHARP[1]})`}>
              <rect x={-30} y={0} width={60} height={56} rx={14} fill="#FF8787" stroke="#FA5252" strokeWidth={3} />
              <circle cx={0} cy={14} r={8} fill="#C92A2A" />
              <rect x={22} y={18} width={16} height={8} rx={4} fill="#FFC9C9" />
              <text y={76} textAnchor="middle" fontSize={15} fill="#C92A2A" fontFamily="var(--font-display)">
                연필깎이
              </text>
            </g>
            {visiblePencils.map((p, i) =>
              p.id === sharpening ? (
                <g key={p.id} transform={`translate(${SHARP[0]} ${SHARP[1] - 56})`}>
                  <motion.g animate={{ x: [-2, 2, -2] }} transition={{ duration: 0.12, repeat: Infinity }}>
                    <g transform="scale(0.8)">
                      <PencilArt sharp={false} />
                    </g>
                  </motion.g>
                  <motion.text x={-54} y={-20} textAnchor="middle" fontSize={20} fill="#E8590C" fontFamily="var(--font-display)" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 0.5, repeat: Infinity }}>
                    드르륵
                  </motion.text>
                </g>
              ) : (
                <SvgDraggable key={p.id} svg={svg} x={PENCIL_X[i]} y={PENCIL_Y} label={p.sharp ? "뾰족한 연필" : "뭉툭한 연필, 누르면 깎기"} onDrop={(pt) => dropPencil(p.id, pt)} onTap={p.sharp ? undefined : () => sharpen(p.id)}>
                  <rect x={-34} y={-76} width={68} height={152} fill="transparent" />
                  <PencilArt sharp={p.sharp} />
                </SvgDraggable>
              ),
            )}
          </>
        )}
        {s === 2 && !eraser && (
          <SvgDraggable svg={svg} x={ERASER_AT[0]} y={ERASER_AT[1]} label="지우개" onDrop={dropEraser}>
            <rect x={-56} y={-44} width={112} height={88} rx={22} fill="#fff" stroke="#FFC9E0" strokeWidth={3} />
            <EraserArt />
          </SvgDraggable>
        )}

        {/* 3~5 장난감 선반 */}
        {s >= 3 && (
          <g>
            <rect x={SHELF[0]} y={98} width={SHELF[2]} height={12} rx={6} fill="#C9935A" />
            <rect x={SHELF[0] + 70} y={14} width={128} height={26} rx={13} fill="#fff" stroke="#FFC078" strokeWidth={2} />
            <text x={SHELF[0] + 134} y={32} textAnchor="middle" fontSize={15} fill="#D9480F" fontFamily="var(--font-display)">
              집에서 기다려요
            </text>
            {shelf.map((id, i) => (
              <g key={id} transform={`translate(${SHELF[0] + 50 + i * 70} 74)`}>
                <motion.g initial={{ y: -60, scale: 0.4 }} animate={{ y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 11 }}>
                  <text textAnchor="middle" dominantBaseline="central" fontSize={44}>
                    {round.toyEmoji[id] ?? "🧸"}
                  </text>
                </motion.g>
              </g>
            ))}
          </g>
        )}

        {/* 3 알림장 물건 넣기 */}
        {s === 3 && (
          <>
            <BagArt open zip={0} has={inBag} round={round} />
            {visibleThings.map((t, i) => (
              <SvgDraggable key={t.id} svg={svg} x={SLOT_X} y={SLOT_Y[i]} label={t.label} onDrop={(pt) => dropThing(t, pt)}>
                <rect x={-50} y={-42} width={100} height={84} rx={20} fill="#fff" stroke={t.kind === "need" ? "#FFE066" : "#E9ECEF"} strokeWidth={3} />
                {t.id === "pcase" ? (
                  <g transform="translate(0 -8)">
                    <Pouch />
                  </g>
                ) : (
                  <text y={-8} textAnchor="middle" dominantBaseline="central" fontSize={44}>
                    {t.emoji}
                  </text>
                )}
                <text y={32} textAnchor="middle" fontSize={15} fill="#495057" fontFamily="var(--font-display)">
                  {t.label}
                </text>
              </SvgDraggable>
            ))}
          </>
        )}

        {/* 4 지퍼 */}
        {s === 4 && (
          <>
            <BagArt open={false} zip={zip} has={inBag} round={round} />
            <g {...zipDrag} role="slider" aria-label="지퍼 닫기" aria-valuenow={Math.round(zip * 100)}>
              <rect x={ZIP_X0 + zip * (ZIP_X1 - ZIP_X0) - 38} y={ZIP_Y - 36} width={76} height={80} fill="transparent" />
            </g>
            {zip < 1 && (
              <g transform={`translate(${ZIP_X1 + 22} ${ZIP_Y - 26})`}>
                <motion.text textAnchor="middle" fontSize={28} animate={{ x: [0, 10, 0] }} transition={{ duration: 1, repeat: Infinity }}>
                  ➡️
                </motion.text>
              </g>
            )}
          </>
        )}

        {/* 5 현관 */}
        {s >= 5 && (
          <g>
            <rect x={DOOR[0] + 30} y={DOOR[1] - 30} width={52} height={26} rx={13} fill="#fff" stroke="#B5835A" strokeWidth={2} />
            <text x={DOOR[0] + 56} y={DOOR[1] - 11} textAnchor="middle" fontSize={16} fill="#8B5A2B" fontFamily="var(--font-display)">
              현관
            </text>
            <rect x={DOOR[0]} y={DOOR[1]} width={DOOR[2]} height={DOOR[3]} rx={12} fill="#E6B98A" stroke="#B5835A" strokeWidth={5} />
            <rect x={DOOR[0] + 16} y={DOOR[1] + 18} width={DOOR[2] - 32} height={80} rx={8} fill="#F1D3B0" />
            <rect x={DOOR[0] + 16} y={DOOR[1] + 116} width={DOOR[2] - 32} height={110} rx={8} fill="#F1D3B0" />
            <circle cx={DOOR[0] + DOOR[2] - 16} cy={DOOR[1] + 128} r={7} fill="#FAB005" />
            <rect x={6} y={DOOR[1] + DOOR[3] - 4} width={136} height={14} rx={7} fill="#A9E34B" />
          </g>
        )}
        {s === 5 && !atDoor && (
          <SvgDraggable svg={svg} x={0} y={0} label="책가방" onDrop={dropBag}>
            <BagArt open={false} zip={1} has={inBag} round={round} />
            <rect x={170} y={130} width={222} height={272} fill="transparent" />
          </SvgDraggable>
        )}
        {atDoor && (
          <g transform="translate(76 338)">
            <motion.g initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 12 }}>
              <g transform="scale(0.42) translate(-280 -295)">
                <BagArt open={false} zip={1} has={inBag} round={round} />
              </g>
            </motion.g>
          </g>
        )}

        {(s === 1 || s === 2) && <TargetGlow rect={CASE} />}
        {s === 3 && <TargetGlow rect={MAIN} />}
        {s === 3 && <TargetGlow rect={SIDE} pad={6} />}
        {s === 5 && !atDoor && <TargetGlow rect={DOOR} />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={progress} delay={s === 0 ? 4 : 5} />}
      </svg>
      {s === 0 && <PetFace className="absolute bottom-1 left-2 z-20" size={84} mood={noteOpen ? "cheer" : "happy"} />}
      {s === 5 && atDoor && <PetFace className="absolute right-3 bottom-1 z-20" size={96} mood="cheer" />}
    </LifeShell>
  );
}

/* ---------------- 끌기 손잡이(놓으면 받아들여지지 않으면 통 돌아감) ---------------- */

function SvgDraggable({
  svg,
  x,
  y,
  disabled = false,
  label,
  onDrop,
  onTap,
  children,
}: {
  svg: RefObject<SVGSVGElement | null>;
  x: number;
  y: number;
  disabled?: boolean;
  label: string;
  onDrop: (p: SvgDragInfo) => void;
  onTap?: () => void;
  children: ReactNode;
}) {
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const drag = useSvgDrag(svg, {
    disabled,
    // 톡 누르는 일이 따로 없으면: 톡 → 들기 → 놓을 곳 톡
    tap: onTap ? undefined : "pick",
    onStart: () => {
      setActive(true);
      playSfx("tick");
    },
    onMove: ({ dx, dy }) => setOff({ x: dx, y: dy }),
    onEnd: (p) => {
      setActive(false);
      setOff({ x: 0, y: 0 });
      if (Math.hypot(p.dx, p.dy) < 10) onTap?.();
      else onDrop(p);
    },
  });
  return (
    <g transform={`translate(${x} ${y})`} role="button" aria-label={label} {...drag}>
      <motion.g animate={{ x: off.x, y: off.y, scale: active ? 1.08 : 1 }} transition={active ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 18 }}>
        {children}
      </motion.g>
    </g>
  );
}

/* ---------------- 그림 ---------------- */

/** 세워 둔 연필(가운데 기준, 위가 지우개 · 아래가 심) */
function PencilArt({ sharp }: { sharp: boolean }) {
  return (
    <g>
      <rect x={-11} y={-70} width={22} height={16} rx={6} fill="#FFA8C5" />
      <rect x={-11} y={-56} width={22} height={9} fill="#CED4DA" />
      <rect x={-11} y={-48} width={22} height={88} fill="#FFD43B" stroke="#F59F00" strokeWidth={2} />
      <line x1={-4} y1={-46} x2={-4} y2={38} stroke="#FAB005" strokeWidth={2} />
      <line x1={4} y1={-46} x2={4} y2={38} stroke="#FAB005" strokeWidth={2} />
      {sharp ? (
        <>
          <polygon points="-11,40 11,40 0,66" fill="#FFE8CC" stroke="#E8A87C" strokeWidth={2} strokeLinejoin="round" />
          <polygon points="-4,56 4,56 0,66" fill="#343A40" />
          <text x={16} y={66} fontSize={14}>
            ✨
          </text>
        </>
      ) : (
        <>
          <polygon points="-11,40 11,40 6,51 -6,51" fill="#FFE8CC" stroke="#E8A87C" strokeWidth={2} strokeLinejoin="round" />
          <rect x={-5} y={50} width={10} height={5} rx={2} fill="#495057" />
        </>
      )}
    </g>
  );
}

function EraserArt() {
  return (
    <g>
      <rect x={-38} y={-20} width={76} height={40} rx={10} fill="#FFDEEB" stroke="#F783AC" strokeWidth={3} />
      <rect x={-14} y={-22} width={46} height={44} rx={4} fill="#74C0FC" />
      <text x={9} y={7} textAnchor="middle" fontSize={13} fill="#fff" fontFamily="var(--font-display)">
        지우개
      </text>
    </g>
  );
}

/** 닫힌 천 필통(가운데 기준) */
function Pouch() {
  return (
    <g>
      <rect x={-40} y={-22} width={80} height={44} rx={20} fill="#B197FC" stroke="#845EF7" strokeWidth={3} />
      <line x1={-30} y1={-10} x2={30} y2={-10} stroke="#fff" strokeWidth={2} strokeDasharray="4 3" />
      <circle cx={32} cy={-10} r={4} fill="#FFD43B" />
      <text y={8} textAnchor="middle" dominantBaseline="central" fontSize={24}>
        ✏️
      </text>
    </g>
  );
}

/** 책상 위 열린 필통 */
function OpenCase({ pencils, eraser }: { pencils: number; eraser: boolean }) {
  const [x, y, w, h] = CASE;
  return (
    <g>
      <rect x={x} y={y - 16} width={w} height={44} rx={20} fill="#D0BFFF" />
      {Array.from({ length: Math.min(pencils, 4) }, (_, i) => (
        <motion.g key={i} initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <g transform={`translate(${x + 40 + i * 30} ${y + 8}) rotate(-12) scale(0.55)`}>
            <PencilArt sharp />
          </g>
        </motion.g>
      ))}
      {eraser && (
        <motion.g initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <g transform={`translate(${x + 172} ${y + 8}) scale(0.7)`}>
            <EraserArt />
          </g>
        </motion.g>
      )}
      <rect x={x} y={y + 12} width={w} height={h - 12} rx={26} fill="#B197FC" stroke="#845EF7" strokeWidth={4} />
      <line x1={x + 16} y1={y + 20} x2={x + w - 16} y2={y + 20} stroke="#fff" strokeWidth={3} strokeDasharray="6 4" />
      <text x={x + w / 2} y={y + 70} textAnchor="middle" fontSize={24} fill="#fff" fontFamily="var(--font-display)">
        필통
      </text>
    </g>
  );
}

/** 책가방(앞에서 본 모습). open이면 안이 보이고, 아니면 지퍼가 zip만큼 닫혀 있다 */
function BagArt({ open, zip, has, round }: { open: boolean; zip: number; has: Record<NeedId, boolean>; round: Round }) {
  const px = ZIP_X0 + zip * (ZIP_X1 - ZIP_X0);
  const showInside = open || zip < 1;
  return (
    <g>
      {/* 손잡이 */}
      <path d="M215 196 C 220 140, 300 140, 305 196" fill="none" stroke="#4DABF7" strokeWidth={10} strokeLinecap="round" />
      {/* 입구(안쪽) */}
      {showInside && <ellipse cx={260} cy={198} rx={78} ry={16} fill="#2B4A66" />}
      {/* 안에 든 물건(등 쪽 큰 책, 앞쪽 필통) */}
      {showInside && has.book && (
        <motion.g initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <rect x={200} y={142} width={100} height={70} rx={6} fill={round.book.fill} stroke={round.book.stroke} strokeWidth={3} />
          <text x={250} y={174} textAnchor="middle" fontSize={18} fill="#fff" fontFamily="var(--font-display)">
            {round.book.short}
          </text>
        </motion.g>
      )}
      {showInside && has.pcase && (
        <motion.g initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <g transform="translate(268 200) scale(0.8)">
            <Pouch />
          </g>
        </motion.g>
      )}
      {/* 옆 주머니: 물통 또는 작은 우산 */}
      {has.water && round.side.kind === "umbrella" && (
        <motion.g initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <rect x={358} y={232} width={14} height={92} rx={6} fill="#F783AC" stroke="#D6336C" strokeWidth={3} />
          <path d="M365 232 C 365 218, 378 218, 378 228" fill="none" stroke="#D6336C" strokeWidth={4} strokeLinecap="round" />
          <line x1={358} y1={262} x2={372} y2={262} stroke="#fff" strokeWidth={2} />
        </motion.g>
      )}
      {has.water && round.side.kind === "bottle" && (
        <motion.g initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <rect x={348} y={256} width={34} height={70} rx={12} fill="#63E6BE" stroke="#20C997" strokeWidth={3} />
          <rect x={354} y={244} width={22} height={16} rx={5} fill="#fff" stroke="#20C997" strokeWidth={2} />
          <text x={365} y={280} textAnchor="middle" dominantBaseline="central" fontSize={16}>
            💧
          </text>
        </motion.g>
      )}
      {/* 몸통 */}
      <rect x={175} y={194} width={170} height={206} rx={34} fill="#74C0FC" stroke="#4DABF7" strokeWidth={4} />
      {/* 옆 주머니 */}
      <rect x={340} y={288} width={48} height={102} rx={16} fill="#A5D8FF" stroke="#4DABF7" strokeWidth={4} />
      {/* 앞주머니 + 얼굴 */}
      <rect x={205} y={290} width={110} height={84} rx={24} fill="#A5D8FF" stroke="#4DABF7" strokeWidth={3} />
      <circle cx={242} cy={322} r={5} fill="#1C3D5A" />
      <circle cx={278} cy={322} r={5} fill="#1C3D5A" />
      <path d="M248 336 Q 260 346, 272 336" fill="none" stroke="#1C3D5A" strokeWidth={3} strokeLinecap="round" />
      <circle cx={232} cy={334} r={6} fill="#FFC9C9" />
      <circle cx={288} cy={334} r={6} fill="#FFC9C9" />
      {/* 지퍼 */}
      {!open && (
        <g>
          <line x1={ZIP_X0} y1={ZIP_Y} x2={px} y2={ZIP_Y} stroke="#1C7ED6" strokeWidth={6} strokeDasharray="3 3" />
          {zip < 1 && <rect x={px} y={ZIP_Y - 7} width={ZIP_X1 - px} height={14} rx={7} fill="#2B4A66" />}
          <g transform={`translate(${px} ${ZIP_Y})`}>
            <circle r={10} fill="#FFD43B" stroke="#F59F00" strokeWidth={3} />
            <rect x={-8} y={6} width={16} height={28} rx={7} fill="#FFD43B" stroke="#F59F00" strokeWidth={3} />
          </g>
        </g>
      )}
    </g>
  );
}
