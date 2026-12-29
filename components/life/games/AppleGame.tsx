"use client";

import { motion } from "motion/react";
import { useId, useRef, useState } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { SvgHint, TargetGlow, inRect, useSvgDrag, type SvgDragInfo } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { clamp, useLater, useMoveSfx, useRub, type Pt, type Rect } from "./eat/hands";
import { Arrow, BringThing, Bubble, Choices, DragThing, EatPet, Loop, Paw, PopIn, Room, SoundWord, TinyFace, roomBg } from "./eat/scene";

const game = LIFE_BY_ID.get("apple")!;
const WASH: Pt = [214, 306];
const MOUTH: Pt = [270, 176];
const PLATE: Rect = [232, 356, 150, 74];
const CORE: Pt = [140, 256];
const CHEWS = 8;
const CRUNCH = ["아삭!", "아삭!", "사각!", "오독!", "아삭!", "사각!", "아삭!", "오독오독!"];
const SIZES = [
  { id: "s", emoji: "🤏", label: "콩알만큼", r: 15, puff: 0.3 },
  { id: "m", emoji: "🙂", label: "작게 한 입", r: 24, puff: 0.6 },
  { id: "l", emoji: "😋", label: "앙! 한 입", r: 34, puff: 1 },
];
/** 가운데를 뺀 세 조각(누르면 먹는다) */
const LOBES: { id: number; at: Pt; r: Rect }[] = [
  { id: 0, at: [-64, 8], r: [-104, -66, 70, 150] },
  { id: 1, at: [64, 8], r: [34, -66, 70, 150] },
];
type Smudge = { x: number; y: number; r: number };
const DIRT: Smudge[] = [
  { x: -46, y: -20, r: 15 },
  { x: 38, y: 8, r: 18 },
  { x: -14, y: 46, r: 13 },
  { x: 52, y: -36, r: 11 },
];

/**
 * 사과 껍질째 먹기.
 * 0 씻기 → 1 얼마나 베어 물지 고르기 → 2 입으로 앙 → 3 꼭꼭 씹기(아삭 박자) → 4 옆을 먹고 씨앗 집은 접시에
 */
