"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { CHARACTERS, type CastId } from "@/lib/cast";
import { LIFE_BY_ID, type HearId } from "@/lib/life";
import { HEAR_TALK, type HearCard, type HearTalk } from "@/lib/life-hear";
import { PALETTES } from "@/lib/pet";
import { pulipVoiceOf } from "@/lib/pulip-voices";
import { playSfx, type Sfx } from "@/lib/sfx";
import type { Species } from "@/lib/species";
import { useAppStore } from "@/lib/store";
import { isSpeaking, speakAs, speakToy, toSpeakable } from "@/lib/tts";
import LifeShell from "../LifeShell";
import { SvgHint, useAssist } from "../kit";
import { HoldButton, useHold, wrap } from "./body/hold";
import { Bob, Bubble, Cast, MyPet, Pop, Splat, T, origin, useBodyGame } from "./body/parts";

/** 귀가 뛰어다니는 자리(두 짝이 서로 다른 곳에 있게 번갈아 쓴다) */
const HOPS: [number, number][][] = [
  [[84, 330], [300, 390], [70, 210], [200, 400], [330, 250]],
  [[316, 320], [92, 400], [330, 180], [60, 290], [210, 330]],
];
const BYE = ["앗, 간지러워!", "히히, 여기지롱!", "조금만 더 놀래!"];
const WAIT = ["나는 다음이야!", "아직 내 차례 아니야!", "나 부른 거 아니지? 히히!"];
const CARD_X = [72, 200, 328];
/** 목소리 카드마다의 소리 크기 */
const LOUD: Record<string, number> = { "🤫": 0.4, "🙂": 0.75, "📣": 1 };

/**
 * 산책 나간 귀 붙이기: 0 뛰어다니는 귀 잡기 → 1 뭐라고 했게 → 2 들은 차례대로 → 3 꾹 누르고 귀 기울이기.
 * 다른 그림을 골라도 틀린 것이 아니라 그 그림이 정말로 나타날 뿐이고, 말을 한 번 더 들려준다.
 */
