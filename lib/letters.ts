/**
 * 이웃 편지함: 하루에 한 통, 집 앞 우체통에 이웃의 짧은 편지가 온다.
 * 편지를 읽어 주고, 편지 속에서 낱말 하나를 찾아 톡(글자 모양 맞추기 → 읽기 첫걸음).
 * 톡 할 수 있는 낱말은 편지마다 3개뿐(찾을 낱말 + 다른 낱말 2개). 틀려도 그 낱말을 읽어 줄 뿐.
 */

import { CHARACTERS, type CastId } from "./cast";
import { eul, eun, hasBatchim } from "./josa";
import { daySeed } from "./nature";

export type Letter = {
  id: string;
  from: CastId;
  /** 편지 글(2~3문장) */
  text: string;
  /** 찾을 낱말과 그림 */
  word: string;
  emoji: string;
  /** 같이 톡 할 수 있는 다른 낱말 2개 */
  others: [string, string];
  /** 보호자 리포트: 이 편지를 읽은 뒤 집에서 나눌 질문 */
  ask: string;
};

export const LETTERS: Letter[] = [
  {
    id: "bori-1",
    from: "bori",
    text: "안녕하세요, 보리 선생님이에요. 교실 창가에 예쁜 꽃 화분을 놓았어요. 내일 같이 물을 줘요!",
    word: "꽃",
    emoji: "🌸",
    others: ["교실", "화분"],
    ask: "교실에 화분이 있다면 어떤 꽃을 키우고 싶어?",
  },
  {
    id: "popo-1",
    from: "popo",
    text: "안녕! 나 포포야. 오늘 처음으로 혼자 가방을 챙겼어. 너도 같이 해 볼래?",
    word: "가방",
    emoji: "🎒",
    others: ["오늘", "혼자"],
    ask: "가방을 챙길 때 무엇부터 넣으면 좋을까?",
  },
  {
    id: "tori-1",
    from: "tori",
    text: "깡총! 토리 선배야. 운동장에서 줄넘기를 했어. 처음엔 자꾸 걸렸는데 연습하니까 됐어!",
    word: "줄넘기",
    emoji: "🪢",
    others: ["운동장", "연습"],
    ask: "처음엔 잘 안 됐는데 연습해서 된 게 있어?",
  },
  {
    id: "nuri-1",
    from: "nuri",
    text: "누리 할아버지란다. 건널목에서는 멈추고, 보고, 건너렴. 초록불이 켜지면 손을 들고 가자꾸나.",
    word: "초록불",
    emoji: "🟢",
    others: ["건널목", "손"],
    ask: "건널목에서는 어떻게 건너기로 했지?",
  },
  {
    id: "nabi-1",
    from: "nabi",
    text: "냐옹! 나비 언니야. 내일 급식은 노란 카레야. 당근도 콩콩 들어 있어!",
    word: "당근",
    emoji: "🥕",
    others: ["급식", "카레"],
    ask: "급식에 어떤 반찬이 나오면 좋겠어?",
  },
  {
    id: "ttaeng-1",
    from: "ttaeng",
    text: "땡! 땡글이야. 밤하늘이 반짝반짝 예뻐. 망원경으로 별자리를 같이 이어 볼래?",
    word: "망원경",
    emoji: "🔭",
    others: ["밤하늘", "별자리"],
    ask: "밤하늘에서 무엇을 봤어?",
  },
  {
    id: "bori-2",
    from: "bori",
    text: "연필을 깜빡해도 괜찮아요. 선생님 책상 위 바구니에서 빌려 쓰면 돼요. 필요하면 말해 줘요.",
    word: "연필",
    emoji: "✏️",
    others: ["책상", "바구니"],
    ask: "학교에 물건을 깜빡하고 가면 어떻게 하면 될까?",
  },
  {
    id: "popo-2",
    from: "popo",
    text: "삐약! 오늘 급식에 우유가 나왔어. 꾹 눌러서 열었더니 쏙 열렸어! 다음엔 너도 해 봐.",
    word: "우유",
    emoji: "🥛",
    others: ["오늘", "급식"],
    ask: "우유갑은 어떻게 여는 거야? 보여 줄래?",
  },
  {
    id: "tori-2",
    from: "tori",
    text: "비 오는 날엔 우산을 챙겨. 학교에 오면 현관 옆 통에 꽂아 두면 돼!",
    word: "우산",
    emoji: "☂️",
    others: ["학교", "현관"],
    ask: "비 오는 날 학교에 가면 우산은 어디에 둘까?",
  },
  {
    id: "nuri-2",
    from: "nuri",
    text: "오늘은 바닷가에서 예쁜 조개를 주웠단다. 다음에 같이 바다 구경 가자꾸나.",
    word: "조개",
    emoji: "🐚",
    others: ["바다", "구경"],
    ask: "바닷가에 가면 뭘 하고 싶어?",
  },
  {
    id: "nabi-2",
    from: "nabi",
    text: "밥을 다 못 먹어도 괜찮아. 선생님께 조금만 달라고 하면 돼. 꼭꼭 씹어 먹자, 냐옹!",
    word: "밥",
    emoji: "🍚",
    others: ["선생님", "조금"],
    ask: "밥을 다 못 먹을 것 같으면 뭐라고 말하면 될까?",
  },
  {
    id: "ttaeng-2",
    from: "ttaeng",
    text: "텃밭에 해바라기가 쑥쑥 자라. 물을 주면 노란 꽃이 활짝 필 거야. 땡!",
    word: "해바라기",
    emoji: "🌻",
    others: ["텃밭", "물"],
    ask: "해바라기는 얼마나 크게 자랄까?",
  },
  {
    id: "kkokkal-1",
    from: "kkokkal",
    text: "포항항! 나 꼬깔이야. 오늘은 꼬깔모자를 쓰고 왔어. 광장 트리 옆에서 같이 놀자!",
    word: "모자",
    emoji: "🎉",
    others: ["트리", "광장"],
    ask: "너는 어떤 모자를 써 보고 싶어?",
  },
  {
    id: "kkokkal-2",
    from: "kkokkal",
    text: "나도 봄에 1학년이 돼. 가끔 떨리지만 너랑 같이라서 괜찮아. 우리 손 잡고 학교 가자!",
    word: "학교",
    emoji: "🏫",
    others: ["봄", "손"],
    ask: "학교에 가면 제일 먼저 뭘 해 보고 싶어?",
  },
  {
    id: "bangah-1",
    from: "bangah",
    text: "오두막 방아 할머니란다. 따끈한 차를 끓여 두었어. 눈 오는 날 놀러 오렴.",
    word: "차",
    emoji: "🍵",
    others: ["눈", "오두막"],
    ask: "추운 날에는 뭘 마시면 몸이 따뜻해질까?",
  },
  {
    id: "bangah-2",
    from: "bangah",
    text: "할머니 손녀도 작년에 1학년이었지. 모를 땐 물어보면 된단다. 그건 멋진 일이야.",
    word: "손녀",
    emoji: "👧",
    others: ["작년", "학년"],
    ask: "모르는 게 있을 때 누구에게 물어볼 수 있을까?",
  },
  {
    id: "hotteok-1",
    from: "hotteok",
    text: "어흥! 나 호떡이야. 처음엔 부끄러워서 숨었어. 이제는 눈사람 같이 만들자!",
    word: "눈사람",
    emoji: "⛄",
    others: ["호떡", "처음"],
    ask: "눈사람을 만들면 어떤 얼굴을 그려 줄 거야?",
  },
  {
    id: "hotteok-2",
    from: "hotteok",
    text: "어흥! 떡국 한 그릇이 참 맛있었어. 고마워. 다음엔 내가 떡을 나눠 줄게!",
    word: "떡국",
    emoji: "🍲",
    others: ["그릇", "고마워"],
    ask: "고마운 일이 생기면 뭐라고 말할 수 있을까?",
  },
];

