/**
 * 듣기 놀이 다섯(학교 넷째 주 「산책 나간 귀」, docs/WALKING-EARS.md).
 * 귀 잡기 → 뭐라고 했게 → 차례차례 → 귀 기울이기. 네 걸음의 순서는 components/life/games/HearGame.tsx와 같다.
 * 틀린 답은 없다. 다른 그림을 고르면 그것이 정말로 나타나 한바탕 웃고, 말을 한 번 더 들려준다.
 */
import type { CastId } from "./cast";
import type { HearId, LifeGame } from "./life";
import type { Sfx } from "./sfx";

/** 그림 카드. oops는 잘못 골랐을 때 벌어지는 일 */
export type HearCard = { emoji: string; name: string; oops?: string };
export type HearRound = {
  /** 들려주는 말(여러 조각이면 사이를 두고 이어 말한다. 끝까지 들어야 안다) */
  say: string[];
  cards: [HearCard, HearCard, HearCard];
  answer: 0 | 1 | 2;
  /** 말 대신 소리로 묻는다 */
  sfx?: Sfx;
  /** 시끄러운 소리에 묻혀 들리는 첫마디(다시 묻기 놀이) */
  noise?: { emoji: string; text: string; sfx: Sfx };
  /** 맞혔을 때 */
  yes: string;
};
export type HearTalk = {
  /** 귀가 산책 나간 이 */
  who: CastId | "pet";
  /** 말을 들려주는 이 */
  by: CastId | "pet";
  rounds: [HearRound, HearRound, HearRound];
  /** 차례차례: 들은 차례대로 톡. seq는 items의 번호(되풀이 가능) */
  order: { say: string; /** 말 대신 소리(sfx)로 차례를 들려준다 */ beat?: boolean; items: { emoji: string; name: string; sfx: Sfx }[]; seq: number[]; made: string; yes: string };
  /** 귀 기울이면 들리는 작은 소리 */
  secret: { text: string; emoji: string; sfx: Sfx };
};

