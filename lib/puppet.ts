/**
 * 엉터리 인형극(계산과 대본만): 배우 둘, 목소리 둘, 이상한 물건 하나를 섞으면 같은 이야기도 매번 달라진다.
 * 틀린 답이 없다. 공연 중에는 인형을 잡고 흔들 수 있고, 가운데에서 한 번 이야기를 고른다.
 */
import { CHARACTERS, type CastId } from "./cast";
import { eul, eun, hasBatchim, iGa } from "./josa";
import { MORE_STORIES } from "./puppet-more";
import type { PulipVoice } from "./pulip-voices";
import type { Sfx } from "./sfx";

export type Actor = CastId | "pet";
export const ACTORS: Actor[] = ["pet", ...(Object.keys(CHARACTERS) as CastId[])];

export type PuppetVoice = { id: string; emoji: string; name: string; /** 인형 크기도 목소리를 따라간다 */ scale: number; voice: PulipVoice };
/** 말하는 빠르기는 모두 그대로(1). 억지로 늘이거나 빨리 감지 않고 높낮이와 억양으로만 웃긴다 */
export const PUPPET_VOICES: PuppetVoice[] = [
  { id: "giant", emoji: "🦕", name: "거인", scale: 1.24, voice: { base: "baram", size: 0.76, pitch: -5.5, range: 0.95, speed: 1 } },
  { id: "ant", emoji: "🐜", name: "개미", scale: 0.72, voice: { base: "pulip", size: 1.32, pitch: 0.5, range: 1.15, speed: 1 } },
  { id: "robot", emoji: "🤖", name: "로봇", scale: 1, voice: { base: "pulip", size: 1, pitch: -1, range: 0.4, speed: 1 } },
  { id: "sleepy", emoji: "😴", name: "졸린", scale: 1, voice: { base: "seori", size: 1, pitch: -2, range: 0.75, speed: 1 } },
  { id: "singer", emoji: "🎤", name: "가수", scale: 1.06, voice: { base: "seori", size: 1.05, pitch: 1.5, range: 1.8, speed: 1 } },
  { id: "king", emoji: "👑", name: "임금님", scale: 1.14, voice: { base: "baram", size: 0.86, pitch: -4, range: 1.5, speed: 1 } },
  { id: "hurry", emoji: "🤩", name: "신난", scale: 0.94, voice: { base: "baram", size: 1.08, pitch: 1.5, range: 1.7, speed: 1 } },
  { id: "baby", emoji: "🍼", name: "아기", scale: 0.84, voice: { base: "seori", size: 1.3, pitch: 2, range: 1.5, speed: 1 } },
];

export type Thing = { id: string; emoji: string; name: string; cry: string; sfx: Sfx; voice: PulipVoice };
/** 이상한 물건: 제 목소리로 운다 */
export const THINGS: Thing[] = [
  { id: "bag", emoji: "🎒", name: "방귀 뀌는 가방", cry: "뿌웅! 아이, 시원해!", sfx: "toot", voice: { base: "baram", size: 0.95, pitch: -1, range: 1.5, speed: 1 } },
  { id: "sock", emoji: "🧦", name: "춤추는 양말", cry: "씰룩씰룩! 냄새도 난다!", sfx: "boing", voice: { base: "pulip", size: 1.28, pitch: 2, range: 1.5, speed: 1 } },
  { id: "banana", emoji: "🍌", name: "미끄러운 바나나", cry: "미끌미끌! 나 밟을 사람?", sfx: "slide", voice: { base: "baram", size: 1.18, pitch: 2, range: 1.4, speed: 1 } },
  { id: "octopus", emoji: "🐙", name: "간지럼 문어", cry: "간질간질! 다리가 여덟 개다!", sfx: "squeak", voice: { base: "seori", size: 0.9, pitch: -1, range: 1.5, speed: 1 } },
  { id: "toilet", emoji: "🚽", name: "노래하는 변기", cry: "쏴아아! 랄랄라!", sfx: "flush", voice: { base: "baram", size: 0.8, pitch: -3, range: 1.8, speed: 1 } },
  { id: "egg", emoji: "🥚", name: "화난 달걀", cry: "흥! 나 삶지 마!", sfx: "crack", voice: { base: "pulip", size: 1.28, pitch: 0, range: 1.35, speed: 1 } },
  { id: "pillow", emoji: "🛏️", name: "코 고는 침대", cry: "드르렁! 푸우! 깜짝이야!", sfx: "drum", voice: { base: "baram", size: 0.84, pitch: -3, range: 1.3, speed: 1 } },
  { id: "cactus", emoji: "🌵", name: "안아 달라는 선인장", cry: "나 좀 꼭 안아 줘! 따끔!", sfx: "squeak", voice: { base: "seori", size: 1.15, pitch: 1, range: 1.4, speed: 1 } },
  { id: "ramen", emoji: "🍜", name: "수다쟁이 라면", cry: "후루룩후루룩! 나 꼬불꼬불하지?", sfx: "slurp", voice: { base: "pulip", size: 1.1, pitch: 1, range: 1.6, speed: 1 } },
];

