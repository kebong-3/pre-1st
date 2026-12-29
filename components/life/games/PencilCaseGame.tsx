"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell from "../LifeShell";
import { SvgHint, SwipeArea, TargetGlow, inRect, shuffled } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import type { Pt } from "@/lib/shapes";
import { Bob, Bubble, Cast, DragItem, Face, MyPet, Pop, Splat, T, origin, useBodyGame, useSoftSfx, useSvgSwipe, type Box } from "./body/parts";
import { ThingArt, type ThingId } from "./body/Stationery";

const game = LIFE_BY_ID.get("pencilcase")!;

type Home = "case" | "locker" | "house";
type Thing = { id: ThingId; label: string; to: Home; why: string; ok: string };
/** 한 층에 세 개씩 */
const FLOORS: Thing[][] = [
  [
    { id: "pencil", label: "깎은 연필", to: "case", why: "깎은 연필은 날마다 써요. 작은 필통에 쏙!", ok: "연필은 필통 주인!" },
    { id: "toy", label: "장난감 지우개", to: "house", why: "장난감 지우개는 자꾸 놀고 싶어져요. 집에서 기다리게 해요.", ok: "집에서 놀자, 부릉!" },
    { id: "glue", label: "풀", to: "locker", why: "풀은 만들 때만 써요. 사물함에 넣어 둬요.", ok: "풀은 사물함에서 쿨쿨." },
  ],
  [
    { id: "eraser", label: "네모 지우개", to: "case", why: "네모난 민무늬 지우개는 필통에 꼭 있어야 해요.", ok: "잘 지워지는 네모!" },
    { id: "sharp", label: "샤프", to: "house", why: "샤프는 심이 톡톡 부러져요. 지금은 집에 둬요.", ok: "더 크면 만나자!" },
    { id: "scissors", label: "가위", to: "locker", why: "가위는 만들 때만 써요. 사물함에 넣어 둬요.", ok: "가위는 사물함에!" },
  ],
  [
    { id: "knife", label: "칼", to: "house", why: "칼은 집에서 어른과 함께만 써요. 집으로 보내요.", ok: "칼은 집에서 어른과!" },
    { id: "white", label: "수정 테이프", to: "house", why: "연필은 지우개로 지우면 돼요. 수정 테이프는 집에 둬요.", ok: "지우개면 충분해!" },
    { id: "tape", label: "테이프", to: "house", why: "테이프는 교실에 있어요. 집에 두고 가도 돼요.", ok: "집에서 데굴데굴~" },
  ],
];
const ITEM_X = [72, 200, 328];
const ITEM_Y = 250;
const HOMES: { id: Home; label: string; box: Box }[] = [
  { id: "case", label: "필통", box: [10, 338, 122, 118] },
  { id: "locker", label: "사물함", box: [139, 338, 122, 118] },
  { id: "house", label: "집", box: [268, 338, 122, 118] },
];
const FLOOR_Y = 320;
const ZIP: [number, number] = [96, 304];

/**
 * 필통 준비하기.
 * 0 떨어뜨려 소리 비교 → 1~3 삼층 필통 괴물의 물건을 필통·사물함·집으로 → 4 지퍼 닫기
 */
