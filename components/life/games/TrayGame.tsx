"use client";

import { motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { SvgHint, TargetGlow, inRect, useSvgDrag, type SvgDragInfo } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { clamp, useLater, useMoveSfx, type Pt, type Rect } from "./eat/hands";
import { BigSpoon, Bubble, DragThing, EatPet, Loop, Paw, PopIn, Room, Rot, SoundWord, TinyFace, roomBg, useMyPaint } from "./eat/scene";

const game = LIFE_BY_ID.get("tray")!;

/* 위에서 본 식판 */
const TRAY: Rect = [34, 150, 332, 240];
const SOUP: Rect = [214, 256, 138, 118];
const DIMPLES: Rect[] = [
  [48, 164, 94, 82],
  [153, 164, 94, 82],
  [258, 164, 94, 82],
  [48, 256, 156, 118],
];
type BitId = "kimchi" | "bean" | "rice";
const BITS: { id: BitId; at: Pt }[] = [
  { id: "kimchi", at: [95, 206] },
  { id: "bean", at: [200, 206] },
  { id: "rice", at: [122, 316] },
];
/** 국 칸 안에서 떠 있는 자리 */
const FLOAT: Record<BitId, Pt> = { kimchi: [252, 300], bean: [312, 298], rice: [282, 342] };

/* 옆에서 본 장면(원래 크기 → 크게 볼 때 ZOOM) */
const PET_X0 = 58;
const PET_X1 = 160;
/** 펫 가운데에서 식판 가운데까지 */
const REACH = 132;
const TRAY_Y = 306;
const BIN: Rect = [262, 348, 128, 90];
const ZOOM = 1.26;
const ZX = -96;
const ZY = -158;
/** 크게 볼 때 식판을 돌리는 가운데 점 */
const PIVOT: Pt = [(PET_X1 + REACH) * ZOOM + ZX, TRAY_Y * ZOOM + ZY];

/* 제자리에 놓기 */
const SPOON_BIN: Rect = [30, 206, 136, 122];
const RACK: Rect = [206, 206, 164, 122];

/**
 * 식판 비우기(이 놀이의 핵심은 "앞쪽으로 기울이기").
 * 0 국 칸에 모으기 → 1 두 손으로 → 2 잔반통 위로 → 3 앞쪽으로 천천히 기울이기 → 4 수저·식판 제자리
 */
export default function TrayGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const later = useLater();
  const moveSfx = useMoveSfx(230);
  const [word, setWord] = useState({ k: 0, text: "", x: 0, y: 0 });
  const say = (text: string, x: number, y: number) => setWord((w) => ({ k: w.k + 1, text, x, y }));

  /* ---------- 0 모으기 ---------- */
  type G = { x: number; y: number; carry: BitId | null; done: BitId[] };
  const [gather, setGather] = useState<G>({ x: 178, y: 402, carry: null, done: [] });
  const g = useRef<G>(gather);
  const from = useRef({ x: 0, y: 0, still: true });
  const put = (p: Partial<G>) => {
    g.current = { ...g.current, ...p };
    setGather(g.current);
  };
  const plop = (id: BitId) => {
    if (g.current.done.includes(id)) return;
    const done = [...g.current.done, id];
    put({ carry: null, done });
    playSfx("splash");
    say(["퐁!", "퐁당!", "퐁당당!"][done.length - 1], 284, 262);
    if (done.length === 3) flow.next(2300);
  };
  const touch = (x: number, y: number, pad: number) => {
    const c = g.current.carry;
    if (c) {
      if (inRect({ x, y }, SOUP, pad)) plop(c);
      return;
    }
    const hit = BITS.find((b) => !g.current.done.includes(b.id) && Math.hypot(b.at[0] - x, b.at[1] - y) < 34 + pad);
    if (!hit) return;
    put({ carry: hit.id });
    playSfx("pop");
  };
  const scoop = useSvgDrag(svg, {
    disabled: s !== 0 || gather.done.length >= 3,
    tap: "pick",
    onStart: () => {
      from.current = { x: g.current.x, y: g.current.y, still: true };
      playSfx("tick");
    },
    onMove: (p) => {
      const m = from.current;
      const tapped = m.still && Math.hypot(p.dx, p.dy) > 45;
      if (!tapped && Math.hypot(p.dx, p.dy) > 9) m.still = false;
      const x = clamp(tapped ? p.x : m.x + p.dx, 20, 380);
      const y = clamp(tapped ? p.y : m.y + p.dy, 120, 440);
      put({ x, y });
      touch(x, y, 0);
    },
    onEnd: (p) => {
      if (Math.hypot(p.dx, p.dy) > 20) touch(p.x, p.y, 10);
    },
  });
  /** 남은 음식을 바로 톡 해도 국 칸으로 폴짝 */
  const hop = (id: BitId) => {
    if (s !== 0 || g.current.carry || g.current.done.includes(id)) return;
    playSfx("jump");
    plop(id);
  };

  /* ---------- 1 두 손으로 ---------- */
  const [hands, setHands] = useState<{ l: boolean; r: boolean }>({ l: false, r: false });
  const both = hands.l && hands.r;
  const dropHand = (p: SvgDragInfo) => {
    if (both) return;
    const [x, y, w, h] = TRAY;
    if (!inRect(p, [x - 20, y, w + 40, h + 20], 24)) return flow.miss("손을 식판 옆쪽 끝에 놓아 보자.");
    // 놓은 쪽에 이미 손이 있으면 빈 쪽을 잡는다
    const left = p.x < 200 ? !hands.l : hands.r;
    const n = left ? { ...hands, l: true } : { ...hands, r: true };
    setHands(n);
    if (n.l && n.r) {
      playSfx("tray");
      say("영차!", 200, 130);
      flow.next();
    } else {
      playSfx("boing");
      speak("한 손만 잡으니 기우뚱! 다른 손도 꼭!", "ko-KR", {}, "nabi");
    }
  };

  /* ---------- 2 잔반통 위로 ---------- */
  const [petX, setPetX] = useState(PET_X0);
  const [slosh, setSlosh] = useState(0);
  const walk = useRef({ base: PET_X0, x: PET_X0, last: 0, done: false });
  const arrive = () => {
    if (walk.current.done) return;
    walk.current.done = true;
    setPetX(PET_X1);
    setSlosh(0);
    playSfx("ding");
    flow.next(1900);
  };
  const carry = useSvgDrag(svg, {
    disabled: s !== 2 || petX >= PET_X1,
    tap: "pick",
    onStart: () => {
      walk.current.base = walk.current.x;
    },
    onMove: ({ dx }) => {
      const m = walk.current;
      if (m.done) return;
      const x = clamp(m.base + dx * 0.9, 40, PET_X1);
      const v = x - m.x;
      m.x = x;
      setPetX(x);
      setSlosh(clamp(-v * 1.6, -9, 9));
      moveSfx("step");
      if (x >= PET_X1 - 3) arrive();
    },
    onCancel: () => setSlosh(0),
    onEnd: () => setSlosh(0),
  });

  /* ---------- 3 기울이기 ---------- */
  /** 식판 기울기(도): +는 앞쪽(잔반통), -는 몸 쪽 */
  const [tilt, setTilt] = useState(0);
  const [poured, setPoured] = useState(0);
  const [eek, setEek] = useState(0);
  const [burp, setBurp] = useState(false);
  const tip = useRef({ base: 0, sign: 1, tilt: 0, eek: false, poured: 0, done: false });
  const setT = (v: number) => {
    tip.current.tilt = v;
    setTilt(v);
  };
  /** 몸 쪽으로 기울였다: 국물이 옷 앞에서 딱 멈춘다 */
  const bodySide = () => {
    if (tip.current.eek) return;
    tip.current.eek = true;
    setEek((n) => n + 1);
    flow.miss("앗, 국물이 옷으로 올 뻔! 앞으로 기울여 볼까?");
  };
  const lean = useSvgDrag(svg, {
    disabled: s !== 3 || poured >= 1,
    onStart: (p) => {
      const m = tip.current;
      m.base = Math.max(0, m.tilt);
      m.sign = p.x < PIVOT[0] - 14 ? -1 : 1;
      m.eek = false;
    },
    onMove: ({ dx, dy }) => {
      const m = tip.current;
      if (m.done) return;
      // 앞쪽 끝을 내리거나, 몸 쪽 끝을 올리거나, 앞으로 밀면 앞으로 기운다
      const v = clamp(m.base + dy * 0.42 * m.sign + dx * 0.24, -17, 46);
      setT(v);
      if (v < -12) bodySide();
    },
    onCancel: () => setT(Math.max(0, tip.current.tilt)),
    onEnd: ({ dx, dy, x }) => {
      const m = tip.current;
      if (m.done) return;
      if (Math.hypot(dx, dy) < 9) {
        // 톡: 누른 쪽으로 조금 기울어진다
        if (x < PIVOT[0]) {
          setT(-16);
          bodySide();
          later(() => setT(0), 1500);
        } else {
          playSfx("tick");
          setT(Math.min(46, Math.max(0, m.tilt) + 15));
        }
        return;
      }
      if (m.tilt < 0) later(() => setT(Math.max(0, tip.current.tilt)), 900);
    },
  });
  const finishPour = () => {
    const m = tip.current;
    if (m.done) return;
    m.done = true;
    m.poured = 1;
    setPoured(1);
    later(() => {
      setT(0);
      setBurp(true);
      playSfx("burp");
    }, 750);
    flow.next(3000);
  };
  // 앞쪽으로 충분히 기울어 있는 동안 쪼르르 쏟아진다(더 기울이면 더 콸콸)
  const pouring = s === 3 && tilt > 13 && poured < 1;
  const finishRef = useRef(finishPour);
  useEffect(() => {
    finishRef.current = finishPour;
  });
  useEffect(() => {
    if (!pouring) return;
    let n = 0;
    const t = setInterval(() => {
      const m = tip.current;
      if (m.done) return;
      if (n % 5 === 0) playSfx("pour");
      if (n % 9 === 0) setWord((w) => ({ k: w.k + 1, text: m.tilt > 36 ? "콸콸콸!" : "쪼르르~", x: 330, y: 214 }));
      n += 1;
      m.poured = Math.min(1, m.poured + 0.008 + (m.tilt - 13) * 0.0011);
      setPoured(m.poured);
      if (m.poured >= 1) finishRef.current();
    }, 60);
    return () => clearInterval(t);
  }, [pouring]);

  /* ---------- 4 제자리 ---------- */
  const [back, setBack] = useState({ spoon: false, tray: false });
  const dropBack = (what: "spoon" | "tray", p: SvgDragInfo) => {
    const ok = what === "spoon" ? SPOON_BIN : RACK;
    if (!inRect(p, ok, 26)) return flow.miss(what === "spoon" ? "숟가락은 왼쪽 수저통이 자기 집이야." : "식판은 오른쪽 식판 자리에 차곡차곡!");
    const n = { ...back, [what]: true };
    setBack(n);
    playSfx(what === "spoon" ? "click" : "tray");
    say(what === "spoon" ? "쏙!" : "착!", ok[0] + ok[2] / 2, ok[1] + 20);
    if (n.spoon && n.tray) flow.next();
  };

  const help = () => {
    if (s === 0) {
      put({ carry: null, done: BITS.map((b) => b.id) });
      playSfx("splash");
      flow.next();
    } else if (s === 1) {
      setHands({ l: true, r: true });
      playSfx("tray");
      flow.next();
    } else if (s === 2) arrive();
    else if (s === 3) {
      setT(34);
      playSfx("pour");
      tip.current.poured = Math.max(tip.current.poured, 0.75);
      later(finishPour, 900);
    } else if (s === 4) {
      setBack({ spoon: true, tray: true });
      playSfx("tray");
      flow.next();
    }
  };

  const nextBit = BITS.find((b) => !gather.done.includes(b.id));
  const trayX = petX + REACH;
  const hint: { from: Pt; to?: Pt } | null =
    s === 0 && nextBit
      ? { from: [gather.x + 82, gather.y + 40], to: gather.carry ? [283, 316] : nextBit.at }
      : s === 1 && !both
        ? hands.l
          ? { from: [280, 432], to: [350, 280] }
          : hands.r
            ? { from: [120, 432], to: [50, 280] }
            : { from: [120, 432], to: [50, 280] }
        : s === 2 && petX < PET_X1
          ? { from: [trayX, TRAY_Y], to: [trayX + 125, TRAY_Y] }
          : s === 3 && poured < 1
            ? { from: [PIVOT[0] + 62, PIVOT[1] - 6], to: [PIVOT[0] + 74, PIVOT[1] + 84] }
            : s === 4
              ? !back.tray
                ? { from: [118, 408], to: [288, 268] }
                : !back.spoon
                  ? { from: [300, 408], to: [98, 268] }
                  : null
              : null;

  const scared = s === 3 && tilt < -8;
  const side = s === 2 || s === 3;
  const x3 = s === 3;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg={roomBg("lunch")}>
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full overflow-visible" preserveAspectRatio="xMidYMid meet" role="img" aria-label="급식실에서 식판 비우기">
        {s <= 1 && (
          <Room
            kind="lunch"
            tableY={s === 0 ? 132 : 142}
            window
            behind={<EatPet x={234} y={104} size={156} mood={s === 0 ? (gather.done.length === 3 ? "giggle" : gather.carry ? "happy" : "curious") : both ? "proud" : hands.l || hands.r ? "surprised" : "curious"} gaze={{ x: 0, y: 1 }} />}
          />
        )}

        {/* 0·1 위에서 본 식판 */}
        {s <= 1 && (
          <>
            <motion.g initial={false} animate={{ y: both ? -14 : 0, scale: both ? 1.02 : 1 }} transition={{ type: "spring", stiffness: 260, damping: 12 }}>
              <Rot deg={both ? 0 : hands.l ? 7 : hands.r ? -7 : 0} x={hands.l ? 40 : 360} y={290} bouncy>
                <TrayTop />
                {BITS.map((b) => {
                  const inSoup = s === 1 || gather.done.includes(b.id);
                  if (!inSoup && gather.carry === b.id) return null;
                  const [x, y] = inSoup ? FLOAT[b.id] : b.at;
                  return (
                    <g key={`${b.id}${inSoup}`} transform={`translate(${x} ${y})`} onClick={() => hop(b.id)} role={inSoup ? undefined : "button"} aria-label={inSoup ? undefined : "남은 음식"}>
                      {!inSoup && <circle r={38} fill="transparent" />}
                      {inSoup ? (
                        <motion.g initial={s === 0 ? { y: b.id === "bean" ? -90 : -40, rotate: b.id === "bean" ? -300 : 0 } : false} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 180, damping: 9 }}>
                          <Loop to={{ y: [0, -4, 0], rotate: [-5, 5, -5] }} dur={1.6 + x / 400}>
                            <ellipse cy={13} rx={27} ry={8} fill="none" stroke="#fff" strokeWidth={3} opacity={0.75} />
                            <Bit id={b.id} mood="yum" />
                          </Loop>
                        </motion.g>
                      ) : (
                        <Bit id={b.id} mood="smile" />
                      )}
                    </g>
                  );
                })}
                {hands.l && (
                  <g transform="translate(42 288)">
                    <Paw flip scale={1.15} />
                  </g>
                )}
                {hands.r && (
                  <g transform="translate(358 288)">
                    <Paw scale={1.15} />
                  </g>
                )}
              </Rot>
            </motion.g>
            {s === 0 && (
              <>
                <TargetGlow rect={gather.carry || !nextBit ? SOUP : [nextBit.at[0] - 34, nextBit.at[1] - 34, 68, 68]} />
                {gather.done.length < 3 && (
                  <g {...scoop} role="button" aria-label="숟가락">
                    <BigSpoon x={gather.x} y={gather.y} angle={26}>
                      {gather.carry && (
                        <g transform="translate(0 -9)">
                          <Bit id={gather.carry} mood="wow" />
                        </g>
                      )}
                    </BigSpoon>
                  </g>
                )}
              </>
            )}
            {s === 1 && (
              <>
                {!hands.l && <EdgeRing x={42} y={284} />}
                {!hands.r && <EdgeRing x={358} y={284} />}
                {!both &&
                  (hands.l || hands.r ? (
                    <DragThing key="second" svg={svg} x={hands.l ? 280 : 120} y={432} label="다른 손" onDrop={dropHand}>
                      <circle r={42} fill="#fff" opacity={0.6} />
                      <Paw flip={!hands.l} scale={1.05} />
                    </DragThing>
                  ) : (
                    [120, 280].map((x) => (
                      <DragThing key={x} svg={svg} x={x} y={432} label={x < 200 ? "왼손" : "오른손"} onDrop={dropHand}>
                        <circle r={42} fill="#fff" opacity={0.6} />
                        <Paw flip={x < 200} scale={1.05} />
                      </DragThing>
                    ))
                  ))}
                <TargetGlow rect={hands.l ? [326, 236, 62, 96] : [12, 236, 62, 96]} />
              </>
            )}
          </>
        )}

        {/* 2·3 옆에서 본 장면 */}
        {side && (
          <>
            <SideRoom />
            <g style={{ transform: x3 ? `translate(${ZX}px, ${ZY}px) scale(${ZOOM})` : "translate(0px, 0px) scale(1)", transformOrigin: "0px 0px", transition: "transform .7s ease-in-out" }}>
              <Bin full={poured} mouth={x3 ? (poured >= 1 ? (burp ? "burp" : "yum") : pouring ? "open" : tilt > 4 ? "ready" : "smile") : petX > 130 ? "ready" : "smile"} />
              {/* 펫과 식판 */}
              <g transform={`translate(${petX} 0)`}>
                <rect x={-58} y={410} width={116} height={28} rx={8} fill="#8CB8E8" stroke="#5B8FC9" strokeWidth={3} />
                <EatPet x={0} y={362} size={206} mood={scared ? "surprised" : x3 && poured >= 1 ? "cheer" : pouring ? "happy" : "idle"} gaze={{ x: 1, y: scared ? 0.2 : -0.2 }}>
                  {/* 깨끗한 옷 */}
                  <path d="M70 176 Q94 190 120 190 Q146 190 170 176 L176 206 Q120 222 64 206Z" fill="#fff" stroke="#A5D8FF" strokeWidth={4} strokeLinejoin="round" />
                  <text x={120} y={210} textAnchor="middle" fontSize={19}>
                    ⭐
                  </text>
                </EatPet>
                <Arms />
                <g transform={`translate(${REACH} ${TRAY_Y})`}>
                  <Rot deg={x3 ? tilt : 0} ms={110}>
                    <TraySide tilt={x3 ? tilt : slosh} poured={poured} />
                  </Rot>
                </g>
              </g>
              {/* 쏟아지는 국물 */}
              {x3 && pouring && <Stream tilt={tilt} from={[PET_X1 + REACH, TRAY_Y]} />}
            </g>

            {s === 2 && (
              <>
                <g pointerEvents="none">
                  {petX < PET_X1 && (
                    <g transform="translate(326 268)">
                      <Loop to={{ y: [-8, 8, -8] }} dur={1.1}>
                        <path d="M0 26 L24 -4 H10 V-28 H-10 V-4 H-24Z" fill="#fff" stroke="#F08C00" strokeWidth={5} strokeLinejoin="round" />
                      </Loop>
                    </g>
                  )}
                </g>
                <TargetGlow rect={[266, 262, 120, 80]} />
                <g {...carry} role="button" aria-label="식판 들고 가기">
                  <rect x={petX - 90} y={190} width={310} height={250} fill="transparent" />
                </g>
              </>
            )}
            {x3 && (
              <>
                {/* 어느 쪽이 몸 쪽, 어느 쪽이 앞쪽 */}
                {poured < 1 && (
                  <g pointerEvents="none" fontFamily="var(--font-display)" fontSize={21}>
                    <g transform={`translate(${PIVOT[0] - 118} 152)`} opacity={tilt > 4 ? 0.35 : 1}>
                      <rect x={-50} y={-18} width={100} height={36} rx={18} fill="#FFE3E3" stroke="#FFA8A8" strokeWidth={3} />
                      <text textAnchor="middle" y={8} fill="#C92A2A">
                        ◀ 몸 쪽
                      </text>
                    </g>
                    <g transform={`translate(${PIVOT[0] + 66} 152)`}>
                      <rect x={-52} y={-18} width={104} height={36} rx={18} fill="#D3F9D8" stroke="#51CF66" strokeWidth={3} />
                      <text textAnchor="middle" y={8} fill="#2B8A3E">
                        앞쪽 ▶
                      </text>
                    </g>
                    {tilt < 8 && tilt > -4 && (
                      <g transform={`translate(${PIVOT[0] + 8} ${PIVOT[1]})`}>
                        <Loop to={{ rotate: [-6, 14, -6], opacity: [0.5, 1, 0.5] }} dur={1.5}>
                          <path d="M42 -34 Q104 -26 104 26" fill="none" stroke="#37B24D" strokeWidth={8} strokeLinecap="round" strokeDasharray="2 14" />
                          <path d="M86 22 L104 48 L122 22Z" fill="#37B24D" />
                        </Loop>
                      </g>
                    )}
                  </g>
                )}
                {scared && <Bubble key={eek} x={118} y={108} text="앗, 내 옷!" tail={0} tone="#C92A2A" size={22} />}
                {burp && <Bubble x={296} y={176} text="꺼어억! 잘 먹었습니다." tail={14} tone="#2B8A3E" />}
                <TargetGlow rect={[PIVOT[0] + 18, PIVOT[1] - 36, 80, 72]} />
                <g {...lean} role="button" aria-label="식판 기울이기">
                  <rect x={-200} y={60} width={800} height={600} fill="transparent" />
                </g>
              </>
            )}
          </>
        )}

        {/* 4 제자리에 */}
        {s === 4 && (
          <>
            <Room kind="lunch" tableY={336} window={false} behind={<EatPet x={200} y={150} size={150} mood={back.spoon && back.tray ? "cheer" : "happy"} />} />
            <Station back={back} />
            <TargetGlow rect={back.tray ? SPOON_BIN : RACK} />
            {!back.tray && (
              <DragThing svg={svg} x={118} y={408} label="식판" onDrop={(p) => dropBack("tray", p)}>
                <g transform="scale(.42) translate(-200 -270)">
                  <TrayTop clean />
                </g>
              </DragThing>
            )}
            {!back.spoon && (
              <DragThing svg={svg} x={300} y={408} label="숟가락과 젓가락" onDrop={(p) => dropBack("spoon", p)}>
                <rect x={-66} y={-42} width={132} height={84} rx={24} fill="#fff" opacity={0.5} />
                <Utensils />
              </DragThing>
            )}
          </>
        )}

        {word.k > 0 && <SoundWord k={word.k} x={word.x} y={word.y} text={word.text} color="#D9480F" />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${gather.done.length}${gather.carry}-${hands.l}${hands.r}-${eek}-${back.tray}${back.spoon}`} delay={5} />}
      </svg>
    </LifeShell>
  );
}

/* ---------------- 그림 ---------------- */

function EdgeRing({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <Loop to={{ scale: [0.9, 1.1, 0.9], opacity: [0.5, 1, 0.5] }} dur={1.3}>
        <circle r={36} fill="rgba(255,255,255,.4)" stroke="#FF922B" strokeWidth={5} strokeDasharray="10 9" />
      </Loop>
    </g>
  );
}

/** 위에서 본 식판 */
function TrayTop({ clean = false }: { clean?: boolean }) {
  const [x, y, w, h] = TRAY;
  return (
    <g>
      <rect x={x + 4} y={y + 10} width={w} height={h} rx={28} fill="#000" opacity={0.12} />
      <rect x={x} y={y} width={w} height={h} rx={28} fill="#E8EEF4" stroke="#A9B8C6" strokeWidth={4} />
      <rect x={x + 7} y={y + 7} width={w - 14} height={h - 14} rx={22} fill="none" stroke="#fff" strokeWidth={4} opacity={0.9} />
      {[...DIMPLES, SOUP].map(([a, b, c, d]) => (
        <g key={`${a}${b}`}>
          <rect x={a} y={b} width={c} height={d} rx={20} fill="#C9D5E0" />
          <rect x={a + 4} y={b + 6} width={c - 8} height={d - 8} rx={17} fill="#DAE3EB" />
        </g>
      ))}
      {!clean && (
        <g>
          <rect x={SOUP[0] + 6} y={SOUP[1] + 8} width={SOUP[2] - 12} height={SOUP[3] - 14} rx={17} fill="#E9B872" />
          <path d={`M${SOUP[0] + 20} ${SOUP[1] + 28} q12 -8 24 0 t24 0 t24 0`} stroke="#F6D7A7" strokeWidth={4} fill="none" strokeLinecap="round" />
          <text x={SOUP[0] + SOUP[2] / 2} y={SOUP[1] + SOUP[3] - 12} textAnchor="middle" fontSize={15} fill="#8A5A1C" fontFamily="var(--font-display)">
            국 칸
          </text>
        </g>
      )}
    </g>
  );
}

/** 남은 음식 한 조각(얼굴이 있다) */
function Bit({ id, mood }: { id: BitId; mood: "smile" | "wow" | "yum" }) {
  return (
    <g>
      {id === "kimchi" && <path d="M-24 -4 Q-24 -20 -6 -17 Q6 -26 18 -14 Q30 -4 20 8 Q12 20 -4 14 Q-24 16 -24 -4Z" fill="#FF8F6B" stroke="#D9480F" strokeWidth={3} strokeLinejoin="round" />}
      {id === "bean" && <path d="M-22 2 Q-20 -18 0 -18 Q20 -18 22 2 Q18 18 0 18 Q-18 18 -22 2Z" fill="#8CD867" stroke="#4E9A2C" strokeWidth={3} />}
      {id === "rice" && (
        <g>
          <path d="M-26 8 Q-32 -8 -16 -12 Q-12 -26 4 -20 Q22 -24 24 -6 Q34 6 20 14 Q-2 22 -26 8Z" fill="#FFFDF6" stroke="#D9CBB0" strokeWidth={3} strokeLinejoin="round" />
          <path d="M-18 -4 l7 -3 M12 -12 l7 3 M-8 13 l8 1" stroke="#D9CBB0" strokeWidth={2.5} strokeLinecap="round" />
        </g>
      )}
      <TinyFace s={0.78} y={-3} mood={mood} />
    </g>
  );
}

/** 옆에서 본 급식실: 벽과 바닥 */
function SideRoom() {
  return (
    <g pointerEvents="none">
      <rect x={-400} y={-400} width={1200} height={1400} fill="#FFF4DC" />
      {Array.from({ length: 15 }, (_, i) => (
        <rect key={i} x={-280 + i * 64} y={-400} width={32} height={1400} fill="#FFE9BF" opacity={0.6} />
      ))}
      <rect x={-400} y={418} width={1200} height={900} fill="#CFE3D4" />
      <rect x={-400} y={418} width={1200} height={8} fill="#A9C7B1" />
    </g>
  );
}

/** 잔반통: 입을 벌려 받아먹는다 */
function Bin({ full, mouth }: { full: number; mouth: "smile" | "ready" | "open" | "yum" | "burp" }) {
  const [x, y, w, h] = BIN;
  const cx = x + w / 2;
  const wide = mouth === "open" || mouth === "ready";
  return (
    <g>
      <ellipse cx={cx} cy={y + h + 2} rx={w / 2} ry={9} fill="#000" opacity={0.12} />
      <ellipse cx={cx} cy={y} rx={w / 2} ry={15} fill="#2F7D4A" stroke="#2B8A3E" strokeWidth={4} />
      {full > 0 && <ellipse cx={cx} cy={y + 9 - full * 5} rx={w / 2 - 12} ry={8} fill="#E9B872" />}
      <path d={`M${x} ${y} A${w / 2} 15 0 0 0 ${x + w} ${y} L${x + w - 10} ${y + h - 8} Q${cx} ${y + h + 10} ${x + 10} ${y + h - 8}Z`} fill="#69DB7C" stroke="#2B8A3E" strokeWidth={4} strokeLinejoin="round" />
      <Loop to={mouth === "burp" ? { scale: [1, 1.12, 1] } : { scale: [1, 1, 1] }} dur={0.5}>
        <g>
          {mouth === "yum" || mouth === "burp" ? (
            <path d={`M${cx - 32} ${y + 36} q8 -10 16 0 M${cx + 16} ${y + 36} q8 -10 16 0`} stroke="#1B4B2A" strokeWidth={4.5} fill="none" strokeLinecap="round" />
          ) : (
            [-24, 24].map((d) => (
              <g key={d}>
                <circle cx={cx + d} cy={y + 34} r={7.5} fill="#1B4B2A" />
                <circle cx={cx + d - 2} cy={y + (wide ? 30 : 32)} r={2.8} fill="#fff" />
              </g>
            ))
          )}
          {mouth === "burp" ? <ellipse cx={cx} cy={y + 55} rx={11} ry={12} fill="#1B4B2A" /> : wide ? <path d={`M${cx - 22} ${y + 47} Q${cx} ${y + 42} ${cx + 22} ${y + 47} Q${cx + 14} ${y + 72} ${cx} ${y + 72} Q${cx - 14} ${y + 72} ${cx - 22} ${y + 47}Z`} fill="#1B4B2A" /> : <path d={`M${cx - 14} ${y + 50} Q${cx} ${y + 64} ${cx + 14} ${y + 50}`} stroke="#1B4B2A" strokeWidth={4.5} fill="none" strokeLinecap="round" />}
          <ellipse cx={cx - 40} cy={y + 48} rx={8} ry={5} fill="#FF8FA3" opacity={0.7} />
          <ellipse cx={cx + 40} cy={y + 48} rx={8} ry={5} fill="#FF8FA3" opacity={0.7} />
        </g>
      </Loop>
      {mouth === "smile" && (
        <text x={cx} y={y + 82} textAnchor="middle" fontSize={15} fill="#1B4B2A" fontFamily="var(--font-display)">
          잔반통
        </text>
      )}
    </g>
  );
}

/** 식판을 든 두 팔(펫 가운데가 0) */
function Arms() {
  const p = useMyPaint();
  const arm = (d: string) => (
    <>
      <path d={d} fill="none" stroke={p.dark} strokeWidth={25} strokeLinecap="round" />
      <path d={d} fill="none" stroke={p.base} strokeWidth={19} strokeLinecap="round" />
    </>
  );
  return (
    <g>
      {arm(`M52 372 Q90 362 ${REACH - 16} ${TRAY_Y + 20}`)}
      {arm(`M44 388 Q88 384 ${REACH + 14} ${TRAY_Y + 22}`)}
    </g>
  );
}

/** 식판 안쪽(옆에서 자른 모습). 가운데가 0, 왼쪽이 몸 쪽 */
const TROUGH = "M-76 -20 L-64 9 H64 L76 -20Z";

/**
 * 옆에서 본 식판. 국물은 늘 바닥과 나란하고, 기운 쪽 끝으로 몰린다.
 * 앞쪽은 넘쳐흐르지만 몸 쪽은 끝에서 딱 멈춘다.
 */
function TraySide({ tilt, poured }: { tilt: number; poured: number }) {
  const id = useId().replace(/:/g, "");
  const rad = (tilt * Math.PI) / 180;
  /** 식판 끝(앞 또는 몸 쪽)의 실제 높이 */
  const lip = 76 * Math.sin(Math.abs(rad)) - 20 * Math.cos(rad);
  const flat = -9;
  const level = tilt >= 0 ? Math.max(flat, Math.min(lip + 1, flat + tilt * 1.2)) + poured * 34 : Math.max(flat, lip + 3);
  const slide = clamp(tilt / 14, -1, 1);
  const bits: { id: BitId; x: number; out: number }[] = [
    { id: "bean", x: 30, out: 0.25 },
    { id: "kimchi", x: -4, out: 0.52 },
    { id: "rice", x: -38, out: 0.8 },
  ];
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={TROUGH} />
        </clipPath>
      </defs>
      <path d={TROUGH} fill="#DAE3EB" />
      {poured < 1 && (
        <g clipPath={`url(#${id})`}>
          <g transform={`rotate(${-tilt})`}>
            <rect x={-140} y={level} width={280} height={120} fill="#E9B872" />
            <path d={`M-140 ${level + 2} H140`} stroke="#F6D7A7" strokeWidth={5} />
          </g>
        </g>
      )}
      {bits.map((b) =>
        poured >= b.out ? null : (
          <g key={b.id} transform={`translate(${clamp(b.x + slide * 24, -54, 54)} -8) rotate(${-tilt}) scale(.72)`} style={{ transition: "none" }}>
            <Bit id={b.id} mood={Math.abs(tilt) > 6 ? "wow" : "yum"} />
          </g>
        ),
      )}
      <path d="M-76 -20 L-64 9 H64 L76 -20" fill="none" stroke="#8FA1B3" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-58 13 H58" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
      {/* 몸 쪽으로 오다가 끝에서 멈춘 국물 방울 */}
      {tilt < -8 && (
        <g transform={`translate(-80 -16) rotate(${-tilt})`}>
          <path d="M0 -8 Q-15 6 -14 15 Q-12 27 0 27 Q12 27 13 15 Q13 4 0 -8Z" fill="#E9B872" stroke="#C98A3A" strokeWidth={2.5} />
          <TinyFace y={13} s={0.5} mood="wow" />
        </g>
      )}
      {/* 엄지 */}
      <g transform="translate(-22 14)">
        <Thumbs />
      </g>
    </g>
  );
}