export default function AppleGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const later = useLater();
  const moveSfx = useMoveSfx(260);
  const [word, setWord] = useState({ k: 0, text: "", x: 0, y: 0 });
  const say = (text: string, x: number, y: number) => setWord((w) => ({ k: w.k + 1, text, x, y }));

  const [wash, setWash] = useState(0);
  const [paw, setPaw] = useState<Pt>([WASH[0] + 40, WASH[1] + 10]);
  const rub = useRub(svg, {
    need: 1000,
    value: wash,
    disabled: s !== 0 || wash >= 0.999,
    onRub: (t, p) => {
      setWash(t);
      setPaw([clamp(p.x, WASH[0] - 80, WASH[0] + 84), clamp(p.y, WASH[1] - 70, WASH[1] + 84)]);
      moveSfx(t > 0.6 ? "squeak" : "splash");
    },
    onDone: () => {
      playSfx("sparkle");
      flow.next();
    },
  });

  const [size, setSize] = useState<string | null>(null);
  const bite = SIZES.find((x) => x.id === size) ?? SIZES[1];
  const choose = (id: string) => {
    if (s !== 1 || size) return;
    setSize(id);
    playSfx("pop");
    flow.next(1500);
  };

  const [near, setNear] = useState(0);
  const [bitten, setBitten] = useState(false);
  const eat = () => {
    if (s !== 2 || bitten) return;
    setBitten(true);
    playSfx("crunch");
    say("아삭!", 270, 100);
    flow.next();
  };

  /* 3 꼭꼭 씹기: 위아래로 오르내릴 때마다 한 번 */
  const [jaw, setJaw] = useState(0);
  const [chews, setChews] = useState(0);
  const [gulp, setGulp] = useState(false);
  const cr = useRef({ n: 0, top: 0, low: 0, down: false });
  const chew = () => {
    const m = cr.current;
    if (m.n >= CHEWS) return;
    m.n += 1;
    setChews(m.n);
    playSfx("crunch");
    say(CRUNCH[m.n - 1], m.n % 2 ? 60 : 340, 206);
    if (m.n >= CHEWS) {
      setJaw(0);
      later(() => {
        setGulp(true);
        playSfx("gulp");
        say("꿀꺽!", 336, 206);
      }, 450);
      flow.next(2300);
    }
  };
  const chewing = useSvgDrag(svg, {
    disabled: s !== 3 || chews >= CHEWS,
    onStart: () => {
      cr.current = { ...cr.current, top: 0, low: 0, down: false };
    },
    onMove: ({ dy }) => {
      const m = cr.current;
      if (!m.down) {
        m.top = Math.min(m.top, dy);
        if (dy - m.top > 24) {
          m.down = true;
          m.low = dy;
        }
      } else {
        m.low = Math.max(m.low, dy);
        if (m.low - dy > 24) {
          m.down = false;
          m.top = dy;
          chew();
        }
      }
      setJaw(m.n >= CHEWS ? 0 : clamp((dy - m.top) / 60));
    },
    onEnd: ({ dx, dy }) => {
      if (Math.hypot(dx, dy) < 9) {
        setJaw(0.8);
        later(() => {
          setJaw(0);
          chew();
        }, 130);
        return;
      }
      setJaw(0);
      if (cr.current.down) chew();
    },
  });

  const [lobes, setLobes] = useState<number[]>([]);
  const [knock, setKnock] = useState(0);
  const [home, setHome] = useState(false);
  const eatLobe = (id: number) => {
    if (s !== 4 || lobes.includes(id)) return;
    setLobes([...lobes, id]);
    playSfx("crunch");
    say("아삭아삭!", CORE[0] + (id ? 70 : -20), CORE[1] - 90);
  };
  const bare = lobes.length === LOBES.length;
  const dropCore = (p: SvgDragInfo) => {
    if (!inRect(p, PLATE, 30)) return flow.miss("씨앗 집은 하얀 접시에 살살 놓아 줄까?");
    setHome(true);
    playSfx("drum");
    flow.next(2300);
  };

  const help = () => {
    if (s === 0) {
      setWash(1);
      playSfx("sparkle");
      flow.next();
    } else if (s === 1) choose("m");
    else if (s === 2) eat();
    else if (s === 3) {
      cr.current.n = CHEWS;
      setChews(CHEWS);
      setGulp(true);
      playSfx("gulp");
      flow.next();
    } else if (s === 4) {
      setLobes(LOBES.map((l) => l.id));
      setHome(true);
      playSfx("crunch");
      flow.next();
    }
  };

  const hint: { from: Pt; to?: Pt } | null =
    s === 0 && wash < 1
      ? { from: [WASH[0] - 50, WASH[1]], to: [WASH[0] + 60, WASH[1]] }
      : s === 2 && !bitten
        ? { from: [110, 350], to: MOUTH }
        : s === 3 && chews < CHEWS
          ? { from: [200, 330], to: [200, 400] }
          : s === 4 && !home
            ? bare
              ? { from: CORE, to: [306, 390] }
              : { from: LOBES.filter((l) => !lobes.includes(l.id)).map((l): Pt => [CORE[0] + l.at[0], CORE[1] + l.at[1]])[0] }
            : null;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg={roomBg("green")}>
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full overflow-visible" preserveAspectRatio="xMidYMid meet" role="img" aria-label="빨간 사과">
        {/* 0 씻기 */}
        {s === 0 && (
          <>
            <Room kind="green" tableY={222} window={false} behind={<EatPet x={78} y={176} size={176} mood={wash >= 0.999 ? "love" : wash > 0.5 ? "happy" : "curious"} gaze={{ x: 1, y: 0.7 }} />} />
            {/* 개수대 */}
            <path d="M346 340 V168 Q346 112 300 112 H262 Q234 112 234 140 V160" fill="none" stroke="#8FA1B3" strokeWidth={27} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M346 340 V168 Q346 112 300 112 H262 Q234 112 234 140 V160" fill="none" stroke="#DDE5EC" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M44 330 Q50 456 120 458 H300 Q380 456 386 330Z" fill="#D9E6EE" stroke="#8FA9B8" strokeWidth={5} strokeLinejoin="round" />
            <ellipse cx={215} cy={331} rx={171} ry={30} fill="#B9D3E0" stroke="#8FA9B8" strokeWidth={5} />
            {/* 물줄기 */}
            <path d="M225 172 L221 250 H247 L243 172Z" fill="#8FD0FF" opacity={0.85} />
            <Loop to={{ y: [0, 16, 0] }} dur={0.4}>
              <path d="M230 184 V214 M238 200 V232" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
            </Loop>
            <g transform={`translate(${WASH[0]} ${WASH[1]})`}>
              <Loop to={wash > 0 && wash < 1 ? { rotate: [-3, 3, -3] } : {}} dur={0.5}>
                <Apple face={wash >= 0.999 ? "yum" : wash > 0.05 ? "shy" : "smile"} shine={wash} />
                {DIRT.map((d, i) => (
                  <g key={i} opacity={clamp(1.4 - wash * (1.5 + i * 0.35))}>
                    <path d={`M${d.x - d.r} ${d.y} q${d.r * 0.4} ${-d.r} ${d.r} ${-d.r * 0.7} t${d.r} ${d.r * 0.7} q${-d.r * 0.5} ${d.r} ${-d.r} ${d.r * 0.6} t${-d.r} ${-d.r * 0.6}Z`} fill="#8B6A4A" opacity={0.85} />
                  </g>
                ))}
                {wash >= 0.999 &&
                  (
                    [
                      [-66, -60],
                      [72, -44],
                      [60, 60],
                    ] as Pt[]
                  ).map(([x, y], i) => (
                    <PopIn key={i} x={x} y={y} delay={i * 0.12}>
                      <text textAnchor="middle" fontSize={34}>
                        ✨
                      </text>
                    </PopIn>
                  ))}
              </Loop>
            </g>
            {wash > 0.02 && wash < 0.999 && (
              <g pointerEvents="none">
                {Array.from({ length: Math.ceil(wash * 9) }, (_, i) => (
                  <g key={i} transform={`translate(${WASH[0] - 90 + ((i * 47) % 184)} ${WASH[1] - 60 + ((i * 61) % 130)})`}>
                    <Loop to={{ y: [0, -12, 0] }} dur={0.8 + (i % 3) * 0.3}>
                      <circle r={6 + (i % 3) * 3} fill="#fff" opacity={0.85} stroke="#A5D8FF" strokeWidth={2} />
                    </Loop>
                  </g>
                ))}
                <g transform={`translate(${paw[0]} ${paw[1]})`}>
                  <Paw scale={1.15} />
                </g>
              </g>
            )}
            {wash < 0.999 && (
              <g transform="translate(116 404)" pointerEvents="none">
                <rect width={200} height={18} rx={9} fill="#fff" opacity={0.9} />
                <rect width={Math.max(18, 200 * wash)} height={18} rx={9} fill="#74C0FC" />
              </g>
            )}
            <g {...rub} role="button" aria-label="사과 문질러 씻기">
              <rect x={-200} y={-60} width={800} height={700} fill="transparent" />
            </g>
          </>
        )}

        {/* 1·2 고르고 베어 물기 */}
        {(s === 1 || s === 2) && (
          <>
            <Room kind="green" tableY={222} behind={<EatPet x={MOUTH[0]} y={MOUTH[1]} size={206} open={s === 2 && !bitten ? near * (0.5 + bite.puff * 0.5) : 0} puff={bitten ? bite.puff : 0} chew={bitten} mood={bitten ? "yummy" : size === "l" ? "surprised" : s === 1 ? "curious" : "idle"} gaze={{ x: -0.8, y: 0.8 }} />} />
            {s === 1 ? (
              <g transform="translate(110 270)">
                <Loop to={{ y: [0, -7, 0] }} dur={1.5}>
                  <Apple face={size ? "wow" : "smile"} shine={1} preview={size ? bite.r : undefined} />
                </Loop>
              </g>
            ) : (
              <BringThing svg={svg} x={110} y={340} target={MOUTH} r={74} label="사과" disabled={bitten} onNear={setNear} onArrive={eat}>
                <circle r={92} fill="transparent" />
                <g transform={`rotate(${near * 14})`}>
                  <Apple face={bitten ? "yum" : near > 0.4 ? "wow" : "smile"} shine={1} bite={bitten ? bite.r : undefined} />
                </g>
              </BringThing>
            )}
            {s === 2 && !bitten && <TargetGlow rect={[MOUTH[0] - 44, MOUTH[1] - 34, 88, 68]} />}
          </>
        )}

        {/* 3 씹기 */}
        {s === 3 && (
          <>
            <Room kind="green" tableY={392} window={false} behind={<EatPet x={200} y={286 + jaw * 10} size={360} open={gulp ? 0 : 0.16 + jaw * 0.6} puff={gulp ? 0 : (0.35 + bite.puff * 0.6) * (1 - chews / (CHEWS * 1.6))} mood={gulp ? "yummy" : "idle"} gaze={{ x: 0, y: -0.4 }} />} />
            {/* 입속 모습: 씹을수록 조각이 잘게 */}
            <g transform="translate(76 96)">
              <circle r={54} fill="#fff" stroke="#74B816" strokeWidth={5} />
              <circle cx={46} cy={56} r={9} fill="#fff" stroke="#74B816" strokeWidth={4} />
              {gulp ? (
                <text textAnchor="middle" y={16} fontSize={46}>
                  😋
                </text>
              ) : (
                <motion.g key={chews} initial={{ scaleY: 0.7, scaleX: 1.15 }} animate={{ scaleY: 1, scaleX: 1 }} transition={{ type: "spring", stiffness: 500, damping: 10 }}>
                  <Crumbs n={chews} />
                </motion.g>
              )}
            </g>
            <g transform="translate(212 74)" pointerEvents="none">
              {Array.from({ length: CHEWS }, (_, i) => (
                <circle key={i} cx={(i % 4) * 42} cy={Math.floor(i / 4) * 38} r={14} fill={i < chews ? "#FF6B6B" : "#fff"} stroke="#C92A2A" strokeOpacity={i < chews ? 1 : 0.35} strokeWidth={3} />
              ))}
            </g>
            {chews === 0 && (
              <>
                <Arrow x={344} y={250} deg={90} color="#5C940D" />
                <Arrow x={56} y={250} deg={-90} color="#5C940D" />
              </>
            )}
            <g {...chewing} role="button" aria-label="위아래로 꼭꼭 씹기">
              <rect x={-200} y={-60} width={800} height={700} fill="transparent" />
            </g>
          </>
        )}

        {/* 4 씨앗 집 남기기 */}
        {s === 4 && (
          <>
            <Room kind="green" tableY={186} behind={<EatPet x={300} y={150} size={180} puff={lobes.length * 0.5} chew={lobes.length > 0 && !home} mood={home ? "cheer" : lobes.length ? "yummy" : "idle"} gaze={{ x: -0.8, y: 0.8 }} />} />
            <ellipse cx={PLATE[0] + 75} cy={PLATE[1] + 42} rx={82} ry={32} fill="#fff" stroke="#CED4DA" strokeWidth={4} />
            <ellipse cx={PLATE[0] + 75} cy={PLATE[1] + 38} rx={60} ry={20} fill="#F1F3F5" />
            <TargetGlow rect={bare ? PLATE : [CORE[0] - 104, CORE[1] - 70, 208, 156]} pad={4} />
            {home ? (
              <PopIn x={306} y={360} from={0.7}>
                <g transform="scale(.8)">
                  <SeedHouse mood="yum" wave />
                </g>
              </PopIn>
            ) : (
              <DragThing svg={svg} x={CORE[0]} y={CORE[1]} label="사과 씨앗 집" disabled={!bare} onDrop={dropCore}>
                {LOBES.map((l) => (lobes.includes(l.id) ? null : <Lobe key={l.id} right={l.id === 1} />))}
                <g
                  onClick={() => {
                    if (bare) return;
                    setKnock(knock + 1);
                    playSfx("knock");
                  }}
                >
                  <SeedHouse mood={knock && !bare ? "wow" : bare ? "yum" : "smile"} />
                </g>
                {LOBES.map((l) => (lobes.includes(l.id) ? null : <rect key={l.id} x={l.r[0]} y={l.r[1]} width={l.r[2]} height={l.r[3]} fill="transparent" onClick={() => eatLobe(l.id)} role="button" aria-label={l.id ? "사과 오른쪽 먹기" : "사과 왼쪽 먹기"} style={{ cursor: "pointer" }} />))}
              </DragThing>
            )}
            {knock > 0 && !bare && <Bubble key={knock} x={140} y={130} text="똑똑! 여긴 우리 집이야" tone="#8A4B16" />}
            {home && <Bubble x={286} y={264} text="잘 있을게! 고마워!" tone="#8A4B16" tail={14} />}
          </>
        )}

        {word.k > 0 && <SoundWord k={word.k} x={word.x} y={word.y} text={word.text} color="#E03131" size={34} />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${lobes.length}-${knock}-${chews > 0}`} delay={5} />}
      </svg>
      {s === 1 && <Choices items={SIZES} picked={size} onPick={choose} />}
    </LifeShell>
  );
}

const APPLE = "M0 -56 C22 -84 92 -74 92 -8 C92 50 54 92 24 88 Q0 80 -24 88 C-54 92 -92 50 -92 -8 C-92 -74 -22 -84 0 -56Z";

/** 통째 사과(가운데가 0,0). bite: 베어 문 자국, preview: 고른 만큼 점선 */
function Apple({ face, shine, bite, preview }: { face: "smile" | "wow" | "yum" | "shy"; shine: number; bite?: number; preview?: number }) {
  const id = useId().replace(/:/g, "");
  const at: Pt = [84, -30];
  return (
    <g>
      <ellipse cy={92} rx={66} ry={10} fill="#000" opacity={0.12} />
      <defs>
        <mask id={id}>
          <rect x={-120} y={-120} width={240} height={240} fill="#fff" />
          {bite && [-0.7, 0, 0.7].map((d) => <circle key={d} cx={at[0] - Math.abs(d) * -6} cy={at[1] + d * bite * 0.9} r={bite} fill="#000" />)}
        </mask>
        <radialGradient id={`${id}g`} cx="34%" cy="26%" r="85%">
          <stop offset="0%" stopColor="#FF9A8B" />
          <stop offset="45%" stopColor="#FA4B4B" />
          <stop offset="100%" stopColor="#C81E2B" />
        </radialGradient>
      </defs>
      {bite && <circle cx={at[0] - 4} cy={at[1]} r={bite + 13} fill="#FFF3C9" stroke="#E8C978" strokeWidth={2} clipPath={`path("${APPLE}")`} />}
      <path d="M0 -56 Q-2 -84 12 -100" stroke="#7A4F2B" strokeWidth={9} fill="none" strokeLinecap="round" />
      <path d="M8 -78 Q30 -106 58 -88 Q38 -64 8 -78Z" fill="#74B816" stroke="#4E7F0E" strokeWidth={3.5} strokeLinejoin="round" />
      <g mask={`url(#${id})`}>
        <path d={APPLE} fill={`url(#${id}g)`} stroke="#A51111" strokeWidth={4} strokeLinejoin="round" />
        <ellipse cx={-52} cy={-30} rx={13} ry={24} fill="#fff" opacity={0.3 + shine * 0.5} transform="rotate(24 -52 -30)" />
        <circle cx={-62} cy={8} r={6} fill="#fff" opacity={0.2 + shine * 0.5} />
      </g>
      {preview && <circle cx={at[0] - 6} cy={at[1]} r={preview + 6} fill="rgba(255,255,255,.55)" stroke="#fff" strokeWidth={5} strokeDasharray="9 7" />}
      <TinyFace y={12} x={-6} s={1.9} mood={face} />
    </g>
  );
}