export type Who = "a" | "b" | "t" | "tell";
/** 인형의 몸짓 */
export type Act = "hop" | "spin" | "shake" | "fall" | "fly" | "freeze" | "sleep" | "flip" | "peek" | "bow";
/** 물건 자리: 없음·가운데·배우 머리 위·하늘 */
export type Spot = "off" | "mid" | "a" | "b" | "sky";
export type Beat = {
  who: Who;
  say: string;
  /** 말할 때 몸짓. 안 적으면 말하는 인형이 까딱까딱 */
  act?: Partial<Record<"a" | "b" | "t", Act>>;
  sfx?: Sfx;
  /** 물건이 여기로(다음 대사에서도 그대로) */
  put?: Spot;
  /** 물건 크기(다음 대사에서도 그대로) */
  big?: number;
  /** 이 인형을 잡고 흔들어야 다음으로 간다 */
  wake?: "a" | "b";
};
export type Pick = { emoji: string; label: string; beats: Beat[] };
export type Story = { id: string; emoji: string; title: string; back: [string, string]; open: Beat[]; ask: string; picks: [Pick, Pick, Pick]; end: Beat[] };

const BOW: Beat = { who: "tell", say: "끝! 모두 나와서 꾸벅!", act: { a: "bow", b: "bow", t: "hop" }, sfx: "fanfare", put: "mid", big: 1 };