export const HEAR_TALK: Record<HearId, HearTalk> = {
  "hear-alike": {
    who: "tori",
    // 비슷한 말이 가장 또렷한 목소리(받아쓰기로 잰 값)
    by: "kongi",
    rounds: [
      { say: ["가위 주세요!"], answer: 0, cards: [{ emoji: "✂️", name: "가위" }, { emoji: "🦢", name: "거위", oops: "꽤액! 거위가 뒤뚱뒤뚱 걸어왔어!" }, { emoji: "🎒", name: "가방", oops: "가방이 입을 쩍 벌렸어!" }], yes: "가위! 또렷하게 들었어!" },
      { say: ["풀 주세요!"], answer: 2, cards: [{ emoji: "🔥", name: "불", oops: "앗 뜨뜨! 용이 하품을 했나 봐!" }, { emoji: "🐂", name: "뿔", oops: "음매애! 뿔 달린 친구가 왔어!" }, { emoji: "🧴", name: "풀" }], yes: "풀! 살살 말해도 알아들었네!" },
      { say: ["달을 그려 주세요!"], answer: 1, cards: [{ emoji: "🍓", name: "딸기", oops: "딸기를 그렸더니 콩이가 핥았어!" }, { emoji: "🌙", name: "달" }, { emoji: "🎭", name: "탈", oops: "덩실덩실! 탈춤이 시작됐어!" }], yes: "달! 귀가 쫑긋했구나!" },
    ],
    order: { say: "풀을 바르고, 별을 붙이고, 반짝이를 솔솔!", items: [{ emoji: "✨", name: "반짝이", sfx: "sparkle" }, { emoji: "🧴", name: "풀", sfx: "squirt" }, { emoji: "⭐", name: "별", sfx: "ding" }], seq: [1, 2, 0], made: "👑", yes: "별 왕관 완성!" },
    secret: { text: "톡…", emoji: "🌳", sfx: "tick" },
  },
  "hear-whole": {
    who: "kongi",
    by: "tori",
    rounds: [
      { say: ["공을 주세요.", "빨간 공 말고, 파란 공이요!"], answer: 1, cards: [{ emoji: "🔴", name: "빨간 공", oops: "빨간 공은 '나 말고래!' 하고 굴러갔어." }, { emoji: "🔵", name: "파란 공" }, { emoji: "🟡", name: "노란 공", oops: "노란 공은 해님인 줄 알았대!" }], yes: "뒷말까지 다 들었네!" },
      { say: ["모자를 써요.", "머리 말고, 무릎에요!"], answer: 2, cards: [{ emoji: "🙂", name: "머리", oops: "머리는 '오늘은 쉬는 날!' 했어." }, { emoji: "✋", name: "손", oops: "손이 모자 속에 쏙! 까꿍!" }, { emoji: "🦵", name: "무릎" }], yes: "무릎이 모자를 썼어! 으하하!" },
      { say: ["책을 펴요.", "그런데, 거꾸로요!"], answer: 0, cards: [{ emoji: "🙃", name: "거꾸로" }, { emoji: "📖", name: "바로", oops: "바로 펴니 글자가 심심하대." }, { emoji: "📚", name: "쌓기", oops: "흔들흔들 책 탑이 됐어!" }], yes: "토끼가 물구나무를 섰네!" },
    ],
    order: { say: "손을 씻고, 줄을 서고, 냠냠 먹어요!", items: [{ emoji: "🍚", name: "냠냠", sfx: "nom" }, { emoji: "🧼", name: "손 씻기", sfx: "bubble" }, { emoji: "🚶", name: "줄 서기", sfx: "step" }], seq: [1, 2, 0], made: "🍱", yes: "차례대로 했더니 밥이 꿀맛!" },
    secret: { text: "톡, 톡톡…", emoji: "🌳", sfx: "tick" },
  },
  "hear-size": {
    who: "nabi",
    by: "nabi",
    rounds: [
      { say: ["책방에서 짝을 부를 때는?"], answer: 0, cards: [{ emoji: "🤫", name: "소곤소곤" }, { emoji: "🙂", name: "도란도란", oops: "책 두 권이 '으응?' 하고 깼어." }, { emoji: "📣", name: "우렁차게", oops: "책이 와르르! 모두 벌떡 일어났어!" }], yes: "책들이 쿨쿨 잘 자네!" },
      { say: ["운동장 저 끝에 있는 친구를 부를 때는?"], answer: 2, cards: [{ emoji: "🤫", name: "소곤소곤", oops: "개미만 '나?' 하고 돌아봤어!" }, { emoji: "🙂", name: "도란도란", oops: "비둘기가 대신 대답했어. 구구!" }, { emoji: "📣", name: "우렁차게" }], yes: "친구가 두 팔을 흔들어!" },
      { say: ["급식 먹으며 옆 친구랑 이야기할 때는?"], answer: 1, cards: [{ emoji: "🤫", name: "소곤소곤", oops: "너무 작아서 국이 대신 들었어." }, { emoji: "🙂", name: "도란도란" }, { emoji: "📣", name: "우렁차게", oops: "밥알이 깜짝 놀라 뛰어올랐어!" }], yes: "귀가 딱 좋대!" },
    ],
    order: { beat: true, say: "쿵, 짝, 쿵, 땡!", items: [{ emoji: "🥁", name: "쿵", sfx: "drum" }, { emoji: "👏", name: "짝", sfx: "clap" }, { emoji: "🔔", name: "땡", sfx: "ding" }], seq: [0, 1, 0, 2], made: "🎶", yes: "급식실 노래가 됐어!" },
    secret: { text: "톡톡, 톡톡…", emoji: "🌳", sfx: "tick" },
  },
  "hear-again": {
    who: "bori",
    by: "popo",
    rounds: [
      { say: ["선생님, 무릎이 아파요."], answer: 1, noise: { emoji: "🚚", text: "선생님, 부르르릉… 아파요.", sfx: "drum" }, cards: [{ emoji: "👃", name: "코", oops: "코에 밴드를 붙였더니 광대 코가 됐어!" }, { emoji: "🦵", name: "무릎" }, { emoji: "🦷", name: "이", oops: "이는 반짝반짝 멀쩡하대!" }], yes: "다시 물으니 바로 알겠네!" },
      { say: ["선생님, 화장실 가고 싶어요."], answer: 2, noise: { emoji: "🐝", text: "선생님, 위이이잉… 싶어요.", sfx: "toot" }, cards: [{ emoji: "🛏️", name: "잠", oops: "이불이 펼쳐졌어! 포포가 발을 동동!" }, { emoji: "🥤", name: "주스", oops: "주스를 주니 포포가 더 급해졌어!" }, { emoji: "🚽", name: "화장실" }], yes: "휴우, 포포가 씩 웃었어!" },
      { say: ["선생님, 풀이 안 열려요."], answer: 0, noise: { emoji: "🥁", text: "선생님, 쿵쾅쿵쾅… 안 열려요.", sfx: "drum" }, cards: [{ emoji: "🧴", name: "풀" }, { emoji: "🪟", name: "창문", oops: "창문은 활짝 열려 있는걸!" }, { emoji: "🎁", name: "선물", oops: "선물 상자에서 양말이 튀어나왔어!" }], yes: "같이 돌리니 뽕 열렸어!" },
    ],
    order: { say: "하던 일을 멈추고, 눈을 보고, 귀를 쫑긋!", items: [{ emoji: "👂", name: "쫑긋", sfx: "sparkle" }, { emoji: "✋", name: "멈추기", sfx: "tick" }, { emoji: "👀", name: "보기", sfx: "pop" }], seq: [1, 2, 0], made: "💛", yes: "잘 듣는 얼굴이 됐어!" },
    secret: { text: "톡톡, 톡톡톡…", emoji: "🌳", sfx: "tick" },
  },
  "hear-tiny": {
    who: "pet",
    by: "neuti",
    rounds: [
      { say: ["사락사락, 무슨 소리지?"], sfx: "page", answer: 2, cards: [{ emoji: "🥁", name: "북", oops: "북은 둥둥! 숨어도 다 들려." }, { emoji: "🔔", name: "종", oops: "땡글이가 '나 여기 있지, 읍!' 했어." }, { emoji: "📖", name: "책장" }], yes: "책장 넘기는 소리까지 들었어!" },
      { say: ["보글보글, 무슨 소리지?"], sfx: "bubble", answer: 0, cards: [{ emoji: "🫧", name: "비눗방울" }, { emoji: "🚗", name: "자동차", oops: "부릉! 자동차는 코를 고는 중이래." }, { emoji: "👞", name: "구두", oops: "또각또각! 구두가 고개를 저었어." }], yes: "아주 작은 방울 소리였어!" },
      { say: ["톡… 톡톡… 무슨 소리지?"], sfx: "tick", answer: 1, cards: [{ emoji: "🍪", name: "과자", oops: "바사삭! 과자는 벌써 콩이 볼 속에 있어." }, { emoji: "🥚", name: "알" }, { emoji: "🎈", name: "풍선", oops: "풍선은 숨을 꾹 참고 있어." }], yes: "알이야! 안에서 누가 두드려!" },
    ],
    order: { say: "숨을 후우, 입은 쉿, 귀를 쫑긋!", items: [{ emoji: "🤫", name: "쉿", sfx: "tick" }, { emoji: "👂", name: "쫑긋", sfx: "sparkle" }, { emoji: "🌬️", name: "후우", sfx: "whoosh" }], seq: [2, 0, 1], made: "🌙", yes: "온 학교가 고요해졌어." },
    secret: { text: "삐이… 약!", emoji: "🐣", sfx: "crack" },
  },
};