/** 입속 조각: 한 덩이 → 점점 잘게 */
function Crumbs({ n }: { n: number }) {
  const count = n === 0 ? 1 : Math.min(18, 1 + n * 2);
  const r = Math.max(4.5, 25 - n * 3);
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const a = i * 2.4;
        const d = count === 1 ? 0 : Math.min(36, 9 + Math.sqrt(i) * 9);
        return (
          <g key={i} transform={`translate(${Math.cos(a) * d} ${Math.sin(a) * d}) rotate(${i * 47})`}>
            <path d={`M${-r} ${r * 0.3} Q0 ${-r * 1.3} ${r} ${r * 0.3} Q0 ${r} ${-r} ${r * 0.3}Z`} fill="#FFF3C9" stroke="#E8C978" strokeWidth={2} />
            <path d={`M${-r} ${r * 0.3} Q0 ${-r * 1.3} ${r} ${r * 0.3}`} fill="none" stroke="#FA5252" strokeWidth={Math.max(2, r * 0.25)} strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
}

/** 가운데를 뺀 옆 조각 */
function Lobe({ right }: { right: boolean }) {
  return (
    <g transform={`scale(${right ? 1 : -1} 1)`}>
      <path d="M22 -64 C54 -80 98 -62 98 -6 C98 48 62 90 26 86 Q42 12 22 -64Z" fill="#FA4B4B" stroke="#A51111" strokeWidth={4} strokeLinejoin="round" />
      <path d="M26 -52 C46 -58 74 -46 74 -4 C74 36 52 68 32 72 Q44 12 26 -52Z" fill="#FFF3C9" />
      <path d="M86 -30 Q92 -8 84 18" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.7} />
    </g>
  );
}

