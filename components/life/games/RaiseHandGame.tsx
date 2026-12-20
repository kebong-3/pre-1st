"use client";

import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { SvgHint, shuffled, useSvgDrag } from "../kit";
import Pet, { type PetMood } from "@/components/game/Pet";
import { usePetLook } from "@/components/game/usePetLook";
import { CHARACTERS, CLASSMATES } from "@/lib/cast";
import { LIFE_BY_ID } from "@/lib/life";
import { PALETTES, stageFromXp, type Stage } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speakWhenFree, speak } from "@/lib/tts";

const game = LIFE_BY_ID.get("raisehand")!;
const bori = CHARACTERS.bori;
const friend = CLASSMATES[1];

/** 내 펫 자리(책상 앞) */
const SIZE = 145;
const K = SIZE / 240;
const OX = 115;
const OY = 112;

type Ask = {
  /** 0번이 스스로 말하기, 1·2번은 마음이 어려울 때 */
  options: [string, string, string];
  /** 글을 못 읽어도 고를 수 있게 보기마다 그림 */
  icons: [string, string, string];
  /** 어려운 쪽을 골랐을 때 펫 표정 */
  moods: [PetMood, PetMood];
  /** 좋은 말에 대한 대답(선생님) */
  reply: string[];
};

const ASKS: Record<number, Ask> = {
  1: { options: ["잘 모르겠어요. 다시 알려 주세요.", "(가만히 있기)", "(울기)"], icons: ["🙋", "🤐", "😭"], moods: ["shy", "sad"], reply: ["물어봐 줘서 고마워!", "다시 천천히 알려 줄게."] },
  3: { options: ["선생님, 화장실 다녀와도 돼요?", "(참기)", "(그냥 나가기)"], icons: ["🚽", "😣", "🏃"], moods: ["worried", "surprised"], reply: ["그럼요, 다녀와요.", "말해 줘서 고마워!"] },
  4: { options: ["내 지우개야. 돌려줄래?", "(울기)", "(뺏기)"], icons: ["🗣️", "😭", "✊"], moods: ["sad", "worried"], reply: ["친구가 계속 그러면", "선생님께 말해 줘.", "그건 고자질이 아니라", "도와 달라는 거야!"] },
};
const NUDGE = ["마음이 어려웠구나.", "이렇게 말해 볼까?"];

/** 이름 뒤에 부르는 말(아/야) */
function callName(name: string) {
  const c = name.charCodeAt(name.length - 1);
  if (c >= 0xac00 && c <= 0xd7a3) return `${name}${(c - 0xac00) % 28 ? "아" : "야"},`;
  return `${name},`;
}

type Answer = { step: number; kind: "idle" | "nudge" | "said" | "returned" | "reply"; pick: number };

/**
 * 손 들고 말하기 / 도움 요청하기.
 * 0 못 들었을 때 손 들기 → 1 "다시 알려 주세요" → 2 화장실 급할 때 손 들기 → 3 "다녀와도 돼요?" → 4 지우개 가져간 친구에게 말하기
 * 가만히·울기 같은 선택도 실패가 아니다: 선생님이 다가와 말을 알려 주고 다시 고르게 한다.
 */
