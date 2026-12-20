"use client";

import { motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { Meter, RubArea, SvgHint, TargetGlow, inRect, useSvgDrag } from "../kit";
import Pet, { type PetMood } from "@/components/game/Pet";
import { usePetLook } from "@/components/game/usePetLook";
import { LIFE_BY_ID } from "@/lib/life";
import { stageFromXp, type Stage } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak } from "@/lib/tts";

const game = LIFE_BY_ID.get("handwash")!;
/** 손 그림이 있는 곳(수건을 여기로 가져오면 닦인다) */
const HANDS: [number, number, number, number] = [125, 255, 150, 130];
const SKIN = "#FFE0CC";
const SKIN_LINE = "#E9A886";

/** 거품 자리(늘 같은 자리에 하나씩 생긴다) */
const BUBBLES = Array.from({ length: 26 }, (_, i) => {
  const a = i * 2.399963;
  const r = 16 + (i % 7) * 11;
  return { x: 200 + Math.cos(a) * r * 1.35, y: 318 + Math.sin(a) * r * 0.7, r: 7 + (i % 4) * 3 };
});

/**
 * 화장실 혼자 가기 & 손 씻기.
 * 0 화장실 문 톡 → 1 걸쇠 밀어 잠그기 → 2 물 내리기 → 3 물 묻히고 비누 →
 * 4 손바닥 → 5 손등·손가락 사이 → 6 엄지·손톱 → 7 헹구고 수건으로 닦기
 */
