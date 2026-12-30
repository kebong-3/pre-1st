/**
 * 말 꺼내기 놀이 다섯(학교 셋째 주 「꿀꺽 삼킨 말」, docs/SWALLOWED-WORDS.md).
 * 배 간질이기 → 글자 풍선 차례로 → 숨 크게 → 네 목소리로. 네 걸음의 순서는 components/life/games/SayGame.tsx와 같다.
 */
import type { CastId } from "./cast";
import type { LifeGame, SayId } from "./life";

export type SayTalk = {
  /** 말을 삼킨 이("pet"이면 내 펫) */
  who: CastId | "pet";
  /** 어절로 나눈 한마디 */
  words: string[];
  /** 배를 간질이는 동안 흘러나오는 속마음(차례로) */
  think: string[];
  /** 말을 꺼냈을 때 돌아오는 답 */
  reply: { who: CastId; text: string };
};

export const SAY_TALK: Record<SayId, SayTalk> = {
  "say-join": { who: "popo", words: ["나도", "같이", "할래"], think: ["재밌겠다…", "안 된다고 하면 어떡하지?", "아하하, 간지러워!"], reply: { who: "kongi", text: "응! 이 판 끝나면 바로 같이 하자!" } },
  "say-wait": { who: "sagak", words: ["잠깐만", "기다려", "줘"], think: ["음… 나는… 아직…", "벌써… 다음 거야?", "으히… 간지러워…"], reply: { who: "kongi", text: "알았어! 셋 셀게. 하나, 두울, 세에엣!" } },
  "say-lost": { who: "kongi", words: ["같이", "찾아", "주세요"], think: ["또 잃어버렸네…", "나만 자꾸 그러나?", "꺄하하, 간지러워!"], reply: { who: "bori", text: "말해 줘서 고마워요. 같이 찾아봐요!" } },
  "say-sorry": { who: "maekom", words: ["내가", "그랬어", "미안해"], think: ["에취가 그런 건데…", "다들 속상하겠지?", "크하항, 간지러워!"], reply: { who: "popo", text: "말해 줘서 고마워. 같이 다시 쌓자!" } },
  "say-help": { who: "pet", words: ["사실은", "나도", "떨려"], think: ["나는 괜찮아야 하는데…", "다들 나를 믿는데…", "으하하, 간지러워!"], reply: { who: "popo", text: "나도 떨려! 그러니까 같이 가면 되지!" } },
};

export const syllables = (t: SayTalk): string[] => [...t.words.join("")];

/** 떠 있는 글자 풍선 셋: 지금 글자와, 남은 글자 가운데 다른 소리 둘(모자라면 다른 글자로 채운다) */
export function balloonsAt(t: SayTalk, at: number): string[] {
  const all = syllables(t);
  const out = [all[at]];
  for (const c of [...all.slice(at + 1), ..."구별콩", ...all.slice(0, at)]) if (out.length < 3 && !out.includes(c)) out.push(c);
  // 정답이 늘 같은 자리에 있지 않게 돌린다
  const k = (at * 2 + 1) % 3;
  return [...out.slice(k), ...out.slice(0, k)];
}

const steps = (name: string, ask: string): LifeGame["steps"] => [
  { say: `${name} 배를 살살 문질러 봐. 간질간질!`, praise: "글자 풍선이 뽀글뽀글!" },
  { say: "글자 풍선을 말 순서대로 톡톡!", praise: "말 하나가 다 모였어!" },
  { say: "숨을 크게! 꾹 누르고 있다가 손을 떼 봐.", praise: "뿌우웅! 속이 시원하대!" },
  { say: ask, praise: "네 목소리, 정말 잘 들려!" },
];