function Thumbs() {
  const p = useMyPaint();
  return (
    <>
      {[0, 34].map((x) => (
        <rect key={x} x={x - 4} y={-6} width={26} height={15} rx={7.5} fill={p.base} stroke={p.dark} strokeWidth={3} />
      ))}
    </>
  );
}

/** 앞쪽 끝에서 잔반통으로 떨어지는 국물 줄기 */
function Stream({ tilt, from }: { tilt: number; from: Pt }) {
  const rad = (tilt * Math.PI) / 180;
  const x = from[0] + 76 * Math.cos(rad) + 20 * Math.sin(rad);
  const y = from[1] + 76 * Math.sin(rad) - 20 * Math.cos(rad);
  const w = 7 + (tilt - 13) * 0.45;
  const end = BIN[1] + 4;
  return (
    <g pointerEvents="none">
      <path d={`M${x - 4} ${y} Q${x + 10} ${y + 2} ${x + 8} ${Math.max(y + 6, end)}`} fill="none" stroke="#E9B872" strokeWidth={w} strokeLinecap="round" />
      <path d={`M${x - 3} ${y - 1} Q${x + 8} ${y + 2} ${x + 6} ${Math.max(y + 6, end)}`} fill="none" stroke="#F6D7A7" strokeWidth={Math.max(2, w * 0.3)} strokeLinecap="round" strokeDasharray="12 10" />
      {[-15, 2, 18].map((d, i) => (
        <g key={d} transform={`translate(${x + 6 + d} ${end - 4})`}>
          <Loop to={{ y: [0, -13, 0], opacity: [1, 0.7, 0] }} dur={0.5 + i * 0.12}>
            <circle r={4} fill="#E9B872" />
          </Loop>
        </g>
      ))}
    </g>
  );
}