/** 씨앗 식구가 사는 가운데(씨앗마다 얼굴) */
function SeedHouse({ mood, wave = false }: { mood: "smile" | "wow" | "yum"; wave?: boolean }) {
  return (
    <g>
      <path d="M0 -62 Q-2 -86 12 -100" stroke="#7A4F2B" strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M8 -80 Q28 -106 54 -88 Q36 -66 8 -80Z" fill="#74B816" stroke="#4E7F0E" strokeWidth={3} strokeLinejoin="round" />
      <path d="M-32 -64 Q0 -46 32 -64 Q22 -30 18 0 Q22 40 36 82 Q0 70 -36 82 Q-22 40 -18 0 Q-22 -30 -32 -64Z" fill="#FFF3C9" stroke="#E0B65C" strokeWidth={4} strokeLinejoin="round" />
      <path d="M-32 -64 Q0 -46 32 -64 L28 -48 Q0 -34 -28 -48Z M-36 82 Q0 70 36 82 L31 66 Q0 56 -31 66Z" fill="#FA4B4B" />
      {(
        [
          [-7, -14, -14],
          [8, 14, 12],
          [-6, 40, -8],
        ] as [number, number, number][]
      ).map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <Loop to={wave ? { y: [0, -6, 0], rotate: [-12, 12, -12] } : { y: [0, 0, 0] }} dur={0.6 + i * 0.12}>
            <path d="M0 -17 C15 -4 14 13 0 14 C-14 13 -15 -4 0 -17Z" fill="#8A4B16" stroke="#5C2E08" strokeWidth={2} />
            <g>
              <circle cx={-4} cy={0} r={2.7} fill="#fff" />
              <circle cx={4} cy={0} r={2.7} fill="#fff" />
              <circle cx={-4} cy={0} r={1.4} fill="#2B2140" />
              <circle cx={4} cy={0} r={1.4} fill="#2B2140" />
              {mood === "wow" ? <circle cy={7} r={2.2} fill="#2B2140" /> : <path d="M-3 6 Q0 9.5 3 6" stroke="#fff" strokeWidth={1.8} fill="none" strokeLinecap="round" />}
            </g>
          </Loop>
        </g>
      ))}
    </g>
  );
}
