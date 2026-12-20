"use client";

import { motion } from "motion/react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { BigButton, Card, SpeakButton, Speakable, useTtsAvailable } from "@/components/ui";
import { nativeNumber, shuffle, timeLabel, weekdayLabel, WEEKDAYS } from "@/lib/minigame";
import { speak, stopSpeaking, toSpeakable } from "@/lib/tts";
import type { MiniGame } from "@/lib/schema";
import AnalogClock from "./AnalogClock";
import TraceCanvas from "./TraceCanvas";

export type GameResult = { firstTry: boolean; tries: number };

type Props = {
  game: MiniGame;
  /** 다 풀었을 때 한 번 호출 */
  onSolved?: (r: GameResult) => void;
  nextLabel?: string;
  onNext?: () => void;
};

/**
 * 미니게임 13종 공통 틀: 지시문+🔊 → 놀이(터치 대상 3개 이하) → 칭찬.
 * 틀리면 고른 칸만 흐려지고 "다시 해볼까?"만 보인다.
 */
export default function MiniGamePlayer(props: Props) {
  // 게임이 바뀌면 상태를 새로 시작
  return <Player key={props.game.id} {...props} />;
}

function Player({ game, onSolved, nextLabel = "다음 ▶", onNext }: Props) {
  const [wrongs, setWrongs] = useState(0);
  const [solved, setSolved] = useState(false);
  const [showRetry, setShowRetry] = useState(false);
  const doneRef = useRef(false);
  const nextRef = useRef(false);

  const miss = () => {
    stopSpeaking();
    setWrongs((w) => w + 1);
    setShowRetry(true);
  };
  const hit = () => setShowRetry(false);
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    stopSpeaking();
    setSolved(true);
    setShowRetry(false);
    onSolved?.({ firstTry: wrongs === 0, tries: wrongs + 1 });
  };
  const api: Api = { miss, hit, finish, solved };
  const en = game.area === "english";

  return (
    <div className="flex flex-col gap-4">
      <Card className="bg-white">
        <div className="flex items-start gap-3">
          <p className="font-display flex-1 text-2xl leading-relaxed text-slate-700">{game.prompt}</p>
          <SpeakButton text={game.prompt} />
        </div>
      </Card>

      <Body game={game} api={api} en={en} />

      {showRetry && !solved && (
        <Card className="bg-sky-50">
          <Speakable text="음, 다른 것도 한번 볼까? 다시 해볼까?" className="text-2xl font-semibold" />
        </Card>
      )}

      {solved && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
          <Card className="bg-amber-50">
            <Speakable
              text={`😊 ${game.praise}${game.kind === "odd" ? ` ${game.reason}` : ""}`}
              speakText={`${game.praise}${game.kind === "odd" ? ` ${game.reason}` : ""}`}
              className="text-2xl font-semibold leading-relaxed"
            />
          </Card>
          {onNext && (
            <BigButton
              color="bg-amber-300"
              onClick={() => {
                // 연타해도 한 번만 넘어간다
                if (nextRef.current) return;
                nextRef.current = true;
                onNext();
              }}
              className="justify-center"
            >
              {nextLabel}
            </BigButton>
          )}
        </motion.div>
      )}
    </div>
  );
}

type Api = { miss: () => void; hit: () => void; finish: () => void; solved: boolean };

/* ---------------- 공통 조각 ---------------- */

/** 정답 하나를 고르는 3지선다(시도한 칸은 흐리게) */
function Pick3<T>({
  options,
  isAnswer,
  render,
  api,
  label,
  big = true,
}: {
  options: readonly T[];
  isAnswer: (o: T) => boolean;
  render: (o: T) => ReactNode;
  api: Api;
  label: (o: T) => string;
  big?: boolean;
}) {
  const [tried, setTried] = useState<number[]>([]);
  return (
    <div className={big ? "grid grid-cols-3 gap-3" : "flex flex-col gap-3"} role="group" aria-label="답 고르기">
      {options.map((o, i) => {
        const ok = isAnswer(o);
        const dim = tried.includes(i);
        const shine = api.solved && ok;
        return (
          <BigButton
            key={i}
            ariaLabel={label(o)}
            disabled={api.solved ? !ok : dim}
            color={shine ? "bg-amber-200 ring-4 ring-amber-400" : "bg-white"}
            className={`justify-center ${big ? "min-h-24 px-2 text-3xl" : "min-h-16"}`}
            onClick={() => {
              if (api.solved || dim) return;
              if (ok) api.finish();
              else {
                setTried((t) => [...t, i]);
                api.miss();
              }
            }}
          >
            {render(o)}
          </BigButton>
        );
      })}
    </div>
  );
}