export const STORIES: Story[] = [
  {
    id: "talk",
    emoji: "🎤",
    title: "덜덜덜 발표 시간",
    back: ["#FFE8CC", "#FFC078"],
    open: [
      { who: "tell", say: "여기는 교실. {a}의 발표 시간이에요!", act: { a: "hop" }, sfx: "bell" },
      { who: "a", say: "안녕하세요! 저는 {a|예}." },
      { who: "a", say: "오늘 보여 줄 것은… 짜잔!", put: "mid", sfx: "magic", act: { a: "hop", t: "fall" } },
      { who: "t", say: "{cry}", act: { t: "shake", b: "hop" } },
      { who: "b", say: "으악! {t|이} 말을 해!", act: { b: "fly" }, sfx: "boing" },
      { who: "tell", say: "어? {a|이} 떨려서 얼음이 됐어요. 잡고 흔들어 깨워 주세요!", act: { a: "freeze" }, wake: "a" },
      { who: "a", say: "푸하! 깨워 줘서 고마워. 발표는 원래 좀 떨려!", act: { a: "spin" } },
    ],
    ask: "{a|은} 어떻게 할까?",
    picks: [
      {
        emoji: "🌬️",
        label: "숨을 크게 쉰다",
        beats: [
          { who: "a", say: "숨을 크게 쉬어 볼게. 흐으읍!", act: { a: "shake" }, sfx: "whoosh" },
          { who: "tell", say: "그런데 너무 세게 들이마셔서, {t|이} 코에 착!", put: "a", act: { t: "spin" }, sfx: "boing" },
          { who: "a", say: "에, 에, 에취!", act: { a: "shake", b: "fly" }, put: "sky", sfx: "whoosh" },
          { who: "b", say: "나까지 날아간다!", act: { b: "spin" }, sfx: "slide" },
        ],
      },
      {
        emoji: "🎶",
        label: "노래로 말한다",
        beats: [
          { who: "a", say: "이것은, 이것은! {t|랍}! 랄랄라!", act: { a: "spin" }, sfx: "song" },
          { who: "t", say: "랄랄라! {cry}", act: { t: "spin" } },
          { who: "b", say: "나도 못 참아! 둠칫 둠칫!", act: { b: "spin", a: "hop", t: "hop" }, sfx: "drum" },
          { who: "tell", say: "온 교실이 춤추다가 꽈당!", act: { a: "fall", b: "fall", t: "fall" }, sfx: "bounce" },
        ],
      },
      {
        emoji: "🙋",
        label: "친구를 부른다",
        beats: [
          { who: "a", say: "{b}! 나 좀 도와줘!", act: { a: "hop" } },
          { who: "b", say: "좋아! 내가 들어 줄게. 영차!", put: "b", act: { b: "shake" }, sfx: "squeak" },
          { who: "t", say: "나 무겁지? 더 커져 볼까?", big: 2.1, act: { t: "shake" }, sfx: "magic" },
          { who: "b", say: "납작해진다아!", act: { b: "fall" }, sfx: "bounce" },
        ],
      },
    ],
    end: [{ who: "a", say: "이상으로 발표를 마치겠습니다! 휴, 해냈다!", put: "mid", big: 1, act: { a: "hop" }, sfx: "clap" }, BOW],
  },
  {
    id: "lunch",
    emoji: "🍲",
    title: "국 속에 누가 있다",
    back: ["#D3F9D8", "#69DB7C"],
    open: [
      { who: "tell", say: "꼬르륵! 기다리던 점심시간이에요.", sfx: "gulp", act: { a: "hop", b: "hop" } },
      { who: "a", say: "와, 국이다! 그런데 국이 왜 움직이지?", act: { a: "peek" } },
      { who: "b", say: "숟가락으로 콕 찔러 봐.", act: { b: "peek" }, sfx: "tray" },
      { who: "t", say: "{cry}", put: "mid", act: { t: "fly" }, sfx: "splash" },
      { who: "a", say: "국에서 {t|이} 나왔다!", act: { a: "fall" }, sfx: "bounce" },
      { who: "tell", say: "{b|은} 배가 고파서 잠들어 버렸어요. 흔들어 깨워 주세요!", act: { b: "sleep" }, wake: "b" },
      { who: "b", say: "음냐… 밥은 어디 갔어?", act: { b: "hop" } },
    ],
    ask: "{t|을} 어떻게 할까?",
    picks: [
      {
        emoji: "👄",
        label: "한 입 먹어 본다",
        beats: [
          { who: "a", say: "한 입만 먹어 볼까? 냠!", act: { a: "hop", t: "shake" }, sfx: "crunch" },
          { who: "t", say: "앗, 간지러워! 나 먹는 거 아니야!", act: { t: "fly" }, sfx: "squeak" },
          { who: "a", say: "꺼억! 어? 내 배에서 소리가 나.", act: { a: "shake" }, sfx: "burp", big: 0.6, put: "a" },
          { who: "t", say: "{cry}", act: { t: "spin", a: "fly" } },
        ],
      },
      {
        emoji: "🍚",
        label: "밥을 나눠 준다",
        beats: [
          { who: "b", say: "너도 배고프구나? 내 밥 먹어!", act: { b: "hop" }, sfx: "tray" },
          { who: "t", say: "냠냠냠! 더 줘! 더 줘!", big: 1.7, act: { t: "shake" }, sfx: "nom" },
          { who: "a", say: "점점 커진다!", big: 2.5, act: { a: "fall", b: "fall" }, sfx: "magic" },
          { who: "t", say: "꺼억! 잘 먹었습니다!", big: 2.5, act: { t: "hop", a: "fly", b: "fly" }, sfx: "burp" },
        ],
      },
      {
        emoji: "🙋",
        label: "손 들고 말한다",
        beats: [
          { who: "a", say: "저기요! 국에서 {t|이} 나왔어요!", act: { a: "hop" } },
          { who: "tell", say: "그러자 급식실에 있던 모두가 말했어요. 내 국에도!", sfx: "cheer", act: { b: "spin" } },
          { who: "t", say: "얘들아, 나와라! 다 같이!", put: "sky", big: 1.6, act: { t: "spin" }, sfx: "whistle" },
          { who: "b", say: "오늘 급식은 잔치다!", act: { a: "spin", b: "spin" }, sfx: "fanfare" },
        ],
      },
    ],
    end: [{ who: "b", say: "그래도 밥은 다 먹었다! 내일은 뭐가 나올까?", put: "mid", big: 1, act: { b: "hop" } }, BOW],
  },
  {
    id: "shoe",
    emoji: "👟",
    title: "내 실내화 어디 갔어",
    back: ["#D0EBFF", "#74C0FC"],
    open: [
      { who: "tell", say: "여기는 신발장 앞. {b|이} 발을 동동 구르고 있어요.", act: { b: "shake" }, sfx: "knock" },
      { who: "b", say: "내 실내화가 없어졌어! 한 짝만 있어!", act: { b: "hop" } },
      { who: "a", say: "걱정 마! 명탐정 {a|이} 찾아 줄게. 킁킁!", act: { a: "peek" } },
      { who: "a", say: "신발장에서 이상한 소리가 나는데?", act: { a: "peek" }, sfx: "rustle" },
      { who: "t", say: "{cry}", put: "mid", act: { t: "fly", a: "fall" }, sfx: "door" },
      { who: "tell", say: "{a|이} 깜짝 놀라 거꾸로 섰어요! 흔들어서 바로 세워 주세요!", act: { a: "flip" }, wake: "a" },
      { who: "a", say: "어질어질… 네가 실내화를 가져갔구나!", act: { a: "shake" } },
    ],
    ask: "{a|은} 뭐라고 할까?",
    picks: [
      {
        emoji: "🤝",
        label: "돌려주세요!",
        beats: [
          { who: "a", say: "그거 {b} 거야. 돌려주세요!", act: { a: "hop" } },
          { who: "t", say: "미안! 너무 포근해서 모자로 썼어.", act: { t: "peek" }, sfx: "squeak" },
          { who: "b", say: "내 실내화가… 모자라고?", act: { b: "fall" }, sfx: "boing" },
          { who: "tell", say: "그날부터 모두 실내화를 머리에 쓰고 다녔대요.", put: "b", act: { a: "hop", b: "hop" }, sfx: "cheer" },
        ],
      },
      {
        emoji: "🏃",
        label: "잡아라!",
        beats: [
          { who: "b", say: "거기 서라!", put: "sky", act: { b: "fly", t: "spin" }, sfx: "whistle" },
          { who: "t", say: "나 잡아 봐라! 메롱!", put: "a", act: { t: "shake" }, sfx: "slide" },
          { who: "a", say: "잡았다! 어? 내 머리 위에 있네?", act: { a: "spin" }, sfx: "boing" },
          { who: "tell", say: "셋이서 빙글빙글 돌다가 철퍼덕!", put: "mid", act: { a: "fall", b: "fall", t: "fall" }, sfx: "bounce" },
        ],
      },
      {
        emoji: "🔄",
        label: "바꾸자!",
        beats: [
          { who: "a", say: "내 간식이랑 바꾸자!", act: { a: "hop" } },
          { who: "t", say: "좋아! 냠냠. 앗, 너무 많이 먹었다!", big: 2.3, act: { t: "shake" }, sfx: "nom" },
          { who: "tell", say: "배가 빵빵해진 {t|이} 실내화를 퉤!", big: 0.8, act: { t: "fly", b: "fall" }, sfx: "pop" },
          { who: "b", say: "찾았다! 그런데 끈적끈적해!", act: { b: "shake" }, sfx: "squirt" },
        ],
      },
    ],
    end: [{ who: "b", say: "찾아 줘서 고마워! 이제 이름을 꼭 써 둘래.", put: "mid", big: 1, act: { b: "hop" } }, BOW],
  },
  ...MORE_STORIES,
];
/** 한 화면에 셋씩 */
export const STORY_PAGE = 3;

