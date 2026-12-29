"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { SvgHint, TargetGlow } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { useLater, type Pt } from "./eat/hands";
import { BringThing, Bubble, Choices, EatPet, Friend, Loop, Paw, PopIn, Room, SoundWord, TinyFace, roomBg } from "./eat/scene";

const game = LIFE_BY_ID.get("veggie")!;
type Kind = "leaf" | "carrot" | "cucumber" | "broccoli";
const VEG: Record<Kind, { name: string; emoji: string; hi: string; smell: string; crunch: string }> = {
  leaf: { name: "쌈채소", emoji: "🥬", hi: "난 팔랑팔랑!", smell: "풀밭 냄새!", crunch: "사각사각" },
  carrot: { name: "당근", emoji: "🥕", hi: "난 길쭉이!", smell: "흙 냄새, 달큼!", crunch: "오독오독" },
  cucumber: { name: "오이", emoji: "🥒", hi: "난 시원해!", smell: "비 온 날 냄새!", crunch: "아삭아삭" },
  broccoli: { name: "브로콜리", emoji: "🥦", hi: "난 작은 나무!", smell: "숲 냄새!", crunch: "뽀득뽀득" },
};
const SETS: Kind[][] = [
  ["leaf", "carrot", "broccoli"],
  ["cucumber", "carrot", "broccoli"],
  ["leaf", "cucumber", "broccoli"],
];
const HOW = [
  { id: "smell", emoji: "👃", label: "냄새까지만" },
  { id: "lick", emoji: "👅", label: "살짝 핥기" },
  { id: "bean", emoji: "🤏", label: "콩알만큼" },
];
/** 커튼 뒤 소리 문제 */
const SOUNDS: Kind[] = ["carrot", "leaf", "cucumber"];
const SPOTS: Pt[] = [
  [74, 330],
  [200, 352],
  [326, 330],
];
const MOUTH: Pt = [250, 176];
const START: Pt = [106, 350];

/**
 * 채소 친구 만나기(먹지 않아도 끝까지 간다).
 * 0 고르기 → 1 킁킁(채소가 장난친다) → 2 어디까지 할지 고르기 → 3 고른 만큼만 → 4 커튼 뒤 소리 맞히기
 */