/**
 * 낱말 듣고 고르기. 소리가 안 나는 기기(읽어 주기 없음·소리가 안 들림)에서도 막히지 않게
 * 그림 단서로 풀 수 있다. 듣는 중·다시 듣기를 단추에 보여 준다.
 */
function ListenPick({ game, api, en }: { game: Extract<MiniGame, { kind: "listenPick" }>; api: Api; en: boolean }) {
  const lang = en ? "en-US" : "ko-KR";
  const ok = useTtsAvailable(lang);
  const [playing, setPlaying] = useState(false);
  const [played, setPlayed] = useState(false);
  const [clue, setClue] = useState(false);
  const showClue = clue || !ok;
  const play = () => {
    const r = speak(toSpeakable(game.word), lang, { onEnd: () => setPlaying(false) });
    setPlaying(r);
    setPlayed(true);
    if (!r) setClue(true);
  };
  return (
    <>
      <Stage>
        {api.solved && game.emoji ? (
          <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="text-7xl" aria-hidden>
            {game.emoji}
          </motion.span>
        ) : (
          <div className="flex flex-col items-center gap-3">
            {ok && (
              <button
                type="button"
                onClick={play}
                aria-pressed={playing}
                className={`chunky font-display flex min-h-20 items-center gap-3 rounded-3xl bg-gradient-to-b from-sky-300 to-blue-500 px-8 text-2xl text-white [--chunky:#2563c9] ${playing ? "animate-pulse" : ""}`}
              >
                🔊 {playing ? "듣는 중…" : played ? "다시 듣기" : en ? "영어로 듣기" : "낱말 듣기"}
              </button>
            )}
            {showClue ? (
              <div className="flex flex-col items-center gap-1" role="img" aria-label="그림 단서">
                <span className="text-7xl" aria-hidden>
                  {game.emoji ?? "❔"}
                </span>
                <span className="font-display rounded-full bg-white/90 px-4 py-1 text-lg text-slate-600">
                  {ok ? "그림을 보고 골라 봐!" : "이 기기는 소리가 안 나와. 그림을 보고 골라 봐!"}
                </span>
              </div>
            ) : (
              played &&
              !playing && (
                <button type="button" onClick={() => setClue(true)} className="font-display min-h-14 rounded-2xl bg-white/80 px-4 text-lg text-slate-600 underline underline-offset-4">
                  소리가 안 들려요 🙉
                </button>
              )
            )}
          </div>
        )}
      </Stage>
      <Pick3 options={game.choices} isAnswer={(o) => o === game.word} render={(o) => <span className="text-2xl">{o}</span>} label={(o) => o} api={api} />
    </>
  );
}

function Stage({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`glass flex min-h-40 flex-wrap items-center justify-center gap-3 rounded-[28px] p-4 shadow-inner ${className}`}>{children}</div>;
}

function Items({ emoji, n, dim = false }: { emoji: string; n: number; dim?: boolean }) {
  return (
    <span className={`flex flex-wrap justify-center gap-1 text-3xl ${dim ? "opacity-30" : ""}`} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <span key={i}>{emoji}</span>
      ))}
    </span>
  );
}

const numLabel = (n: number) => `${n}`;

/* ---------------- 종류별 ---------------- */

