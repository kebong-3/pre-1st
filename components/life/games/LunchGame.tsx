"use client";

import { motion } from "motion/react";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { HintHand, SvgHint, TargetGlow, inRect, useSvgDrag, type SvgDragInfo } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { menuLine, nextMenu, vegCheer, type Menu } from "@/lib/lunchMenu";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { PetFace, useMySticker } from "./common";

const game = LIFE_BY_ID.get("lunch")!;

type Rect = [number, number, number, number];
type Pt = [number, number];
type Dish = "rice" | "soup" | "side" | "veg";
type Ut = "spoon" | "chop";

/* 식판(가로 260 × 세로 220, 식판 기준 좌표) */
const TW = 260;
const TH = 220;
const COMP: Record<Dish, Rect> = {
  side: [10, 10, 115, 64],
  veg: [135, 10, 115, 64],
  rice: [10, 82, 115, 80],
  soup: [135, 82, 115, 80],
};
const UT_LOCAL: Record<Ut, Pt> = { spoon: [65, 191], chop: [195, 191] };
/** 판마다 바뀌는 메뉴에서 칸별 그림 */
const foodEmoji = (m: Menu, d: Exclude<Dish, "soup">) => (d === "rice" ? "🍚" : d === "side" ? m.side.emoji : m.veg.emoji);
const dishName = (m: Menu, d: Dish) => (d === "rice" ? "밥" : d === "soup" ? m.soup.name : d === "side" ? m.side.name : `${m.veg.name} 한 입 도전`);
/** 양(조금/보통/많이)에 따른 크기 */
const AMT = [0, 0.72, 0.88, 1.06];

/* 장면 B: 배식대 앞(식판 크게) */
const TRAY_B: Pt = [70, 150];
const TRAY_B_RECT: Rect = [TRAY_B[0], TRAY_B[1], TW, TH];
const UT_CARD: Record<Ut, Pt> = { spoon: [155, 424], chop: [245, 424] };

/* 장면 C: 자리까지 들고 가기(식판 작게) */
const CARRY_S = 0.45;
const START = { x: 40, y: 345 };
const SEAT: Rect = [240, 140, 140, 110];

/* 장면 D: 내 자리(먹기·정리) */
const TRAY_D: Pt = [20, 110];
const SPOON_BIN: Rect = [300, 118, 90, 100];
const FOOD_BIN: Rect = [292, 250, 100, 95];
const RACK: Rect = [30, 352, 250, 95];
const LEFTOVER_AT: Pt = [150, 196];

const rc = (r: Rect): Pt => [r[0] + r[2] / 2, r[1] + r[3] / 2];
const dishAbs = (d: Dish): Pt => {
  const [cx, cy] = rc(COMP[d]);
  return [TRAY_D[0] + cx, TRAY_D[1] + cy];
};
const utAbs = (u: Ut): Pt => [TRAY_D[0] + UT_LOCAL[u][0], TRAY_D[1] + UT_LOCAL[u][1]];

const CHOICES = [
  { n: 1, emoji: "🤏", label: "조금만 주세요", bubble: "조금만 줄게. 또 와도 돼!", say: "그래, 조금만 줄게. 더 먹고 싶으면 또 와도 돼!" },
  { n: 2, emoji: "🙂", label: "보통이요", bubble: "보통으로 줄게. 맛있게 먹어!", say: "보통으로 담아 줄게. 맛있게 먹어!" },
  { n: 3, emoji: "💪", label: "많이 주세요", bubble: "듬뿍 줄게. 맛있게 먹어!", say: "많이 먹고 싶구나! 듬뿍 담아 줄게. 맛있게 먹어!" },
];

const CLASSMATES = [
  { x: 70, emoji: "🐻", color: "#FFD8A8" },
  { x: 150, emoji: "🐰", color: "#FCC2D7" },
  { x: 230, emoji: "🐱", color: "#C3FAE8" },
];
const SPOT: Pt = [315, 250];

/** 손가락이 있는 칸: 칸 안이면 그 칸, 아니면 여유(pad) 안에서 가장 가까운 칸 */
function zoneAt(p: { x: number; y: number }, zones: Record<string, Rect>, pad = 38): string | null {
  for (const [id, r] of Object.entries(zones)) if (inRect(p, r, 0)) return id;
  let best: string | null = null;
  let bd = Infinity;
  for (const [id, r] of Object.entries(zones)) {
    if (!inRect(p, r, pad)) continue;
    const [cx, cy] = rc(r);
    const d = Math.hypot(p.x - cx, p.y - cy);
    if (d < bd) {
      bd = d;
      best = id;
    }
  }
  return best;
}