export default function HearGame({ id, onAgain }: { id: HearId; onAgain: () => void }) {
  const game = LIFE_BY_ID.get(id)!;
  const talk = HEAR_TALK[id];
  const { flow, s, win, isWon, later } = useBodyGame(game);
  const pet = useAppStore((st) => st.pet);
  const own = talk.who === "pet" ? { species: pet?.species ?? "bunny", color: PALETTES[pet?.color ?? "peach"].base } : { species: CHARACTERS[talk.who].species, color: PALETTES[CHARACTERS[talk.who].color].base };
  const [caught, setCaught] = useState([false, false]);
  const [on, setOn] = useState(false);
  const [round, setRound] = useState(0);
  const [got, setGot] = useState(0);
  const [heard, setHeard] = useState(false);

  /* ---------- 0 귀 잡기 ---------- */
  const catchEar = (i: number) => {
    if (s !== 0 || isWon() || caught[i]) return;
    playSfx("find");
    const n = caught.map((c, k) => c || k === i);
    setCaught(n);
    if (n.every(Boolean)) win(1500);
  };

  /* ---------- 3 귀 기울이기 ---------- */
  const listen = () => {
    if (s !== 3 || heard) return;
    setHeard(true);
    setOn(true);
    playSfx("pop");
    [0, 1, 2].forEach((k) => later(() => playSfx(talk.secret.sfx, k), 700 + k * 420));
    if (id === "hear-tiny") {
      later(() => playSfx("yay"), 2100);
      later(() => speakAs("pet", "안녕!"), 2500);
      win(4600);
    } else {
      later(() => speakAs(talk.who, toSpeakable(`어? ${talk.secret.text} 소리가 나!`)), 2000);
      win(4200);
    }
  };
  const hold = useHold({ on: s === 3 && !heard, full: 2.2, enough: 0.6, onLetGo: listen, sound: "tick" });

  const help = () => {
    if (s === 0) {
      setCaught([true, true]);
      win(1300);
    } else if (s === 1) {
      setRound(3);
      win(1500);
    } else if (s === 2) {
      setGot(talk.order.seq.length);
      win(1700);
    } else listen();
  };

  const body = (x: number, y: number, size: number, mood: "happy" | "surprised" | "cheer" | "worried" | "love") => (talk.who === "pet" ? <MyPet x={x} y={y} size={size} mood={mood} earless={!on} /> : <Cast id={talk.who} x={x} y={y} size={size} mood={mood} earless={!on} />);

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-emerald-100 to-amber-50">
      <svg viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="귀가 산책 나간 친구와 듣기 놀이">
        {s === 0 && (
          <g>
            <ellipse cx={200} cy={420} rx={230} ry={70} fill="#B2F2BB" opacity={0.7} />
            {body(130, 18, 140, caught.some(Boolean) ? "cheer" : "worried")}
            <T x={200} y={184} size={20}>
              {caught.filter(Boolean).length === 0 ? "내 귀 좀 잡아 줘!" : caught.every(Boolean) ? "고마워!" : "한 짝 더!"}
            </T>
            {[0, 1].map((i) => (
              <RunningEar key={i} side={i as 0 | 1} species={own.species} color={own.color} caught={caught[i]} onCatch={() => catchEar(i)} />
            ))}
          </g>
        )}
        {s === 1 && <Guess talk={talk} round={round} volume={id === "hear-size"} body={body} onRound={(n) => (n >= 3 ? (setRound(3), win(1900)) : setRound(n))} later={later} />}
        {s === 2 && <Order talk={talk} got={got} onGot={(n) => (setGot(n), n >= talk.order.seq.length && win(2300))} body={body} later={later} />}
        {s === 3 && (
          <g>
            <defs>
              <radialGradient id="hush" cx="50%" cy="45%" r="50%">
                <stop offset="0%" stopColor="#1F2A5A" stopOpacity={0.9} />
                <stop offset="55%" stopColor="#1F2A5A" stopOpacity={0.6} />
                <stop offset="100%" stopColor="#1F2A5A" stopOpacity={0} />
              </radialGradient>
            </defs>
            {/* 조용해질수록 어둑어둑 */}
            <motion.rect x={0} y={0} width={400} height={470} fill="url(#hush)" initial={false} animate={{ opacity: heard ? 0.15 : hold.v * 0.75 }} pointerEvents="none" />
            {body(120, 70, 160, heard ? "love" : hold.v > 0 ? "surprised" : "happy")}
            {!heard &&
              [0, 1].map((i) => (
                <motion.g key={i} initial={false} animate={{ x: 200 + (i ? 1 : -1) * (120 - hold.v * 74), y: 196 - hold.v * 100 }} transition={{ type: "spring", stiffness: 200, damping: 16 }}>
                  <Ear side={i as 0 | 1} species={own.species} color={own.color} k={0.9} />
                </motion.g>
              ))}
            {heard && <Splat x={200} y={100} items={["✨", "💛", "✨", "🎵", "💛"]} r={120} size={26} />}
            {heard ? <Secret talk={talk} hatch={id === "hear-tiny"} /> : <HoldButton hold={hold} emoji="👂" label={hold.v >= 1 ? "이제 손을 떼 봐!" : hold.v > 0 ? "쉿… 귀가 다가와!" : "꾹 누르고 있기"} color="#12B886" />}
            {!heard && hold.v === 0 && <SvgHint from={[200, 386]} resetKey="listen" delay={3} />}
          </g>
        )}
      </svg>
    </LifeShell>
  );
}

type Body = (x: number, y: number, size: number, mood: "happy" | "surprised" | "cheer" | "worried" | "love") => React.ReactNode;

/* ---------------- 다리 달린 귀 ---------------- */