export default function RaiseHandGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const advanced = useRef<Set<number>>(new Set());
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pet = useAppStore((st) => st.pet);
  const xp = useAppStore((st) => st.xp);
  const petLook = usePetLook();
  const name = pet?.name ?? "친구";
  const pal = PALETTES[pet?.color ?? "peach"];

  /** 보기 순서는 판마다 섞는다(위치로 외우지 않게) */
  const [orders] = useState(() => ({ 1: shuffled([0, 1, 2]), 3: shuffled([0, 1, 2]), 4: shuffled([0, 1, 2]) }) as Record<number, number[]>);
  const [raise, setRaise] = useState({ step: -1, v: 0 });
  const [ans, setAns] = useState<Answer>({ step: -1, kind: "idle", pick: 0 });

  const cur: Answer = ans.step === s ? ans : { step: s, kind: "idle", pick: 0 };
  const ask = ASKS[s];
  const armV = s === 0 || s === 2 ? (raise.step === s ? raise.v : 0) : s === 1 || s === 3 ? 1 : 0;
  const near = cur.kind === "nudge";
  const answered = cur.kind === "said" || cur.kind === "returned" || cur.kind === "reply";

  function later(fn: () => void, ms: number) {
    timers.current.push(setTimeout(fn, ms));
  }
  function finishStep(st: number, delay?: number) {
    if (advanced.current.has(st)) return;
    advanced.current.add(st);
    flow.next(delay);
  }
  /** 말을 다 읽으면(또는 읽기를 못 하면 잠시 뒤) then */
  function talk(text: string, then?: () => void, maxMs = 7000) {
    let fired = false;
    const go = () => {
      if (fired) return;
      fired = true;
      then?.();
    };
    if (!speak(text, "ko-KR", { onEnd: go })) later(go, 1600);
    else later(go, maxMs);
  }

  const armDrag = useSvgDrag(svg, {
    disabled: (s !== 0 && s !== 2) || armV >= 1,
    tap: { dx: 0, dy: -80 },
    // 끄는 중에는 0.95까지만: 1이 되면 drag가 비활성화되어 onEnd가 안 불린다
    onMove: ({ dy }) => setRaise({ step: s, v: Math.max(0, Math.min(0.95, -dy / 80)) }),
    onEnd: ({ dy }) => {
      if (-dy / 80 > 0.65) {
        setRaise({ step: s, v: 1 });
        playSfx("jump");
        finishStep(s);
      } else {
        setRaise({ step: s, v: 0 });
      }
    },
  });

  function choose(i: number) {
    const st = s;
    const a = ASKS[st];
    if (!a || answered) return;
    if (i !== 0) {
      setAns({ step: st, kind: "nudge", pick: i });
      playSfx("pop");
      talk(`${NUDGE.join(" ")} ${a.options[0]}`);
      return;
    }
    setAns({ step: st, kind: "said", pick: 0 });
    playSfx("ding");
    if (st === 4) {
      talk(a.options[0], () => {
        setAns({ step: st, kind: "returned", pick: 0 });
        playSfx("pop");
        talk("미안해! 여기 있어.", () => {
          setAns({ step: st, kind: "reply", pick: 0 });
          talk(a.reply.join(" "));
          finishStep(st, 5200);
        }, 3500);
      }, 4500);
    } else {
      talk(a.options[0], () => {
        setAns({ step: st, kind: "reply", pick: 0 });
        talk(a.reply.join(" "), () => finishStep(st, 600), 4500);
      }, 4500);
    }
  }

  const help = () => {
    if (s === 0 || s === 2) {
      setRaise({ step: s, v: 1 });
      finishStep(s);
    } else if (ASKS[s]) {
      if (answered) {
        if (s === 4) setAns({ step: s, kind: "reply", pick: 0 });
        finishStep(s);
      } else choose(0);
    }
  };

  const petMood: PetMood = near ? ask.moods[cur.pick - 1] : answered ? (armV >= 1 ? "cheer" : "proud") : s === 0 ? "worried" : s === 2 ? "worried" : s === 4 ? "sad" : armV >= 1 ? "cheer" : "happy";
  const eraserBack = s === 4 && (cur.kind === "returned" || cur.kind === "reply");

  /** 선생님 말풍선 */
  const teacherLines: string[] | null = near
    ? NUDGE
    : cur.kind === "reply" && ask
      ? ask.reply
      : s === 0
        ? ["오늘은 학교를 둘러보고 그다음엔 노래를 배우고…", "(엄청 빨라요 💨)"]
        : s === 1
          ? [`${callName(name)}`, "말해 볼래?"]
          : s === 2
            ? ["다 같이 읽어 볼까요?"]
            : s === 3
              ? [`${callName(name)}`, "무슨 일이야?"]
              : null;

  // 보기도 소리로 한 번 읽어 준다(선생님 말이 끝난 뒤)
  useEffect(() => {
    const a = ASKS[s];
    if (!a) return;
    const nums = ["하나", "둘", "셋"];
    const text = orders[s].map((i, k) => `${nums[k]}, ${a.options[i].replace(/[()]/g, "")}`).join(". ");
    let cancel = () => {};
    const t = setTimeout(() => {
      cancel = speakWhenFree(text, 9000);
    }, 700);
    return () => {
      clearTimeout(t);
      cancel();
    };
  }, [s, orders]);

  const hint = useMemo((): { from: [number, number]; to?: [number, number] } | null => {
    if (s === 0 || s === 2) return { from: [OX + 222 * K, OY + 180 * K], to: [OX + 222 * K, OY + 10 * K - 10] };
    return null;
  }, [s]);

  const boardText = s <= 1 ? "노래 배우기 🎵" : s <= 3 ? "소리 내어 읽기 📖" : "그림 그리기 🎨";

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-amber-50 to-violet-100">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="1학년 교실">
        {/* 교실 */}
        <rect x={0} y={0} width={400} height={300} fill="#FFF6E5" />
        <rect x={0} y={290} width={400} height={180} fill="#F3D9B1" />
        <rect x={0} y={290} width={400} height={8} fill="#E3BE8C" />
        <rect x={150} y={12} width={236} height={84} rx={10} fill="#2F6B4F" stroke="#B5835A" strokeWidth={7} />
        <text x={268} y={62} textAnchor="middle" fontSize={22} fill="#fff" fontFamily="var(--font-display)">
          {boardText}
        </text>

        {/* 교탁 */}
        <rect x={18} y={104} width={112} height={56} rx={8} fill="#C9935A" stroke="#A9743F" strokeWidth={3} />

        {/* 반 친구(왼쪽) */}
        <g transform="translate(4 152)" pointerEvents="none">
          <Pet color={CLASSMATES[0].color} species={CLASSMATES[0].species} stage={3} size={92} mood="happy" />
        </g>
        <Desk x={0} w={100} />

        {/* 짝꿍(오른쪽) */}
        <g transform="translate(288 138)" pointerEvents="none">
          <Pet color={friend.color} species={friend.species} stage={3} size={104} mood={s === 4 ? (eraserBack ? "happy" : cur.kind === "said" ? "shy" : "idle") : "happy"} />
        </g>
        <Desk x={282} w={118} />

        {/* 내 펫과 책상 */}
        <g transform={`translate(${OX} ${OY})`} pointerEvents="none">
          <Pet color={pet?.color ?? "peach"} species={pet?.species ?? "mochi"} stage={Math.max(1, stageFromXp(xp)) as Stage} look={petLook} size={SIZE} mood={petMood} animate={armV <= 0} />
        </g>
        {near && petMood === "sad" && <Tears />}
        {armV > 0 && <Arm v={armV} color={pal.base} dark={pal.dark} />}
        <Desk x={95} w={190} />
        <rect x={210} y={238} width={50} height={14} rx={3} fill="#fff" stroke="#CED4DA" strokeWidth={2} />

        {/* 지우개 */}
        {s === 4 && (
          <g transform="translate(296 204)" pointerEvents="none">
            <motion.g animate={eraserBack ? { x: -150, y: 34 } : { x: 0, y: 0 }} transition={{ type: "spring", stiffness: 120, damping: 16 }}>
              <rect x={0} y={0} width={32} height={18} rx={5} fill="#FFC9DE" stroke="#F783AC" strokeWidth={2} />
              <rect x={0} y={0} width={12} height={18} rx={4} fill="#74C0FC" />
            </motion.g>
          </g>
        )}
        {s === 4 && !eraserBack && (
          <text x={150} y={252} textAnchor="middle" fontSize={13} fill="#868E96" fontFamily="var(--font-display)" pointerEvents="none">
            (지우개 자리)
          </text>
        )}

        {/* 보리 선생님 */}
        <g transform="translate(14 6)" pointerEvents="none">
          <motion.g animate={near ? { x: 236, y: 100 } : { x: 0, y: 0 }} transition={{ type: "spring", stiffness: 90, damping: 16 }}>
            <Pet color={bori.color} species={bori.species} stage={3} look={bori.look} size={118} mood={near ? "love" : "happy"} />
          </motion.g>
        </g>

        {/* 말풍선 */}
        {teacherLines && <Bubble x={150} y={teacherLines.length > 3 ? 4 : 14} w={236} lines={teacherLines} tail={near ? [312, 128] : [128, 52]} size={teacherLines.length > 3 ? 16 : 18} color="#7048E8" />}
        {s === 4 && (cur.kind === "returned" || cur.kind === "reply") && <Bubble x={292} y={102} w={98} lines={["미안해!"]} tail={[338, 152]} color="#E8590C" />}
        {answered && ask && <Bubble x={14} y={290} w={372} lines={[ask.options[0]]} tail={[OX + 130 * K, OY + 196 * K]} size={19} color="#1C7ED6" />}

        {/* 상황 생각 구름 */}
        {(s === 0 || s === 2) && armV < 1 && (
          <g pointerEvents="none">
            <circle cx={196} cy={282} r={6} fill="#fff" stroke="#D0BFFF" strokeWidth={3} />
            <circle cx={182} cy={300} r={9} fill="#fff" stroke="#D0BFFF" strokeWidth={3} />
            <rect x={40} y={312} width={320} height={110} rx={40} fill="#fff" stroke="#D0BFFF" strokeWidth={4} />
            <text x={200} y={358} textAnchor="middle" fontSize={34}>
              {s === 0 ? "😵‍💫❓" : "😣💦"}
            </text>
            <text x={200} y={400} textAnchor="middle" fontSize={19} fill="#5F3DC4" fontFamily="var(--font-display)">
              {s === 0 ? "너무 빨라서 못 들었어…" : "수업 중인데 화장실이 급해…"}
            </text>
          </g>
        )}
        {s === 4 && cur.kind === "idle" && (
          <g pointerEvents="none">
            <rect x={196} y={160} width={96} height={30} rx={14} fill="#fff" stroke="#D0BFFF" strokeWidth={3} />
            <text x={244} y={181} textAnchor="middle" fontSize={14} fill="#5F3DC4" fontFamily="var(--font-display)">
              내 지우개…
            </text>
          </g>
        )}

        {(s === 0 || s === 2) && armV < 1 && <ArmHandle v={armV} drag={armDrag} />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}`} delay={5} />}
      </svg>

      {ask && !answered && (
        <div className="absolute inset-x-3 bottom-2 z-30 flex flex-col gap-2">
          {orders[s].map((i) => {
            const glow = near && i === 0;
            return (
              <motion.button
                key={`${s}-${i}`}
                type="button"
                onClick={() => choose(i)}
                animate={glow ? { scale: [1, 1.04, 1] } : { scale: 1 }}
                transition={glow ? { duration: 1, repeat: Infinity } : { duration: 0.2 }}
                className={`chunky font-display min-h-16 w-full rounded-2xl px-4 text-xl [--chunky:#e2e8f0] ${glow ? "bg-amber-100 text-amber-800 ring-4 ring-amber-300" : "bg-white text-slate-700"}`}
              >
                <span className="flex w-full items-center gap-3 text-left">
                  <span className="text-3xl" aria-hidden>
                    {glow ? "👉" : ask.icons[i]}
                  </span>
                  <span>{ask.options[i]}</span>
                </span>
              </motion.button>
            );
          })}
        </div>
      )}
    </LifeShell>
  );
}

