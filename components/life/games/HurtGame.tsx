"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import LifeShell from "../LifeShell";
import { SvgHint, TargetGlow, inRect } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import type { Pt } from "@/lib/shapes";
import { Bob, Bubble, Cast, DragItem, MyPet, Pop, Splat, T, origin, useBodyGame, type Box } from "./body/parts";

const game = LIFE_BY_ID.get("hurt")!;

type WhereId = "head" | "belly" | "knee";
type How = { emoji: string; label: string; end: string };
type Where = { id: WhereId; word: string; who: string; at: [number, number]; chip: [number, number]; sound: string; hows: How[]; care: { emoji: string; label: string; say: string; feel: string }; reply: string };

const KOK: How = { emoji: "🦔", label: "콕콕", end: "콕콕 아파요" };
const UK: How = { emoji: "🥁", label: "욱신욱신", end: "욱신욱신해요" };

const WHERES: Where[] = [
  { id: "head", word: "머리", who: "머리가", at: [200, 92], chip: [62, 74], sound: "띠잉~", hows: [{ emoji: "🔔", label: "띵", end: "띵해요" }, UK, { emoji: "🌀", label: "어질어질", end: "어질어질해요" }], care: { emoji: "🧊", label: "시원한 수건", say: "이마에 시원한 수건을 살살!", feel: "아, 시원하다~" }, reply: "조용한 데 누워서 쉬어요." },
  { id: "belly", word: "배", who: "배가", at: [200, 176], chip: [338, 130], sound: "꾸르륵~", hows: [KOK, UK, { emoji: "🐟", label: "미끌미끌", end: "미끌미끌해요" }], care: { emoji: "♨️", label: "따뜻한 물주머니", say: "배에 따뜻한 물주머니를 살살!", feel: "아, 따뜻하다~" }, reply: "배를 따뜻하게 해 볼게요." },
  { id: "knee", word: "무릎", who: "무릎이", at: [166, 214], chip: [62, 196], sound: "아야야~", hows: [KOK, { emoji: "🐝", label: "따끔따끔", end: "따끔따끔해요" }, UK], care: { emoji: "🩹", label: "반창고", say: "무릎에 반창고를 톡!", feel: "헤헤, 용 그림이다!" }, reply: "깨끗이 씻고 반창고를 붙여요." },
];
const WHENS = [
  { emoji: "🌙", label: "어제부터", reply: "어제부터요? 말해 줘서 고마워요." },
  { emoji: "🌅", label: "아침부터", reply: "아침부터였군요. 잘 말했어요." },
  { emoji: "⏰", label: "방금부터", reply: "방금부터요? 바로 말했네요!" },
];
const CARD_X = [72, 200, 328];
const CARD_Y = 340;
const BODY: Box = [110, 20, 180, 215];
const SHRUG = ["괜찮아! 크아앙!", "진짜 괜찮은데…\n아, 조금?", "사실은… 있잖아…", "말해 볼까?", ""];

/**
 * 아플 때 말하기: 세 가지를 고르면 한 문장이 된다(모든 답이 다 맞다).
 * 0 어디가(청진기) → 1 언제부터(시계) → 2 어떻게(느낌 친구) → 3 말풍선을 입으로 → 4 돌봐 주기
 */