/**
 * 급식 받고, 먹고, 정리하기.
 * 0 줄 서기 → 1 수저 챙기기 → 2 양 말하기 → 3 자리까지 → 4 골고루 냠냠 → 5 수저 반납 → 6 남은 음식·식판 정리
 */
export default function LunchGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const me = useMySticker();
  // 판마다 국·반찬·한 입 도전 채소가 바뀐다
  const [menu] = useState(nextMenu);

  const [joined, setJoined] = useState(false);
  const [friendTap, setFriendTap] = useState(0);
  const [utensils, setUtensils] = useState<Record<Ut, boolean>>({ spoon: false, chop: false });
  const [amount, setAmount] = useState(0);
  const [serverLine, setServerLine] = useState<string | null>(null);
  const [trayPos, setTrayPos] = useState(START);
  const [wobble, setWobble] = useState(0);
  const [seated, setSeated] = useState(false);
  const [bites, setBites] = useState<Record<Dish, number>>({ rice: 0, soup: 0, side: 0, veg: 0 });
  const [nom, setNom] = useState<{ k: number; x: number; y: number } | null>(null);
  const [returned, setReturned] = useState<Record<Ut, boolean>>({ spoon: false, chop: false });
  const [leftoverIn, setLeftoverIn] = useState(false);
  const [trayBack, setTrayBack] = useState(false);
  const [tries, setTries] = useState(0);

  /* 0 줄 서기 */
  const joinLine = () => {
    if (s !== 0 || joined) return;
    setJoined(true);
    playSfx("ding");
    flow.next(1300);
  };
  const tapFriend = () => {
    if (s !== 0 || joined) return;
    playSfx("boing");
    setFriendTap((n) => n + 1);
    speak("안녕! 여기는 친구 자리야. 줄 맨 뒤 빈자리를 찾아볼까?", "ko-KR", {}, "classmate");
  };

  /* 1 수저 챙기기 */
  const dropUtensil = (u: Ut, p: SvgDragInfo) => {
    if (s !== 1 || utensils[u]) return;
    if (!inRect(p, TRAY_B_RECT, 50)) {
      flow.miss(u === "spoon" ? "숟가락은 내 식판 위에 놓아 보자." : "젓가락은 내 식판 위에 놓아 보자.");
      return;
    }
    const nu = { ...utensils, [u]: true };
    setUtensils(nu);
    playSfx("pop");
    if (nu.spoon && nu.chop) flow.next();
  };

  /* 2 양 말하기 */
  const choose = (n: number) => {
    if (s !== 2 || amount > 0) return;
    const c = CHOICES.find((x) => x.n === n);
    if (!c) return;
    setAmount(n);
    setServerLine(c.bubble);
    playSfx("pop");
    speak(c.say, "ko-KR", {}, "nabi");
    flow.next(2800);
  };

  /* 3 자리까지 들고 가기 */
  const base = useRef(START);
  const last = useRef({ x: 0, y: 0, t: 0 });
  const lastWob = useRef(0);
  const toldSlow = useRef(false);
  const carry = useSvgDrag(svg, {
    disabled: s !== 3 || seated,
    tap: "pick",
    onStart: ({ x, y }) => {
      base.current = trayPos;
      last.current = { x, y, t: performance.now() };
      playSfx("tick");
    },
    onMove: ({ x, y, dx, dy }) => {
      if (s !== 3 || seated) return;
      setTrayPos({ x: base.current.x + dx, y: base.current.y + dy });
      const now = performance.now();
      const l = last.current;
      const v = Math.hypot(x - l.x, y - l.y) / Math.max(1, now - l.t);
      last.current = { x, y, t: now };
      // 손을 세게 움직이면 국이 출렁(보기만, 절대 안 쏟아짐)
      if (v > 0.75 && now - lastWob.current > 400) {
        lastWob.current = now;
        setWobble((w) => w + 1);
        if (!toldSlow.current) {
          toldSlow.current = true;
          speak("천천히, 천천히~ 국이 출렁출렁해.");
        }
      }
    },
    onEnd: (p) => {
      if (s !== 3 || seated) return;
      if (inRect(p, SEAT, 55)) {
        setSeated(true);
        playSfx("drum");
        flow.next();
      }
      // 자리까지 안 갔으면 놓은 곳에 그대로(조금씩 나눠 들고 가도 된다)
    },
  });

  /* 4 골고루 냠냠 */
  const eat = (d: Dish) => {
    if (s !== 4) return;
    const nb = { ...bites, [d]: Math.min(3, bites[d] + 1) };
    setBites(nb);
    playSfx("nom");
    const [x, y] = dishAbs(d);
    setNom((n) => ({ k: (n?.k ?? 0) + 1, x, y }));
    if (d === "veg" && bites.veg === 0) {
      playSfx("sparkle");
      speak(vegCheer(menu));
    }
    const before = bites.rice > 0 && bites.soup > 0 && bites.side > 0;
    if (!before && nb.rice > 0 && nb.soup > 0 && nb.side > 0) flow.next(1500);
  };

  /* 5 수저 반납 */
  const returnUtensil = (u: Ut, p: SvgDragInfo) => {
    if (s !== 5 || returned[u]) return;
    const z = zoneAt(p, { spoon: SPOON_BIN, food: FOOD_BIN, rack: RACK });
    if (z !== "spoon") {
      if (z !== null) setTries((n) => n + 1);
      flow.miss("숟가락, 젓가락은 수저통에 쏙 넣어 볼까?");
      return;
    }
    const nr = { ...returned, [u]: true };
    setReturned(nr);
    playSfx("pop");
    if (nr.spoon && nr.chop) flow.next();
  };

  /* 6 남은 음식 → 식판 */
  const dropLeftover = (p: SvgDragInfo) => {
    if (s !== 6 || leftoverIn) return;
    const z = zoneAt(p, { spoon: SPOON_BIN, food: FOOD_BIN, rack: RACK });
    if (z !== "food") {
      if (z !== null) setTries((n) => n + 1);
      flow.miss("남은 음식은 남은 음식 통에 넣어 볼까?");
      return;
    }
    setLeftoverIn(true);
    playSfx("splash");
  };
  const dropTray = (p: SvgDragInfo) => {
    if (s !== 6 || trayBack) return;
    const z = zoneAt(p, { spoon: SPOON_BIN, food: FOOD_BIN, rack: RACK }, 45);
    if (!leftoverIn) {
      setTries((n) => n + 1);
      flow.miss("남은 음식을 먼저 남은 음식 통에 넣어 볼까?");
      return;
    }
    if (z !== "rack") {
      if (z !== null) setTries((n) => n + 1);
      flow.miss("식판은 아래 식판 놓는 곳에 두자!");
      return;
    }
    setTrayBack(true);
    playSfx("drum");
    flow.next();
  };

  const help = () => {
    if (s === 0) joinLine();
    else if (s === 1) {
      setUtensils({ spoon: true, chop: true });
      flow.next();
    } else if (s === 2) choose(2);
    else if (s === 3) {
      setSeated(true);
      flow.next();
    } else if (s === 4) {
      setBites((b) => ({ ...b, rice: Math.max(1, b.rice), soup: Math.max(1, b.soup), side: Math.max(1, b.side) }));
      playSfx("nom");
      flow.next();
    } else if (s === 5) {
      setReturned({ spoon: true, chop: true });
      flow.next();
    } else if (s === 6) {
      setLeftoverIn(true);
      setTrayBack(true);
      flow.next();
    }
  };

  /* 도움 손가락 */
  let hint: { from: Pt; to?: Pt } | null = null;
  const trayBC = rc(TRAY_B_RECT);
  if (s === 0 && !joined) hint = { from: SPOT };
  else if (s === 1) {
    const u = (["spoon", "chop"] as Ut[]).find((k) => !utensils[k]);
    if (u) hint = { from: UT_CARD[u], to: trayBC };
  } else if (s === 3 && !seated) hint = { from: [trayPos.x + (TW * CARRY_S) / 2, trayPos.y + (TH * CARRY_S) / 2], to: rc(SEAT) };
  else if (s === 4) {
    const d = (["rice", "soup", "side"] as Dish[]).find((k) => bites[k] === 0);
    if (d) hint = { from: dishAbs(d) };
  } else if (s === 5) {
    const u = (["spoon", "chop"] as Ut[]).find((k) => !returned[k]);
    if (u) hint = { from: utAbs(u), to: rc(SPOON_BIN) };
  } else if (s === 6 && !trayBack) hint = leftoverIn ? { from: [150, 150], to: rc(RACK) } : { from: LEFTOVER_AT, to: rc(FOOD_BIN) };
  const progress = `${s}-${friendTap}-${utensils.spoon}${utensils.chop}-${bites.rice}${bites.soup}${bites.side}-${returned.spoon}${returned.chop}-${leftoverIn}-${tries}`;

  const viewD = s >= 4;
  const trayUtensils: Record<Ut, boolean> = s >= 5 ? { spoon: false, chop: false } : utensils;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-yellow-50 to-pink-100">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="급식실">
        {/* 급식실 벽·바닥 */}
        <rect x={0} y={0} width={400} height={470} fill="#FFF9DB" />
        <rect x={0} y={150} width={400} height={320} fill="#FFF0F6" />
        {Array.from({ length: 5 }, (_, i) => (
          <line key={`h${i}`} x1={0} x2={400} y1={190 + i * 60} y2={190 + i * 60} stroke="#FFDEEB" strokeWidth={2} />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <line key={`v${i}`} x1={i * 80} x2={i * 80} y1={150} y2={470} stroke="#FFDEEB" strokeWidth={2} />
        ))}

        {/* 0~2 배식대 */}
        {s <= 2 && <ServingCounter line={s === 2 ? serverLine : null} menu={menu} />}

        {/* 0 줄 서기 */}
        {s === 0 && (
          <>
            {CLASSMATES.map((c) => (
              <Kid key={c.emoji} x={c.x} y={SPOT[1]} emoji={c.emoji} color={c.color} onTap={tapFriend} label="친구" />
            ))}
            {!joined ? (
              <g onClick={joinLine} role="button" aria-label="줄 맨 뒤 빈자리" style={{ cursor: "pointer" }}>
                <rect x={SPOT[0] - 50} y={SPOT[1] - 60} width={100} height={160} fill="transparent" />
                <motion.g animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.4, repeat: Infinity }}>
                  <circle cx={SPOT[0]} cy={SPOT[1]} r={34} fill="#fff" stroke="#FAB005" strokeWidth={4} strokeDasharray="8 6" />
                  <ellipse cx={SPOT[0] - 12} cy={SPOT[1] + 70} rx={10} ry={16} fill="#FFE066" />
                  <ellipse cx={SPOT[0] + 12} cy={SPOT[1] + 70} rx={10} ry={16} fill="#FFE066" />
                </motion.g>
                <text x={SPOT[0]} y={SPOT[1] - 44} textAnchor="middle" fontSize={18} fill="#E67700" fontFamily="var(--font-display)">
                  여기!
                </text>
              </g>
            ) : (
              <g transform={`translate(${SPOT[0]} 0)`}>
                <motion.g initial={{ y: -40, scale: 0.5 }} animate={{ y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 12 }}>
                  <Kid x={0} y={SPOT[1]} emoji={me} color="#D0BFFF" label="나" />
                </motion.g>
              </g>
            )}
          </>
        )}

        {/* 1·2 식판 받기 */}
        {(s === 1 || s === 2) && (
          <>
            <g transform={`translate(${TRAY_B[0]} ${TRAY_B[1]})`}>
              <Tray menu={menu} amount={amount} bites={bites} utensils={trayUtensils} />
            </g>
            {s === 1 && (
              <>
                <rect x={100} y={384} width={200} height={80} rx={20} fill="#E9ECEF" stroke="#ADB5BD" strokeWidth={3} />
                <text x={200} y={402} textAnchor="middle" fontSize={14} fill="#495057" fontFamily="var(--font-display)">
                  수저통
                </text>
                {(["spoon", "chop"] as Ut[]).map((u) =>
                  utensils[u] ? null : (
                    <SvgDraggable key={u} svg={svg} x={UT_CARD[u][0]} y={UT_CARD[u][1]} label={u === "spoon" ? "숟가락" : "젓가락"} onDrop={(p) => dropUtensil(u, p)}>
                      <rect x={-38} y={-32} width={76} height={64} rx={18} fill="#fff" stroke="#CED4DA" strokeWidth={3} />
                      <text textAnchor="middle" dominantBaseline="central" fontSize={44}>
                        {u === "spoon" ? "🥄" : "🥢"}
                      </text>
                    </SvgDraggable>
                  ),
                )}
              </>
            )}
          </>
        )}

        {/* 3 자리까지 들고 가기 */}
        {s === 3 && (
          <>
            <path d={`M ${START.x + 58} ${START.y + 20} C 160 300, 260 320, ${rc(SEAT)[0]} ${rc(SEAT)[1] + 40}`} fill="none" stroke="#FFC9C9" strokeWidth={6} strokeDasharray="2 14" strokeLinecap="round" />
            <rect x={225} y={120} width={170} height={150} rx={18} fill="#FFE8CC" stroke="#F4B183" strokeWidth={4} />
            {!seated && (
              <motion.rect x={SEAT[0]} y={SEAT[1]} width={SEAT[2]} height={SEAT[3]} rx={14} fill="#FFF9DB" stroke="#FAB005" strokeWidth={3} strokeDasharray="8 6" animate={{ opacity: [0.6, 1, 0.6] }} transition={{ duration: 1.4, repeat: Infinity }} />
            )}
            <text x={rc(SEAT)[0]} y={SEAT[1] - 6} textAnchor="middle" fontSize={16} fill="#D9480F" fontFamily="var(--font-display)">
              {me} 내 자리
            </text>
            <Kid x={265} y={312} emoji="🐰" color="#FCC2D7" label="친구" small />
            <Kid x={350} y={312} emoji="🐻" color="#FFD8A8" label="친구" small />
            {seated ? (
              <g transform={`translate(${rc(SEAT)[0] - (TW * CARRY_S) / 2} ${rc(SEAT)[1] - (TH * CARRY_S) / 2}) scale(${CARRY_S})`}>
                <Tray menu={menu} amount={amount} bites={bites} utensils={utensils} />
              </g>
            ) : (
              <g transform={`translate(${trayPos.x} ${trayPos.y})`} {...carry} role="button" aria-label="식판 들고 가기">
                <g transform={`scale(${CARRY_S})`}>
                  <Tray menu={menu} amount={amount} bites={bites} utensils={utensils} wobble={wobble} hands />
                </g>
                <rect x={-24} y={-24} width={TW * CARRY_S + 48} height={TH * CARRY_S + 48} fill="transparent" />
              </g>
            )}
          </>
        )}

        {/* 4~6 내 자리 */}
        {viewD && (
          <>
            {s === 4 && (
              <g transform="translate(212 92)">
                <rect x={-112} y={-15} width={224} height={30} rx={15} fill="#fff" stroke="#69DB7C" strokeWidth={3} />
                <text y={6} textAnchor="middle" fontSize={15} fill="#2B8A3E" fontFamily="var(--font-display)">
                  🌟 한 입 도전(안 해도 돼요)
                </text>
              </g>
            )}
            {s >= 5 && <ReturnStation returned={returned} leftoverIn={leftoverIn} trayBack={trayBack} />}

            {!trayBack &&
              (s === 6 ? (
                <SvgDraggable svg={svg} x={0} y={0} label="식판" onDrop={dropTray}>
                  <g transform={`translate(${TRAY_D[0]} ${TRAY_D[1]})`}>
                    <Tray menu={menu} amount={amount} bites={bites} utensils={trayUtensils} empty />
                  </g>
                </SvgDraggable>
              ) : (
                <g transform={`translate(${TRAY_D[0]} ${TRAY_D[1]})`}>
                  <Tray menu={menu} amount={amount} bites={bites} utensils={trayUtensils} onDish={s === 4 ? eat : undefined} />
                </g>
              ))}

            {s === 5 &&
              (["spoon", "chop"] as Ut[]).map((u) =>
                returned[u] ? null : (
                  <SvgDraggable key={u} svg={svg} x={utAbs(u)[0]} y={utAbs(u)[1]} label={u === "spoon" ? "숟가락" : "젓가락"} onDrop={(p) => returnUtensil(u, p)}>
                    <rect x={-50} y={-32} width={100} height={64} fill="transparent" />
                    <text textAnchor="middle" dominantBaseline="central" fontSize={44}>
                      {u === "spoon" ? "🥄" : "🥢"}
                    </text>
                  </SvgDraggable>
                ),
              )}

            {s === 6 && !leftoverIn && (
              <SvgDraggable svg={svg} x={LEFTOVER_AT[0]} y={LEFTOVER_AT[1]} label="남은 음식" onDrop={dropLeftover}>
                <rect x={-50} y={-40} width={100} height={80} rx={20} fill="#FFF4E6" stroke="#FFC078" strokeWidth={3} />
                <text y={-6} textAnchor="middle" dominantBaseline="central" fontSize={44}>
                  {bites.veg > 0 ? "🍚" : menu.veg.emoji}
                </text>
                <text y={30} textAnchor="middle" fontSize={14} fill="#D9480F" fontFamily="var(--font-display)">
                  남은 음식
                </text>
              </SvgDraggable>
            )}

            {nom && s === 4 && (
              <g transform={`translate(${nom.x} ${nom.y - 20})`}>
                <motion.text key={nom.k} initial={{ y: 0, opacity: 1, scale: 0.6 }} animate={{ y: -40, opacity: 0, scale: 1.2 }} transition={{ duration: 0.9 }} textAnchor="middle" fontSize={26} fill="#E8590C" fontFamily="var(--font-display)">
                  냠!
                </motion.text>
              </g>
            )}
          </>
        )}

        {s === 1 && <TargetGlow rect={TRAY_B_RECT} />}
        {s === 3 && !seated && <TargetGlow rect={SEAT} />}
        {s === 5 && <TargetGlow rect={SPOON_BIN} />}
        {s === 6 && <TargetGlow rect={leftoverIn ? RACK : FOOD_BIN} />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={progress} delay={5} />}
      </svg>

      {/* 2 양 말하기 */}
      {s === 2 && (
        <div className="absolute inset-x-3 bottom-2 z-30">
          <div className="relative grid grid-cols-3 gap-2">
            {CHOICES.map((c) => (
              <button
                key={c.n}
                type="button"
                disabled={amount > 0}
                onClick={() => choose(c.n)}
                className={`chunky font-display flex min-h-16 flex-col items-center justify-center rounded-3xl px-1 py-2 text-xl leading-tight text-slate-700 [--chunky:#cbd5e1] ${amount === c.n ? "bg-amber-100" : "bg-white"} ${amount > 0 && amount !== c.n ? "opacity-60" : ""}`}
              >
                <span className="text-3xl" aria-hidden>
                  {c.emoji}
                </span>
                {c.label}
              </button>
            ))}
            {amount === 0 && <HintHand from={[50, 45]} delay={5} resetKey={s} />}
          </div>
        </div>
      )}
      {s === 4 && <PetFace className="absolute right-3 bottom-1 z-20" size={96} mood="happy" />}
    </LifeShell>
  );
}

