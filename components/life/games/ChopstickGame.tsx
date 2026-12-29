"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { SvgHint, TargetGlow, inRect, useSvgDrag, type SvgDragInfo } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { clamp, useFeed, useLater, type Pt, type Rect } from "./eat/hands";
import { BigSpoon, BowlBack, BowlFront, Bubble, DragThing, EatPet, Friend, Loop, Paw, PopIn, Room, Rot, SoundWord, TinyFace, roomBg } from "./eat/scene";

const game = LIFE_BY_ID.get("chopstick")!;
/** 숟가락 한가운데(잡는 곳) */
const MID: Rect = [180, 196, 100, 70];
const SPOON_ALL: Rect = [40, 190, 330, 90];
const RICE: Rect = [38, 262, 124, 56];
const MOUTH: Pt = [282, 168];
const DISH: Rect = [128, 292, 100, 50];
/** 콩이 입 자리 */
const KONGI: Pt = [66, 178];
/** 젓가락을 쥔 자리 */
const HOLD: Pt = [312, 286];

/**
 * 어른 수저로 밥 먹기.
 * 0 숟가락 가운데 잡기 → 1 밥 떠서 입까지 → 2 위 젓가락만 까딱 → 3 콩 집기(처음엔 데굴데굴 콩이 볼로)
 */