const POINTY: ReadonlySet<Species> = new Set<Species>(["cat", "fox", "puppy"]);
function Ear({ side, species, color, k = 1, happy = false }: { side: 0 | 1; species: Species; color: string; k?: number; happy?: boolean }) {
  const long = species === "bunny";
  const h = long ? 46 : 32;
  const d = POINTY.has(species) ? `M-28 26Q-24 -${h - 6} 0 -${h + 4}Q24 -${h - 6} 28 26Q0 38 -28 26Z` : `M-28 14C-34 -${h + 14} 34 -${h + 14} 28 14C26 38 -26 38 -28 14Z`;
  return (
    <g transform={`scale(${side ? -k : k} ${k}) rotate(-8)`}>
      <path d="M-10 28L-14 46L-22 46M10 28L14 46L6 46" stroke="#4A3B52" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill={color} stroke="#4A3B52" strokeWidth={4} strokeLinejoin="round" />
      <ellipse cx={0} cy={-h * 0.35} rx={13} ry={h * 0.52} fill="#FFB3C6" />
      {happy ? (
        <path d="M-14 12Q-9 5 -4 12M4 12Q9 5 14 12" stroke="#2B2140" strokeWidth={3.4} fill="none" strokeLinecap="round" />
      ) : (
        <>
          <circle cx={-9} cy={11} r={4.4} fill="#2B2140" />
          <circle cx={9} cy={11} r={4.4} fill="#2B2140" />
          <circle cx={-7.6} cy={9.4} r={1.5} fill="#fff" />
          <circle cx={10.4} cy={9.4} r={1.5} fill="#fff" />
        </>
      )}
      <path d="M-5 19Q0 24 5 19" stroke="#2B2140" strokeWidth={3} fill="none" strokeLinecap="round" />
    </g>
  );
}

/** 두 번 만지면 잡히는 귀: 첫 번째는 간지러워서 폴짝, 두 번째는 품에 쏙 */
function RunningEar({ side, species, color, caught, onCatch }: { side: 0 | 1; species: Species; color: string; caught: boolean; onCatch: () => void }) {
  const reduce = useReducedMotion();
  const assist = useAssist();
  const [hop, setHop] = useState(0);
  const [tick, setTick] = useState(0);
  const slow = assist.level >= 1 || Boolean(reduce);
  useEffect(() => {
    if (caught || slow || tick > 0) return;
    const t = setInterval(() => setHop((h) => h + 1), 1700 + side * 350);
    return () => clearInterval(t);
  }, [caught, slow, tick, side]);
  const [x, y] = caught ? [172 + side * 56, 236] : HOPS[side][hop % HOPS[side].length];
  const tap = () => {
    if (caught) return;
    if (tick > 0) return onCatch();
    playSfx("squeak", side * 3);
    setTick(1);
    setHop((h) => h + 1);
  };
  return (
    <motion.g role="button" aria-label={caught ? "잡은 귀" : "뛰어다니는 귀"} onPointerDown={tap} style={{ cursor: "pointer" }} initial={false} animate={{ x, y }} transition={{ type: "spring", stiffness: 90, damping: 12 }}>
      <rect x={-56} y={-66} width={112} height={128} rx={36} fill="transparent" />
      <motion.g animate={caught || reduce ? { y: 0, rotate: 0 } : { y: [0, -14, 0], rotate: [-7, 7, -7] }} transition={{ repeat: caught ? 0 : Infinity, duration: tick ? 0.8 : 0.45 }}>
        <Ear side={side} species={species} color={color} happy={caught} />
      </motion.g>
      {tick === 1 && !caught && <Bubble x={0} y={-52} text={BYE[(hop + side) % BYE.length]} size={17} free />}
    </motion.g>
  );
}

/* ---------------- 뭐라고 했게 ---------------- */

/** 앞말이 다 끝나면 여러 조각의 말을 차례로 들려준다. 조각이 끝날 때마다 onPart. 돌려주는 함수로 멈춘다 */
function tellAfter(who: string, lines: string[], onPart: (n: number) => void, opts: { sfx?: Sfx; wait?: number } = {}): () => void {
  let off = false;
  const ts: ReturnType<typeof setTimeout>[] = [];
  const at = (fn: () => void, ms: number) => void ts.push(setTimeout(() => !off && fn(), ms));
  const part = (i: number) => {
    let done = false;
    const end = () => {
      if (off || done) return;
      done = true;
      onPart(i + 1);
      if (i + 1 < lines.length) at(() => part(i + 1), 450);
    };
    if (!speakAs(who, toSpeakable(lines[i]), { onEnd: end })) at(end, 500);
    // 소리가 막힌 기기에서도 글이 나오게
    at(end, 2600 + lines[i].length * 260);
  };
  const begin = Date.now();
  const go = () => {
    if (isSpeaking() && Date.now() - begin < 8000) return at(go, 180);
    if (!opts.sfx) return part(0);
    [0, 1, 2].forEach((k) => at(() => playSfx(opts.sfx!, k), k * 420));
    at(() => part(0), 1450);
  };
  at(go, opts.wait ?? 100);
  return () => {
    off = true;
    ts.forEach(clearTimeout);
  };
}