export default function HurtGame({ onAgain }: { onAgain: () => void }) {
  const { flow, s, win, isWon, later, say } = useBodyGame(game);
  const svg = useRef<SVGSVGElement>(null);
  const [where, setWhere] = useState<Where | null>(null);
  const [when, setWhen] = useState<(typeof WHENS)[number] | null>(null);
  const [how, setHow] = useState<How | null>(null);
  /** 3단계: 재채기 → 크게 말하기 → 선생님 대답 */
  const [told, setTold] = useState<"" | "achoo" | "speak" | "reply">("");
  const [cared, setCared] = useState(false);

  const w = where ?? WHERES[1];
  const sentence = where && when && how ? `${where.who} ${when.label} ${how.end}` : "";
  const reply = `${when?.reply ?? ""}\n${w.reply}`;

  const pickWhere = (x: Where) => {
    if (s !== 0 || isWon()) return;
    setWhere(x);
    playSfx(x.id === "belly" ? "burp" : x.id === "head" ? "bell" : "squeak");
    win(2200);
  };
  const pickWhen = (x: (typeof WHENS)[number]) => {
    if (s !== 1 || isWon()) return;
    setWhen(x);
    playSfx("tick");
    win();
  };
  const pickHow = (x: How) => {
    if (s !== 2 || isWon()) return;
    setHow(x);
    playSfx(x.emoji === "🥁" ? "drum" : x.emoji === "🔔" ? "bell" : "boing");
    win(2000);
  };
  const tell = () => {
    if (s !== 3 || told || isWon()) return;
    setTold("achoo");
    playSfx("fire");
    later(() => {
      setTold("speak");
      say(sentence, "maekom");
    }, 1000);
    later(() => {
      setTold("reply");
      say(reply, "somi", true);
    }, 3200);
    later(() => win(1900), 5600);
  };
  const care = () => {
    if (isWon()) return;
    setCared(true);
    playSfx("sparkle");
    win(2300);
  };

  const help = () => {
    if (s === 0) pickWhere(WHERES[1]);
    else if (s === 1) pickWhen(WHENS[1]);
    else if (s === 2) pickHow(w.hows[0]);
    else if (s === 3) {
      setTold("speak");
      say(sentence, "maekom");
      win(2600);
    } else if (s === 4) care();
  };

  /** 놓은 자리에서 가장 가까운 아픈 곳 */
  const nearest = (p: Pt) => WHERES.reduce((a, b) => (Math.min(gap(p, b.at), gap(p, b.chip)) < Math.min(gap(p, a.at), gap(p, a.chip)) ? b : a));

  let hint: { from: [number, number]; to?: [number, number] } | null = null;
  if (s === 0 && !where) hint = { from: [200, 370], to: WHERES[1].at };
  else if (s === 1 && !when) hint = { from: [200, 432], to: [CARD_X[1], CARD_Y] };
  else if (s === 2 && !how) hint = { from: [CARD_X[0], CARD_Y], to: [200, 150] };
  else if (s === 3 && !told) hint = { from: [200, 390], to: [200, 130] };
  else if (s === 4 && !cared) hint = { from: [200, 380], to: w.at };

  const blocks = [where?.who, when?.label, how?.end];
  const mood = cared ? "love" : told === "achoo" ? "surprised" : told ? "proud" : how ? "worried" : where ? "shy" : "happy";

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-rose-50 to-sky-100">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="보건실에 온 매콤이">
        <rect x={0} y={0} width={400} height={470} fill="#FFF5F5" />
        <rect x={0} y={222} width={400} height={248} fill="#E3F1EC" />
        <rect x={318} y={18} width={66} height={66} rx={14} fill="#fff" stroke="#FFC9C9" strokeWidth={4} />
        <path d="M351 32V70M332 51H370" stroke="#FF6B6B" strokeWidth={13} strokeLinecap="round" />
        {/* 침대 */}
        <rect x={56} y={196} width={288} height={34} rx={14} fill="#fff" stroke="#CED4DA" strokeWidth={4} />
        <path d="M74 230V256M326 230V256" stroke="#ADB5BD" strokeWidth={10} strokeLinecap="round" />
        <Bob y={told === "speak" ? -7 : 0} dur={0.35}>
          <Cast id="maekom" x={85} y={-4} size={230} mood={mood} />
        </Bob>

        {/* 느낌이 아픈 데서 살아난다 */}
        {how && !cared && s >= 2 && (
          <Pop at={w.at}>
            <circle cx={w.at[0]} cy={w.at[1]} r={26} fill="#FFE3E3" opacity={0.75} />
            <Bob x={how.emoji === "🌀" ? 0 : 5} y={how.emoji === "🥁" ? 6 : -4} rotate={how.emoji === "🌀" ? 40 : 10} dur={how.emoji === "🥁" ? 0.4 : 0.6} origin={w.at}>
              <text x={w.at[0]} y={w.at[1] + 12} fontSize={34} textAnchor="middle">
                {how.emoji}
              </text>
            </Bob>
          </Pop>
        )}

        {s < 3 && !flow.toast && SHRUG[s] && <Bubble x={s === 0 ? 214 : 246} y={s === 0 ? 46 : 112} text={SHRUG[s]} size={18} />}
        {where && s === 0 && <Bubble x={w.at[0] + 20} y={w.at[1] - 24} text={w.sound} size={22} fill="#FFF3BF" />}

        {/* 0 어디가 */}
        {s === 0 && (
          <g>
            {WHERES.map((x) => (
              <g key={x.id} onClick={() => pickWhere(x)} role="button" aria-label={x.word} style={{ cursor: "pointer" }}>
                <path d={`M${x.chip[0]} ${x.chip[1]}L${x.at[0]} ${x.at[1]}`} stroke="#FFA8A8" strokeWidth={4} strokeDasharray="3 9" strokeLinecap="round" />
                <circle cx={x.at[0]} cy={x.at[1]} r={13} fill="#fff" fillOpacity={0.55} stroke="#FF8787" strokeWidth={4} />
                <rect x={x.chip[0] - 46} y={x.chip[1] - 36} width={92} height={72} rx={24} fill={where?.id === x.id ? "#FFD8A8" : "#fff"} stroke="#FFA8A8" strokeWidth={4} />
                <T x={x.chip[0]} y={x.chip[1] + 9} size={26} fill="#C92A2A">
                  {x.word}
                </T>
              </g>
            ))}
            {!where && (
              <DragItem
                svg={svg}
                at={[200, 370]}
                hit={[120, 120]}
                label="청진기"
                onDrop={(p) => {
                  if (p.y > 268) {
                    flow.miss("청진기를 매콤이 쪽으로 올려서 아픈 곳에 대 봐요.");
                    return false;
                  }
                  pickWhere(nearest(p));
                  return true;
                }}
              >
                <path d="M-34 -42Q-40 0 -6 10Q26 0 20 -42M-6 10V26Q-4 46 24 40" stroke="#495057" strokeWidth={8} fill="none" strokeLinecap="round" />
                <circle cx={30} cy={36} r={18} fill="#ADB5BD" stroke="#495057" strokeWidth={5} />
                <circle cx={30} cy={36} r={8} fill="#fff" />
              </DragItem>
            )}
            {where && (
              <g transform={`translate(${w.at[0]} ${w.at[1]})`}>
                <circle r={20} fill="#ADB5BD" stroke="#495057" strokeWidth={5} />
                <circle r={9} fill="#fff" />
              </g>
            )}
          </g>
        )}

        {/* 완성되어 가는 한 문장 */}
        {s < 3 && (
          <g>
            {["어디가", "언제부터", "어떻게"].map((t, i) => (
              <g key={t}>
                <rect x={12 + i * 128} y={252} width={120} height={40} rx={20} fill={blocks[i] ? "#FFE066" : "#fff"} stroke={i === s ? "#FAB005" : "#DEE2E6"} strokeWidth={4} strokeDasharray={blocks[i] ? undefined : "8 6"} />
                <T x={72 + i * 128} y={279} size={blocks[i] && blocks[i].length > 6 ? 17 : 20} fill={blocks[i] ? "#5C3D00" : "#ADB5BD"}>
                  {blocks[i] ?? t}
                </T>
              </g>
            ))}
          </g>
        )}

        {/* 1 언제부터 */}
        {s === 1 && (
          <g>
            {WHENS.map((x, i) => (
              <Card key={x.label} x={CARD_X[i]} emoji={x.emoji} label={x.label} on={when === x} onPick={() => pickWhen(x)} />
            ))}
            {!when && (
              <DragItem
                svg={svg}
                at={[200, 432]}
                hit={[90, 76]}
                label="시계"
                onDrop={(p) => {
                  const i = CARD_X.findIndex((x) => inRect(p, [x - 58, CARD_Y - 46, 116, 92], 8));
                  if (i < 0) {
                    flow.miss("시계를 그림 위에 올려 봐요. 어떤 그림이든 좋아요.");
                    return false;
                  }
                  pickWhen(WHENS[i]);
                  return true;
                }}
              >
                <circle r={33} fill="#fff" stroke="#4DABF7" strokeWidth={7} />
                <Bob rotate={30} dur={2.4} origin={[0, 0]}>
                  <path d="M0 0V-20" stroke="#495057" strokeWidth={5} strokeLinecap="round" />
                </Bob>
                <path d="M0 0H13" stroke="#495057" strokeWidth={5} strokeLinecap="round" />
              </DragItem>
            )}
          </g>
        )}

        {/* 2 어떻게 */}
        {s === 2 && !how && (
          <g>
            <TargetGlow rect={BODY} />
            {w.hows.map((x, i) => (
              <DragItem
                key={x.label}
                svg={svg}
                at={[CARD_X[i], CARD_Y + 22]}
                hit={[116, 112]}
                label={x.label}
                onDrop={(p) => {
                  if (!inRect(p, BODY, 40)) {
                    flow.miss("느낌 친구를 매콤이한테 데려다줘요.");
                    return false;
                  }
                  pickHow(x);
                  return true;
                }}
              >
                <rect x={-57} y={-52} width={114} height={106} rx={24} fill="#fff" stroke="#B197FC" strokeWidth={4} />
                <Bob x={x.emoji === "🦔" ? 6 : 0} y={x.emoji === "🥁" ? -6 : 0} rotate={x.emoji === "🌀" ? 50 : 8} dur={0.7} origin={[0, -14]}>
                  <text x={0} y={4} fontSize={46} textAnchor="middle">
                    {x.emoji}
                  </text>
                </Bob>
                <T x={0} y={40} size={20} fill="#5F3DC4">
                  {x.label}
                </T>
              </DragItem>
            ))}
            <T x={200} y={452} size={17} fill="#5F8D7D">
              어떤 느낌이든 다 맞아요
            </T>
          </g>
        )}

        {/* 3 크게 말하기 */}
        {s === 3 && (
          <g>
            {!told && (
              <>
                <TargetGlow rect={[140, 60, 120, 90]} />
                <DragItem
                  svg={svg}
                  at={[200, 372]}
                  hit={[350, 130]}
                  label="말풍선"
                  onDrop={(p) => {
                    if (p.y > 240) {
                      flow.miss("말풍선을 매콤이 입까지 위로 올려 줘요.");
                      return false;
                    }
                    tell();
                    return true;
                  }}
                >
                  <path d="M-16 -44L0 -76L16 -44Z" fill="#FFE066" />
                  <rect x={-172} y={-48} width={344} height={98} rx={34} fill="#FFE066" stroke="#FAB005" strokeWidth={4} />
                  <T x={0} y={-6} size={25} fill="#5C3D00">
                    {w.who} {when?.label}
                  </T>
                  <T x={0} y={30} size={27} fill="#C2410C">
                    {how?.end}
                  </T>
                </DragItem>
              </>
            )}
            {told === "achoo" && (
              <g>
                <motion.g initial={{ scale: 0.1 }} animate={{ scale: [0.1, 1.2, 1] }} style={origin(220, 126)} transition={{ duration: 0.5 }}>
                  <path d="M214 128Q290 70 372 96Q334 112 372 134Q330 134 350 170Q290 164 214 136Z" fill="#FF922B" />
                  <path d="M222 130Q284 98 334 110Q304 122 326 142Q276 146 222 134Z" fill="#FFE066" />
                </motion.g>
                <Splat x={320} y={130} items={["🔥", "💨", "🔥", "✨"]} r={60} />
                <Bubble x={190} y={56} text="괜찮… 에… 에취!!" size={23} />
              </g>
            )}
            {(told === "speak" || told === "reply") && (
              <Pop at={[200, 262]}>
                <path d="M184 252L200 226L216 252Z" fill="#FFE066" />
                <rect x={12} y={248} width={376} height={56} rx={26} fill="#FFE066" stroke="#FAB005" strokeWidth={4} />
                <T x={200} y={285} size={sentence.length > 15 ? 22 : 25} fill="#5C3D00">
                  {sentence}!
                </T>
              </Pop>
            )}
            {told === "reply" && (
              <g>
                <Cast id="somi" x={-6} y={326} size={140} mood="cheer" />
                <SayBox text={reply} />
              </g>
            )}
          </g>
        )}

        {/* 4 돌봐 주기 */}
        {s === 4 && (
          <g>
            {!cared ? (
              <>
                <Bubble x={200} y={300} text={w.care.say} size={20} />
                <TargetGlow rect={[w.at[0] - 40, w.at[1] - 34, 80, 68]} />
                <DragItem
                  svg={svg}
                  at={[200, 380]}
                  hit={[150, 130]}
                  label={w.care.label}
                  onDrop={(p) => {
                    if (!inRect(p, [w.at[0] - 45, w.at[1] - 45, 90, 90], 34)) {
                      flow.miss(`${w.word}에 살살 올려 줘요.`);
                      return false;
                    }
                    care();
                    return true;
                  }}
                >
                  <CareItem id={w.id} />
                  <T x={0} y={62} size={19} fill="#2B8A3E">
                    {w.care.label}
                  </T>
                </DragItem>
              </>
            ) : (
              <g>
                <g transform={`translate(${w.at[0]} ${w.at[1]}) scale(0.85)`}>
                  <CareItem id={w.id} />
                </g>
                <Bubble x={200} y={300} text={w.care.feel} size={24} />
                <Bob y={-24} dur={1.6}>
                  <text x={318} y={150} fontSize={40}>
                    💗
                  </text>
                  <text x={52} y={130} fontSize={30}>
                    💭
                  </text>
                </Bob>
              </g>
            )}
            <MyPet x={-10} y={320} size={140} mood={cared ? "cheer" : "worried"} />
          </g>
        )}

        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${told}`} delay={6} />}
      </svg>
    </LifeShell>
  );
}

const gap = (p: Pt, q: [number, number]) => Math.hypot(p.x - q[0], p.y - q[1]);

function SayBox({ text }: { text: string }) {
  return (
    <Pop at={[250, 390]}>
      <path d="M136 384L112 394L138 404Z" fill="#fff" />
      <rect x={130} y={340} width={262} height={92} rx={26} fill="#fff" />
      {text.split("\n").map((l, i) => (
        <T key={i} x={261} y={378 + i * 32} size={l.length > 15 ? 16.5 : 18}>
          {l}
        </T>
      ))}
    </Pop>
  );
}

function Card({ x, emoji, label, on, onPick }: { x: number; emoji: string; label: string; on: boolean; onPick: () => void }) {
  return (
    <g onClick={onPick} role="button" aria-label={label} style={{ cursor: "pointer" }}>
      <rect x={x - 58} y={CARD_Y - 44} width={116} height={94} rx={24} fill={on ? "#FFE066" : "#fff"} stroke={on ? "#FAB005" : "#74C0FC"} strokeWidth={4} />
      <text x={x} y={CARD_Y + 8} fontSize={40} textAnchor="middle">
        {emoji}
      </text>
      <T x={x} y={CARD_Y + 38} size={20} fill="#1864AB">
        {label}
      </T>
    </g>
  );
}

function CareItem({ id }: { id: WhereId }) {
  if (id === "belly")
    return (
      <g>
        <rect x={-12} y={-44} width={24} height={18} rx={5} fill="#C92A2A" />
        <path d="M-34 -24Q0 -40 34 -24Q44 10 32 36Q0 46 -32 36Q-44 10 -34 -24Z" fill="#FF8787" stroke="#E03131" strokeWidth={4} />
        <Bob y={-4} dur={1}>
          <path d="M-14 16q-6 -8 0 -16t0 -14M0 16q-6 -8 0 -16t0 -14M14 16q-6 -8 0 -16t0 -14" stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" />
        </Bob>
      </g>
    );
  if (id === "head")
    return (
      <g>
        <rect x={-54} y={-17} width={108} height={36} rx={14} fill="#A5D8FF" stroke="#4DABF7" strokeWidth={4} />
        <path d="M-40 -4H40M-40 8H40" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
        <text x={44} y={-8} fontSize={22} textAnchor="middle">
          ❄️
        </text>
      </g>
    );
  return (
    <g transform="rotate(-18)">
      <rect x={-44} y={-16} width={88} height={32} rx={16} fill="#FFD8A8" stroke="#F59F00" strokeWidth={4} />
      <rect x={-17} y={-16} width={34} height={32} fill="#FFF4E6" />
      <text x={0} y={9} fontSize={22} textAnchor="middle">
        🐲
      </text>
    </g>
  );
}
