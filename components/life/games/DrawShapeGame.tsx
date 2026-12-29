"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell from "../LifeShell";
import { SvgHint, useShowTarget } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { fitTo, hull, joinDots, judgeShape, toPath, type Pt, type ShapeKind } from "@/lib/shapes";
import { Bob, Bubble, Face, MyPet, Pad, Pop, Shine, T, origin, useBodyGame, useSoftSfx, useSvgDraw, type Box } from "./body/parts";

const game = LIFE_BY_ID.get("draw")!;

const KINDS: (ShapeKind | "any")[] = ["square", "triangle", "circle", "any"];
const NAME = { square: "네모", triangle: "세모", circle: "동그라미", any: "마음대로" } as const;
/** 그린 것이 살아날 자리 */
const PLACE: Box[] = [
  [118, 214, 168, 134],
  [96, 120, 212, 104],
  [286, 26, 96, 96],
  [22, 286, 96, 92],
];
const FILL = ["#FFE8CC", "#FF8787", "#FFD43B", "#B197FC"];
const EDGE = ["#C2703D", "#C92A2A", "#F08C00", "#6741D9"];
const PAPER: Box = [28, 44, 344, 306];
/** 도움을 청했을 때 함께 그리는, 조금 삐뚤한 그림 */
const p = (x: number, y: number): Pt => ({ x, y });
const SAMPLE: Pt[][] = [
  [p(110, 112), p(288, 120), p(296, 292), p(104, 300), p(108, 114)],
  [p(204, 98), p(312, 300), p(88, 290), p(200, 100)],
  Array.from({ length: 41 }, (_, i) => p(200 + Math.cos(i / 6.366) * (104 + (i % 5)), 200 + Math.sin(i / 6.366) * 98)),
  Array.from({ length: 61 }, (_, i) => p(200 + Math.cos(i / 9.55) * (80 + Math.sin(i / 1.9) * 24), 200 + Math.sin(i / 9.55) * (80 + Math.sin(i / 1.9) * 24))),
];
/** 살아난 그림이 하는 말 */
const SAYS = [
  { x: 200, y: 206, text: "영차! 나 집이야!" },
  { x: 200, y: 352, text: "모자 썼다, 지붕 모자!", below: true },
  { x: 334, y: 140, text: "아함~ 잘 잤다!", below: true },
  { x: 90, y: 406, text: "안녕? 나 살아났어!", below: true },
];
const SEEMS: Record<ShapeKind, string> = { triangle: "뾰족뾰족 세모 같아요!", square: "반듯반듯 네모 같아요!", circle: "동글동글 공 같아요!" };
const ASK: Record<ShapeKind, string> = { triangle: "뾰족한 데가 셋인 세모로", square: "모퉁이가 넷인 네모로", circle: "빙 둘러 동그라미로" };

/**
 * 혼자 그려 보기(점선 없음). 0 네모→집 → 1 세모→지붕 → 2 동그라미→해 → 3 마음대로→친구.
 * 모양이 비슷하면 통과, 두 번째부터는 무엇이든 그린 그대로 살아난다. 점을 톡톡 찍어도 선으로 이어진다.
 */
