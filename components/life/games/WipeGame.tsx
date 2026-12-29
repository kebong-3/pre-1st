"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell from "../LifeShell";
import { SvgHint, SwipeArea, TargetGlow, inRect, useSvgDrag } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { Bob, Bubble, DragItem, Face, MyPet, Pad, Pop, Shine, T, origin, useBodyGame, useSoftSfx, useSvgSwipe, type Box } from "./body/parts";

const game = LIFE_BY_ID.get("wipe")!;

/** 휴지 한 칸 길이(장면 단위) */
const SHEET = 46;
/** 이보다 많이 당기면 와르르(미라) */
const TOO_MANY = 6.3;
const WIPE_FROM = 352;
const WIPE_LEN = 235;
const BOWL: Box = [120, 235, 160, 100];
const CREAM_Y = [152, 176, 200, 224, 248, 272, 292];

/**
 * 스스로 닦기 연습: 풍선 두 개와 초코 크림(몸은 그리지 않는다).
 * 0 휴지 당기기 → 1 두 번 접기 → 2 앞에서 뒤로 쓱 → 3 접어서 한 번 더 → 4 휴지 보고 안 묻을 때까지 → 5 변기에 넣고 물 내리기
 */
export default function WipeGame({ onAgain }: { onAgain: () => void }) {
  const { flow, s, win, isWon, later, say } = useBodyGame(game);
  const svg = useRef<SVGSVGElement>(null);
  const soft = useSoftSfx(130);

  /* 0 당기기 */
  const [len, setLen] = useState(0);
  const base = useRef(0);
  const lenRef = useRef(0);
  const [mummy, setMummy] = useState(false);
  /* 1·3 접기 */
  const [folds, setFolds] = useState(0);
  const [foldT, setFoldT] = useState(0);
  /* 2~4 닦기 */
  const [rubT, setRubT] = useState(0);
  const [cream, setCream] = useState(1);
  const [smear, setSmear] = useState(0);
  const [sub, setSub] = useState<"fold" | "wipe" | "look" | "again" | "clean">("fold");
  const [peek, setPeek] = useState(0);
  /* 5 물 내리기 */
  const [inBowl, setInBowl] = useState(false);
  const [flushed, setFlushed] = useState(false);

  const setPaper = (n: number) => {
    if (Math.floor(n) !== Math.floor(lenRef.current)) playSfx("peel");
    lenRef.current = n;
    setLen(n);
  };
  const tear = (n: number) => {
    setPaper(n);
    playSfx("peel");
    win();
  };
  const pull = useSvgDrag(svg, {
    disabled: s !== 0 || mummy,
    tap: () => {
      if (isWon() || mummy) return null;
      const n = Math.floor(lenRef.current + 0.01) + 1;
      if (n >= 3) tear(3);
      else {
        setPaper(n);
        base.current = n;
      }
      return null;
    },
    onStart: () => {
      base.current = lenRef.current;
    },
    onMove: ({ dy }) => {
      if (s !== 0 || isWon() || mummy) return;
      const n = Math.max(0, base.current + dy / SHEET);
      setPaper(n);
      if (n < TOO_MANY) return;
      // 너무 많이: 휴지가 와르르 풀려 내 펫이 미라가 된다
      setMummy(true);
      playSfx("boing");
      say("우르르! 휴지 미라가 됐네요. 서너 칸이면 충분해요!", "somi");
      later(() => {
        setPaper(0);
        base.current = 0;
        setMummy(false);
      }, 2600);
    },
    onEnd: () => {
      if (s !== 0 || isWon() || mummy) return;
      if (lenRef.current >= 2.6) tear(Math.max(3, Math.min(4, Math.round(lenRef.current))));
    },
  });

  const folding = s === 1 || (s === 3 && sub === "fold");
  const foldSwipe = useSvgSwipe(svg, {
    dir: "up",
    length: 90,
    disabled: !folding || (s === 1 && folds >= 2),
    tapAt: [[60, 90, 280, 330]],
    onProgress: setFoldT,
    onDone: () => {
      if (isWon()) return;
      playSfx("page");
      setFolds(folds + 1);
      setFoldT(0);
      if (s === 1) {
        if (folds + 1 >= 2) win();
      } else setSub("wipe");
    },
  });

  const wiping = s === 2 || (s === 3 && sub === "wipe") || (s === 4 && sub === "again");
  const wiped = (next: number) => {
    setCream(next);
    setRubT(0);
    playSfx("wipe");
  };
  const wipeSwipe = useSvgSwipe(svg, {
    dir: "up",
    length: WIPE_LEN * 0.8,
    disabled: !wiping,
    tapAt: [[80, 110, 240, 300]],
    onProgress: (t) => {
      if (isWon()) return;
      if (t > rubT) soft("wipe");
      setRubT(t);
    },
    onDone: () => {
      if (isWon()) return;
      if (s === 2) {
        setRubT(1);
        win();
        later(() => wiped(0.45), 1500);
      } else if (s === 3) {
        setRubT(1);
        win();
        later(() => {
          wiped(0.14);
          setSub("look");
        }, 1500);
      } else if (s === 4) {
        wiped(0);
        setSub("clean");
      }
    },
    onWrong: () => {
      setSmear((n) => n + 1);
      later(() => setSmear(0), 2600);
      flow.miss("앗, 풍선 코에 크림이 묻었어요! 앞에서 뒤로, 위로 밀어 볼까요?");
    },
  });

  const look = (dirty: boolean) => {
    if (s !== 4 || isWon()) return;
    if (sub === "look") {
      if (dirty) {
        playSfx("ding");
        say("맞아요, 콩알만큼 묻었어요. 한 번 더 쓱!", "somi");
        setSub("again");
      } else {
        setPeek((n) => n + 1);
        flow.miss("돋보기로 볼까요? 콩알만 한 크림이 숨어 있어요.");
      }
    } else if (sub === "clean") {
      if (dirty) {
        setPeek((n) => n + 1);
        flow.miss("다시 볼까요? 새하얗고 깨끗해요!");
      } else {
        playSfx("sparkle");
        win();
      }
    }
  };

  const flush = () => {
    if (s !== 5 || !inBowl || flushed) return;
    setFlushed(true);
    playSfx("flush");
    later(() => win(1500), 1300);
  };

  const help = () => {
    if (s === 0) {
      setMummy(false);
      tear(3);
    } else if (s === 1) {
      setFolds(2);
      win();
    } else if (s === 2) {
      wiped(0.45);
      win();
    } else if (s === 3) {
      wiped(0.14);
      win();
      later(() => setSub("look"), 1500);
    } else if (s === 4) {
      wiped(0);
      setSub("clean");
      win();
    } else if (s === 5) {
      setInBowl(true);
      setFlushed(true);
      playSfx("flush");
      win(1500);
    }
  };

  let hint: { from: [number, number]; to?: [number, number] } | null = null;
  if (s === 0 && !mummy) hint = { from: [200, 165 + len * SHEET], to: [200, 175 + (len + 3.4) * SHEET] };
  else if (folding) hint = { from: [200, 330], to: [200, 210] };
  else if (wiping) hint = { from: [200, WIPE_FROM], to: [200, 140] };
  else if (s === 4) hint = { from: [sub === "look" ? 110 : 290, 420] };
  else if (s === 5) hint = inBowl ? { from: [200, 142] } : { from: [325, 380], to: [200, 280] };

  const balloonStage = s === 2 || (s === 3 && sub !== "fold") || (s === 4 && sub === "again");
  const paperY = WIPE_FROM - rubT * WIPE_LEN;
  const after = s === 2 ? 0.45 : s === 3 ? 0.14 : 0;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-pink-50 to-sky-100">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="풍선으로 닦기 연습">
        <rect x={0} y={0} width={400} height={400} fill="#F3FBFF" />
        {Array.from({ length: 6 }, (_, i) => (
          <line key={i} x1={0} x2={400} y1={i * 68} y2={i * 68} stroke="#DCEFFA" strokeWidth={3} />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <line key={i} x1={i * 80} x2={i * 80} y1={0} y2={400} stroke="#DCEFFA" strokeWidth={3} />
        ))}
        <rect x={0} y={400} width={400} height={70} fill="#CDE7D8" />
        <rect x={0} y={400} width={400} height={7} fill="#A9D3BC" />

        {s === 0 && (
          <g>
            <rect x={96} y={40} width={208} height={30} rx={14} fill="#ADB5BD" />
            <path d="M108 60V112M292 60V112" stroke="#868E96" strokeWidth={10} strokeLinecap="round" />
            {/* 늘어진 휴지 */}
            {Array.from({ length: Math.ceil(len) }, (_, i) => {
              const h = Math.min(1, len - i) * SHEET;
              const y = 138 + (len - i - Math.min(1, len - i)) * SHEET;
              return (
                <g key={i}>
                  <rect x={145} y={y} width={110} height={h + 1} fill="#fff" stroke="#DEE2E6" strokeWidth={2} />
                  {h > SHEET * 0.8 && <T x={200} y={y + 32} size={24} fill="#C5CDD6">{["하나", "둘", "셋", "넷", "다섯", "여섯", "일곱"][Math.ceil(len) - 1 - i] ?? ""}</T>}
                </g>
              );
            })}
            <g transform={`rotate(${Math.sin(len * 5) * 2} 200 112)`}>
              <rect x={136} y={72} width={128} height={80} rx={34} fill="#fff" stroke="#CED4DA" strokeWidth={3} />
              <path d={`M150 ${88 + ((len * 30) % 40)}H250`} stroke="#E9ECEF" strokeWidth={3} />
              <Face x={200} y={108} k={1.2} mood={mummy ? "wow" : len > 4.6 ? "wow" : "smile"} />
            </g>
            {len > 4.6 && !mummy && <Bubble x={266} y={96} text="어어, 그만그만!" />}
            <MyPet x={-4} y={250} size={160} mood={mummy ? "dizzy" : "curious"} />
            {mummy && (
              <motion.g initial={{ opacity: 0, scale: 1.5 }} animate={{ opacity: 1, scale: 1 }} style={origin(75, 340)}>
                {[318, 340, 364, 388].map((y, i) => (
                  <path key={y} d={`M${20 + (i % 2) * 6} ${y}q55 ${i % 2 ? 14 : -12} 110 0v15q-55 ${i % 2 ? 14 : -12} -110 0Z`} fill="#fff" stroke="#DEE2E6" strokeWidth={2} />
                ))}
                <Bubble x={92} y={304} text={"으어어~\n휴지 미라다!"} />
              </motion.g>
            )}
            {!mummy && len >= 2.6 && len <= 4.6 && <Bubble x={330} y={330} text="딱 좋아!" />}
          </g>
        )}

        {folding && <FoldPaper folds={s === 1 ? folds : 1} t={foldT} stain={s === 3} />}
        {s === 1 && <MyPet x={-6} y={278} size={165} mood={folds >= 2 ? "cheer" : "happy"} />}
        {s === 1 && folds >= 2 && <Bubble x={200} y={150} text="도톰도톰!" />}

        {balloonStage && (
          <g>
            {/* 의자 등받이에 묶은 풍선 */}
            <rect x={52} y={240} width={296} height={22} rx={11} fill="#C99A6B" />
            <rect x={62} y={240} width={18} height={165} rx={8} fill="#B5835A" />
            <rect x={320} y={240} width={18} height={165} rx={8} fill="#B5835A" />
            <Balloon x={128} color="#FFE066" edge="#F2B705" mood={smear ? "wow" : rubT > 0.1 ? "giggle" : "smile"} smear={smear > 0} />
            <Balloon x={272} color="#9BE7C4" edge="#3DBE8B" mood={smear ? "wow" : rubT > 0.1 ? "giggle" : "smile"} smear={smear > 0} />
            {CREAM_Y.map((y, i) => {
              const c = y > paperY - 6 && rubT > 0 ? after : cream;
              const r = c * (15 + (i % 3) * 5);
              return r > 0.4 ? <ellipse key={y} cx={200 + (i % 2 ? 5 : -5) * c} cy={y} rx={r} ry={r * 0.85} fill="#6B4226" /> : null;
            })}
            <g opacity={0.95}>
              <rect x={150} y={62} width={100} height={36} rx={18} fill="#fff" stroke="#74C0FC" strokeWidth={4} />
              <T x={200} y={87} size={21} fill="#1C7ED6">
                뒤 🏁
              </T>
              <rect x={150} y={418} width={100} height={36} rx={18} fill="#fff" stroke="#FFA94D" strokeWidth={4} />
              <T x={200} y={443} size={21} fill="#E8590C">
                앞 🐣
              </T>
            </g>
            {rubT < 0.05 && (
              <Bob y={-14} dur={1}>
                <path d="M200 334V312M186 324L200 306L214 324" stroke="#4DABF7" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </Bob>
            )}
            {/* 접은 휴지를 쥔 손 */}
            <g transform={`translate(200 ${paperY + 28})`}>
              <Pad4 w={78} stain={rubT > 0.9 ? cream : 0} />
              <Paw y={26} />
            </g>
            {smear > 0 && <Bubble x={128} y={160} text="에취! 내 코에 묻었어!" />}
            <MyPet x={-18} y={328} size={140} mood={smear ? "surprised" : rubT > 0.5 ? "cheer" : "happy"} />
          </g>
        )}

        {s === 4 && (sub === "look" || sub === "clean") && (
          <g>
            <motion.g key={`${sub}-${peek}`} initial={{ scale: 0.6, rotate: -6 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 240, damping: 12 }} style={origin(200, 210)}>
              <rect x={95} y={100} width={210} height={200} rx={16} fill="#fff" stroke="#CED4DA" strokeWidth={4} />
              <path d="M95 200H305" stroke="#E9ECEF" strokeWidth={3} strokeDasharray="8 8" />
              {sub === "look" ? (
                <g>
                  <ellipse cx={212} cy={236} rx={13} ry={11} fill="#6B4226" />
                  <circle cx={208} cy={234} r={2} fill="#fff" />
                  <circle cx={217} cy={234} r={2} fill="#fff" />
                </g>
              ) : (
                <>
                  <Face x={200} y={210} k={2} mood="giggle" />
                  <Shine spots={[[120, 130], [285, 150], [275, 285]]} />
                </>
              )}
              {peek > 0 && sub === "look" && <circle cx={212} cy={236} r={40} fill="rgba(116,192,252,.18)" stroke="#495057" strokeWidth={7} />}
            </motion.g>
            {sub === "look" && peek > 0 && <Bubble x={226} y={212} text="들켰다!" />}
            <MyPet x={-14} y={240} size={150} mood={sub === "look" ? "curious" : "cheer"} />
            <Choice x={110} label="묻었어요 🟤" fill="#FFE8CC" onPick={() => look(true)} />
            <Choice x={290} label="깨끗해요 ✨" fill="#D3F9D8" onPick={() => look(false)} />
          </g>
        )}

        {s === 5 && (
          <g>
            {/* 변기 */}
            <rect x={118} y={84} width={164} height={122} rx={18} fill="#fff" stroke="#CED4DA" strokeWidth={4} />
            <path d="M118 300Q124 400 160 412H240Q276 400 282 300Z" fill="#fff" stroke="#CED4DA" strokeWidth={4} />
            <ellipse cx={200} cy={285} rx={98} ry={58} fill="#fff" stroke="#CED4DA" strokeWidth={4} />
            <ellipse cx={200} cy={288} rx={72} ry={40} fill="#BDE6FB" />
            <motion.g animate={flushed ? { rotate: 720, scale: [1, 1, 0.1] } : {}} transition={{ duration: 1.5, ease: "easeIn" }} style={origin(200, 288)}>
              <path d="M150 288q25-20 50 0t50 0" stroke="#8ED1F5" strokeWidth={5} fill="none" strokeLinecap="round" />
              {inBowl && (
                <g>
                  <rect x={176} y={270} width={48} height={34} rx={6} fill="#fff" stroke="#CED4DA" strokeWidth={2} />
                  <Face x={200} y={284} k={0.8} mood={flushed ? "giggle" : "smile"} />
                </g>
              )}
            </motion.g>
            {flushed && <Bubble x={200} y={248} text="안녀어엉~ 슈웅!" />}
            {/* 물 내리는 단추 */}
            <g onClick={flush} role="button" aria-label="물 내리기" style={{ cursor: "pointer" }}>
              <rect x={145} y={92} width={110} height={104} fill="transparent" />
              <circle cx={200} cy={142} r={34} fill={inBowl && !flushed ? "#4DABF7" : "#CED4DA"} stroke="#fff" strokeWidth={6} />
              <T x={200} y={150} size={24} fill="#fff">
                물
              </T>
            </g>
            <MyPet x={-14} y={286} size={160} mood={flushed ? "cheer" : "happy"} />
            {!inBowl && (
              <DragItem
                svg={svg}
                at={[325, 385]}
                label="쓴 휴지"
                onDrop={(p) => {
                  if (inRect(p, BOWL, 40)) {
                    setInBowl(true);
                    playSfx("splash");
                    say("퐁당! 이제 파란 단추를 꾹, 물을 내려요.", "somi");
                    return true;
                  }
                  flow.miss("쓴 휴지는 변기 안에 쏙 넣어요.");
                  return false;
                }}
              >
                <Pad4 w={74} stain={0.4} />
              </DragItem>
            )}
            {!inBowl && <TargetGlow rect={BOWL} />}
            {inBowl && !flushed && (
              <Pop at={[200, 142]}>
                <circle cx={200} cy={142} r={46} fill="none" stroke="#FACC15" strokeWidth={6} strokeDasharray="12 8" pointerEvents="none" />
              </Pop>
            )}
          </g>
        )}

        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${sub}-${folds}-${Math.floor(len)}-${inBowl}-${smear}`} delay={5} />}
        <Pad drag={pull} label="휴지 당기기" />
        <SwipeArea swipe={foldSwipe} label="휴지 접기" />
        <SwipeArea swipe={wipeSwipe} label="앞에서 뒤로 닦기" />
      </svg>
    </LifeShell>
  );
}

function Balloon({ x, color, edge, mood, smear }: { x: number; color: string; edge: string; mood: "smile" | "wow" | "giggle"; smear: boolean }) {
  return (
    <Bob rotate={1.4} dur={2.2} origin={[x, 300]}>
      <path d={`M${x} 306q-8 30 4 60`} stroke="#ADB5BD" strokeWidth={4} fill="none" />
      <ellipse cx={x} cy={218} rx={74} ry={86} fill={color} stroke={edge} strokeWidth={4} />
      <path d={`M${x - 11} 312L${x} 300L${x + 11} 312Z`} fill={edge} />
      <ellipse cx={x - 30} cy={172} rx={13} ry={20} fill="#fff" opacity={0.65} transform={`rotate(24 ${x - 30} 172)`} />
      <Face x={x} y={214} k={1.5} mood={mood} />
      {smear && <ellipse cx={x} cy={222} rx={12} ry={10} fill="#6B4226" />}
    </Bob>
  );
}

/** 도톰하게 접은 휴지. stain: 묻은 만큼(0~1) */
function Pad4({ w, stain }: { w: number; stain: number }) {
  const h = w * 0.66;
  return (
    <g>
      {[8, 4, 0].map((d) => (
        <rect key={d} x={-w / 2} y={-h / 2 + d} width={w} height={h} rx={7} fill="#fff" stroke="#CED4DA" strokeWidth={2.5} />
      ))}
      {stain > 0.02 && <ellipse cx={0} cy={-1} rx={7 + stain * 20} ry={5 + stain * 11} fill="#6B4226" opacity={0.92} />}
    </g>
  );
}

function Paw({ y }: { y: number }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <ellipse cx={0} cy={14} rx={34} ry={24} fill="#FFE0CC" stroke="#E9A886" strokeWidth={3} />
      {[-20, 0, 20].map((x) => (
        <ellipse key={x} cx={x} cy={-3} rx={10} ry={13} fill="#FFE0CC" stroke="#E9A886" strokeWidth={3} />
      ))}
    </g>
  );
}

/** 접히는 휴지: 아래 절반이 위로 넘어간다 */
function FoldPaper({ folds, t, stain }: { folds: number; t: number; stain: boolean }) {
  const h = 220 / 2 ** folds;
  const top = 150 + (110 - h / 2) * 0.6;
  const mid = top + h / 2;
  const flap = Math.cos(Math.PI * Math.min(1, t));
  const thick = 2 ** folds;
  return (
    <motion.g key={folds} initial={{ scale: 0.94 }} animate={{ scale: 1 }} style={origin(200, mid)}>
      {Array.from({ length: Math.min(4, thick) }, (_, i) => (
        <rect key={i} x={110 + i * 2} y={top + i * 3} width={180} height={h} rx={5} fill="#F8F9FA" stroke="#CED4DA" strokeWidth={2} />
      ))}
      <rect x={110} y={top} width={180} height={h / 2} fill="#fff" stroke="#CED4DA" strokeWidth={2.5} />
      {stain && <ellipse cx={200} cy={mid - 4} rx={34} ry={20} fill="#6B4226" />}
      <g transform={`translate(0 ${mid}) scale(1 ${flap})`}>
        <rect x={110} y={0} width={180} height={h / 2} rx={5} fill={flap < 0 ? "#EEF6FF" : "#fff"} stroke="#ADB5BD" strokeWidth={2.5} />
        {stain && flap > 0 && <path d="M166 -4a34 20 0 0 0 68 0Z" fill="#6B4226" />}
      </g>
      <path d={`M104 ${mid}H296`} stroke="#74C0FC" strokeWidth={3} strokeDasharray="8 7" />
      <Bob y={-18} dur={1}>
        <path d={`M200 ${top + h + 52}V${top + h + 24}M184 ${top + h + 38}L200 ${top + h + 18}L216 ${top + h + 38}`} stroke="#4DABF7" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Bob>
    </motion.g>
  );
}

function Choice({ x, label, fill, onPick }: { x: number; label: string; fill: string; onPick: () => void }) {
  return (
    <g onClick={onPick} role="button" aria-label={label} style={{ cursor: "pointer" }}>
      <rect x={x - 82} y={384} width={164} height={76} rx={24} fill="#0001" />
      <rect x={x - 82} y={380} width={164} height={74} rx={24} fill={fill} stroke="#fff" strokeWidth={4} />
      <T x={x} y={425} size={23}>
        {label}
      </T>
    </g>
  );
}