function Body({ game, api, en }: { game: MiniGame; api: Api; en: boolean }) {
  // 선택지 순서는 콘텐츠 순서를 그대로(이미 정답 위치를 돌려 둠)
  switch (game.kind) {
    case "count":
      return <CountGame game={game} api={api} />;
    case "combine":
      return <CombineGame game={game} api={api} />;
    case "split":
      return (
        <>
          <Stage>
            <div className="flex w-full items-center justify-around gap-2">
              <div className="flex flex-col items-center gap-1">
                <span className="text-sm text-slate-500">이쪽</span>
                <Items emoji={game.item} n={game.known} />
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="text-sm text-slate-500">저쪽</span>
                {api.solved ? <Items emoji={game.item} n={game.total - game.known} /> : <span className="font-display grid size-20 place-items-center rounded-full bg-violet-100 text-4xl text-violet-500">?</span>}
              </div>
            </div>
            <p className="font-display w-full text-center text-lg text-slate-600">모두 {game.total}개</p>
          </Stage>
          <Pick3 options={game.choices} isAnswer={(o) => o === game.total - game.known} render={numLabel} label={numLabel} api={api} />
        </>
      );
    case "clock":
      return (
        <>
          <Stage>
            <AnalogClock hour={game.time.hour} minute={game.time.minute} size={200} />
          </Stage>
          <Pick3
            options={game.choices}
            isAnswer={(o) => o.hour === game.time.hour && o.minute === game.time.minute}
            render={(o) => <span className="text-xl leading-tight">{timeLabel(o)}</span>}
            label={timeLabel}
            api={api}
          />
        </>
      );
    case "calendar": {
      const answer = (((game.baseDay + game.offset) % 7) + 7) % 7;
      return (
        <>
          <Stage>
            <ol className="grid w-full grid-cols-7 gap-1" aria-label="이번 주">
              {WEEKDAYS.map((d, i) => (
                <li
                  key={d}
                  className={`font-display flex flex-col items-center rounded-xl py-2 text-lg ${
                    i === game.baseDay ? "bg-amber-300 text-white" : api.solved && i === answer ? "bg-emerald-300 text-white" : "bg-white/80 text-slate-600"
                  } ${i === 0 ? "text-rose-500" : ""}`}
                >
                  {d}
                  {i === game.baseDay && <span className="text-[10px] leading-none">오늘</span>}
                </li>
              ))}
            </ol>
          </Stage>
          <Pick3 options={game.choices} isAnswer={(o) => o === answer} render={(o) => <span className="text-2xl">{weekdayLabel(o)}</span>} label={weekdayLabel} api={api} />
        </>
      );
    }
    case "listenPick":
      return <ListenPick key={game.id} game={game} api={api} en={en} />;
    case "trace":
      return <TraceCanvas glyph={game.glyph} done={api.solved} onDone={api.finish} />;
    case "match":
      return <MatchGame game={game} api={api} />;
    case "order":
      return <OrderGame game={game} api={api} />;
    case "odd":
      return (
        <Pick3
          options={[0, 1, 2] as const}
          isAnswer={(i) => i === game.oddIndex}
          render={(i) => <span className="text-xl leading-snug">{game.items[i]}</span>}
          label={(i) => game.items[i]}
          api={api}
        />
      );
    case "shadow":
      return (
        <>
          <Stage>
            <span className={`text-8xl transition ${api.solved ? "" : "[filter:brightness(0)_opacity(.55)]"}`} role="img" aria-label="그림자">
              {game.target}
            </span>
          </Stage>
          <Pick3 options={game.choices} isAnswer={(o) => o === game.target} render={(o) => <span className="text-5xl">{o}</span>} label={(o) => o} api={api} />
        </>
      );
    case "sort":
      return <SortGame game={game} api={api} />;
    case "pattern": {
      const shown = Array.from({ length: game.shownLength }, (_, i) => game.unit[i % game.unit.length]);
      return (
        <>
          <Stage>
            {shown.map((t, i) => (
              <span key={i} className="text-4xl" aria-hidden>
                {t}
              </span>
            ))}
            <span className="font-display grid size-14 place-items-center rounded-2xl border-4 border-dashed border-violet-300 text-3xl text-violet-500">
              {api.solved ? game.choices[game.answerIndex] : "?"}
            </span>
          </Stage>
          <Pick3 options={game.choices} isAnswer={(o) => o === game.choices[game.answerIndex]} render={(o) => <span className="text-5xl">{o}</span>} label={(o) => o} api={api} />
        </>
      );
    }
  }
}