export default function DrawShapeGame({ onAgain }: { onAgain: () => void }) {
  const { flow, s, win, isWon } = useBodyGame(game);
  const svg = useRef<SVGSVGElement>(null);
  const soft = useSoftSfx(170);
  const k = Math.min(s, 3);
  const kind = KINDS[k];
  const [strokes, setStrokes] = useState<Pt[][]>([]);
  const [arts, setArts] = useState<Pt[][][]>([]);
  /** 이 단계에서 "다 그렸어"를 누른 횟수 */
  const [tries, setTries] = useState({ step: 0, n: 0 });
  const tried = tries.step === s ? tries.n : 0;
  const alive = arts.length > k;
  /** 그린 걸 본 내 펫의 말(소리를 꺼 두어도 보이게) */
  const [note, setNote] = useState("");

  const drag = useSvgDraw(svg, {
    disabled: s > 3 || alive,
    onPoint: (q, prev) => {
      if (isWon()) return;
      if (note) setNote("");
      const c = p(Math.max(PAPER[0] + 8, Math.min(PAPER[0] + PAPER[2] - 8, q.x)), Math.max(PAPER[1] + 8, Math.min(PAPER[1] + PAPER[3] - 8, q.y)));
      if (prev) soft("scribble");
      setStrokes((l) => (prev && l.length ? [...l.slice(0, -1), [...l[l.length - 1], c]] : [...l, [c]]));
    },
    onTap: () => playSfx("tick"),
  });

  const lines = joinDots(strokes);
  const drew = strokes.length > 0;

  const wake = (list: Pt[][]) => {
    setArts((a) => (a.length > k ? a : [...a, list]));
    setStrokes([]);
    setNote("");
    playSfx(["drum", "boing", "sparkle", "magic"][k] as "drum");
    win(3000);
  };
  const finish = () => {
    if (!drew || alive || isWon()) return;
    const n = tried + 1;
    const v = judgeShape(lines, kind, n);
    if (v.ok) {
      wake(lines);
      return;
    }
    if (v.why === "small") {
      setNote("콩알이다! 더 크게?");
      flow.miss("콩알처럼 귀엽네요! 종이에 가득 차게 그려 볼까요?");
      return;
    }
    setTries({ step: s, n });
    setNote(v.guess ? { triangle: "뾰족뾰족 세모 같아!", square: "반듯반듯 네모 같아!", circle: "동글동글 공 같아!" }[v.guess] : "길쭉한 길 같아!");
    if (kind !== "any") flow.miss(`${v.guess ? SEEMS[v.guess] : "길쭉한 길 같아요!"} ${ASK[kind]} 이어 볼까요? 이대로 좋으면 한 번 더 눌러요.`);
  };
  const help = () => {
    if (!alive) wake([SAMPLE[k]]);
  };

  const day = arts.length > 2;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg={day ? "from-sky-200 to-lime-100" : "from-indigo-200 to-indigo-100"}>
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="내가 그리는 동네">
        <motion.rect x={0} y={0} width={400} height={470} initial={false} animate={{ fill: day ? "#A5DBFF" : "#4A5493" }} transition={{ duration: 1.2 }} />
        {!day &&
          [[50, 60], [120, 34], [214, 70], [330, 40], [368, 120], [36, 160]].map(([x, y]) => (
            <Bob key={x} y={-3} dur={1.4 + x / 300}>
              <circle cx={x} cy={y} r={4} fill="#FFF3BF" />
            </Bob>
          ))}
        <path d="M0 344Q110 316 210 340T400 330V470H0Z" fill={day ? "#8CE99A" : "#5B8C7A"} />
        <path d="M168 470Q190 400 200 346" stroke={day ? "#F6E2BE" : "#B9A98A"} strokeWidth={34} fill="none" />

        {arts.map((a, i) => (
          <Alive key={i} i={i} art={a} fresh={i === k} />
        ))}
        {alive && <MyPet x={262} y={300} size={150} mood="cheer" />}
        {alive && <Bubble {...SAYS[k]} size={20} fill="#FFF3BF" />}
        {alive && <Shine spots={[[70, 250], [330, 250], [200, 60]]} />}

        {!alive && s <= 3 && (
          <motion.g key={k} initial={{ y: 460 }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 150, damping: 19 }}>
            <rect x={PAPER[0]} y={PAPER[1]} width={PAPER[2]} height={PAPER[3]} rx={22} fill="#fff" stroke="#FFD43B" strokeWidth={7} />
            <rect x={148} y={24} width={104} height={38} rx={12} fill="#FFD43B" />
            <T x={200} y={51} size={21} fill="#7A4B00">
              {NAME[kind]}
            </T>
            <Guide k={k} />
            {!strokes.length && (
              <T x={200} y={330} size={17} fill="#ADB5BD">
                쓱 그려도, 톡톡 점을 찍어도 돼요
              </T>
            )}
            {lines.map((l, i) => (
              <path key={i} d={toPath(l)} stroke={EDGE[k]} strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            ))}
            {strokes.filter((l) => l.length === 1).map(([q], i) => (
              <circle key={i} cx={q.x} cy={q.y} r={11} fill={FILL[k]} stroke={EDGE[k]} strokeWidth={5} />
            ))}
          </motion.g>
        )}
        {!alive && s <= 3 && <MyPet x={-6} y={322} size={122} mood={note ? "surprised" : "curious"} />}
        {!alive && note && (
          <Pop key={note} at={[230, 392]}>
            <Bubble x={236} y={392} text={note} size={21} fill="#FFF3BF" />
          </Pop>
        )}
        {!alive && !strokes.length && <SvgHint from={kind === "circle" ? [200, 110] : [115, 115]} to={kind === "circle" ? [110, 200] : [285, 125]} resetKey={k} delay={6} />}
        <Pad drag={{ ...drag, ...{ "data-draw": alive ? undefined : kind } }} label={`${NAME[kind]} 그리는 종이`} box={PAPER} />
      </svg>
      {!alive && s <= 3 && (
        <div className="absolute inset-x-4 bottom-2 z-30 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              playSfx("wipe");
              setStrokes([]);
              setNote("");
            }}
            className="chunky font-display min-h-16 rounded-3xl bg-white text-xl text-slate-600 [--chunky:#cbd5e1]"
          >
            🧽 지우기
          </button>
          <button
            type="button"
            onClick={finish}
            disabled={!drew}
            className={`chunky font-display min-h-16 rounded-3xl text-xl ${drew ? "bg-amber-300 text-amber-900 [--chunky:#d9771c]" : "bg-white/80 text-slate-400 [--chunky:#cbd5e1]"}`}
          >
            {tried > 0 ? "이대로 좋아! ✨" : "다 그렸어! ✨"}
          </button>
        </div>
      )}
    </LifeShell>
  );
}