function Guess({ talk, round, volume, body, onRound, later }: { talk: HearTalk; round: number; volume: boolean; body: Body; onRound: (n: number) => void; later: (fn: () => void, ms: number) => void }) {
  const assist = useAssist();
  const r = talk.rounds[Math.min(2, round)];
  /** 다시 듣기 번호. noisy면 시끄러운 첫마디 */
  const [ask, setAsk] = useState({ round: 0, n: 0, noisy: Boolean(talk.rounds[0].noise) });
  const [told, setTold] = useState(0);
  const [pick, setPick] = useState<{ i: number; n: number; early?: boolean } | null>(null);
  const [misses, setMisses] = useState(0);
  const busy = useRef(false);
  const right = pick?.i === r.answer && !pick.early;
  const lines = ask.noisy ? [r.noise!.text] : r.say;
  const all = told >= lines.length;

  useEffect(() => {
    if (round >= 3) return;
    const q = talk.rounds[ask.round];
    return tellAfter(talk.by, ask.noisy ? [q.noise!.text] : q.say, setTold, { sfx: ask.noisy ? q.noise!.sfx : q.sfx, wait: ask.round === 0 && ask.n === 0 ? 700 : 150 });
    // round는 답을 맞힌 순간 바뀌지만, 다음 말은 ask가 바뀔 때 시작한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask, talk]);

  const again = (noisy = false) => {
    if (busy.current) return;
    setTold(0);
    setPick(null);
    setAsk((a) => ({ ...a, n: a.n + 1, noisy }));
  };
  const choose = (i: number) => {
    if (busy.current || right) return;
    const c = r.cards[i];
    // 뒷말이 남았으면 카드가 귀띔해 준다
    if (!all && r.say.length > 1) {
      playSfx("squeak");
      setPick({ i, n: (pick?.n ?? 0) + 1, early: true });
      return;
    }
    busy.current = true;
    if (i === r.answer) {
      playSfx("ding");
      setPick({ i, n: (pick?.n ?? 0) + 1 });
      if (volume) sayAt(talk.by, c);
      else speakAs(talk.by, r.yes);
      if (round >= 2) return onRound(3);
      later(() => {
        busy.current = false;
        setPick(null);
        setTold(0);
        setMisses(0);
        setAsk({ round: round + 1, n: 0, noisy: Boolean(talk.rounds[round + 1].noise) });
        onRound(round + 1);
      }, 2300);
      return;
    }
    playSfx("boing");
    setMisses(misses + 1);
    setPick({ i, n: (pick?.n ?? 0) + 1 });
    speakAs("neuti", toSpeakable(c.oops!));
    later(() => {
      busy.current = false;
      again();
    }, 3400);
  };
  const glow = misses >= 2 || assist.level >= 2;
  const oops = pick && !pick.early && !right ? r.cards[pick.i] : null;
  const shown = lines.length > 1 ? lines.slice(0, told) : told ? wrap(lines[0]) : [];

  return (
    <g>
      {/* 말풍선: 다 들은 뒤에 글이 나온다 */}
      <rect x={10} y={6} width={380} height={78} rx={28} fill="#fff" stroke="#FFD43B" strokeWidth={4} />
      <path d="M66 82L58 104L90 82Z" fill="#fff" />
      {shown.length ? shown.map((l, i, a) => <T key={i} x={200} y={(a.length > 1 ? 38 : 54) + i * 30} size={a.length > 1 ? 22 : 27} fill="#343A40">{l}</T>) : <Waves />}
      {ask.noisy && <Bob x={10} y={-6} dur={0.5}><text x={344} y={70} fontSize={46} textAnchor="middle">{r.noise!.emoji}</text></Bob>}

      {talk.by === talk.who ? null : talk.by === "pet" ? <MyPet x={6} y={96} size={112} mood="happy" /> : <Cast id={talk.by as CastId} x={6} y={96} size={112} mood="happy" />}
      {body(talk.by === talk.who ? 6 : 282, 96, 112, right ? "cheer" : oops ? "surprised" : "happy")}
      {!ask.noisy && !right && !oops && <Pill x={200} y={156} emoji="🔁" text="또 듣기" onTap={() => (playSfx("pop"), again())} label="한 번 더 듣기" />}

      {ask.noisy ? (
        all && (
          <Pop at={[200, 320]}>
            <Bob y={-6} dur={1.4}>
              <g role="button" aria-label="다시 말해 줄래?" style={{ cursor: "pointer" }} onClick={() => { playSfx("pop"); speakAs("pet", "다시 말해 줄래?"); later(() => again(), 300); }}>
                <rect x={50} y={262} width={300} height={116} rx={44} fill="#FFD43B" stroke="#F08C00" strokeWidth={5} />
                <text x={106} y={340} fontSize={54} textAnchor="middle">🙋</text>
                <T x={234} y={332} size={29} fill="#5C3D00">다시 말해 줄래?</T>
              </g>
            </Bob>
          </Pop>
        )
      ) : (
        r.cards.map((c, i) => <Card key={`${round}-${i}`} c={c} x={CARD_X[i]} picked={pick?.i === i ? pick.n : 0} dim={right && i !== pick!.i} won={right && i === r.answer} glow={glow && i === r.answer && !right} onTap={() => choose(i)} />)
      )}

      <AnimatePresence>
        {oops && (
          <motion.g key={pick!.n} pointerEvents="none" initial={{ x: -120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 160, opacity: 0 }} transition={{ type: "spring", stiffness: 120, damping: 12 }}>
            <Bob y={-12} rotate={9} dur={0.6} origin={[200, 180]}>
              <text x={200} y={196} fontSize={88} textAnchor="middle">{oops.emoji}</text>
            </Bob>
          </motion.g>
        )}
      </AnimatePresence>
      {(oops || right || pick?.early) && (
        <Pop key={pick!.n} at={[200, 432]}>
          <rect x={8} y={402} width={384} height={62} rx={26} fill={right ? "#FFE066" : "#fff"} stroke={right ? "#FAB005" : "#DEE2E6"} strokeWidth={4} />
          {wrap(right ? r.yes : pick!.early ? "쉿, 뒷말이 더 있대!" : oops!.oops!).map((l, i, a) => <T key={i} x={200} y={(a.length > 1 ? 428 : 441) + i * 25} size={a.length > 1 ? 20 : 24} fill="#5C3D00">{l}</T>)}
        </Pop>
      )}
      {right && <Splat x={CARD_X[pick!.i]} y={310} items={["✨", "⭐", "✨", "💛", "⭐"]} r={90} />}
      {glow && !right && !ask.noisy && all && <SvgHint from={[CARD_X[r.answer], 310]} resetKey={`${round}-${misses}`} delay={1} />}
    </g>
  );
}

/** 목소리 카드: 그 크기로 "안녕!" 하고 말해 준다 */
function sayAt(who: string, c: HearCard) {
  const v = LOUD[c.emoji] ?? 1;
  const base = pulipVoiceOf(who);
  speakToy([{ text: "얘들아, 안녕!", voice: { ...base, range: v < 0.5 ? 0.6 : v < 1 ? 1 : 1.6, pitch: base.pitch + (v < 0.5 ? -1 : v < 1 ? 0 : 2) }, volume: v }]);
}

function Card({ c, x, picked, dim, glow, won, onTap }: { c: HearCard; x: number; picked: number; dim: boolean; won: boolean; glow: boolean; onTap: () => void }) {
  return (
    <g role="button" aria-label={c.name} onClick={onTap} style={{ cursor: "pointer" }} opacity={dim ? 0.35 : 1}>
      <Pop at={[x, 310]}>
        <motion.g key={picked} style={origin(x, 310)} animate={picked ? { rotate: [0, -8, 8, -4, 0], scale: [1, 1.1, 1] } : glow ? { scale: [1, 1.06, 1] } : { scale: 1 }} transition={picked ? { duration: 0.5 } : { repeat: glow ? Infinity : 0, duration: 0.9 }}>
          <rect x={x - 59} y={228} width={118} height={164} rx={28} fill={won ? "#FFF9DB" : "#fff"} stroke={glow || won ? "#FAB005" : "#B2F2BB"} strokeWidth={glow || won ? 8 : 5} />
          <text x={x} y={326} fontSize={70} textAnchor="middle">{c.emoji}</text>
          <T x={x} y={374} size={c.name.length > 3 ? 22 : 26} fill="#343A40">{c.name}</T>
        </motion.g>
      </Pop>
    </g>
  );
}

function Pill({ x, y, emoji, text, label, onTap }: { x: number; y: number; emoji: string; text: string; label: string; onTap: () => void }) {
  return (
    <g role="button" aria-label={label} onClick={onTap} style={{ cursor: "pointer" }}>
      <rect x={x - 74} y={y - 34} width={148} height={68} rx={34} fill="#fff" stroke="#74C0FC" strokeWidth={4} />
      <text x={x - 44} y={y + 11} fontSize={30} textAnchor="middle">{emoji}</text>
      <T x={x + 20} y={y + 8} size={23} fill="#1864AB">{text}</T>
    </g>
  );
}

/** 말하는 동안 말풍선 속 소리 물결 */
function Waves() {
  const reduce = useReducedMotion();
  return (
    <g pointerEvents="none">
      <text x={140} y={58} fontSize={34} textAnchor="middle">👂</text>
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.rect key={i} x={174 + i * 22} y={28} width={12} height={34} rx={6} fill="#74C0FC" style={origin(180 + i * 22, 45)} animate={reduce ? {} : { scaleY: [0.35, 1, 0.35] }} transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.11 }} />
      ))}
    </g>
  );
}