function Desk({ x, w }: { x: number; w: number }) {
  return (
    <g pointerEvents="none">
      <rect x={x + 10} y={258} width={10} height={60} fill="#A9743F" />
      <rect x={x + w - 20} y={258} width={10} height={60} fill="#A9743F" />
      <rect x={x} y={232} width={w} height={28} rx={8} fill="#E3B47B" stroke="#C9935A" strokeWidth={3} />
    </g>
  );
}

function Tears() {
  return (
    <g pointerEvents="none">
      {[OX + 92 * K, OX + 150 * K].map((x, i) => (
        <g key={i} transform={`translate(${x} ${OY + 150 * K})`}>
          <motion.ellipse cx={0} cy={0} rx={4} ry={6} fill="#74C0FC" animate={{ y: [0, 18], opacity: [1, 0] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.4 }} />
        </g>
      ))}
    </g>
  );
}

/** 들어 올리는 팔(어깨 → 손), 손을 귀 옆으로 쭉 */
function Arm({ v, color, dark }: { v: number; color: string; dark: string }) {
  const sx = OX + 190 * K;
  const sy = OY + 140 * K;
  const hx = OX + (205 + 9 * v) * K;
  const hy = OY + (182 - 178 * v) * K;
  return (
    <g pointerEvents="none">
      <line x1={sx} y1={sy} x2={hx} y2={hy} stroke={dark} strokeOpacity={0.5} strokeWidth={24 * K + 4} strokeLinecap="round" />
      <line x1={sx} y1={sy} x2={hx} y2={hy} stroke={color} strokeWidth={24 * K} strokeLinecap="round" />
      <circle cx={hx} cy={hy} r={15 * K} fill={color} stroke={dark} strokeOpacity={0.6} strokeWidth={2} />
      {v >= 1 && (
        <text x={hx + 14} y={hy - 4} fontSize={24}>
          ✋
        </text>
      )}
    </g>
  );
}