function CountGame({ game, api }: { game: Extract<MiniGame, { kind: "count" }>; api: Api }) {
  const [tapped, setTapped] = useState(0);
  const counted = tapped >= game.count;
  return (
    <>
      <button
        type="button"
        disabled={counted}
        onClick={() => {
          const n = Math.min(game.count, tapped + 1);
          setTapped(n);
          speak(nativeNumber(n), "ko-KR");
        }}
        className="glass flex min-h-40 w-full flex-wrap items-center justify-center gap-2 rounded-[28px] p-4 shadow-inner active:scale-[0.99]"
        aria-label={counted ? `다 셌어요. ${game.count}개` : `톡 눌러 세기. 지금 ${tapped}`}
      >
        {Array.from({ length: game.count }, (_, i) => (
          <span key={i} className={`relative text-4xl transition ${i < tapped ? "scale-110" : "opacity-60"}`} aria-hidden>
            {game.item}
            {i < tapped && <span className="font-display absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-amber-400 text-sm text-white">{i + 1}</span>}
          </span>
        ))}
        {!counted && <span className="font-display w-full text-center text-lg text-slate-500">👆 여기를 톡톡 눌러 세어 봐</span>}
      </button>
      {counted && (
        <>
          <Speakable text="모두 몇 개였지?" className="font-display text-xl text-slate-600" />
          <Pick3 options={game.choices} isAnswer={(o) => o === game.count} render={numLabel} label={numLabel} api={api} />
        </>
      )}
    </>
  );
}

function CombineGame({ game, api }: { game: Extract<MiniGame, { kind: "combine" }>; api: Api }) {
  const [merged, setMerged] = useState(false);
  return (
    <>
      {!merged ? (
        <button type="button" onClick={() => setMerged(true)} className="glass flex min-h-40 w-full items-center justify-around gap-2 rounded-[28px] p-4 shadow-inner" aria-label="두 접시 모으기">
          <span className="flex max-w-[40%] flex-col items-center rounded-full bg-white px-3 py-4 shadow">
            <Items emoji={game.item} n={game.a} />
          </span>
          <span className="font-display shrink-0 whitespace-nowrap rounded-full bg-amber-300 px-3 py-1 text-base text-white">👆 모으기</span>
          <span className="flex max-w-[40%] flex-col items-center rounded-full bg-white px-3 py-4 shadow">
            <Items emoji={game.item} n={game.b} />
          </span>
        </button>
      ) : (
        <>
          <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }}>
            <Stage>
              <span className="rounded-full bg-white px-6 py-4 shadow">
                <Items emoji={game.item} n={game.a + game.b} />
              </span>
            </Stage>
          </motion.div>
          <Pick3 options={game.choices} isAnswer={(o) => o === game.a + game.b} render={numLabel} label={numLabel} api={api} />
        </>
      )}
    </>
  );
}

function MatchGame({ game, api }: { game: Extract<MiniGame, { kind: "match" }>; api: Api }) {
  const rights = useMemo(() => shuffle(game.pairs.map((p) => p.right)), [game]);
  const [index, setIndex] = useState(0);
  const [tried, setTried] = useState<string[]>([]);
  const done = game.pairs.slice(0, index).map((p) => p.right);
  const cur = game.pairs[Math.min(index, game.pairs.length - 1)];
  const left = rights.filter((r) => !done.includes(r));
  return (
    <>
      <Stage className="flex-col">
        {game.pairs.slice(0, index).map((p) => (
          <span key={p.left} className="font-display rounded-full bg-emerald-100 px-4 py-1 text-lg text-emerald-700">
            {p.left} ↔ {p.right}
          </span>
        ))}
        {!api.solved && <span className="font-display rounded-3xl bg-amber-100 px-6 py-4 text-3xl text-slate-700">{cur.left}</span>}
      </Stage>
      {!api.solved && (
        <div className="flex flex-col gap-3" role="group" aria-label="짝 고르기">
          {left.map((r) => (
            <BigButton
              key={r}
              disabled={tried.includes(r)}
              className="min-h-16 justify-center"
              onClick={() => {
                if (r === cur.right) {
                  setTried([]);
                  api.hit();
                  if (index + 1 >= game.pairs.length) {
                    setIndex(index + 1);
                    api.finish();
                  } else setIndex(index + 1);
                } else {
                  setTried((t) => [...t, r]);
                  api.miss();
                }
              }}
            >
              {r}
            </BigButton>
          ))}
        </div>
      )}
    </>
  );
}

