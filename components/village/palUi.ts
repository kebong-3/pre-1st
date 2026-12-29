/** 놀이터 친구들과 노는 화면 상태(규칙은 lib/yard-pals.ts, 매 프레임 값은 pals 객체) */
import { create } from "zustand";
import { PLAY_BY_ID, type PlayId } from "@/lib/minigames-village";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speakAs, stopSpeaking } from "@/lib/tts";
import { findPath } from "@/lib/village";
import { beginPals, LINE, SEEK, startPals, stopPals, type PalEv, type PalGame, type PalId } from "@/lib/yard-pals";
import { player, walkTo } from "./playerState";
import { climbOn } from "./yardPlay";

export const pals = { sim: startPals() };
if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") (window as unknown as { __pals: typeof pals }).__pals = pals;
export const PLAY_OF: Record<PalGame, PlayId> = { tag: "paltag", freeze: "palfreeze", turns: "palturns" };

type Say = { who: PalId; text: string; at: number };
type PalUi = {
  /** 같이 놀자고 물어보는 카드 */
  asking: PalId | null;
  /** 끼어들고 싶은 콩이에게 뭐라고 할까(차례차례 미끄럼) */
  cutting: boolean;
  game: PalGame | null;
  caught: PalId[];
  line: string;
  say: Say | null;
  mine: boolean;
  won: boolean;
  ask: (who: PalId) => void;
  close: () => void;
  start: (g: PalGame) => void;
  choose: (i: number) => void;
  slide: () => void;
  stop: () => void;
};

export const ASK: Record<PalId, string> = {
  kongi: "있잖아있잖아, 같이 놀래? 지금! 당장!",
  sagak: "음… 같이… 놀까? 천천히… 골라 봐.",
  maekom: "크아앙! 나랑 놀자! 뭐 하고 놀까?",
};
/** 끼어들기: 세 가지 말 모두 좋은 방법이고, 결과만 다르다 */
export const CUT: { label: string; reply: string; order: PalId[] }[] = [
  { label: "🧍 차례대로 서자!", reply: "헤헤, 알았어! 나 줄 서기도 잘해!", order: ["maekom", "sagak", "kongi"] },
  { label: "🙌 먼저 타도 돼!", reply: "정말? 고마워! 다음엔 네가 먼저야!", order: ["kongi", "maekom", "sagak"] },
  { label: "✊ 가위바위보 하자!", reply: "가위바위보! 어? 사각이가 이겼네!", order: ["sagak", "kongi", "maekom"] },
];
/** 놀이하는 동안 아래 카드에는 짧게(자세한 말은 소리로) */
const START: Record<PalGame, string> = { tag: "친구 셋을 쫓아가 톡!", freeze: "분홍 동그라미로 가자!", turns: "" };
const CAUGHT: Record<PalId, string[]> = {
  kongi: ["으악, 잡혔다! 나 엄청 빨랐는데! 히히!", "앗! 간지러워 간지러워!"],
  sagak: ["아… 잡혔네. 나… 다섯 걸음 뛰었는데.", "음… 역시… 네가 빠르다."],
  maekom: ["크아앙! 잡혔다! 콧구멍에서 연기 나!", "헥헥! 한 판만 더!"],
};

const say = (who: PalId, text: string, ms = 2800) => {
  const at = performance.now();
  usePalUi.setState({ say: { who, text, at } });
  speakAs(who, text);
  setTimeout(() => {
    if (usePalUi.getState().say?.at === at) usePalUi.setState({ say: null });
  }, ms);
};
const idle = { asking: null, cutting: false, game: null, caught: [], line: "", mine: false, won: false };