export default function VeggieGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const later = useLater();
  const [word, setWord] = useState({ k: 0, text: "", x: 0, y: 0 });
  const say = (text: string, x: number, y: number) => setWord((w) => ({ k: w.k + 1, text, x, y }));

  const [three] = useState(() => SETS[Math.floor(Math.random() * SETS.length)]);
  const [secret] = useState(() => SOUNDS[Math.floor(Math.random() * SOUNDS.length)]);
  const [kind, setKind] = useState<Kind | null>(null);
  const veg = kind ?? three[0];
  const choose = (k: Kind) => {
    if (s !== 0 || kind) return;
    setKind(k);
    playSfx("jump");
    later(() => speak(VEG[k].hi, "ko-KR", {}, "popo"), 250);
    flow.next(2000);
  };

  const [near, setNear] = useState(0);
  const [sniffed, setSniffed] = useState(false);
  const sniff = () => {
    if (s !== 1 || sniffed) return;
    setSniffed(true);
    playSfx("whoosh");
    say("킁킁!", 340, 130);
    later(() => playSfx("boing"), 600);
    flow.next(2700);
  };

  const [how, setHow] = useState<string | null>(null);
  const pickHow = (id: string) => {
    if (s !== 2 || how) return;
    setHow(id);
    playSfx("pop");
    flow.next(1700);
  };

  const [met, setMet] = useState(false);
  const meet = () => {
    if (s !== 3 || met) return;
    setMet(true);
    if (how === "smell") {
      playSfx("yay");
      say("하이파이브!", 290, 284);
    } else if (how === "lick") {
      playSfx("slurp");
      say("할짝!", 290, 284);
    } else {
      playSfx("crunch");
      say("콩알만큼, 냠!", 280, 284);
    }
    flow.next(2300);
  };

  const [found, setFound] = useState(false);
  const [plays, setPlays] = useState(0);
  const listen = () => {
    if (found) return;
    setPlays((n) => n + 1);
    playSfx("crunch");
    later(() => playSfx("crunch"), 260);
    later(() => speak(`${VEG[secret].crunch}!`, "ko-KR", {}, "kongi"), 480);
    say(`${VEG[secret].crunch}!`, 200, 108);
  };
  const guess = (id: string) => {
    if (s !== 4 || found) return;
    if (id !== secret) {
      flow.miss(`${VEG[id as Kind].name} 소리는 ${VEG[id as Kind].crunch}! 다시 들어 볼까?`);
      later(listen, 2600);
      return;
    }
    setFound(true);
    playSfx("find");
    flow.next(2800);
  };

  const help = () => {
    if (s === 0) choose(three[0]);
    else if (s === 1) sniff();
    else if (s === 2) pickHow("smell");
    else if (s === 3) meet();
    else if (s === 4) guess(secret);
  };

  const hint: { from: Pt; to?: Pt } | null =
    s === 0 && !kind ? { from: SPOTS[1] } : (s === 1 && !sniffed) || (s === 3 && !met) ? { from: START, to: MOUTH } : s === 4 && !found && plays === 0 ? { from: [200, 200] } : null;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg={roomBg("green")}>
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full overflow-visible" preserveAspectRatio="xMidYMid meet" role="img" aria-label="채소 친구들">
        {s === 0 && (
          <>
            <Room kind="green" tableY={232} behind={<EatPet x={200} y={188} size={196} mood={kind ? "cheer" : "curious"} gaze={{ x: 0, y: 1 }} />} />
            {three.map((k, i) => {
              const [x, y] = SPOTS[i];
              const on = kind === k;
              return (
                <g key={k} transform={`translate(${x} ${y})`} opacity={kind && !on ? 0.45 : 1} onClick={() => choose(k)} role="button" aria-label={VEG[k].name} style={{ cursor: "pointer" }}>
                  <rect x={-62} y={-74} width={124} height={158} fill="transparent" />
                  <ellipse cy={52} rx={54} ry={14} fill="#fff" stroke="#CED4DA" strokeWidth={3.5} />
                  <Loop to={on ? { y: [0, -34, 0], rotate: [-8, 8, -8] } : { rotate: [-5, 5, -5] }} dur={on ? 0.6 : 1.5} delay={on ? 0 : i * 0.25}>
                    <Veg kind={k} mood={on ? "yum" : "smile"} />
                  </Loop>
                  <text y={84} textAnchor="middle" fontSize={20} fill="#495057" fontFamily="var(--font-display)">
                    {VEG[k].name}
                  </text>
                </g>
              );
            })}
            {kind && <Bubble x={SPOTS[three.indexOf(kind)][0]} y={232} text={VEG[kind].hi} tone="#2B8A3E" />}
          </>
        )}

        {(s === 1 || s === 3) && (
          <>
            <Room
              kind="green"
              tableY={228}
              behind={
                <EatPet
                  x={MOUTH[0]}
                  y={MOUTH[1]}
                  size={226}
                  open={s === 3 && !met && how !== "smell" ? near * 0.6 : 0}
                  puff={s === 3 && met && how === "bean" ? 0.55 : 0}
                  chew={met}
                  mood={s === 1 ? (sniffed ? "giggle" : near > 0.3 ? "wink" : "curious") : met ? (how === "smell" ? "cheer" : how === "lick" ? "surprised" : "yummy") : "idle"}
                  gaze={{ x: -0.8, y: 0.8 }}
                >
                  {s === 1 && sniffed && <Prank kind={veg} />}
                  {s === 3 && met && how === "lick" && (
                    <PopIn x={120} y={160}>
                      <path d="M-10 -3 H10 V12 Q10 24 0 24 Q-10 24 -10 12Z" fill="#FF7A8A" stroke="#D9485F" strokeWidth={2.5} strokeLinejoin="round" />
                      <path d="M0 2 V13" stroke="#D9485F" strokeWidth={2} strokeLinecap="round" />
                    </PopIn>
                  )}
                </EatPet>
              }
            />
            <ellipse cx={START[0]} cy={START[1] + 56} rx={72} ry={17} fill="#fff" stroke="#CED4DA" strokeWidth={4} />
            {s === 3 && met && how === "smell" ? (
              <g>
                <PopIn x={128} y={200}>
                  <Veg kind={veg} mood="yum" />
                  <g transform="translate(48 -26)">
                    <Paw scale={0.6} back />
                  </g>
                </PopIn>
                <PopIn x={184} y={150} delay={0.15}>
                  <path d="M0 -26 L7 -8 L26 -10 L11 3 L19 21 L0 10 L-19 21 L-11 3 L-26 -10 L-7 -8Z" fill="#FFD43B" stroke="#F59F00" strokeWidth={3} strokeLinejoin="round" />
                </PopIn>
              </g>
            ) : (
              <BringThing key={s} svg={svg} x={START[0]} y={START[1]} target={MOUTH} r={78} label={VEG[veg].name} disabled={s === 1 ? sniffed : met} onNear={setNear} onArrive={s === 1 ? sniff : meet}>
                <circle r={72} fill="transparent" />
                <g transform="scale(1.3)">
                  <Veg kind={veg} mood={s === 1 ? (sniffed ? "yum" : near > 0.4 ? "shy" : "smile") : met ? "yum" : "smile"} />
                </g>
                {s === 3 && how === "bean" && !met && (
                  <g transform="translate(58 -52)">
                    <circle r={23} fill="#fff" stroke="#FFD43B" strokeWidth={4} />
                    <circle r={10} fill={veg === "carrot" ? "#FF922B" : "#69DB7C"} stroke="#495057" strokeOpacity={0.4} strokeWidth={2} />
                  </g>
                )}
              </BringThing>
            )}
            {s === 1 && sniffed && <Bubble x={96} y={232} text={VEG[veg].smell} tone="#2B8A3E" size={20} />}
            {s === 1 && !sniffed && near < 0.2 && (
              <g transform={`translate(${START[0] + 62} ${START[1] - 74})`} pointerEvents="none">
                {[0, 1, 2].map((i) => (
                  <Loop key={i} to={{ y: [0, -10, 0], opacity: [0.3, 0.9, 0.3] }} dur={1.4} delay={i * 0.25}>
                    <path d={`M${i * 17} 0 q8 -9 0 -18 t0 -18`} fill="none" stroke="#69DB7C" strokeWidth={5} strokeLinecap="round" />
                  </Loop>
                ))}
              </g>
            )}
            {((s === 1 && !sniffed) || (s === 3 && !met)) && <TargetGlow rect={[MOUTH[0] - 46, MOUTH[1] - 44, 92, 74]} />}
          </>
        )}

        {s === 2 && (
          <>
            <Room kind="green" tableY={228} behind={<EatPet x={240} y={184} size={210} mood={how ? "proud" : "curious"} gaze={{ x: -0.8, y: 0.5 }} />} />
            <g transform="translate(104 268)">
              <ellipse cy={56} rx={66} ry={15} fill="#fff" stroke="#CED4DA" strokeWidth={4} />
              <Loop to={{ rotate: [-4, 4, -4] }} dur={1.4}>
                <g transform="scale(1.15)">
                  <Veg kind={veg} mood={how ? "yum" : "smile"} />
                </g>
              </Loop>
            </g>
            <Bubble x={130} y={170} text={how ? "좋아, 좋아!" : "다 좋아!"} tone="#2B8A3E" />
          </>
        )}

        {s === 4 && (
          <>
            <Room kind="green" tableY={292} window={false} />
            <g onClick={listen} role="button" aria-label="커튼 뒤 소리 다시 듣기" style={{ cursor: "pointer" }}>
              <rect x={84} y={124} width={232} height={166} fill="#5C7F17" />
              {found && (
                <Friend id="kongi" x={200} y={294} size={176} mood="surprised">
                  {[70, 170].map((x) => (
                    <g key={x}>
                      <circle cx={x} cy={158} r={25} fill="#FFE3C2" stroke="#D9A066" strokeWidth={2.5} />
                      <ellipse cx={x} cy={162} rx={14} ry={9} fill="#FF9AA2" opacity={0.8} />
                    </g>
                  ))}
                  <g transform="translate(120 194) scale(.62)">
                    <Veg kind={secret} mood="wow" />
                  </g>
                </Friend>
              )}
              {[0, 1].map((side) => (
                <motion.g key={side} initial={false} animate={{ x: found ? (side ? 104 : -104) : 0 }} transition={{ type: "spring", stiffness: 120, damping: 13 }}>
                  <motion.g key={plays} animate={plays && !found ? { x: [0, side ? 6 : -6, side ? -4 : 4, 0, side ? 5 : -5, 0] } : {}} transition={{ duration: 0.7 }}>
                    <path d={`M${side ? 200 : 82} 120 H${side ? 318 : 200} V291 h-118Z`} fill="#FF8FA3" stroke="#D9485F" strokeWidth={4} strokeLinejoin="round" />
                    {[24, 54, 84].map((d) => (
                      <path key={d} d={`M${(side ? 200 : 82) + d + 4} 128 V284`} stroke="#E8637A" strokeWidth={5} strokeLinecap="round" />
                    ))}
                  </motion.g>
                </motion.g>
              ))}
              <rect x={62} y={110} width={276} height={16} rx={8} fill="#B5834C" stroke="#7A4F2B" strokeWidth={3} />
              {!found && (
                <g transform="translate(200 212)">
                  <Loop to={{ scale: [1, 1.1, 1] }} dur={1.1}>
                    <circle r={34} fill="#fff" stroke="#D9485F" strokeWidth={5} />
                    <text y={13} textAnchor="middle" fontSize={36}>
                      👂
                    </text>
                  </Loop>
                </g>
              )}
            </g>
            {found && <Bubble x={296} y={172} text="앗, 들켰다!" tail={-24} tone="#8A4B16" />}
          </>
        )}

        {word.k > 0 && <SoundWord k={word.k} x={word.x} y={word.y} text={word.text} color="#2B8A3E" size={34} />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${plays}`} delay={5} />}
      </svg>
      {s === 2 && <Choices items={HOW} picked={how} onPick={pickHow} />}
      {s === 4 && <Choices items={SOUNDS.map((k) => ({ id: k, emoji: VEG[k].emoji, label: VEG[k].name }))} picked={found ? secret : null} onPick={guess} />}
    </LifeShell>
  );
}

/** 냄새를 맡으면 채소가 치는 장난(펫 그림 좌표) */
function Prank({ kind }: { kind: Kind }) {
  if (kind === "leaf")
    return (
      <PopIn x={120} y={146}>
        <path d="M-22 8 Q-34 -20 0 -30 Q34 -20 22 8 Q0 24 -22 8Z" fill="#69DB7C" stroke="#2B8A3E" strokeWidth={3} strokeLinejoin="round" />
        <path d="M0 -24 V12 M0 -8 L-12 -16 M0 0 L12 -8" stroke="#D3F9D8" strokeWidth={3} strokeLinecap="round" />
      </PopIn>
    );
  if (kind === "cucumber")
    return (
      <>
        {[92, 148].map((x, i) => (
          <PopIn key={x} x={x} y={130} delay={i * 0.15}>
            <circle r={18} fill="#D8F5A2" stroke="#2B8A3E" strokeWidth={5} />
            {[0, 1, 2, 3, 4].map((n) => (
              <ellipse key={n} cy={-8} rx={2} ry={3.6} fill="#fff" stroke="#A9D85B" strokeWidth={1} transform={`rotate(${n * 72})`} />
            ))}
          </PopIn>
        ))}
      </>
    );
  if (kind === "carrot")
    return (
      <PopIn x={120} y={160}>
        <path d="M0 0 Q-14 -16 -34 -8 Q-52 0 -58 -16 M0 0 Q14 -16 34 -8 Q52 0 58 -16" stroke="#2F9E44" strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d="M0 0 Q-16 -6 -36 2 M0 0 Q16 -6 36 2" stroke="#69DB7C" strokeWidth={5} fill="none" strokeLinecap="round" />
      </PopIn>
    );
  return (
    <PopIn x={120} y={84}>
      <g>
        {(
          [
            [-42, 8, 22],
            [42, 8, 22],
            [-24, -14, 26],
            [24, -14, 26],
            [0, -24, 27],
            [0, 4, 28],
          ] as [number, number, number][]
        ).map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? "#51CF66" : "#40C057"} stroke="#2B8A3E" strokeWidth={3} />
        ))}
      </g>
    </PopIn>
  );
}

/** 채소 친구(가운데 0,0 · 키 약 100) */
function Veg({ kind, mood }: { kind: Kind; mood: "smile" | "yum" | "wow" | "shy" }) {
  if (kind === "leaf")
    return (
      <g>
        <path d="M-10 50 Q-14 30 -30 24 Q-54 16 -46 -4 Q-58 -22 -36 -34 Q-28 -56 0 -52 Q28 -56 36 -34 Q58 -22 46 -4 Q54 16 30 24 Q14 30 10 50Z" fill="#69DB7C" stroke="#2B8A3E" strokeWidth={4} strokeLinejoin="round" />
        <path d="M0 48 V-34 M0 -10 L-24 -24 M0 -10 L24 -24 M0 22 L-26 8 M0 22 L26 8" stroke="#D3F9D8" strokeWidth={5} fill="none" strokeLinecap="round" />
        <TinyFace y={2} s={1.4} mood={mood} />
      </g>
    );
  if (kind === "carrot")
    return (
      <g>
        <path d="M-4 -28 Q-26 -40 -22 -58 M0 -28 Q-4 -48 2 -64 M4 -28 Q22 -40 24 -56" stroke="#2B8A3E" strokeWidth={13} fill="none" strokeLinecap="round" />
        <path d="M-4 -28 Q-26 -40 -22 -58 M0 -28 Q-4 -48 2 -64 M4 -28 Q22 -40 24 -56" stroke="#51CF66" strokeWidth={7} fill="none" strokeLinecap="round" />
        <path d="M-32 -16 Q-30 -34 0 -34 Q30 -34 32 -16 Q28 24 8 48 Q0 56 -8 48 Q-28 24 -32 -16Z" fill="#FF922B" stroke="#D9480F" strokeWidth={4} strokeLinejoin="round" />
        <path d="M-29 14 H-14 M27 2 H14 M-14 34 H-4" stroke="#D9480F" strokeWidth={3} strokeLinecap="round" />
        <TinyFace y={-8} s={1.3} mood={mood} />
      </g>
    );
  if (kind === "cucumber")
    return (
      <g transform="rotate(12)">
        <path d="M-24 -34 Q-22 -56 0 -56 Q22 -56 24 -34 Q30 6 22 36 Q18 52 0 52 Q-18 52 -22 36 Q-30 6 -24 -34Z" fill="#51CF66" stroke="#2B8A3E" strokeWidth={4} strokeLinejoin="round" />
        <path d="M-12 -46 V-26 M12 -46 V-28 M-14 24 V42 M14 24 V42 M0 28 V46" stroke="#B2F2BB" strokeWidth={4} strokeLinecap="round" />
        <path d="M-2 -56 Q-2 -66 6 -68" stroke="#2B8A3E" strokeWidth={6} strokeLinecap="round" fill="none" />
        <TinyFace y={0} s={1.3} mood={mood} />
      </g>
    );
  return (
    <g>
      <path d="M-18 4 L-14 46 Q0 56 14 46 L18 4Z" fill="#C0EB75" stroke="#5C940D" strokeWidth={4} strokeLinejoin="round" />
      {(
        [
          [-34, 0, 20],
          [34, 0, 20],
          [-22, -24, 23],
          [22, -24, 23],
          [0, -36, 22],
          [0, -8, 27],
        ] as [number, number, number][]
      ).map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? "#51CF66" : "#40C057"} stroke="#2B8A3E" strokeWidth={i === 5 ? 0 : 3.5} />
      ))}
      <TinyFace y={-6} s={1.4} mood={mood} />
    </g>
  );
}