function OrderGame({ game, api }: { game: Extract<MiniGame, { kind: "order" }>; api: Api }) {
  const shuffled = useMemo(() => {
    let s = shuffle(game.steps);
    // 처음부터 정답 순서로 나오지 않게
    for (let k = 0; k < 5 && s.every((x, i) => x.label === game.steps[i].label); k++) s = shuffle(game.steps);
    return s;
  }, [game]);
  const [placed, setPlaced] = useState(0);
  const [tried, setTried] = useState<string[]>([]);
  return (
    <>
      <Stage className="flex-col items-stretch">
        {game.steps.map((s, i) => (
          <div key={s.label} className={`font-display flex min-h-12 items-center gap-3 rounded-2xl px-3 ${i < placed ? "bg-emerald-100 text-emerald-800" : "border-2 border-dashed border-slate-300 text-slate-400"}`}>
            <span className="grid size-8 place-items-center rounded-full bg-white text-lg">{i + 1}</span>
            {i < placed ? (
              <span className="text-lg">
                {s.emoji} {s.label}
              </span>
            ) : (
              <span className="text-lg">?</span>
            )}
          </div>
        ))}
      </Stage>
      {!api.solved && (
        <div className="flex flex-col gap-3" role="group" aria-label="다음 순서 고르기">
          {shuffled
            .filter((s) => game.steps.findIndex((x) => x.label === s.label) >= placed)
            .map((s) => (
              <BigButton
                key={s.label}
                disabled={tried.includes(s.label)}
                className="min-h-16 justify-start text-xl"
                onClick={() => {
                  if (s.label === game.steps[placed].label) {
                    setTried([]);
                    api.hit();
                    setPlaced(placed + 1);
                    if (placed + 1 >= game.steps.length) api.finish();
                  } else {
                    setTried((t) => [...t, s.label]);
                    api.miss();
                  }
                }}
              >
                <span aria-hidden>{s.emoji}</span> {s.label}
              </BigButton>
            ))}
        </div>
      )}
    </>
  );
}

function SortGame({ game, api }: { game: Extract<MiniGame, { kind: "sort" }>; api: Api }) {
  const [index, setIndex] = useState(0);
  const [tried, setTried] = useState<number[]>([]);
  const cur = game.items[Math.min(index, game.items.length - 1)];
  return (
    <>
      <Stage>
        {!api.solved ? (
          <motion.span key={index} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-display flex flex-col items-center gap-1 text-2xl text-slate-700">
            <span className="text-6xl" aria-hidden>
              {cur.emoji}
            </span>
            {cur.label}
          </motion.span>
        ) : (
          <span className="font-display text-2xl text-emerald-600">다 정리했어! ✨</span>
        )}
      </Stage>
      <div className={`grid gap-3 ${game.bins.length === 3 ? "grid-cols-3" : "grid-cols-2"}`} role="group" aria-label="넣을 곳 고르기">
        {game.bins.map((b, bi) => (
          <BigButton
            key={b.label}
            disabled={api.solved || tried.includes(bi)}
            className="min-h-28 flex-col justify-center gap-1 text-xl"
            ariaLabel={`${b.label}에 넣기`}
            onClick={() => {
              if (cur.bin === bi) {
                setTried([]);
                api.hit();
                setIndex(index + 1);
                if (index + 1 >= game.items.length) api.finish();
              } else {
                setTried((t) => [...t, bi]);
                api.miss();
              }
            }}
          >
            <span className="text-4xl" aria-hidden>
              {b.emoji}
            </span>
            {b.label}
            <span className="text-lg" aria-hidden>
              {game.items
                .slice(0, index)
                .filter((it) => it.bin === bi)
                .map((it) => it.emoji)
                .join("")}
            </span>
          </BigButton>
        ))}
      </div>
    </>
  );
}