/* ---------------- 끌기 손잡이(받아들여지지 않으면 통 돌아감) ---------------- */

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
    tap: onTap ? undefined : "pick",
    onStart: () => {
      setActive(true);
      playSfx("tick");
    },
    onMove: ({ dx, dy }) => setOff({ x: dx, y: dy }),
    onCancel: () => {
      setActive(false);
      setOff({ x: 0, y: 0 });
    },
    onEnd: (p) => {
      setActive(false);
      setOff({ x: 0, y: 0 });
      if (Math.hypot(p.dx, p.dy) < 10) onTap?.();
      else onDrop(p);
    },
  });
  return (
    <g transform={`translate(${x} ${y})`} role="button" aria-label={label} {...drag}>
      <motion.g animate={{ x: off.x, y: off.y, scale: active ? 1.06 : 1 }} transition={active ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 18 }}>
        {children}
      </motion.g>
    </g>
  );
}

/* ---------------- 그림 ---------------- */

function Kid({ x, y, emoji, color, label, onTap, small = false }: { x: number; y: number; emoji: string; color: string; label: string; onTap?: () => void; small?: boolean }) {
  const k = small ? 0.7 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} onClick={onTap} role={onTap ? "button" : undefined} aria-label={label} style={onTap ? { cursor: "pointer" } : undefined}>
      <rect x={-26} y={22} width={52} height={64} rx={22} fill={color} />
      <circle r={32} fill="#fff" stroke={color} strokeWidth={5} />
      <text textAnchor="middle" dominantBaseline="central" fontSize={44}>
        {emoji}
      </text>
    </g>
  );
}