export default function ChopstickGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const later = useLater();

  const [held, setHeld] = useState(false);
  const [teeter, setTeeter] = useState({ k: 0, dir: 1 });
  const [puff, setPuff] = useState(0);
  const [word, setWord] = useState({ k: 0, text: "", x: 200, y: 100 });
  const say = (text: string, x: number, y: number) => setWord((w) => ({ k: w.k + 1, text, x, y }));

  /* 0 가운데 잡기 */
  const grab = () => {
    if (s !== 0 || held) return;
    setHeld(true);
    playSfx("ding");
    flow.next();
  };
  const dropHand = (p: SvgDragInfo) => {
    if (inRect(p, MID, 22)) return grab();
    if (inRect(p, SPOON_ALL, 20)) {
      setTeeter((t) => ({ k: t.k + 1, dir: p.x < 230 ? 1 : -1 }));
      flow.miss("끝을 잡으니까 시소처럼 흔들흔들! 한가운데를 잡아 볼까?");
    } else flow.miss("손을 긴 숟가락 한가운데에 놓아 보자.");
  };

  /* 1 밥 떠먹기 */
  const [grains, setGrains] = useState<{ id: number; x: number }[]>([]);
  const rice = useFeed(svg, {
    active: s === 1,
    home: [196, 352],
    food: RICE,
    mouth: MOUTH,
    count: 2,
    onLoad: () => playSfx("pop"),
    onBite: (i) => {
      playSfx("nom");
      setPuff(i === 0 ? 0.45 : 1);
      say(i === 0 ? "앙!" : "아아앙!", 282, 96);
    },
    onDone: () => {
      playSfx("gulp");
      flow.next();
      later(() => setPuff(0), 2600);
    },
    onEmpty: () => speak("어, 숟가락이 비었네? 밥을 먼저 떠 볼까?", "ko-KR", {}, "nabi"),
    onShake: () => {
      playSfx("boing");
      setGrains((g) => (g.length >= 3 ? g : [...g, { id: g.length, x: 180 + g.length * 46 }]));
      speak("앗, 밥알이 폴짝! 살살 옮겨 볼까?", "ko-KR", {}, "nabi");
    },
  });

  /* 2 위 젓가락만 까딱 */
  const [open, setOpen] = useState(0);
  const [clicks, setClicks] = useState(0);
  const [snore, setSnore] = useState(0);
  const beat = useRef({ up: false, n: 0, y: 0 });
  const click = () => {
    const b = beat.current;
    b.up = false;
    if (b.n >= 3) return;
    b.n += 1;
    setClicks(b.n);
    playSfx("click");
    say(["딱!", "딱딱!", "딱딱딱!"][b.n - 1], 80, 236);
    if (b.n >= 3) {
      flow.next(2100);
      later(() => playSfx("boing"), 350);
    }
  };
  const flick = useSvgDrag(svg, {
    disabled: s !== 2 || clicks >= 3,
    onMove: ({ dy }) => {
      const o = clamp(-dy / 75);
      setOpen(o);
      if (o > 0.55) beat.current.up = true;
      else if (o < 0.22 && beat.current.up) click();
    },
    onEnd: ({ dx, dy }) => {
      if (Math.hypot(dx, dy) < 9) {
        setOpen(1);
        later(() => {
          setOpen(0);
          click();
        }, 260);
        return;
      }
      setOpen(0);
      if (beat.current.up) click();
    },
  });
  const sleepy = useSvgDrag(svg, {
    disabled: s !== 2 || clicks >= 3,
    onStart: () => {
      playSfx("squeak");
      setSnore((n) => n + 1);
    },
  });

  /* 3 콩 집기 */
  const slipped = useRef(false);
  const [roll, setRoll] = useState<Pt | null>(null);
  const [kongi, setKongi] = useState(0);
  const bean = useFeed(svg, {
    active: s === 3,
    home: [236, 334],
    food: DISH,
    mouth: MOUTH,
    count: 1,
    onLoad: () => {
      playSfx("click");
      say("집었다!", 150, 250);
    },
    onCarry: (t, _i, at) => {
      if (slipped.current || t < 0.42) return false;
      slipped.current = true;
      setRoll(at);
      playSfx("boing");
      later(() => playSfx("bounce"), 420);
      later(() => {
        setKongi(1);
        playSfx("nom");
        say("쏙!", 78, 120);
        speak("콩이 데굴데굴! 콩이 볼로 쏙 들어갔네. 하나 더 집어 볼까?", "ko-KR", {}, "nabi");
      }, 1450);
      return true;
    },
    onBite: () => {
      playSfx("nom");
      setPuff(0.7);
      say("쏙!", 282, 96);
    },
    onDone: () => {
      setKongi(2);
      playSfx("yay");
      flow.next();
    },
    onEmpty: () => speak("젓가락이 비었네? 콩을 먼저 집어 볼까?", "ko-KR", {}, "nabi"),
  });

  const help = () => {
    if (s === 0) grab();
    else if (s === 1) {
      setPuff(1);
      playSfx("nom");
      flow.next();
      later(() => setPuff(0), 2600);
    } else if (s === 2) {
      beat.current.n = 3;
      setClicks(3);
      flow.next(2100);
    } else if (s === 3) {
      setPuff(0.7);
      setKongi(2);
      playSfx("nom");
      flow.next();
    }
  };

  const feeding = s === 1 ? rice : s === 3 ? bean : null;
  const hint: { from: Pt; to?: Pt } | null =
    s === 0 && !held
      ? { from: [200, 392], to: [230, 236] }
      : s === 1 && rice.bites < 2
        ? { from: [rice.x + 82, rice.y + 62], to: rice.loaded ? MOUTH : [100, 288] }
        : s === 2 && clicks < 3
          ? { from: [220, 262], to: [220, 180] }
          : s === 3 && bean.bites < 1
            ? { from: [bean.x + 96, bean.y + 50], to: bean.loaded ? MOUTH : [178, 312] }
            : null;

  const pet = (
    <EatPet
      x={s === 0 ? 200 : MOUTH[0]}
      y={s === 0 ? 122 : MOUTH[1]}
      size={s === 0 ? 170 : 196}
      open={feeding?.near ?? 0}
      gaze={feeding?.gaze ?? { x: 0, y: 1 }}
      puff={puff}
      chew={puff > 0}
      mood={s === 0 ? (held ? "proud" : teeter.k ? "surprised" : "curious") : puff > 0 ? "yummy" : roll && kongi === 0 ? "surprised" : s === 2 && clicks >= 3 ? "giggle" : "idle"}
    />
  );

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg={roomBg("lunch")}>
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full overflow-visible" preserveAspectRatio="xMidYMid meet" role="img" aria-label="급식실 식탁">
        <Room
          kind="lunch"
          tableY={s === 0 ? 156 : 206}
          window={s !== 3}
          behind={
            <>
              {pet}
              {s === 3 && (
                <Friend id="kongi" x={KONGI[0]} y={226} size={150} mood={kongi === 2 ? "cheer" : kongi ? "yummy" : roll ? "surprised" : "curious"}>
                  {kongi > 0 &&
                    [70, 170].map((cx, i) => (
                      <motion.circle key={cx} cx={cx} cy={160} initial={{ r: 6 }} animate={{ r: i ? 32 : 24 }} transition={{ type: "spring", stiffness: 260, damping: 8 }} fill="#FFF3B0" stroke="#EDB92E" strokeWidth={3} />
                    ))}
                </Friend>
              )}
            </>
          }
        />

        {/* 0 긴 숟가락과 내 손 */}
        {s === 0 && (
          <>
            <g transform="translate(230 232)">
              <motion.g key={teeter.k} animate={teeter.k && !held ? { rotate: [0, 17 * teeter.dir, -13 * teeter.dir, 8 * teeter.dir, 0] } : { rotate: 0 }} transition={{ duration: 1 }} style={{ transformBox: "view-box", transformOrigin: "0px 0px" }}>
                <LongSpoon />
              </motion.g>
            </g>
            {!held && (
              <g pointerEvents="none">
                <Loop to={{ opacity: [0.45, 1, 0.45] }} dur={1.4}>
                  <rect x={MID[0]} y={MID[1]} width={MID[2]} height={MID[3]} rx={34} fill="none" stroke="#FF922B" strokeWidth={5} strokeDasharray="10 9" />
                </Loop>
                <text x={230} y={296} textAnchor="middle" fontSize={20} fill="#C2570C" fontFamily="var(--font-display)">
                  한가운데
                </text>
              </g>
            )}
            <rect x={MID[0]} y={MID[1]} width={MID[2]} height={MID[3]} fill="transparent" onClick={grab} />
            {held ? (
              <PopIn x={232} y={238}>
                <Paw scale={1.25} />
              </PopIn>
            ) : (
              <DragThing svg={svg} x={200} y={388} label="내 손" onDrop={dropHand}>
                <circle r={52} fill="#fff" opacity={0.55} />
                <Paw scale={1.25} />
              </DragThing>
            )}
            <TargetGlow rect={MID} />
          </>
        )}

        {/* 1 밥 떠먹기 */}
        {s === 1 && (
          <>
            <BowlBack x={100} y={296} w={140} color="#FFF" line="#74C0FC" />
            <g transform="translate(100 294)">
              <motion.path initial={false} animate={{ scaleY: 1 - rice.bites * 0.28 - (rice.loaded ? 0.12 : 0) }} style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }} d="M-62 2 Q-58 -26 -34 -32 Q-20 -52 4 -46 Q30 -52 40 -30 Q60 -24 62 2 Q0 24 -62 2Z" fill="#FFFDF6" stroke="#EADFC8" strokeWidth={3} />
              {[-30, -8, 14, 34].map((x, i) => (
                <ellipse key={x} cx={x} cy={-12 - (i % 2) * 10} rx={6} ry={3.4} fill="#fff" stroke="#EADFC8" strokeWidth={1.5} transform={`rotate(${i * 40} ${x} ${-12 - (i % 2) * 10})`} />
              ))}
            </g>
            <BowlFront x={100} y={296} w={140} h={66} color="#A5D8FF" line="#4DABF7">
              <TinyFace x={100} y={332} s={1.1} mood={rice.loaded ? "yum" : "smile"} />
            </BowlFront>
            {grains.map((g) => (
              <PopIn key={g.id} x={g.x} y={424 - (g.id % 2) * 22}>
                <Loop to={{ y: [0, -7, 0] }} dur={0.9 + g.id * 0.2}>
                  <ellipse rx={17} ry={11} fill="#fff" stroke="#EADFC8" strokeWidth={2.5} />
                  <TinyFace s={0.55} y={-2} />
                </Loop>
              </PopIn>
            ))}
            <TargetGlow rect={rice.loaded ? [MOUTH[0] - 42, MOUTH[1] - 34, 84, 68] : RICE} />
            <g {...rice.drag} role="button" aria-label="숟가락">
              <BigSpoon x={rice.x} y={rice.y} tilt={rice.tilt}>
                {rice.loaded && <path d="M-24 0 Q-26 -20 -8 -24 Q6 -34 18 -20 Q28 -12 23 2 Q0 12 -24 0Z" fill="#FFFDF6" stroke="#EADFC8" strokeWidth={2.5} />}
              </BigSpoon>
            </g>
          </>
        )}

        {/* 2 까딱까딱 */}
        {s === 2 && (
          <>
            {/* 잠꾸러기 아래 젓가락 */}
            <g {...sleepy} role="button" aria-label="아래 젓가락">
              <motion.g key={snore} animate={snore ? { x: [0, -4, 4, -2, 0] } : {}} transition={{ duration: 0.4 }}>
                <g transform={`translate(${HOLD[0]} ${HOLD[1] + 22}) rotate(-7)`}>
                  <Stick color="#C98B4B" light="#E0AC73" mood="sleep" face={-186} />
                </g>
              </motion.g>
              <rect x={-60} y={300} width={420} height={96} fill="transparent" />
            </g>
            <g transform="translate(44 384)" pointerEvents="none">
              <Loop to={{ y: [0, -10, 0], opacity: [0.3, 1, 0.3] }} dur={2}>
                <text fontSize={24} fill="#7C6CF0" fontFamily="var(--font-display)">
                  쿨쿨
                </text>
              </Loop>
            </g>
            {snore > 0 && clicks < 3 && <Bubble key={snore} x={130} y={404} text="나는 가만히 잘래…" tone="#5F3DC4" />}
            {/* 까딱이 위 젓가락 */}
            <g {...flick} role="button" aria-label="위 젓가락 까딱">
              <Rot deg={open * 24} x={HOLD[0]} y={HOLD[1]}>
                <g transform={`translate(${HOLD[0]} ${HOLD[1] - 6}) rotate(1)`}>
                  <Stick color="#E8590C" light="#FF922B" mood={open > 0.4 ? "wow" : "smile"} face={-84} />
                </g>
              </Rot>
              <rect x={-100} y={60} width={600} height={236} fill="transparent" />
            </g>
            <g transform={`translate(${HOLD[0] + 6} ${HOLD[1] + 8})`} pointerEvents="none">
              <Paw scale={1.35} />
            </g>
            {/* 몇 번 까딱했나 */}
            <g pointerEvents="none">
              {[0, 1, 2].map((i) => (
                <circle key={i} cx={164 + i * 36} cy={444} r={12} fill={i < clicks ? "#FFD43B" : "#fff"} stroke="#E8A33D" strokeWidth={3} />
              ))}
            </g>
            {clicks >= 3 && (
              <PopIn x={86} y={392}>
                <Loop to={{ rotate: [-8, 8, -8] }} dur={0.4}>
                  <text textAnchor="middle" fontSize={72}>
                    🦀
                  </text>
                </Loop>
              </PopIn>
            )}
            {clicks >= 3 && <Bubble x={120} y={314} text="어? 나도 집게인데!" tail={-20} tone="#C92A2A" />}
          </>
        )}

        {/* 3 콩 집기 */}
        {s === 3 && (
          <>
            <ellipse cx={178} cy={326} rx={76} ry={28} fill="#fff" stroke="#CED4DA" strokeWidth={3} />
            <ellipse cx={178} cy={322} rx={58} ry={18} fill="#F1F3F5" />
            {(
              [
                [150, 316],
                [174, 324],
                [198, 316],
                [212, 326],
                [162, 304],
                [186, 304],
              ] as Pt[]
            )
              .slice(0, 6 - kongi - (bean.loaded ? 1 : 0))
              .map(([x, y], i) => (
                <Bean key={i} x={x} y={y} />
              ))}
            {roll && kongi === 0 && (
              <motion.g
                initial={{ x: roll[0], y: roll[1], rotate: 0 }}
                animate={{ x: [roll[0], roll[0] - 18, roll[0] - 60, 120, 92, KONGI[0]], y: [roll[1], 372, 330, 372, 300, KONGI[1]], rotate: -1080 }}
                transition={{ duration: 1.45, times: [0, 0.25, 0.42, 0.62, 0.84, 1] }}
                pointerEvents="none"
              >
                <Bean x={0} y={0} s={1.3} face="dizzy" />
              </motion.g>
            )}
            <TargetGlow rect={bean.loaded ? [MOUTH[0] - 42, MOUTH[1] - 34, 84, 68] : DISH} />
            <g {...bean.drag} role="button" aria-label="젓가락">
              <Chopsticks x={bean.x} y={bean.y} closed={bean.loaded}>
                {bean.loaded && <Bean x={0} y={2} s={1.3} face="wow" />}
              </Chopsticks>
            </g>
          </>
        )}

        {word.k > 0 && <SoundWord k={word.k} x={word.x} y={word.y} text={word.text} />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${teeter.k}-${rice.bites}${rice.loaded}-${clicks}-${bean.loaded}${kongi}`} delay={5} />}
      </svg>
    </LifeShell>
  );
}

/** 가로로 누운 긴 숟가락(가운데가 0,0) */
function LongSpoon() {
  return (
    <g>
      <ellipse cx={0} cy={26} rx={170} ry={7} fill="#000" opacity={0.1} />
      <path d="M-104 -7 Q-40 -4 40 -7 L136 -13 Q152 0 136 13 L40 7 Q-40 4 -104 7Z" fill="#DDE5EC" stroke="#94A3B3" strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M-70 -1 H124" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
      <ellipse cx={-142} rx={46} ry={28} fill="#E9EEF3" stroke="#94A3B3" strokeWidth={3.5} />
      <ellipse cx={-142} cy={2} rx={34} ry={18} fill="#C5D0DA" />
      <ellipse cx={-156} cy={-6} rx={11} ry={5} fill="#fff" opacity={0.8} />
    </g>
  );
}

/** 얼굴 달린 젓가락 한 짝(쥔 곳이 0,0, 끝은 왼쪽) */
function Stick({ color, light, mood, face }: { color: string; light: string; mood: "sleep" | "smile" | "wow"; face: number }) {
  return (
    <g>
      <path d="M-252 -5 L60 -15 Q72 0 60 15 L-252 5 Q-258 0 -252 -5Z" fill={color} stroke="#8A4B16" strokeWidth={3} strokeLinejoin="round" />
      <path d="M-240 -2 L50 -9" stroke={light} strokeWidth={4} strokeLinecap="round" />
      <g transform={`translate(${face} 0)`}>
        <circle r={27} fill={light} stroke="#8A4B16" strokeWidth={3} />
        <TinyFace y={-3} mood={mood} />
        {mood === "sleep" && (
          <g>
            <path d="M-24 -13 Q-2 -56 34 -30 Q26 -14 22 -12 Q-2 -24 -24 -13Z" fill="#91A7FF" stroke="#4C6EF5" strokeWidth={3} strokeLinejoin="round" />
            <circle cx={36} cy={-28} r={8} fill="#fff" stroke="#4C6EF5" strokeWidth={2.5} />
          </g>
        )}
      </g>
    </g>
  );
}

/** 손에 쥔 젓가락(끝이 x, y) */
function Chopsticks({ x, y, closed, children }: { x: number; y: number; closed: boolean; children?: React.ReactNode }) {
  const stick = (c: string) => <path d="M-2 -4 L190 -8 Q198 0 190 8 L-2 4 Q-6 0 -2 -4Z" fill={c} stroke="#8A4B16" strokeWidth={2.5} strokeLinejoin="round" />;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform="translate(-10 14) rotate(26)">{stick("#C98B4B")}</g>
      <Rot deg={closed ? 0 : 8} x={122} y={50} bouncy>
        <g transform="translate(-6 -16) rotate(27)">{stick("#FF922B")}</g>
      </Rot>
      {children}
      <g transform="translate(108 48)">
        <Paw />
      </g>
      <rect x={-36} y={-40} width={220} height={150} rx={40} fill="transparent" />
    </g>
  );
}

function Bean({ x, y, s = 1, face = "smile" }: { x: number; y: number; s?: number; face?: "smile" | "wow" | "dizzy" }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} pointerEvents="none">
      <ellipse rx={14} ry={11} fill="#6B4226" stroke="#4A2C17" strokeWidth={2} />
      <ellipse cx={-4} cy={-5} rx={5} ry={2.4} fill="#A9765A" />
      {s > 1 && (
        <g>
          <circle cx={-4} cy={0} r={2.6} fill="#fff" />
          <circle cx={5} cy={0} r={2.6} fill="#fff" />
          <circle cx={-4} cy={0} r={1.3} fill="#2B2140" />
          <circle cx={5} cy={0} r={1.3} fill="#2B2140" />
          <ellipse cx={0.5} cy={6} rx={face === "smile" ? 3 : 2} ry={face === "smile" ? 1 : 2.4} fill="#2B2140" />
        </g>
      )}
    </g>
  );
}
