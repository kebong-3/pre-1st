"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { SvgHint, TargetGlow, useSvgDrag } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { useLater, type Pt } from "./eat/hands";
import { BigSpoon, BowlBack, BowlFront, BringThing, Bubble, Choices, EatPet, Friend, Loop, PopIn, Room, SoundWord, TinyFace, roomBg } from "./eat/scene";

const game = LIFE_BY_ID.get("spicy")!;
const SOUP = "#FF6B4A";
const LINE = "#D9480F";
const HOW = [
  { id: "drop", emoji: "💧", label: "혀끝에 콕", s: 0.5, red: 0.4 },
  { id: "half", emoji: "🥄", label: "반 숟가락", s: 0.75, red: 0.7 },
  { id: "full", emoji: "🍲", label: "한 숟가락", s: 1, red: 1 },
];
const WORDS = [
  { id: "hot", emoji: "🌶️", label: "매워요!", line: "저는 조금 매워요!" },
  { id: "water", emoji: "💧", label: "물 주세요", line: "물 주세요!" },
  { id: "stop", emoji: "✋", label: "그만 먹을래요", line: "이만큼만 먹을래요!" },
];
const BLOWS = 3;
const GHOSTS: Pt[] = [
  [158, 196],
  [206, 164],
  [252, 200],
];
const MOUTH2: Pt = [108, 190];
const MOUTH3: Pt = [200, 206];
const FOODS: { id: string; name: string; x: number }[] = [
  { id: "rice", name: "밥", x: 70 },
  { id: "milk", name: "우유", x: 200 },
  { id: "water", name: "물", x: 330 },
];

/**
 * 조금 매운 맛.
 * 0 얼마나 맛볼지 고르기 → 1 옆으로 슥슥 불기(김 유령 도망) → 2 맛보기(매콤이 불 재채기에 식빵이 노릇) → 3 달래기 → 4 말하기
 */