/** 배식대와 나비 언니(조리사님) */
function ServingCounter({ line, menu }: { line: string | null; menu: Menu }) {
  return (
    <g>
      {/* 나비 언니 */}
      <g transform="translate(62 62)">
        {/* 고양이 귀 */}
        <polygon points="-24,-8 -20,-34 -4,-22" fill="#FFC9A8" stroke="#F08C5A" strokeWidth={3} strokeLinejoin="round" />
        <polygon points="24,-8 20,-34 4,-22" fill="#FFC9A8" stroke="#F08C5A" strokeWidth={3} strokeLinejoin="round" />
        <circle r={26} fill="#FFD8C2" stroke="#F08C5A" strokeWidth={3} />
        <ellipse cx={0} cy={-26} rx={22} ry={11} fill="#fff" stroke="#DEE2E6" strokeWidth={2} />
        <rect x={-18} y={-26} width={36} height={10} rx={3} fill="#fff" stroke="#DEE2E6" strokeWidth={2} />
        <circle cx={-9} cy={-1} r={3.5} fill="#495057" />
        <circle cx={9} cy={-1} r={3.5} fill="#495057" />
        <path d="M-6 8 Q -3 12, 0 8 Q 3 12, 6 8" fill="none" stroke="#495057" strokeWidth={2.2} strokeLinecap="round" />
        <path d="M-12 6 L-26 3 M-12 9 L-26 10 M12 6 L26 3 M12 9 L26 10" stroke="#C9A08A" strokeWidth={1.5} strokeLinecap="round" />
        <circle cx={-16} cy={8} r={4} fill="#FFC9C9" />
        <circle cx={16} cy={8} r={4} fill="#FFC9C9" />
        <text x={14} y={-30} textAnchor="middle" dominantBaseline="central" fontSize={20}>
          🦋
        </text>
      </g>
      {/* 배식대 */}
      <rect x={0} y={96} width={400} height={50} fill="#DEE2E6" />
      <rect x={0} y={92} width={400} height={8} fill="#ADB5BD" />
      {["🍚", "🍲", menu.side.emoji, menu.veg.emoji].map((e, i) => (
        <g key={e} transform={`translate(${160 + i * 60} 121)`}>
          <rect x={-26} y={-18} width={52} height={36} rx={8} fill="#F8F9FA" stroke="#ADB5BD" strokeWidth={2} />
          <text textAnchor="middle" dominantBaseline="central" fontSize={26}>
            {e}
          </text>
        </g>
      ))}
      <rect x={22} y={108} width={82} height={26} rx={13} fill="#fff" stroke="#FCC2D7" strokeWidth={2} />
      <text x={63} y={126} textAnchor="middle" fontSize={15} fill="#C2255C" fontFamily="var(--font-display)">
        나비 언니
      </text>
      {/* 오늘의 식단표: 누르면 메뉴를 읽어 준다 */}
      {!line && (
        <g
          transform="translate(262 8)"
          onClick={() => {
            playSfx("pop");
            speak(menuLine(menu));
          }}
          role="button"
          aria-label={`오늘의 식단표: ${menuLine(menu)}`}
          style={{ cursor: "pointer" }}
        >
          <rect width={130} height={78} rx={12} fill="#fff" stroke="#FFC078" strokeWidth={3} />
          <text x={65} y={20} textAnchor="middle" fontSize={14} fill="#D9480F" fontFamily="var(--font-display)">
            📋 오늘의 급식 🔊
          </text>
          {["🍚", "🍲", menu.side.emoji, menu.veg.emoji].map((e, i) => (
            <text key={i} x={18 + i * 31} y={52} textAnchor="middle" dominantBaseline="central" fontSize={24}>
              {e}
            </text>
          ))}
        </g>
      )}
      {line && (
        <motion.g initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ originX: "110px", originY: "50px" }}>
          <rect x={104} y={22} width={286} height={46} rx={18} fill="#fff" stroke="#FCC2D7" strokeWidth={3} />
          <polygon points="104,44 92,52 108,54" fill="#fff" stroke="#FCC2D7" strokeWidth={2} />
          <text x={247} y={51} textAnchor="middle" fontSize={18} fill="#495057" fontFamily="var(--font-display)">
            {line}
          </text>
        </motion.g>
      )}
    </g>
  );
}