export default function HandwashGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const sang = useRef<Set<number>>(new Set());

  const [doorOpen, setDoorOpen] = useState(false);
  const [latch, setLatch] = useState(0);
  const [flushed, setFlushed] = useState(false);
  const [water, setWater] = useState(false);
  const [soap, setSoap] = useState(false);
  const [nudge, setNudge] = useState(0);
  /** 문지르기 진행: 단계마다 새로 시작 */
  const [rub, setRub] = useState({ step: -1, t: 0 });
  const [rinsed, setRinsed] = useState(false);
  const [towel, setTowel] = useState({ x: 0, y: 0 });
  const [dried, setDried] = useState(false);

  const rubT = rub.step === s ? rub.t : 0;

  const latchDrag = useSvgDrag(svg, {
    disabled: s !== 1 || latch >= 1,
    tap: { dx: 45, dy: 0 },
    onMove: ({ dx }) => setLatch(Math.max(0, Math.min(1, dx / 45))),
    onEnd: ({ dx }) => {
      if (dx / 45 > 0.65) {
        setLatch(1);
        playSfx("tick");
        flow.next();
      } else {
        setLatch(0);
      }
    },
  });

  const towelDrag = useSvgDrag(svg, {
    disabled: s !== 7 || !rinsed || dried,
    tap: "pick",
    onStart: () => playSfx("tick"),
    onMove: ({ dx, dy }) => setTowel({ x: dx, y: dy }),
    onEnd: (p) => {
      if (inRect(p, HANDS, 50)) {
        setDried(true);
        setTowel({ x: 0, y: 0 });
        playSfx("sparkle");
        flow.next();
      } else {
        setTowel({ x: 0, y: 0 });
        flow.miss("수건을 가운데 내 손 위로 가져와서 닦아 보자.");
      }
    },
  });

  function openDoor() {
    if (s !== 0 || doorOpen) return;
    setDoorOpen(true);
    playSfx("pop");
    flow.next(1300);
  }

  function flush() {
    if (s !== 2 || flushed) return;
    setFlushed(true);
    playSfx("whoosh");
    flow.next(1500);
  }

  function tapFaucet() {
    if (s !== 3 || water) return;
    setWater(true);
    playSfx("splash");
    speak("손에 물을 묻혔어. 이제 비누를 꾹!");
  }

  function tapSoap() {
    if (s !== 3 || soap) return;
    if (!water) {
      playSfx("boing");
      setNudge((n) => n + 1);
      speak("먼저 물을 톡! 손을 적셔 볼까?");
      return;
    }
    setSoap(true);
    playSfx("pop");
    flow.next();
  }

  function onRub(t: number) {
    setRub({ step: s, t });
    if ((s === 4 || s === 6) && t > 0.5 && !sang.current.has(s)) {
      sang.current.add(s);
      playSfx("song");
    }
  }

  function rubDone() {
    if (s === 7) {
      setRinsed(true);
      playSfx("ding");
      speak("물을 잠갔어. 이제 수건으로 쓱쓱 닦아 볼까?");
      return;
    }
    flow.next();
  }

  const help = () => {
    if (s === 0) openDoor();
    else if (s === 1) {
      setLatch(1);
      flow.next();
    } else if (s === 2) flush();
    else if (s === 3) {
      setWater(true);
      setSoap(true);
      flow.next();
    } else if (s >= 4 && s <= 6) {
      setRub({ step: s, t: 1 });
      flow.next();
    } else if (s === 7) {
      setRub({ step: 7, t: 1 });
      setRinsed(true);
      setDried(true);
      flow.next();
    }
  };

  /** 거품 양 0~1 */
  const foam = s === 3 ? (soap ? 0.12 : 0) : s >= 4 && s <= 6 ? 0.12 + ((s - 4 + rubT) / 3) * 0.88 : s === 7 ? (rinsed ? 0 : 1 - rubT) : 0;
  const waterOn = (s === 3 && water) || (s === 7 && !rinsed);
  const rubbing = (s >= 4 && s <= 6) || (s === 7 && !rinsed);

  const hint = useMemo((): { from: [number, number]; to?: [number, number] } | null => {
    if (s === 0) return { from: [205, 240] };
    if (s === 1) return { from: [262, 232], to: [312, 232] };
    if (s === 2) return { from: [52, 196] };
    if (s === 3) return water ? { from: [326, 162] } : { from: [200, 150] };
    if (rubbing) return { from: [150, 320], to: [250, 320] };
    if (s === 7 && !dried) return { from: [345, 400], to: [200, 320] };
    return null;
  }, [s, water, rubbing, dried]);

  const scene = s === 0 ? "hall" : s <= 2 ? "stall" : "sink";

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-sky-50 to-cyan-100">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="학교 화장실과 세면대">
        <motion.g key={scene} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
          {scene === "hall" && <Hallway open={doorOpen} onDoor={openDoor} />}
          {scene === "stall" && <Stall step={s} latch={latch} latchDrag={latchDrag} flushed={flushed} onFlush={flush} />}
          {scene === "sink" && (
            <Sink
              step={s}
              water={water}
              waterOn={waterOn}
              soap={soap}
              nudge={nudge}
              foam={foam}
              rubT={rubT}
              rinsed={rinsed}
              dried={dried}
              towel={towel}
              towelDrag={towelDrag}
              onFaucet={tapFaucet}
              onSoap={tapSoap}
            />
          )}
        </motion.g>

        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${water}-${rinsed}-${nudge}`} delay={s === 0 ? 6 : 5} />}
        {s === 7 && rinsed && !dried && <TargetGlow rect={HANDS} />}
      </svg>

      {rubbing && (
        <div className="absolute inset-x-[8%] top-[48%] bottom-[5%] z-30">
          <RubArea
            key={s}
            need={s === 7 ? 450 : 600}
            label={s === 7 ? "물에 손을 문질러 헹구기" : "손을 문질문질 하기"}
            className="relative h-full w-full rounded-[36px] border-4 border-dashed border-sky-300/70"
            onProgress={onRub}
            onDone={rubDone}
          >
            <span className="font-display pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 rounded-full bg-white/85 px-4 py-1 text-lg whitespace-nowrap text-sky-600">
              👐 {s === 7 ? "물에 헹굼헹굼" : "여기를 문질문질"}
            </span>
            {/* 얼마나 했는지 눈으로(톡톡 두드려도 찬다) */}
            <span className="pointer-events-none absolute inset-x-6 bottom-3 flex flex-col items-center gap-1">
              <Meter t={rubT} label={s === 7 ? "헹군 만큼" : "문지른 만큼"} />
              <span className="font-display rounded-full bg-white/85 px-3 text-base text-sky-600">어려우면 톡톡 두드려도 돼</span>
            </span>
          </RubArea>
        </div>
      )}
    </LifeShell>
  );
}

type DragH = ReturnType<typeof useSvgDrag>;

/* ---------------- 내 펫 ---------------- */

function MyPet({ size, mood = "happy" }: { size: number; mood?: PetMood }) {
  const pet = useAppStore((st) => st.pet);
  const xp = useAppStore((st) => st.xp);
  const look = usePetLook();
  return <Pet color={pet?.color ?? "peach"} species={pet?.species ?? "mochi"} stage={Math.max(1, stageFromXp(xp)) as Stage} look={look} size={size} mood={mood} />;
}

/* ---------------- 0. 복도: 화장실 문 ---------------- */

function Hallway({ open, onDoor }: { open: boolean; onDoor: () => void }) {
  return (
    <g>
      <rect x={0} y={0} width={400} height={380} fill="#FFF4E6" />
      <rect x={0} y={300} width={400} height={8} fill="#FFE8CC" />
      <rect x={0} y={380} width={400} height={90} fill="#F1D3B3" />
      <rect x={0} y={380} width={400} height={8} fill="#E0B98F" />

      {/* 종소리 */}
      <g transform="translate(46 54)">
        <motion.text x={0} y={0} textAnchor="middle" fontSize={40} animate={{ rotate: [-14, 14, -14] }} transition={{ duration: 0.6, repeat: 4 }} style={{ originX: "0px", originY: "-20px" }}>
          🔔
        </motion.text>
        <text x={0} y={36} textAnchor="middle" fontSize={17} fill="#E8590C" fontFamily="var(--font-display)">
          딩동댕~
        </text>
        <motion.text x={34} y={-18} fontSize={20} fill="#F783AC" animate={{ y: [-18, -30, -18], opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.6, repeat: Infinity }}>
          ♪
        </motion.text>
      </g>
      <rect x={300} y={40} width={80} height={60} rx={10} fill="#fff" stroke="#FFD8A8" strokeWidth={4} />
      <text x={340} y={68} textAnchor="middle" fontSize={15} fill="#E8590C" fontFamily="var(--font-display)">
        쉬는 시간
      </text>
      <text x={340} y={88} textAnchor="middle" fontSize={14} fill="#868E96" fontFamily="var(--font-display)">
        10분
      </text>

      {/* 화장실 표지 */}
      <rect x={155} y={52} width={110} height={44} rx={14} fill="#fff" stroke="#74C0FC" strokeWidth={4} />
      <text x={210} y={82} textAnchor="middle" fontSize={21} fill="#1C7ED6" fontFamily="var(--font-display)">
        화장실 💧
      </text>

      {/* 문 */}
      <rect x={140} y={110} width={140} height={270} rx={14} fill="#FFFDF5" stroke="#8CE99A" strokeWidth={5} />
      <motion.g animate={{ scaleX: open ? 0.18 : 1 }} transition={{ type: "spring", stiffness: 160, damping: 18 }} style={{ originX: "140px", originY: "245px" }}>
        <rect x={140} y={110} width={140} height={270} rx={14} fill="#B2F2BB" stroke="#69DB7C" strokeWidth={5} />
        <rect x={160} y={135} width={100} height={90} rx={12} fill="#D3F9D8" />
        <rect x={160} y={245} width={100} height={110} rx={12} fill="#D3F9D8" />
        <circle cx={258} cy={250} r={9} fill="#FAB005" stroke="#F08C00" strokeWidth={3} />
      </motion.g>
      {!open && (
        <motion.circle cx={210} cy={245} r={60} fill="#FFF3BF" opacity={0.0} animate={{ opacity: [0, 0.35, 0] }} transition={{ duration: 1.8, repeat: Infinity }} pointerEvents="none" />
      )}
      <rect x={120} y={50} width={180} height={340} fill="transparent" role="button" aria-label="화장실 문" onClick={onDoor} style={{ cursor: "pointer" }} />

      {/* 내 펫 */}
      <g transform="translate(0 260)" pointerEvents="none">
        <motion.g animate={{ x: open ? 60 : 0 }} transition={{ duration: 1 }}>
          <MyPet size={130} mood={open ? "cheer" : "happy"} />
        </motion.g>
      </g>
    </g>
  );
}

/* ---------------- 1·2. 칸 안: 걸쇠와 물 내리기(안쪽 모습은 그리지 않음) ---------------- */

function Stall({ step, latch, latchDrag, flushed, onFlush }: { step: number; latch: number; latchDrag: DragH; flushed: boolean; onFlush: () => void }) {
  const locked = latch >= 1;
  return (
    <g>
      <rect x={0} y={0} width={400} height={470} fill="#F3F0FF" />
      <rect x={0} y={410} width={400} height={60} fill="#E9ECEF" />

      {/* 문(안쪽에서 본 모습) */}
      <rect x={100} y={30} width={240} height={390} rx={16} fill="#D0BFFF" stroke="#B197FC" strokeWidth={6} />
      <rect x={340} y={24} width={34} height={400} rx={8} fill="#B197FC" />
      <circle cx={220} cy={70} r={10} fill="#FFF" stroke="#9775FA" strokeWidth={4} />
      <path d="M220 80 Q220 100 236 100" stroke="#9775FA" strokeWidth={5} fill="none" strokeLinecap="round" />

      {/* 잠김 표시 창 */}
      <rect x={232} y={168} width={84} height={34} rx={10} fill={locked ? "#B2F2BB" : "#fff"} stroke={locked ? "#51CF66" : "#CED4DA"} strokeWidth={3} />
      <text x={274} y={192} textAnchor="middle" fontSize={17} fill={locked ? "#2B8A3E" : "#868E96"} fontFamily="var(--font-display)">
        {locked ? "🔒 잠갔어" : "🔓 열림"}
      </text>

      {/* 걸쇠: 받침 → 막대 → 손잡이, 오른쪽 문틀의 고리에 쏙 */}
      <rect x={336} y={218} width={30} height={30} rx={6} fill="#868E96" />
      <rect x={342} y={225} width={18} height={16} rx={4} fill="#495057" />
      <rect x={232} y={214} width={82} height={38} rx={10} fill="#ADB5BD" stroke="#868E96" strokeWidth={3} />
      <g {...latchDrag} transform={`translate(${latch * 45} 0)`}>
        <rect x={240} y={225} width={64} height={16} rx={8} fill="#DEE2E6" stroke="#868E96" strokeWidth={3} />
        <circle cx={262} cy={233} r={15} fill="#FFD43B" stroke="#F59F00" strokeWidth={4} />
        {step === 1 && <rect x={210} y={180} width={110} height={110} fill="transparent" />}
      </g>
      {step === 1 && (
        <g transform="translate(300 290)">
          <motion.text x={0} y={0} textAnchor="middle" fontSize={34} animate={{ x: [0, 16, 0] }} transition={{ duration: 1, repeat: Infinity }}>
            ➡️
          </motion.text>
        </g>
      )}

      {/* 물 내리기 버튼(벽) */}
      <g opacity={step === 2 ? 1 : 0.45}>
        <rect x={12} y={140} width={80} height={112} rx={16} fill="#F8F9FA" stroke="#CED4DA" strokeWidth={4} />
        <motion.circle
          cx={52}
          cy={196}
          r={28}
          fill={flushed ? "#A5D8FF" : "#74C0FC"}
          stroke="#339AF0"
          strokeWidth={4}
          animate={step === 2 && !flushed ? { r: [28, 31, 28] } : { r: 28 }}
          transition={{ duration: 1.2, repeat: step === 2 && !flushed ? Infinity : 0 }}
        />
        <text x={52} y={205} textAnchor="middle" fontSize={24}>
          💧
        </text>
        <text x={52} y={240} textAnchor="middle" fontSize={13} fill="#495057" fontFamily="var(--font-display)">
          물 내리기
        </text>
        {step === 2 && <rect x={0} y={130} width={104} height={130} fill="transparent" role="button" aria-label="물 내리기 버튼" onClick={onFlush} style={{ cursor: "pointer" }} />}
      </g>
      {flushed && (
        <g pointerEvents="none">
          {[0, 1, 2].map((i) => (
            <motion.path
              key={i}
              d={`M${110 + i * 18} ${150 + i * 14} q 30 -20 60 0 t 60 0`}
              stroke="#74C0FC"
              strokeWidth={5}
              fill="none"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: [0, 1, 0.6] }}
              transition={{ duration: 0.9, delay: i * 0.15 }}
            />
          ))}
          <motion.text x={150} y={130} fontSize={22} fill="#1C7ED6" fontFamily="var(--font-display)" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            쏴아~
          </motion.text>
        </g>
      )}

      {/* 내 펫 */}
      <g transform="translate(-6 300)" pointerEvents="none">
        <MyPet size={122} mood={step === 2 ? (flushed ? "cheer" : "proud") : locked ? "happy" : "curious"} />
      </g>
      {step === 2 && (
        <g pointerEvents="none">
          <rect x={112} y={300} width={112} height={42} rx={16} fill="#fff" stroke="#B197FC" strokeWidth={3} />
          <path d="M118 330 L100 350 L132 338Z" fill="#fff" stroke="#B197FC" strokeWidth={3} strokeLinejoin="round" />
          <rect x={116} y={326} width={20} height={12} fill="#fff" />
          <text x={168} y={328} textAnchor="middle" fontSize={18} fill="#5F3DC4" fontFamily="var(--font-display)">
            다 했어요!
          </text>
        </g>
      )}
    </g>
  );
}

/* ---------------- 3~7. 세면대 ---------------- */

function Sink({
  step,
  water,
  waterOn,
  soap,
  nudge,
  foam,
  rubT,
  rinsed,
  dried,
  towel,
  towelDrag,
  onFaucet,
  onSoap,
}: {
  step: number;
  water: boolean;
  waterOn: boolean;
  soap: boolean;
  nudge: number;
  foam: number;
  rubT: number;
  rinsed: boolean;
  dried: boolean;
  towel: { x: number; y: number };
  towelDrag: DragH;
  onFaucet: () => void;
  onSoap: () => void;
}) {
  const jig = Math.sin(rubT * 38) * 9;
  const shown = Math.round(foam * BUBBLES.length);
  let left = { x: 145, y: 330, glow: [] as Glow[], nails: false };
  let right = { x: 255, y: 330, glow: [] as Glow[], nails: false };
  let label = "";
  if (step === 4) {
    left = { x: 176 + jig, y: 334, glow: ["palm"], nails: false };
    right = { x: 224 - jig, y: 328, glow: ["palm"], nails: false };
    label = "손바닥";
  } else if (step === 5) {
    left = { x: 188, y: 338, glow: ["gaps"], nails: false };
    right = { x: 214 + jig, y: 324, glow: ["back", "gaps"], nails: true };
    label = "손등 · 손가락 사이";
  } else if (step === 6) {
    left = { x: 164 + jig * 0.5, y: 332, glow: ["thumb", "nails"], nails: false };
    right = { x: 236 - jig * 0.5, y: 332, glow: ["thumb", "nails"], nails: false };
    label = "엄지 · 손톱";
  } else if (step === 7) {
    left = { x: 178 + (rinsed ? 0 : jig * 0.6), y: 332, glow: [], nails: false };
    right = { x: 222 - (rinsed ? 0 : jig * 0.6), y: 332, glow: [], nails: false };
    label = rinsed ? (dried ? "뽀득뽀득!" : "수건으로 쓱쓱") : "물로 헹구기";
  }
  const wet = water && !dried;

  return (
    <g>
      {/* 타일 벽 */}
      <rect x={0} y={0} width={400} height={470} fill="#E7F5FF" />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={`v${i}`} x1={i * 50} y1={0} x2={i * 50} y2={250} stroke="#D0EBFF" strokeWidth={2} />
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <line key={`h${i}`} x1={0} y1={i * 50} x2={400} y2={i * 50} stroke="#D0EBFF" strokeWidth={2} />
      ))}

      {/* 거울 속 내 펫 */}
      <defs>
        <clipPath id="hw-mirror">
          <rect x={130} y={10} width={140} height={112} rx={22} />
        </clipPath>
      </defs>
      <rect x={130} y={10} width={140} height={112} rx={22} fill="#F3FAFF" />
      <g clipPath="url(#hw-mirror)" pointerEvents="none">
        <g transform="translate(145 18)">
          <MyPet size={110} mood={dried ? "cheer" : step >= 4 ? "giggle" : "happy"} />
        </g>
        <path d="M140 20 L170 20 L140 60Z" fill="#fff" opacity={0.6} />
      </g>
      <rect x={130} y={10} width={140} height={112} rx={22} fill="none" stroke="#9AD0F5" strokeWidth={6} />

      {/* 세면대 */}
      <rect x={0} y={236} width={400} height={26} fill="#F8F9FA" stroke="#DEE2E6" strokeWidth={3} />
      <ellipse cx={200} cy={300} rx={160} ry={66} fill="#fff" stroke="#D0EBFF" strokeWidth={6} />
      <ellipse cx={200} cy={308} rx={126} ry={44} fill="#F1F8FF" />
      <rect x={0} y={366} width={400} height={104} fill="#DBE4FF" />

      {/* 수도꼭지 */}
      <motion.g animate={step === 3 && !water && nudge ? { rotate: [0, -8, 8, 0] } : {}} key={`f${nudge}`} transition={{ duration: 0.5 }} style={{ originX: "200px", originY: "160px" }}>
        <rect x={168} y={150} width={64} height={20} rx={10} fill="#CED4DA" stroke="#ADB5BD" strokeWidth={3} />
        <rect x={191} y={160} width={18} height={44} rx={7} fill="#DEE2E6" stroke="#ADB5BD" strokeWidth={3} />
        <g transform={`rotate(${waterOn ? -35 : 0} 200 146)`}>
          <rect x={194} y={118} width={12} height={30} rx={6} fill="#74C0FC" stroke="#4DABF7" strokeWidth={3} />
        </g>
      </motion.g>
      {waterOn && (
        <g pointerEvents="none">
          <rect x={193} y={204} width={14} height={96} rx={7} fill="#A5D8FF" opacity={0.85} />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(200 ${210 + i * 26})`}>
              <motion.ellipse cx={0} cy={0} rx={4} ry={7} fill="#fff" opacity={0.8} animate={{ y: [0, 26] }} transition={{ duration: 0.5, repeat: Infinity, ease: "linear", delay: i * 0.15 }} />
            </g>
          ))}
        </g>
      )}
      {step === 3 && <rect x={140} y={100} width={120} height={115} fill="transparent" role="button" aria-label="수도꼭지" onClick={onFaucet} style={{ cursor: "pointer" }} />}

      {/* 비누 펌프 */}
      <g>
        <rect x={298} y={176} width={56} height={62} rx={16} fill="#FFC9DE" stroke="#F783AC" strokeWidth={3} />
        <text x={326} y={214} textAnchor="middle" fontSize={15} fill="#C2255C" fontFamily="var(--font-display)">
          비누
        </text>
        <motion.g animate={{ y: soap ? [0, 8, 0] : 0 }} transition={{ duration: 0.35 }}>
          <rect x={319} y={152} width={14} height={26} rx={4} fill="#F8F9FA" stroke="#ADB5BD" strokeWidth={3} />
          <rect x={296} y={146} width={40} height={12} rx={6} fill="#F8F9FA" stroke="#ADB5BD" strokeWidth={3} />
        </motion.g>
        {soap && step === 3 && (
          <motion.circle cx={300} cy={170} r={6} fill="#FFDEEB" initial={{ cy: 160, opacity: 1 }} animate={{ cy: 300, opacity: 0 }} transition={{ duration: 0.6 }} />
        )}
        {step === 3 && <rect x={280} y={130} width={100} height={120} fill="transparent" role="button" aria-label="비누 펌프" onClick={onSoap} style={{ cursor: "pointer" }} />}
      </g>

      {/* 손 */}
      <g pointerEvents="none">
        <Hand x={left.x} y={left.y} glow={left.glow} nails={left.nails} />
        <Hand x={right.x} y={right.y} flip glow={right.glow} nails={right.nails} />
        {wet && (
          <g fill="#A5D8FF" opacity={0.9}>
            <ellipse cx={left.x - 10} cy={left.y + 10} rx={3} ry={5} />
            <ellipse cx={right.x + 12} cy={right.y + 4} rx={3} ry={5} />
            <ellipse cx={left.x + 14} cy={left.y - 30} rx={2.5} ry={4} />
          </g>
        )}
        {/* 거품 */}
        {BUBBLES.slice(0, shown).map((b, i) => (
          <g key={i} transform={`translate(${b.x} ${b.y})`}>
            <motion.circle cx={0} cy={0} r={b.r} fill="#fff" fillOpacity={0.85} stroke="#A5D8FF" strokeWidth={2} initial={{ scale: 0 }} animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 1.4, repeat: Infinity, delay: (i % 5) * 0.2 }} />
            <circle cx={-b.r * 0.35} cy={-b.r * 0.35} r={b.r * 0.25} fill="#fff" />
          </g>
        ))}
        {dried &&
          [
            [150, 270],
            [250, 280],
            [200, 250],
          ].map(([x, y], i) => (
            <motion.text key={i} x={x} y={y} fontSize={26} textAnchor="middle" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 1, 0.6], scale: 1 }} transition={{ delay: i * 0.15 }}>
              ✨
            </motion.text>
          ))}
      </g>
      {label && (
        <g pointerEvents="none">
          <rect x={200 - label.length * 9 - 16} y={390} width={label.length * 18 + 32} height={36} rx={18} fill="#fff" opacity={0.92} />
          <text x={200} y={415} textAnchor="middle" fontSize={19} fill="#1971C2" fontFamily="var(--font-display)">
            {label}
          </text>
        </g>
      )}

      {/* 수건 */}
      {step === 7 && !dried && (
        <g transform={`translate(${towel.x} ${towel.y})`} {...towelDrag} opacity={rinsed ? 1 : 0.5}>
          <rect x={304} y={372} width={80} height={78} rx={14} fill="#FFD8E8" stroke="#F783AC" strokeWidth={3} />
          <rect x={304} y={396} width={80} height={8} fill="#FCC2D7" />
          <rect x={304} y={418} width={80} height={8} fill="#FCC2D7" />
          <text x={344} y={444} textAnchor="middle" fontSize={13} fill="#C2255C" fontFamily="var(--font-display)">
            수건
          </text>
          {rinsed && <rect x={290} y={355} width={108} height={110} fill="transparent" />}
        </g>
      )}
    </g>
  );
}