export const SAY_GAMES: LifeGame[] = [
  {
    id: "say-join", title: "나도 같이 할래", emoji: "🙌", place: "운동장", host: "neuti",
    intro: "포포 배가 빵빵하구나. 하고 싶은 말을 꿀꺽 삼켰거든.", calm: "삼킨 말은 준비가 되면 나온단다. 살살 도와줄까?",
    steps: steps("포포", "네 차례란다! 나도 같이 할래!"),
    done: "'나도 같이 할래.' 이 말 하나면 놀이에 들어갈 문이 열린단다.",
    after: { who: "popo", text: "삐약! 말하기 전이 제일 떨렸어. 말하고 나니까 하나도 안 무거워!" },
    sticker: { emoji: "🙌", name: "나도 같이 풍선" },
    parentTip: "인형 셋이 노는데 하나가 다가오는 놀이를 해 보세요. '이 판 끝나고 같이 하자' 같은 대답도 섞어 주면, 기다렸다 끼는 것도 자연스러워져요.",
  },
  {
    id: "say-wait", title: "잠깐만 기다려 줘", emoji: "✋", place: "교실", host: "neuti",
    intro: "사각이가 천장에 콕 붙었구나. 말하기 전에 다음 일이 와 버렸거든.", calm: "천천히 하는 것도 하나의 재주란다.",
    steps: steps("사각이", "네 차례란다! 잠깐만 기다려 줘!"),
    done: "'잠깐만 기다려 줘.' 네 시간을 네가 지키는 말이란다.",
    after: { who: "sagak", text: "음… 말하니까… 연필이… 끝까지… 갔어." },
    sticker: { emoji: "✋", name: "잠깐만 풍선" },
    parentTip: "아이가 '잠깐만'이라고 하면 정말로 잠깐 기다려 주세요. 그 말이 통한다는 걸 집에서 먼저 알게 돼요.",
  },
  {
    id: "say-lost", title: "같이 찾아 주세요", emoji: "🔍", place: "복도", host: "neuti",
    intro: "콩이가 신발장 위에 둥둥! 잃어버렸다는 말을 볼 속에 숨겼구나.", calm: "누구나 잃어버린단다. 나는 안경을 백 번 잃어버렸지.",
    steps: steps("콩이", "네 차례란다! 같이 찾아 주세요!"),
    done: "'같이 찾아 주세요.' 말하면 찾는 눈이 둘, 넷, 여섯이 된단다.",
    after: { who: "kongi", text: "있잖아있잖아! 말하니까 눈이 백 개가 됐어! 다 같이 찾아 줬거든!" },
    sticker: { emoji: "🔍", name: "같이 찾기 풍선" },
    parentTip: "물건마다 이름을 적으며 '잃어버리면 분실물함에 가서 물어보면 돼'라고 알려 주세요. 잃어버린 날엔 '어디서 마지막으로 봤어?'로 시작하면 좋아요.",
  },
  {
    id: "say-sorry", title: "내가 그랬어, 미안해", emoji: "🧱", place: "교실", host: "neuti",
    intro: "매콤이가 불을 뿜으며 둥둥! '내가 그랬어'를 삼켰구나.", calm: "말하기까지 시간이 걸려도 괜찮단다.",
    steps: steps("매콤이", "네 차례란다! 내가 그랬어 미안해!"),
    done: "'내가 그랬어, 미안해.' 다시 쌓기를 시작하는 말이란다.",
    after: { who: "maekom", text: "크아앙! 말하고 나니까 재채기도 시원하게 나와! 에… 에취!" },
    sticker: { emoji: "🧱", name: "미안해 풍선" },
    parentTip: "컵을 엎은 날 어른이 먼저 '내가 그랬어, 미안해. 같이 닦자' 하고 보여 주세요. 아이가 털어놓으면 '말해 줘서 고마워'부터 해 주세요.",
  },
  {
    id: "say-help", title: "사실은 나도 떨려", emoji: "💓", place: "운동장", host: "neuti",
    intro: "이번에는 네 단짝이구나. 친구들을 돕느라 제 말은 삼켰단다.", calm: "떨리는 마음은 아무도 못 봐. 말해야 보인단다.",
    steps: steps("네 단짝", "네 차례란다! 사실은 나도 떨려!"),
    done: "'사실은 나도 떨려.' 이 말을 꺼내면 떨림이 반으로 나뉜단다.",
    after: { who: "bori", text: "선생님도 첫날은 떨려요. 우리, 같이 떨어요!" },
    sticker: { emoji: "💓", name: "두근두근 풍선" },
    parentTip: "자기 전에 '오늘 삼킨 말 있어?' 하고 물어보세요. 없다고 하면 어른이 먼저 하나 꺼내 주세요. 해결해 주지 않고 들어 주기만 해도 충분해요.",
  },
];