const steps = (name: string, two: string, three: string, four: string): LifeGame["steps"] => [
  { say: `${name} 귀가 뛰어다녀! 톡 눌러서 잡아 봐.`, praise: "두 짝 다 잡았어!" },
  { say: two, praise: "세 번 다 알아들었어!" },
  { say: three, praise: "들은 차례 그대로야!" },
  { say: four, praise: "아주 작은 소리까지 들었어!" },
];
const LISTEN = "꾹 누르고 있어 봐. 조용해지면 작은 소리가 들려.";

export const HEAR_GAMES: LifeGame[] = [
  {
    id: "hear-alike", title: "가위일까, 거위일까", emoji: "🦢", place: "교실", host: "neuti",
    intro: "토리 귀가 심심해서 산책을 나갔단다. 비슷한 소리 놀이로 불러 보자.", calm: "엉뚱하게 들려도 괜찮아. 거위도 만나고 좋지!",
    steps: steps("토리 선배", "잘 듣고, 무엇을 달라고 했는지 골라 봐.", "들은 차례대로 톡톡톡 눌러 봐.", LISTEN),
    done: "'가위'와 '거위'를 가려듣다니, 귀가 아주 즐거웠겠구나.",
    after: { who: "tori", text: "비법 백셋! 끝까지 들으면 덜 넘어진다! 깡총!" },
    sticker: { emoji: "🦢", name: "꽤액 거위 방울" },
    parentTip: "'풀, 불, 뿔'처럼 비슷한 말을 그림 셋과 함께 말해 보세요. 헷갈리면 입 모양을 천천히 보여 주고, 아이가 문제를 내게 하면 더 신나요.",
  },
  {
    id: "hear-whole", title: "뒷말에 뭐가 있게", emoji: "💬", place: "교실", host: "neuti",
    intro: "콩이는 앞말만 듣고 쌩 달려가지. 귀가 뒷말을 기다리다 나가 버렸단다.", calm: "먼저 눌러도 괜찮아. 뒷말은 또 들려줄 테니까.",
    steps: steps("콩이", "끝까지 듣고, 맞는 그림을 골라 봐.", "들은 차례대로 톡톡톡 눌러 봐.", LISTEN),
    done: "뒷말까지 듣고 나니 재미가 두 배가 됐구나.",
    after: { who: "kongi", text: "있잖아… 아니, 너 먼저 말해! 나 끝까지 들을게!" },
    sticker: { emoji: "💬", name: "뒷말 방울" },
    parentTip: "'양말 말고, 장갑을, 발에 신어 보자!'처럼 뒷말이 웃긴 부탁을 해 보세요. 끝까지 들어야 웃을 수 있어서 저절로 기다리게 돼요.",
  },
  {
    id: "hear-size", title: "딱 맞는 목소리", emoji: "🎚️", place: "급식실", host: "neuti",
    intro: "급식실이 와글와글해서 나비 귀가 숨어 버렸단다. 딱 맞는 목소리로 불러 보자.", calm: "큰 목소리도 쓸 데가 있단다. 자리만 찾으면 돼.",
    steps: steps("나비 언니", "이럴 때는 어떤 목소리가 좋을까? 골라 봐.", "들은 박자대로 쿵짝 눌러 봐.", LISTEN),
    done: "자리마다 어울리는 목소리를 찾았구나. 귀가 다 편안하대.",
    after: { who: "maekom", text: "크앙… 이만큼! 작게 말해도 용은 용이야!" },
    sticker: { emoji: "🎚️", name: "딱 맞는 방울" },
    parentTip: "'개미, 고양이, 사자 목소리' 놀이를 해 보세요. 조용히 하라는 말 대신 '지금은 고양이!'라고 하면 아이가 스스로 맞춰요.",
  },
  {
    id: "hear-again", title: "다시 말해 줄래?", emoji: "🙋", place: "교실", host: "neuti",
    intro: "선생님 귀도 가끔 나간단다. 못 들은 말은 다시 물으면 되지.", calm: "못 듣는 건 누구에게나 있는 일이야.",
    steps: steps("보리 선생님", "시끄러워서 안 들리면 '다시 말해 줄래?'를 눌러 봐.", "잘 듣는 얼굴을 차례대로 만들어 보자.", LISTEN),
    done: "'다시 말해 줄래?' 이 한마디가 놓친 말을 찾아 준단다.",
    after: { who: "popo", text: "삐약! 다시 물어봐 주면 말하는 것도 덜 떨려." },
    sticker: { emoji: "🙋", name: "한 번 더 방울" },
    parentTip: "물을 틀어 놓고 말하기 놀이를 해 보세요. '안 들려요, 다시 말해 주세요'가 놀이 속에서 입에 붙어요. 조용한 곳에서도 자주 되묻는다면 가까운 병원에서 편하게 귀를 한번 살펴보셔도 좋아요.",
  },
  {
    id: "hear-tiny", title: "세상에서 제일 작은 소리", emoji: "🥚", place: "운동장", host: "neuti",
    intro: "귀들이 왜 여기 모였는지 이제 알겠지? 아주 작은 소리를 같이 들어 보자.", calm: "안 들리면 한 번 더 들으면 돼. 알은 기다려 준단다.",
    steps: steps("네 단짝", "작은 소리를 듣고, 누가 낸 소리인지 골라 봐.", "온 학교가 조용해지게, 차례대로 눌러 봐.", "꾹 누르고 귀를 기울여 봐. 알이 힘을 낼 수 있게."),
    done: "이 아이가 세상에서 처음 들은 소리가 네 '안녕'이란다.",
    after: { who: "ttaeng", text: "땡그라앙! 이제 크게 울려도 되지? 톡톡이 생일 축하해!" },
    sticker: { emoji: "🐣", name: "톡톡이 방울" },
    parentTip: "잠들기 전 불을 끄고 함께 소리를 세어 보세요. 냉장고, 바람, 서로의 숨소리. 가장 작은 소리를 찾은 사람이 자장가를 고르면 어떨까요?",
  },
];