export default function SpicyGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const later = useLater();
  const [word, setWord] = useState({ k: 0, text: "", x: 0, y: 0 });
  const say = (text: string, x: number, y: number) => setWord((w) => ({ k: w.k + 1, text, x, y }));

  const [how, setHow] = useState<string | null>(null);
  const amount = HOW.find((h) => h.id === how) ?? HOW[0];
  const choose = (id: string) => {
    if (s !== 0 || how) return;
    setHow(id);
    playSfx("pop");
    flow.next(1600);
  };

  const [blows, setBlows] = useState(0);
  const br = useRef({ n: 0, x: 0, t: 0 });
  const blow = () => {
    const m = br.current;
    const now = performance.now();
    if (m.n >= BLOWS || now - m.t < 380) return false;
    m.t = now;
    m.n += 1;
    setBlows(m.n);
    playSfx("whoosh");
    say(["후우~", "후우우~", "후우우우!"][m.n - 1], 128, 262);
    if (m.n >= BLOWS) flow.next(2100);
    return true;
  };
  const wind = useSvgDrag(svg, {
    disabled: s !== 1 || blows >= BLOWS,
    onStart: (p) => {
      br.current.x = p.x;
    },
    onMove: (p) => {
      if (Math.abs(p.x - br.current.x) > 84) {
        br.current.x = p.x;
        blow();
      }
    },
    onEnd: (p) => {
      if (Math.hypot(p.dx, p.dy) < 9) blow();
    },
  });

  const [near, setNear] = useState(0);
  const [taste, setTaste] = useState<"no" | "in" | "hot" | "fire">("no");
  const sip = () => {
    if (s !== 2 || taste !== "no") return;
    setTaste("in");
    playSfx("slurp");
    say("호로록!", 108, 112);
    later(() => {
      setTaste("hot");
      playSfx("boing");
    }, 650);
    later(() => {
      setTaste("fire");
      playSfx("fire");
      say("에취!", 316, 398);
    }, 1500);
    flow.next(3900);
  };

  const [fed, setFed] = useState<string[]>([]);
  const [near3, setNear3] = useState(0);
  const heat = Math.max(0, 1 - fed.length * 0.5);
  const feed = (id: string) => {
    if (s !== 3 || fed.length >= 2) return;
    const n = [...fed, id];
    setFed(n);
    playSfx(id === "rice" ? "nom" : "gulp");
    say(id === "rice" ? "냠냠!" : "꿀꺽꿀꺽!", 322, 150);
    later(() => playSfx("splash"), 350);
    if (n.length >= 2) flow.next(2200);
    else later(() => speak("불이 작아졌다! 한 번 더!", "ko-KR", {}, "maekom"), 900);
  };

  const [told, setTold] = useState<string | null>(null);
  const [truth, setTruth] = useState(false);
  const tell = (id: string) => {
    if (s !== 4 || told) return;
    setTold(id);
    playSfx("pop");
    speak(WORDS.find((w) => w.id === id)!.line, "ko-KR");
    later(() => {
      setTruth(true);
      playSfx("boing");
    }, 1500);
    flow.next(3600);
  };

  const help = () => {
    if (s === 0) choose("drop");
    else if (s === 1) {
      br.current.n = BLOWS;
      setBlows(BLOWS);
      playSfx("whoosh");
      flow.next();
    } else if (s === 2) sip();
    else if (s === 3) {
      setFed(["rice", "water"]);
      playSfx("gulp");
      flow.next();
    } else if (s === 4) tell("water");
  };

  const hint: { from: Pt; to?: Pt } | null =
    s === 1 && blows < BLOWS ? { from: [110, 300], to: [300, 300] } : s === 2 && taste === "no" ? { from: [212, 400], to: MOUTH2 } : s === 3 && fed.length < 2 ? { from: [fed.includes("rice") ? 330 : 70, 400], to: MOUTH3 } : null;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg={roomBg("pink")}>
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full overflow-visible" preserveAspectRatio="xMidYMid meet" role="img" aria-label="조금 매운 국물">
        {s === 0 && (
          <>
            <Room kind="pink" tableY={226} window={false} behind={<><EatPet x={104} y={182} size={190} mood={how ? "proud" : "curious"} gaze={{ x: 0.8, y: 0.8 }} /><Friend id="maekom" x={306} y={236} size={156} mood="cheer" /></>} />
            <BowlBack x={200} y={262} w={150} />
            <ellipse cx={200} cy={263} rx={64} ry={17} fill={SOUP} />
            <BowlFront x={200} y={262} w={150} h={62}>
              <TinyFace x={200} y={294} s={1.4} mood={how ? "yum" : "smile"} />
            </BowlFront>
            {how && (
              <PopIn x={200} y={222}>
                <g transform="scale(1.1)">
                  <Sip s={amount.s} mood="wow" />
                </g>
              </PopIn>
            )}
          </>
        )}

        {s === 1 && (
          <>
            <Room kind="pink" tableY={250} window={false} behind={<EatPet x={78} y={206} size={196} mood={blows >= BLOWS ? "cheer" : "idle"} puff={blows >= BLOWS ? 0 : 0.8} open={blows >= BLOWS ? 0 : 0.14} gaze={{ x: 1, y: 0.6 }} />} />
            <BigSpoon x={214} y={318}>
              <Sip s={amount.s} mood={blows >= BLOWS ? "yum" : "dizzy"} />
            </BigSpoon>
            {GHOSTS.map(([x, y], i) => (
              <motion.g key={i} initial={false} animate={i < blows ? { x: 330, y: -70, opacity: 0, rotate: 50 } : { x: 0, y: 0, opacity: 1, rotate: 0 }} transition={{ duration: 0.9 }} pointerEvents="none">
                <Loop to={{ y: [0, -9, 0] }} dur={1.2} delay={i * 0.2}>
                  <g transform={`translate(${x + 20} ${y + 48})`}>
                    <path d="M-28 34 Q-34 -30 0 -32 Q34 -30 28 34 Q18 22 10 34 Q0 22 -10 34 Q-18 22 -28 34Z" fill="#fff" stroke="#ADB5BD" strokeWidth={3.5} strokeLinejoin="round" />
                    <TinyFace y={-4} s={1.2} mood={blows ? "wow" : "smile"} />
                  </g>
                </Loop>
              </motion.g>
            ))}
            {blows > 0 && (
              <motion.g key={blows} initial={{ opacity: 0, x: -30 }} animate={{ opacity: [0, 1, 0], x: 90 }} transition={{ duration: 0.8 }} pointerEvents="none">
                <path d="M120 214 H210 q22 0 18 -18 M110 236 H240 M130 258 H222 q20 0 18 18" fill="none" stroke="#74C0FC" strokeWidth={7} strokeLinecap="round" />
              </motion.g>
            )}
            <g {...wind} role="button" aria-label="옆으로 후후 불기">
              <rect x={-200} y={-60} width={800} height={700} fill="transparent" />
            </g>
          </>
        )}

        {s === 2 && (
          <>
            <Room
              kind="pink"
              tableY={236}
              window={false}
              behind={
                <>
                  <EatPet x={MOUTH2[0]} y={MOUTH2[1]} size={214} open={taste === "no" ? near * 0.7 : taste === "hot" ? 0.5 : 0} red={taste === "hot" || taste === "fire" ? amount.red : 0} mood={taste === "hot" ? "surprised" : taste === "fire" ? "giggle" : taste === "in" ? "yummy" : "idle"} gaze={{ x: 0.5, y: 0.9 }} />
                  <Friend id="maekom" x={316} y={246} size={164} mood={taste === "fire" ? "surprised" : taste === "hot" ? "dizzy" : "happy"} />
                </>
              }
            />
            <ellipse cx={318} cy={342} rx={62} ry={17} fill="#fff" stroke="#CED4DA" strokeWidth={4} />
            <Bread toast={taste === "fire"} />
            {taste === "fire" && (
              <g transform="translate(316 214)" pointerEvents="none">
                <motion.g initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: [0.2, 1.1, 1, 0.2], opacity: [0, 1, 1, 0] }} transition={{ duration: 1.1 }}>
                  <path d="M0 -8 Q-42 30 -30 62 Q-22 88 0 90 Q22 88 30 62 Q42 30 0 -8Z" fill="#FF922B" stroke="#E8590C" strokeWidth={4} strokeLinejoin="round" />
                  <path d="M0 24 Q-20 46 -14 64 Q-8 76 0 76 Q8 76 14 64 Q20 46 0 24Z" fill="#FFE066" />
                </motion.g>
              </g>
            )}
            {taste === "no" && (
              <BringThing svg={svg} x={140} y={346} target={MOUTH2} r={48} label="국물 숟가락" onNear={setNear} onArrive={sip}>
                <circle r={50} fill="transparent" />
                <rect x={20} y={20} width={120} height={90} fill="transparent" />
                <BigSpoon x={0} y={0}>
                  <Sip s={amount.s} mood={near > 0.4 ? "wow" : "smile"} />
                </BigSpoon>
              </BringThing>
            )}
            {taste === "fire" && <Bubble x={176} y={288} text="노릇노릇! 토스트 됐네?" tail={90} tone="#8A4B16" />}
            {taste === "no" && <TargetGlow rect={[MOUTH2[0] - 42, MOUTH2[1] - 32, 84, 66]} />}
          </>
        )}

        {s === 3 && (
          <>
            <Room kind="pink" tableY={262} window={false} behind={<EatPet x={MOUTH3[0]} y={MOUTH3[1]} size={260} open={fed.length >= 2 ? 0 : Math.max(0.35, near3 * 0.8)} red={heat * amount.red} mood={fed.length >= 2 ? "love" : "idle"} gaze={{ x: 0, y: 0.8 }} />} />
            {heat > 0 && (
              <g transform={`translate(${MOUTH3[0]} ${MOUTH3[1] + 12}) scale(${0.45 + heat * 0.45})`} pointerEvents="none">
                <Loop to={{ scale: [1, 1.15, 0.95, 1], rotate: [-5, 5, -5] }} dur={0.5}>
                  <path d="M0 -30 Q8 -10 22 0 Q30 26 0 32 Q-30 26 -22 0 Q-16 -6 -12 -16 Q-6 -10 0 -30Z" fill="#FF922B" stroke="#E8590C" strokeWidth={3.5} strokeLinejoin="round" />
                  <TinyFace y={12} s={1} mood={heat < 1 ? "wow" : "smile"} />
                </Loop>
              </g>
            )}
            {fed.length > 0 && (
              <PopIn key={fed.length} x={92} y={170}>
                <path d="M-22 14 Q-34 12 -30 -2 Q-26 -14 -12 -10 Q-4 -26 12 -18 Q32 -18 28 0 Q34 14 18 14Z" fill="#fff" stroke="#ADB5BD" strokeWidth={3} />
                <text y={5} textAnchor="middle" fontSize={16} fill="#495057" fontFamily="var(--font-display)">
                  치익
                </text>
              </PopIn>
            )}
            {FOODS.map((f) => (
              <g key={f.id}>
                <ellipse cx={f.x} cy={432} rx={50} ry={11} fill="#000" opacity={0.08} />
                <BringThing key={fed.filter((x) => x === f.id).length} svg={svg} x={f.x} y={390} target={MOUTH3} r={58} label={f.name} disabled={fed.length >= 2} onNear={setNear3} onArrive={() => feed(f.id)}>
                  <rect x={-56} y={-64} width={112} height={122} fill="transparent" />
                  <Soother id={f.id} />
                </BringThing>
                <text x={f.x} y={464} textAnchor="middle" fontSize={20} fill="#495057" fontFamily="var(--font-display)">
                  {f.name}
                </text>
              </g>
            ))}
            {fed.length < 2 && <TargetGlow rect={[MOUTH3[0] - 48, MOUTH3[1] - 32, 96, 76]} />}
          </>
        )}

        {s === 4 && (
          <>
            <Room kind="pink" tableY={300} window={false} behind={<><EatPet x={112} y={252} size={206} mood={told ? "proud" : "happy"} open={0} /><Friend id="maekom" x={296} y={308} size={186} mood={truth ? "shy" : told ? "surprised" : "happy"} /></>} />
            {told && !truth && <Bubble x={130} y={158} text={WORDS.find((w) => w.id === told)!.line} size={22} tone="#C92A2A" />}
            {truth && <Bubble x={270} y={148} text="사실은… 나도 매워!" size={21} tail={24} tone="#E8590C" />}
          </>
        )}

        {word.k > 0 && <SoundWord k={word.k} x={word.x} y={word.y} text={word.text} color={s === 1 ? "#1971C2" : "#E8590C"} size={32} />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${blows}-${fed.length}`} delay={5} />}
      </svg>
      {s === 0 && <Choices items={HOW} picked={how} onPick={choose} />}
      {s === 4 && <Choices items={WORDS} picked={told} onPick={tell} />}
    </LifeShell>
  );
}

/** 숟가락에 담긴 국물(고른 만큼) */
function Sip({ s, mood }: { s: number; mood: "smile" | "wow" | "yum" | "dizzy" }) {
  return (
    <g transform={`scale(${0.55 + s * 0.6})`}>
      <path d="M-27 0 Q-27 -20 0 -21 Q27 -20 27 0 Q0 15 -27 0Z" fill={SOUP} stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
      <TinyFace y={-6} s={0.95} mood={mood} />
    </g>
  );
}

/** 불 재채기에 노릇해지는 식빵 */
function Bread({ toast }: { toast: boolean }) {
  return (
    <g transform="translate(318 312)" pointerEvents="none">
      <Loop to={toast ? { y: [0, -14, 0] } : {}} dur={0.5}>
        <path d="M-34 26 V-6 Q-46 -14 -38 -26 Q-30 -36 0 -36 Q30 -36 38 -26 Q46 -14 34 -6 V26 Q0 32 -34 26Z" fill={toast ? "#E8A04C" : "#FFF3D6"} stroke={toast ? "#8A4B16" : "#D9A866"} strokeWidth={5} strokeLinejoin="round" style={{ transition: "fill .7s .3s, stroke .7s .3s" }} />
        <TinyFace y={-4} s={1.3} mood={toast ? "yum" : "smile"} />
      </Loop>
    </g>
  );
}

/** 입속 불을 끄는 세 가지 */
function Soother({ id }: { id: string }) {
  if (id === "rice")
    return (
      <g>
        <path d="M-40 -2 Q-44 -26 -22 -30 Q-10 -46 8 -38 Q30 -42 34 -22 Q44 -14 40 0Z" fill="#fff" stroke="#CED4DA" strokeWidth={3.5} />
        <path d="M-48 -2 H48 Q46 40 18 44 H-18 Q-46 40 -48 -2Z" fill="#74C0FC" stroke="#1C7ED6" strokeWidth={4} strokeLinejoin="round" />
        <TinyFace y={18} s={1.2} mood="smile" />
      </g>
    );
  if (id === "milk")
    return (
      <g>
        <path d="M-30 -22 L-18 -50 H18 L30 -22 V40 Q0 48 -30 40Z" fill="#fff" stroke="#4DABF7" strokeWidth={4} strokeLinejoin="round" />
        <path d="M-30 -22 H30 M-18 -50 L-10 -22" stroke="#4DABF7" strokeWidth={4} />
        <path d="M-28 -2 H28 V26 Q0 34 -28 26Z" fill="#A5D8FF" />
        <TinyFace y={10} s={1.2} mood="smile" />
      </g>
    );
  return (
    <g>
      <path d="M-32 -42 H32 L25 42 Q0 50 -25 42Z" fill="#E7F5FF" stroke="#74C0FC" strokeWidth={4} strokeLinejoin="round" />
      <path d="M-29 -18 Q-14 -26 0 -18 T29 -18 L24 39 Q0 46 -24 39Z" fill="#74C0FC" />
      <TinyFace y={8} s={1.2} mood="smile" />
    </g>
  );
}