type Glow = "palm" | "gaps" | "thumb" | "nails" | "back";

const FINGERS = [
  { fx: 20, h: 50 },
  { fx: 6, h: 58 },
  { fx: -8, h: 54 },
  { fx: -22, h: 44 },
];

/** 손 하나(엄지가 +x 쪽). flip이면 좌우를 뒤집는다 */
function Hand({ x, y, flip = false, nails = false, glow }: { x: number; y: number; flip?: boolean; nails?: boolean; glow: Glow[] }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      {FINGERS.map((f, i) => (
        <rect key={i} x={f.fx - 7.5} y={-26 - f.h} width={15} height={f.h + 12} rx={7.5} fill={SKIN} stroke={SKIN_LINE} strokeWidth={3} />
      ))}
      <ellipse cx={34} cy={-2} rx={10} ry={22} transform="rotate(-38 34 -2)" fill={SKIN} stroke={SKIN_LINE} strokeWidth={3} />
      <rect x={-32} y={-32} width={64} height={70} rx={26} fill={SKIN} stroke={SKIN_LINE} strokeWidth={3} />
      {nails ? (
        FINGERS.map((f, i) => <rect key={i} x={f.fx - 5} y={-24 - f.h} width={10} height={10} rx={4} fill="#FFF4EE" stroke="#F4B9A2" strokeWidth={2} />)
      ) : (
        <path d="M-14 4 Q0 14 14 2" stroke={SKIN_LINE} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.6} />
      )}
      {glow.map((g) => (
        <GlowMarks key={g} kind={g} />
      ))}
    </g>
  );
}

function GlowMarks({ kind }: { kind: Glow }) {
  const spots: [number, number, number][] =
    kind === "palm" || kind === "back"
      ? [[0, 4, 24]]
      : kind === "gaps"
        ? [
            [13, -30, 8],
            [-1, -30, 8],
            [-15, -30, 8],
          ]
        : kind === "thumb"
          ? [[40, -12, 14]]
          : FINGERS.map((f) => [f.fx, -18 - f.h, 9] as [number, number, number]);
  return (
    <g>
      {spots.map(([cx, cy, r], i) => (
        <motion.circle key={i} cx={cx} cy={cy} r={r} fill="#FFF3BF" stroke="#FFD43B" strokeWidth={3} animate={{ opacity: [0.25, 0.75, 0.25] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.15 }} />
      ))}
    </g>
  );
}