export type Cast = { a: Actor; b: Actor; va: number; vb: number; t: number };

const roll = (n: number, not: number, rand: () => number) => {
  const k = Math.floor(rand() * (not >= 0 ? n - 1 : n));
  return not >= 0 && k >= not ? k + 1 : k;
};
/** 몽땅 섞기: 두 배우와 두 목소리는 늘 다르고, 앞의 것과도 다르다 */
export function shuffleCast(old?: Cast, rand: () => number = Math.random): Cast {
  const a = ACTORS[roll(ACTORS.length, old ? ACTORS.indexOf(old.a) : -1, rand)];
  const va = roll(PUPPET_VOICES.length, old ? old.va : -1, rand);
  return { a, b: ACTORS[roll(ACTORS.length, ACTORS.indexOf(a), rand)], va, vb: roll(PUPPET_VOICES.length, va, rand), t: roll(THINGS.length, old ? old.t : -1, rand) };
}
/** 하나만 바꾸기: 차례로 다음 것. 짝과 겹치면 하나 더 */
export function nextIn(c: Cast, slot: keyof Cast): Cast {
  if (slot === "t") return { ...c, t: (c.t + 1) % THINGS.length };
  if (slot === "va" || slot === "vb") {
    const n = PUPPET_VOICES.length;
    const k = (c[slot] + 1) % n;
    return { ...c, [slot]: k === c[slot === "va" ? "vb" : "va"] ? (k + 1) % n : k };
  }
  const k = (ACTORS.indexOf(c[slot]) + 1) % ACTORS.length;
  return { ...c, [slot]: ACTORS[k] === c[slot === "a" ? "b" : "a"] ? ACTORS[(k + 1) % ACTORS.length] : ACTORS[k] };
}