/** 식판(위에서 본 모습, 식판 기준 좌표 0~260 × 0~220) */
function Tray({
  menu,
  amount,
  bites,
  utensils,
  wobble = 0,
  hands = false,
  empty = false,
  onDish,
}: {
  menu: Menu;
  amount: number;
  bites: Record<Dish, number>;
  utensils: Record<Ut, boolean>;
  wobble?: number;
  hands?: boolean;
  empty?: boolean;
  onDish?: (d: Dish) => void;
}) {
  const size = (d: Dish) => (empty ? 0 : AMT[amount] * Math.max(0.35, 1 - bites[d] * 0.22));
  return (
    <g>
      {hands && (
        <>
          <circle cx={-6} cy={110} r={22} fill="#FFD8A8" stroke="#F4B183" strokeWidth={4} />
          <circle cx={TW + 6} cy={110} r={22} fill="#FFD8A8" stroke="#F4B183" strokeWidth={4} />
        </>
      )}
      <rect x={0} y={0} width={TW} height={TH} rx={22} fill="#E3ECF5" stroke="#A5B4C3" strokeWidth={4} />
      {(Object.keys(COMP) as Dish[]).map((d) => {
        const [x, y, w, h] = COMP[d];
        return <rect key={d} x={x} y={y} width={w} height={h} rx={14} fill="#CFDCE8" />;
      })}
      <rect x={10} y={170} width={240} height={42} rx={14} fill="#CFDCE8" />

      {/* 음식 */}
      {amount > 0 &&
        (["side", "veg", "rice"] as const).map((d) => {
          const [cx, cy] = rc(COMP[d]);
          const k = size(d);
          return (
            <g key={d} transform={`translate(${cx} ${cy})`}>
              <motion.g initial={{ scale: 0 }} animate={{ scale: k }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>
                <text textAnchor="middle" dominantBaseline="central" fontSize={d === "rice" ? 50 : 44}>
                  {foodEmoji(menu, d)}
                </text>
              </motion.g>
            </g>
          );
        })}
      {/* 국 */}
      {(() => {
        const [cx, cy] = rc(COMP.soup);
        const k = size("soup");
        return (
          <g transform={`translate(${cx} ${cy})`}>
            <circle r={36} fill="#fff" stroke="#DEE2E6" strokeWidth={3} />
            {amount > 0 && k > 0 && (
              <motion.g key={wobble} animate={wobble ? { x: [0, -6, 6, -4, 0] } : { x: 0 }} transition={{ duration: 0.6 }}>
                <motion.g initial={{ scale: 0 }} animate={{ scale: k }}>
                  <circle r={28} fill={menu.soup.broth} />
                  <rect x={-12} y={-8} width={9} height={9} rx={2} fill={menu.soup.bits[0]} />
                  <rect x={4} y={2} width={9} height={9} rx={2} fill={menu.soup.bits[0]} />
                  <circle cx={8} cy={-12} r={4} fill={menu.soup.bits[1]} />
                </motion.g>
              </motion.g>
            )}
          </g>
        );
      })()}
      {/* 수저 */}
      {(["spoon", "chop"] as Ut[]).map((u) =>
        utensils[u] ? (
          <motion.text key={u} initial={{ scale: 0 }} animate={{ scale: 1 }} x={UT_LOCAL[u][0]} y={UT_LOCAL[u][1]} textAnchor="middle" dominantBaseline="central" fontSize={40}>
            {u === "spoon" ? "🥄" : "🥢"}
          </motion.text>
        ) : null,
      )}
      {/* 먹기: 반찬 톡 */}
      {onDish &&
        (Object.keys(COMP) as Dish[]).map((d) => {
          const [x, y, w, h] = COMP[d];
          return (
            <g key={d}>
              {bites[d] > 0 && (
                <text x={x + w - 14} y={y + 16} textAnchor="middle" dominantBaseline="central" fontSize={16}>
                  ✅
                </text>
              )}
              {d === "veg" && bites.veg === 0 && <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} rx={12} fill="none" stroke="#69DB7C" strokeWidth={3} strokeDasharray="6 5" />}
              <rect x={x} y={y} width={w} height={h} rx={14} fill="transparent" onClick={() => onDish(d)} role="button" aria-label={`${dishName(menu, d)} 먹기`} style={{ cursor: "pointer" }} />
            </g>
          );
        })}
    </g>
  );
}