export const LETTER_BY_ID = new Map(LETTERS.map((l) => [l.id, l]));

/** 오늘 온 편지 기록(하루 한 통) */
export type LetterState = { day: string; id: string; found: boolean };
export const EMPTY_LETTER: LetterState = { day: "", id: "", found: false };

/** 오늘의 편지: 아직 안 읽은 편지를 차례로, 다 읽었으면 날마다 돌아가며 */
export function letterOf(dateKey: string, read: string[]): Letter {
  const unread = LETTERS.find((l) => !read.includes(l.id));
  return unread ?? LETTERS[daySeed(dateKey, 17) % LETTERS.length];
}

/** 오늘 열 편지(이미 열었으면 같은 편지) */
export function todayLetter(s: LetterState, dateKey: string, read: string[]): Letter {
  if (s.day === dateKey) {
    const l = LETTER_BY_ID.get(s.id);
    if (l) return l;
  }
  return letterOf(dateKey, read);
}

/** 우체통 깃발: 오늘 편지를 아직 안 열었거나 낱말을 아직 못 찾았으면 올라가 있다 */
export function hasNewLetter(s: LetterState, dateKey: string): boolean {
  return s.day !== dateKey || !s.found;
}

export type Piece = { text: string; tap?: string };

/** 편지 글을 조각으로: 톡 할 낱말 3개만 tap을 단다(조사는 그대로 글자) */
export function piecesOf(l: Letter): Piece[] {
  const words = [l.word, ...l.others];
  const hits = words
    .map((w) => ({ w, at: l.text.indexOf(w) }))
    .filter((h) => h.at >= 0)
    .sort((a, b) => a.at - b.at);
  const out: Piece[] = [];
  let i = 0;
  for (const h of hits) {
    if (h.at < i) continue;
    if (h.at > i) out.push({ text: l.text.slice(i, h.at) });
    out.push({ text: h.w, tap: h.w });
    i = h.at + h.w.length;
  }
  if (i < l.text.length) out.push({ text: l.text.slice(i) });
  return out;
}