const JOSA: Record<string, (w: string) => string> = { 이: iGa, 은: eun, 을: eul, 예: (w) => `${w}${hasBatchim(w) ? "이에요" : "예요"}`, 랍: (w) => `${w}${hasBatchim(w) ? "이랍니다" : "랍니다"}` };
export type Names = { a: string; b: string; t: string; cry: string };
export const fill = (text: string, n: Names): string =>
  text.replace(/\{(a|b|t|cry)(?:\|(.))?\}/g, (_, k: keyof Names, j?: string) => (j ? JOSA[j](n[k]) : n[k]));

/** 한 편의 대사 줄: 고르기 전까지, 고른 뒤에는 끝까지 */
export function beatsOf(s: Story, pick: number | null): Beat[] {
  return pick === null ? s.open : [...s.open, ...s.picks[pick].beats, ...s.end];
}
/** i번째 대사에서 물건이 있는 자리와 크기(앞 대사에서 이어진다) */
export function thingAt(beats: readonly Beat[], i: number): { put: Spot; big: number } {
  let put: Spot = "off";
  let big = 1;
  for (const b of beats.slice(0, i + 1)) {
    put = b.put ?? put;
    big = b.big ?? big;
  }
  return { put, big };
}

/** 이만큼 흔들면 깨어난다(화면에서 손가락이 움직인 거리, px). 톡톡 누르기는 한 번에 TAP_SHAKE */
export const WAKE_AT = 900;
export const TAP_SHAKE = 180;
/** 소리가 안 나는 기기에서 글을 읽을 시간 */
export const readMs = (text: string): number => 1100 + text.length * 110;