export const usePalUi = create<PalUi>((set, get) => ({
  ...idle,
  caught: [],
  say: null,
  ask: (who) => {
    if (get().asking || get().game) return;
    set({ asking: who });
    playSfx("pop");
    speakAs(who, ASK[who]);
  },
  close: () => {
    stopSpeaking();
    set({ ...idle, caught: [] });
  },
  start: (game) => {
    if (game === "turns" && !get().cutting) {
      set({ cutting: true, asking: null, game, won: false, mine: false, caught: [], line: "콩이가 앞으로 쏙! 뭐라고 할까?" });
      say("kongi", "나 먼저! 나 먼저 탈래! 비켜 줘!", 4000);
      return;
    }
    const info = PLAY_BY_ID.get(PLAY_OF[game])!;
    useAppStore.getState().tryPlay(PLAY_OF[game]);
    beginPals(pals.sim, game);
    playSfx("whistle");
    set({ ...idle, caught: [], game, line: START[game] });
    speakAs("narrator", info.how);
    if (game === "freeze") walkTo(findPath(player.pos, SEEK.from));
  },
  choose: (i) => {
    const c = CUT[i];
    useAppStore.getState().tryPlay("palturns");
    playSfx("ding");
    beginPals(pals.sim, "turns", c.order);
    set({ cutting: false, line: "차례를 기다리며 응원하자!" });
    say("kongi", c.reply, 3600);
    walkTo(findPath(player.pos, LINE[3]));
  },
  slide: () => {
    set({ mine: false, line: "무지개 계단 위로! 용을 타고 슈웅!" });
    climbOn("bigslide");
  },
  stop: () => {
    stopSpeaking();
    stopPals(pals.sim);
    set({ ...idle, caught: [], say: null });
  },
}));

let laugh = 0;
let hello = -60000;
/** 가까이 왔을 때 먼저 건네는 한마디(너무 자주 하지 않게) */
export function greet(who: PalId): void {
  const now = performance.now();
  if (now - hello < 45000) return;
  hello = now;
  say(who, { kongi: "어! 왔다왔다! 같이 놀자!", sagak: "왔구나… 모래성… 보러 왔어?", maekom: "크아앙! 용 타고 내려간다!" }[who], 3000);
}

export function onPal(e: PalEv): void {
  const ui = usePalUi.getState();
  if (e.t === "whee") {
    if (ui.game === "turns") {
      playSfx("slide");
      say(e.who, { kongi: "간다간다간다아아!", sagak: "우… 와… 아… 아…", maekom: "크아아앙! 용이 용을 탄다!" }[e.who]);
    }
  } else if (e.t === "tumble") {
    if (ui.game && !ui.cutting) {
      playSfx("boing");
      const now = performance.now();
      if (now - laugh > 5000) {
        laugh = now;
        say("kongi", "으아아, 발이 안 멈춰! 데굴데굴!", 2000);
      }
    }
  } else if (e.t === "caught") {
    playSfx("ding");
    playSfx("yay");
    usePalUi.setState({ caught: [...ui.caught, e.who] });
    say(e.who, CAUGHT[e.who][Math.floor(Math.random() * 2)], 2400);
  } else if (e.t === "swap") {
    playSfx("fanfare");
    setTimeout(() => {
      if (usePalUi.getState().game !== "tag") return;
      usePalUi.setState({ line: "이번엔 친구들이 술래! 도망가자!" });
      say("kongi", "이번엔 우리가 술래! 간지럼 태우러 간다아!", 3000);
    }, 1500);
  } else if (e.t === "sing") {
    usePalUi.setState({ line: "지금이야! 살금살금 앞으로!" });
    playSfx("xylo", 3);
    say("sagak", "무궁화… 꽃이… 피었습니다!", 3400);
  } else if (e.t === "look") {
    playSfx("discover");
    usePalUi.setState({ line: "얼음! 그대로 멈춰!", say: null });
  } else if (e.t === "seen") {
    playSfx("boing");
    say("sagak", "어… 움직였다. 히히. 얼음 모양… 웃겨.", 2200);
  } else if (e.t === "yourturn") {
    playSfx("chime");
    usePalUi.setState({ mine: true, line: "내 차례다! 신난다!" });
    say("maekom", "이제 네 차례! 하나, 둘, 셋!", 2600);
  } else if (e.t === "won") {
    const info = PLAY_BY_ID.get(PLAY_OF[e.game])!;
    playSfx("cheer");
    useAppStore.getState().finishFun(`pal-${e.game}`);
    usePalUi.setState({ won: true, mine: false, line: info.praise });
    say(e.game === "freeze" ? "sagak" : e.game === "tag" ? "kongi" : "maekom", { tag: "잡았다! 간질간질간질! 하하하!", freeze: "아… 잡혔다. 너… 정말 잘 멈춘다.", turns: "크아앙! 우리 넷이 다 탔다!" }[e.game], 3600);
  }
}
