/**
 * 대사에 맞는 얼굴. 대사마다 표정을 적어 두지 않아도, 말 속의 낱말로 고른다.
 * 위에서부터 먼저 맞는 것. 정하기 어려우면 그 인물의 평소 얼굴.
 */
import type { PetMood } from "@/components/game/Pet";
import type { CastId } from "./cast";

export type Feel = { mood: PetMood; /** 머리 옆에 톡 뜨는 표시 */ mark?: string };

const RULES: [RegExp, Feel][] = [
  // 말을 삼키는 중(셋째 주)이 무엇보다 먼저
  [/꿀꺽(?!꿀꺽)/, { mood: "worried", mark: "💦" }],
  [/딸꾹/, { mood: "surprised", mark: "🎈" }],
  [/하암|하품|졸려|졸리|쿨쿨/, { mood: "sleepy", mark: "💤" }],
  [/어질어질|눈이 빙글|핑그르르/, { mood: "dizzy", mark: "💫" }],
  [/히히|헤헤|하하|호호|허허|으하하|포항항|킥킥|크크|간질|간지/, { mood: "giggle", mark: "🎵" }],
  [/속상|슬퍼|슬프|슬펐|눈물|울었|울고|울먹|훌쩍|엉엉|미안|보고 싶|외로|쓸쓸/, { mood: "sad", mark: "💧" }],
  [/와르르|으악|으아|앗|헉|어머|세상에|에취|이럴 수|어라|어어\?|^어\?|사라졌|없어졌|달아났|달아난|도망|쏟아|떴어|떴다|떠올랐|날아갔|큰일/, { mood: "surprised", mark: "❗" }],
  [/무서|떨려|떨리|떨렸|걱정|어떡하|어떡해|모르겠|못 하겠|잃어버|조마조마|아파|아팠|배가 .*빵빵|안 닿|살려/, { mood: "worried", mark: "💦" }],
  [/맛있|냠냠|군침|배고|고소|달콤/, { mood: "yummy", mark: "😋" }],
  [/고마워|고맙|고마운|사랑|좋아해|반가|반갑|소중/, { mood: "love", mark: "💗" }],
  [/비밀|쉿|몰래/, { mood: "wink", mark: "🤫" }],
  [/만세|야호|신난|신나|해냈|완성|성공|최고|축하|이야아|우와|와아|크아앙|다 했|다 모|다 잡|출발|잘했|잘됐|멋지|멋져|찾았/, { mood: "cheer", mark: "✨" }],
  [/비법|문제없|척척|나만 믿|내가 .*(할게|줄게|할래)|맡겨|담당/, { mood: "proud", mark: "👍" }],
  [/궁금|뭘까|왜 그럴까|무슨|누가|어디|있지\?|일까|을까|ㄹ까|\?$/, { mood: "curious", mark: "❓" }],
  [/부끄|수줍|사실은|저기…/, { mood: "shy" }],
];
/** "안 무서워", "하나도 안 떨려"처럼 아니라고 하는 말은 그 마음으로 읽지 않는다 */
const NOT = /(안|하나도|이제) (안 )?(무섭|무서|떨리|떨려|떨렸|아파|아프|슬프|슬퍼|속상)[^ .!?]*/g;

const USUAL: Partial<Record<CastId | "pet", PetMood>> = { popo: "shy", sagak: "idle", maekom: "proud", kongi: "happy", dahae: "wink", ttaeng: "happy" };

export function feelOf(text: string, who?: string): Feel {
  const t = text.replace(NOT, " ").trim();
  for (const [re, feel] of RULES) if (re.test(t)) return feel;
  return { mood: USUAL[who as CastId] ?? "happy" };
}

/** 소리 내어 읽는 데 걸릴 만큼 입을 움직이는 횟수(한 번 0.3초) */
export const flaps = (text: string): number => Math.min(28, Math.max(4, Math.round(text.replace(/[^가-힣a-z0-9]/gi, "").length * 0.5)));