function ArmHandle({ v, drag }: { v: number; drag: ReturnType<typeof useSvgDrag> }) {
  const hx = OX + (205 + 9 * v) * K;
  const hy = OY + (182 - 178 * v) * K;
  return (
    <g {...drag}>
      <circle cx={hx + 10} cy={hy} r={46} fill="transparent" />
      <motion.circle cx={hx + 30} cy={hy - 2} r={22} fill="#fff" stroke="#FFD43B" strokeWidth={4} animate={{ opacity: [0.6, 1, 0.6] }} transition={{ duration: 1.2, repeat: Infinity }} pointerEvents="none" />
      <text x={hx + 30} y={hy + 7} textAnchor="middle" fontSize={22} pointerEvents="none">
        ✋
      </text>
      <g transform={`translate(${hx + 30} ${hy - 38})`} pointerEvents="none">
        <motion.text x={0} y={0} textAnchor="middle" fontSize={24} animate={{ y: [0, -10, 0] }} transition={{ duration: 1, repeat: Infinity }}>
          ⬆️
        </motion.text>
      </g>
    </g>
  );
}

function Bubble({ x, y, w, lines, tail, size = 18, color }: { x: number; y: number; w: number; lines: string[]; tail: [number, number]; size?: number; color: string }) {
  const lh = size + 6;
  const h = lines.length * lh + 16;
  let base: string;
  if (tail[1] > y + h || tail[1] < y) {
    const bx = Math.max(x + 22, Math.min(x + w - 22, tail[0]));
    const by = tail[1] > y + h ? y + h : y;
    base = `M${bx - 11} ${by} L${tail[0]} ${tail[1]} L${bx + 11} ${by}Z`;
  } else {
    const bx = tail[0] < x ? x : x + w;
    const by = Math.max(y + 14, Math.min(y + h - 14, tail[1]));
    base = `M${bx} ${by - 10} L${tail[0]} ${tail[1]} L${bx} ${by + 10}Z`;
  }
  return (
    <motion.g key={lines.join("/")} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} style={{ originX: `${x + w / 2}px`, originY: `${y + h / 2}px` }} pointerEvents="none">
      <path d={base} fill="#fff" stroke="#CDB4FF" strokeWidth={3} strokeLinejoin="round" />
      <rect x={x} y={y} width={w} height={h} rx={16} fill="#fff" stroke="#CDB4FF" strokeWidth={3} />
      {lines.map((l, i) => (
        <text key={i} x={x + w / 2} y={y + 8 + (i + 1) * lh - 6} textAnchor="middle" fontSize={size} fill={color} fontFamily="var(--font-display)">
          {l}
        </text>
      ))}
    </motion.g>
  );
}