/** 정리하는 곳: 수저통 · 남은 음식 통 · 식판 놓는 곳 */
function ReturnStation({ returned, leftoverIn, trayBack }: { returned: Record<Ut, boolean>; leftoverIn: boolean; trayBack: boolean }) {
  const [sx, sy, sw, sh] = SPOON_BIN;
  const [fx, fy, fw, fh] = FOOD_BIN;
  const [rx, ry, rw, rh] = RACK;
  return (
    <g>
      {/* 수저통 */}
      {(["spoon", "chop"] as Ut[]).map((u, i) =>
        returned[u] ? (
          <g key={u} transform={`translate(${sx + 30 + i * 30} ${sy + 6})`}>
            <motion.text initial={{ y: -30 }} animate={{ y: 0 }} textAnchor="middle" dominantBaseline="central" fontSize={34}>
              {u === "spoon" ? "🥄" : "🥢"}
            </motion.text>
          </g>
        ) : null,
      )}
      <rect x={sx} y={sy + 18} width={sw} height={sh - 18} rx={16} fill="#D0EBFF" stroke="#74C0FC" strokeWidth={4} />
      <text x={sx + sw / 2} y={sy + 72} textAnchor="middle" fontSize={17} fill="#1971C2" fontFamily="var(--font-display)">
        수저통
      </text>

      {/* 남은 음식 통 */}
      <rect x={fx} y={fy + 10} width={fw} height={fh - 10} rx={16} fill="#D3F9D8" stroke="#69DB7C" strokeWidth={4} />
      <rect x={fx - 4} y={fy + 4} width={fw + 8} height={14} rx={7} fill="#8CE99A" />
      {leftoverIn && <motion.ellipse initial={{ scale: 0 }} animate={{ scale: 1 }} cx={fx + fw / 2} cy={fy + 30} rx={34} ry={10} fill="#E9C46A" />}
      <text x={fx + fw / 2} y={fy + 58} textAnchor="middle" fontSize={15} fill="#2B8A3E" fontFamily="var(--font-display)">
        남은 음식 통
      </text>

      {/* 식판 놓는 곳 */}
      <rect x={rx} y={ry} width={rw} height={rh} rx={16} fill="#F1F3F5" stroke="#ADB5BD" strokeWidth={4} strokeDasharray={trayBack ? undefined : "10 6"} />
      {[0, 1].map((i) => (
        <rect key={i} x={rx + 60} y={ry + 40 - i * 7} width={130} height={40} rx={10} fill="#E3ECF5" stroke="#A5B4C3" strokeWidth={2} />
      ))}
      {trayBack && (
        <g transform={`translate(${rx + 60} ${ry + 19})`}>
          <motion.rect initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} width={130} height={40} rx={10} fill="#E3ECF5" stroke="#74C0FC" strokeWidth={3} />
        </g>
      )}
      <text x={rx + rw / 2} y={ry + 22} textAnchor="middle" fontSize={16} fill="#495057" fontFamily="var(--font-display)">
        식판 놓는 곳
      </text>
    </g>
  );
}