export function senderName(l: Letter): string {
  return CHARACTERS[l.from].name;
}

export function arriveLine(l: Letter): string {
  return `${senderName(l)}의 편지가 왔어! 봉투를 톡 열어 볼까?`;
}

export function findLine(l: Letter): string {
  return `편지 속에서 '${l.word}'${eul(l.word).slice(l.word.length)} 찾아 톡 해 볼까?`;
}

/** 낱말을 톡 했을 때 */
export function wordTap(l: Letter, w: string): { ok: boolean; line: string } {
  if (w === l.word) return { ok: true, line: `찾았다! ${l.word}! 글자 모양을 잘 봤어.` };
  return { ok: false, line: `이건 '${w}'${hasBatchim(w) ? "이야" : "야"}. '${l.word}'${eun(l.word).slice(l.word.length)} 어디 있을까?` };
}

/** 답장 스티커(누르면 그 마음을 보낸다) */
export const REPLIES = [
  { id: "thanks", emoji: "💌", label: "고마워" },
  { id: "flower", emoji: "🌷", label: "꽃 한 송이" },
  { id: "star", emoji: "⭐", label: "반짝 별" },
] as const;

export function replyLine(l: Letter, label: string): string {
  // 어른 이웃에게는 "께"
  const to = l.from === "bori" || l.from === "nuri" ? "께" : "에게";
  return `${senderName(l)}${to} '${label}' 답장을 보냈어. 내일 또 편지가 올 거야!`;
}

/** 도감 줄 */
export function letterBookLine(read: string[]): string {
  const n = read.filter((id) => LETTER_BY_ID.has(id)).length;
  if (!n) return "집 앞 우체통에 하루 한 통 편지가 와. 열어 보면 여기에 모여.";
  if (n >= LETTERS.length) return `편지 ${n}통을 모두 읽었어! 이웃들이 정말 좋아해.`;
  return `받은 편지 ${n}통. 내일도 우체통을 열어 봐!`;
}