/** 도움을 두 번 청하면 희미하게 모양을 보여 준다 */
function Guide({ k }: { k: number }) {
  const show = useShowTarget();
  if (!show) return null;
  return <path d={toPath(SAMPLE[k], k < 3)} stroke="#CED4DA" strokeWidth={10} strokeDasharray="1 18" strokeLinecap="round" fill="none" />;
}

/** 아이가 그린 선 그대로 색이 차고 눈이 생긴다 */
function Alive({ i, art, fresh }: { i: number; art: Pt[][]; fresh: boolean }) {
  const box = PLACE[i];
  const lines = fitTo(art, box, i < 2);
  const body = lines.length === 1 ? lines[0] : hull(lines.flat());
  const cx = box[0] + box[2] / 2;
  const cy = box[1] + box[3] / 2;
  const drawing = (
    <g>
      {i === 2 && (
        <Bob rotate={12} dur={3} origin={[cx, cy]}>
          {Array.from({ length: 10 }, (_, r) => {
            const a = (r / 10) * Math.PI * 2;
            return <path key={r} d={`M${cx + Math.cos(a) * 56} ${cy + Math.sin(a) * 56}L${cx + Math.cos(a) * 74} ${cy + Math.sin(a) * 74}`} stroke="#FFA94D" strokeWidth={9} strokeLinecap="round" />;
          })}
        </Bob>
      )}
      {i === 3 && (
        <Bob x={4} dur={0.4}>
          <path d={`M${cx - 18} ${box[1] + box[3] - 12}v32h-12M${cx + 18} ${box[1] + box[3] - 12}v32h12`} stroke={EDGE[3]} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Bob>
      )}
      <path d={toPath(body, true)} fill={FILL[i]} />
      {lines.map((l, j) => (
        <path key={j} d={toPath(l)} stroke={EDGE[i]} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {i === 0 && (
        <g>
          <path d={`M${cx - 22} ${box[1] + box[3]}v-40q0 -18 22 -18t22 18v40Z`} fill="#A5673F" />
          <circle cx={cx + 12} cy={box[1] + box[3] - 22} r={4} fill="#FFD43B" />
          <Face x={cx} y={box[1] + 40} k={1.7} mood="giggle" />
        </g>
      )}
      {i === 1 && (
        <Bob y={-10} dur={1.6}>
          <circle cx={cx + 56} cy={box[1] - 4} r={10} fill="#fff" opacity={0.85} />
          <circle cx={cx + 68} cy={box[1] - 24} r={14} fill="#fff" opacity={0.7} />
        </Bob>
      )}
      {i >= 2 && <Face x={cx} y={cy - 2} k={i === 2 ? 1.2 : 1.35} mood={i === 2 ? "sleepy" : "smile"} />}
    </g>
  );
  return (
    <motion.g initial={fresh ? { scale: 2.1, x: 200 - cx, y: 200 - cy } : false} animate={{ scale: 1, x: 0, y: 0 }} transition={{ type: "spring", stiffness: 130, damping: 11 }} style={origin(cx, cy)}>
      {i === 3 ? (
        <Bob x={40} dur={3}>
          {drawing}
        </Bob>
      ) : (
        <Bob y={i === 0 ? 0 : -3} rotate={i < 2 ? 0.8 : 0} dur={1.4} origin={[cx, box[1] + box[3]]}>
          {drawing}
        </Bob>
      )}
    </motion.g>
  );
}