export default function PencilCaseGame({ onAgain }: { onAgain: () => void }) {
  const { flow, s, win, isWon, later, say } = useBodyGame(game);
  const svg = useRef<SVGSVGElement>(null);
  const soft = useSoftSfx(120);
  const [fell, setFell] = useState({ cloth: false, iron: false });
  const [floors] = useState(() => FLOORS.map((f) => shuffled(f)));
  const [placed, setPlaced] = useState<ThingId[]>([]);
  const [cheer, setCheer] = useState("");
  const [zip, setZip] = useState(0);

  const drop = (which: "cloth" | "iron", p: Pt) => {
    if (isWon()) return false;
    if (p.y < 235) {
      flow.miss("책상 아래 바닥까지 쭉 끌어서 톡 떨어뜨려 봐요.");
      return false;
    }
    const next = { ...fell, [which]: true };
    setFell(next);
    if (which === "iron") {
      playSfx("tray");
      later(() => playSfx("drum"), 90);
      later(() => playSfx("tray"), 220);
      later(() => playSfx("coin"), 380);
    } else playSfx("step");
    if (next.cloth && next.iron) later(() => win(2000), 900);
    return true;
  };

  const put = (t: Thing, p: Pt) => {
    if (isWon()) return false;
    const h = HOMES.find((x) => inRect(p, x.box, 4)) ?? HOMES.find((x) => inRect(p, x.box, 26));
    if (!h) {
      flow.miss("아래에 있는 필통, 사물함, 집 가운데 한 곳에 놓아요.");
      return false;
    }
    if (h.id !== t.to) {
      flow.miss(t.why);
      return false;
    }
    playSfx(h.id === "case" ? "zip" : h.id === "locker" ? "shelf" : "door");
    setCheer(t.ok);
    const next = [...placed, t.id];
    setPlaced(next);
    if (floors[s - 1].every((x) => next.includes(x.id))) {
      later(() => playSfx("burp"), 300);
      win(2000);
      later(() => setCheer(""), 1900);
    }
    return true;
  };

  const zipSwipe = useSvgSwipe(svg, {
    dir: "right",
    length: ZIP[1] - ZIP[0],
    disabled: s !== 4 || zip >= 1,
    tapAt: [[40, 200, 320, 200]],
    onProgress: (t) => {
      if (isWon()) return;
      if (t > zip) soft("zip");
      setZip(t);
    },
    onDone: () => {
      if (isWon()) return;
      setZip(1);
      playSfx("zip");
      say("담임 선생님이 다르게 말씀하시면, 그 말씀이 맞아요!", "bori");
      win(3600);
    },
  });

  const help = () => {
    if (s === 0) {
      setFell({ cloth: true, iron: true });
      playSfx("tray");
      win();
    } else if (s <= 3) {
      setPlaced([...placed, ...floors[s - 1].map((t) => t.id).filter((id) => !placed.includes(id))]);
      win();
    } else {
      setZip(1);
      win(2600);
    }
  };

  const items = s >= 1 && s <= 3 ? floors[s - 1] : [];
  const nextIndex = items.findIndex((t) => !placed.includes(t.id));
  let hint: { from: [number, number]; to?: [number, number] } | null = null;
  if (s === 0) hint = !fell.cloth ? { from: [105, 150], to: [105, 340] } : !fell.iron ? { from: [285, 130], to: [285, 340] } : null;
  else if (nextIndex >= 0) {
    const b = HOMES.find((h) => h.id === items[nextIndex].to)!.box;
    hint = { from: [ITEM_X[nextIndex], ITEM_Y], to: [b[0] + 61, b[1] + 50] };
  } else if (s === 4 && zip < 1) hint = { from: [ZIP[0], 262], to: [ZIP[1], 262] };

  const count = (h: Home) => FLOORS.flat().filter((t) => t.to === h && placed.includes(t.id));
  const boom = s === 0 && fell.iron;

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-violet-50 to-amber-50">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="필통 정리하기">
        <rect x={0} y={0} width={400} height={470} fill="#FFF9EC" />

        {s === 0 && (
          <motion.g animate={boom ? { x: [0, -9, 9, -6, 6, 0], y: [0, 5, -4, 3, 0, 0] } : {}} transition={{ duration: 0.45 }}>
            <rect x={0} y={FLOOR_Y} width={400} height={150} fill="#EBCB98" />
            <path d={`M0 ${FLOOR_Y + 50}H400M0 ${FLOOR_Y + 102}H400`} stroke="#DDB578" strokeWidth={4} />
            <rect x={20} y={190} width={360} height={26} rx={8} fill="#C99A6B" />
            <rect x={44} y={214} width={18} height={126} fill="#B5835A" />
            <rect x={338} y={214} width={18} height={126} fill="#B5835A" />
            <MyPet x={134} y={222} size={132} mood={boom ? "surprised" : fell.cloth ? "happy" : "curious"} />
            {!fell.cloth ? (
              <DragItem svg={svg} at={[105, 152]} hit={[150, 90]} label="천 필통" onDrop={(p) => drop("cloth", p)}>
                <ClothCase />
                <T x={0} y={-38} size={19} fill="#7048E8">
                  천 필통
                </T>
              </DragItem>
            ) : (
              <motion.g initial={{ y: -170 }} animate={{ y: 0 }} transition={{ duration: 0.4, ease: "easeIn" }}>
                <g transform="translate(110 392)">
                  <ClothCase sleepy />
                </g>
                <Bubble x={110} y={362} text="폭…" size={24} />
              </motion.g>
            )}
            {!fell.iron ? (
              <DragItem svg={svg} at={[285, 118]} hit={[160, 150]} label="철 필통" onDrop={(p) => drop("iron", p)}>
                <g transform="translate(-75 -72)">
                  <Tower from={0} k={1} />
                </g>
              </DragItem>
            ) : (
              <g>
                <motion.g initial={{ y: -200, rotate: 0 }} animate={{ y: 0, rotate: 24 }} transition={{ duration: 0.35, ease: "easeIn" }}>
                  <g transform="translate(215 312) scale(0.9)">
                    <Tower from={0} k={1} mood="wow" />
                  </g>
                </motion.g>
                <Pop at={[285, 270]} delay={0.3}>
                  <path d="M190 262l20 -26l-6 -30l34 10l22 -30l22 28l36 -14l-4 34l32 18l-32 18l6 30l-36 -10l-22 24l-20 -24l-34 8l4 -26Z" fill="#FFE066" stroke="#F08C00" strokeWidth={4} strokeLinejoin="round" />
                  <T x={262} y={266} size={32} fill="#E8590C">
                    와장창!
                  </T>
                </Pop>
                <Splat x={290} y={350} items={["✏️", "🔩", "📎", "🧸", "✏️", "🔔", "🪀"]} r={130} size={28} />
              </g>
            )}
            {!boom && !fell.cloth && <TargetGlow rect={[30, 350, 340, 90]} />}
          </motion.g>
        )}

        {s >= 1 && s <= 3 && (
          <g>
            <rect x={0} y={196} width={400} height={274} fill="#F6E2BE" />
            <rect x={0} y={194} width={400} height={7} fill="#E3C48F" />
            <Bob y={-5} rotate={1.5} dur={1.1} origin={[200, 196]}>
              <g transform="translate(136 60) scale(0.86)">
                <Tower from={s - 1} open mood={flow.toast ? "giggle" : "smile"} k={1} legs />
              </g>
            </Bob>
            <MyPet x={-14} y={70} size={140} mood={flow.toast ? "cheer" : "curious"} />
            <Bubble x={232} y={s === 1 ? 52 : 76} text={flow.toast ? "꺼억~ 가벼워!" : cheer || ["", "와구와구, 다 내 거!", "꺼억, 좀 무겁네…", "휴, 거의 다 왔다!"][s]} size={17} />

            {HOMES.map((h) => (
              <g key={h.id}>
                <HomeArt id={h.id} box={h.box} />
                {count(h.id).map((t, i) => (
                  <Pop key={t.id} at={[h.box[0] + 24 + i * 22, h.box[1] + 58]}>
                    <g transform={`translate(${h.box[0] + 20 + i * 21} ${h.box[1] + 62}) scale(0.36)`}>
                      <ThingArt id={t.id} />
                    </g>
                  </Pop>
                ))}
                <T x={h.box[0] + 61} y={h.box[1] + 108} size={21} fill={h.id === "case" ? "#fff" : h.id === "locker" ? "#fff" : "#7A3E00"}>
                  {h.label}
                </T>
              </g>
            ))}
            {nextIndex >= 0 && <TargetGlow rect={HOMES.find((h) => h.id === items[nextIndex].to)!.box} pad={2} />}
            {items.map((t, i) =>
              placed.includes(t.id) ? null : (
                <DragItem key={t.id} svg={svg} at={[ITEM_X[i], ITEM_Y]} hit={[118, 108]} label={t.label} onDrop={(p) => put(t, p)}>
                  <rect x={-57} y={-50} width={114} height={102} rx={24} fill="#fff" stroke="#E9DDC7" strokeWidth={4} />
                  <g transform="translate(0 -10)">
                    <ThingArt id={t.id} />
                  </g>
                  <T x={0} y={42} size={t.label.length > 5 ? 16 : 19}>
                    {t.label}
                  </T>
                </DragItem>
              ),
            )}
          </g>
        )}

        {s === 4 && (
          <g>
            <rect x={0} y={330} width={400} height={140} fill="#F6E2BE" />
            {/* 큰 천 필통과 지퍼 */}
            <motion.g animate={zip >= 1 ? { scale: [1, 1.08, 0.96, 1] } : {}} style={origin(200, 270)}>
              <rect x={60} y={214} width={280} height={136} rx={40} fill="#B197FC" stroke="#7950F2" strokeWidth={6} />
              <path d={`M${ZIP[0]} 262Q200 ${262 - (1 - zip) * 70} ${ZIP[1]} 262Q200 ${262 + (1 - zip) * 12} ${ZIP[0]} 262Z`} fill="#5F3DC4" />
              {zip < 0.98 && (
                <g opacity={1 - zip * 0.7}>
                  {[0, 1, 2].map((i) => (
                    <g key={i} transform={`translate(${150 + i * 30} ${240 - (1 - zip) * 8}) scale(0.6) rotate(${i * 4 - 50})`}>
                      <ThingArt id="pencil" />
                    </g>
                  ))}
                  <g transform={`translate(256 ${246 - (1 - zip) * 6}) scale(0.62)`}>
                    <ThingArt id="eraser" />
                  </g>
                </g>
              )}
              <rect x={60} y={264} width={280} height={86} rx={36} fill="#B197FC" />
              <path d={`M${ZIP[0]} 263H${ZIP[1]}`} stroke="#fff" strokeWidth={7} strokeDasharray="5 5" />
              <path d={`M${ZIP[0]} 263H${ZIP[0] + (ZIP[1] - ZIP[0]) * zip}`} stroke="#FFD43B" strokeWidth={9} />
              <Face x={200} y={306} k={1.6} mood={zip >= 1 ? "giggle" : "smile"} />
              <g transform={`translate(${ZIP[0] + (ZIP[1] - ZIP[0]) * zip} 263)`}>
                <circle r={17} fill="#FFD43B" stroke="#F08C00" strokeWidth={5} />
                <rect x={-7} y={12} width={14} height={28} rx={6} fill="#FFD43B" stroke="#F08C00" strokeWidth={4} />
              </g>
            </motion.g>
            {/* 선생님 쪽지 */}
            <rect x={132} y={22} width={256} height={104} rx={18} fill="#fff" stroke="#8CE99A" strokeWidth={5} />
            <path d="M136 100L108 116L138 112Z" fill="#fff" />
            <T x={260} y={56} size={19} fill="#2B8A3E">
              담임 선생님이
            </T>
            <T x={260} y={83} size={19} fill="#2B8A3E">
              다르게 말씀하시면
            </T>
            <T x={260} y={110} size={20} fill="#E8590C">
              그 말씀이 맞아요!
            </T>
            <Cast id="bori" x={-10} y={40} size={150} mood="wink" />
            <MyPet x={-10} y={330} size={140} mood={zip >= 1 ? "cheer" : "happy"} />
            <g transform="translate(262 376) scale(0.78)">
              <Tower from={2} k={1} legs mood="giggle" />
            </g>
            <Bubble x={312} y={376} text={zip >= 1 ? "폭! 조용하다!" : "나도 홀쭉해졌어!"} size={18} />
          </g>
        )}

        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${placed.length}-${fell.cloth}-${fell.iron}`} delay={s === 0 ? 5 : 8} />}
        <SwipeArea swipe={zipSwipe} label="지퍼 닫기" />
      </svg>
    </LifeShell>
  );
}

function ClothCase({ sleepy = false }: { sleepy?: boolean }) {
  return (
    <g>
      <rect x={-68} y={-26} width={136} height={56} rx={24} fill="#B197FC" stroke="#7950F2" strokeWidth={4} />
      <path d="M-52 -12H52" stroke="#FFD43B" strokeWidth={5} strokeDasharray="5 4" />
      <circle cx={56} cy={-12} r={7} fill="#FFD43B" stroke="#F08C00" strokeWidth={3} />
      <Face x={0} y={8} mood={sleepy ? "sleepy" : "smile"} />
    </g>
  );
}

/** 삼층 필통 괴물. from: 비어서 사라진 층 수(0이면 세 층 다) */
function Tower({ from, k, open = false, legs = false, mood = "smile" }: { from: number; k: number; open?: boolean; legs?: boolean; mood?: "smile" | "wow" | "giggle" }) {
  const C = ["#FF8787", "#FFC078", "#74C0FC"];
  const n = 3 - from;
  const top = 144 - n * 38;
  return (
    <g transform={`scale(${k})`}>
      {legs && (
        <Bob x={3} dur={0.5}>
          <path d="M44 142v16h-14M106 142v16h14" stroke="#495057" strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Bob>
      )}
      {Array.from({ length: n }, (_, i) => (
        <g key={i}>
          <rect x={4} y={144 - (i + 1) * 38} width={142} height={36} rx={9} fill={C[(i + from) % 3]} stroke="#495057" strokeWidth={4} />
          <circle cx={132} cy={144 - (i + 1) * 38 + 18} r={5} fill="#fff" stroke="#495057" strokeWidth={3} />
          <path d={`M18 ${144 - (i + 1) * 38 + 10}h40`} stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.6} />
        </g>
      ))}
      {/* 뚜껑: 열리면 혀가 쏙 */}
      <g transform={`rotate(${open ? -9 : 0} 4 ${top})`}>
        <path d={`M4 ${top}Q4 ${top - 36} 40 ${top - 36}H110Q146 ${top - 36} 146 ${top}Z`} fill="#9775FA" stroke="#495057" strokeWidth={4} strokeLinejoin="round" />
        <path d={`M22 ${top - 34}l-8 -20l22 16M128 ${top - 34}l8 -20l-22 16`} fill="#9775FA" stroke="#495057" strokeWidth={4} strokeLinejoin="round" />
        <circle cx={52} cy={top - 18} r={12} fill="#fff" stroke="#495057" strokeWidth={3} />
        <circle cx={98} cy={top - 18} r={12} fill="#fff" stroke="#495057" strokeWidth={3} />
        {mood === "giggle" ? (
          <path d={`M44 ${top - 16}q8 -9 16 0M90 ${top - 16}q8 -9 16 0`} stroke="#212529" strokeWidth={4} fill="none" strokeLinecap="round" />
        ) : (
          <>
            <circle cx={54} cy={top - 17} r={mood === "wow" ? 3 : 6} fill="#212529" />
            <circle cx={96} cy={top - 17} r={mood === "wow" ? 3 : 6} fill="#212529" />
          </>
        )}
      </g>
      <path d={`M20 ${top}l9 11l9 -11l9 11l9 -11l9 11l9 -11l9 11l9 -11l9 11l9 -11l9 11l9 -11Z`} fill="#fff" stroke="#495057" strokeWidth={2.5} strokeLinejoin="round" />
      {open && <path d={`M62 ${top + 4}Q60 ${top + 40} 78 ${top + 40}Q92 ${top + 40} 90 ${top + 4}Z`} fill="#FF8FA3" stroke="#E64980" strokeWidth={3} />}
    </g>
  );
}

function HomeArt({ id, box: [x, y, w, h] }: { id: Home; box: Box }) {
  if (id === "case")
    return (
      <g>
        <rect x={x} y={y + 22} width={w} height={h - 22} rx={26} fill="#9775FA" stroke="#7048E8" strokeWidth={4} />
        <path d={`M${x + 14} ${y + 36}H${x + w - 14}`} stroke="#FFD43B" strokeWidth={6} strokeDasharray="6 5" />
      </g>
    );
  if (id === "locker")
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} rx={12} fill="#4DABF7" stroke="#1C7ED6" strokeWidth={4} />
        <rect x={x + 9} y={y + 10} width={w - 18} height={h - 42} rx={8} fill="#D0EBFF" />
        <circle cx={x + w - 18} cy={y + h - 18} r={6} fill="#FFD43B" />
      </g>
    );
  return (
    <g>
      <path d={`M${x} ${y + 36}L${x + w / 2} ${y - 8}L${x + w} ${y + 36}Z`} fill="#FF8787" stroke="#E03131" strokeWidth={4} strokeLinejoin="round" />
      <rect x={x + 6} y={y + 34} width={w - 12} height={h - 34} rx={8} fill="#FFE8CC" stroke="#F59F00" strokeWidth={4} />
    </g>
  );
}