/* ---------------- 차례차례 ---------------- */

function Order({ talk, got, onGot, body, later }: { later: (fn: () => void, ms: number) => void; talk: HearTalk; got: number; onGot: (n: number) => void; body: Body }) {
  const { say, items, seq, made, yes, beat } = talk.order;
  /** 박자를 들려주는 동안 지금 울리는 것 */
  const [ring, setRing] = useState(-1);
  const assist = useAssist();
  const [n, setN] = useState(0);
  const [told, setTold] = useState(0);
  const [no, setNo] = useState<{ i: number; n: number } | null>(null);
  useEffect(() => {
    const wait = n ? 100 : 700;
    if (!beat) return tellAfter(talk.by, [say], setTold, { wait });
    const ts: ReturnType<typeof setTimeout>[] = [];
    const begin = Date.now();
    const go = () => {
      if (isSpeaking() && Date.now() - begin < 8000) return void ts.push(setTimeout(go, 180));
      seq.forEach((k, i) =>
        ts.push(
          setTimeout(() => {
            playSfx(items[k].sfx);
            setRing(k);
            ts.push(setTimeout(() => setRing(-1), 380));
          }, i * 620),
        ),
      );
      ts.push(setTimeout(() => setTold(1), seq.length * 620));
    };
    ts.push(setTimeout(go, wait));
    return () => ts.forEach(clearTimeout);
  }, [talk.by, say, n, beat, seq, items]);
  const done = got >= seq.length;
  const next = seq[got];
  const tap = (i: number) => {
    if (done) return;
    if (i !== next) {
      playSfx("boing");
      setNo({ i, n: (no?.n ?? 0) + 1 });
      return;
    }
    playSfx(items[i].sfx, got * 2);
    setNo(null);
    onGot(got + 1);
    if (got + 1 >= seq.length) later(() => speakAs(talk.by, yes), 350);
  };
  const glow = (no?.n ?? 0) >= 2 || assist.level >= 1;
  const gap = Math.min(92, 330 / seq.length);
  return (
    <g>
      <rect x={10} y={6} width={380} height={78} rx={28} fill="#fff" stroke="#FFD43B" strokeWidth={4} />
      {told ? wrap(say).map((l, i, a) => <T key={i} x={200} y={(a.length > 1 ? 38 : 54) + i * 30} size={a.length > 1 ? 22 : 27} fill="#343A40">{l}</T>) : <Waves />}
      {done ? (
        <g>
          {body(110, 180, 180, "love")}
          <Pop at={[200, 170]}><text x={200} y={196} fontSize={92} textAnchor="middle">{made}</text></Pop>
          <Splat x={200} y={200} items={["✨", "🎵", "💛", "✨", "⭐", "💛"]} r={150} size={30} />
          <Pop at={[200, 420]}>
            <rect x={30} y={384} width={340} height={64} rx={30} fill="#FFE066" stroke="#FAB005" strokeWidth={4} />
            <T x={200} y={426} size={26} fill="#5C3D00">{yes}</T>
          </Pop>
        </g>
      ) : (
        <g>
          {/* 들은 차례 칸 */}
          {seq.map((k, i) => {
            const x = 200 + (i - (seq.length - 1) / 2) * gap;
            return (
              <g key={i} pointerEvents="none">
                <circle cx={x} cy={138} r={35} fill={i < got ? "#FFE066" : "#fff"} stroke={i === got ? "#FAB005" : "#DEE2E6"} strokeWidth={5} strokeDasharray={i < got ? undefined : "9 7"} />
                {i < got ? <Pop at={[x, 138]}><text x={x} y={153} fontSize={40} textAnchor="middle">{items[k].emoji}</text></Pop> : <T x={x} y={147} size={26} fill="#ADB5BD">{i + 1}</T>}
              </g>
            );
          })}
          <Pill x={200} y={222} emoji="🔁" text="또 듣기" label="한 번 더 듣기" onTap={() => { playSfx("pop"); setTold(0); setN(n + 1); }} />
          {items.map((it, i) => (
            <g key={i} role="button" aria-label={it.name} onClick={() => tap(i)} style={{ cursor: "pointer" }}>
              <motion.g key={no?.i === i ? no.n : 0} style={origin(CARD_X[i], 370)} animate={no?.i === i ? { y: [0, -26, 0, -8, 0] } : glow && i === next ? { scale: [1, 1.08, 1] } : { y: 0 }} transition={no?.i === i ? { duration: 0.6 } : { repeat: glow && i === next ? Infinity : 0, duration: 0.9 }}>
                <circle cx={CARD_X[i]} cy={358} r={57} fill={ring === i ? "#FFE066" : "#fff"} stroke={ring === i || (glow && i === next) ? "#FAB005" : "#A5D8FF"} strokeWidth={glow && i === next ? 8 : 5} />
                <text x={CARD_X[i]} y={376} fontSize={58} textAnchor="middle">{it.emoji}</text>
                <T x={CARD_X[i]} y={448} size={23} fill="#343A40">{it.name}</T>
              </motion.g>
            </g>
          ))}
          {no && <Bubble key={no.n} x={CARD_X[no.i]} y={298} text={WAIT[no.n % WAIT.length]} size={19} />}
          {told > 0 && <SvgHint from={[CARD_X[next], 358]} resetKey={`${got}-${no?.n ?? 0}`} delay={7} />}
        </g>
      )}
    </g>
  );
}