function Utensils() {
  return (
    <g>
      <g transform="rotate(-24)">
        <rect x={-14} y={-5} width={68} height={10} rx={5} fill="#DDE5EC" stroke="#94A3B3" strokeWidth={3} />
        <ellipse cx={-32} rx={22} ry={15} fill="#E9EEF3" stroke="#94A3B3" strokeWidth={3} />
      </g>
      <path d="M-46 24 L48 14 M-44 34 L50 25" stroke="#94A3B3" strokeWidth={9} strokeLinecap="round" />
      <path d="M-46 24 L48 14 M-44 34 L50 25" stroke="#E9EEF3" strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

/** 수저통과 식판 자리 */
function Station({ back }: { back: { spoon: boolean; tray: boolean } }) {
  const [sx, sy, sw, sh] = SPOON_BIN;
  const [rx, ry, rw, rh] = RACK;
  return (
    <g pointerEvents="none">
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${sx + 38 + i * 30} ${sy + 4 + (i % 2) * 8})`}>
          <rect x={-4} y={0} width={8} height={60} rx={4} fill="#DDE5EC" stroke="#94A3B3" strokeWidth={2.5} />
          <ellipse cy={-6} rx={12} ry={15} fill="#E9EEF3" stroke="#94A3B3" strokeWidth={2.5} />
        </g>
      ))}
      {back.spoon && (
        <PopIn x={sx + 70} y={sy - 8} from={0.6}>
          <rect x={-4} y={0} width={8} height={60} rx={4} fill="#FFE8A3" stroke="#E0A92E" strokeWidth={3} />
          <ellipse cy={-6} rx={13} ry={16} fill="#FFF3C4" stroke="#E0A92E" strokeWidth={3} />
        </PopIn>
      )}
      <path d={`M${sx} ${sy + 34} H${sx + sw} L${sx + sw - 10} ${sy + sh} Q${sx + sw / 2} ${sy + sh + 8} ${sx + 10} ${sy + sh}Z`} fill="#A5D8FF" stroke="#4DABF7" strokeWidth={4} strokeLinejoin="round" />
      <TinyFace x={sx + sw / 2} y={sy + 60} s={1.1} mood={back.spoon ? "yum" : "smile"} />
      <text x={sx + sw / 2} y={sy + 102} textAnchor="middle" fontSize={18} fill="#1864AB" fontFamily="var(--font-display)">
        수저통
      </text>
      {/* 식판 자리: 차곡차곡 */}
      <rect x={rx} y={ry + rh - 34} width={rw} height={40} rx={12} fill="#FFD8A8" stroke="#F08C00" strokeWidth={4} />
      <text x={rx + rw / 2} y={ry + rh - 8} textAnchor="middle" fontSize={18} fill="#A84300" fontFamily="var(--font-display)">
        식판 자리
      </text>
      {[0, 1, 2].map((i) => (
        <rect key={i} x={rx + 16} y={ry + rh - 50 - i * 14} width={rw - 32} height={13} rx={6} fill="#E8EEF4" stroke="#A9B8C6" strokeWidth={3} />
      ))}
      {back.tray && (
<PopIn x={rx + rw / 2} y={ry + rh - 86} from={0.6}>
          <rect x={-rw / 2 + 16} y={-6} width={rw - 32} height={13} rx={6} fill="#FFF3C4" stroke="#E0A92E" strokeWidth={3} />
        </PopIn>
      )}
    </g>
  );
}