/* ---------------- 작은 소리 ---------------- */

function Secret({ talk, hatch }: { talk: HearTalk; hatch: boolean }) {
  const reduce = useReducedMotion();
  if (!hatch)
    return (
      <g>
        <Bob rotate={3} dur={2} origin={[200, 440]}><text x={200} y={440} fontSize={110} textAnchor="middle">{talk.secret.emoji}</text></Bob>
        {[0, 1, 2].map((i) => (
          <motion.g key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 + i * 0.42 }}>
            <T x={96 + i * 104} y={300 + (i % 2) * 26} size={34} fill="#0B7285">톡</T>
          </motion.g>
        ))}
      </g>
    );
  return (
    <g>
      <ellipse cx={200} cy={440} rx={120} ry={26} fill="#FFC9DE" />
      <motion.g style={origin(200, 440)} animate={reduce ? {} : { rotate: [0, -9, 9, -12, 12, 0] }} transition={{ delay: 0.6, duration: 1.4 }}>
        <motion.text x={200} y={436} fontSize={120} textAnchor="middle" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 2, duration: 0.15 }}>🥚</motion.text>
      </motion.g>
      <motion.text x={200} y={436} fontSize={130} textAnchor="middle" style={origin(200, 440)} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: [0.5, 1.25, 1] }} transition={{ delay: 2.05, duration: 0.6 }}>{talk.secret.emoji}</motion.text>
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.5 }}>
        <rect x={236} y={262} width={140} height={60} rx={28} fill="#FFE066" />
        <T x={306} y={303} size={32} fill="#5C3D00">안녕!</T>
      </motion.g>
    </g>
  );
}
