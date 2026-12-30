/**
 * 생활 미니게임(손으로 직접 해 보는 학교생활): 목록·안내 문구·부모님 팁.
 * 근거: docs/LIFESKILL-GUIDE.md (초1 담임·아동 발달 관점 검토)
 */

import type { CastId } from "./cast";
import { BODY_GAMES } from "./life-body";
import { EAT_GAMES } from "./life-eat";
import { HEAR_GAMES } from "./life-hear";
import { SAY_GAMES } from "./life-say";

export const LIFE_IDS = ["milk", "shoes", "bag", "lunch", "handwash", "crosswalk", "locker", "raisehand"] as const;
/** 「손바닥 나무」(학교 둘째 주)에서 처음 배우는 손놀이. 내용은 life-eat.ts(먹기)·life-body.ts(몸·손끝) */
export const EAT_IDS = ["chopstick", "tube", "yobottle", "yocup", "kiwi", "apple", "veggie", "spicy", "tray"] as const;
export const BODY_IDS = ["wipe", "urinal", "spill", "hurt", "pencilcase", "sharpen", "grip", "trace", "draw", "scissors"] as const;
/** 「꿀꺽 삼킨 말」(학교 셋째 주)의 말 꺼내기 놀이. 내용은 life-say.ts */
export const SAY_IDS = ["say-join", "say-wait", "say-lost", "say-sorry", "say-help"] as const;
/** 「산책 나간 귀」(학교 넷째 주)의 듣기 놀이. 내용은 life-hear.ts */
export const HEAR_IDS = ["hear-alike", "hear-whole", "hear-size", "hear-again", "hear-tiny"] as const;
export type HearId = (typeof HEAR_IDS)[number];
export type SayId = (typeof SAY_IDS)[number];
export type EatId = (typeof EAT_IDS)[number];
export type BodyId = (typeof BODY_IDS)[number];
export type LifeId = (typeof LIFE_IDS)[number] | EatId | BodyId | SayId | HearId;

export type LifeStep = {
  /** 선생님이 하는 말(한 번에 한 가지) */
  say: string;
  /** 이 단계를 해냈을 때 과정 칭찬 */
  praise: string;
};

export type LifeGame = {
  id: LifeId;
  title: string;
  emoji: string;
  /** 어느 건물/장소에서 하는지(마을 지도용) */
  place: string;
  /** 시작 화면 한 줄 소개 */
  intro: string;
  /** 정상화 말(걱정 덜기) */
  calm: string;
  steps: LifeStep[];
  /** 이끌어 주는 이(없으면 보리 선생님). 시작·단계·도움 말을 이 목소리로 한다 */
  host?: CastId;
  /** 시작할 때 다해 도깨비가 대신 해 주려다 벌이는 소동 한 장면(없으면 건너뜀) */
  oops?: { emoji: string; text: string };
  /** 마치고 나서 친구 한마디(없으면 포포가 배운 말) */
  after?: { who: CastId; text: string };
  /** 다 했을 때 */
  done: string;
  /** 스티커(도감) */
  sticker: { emoji: string; name: string };
  /** 학교마다 다를 수 있는 점 */
  vary?: string;
  /** 부모님과 집에서 진짜로 해 보기 */
  parentTip: string;
};

export const LIFE_GAMES: LifeGame[] = [
  {
    id: "milk",
    title: "우유팩 열기",
    emoji: "🥛",
    place: "교실",
    intro: "학교에서는 작은 우유팩을 혼자 열어요. 같이 연습해 볼까?",
    calm: "처음엔 다 어려워. 선생님도 1학년 때 우유를 못 열었는걸!",
    steps: [
      { say: "'여는 곳' 글자가 있는 쪽을 찾아서 톡 눌러 봐.", praise: "글자를 잘 보고 찾았구나!" },
      { say: "왼쪽 날개를 바깥으로 쭉 밀어 펴 봐.", praise: "날개 하나 활짝!" },
      { say: "이번엔 오른쪽 날개도 바깥으로 쭉!", praise: "양쪽 날개가 다 펴졌어!" },
      { say: "가운데를 엄지로 꾹 누르면서 아래로 쭉 밀어 봐.", praise: "뽁! 우유 입이 생겼다!" },
      { say: "몸통은 아기 새 잡듯이 살살. 꿀꺽 버튼을 눌러 마셔 봐.", praise: "살살 잡아서 하나도 안 흘렸어!" },
      { say: "다 마셨으면 팩을 톡톡 눌러 납작하게 해 볼까?", praise: "납작 납작, 잘 접었어!" },
      { say: "납작해진 팩을 우유 바구니에 쏙 넣어 줘.", praise: "제자리에 쏙! 정리까지 했네." },
    ],
    done: "우와, '여는 곳'을 찾아서 혼자 열고 정리까지 했어!",
    sticker: { emoji: "🥛", name: "우유 박사" },
    vary: "학교마다 우유 먹는 시간(아침·점심)과 정리하는 방법(납작 접기·헹궈 말리기)이 조금 달라요.",
    parentTip: "마트에서 200ml 우유를 사서 '여는 곳' 찾기부터 함께 해 보세요. 대신 열어 주지 말고 손을 겹쳐 같이 밀어 주세요.",
  },
  {
    id: "shoes",
    title: "실내화 갈아신기",
    emoji: "👟",
    place: "학교 현관",
    intro: "학교에 들어가면 운동화를 벗고 실내화로 갈아신어요.",
    calm: "앉아서 천천히 신어도 괜찮아. 아침에는 다들 천천히 해.",
    steps: [
      { say: "내 그림 스티커가 붙은 신발장 칸을 찾아 톡!", praise: "내 칸을 찾았어! 그림을 잘 봤구나." },
      { say: "운동화를 한 짝씩 끌어서 벗어 볼까?", praise: "한 짝 쏙!" },
      { say: "나머지 한 짝도 끌어서 벗어 봐.", praise: "두 짝 다 벗었어!" },
      { say: "신발 두 짝을 손잡고 나란히! 신발장 칸으로 끌어 넣어 봐.", praise: "뒤꿈치가 '안녕' 하고 보이게 나란히 넣었어!" },
      { say: "실내화 주머니를 톡 눌러서 실내화를 꺼내 봐.", praise: "실내화가 나왔다!" },
      { say: "왼쪽 실내화를 왼발에 신겨 줘. 발 그림을 잘 봐!", praise: "왼발 쏙!" },
      { say: "오른쪽 실내화는 오른발에!", praise: "뒤꿈치까지 쏙 신었어!" },
    ],
    done: "신발 친구들이 나란히 쉬고 있네. 정리 대장!",
    sticker: { emoji: "👟", name: "신발장 대장" },
    vary: "신발을 넣는 방향은 반마다 약속이 달라요. 우리 반 약속대로 하면 돼요.",
    parentTip: "입학 전에 실내화를 미리 사서 집에서 신어 보고, 현관에서 '뒤꿈치 보이게 나란히' 놀이를 해 보세요. 실내화와 주머니에 이름을 써 주세요.",
  },
  {
    id: "bag",
    title: "책가방 싸기",
    emoji: "🎒",
    place: "우리 집",
    intro: "내일 학교 갈 가방을 오늘 밤에 내가 싸 볼까?",
    calm: "내 가방을 내가 싸면, 어디에 뭐가 있는지 내가 알 수 있어!",
    steps: [
      { say: "알림장을 톡 눌러서 내일 챙길 것을 봐.", praise: "알림장이 알려 줬어!" },
      { say: "필통에 뾰족한 연필 세 자루를 넣어 줘.", praise: "연필 세 자루 준비 끝!" },
      { say: "지우개도 필통에 쏙!", praise: "지우개도 챙겼어!" },
      { say: "알림장에 있는 것만 가방에 넣어 봐. 큰 책은 등 쪽으로!", praise: "필요한 것만 쏙쏙 챙겼어!" },
      { say: "지퍼를 끝까지 쭉 밀어서 닫아 봐.", praise: "지퍼를 끝까지 닫았어!" },
      { say: "가방을 현관 앞에 두면 아침에 안 잊어버려. 현관으로 끌어 줘.", praise: "내일 준비 끝!" },
    ],
    done: "스스로 챙긴 가방이라 더 든든하다! 내일 준비 끝!",
    sticker: { emoji: "🎒", name: "가방 챙김이" },
    vary: "3월에는 교과서를 학교 사물함에 두고 다니는 반이 많아서 가방이 가벼울 수 있어요.",
    parentTip: "저녁에 알림장을 함께 보고 아이가 직접 넣게 해 주세요. 부모님은 확인만! 필통 속은 연필 3~4자루, 지우개 하나로 단순하게요.",
  },
  {
    id: "lunch",
    title: "급식 먹기",
    emoji: "🍱",
    place: "급식실",
    intro: "학교에서는 친구들과 같이 급식을 먹어요. 식판을 들고 가 볼까?",
    calm: "천천히 먹어도 돼. 다 못 먹어도 괜찮아.",
    steps: [
      { say: "줄 맨 뒤 빈자리를 톡 눌러서 줄을 서 봐.", praise: "줄 서기 성공!" },
      { say: "숟가락과 젓가락을 식판에 올려 줘.", praise: "수저 챙기기 끝!" },
      { say: "얼마나 먹고 싶어? 말해도 괜찮아.", praise: "내 마음을 말로 했구나! 정말 멋져." },
      { say: "식판은 두 손으로! 천천히 자리까지 끌어가 봐.", praise: "천천히 와서 하나도 안 쏟았어!" },
      { say: "골고루 한 입씩 냠냠! 반찬을 톡톡 눌러 봐.", praise: "냠냠, 맛있게 먹었다!" },
      { say: "다 먹었으면 정리해 볼까? 숟가락, 젓가락은 수저통에!", praise: "수저 먼저 쏙!" },
      { say: "남은 음식은 남은 음식 통에, 식판은 식판 놓는 곳에!", praise: "정리까지 혼자 다 했네!" },
    ],
    done: "맛있게 먹고, 정리까지 혼자 다 했어!",
    sticker: { emoji: "🍱", name: "냠냠 급식왕" },
    vary: "급식실로 가는 학교도, 교실에서 먹는 학교도 있어요. 개인 수저를 가져오는 학교도 있어요. 정리하는 순서는 급식실 안내판을 보면 돼요.",
    parentTip: "식판 모양 그릇에 한두 번 먹어 보고, '조금만 주세요' 말하기를 연습해 주세요. 젓가락보다 숟가락으로 혼자 다 먹기가 먼저예요. 알레르기는 담임 선생님께 꼭 미리 알려 주세요.",
  },
  {
    id: "handwash",
    title: "화장실·손 씻기",
    emoji: "🧼",
    place: "학교 화장실",
    intro: "쉬는 시간에는 화장실에 먼저 다녀와요. 손도 뽀득뽀득!",
    calm: "수업 중에도 손 들고 말하면 언제든 다녀올 수 있어. 선생님은 하나도 안 혼내.",
    steps: [
      { say: "딩동댕~ 쉬는 시간이야! 화장실 문을 톡 눌러 봐.", praise: "쉬는 시간에 먼저 다녀오기, 최고!" },
      { say: "문고리를 옆으로 밀어서 잠가 봐.", praise: "찰칵! 잘 잠갔어." },
      { say: "볼일을 다 봤으면 물 내리는 버튼을 톡! 그다음 문고리를 반대로 밀어 열고 나와.", praise: "쏴아~ 내리고 찰칵 열고 나왔어!" },
      { say: "물을 묻히고 비누를 꾹 눌러 짜 봐.", praise: "비누 거품 준비!" },
      { say: "손바닥을 문질문질! 거품이 뽀글뽀글 날 때까지.", praise: "손바닥 반짝!" },
      { say: "손등이랑 손가락 사이도 문질문질!", praise: "손가락 사이까지 꼼꼼하게!" },
      { say: "엄지랑 손톱도 콕콕 문질러 봐.", praise: "손톱까지 깨끗!" },
      { say: "물로 헹구고, 수건으로 쓱쓱 닦아 봐.", praise: "뽀득뽀득 깨끗한 손!" },
    ],
    done: "손이 반짝반짝 깨끗해졌다! 혼자서도 척척!",
    sticker: { emoji: "🧼", name: "뽀득 손" },
    vary: "화장실 모양은 학교마다 달라요. 문이 안 열리면 '도와주세요' 크게 말하면 돼요. 수건이 없는 학교도 있으니 손수건을 챙겨요.",
    parentTip: "공공 화장실에서 잠금장치와 물 내리기를 미리 경험시켜 주세요. '선생님, 화장실 다녀와도 돼요?' 역할놀이도 좋아요.",
  },
  {
    id: "crosswalk",
    title: "횡단보도 건너기",
    emoji: "🚦",
    place: "학교 가는 길",
    intro: "학교 가는 길, 횡단보도를 안전하게 건너 볼까?",
    calm: "멈추고, 보고, 손 들고, 걷기! 네 가지만 기억하면 돼.",
    steps: [
      { say: "노란 발자국 앞에서 멈춰! 멈춰 버튼을 톡.", praise: "노란 발자국 위에 딱 멈췄어!" },
      { say: "신호등을 봐. 지금은 무슨 색이야?", praise: "신호등을 잘 봤어!" },
      { say: "초록불이야! 그래도 왼쪽을 한 번 봐. 고개를 왼쪽으로 밀어 봐.", praise: "왼쪽 차가 멈췄어!" },
      { say: "오른쪽도 봐. 고개를 오른쪽으로 밀어 봐.", praise: "오른쪽 차도 멈췄어!" },
      { say: "손을 위로 쭉 들어 봐. 운전하는 분이 나를 잘 볼 수 있게!", praise: "손을 번쩍! 잘 보여." },
      { say: "걷기 버튼을 꾹 누르고 있으면 천천히 건너가.", praise: "뛰지 않고 걸어서 건넜어!" },
    ],
    done: "안전하게 건넜네. 스스로 지키는 멋진 1학년!",
    sticker: { emoji: "🚦", name: "안전 지킴이" },
    vary: "초록불이 깜빡깜빡하면 새로 건너지 말고 다음 초록불을 기다려요.",
    parentTip: "입학 전에 실제 등굣길을 2~3번 함께 걸으며 횡단보도마다 '멈추고·보고·손 들고·걷기'를 아이가 말로 하게 해 주세요.",
  },
  {
    id: "locker",
    title: "사물함 정리",
    emoji: "🗄️",
    place: "교실",
    intro: "내 사물함과 책상 서랍을 정리해 볼까?",
    calm: "책도 서서 쉬고 싶대. 차근차근 하나씩 하면 돼.",
    steps: [
      { say: "뒤죽박죽 서랍을 톡 눌러서 꺼내 봐.", praise: "다 꺼냈어!" },
      { say: "누워 있는 책을 톡톡 눌러 세워 줘.", praise: "책들이 일어섰어!" },
      { say: "큰 책은 큰 자리, 작은 책은 작은 자리에 넣어 봐.", praise: "크기대로 착착!" },
      { say: "필통은 서랍 앞쪽 필통 자리에!", praise: "필통 자리를 찾았어!" },
      { say: "구겨진 종이는 쓰레기통에 쏙!", praise: "서랍이 깨끗해졌어!" },
    ],
    done: "필요한 걸 금방 찾을 수 있겠다. 정리 솜씨 최고!",
    sticker: { emoji: "🗄️", name: "정리 요정" },
    parentTip: "집에 아이 전용 책 칸을 만들어 '제목 보이게 세우기' 습관을 들여 주세요. 오른쪽·왼쪽이 헷갈리면 '분홍 칸', '파란 칸'처럼 색으로 알려 주면 쉬워요(왼손잡이 아이도 헷갈리지 않아요).",
  },
  {
    id: "raisehand",
    title: "손 들고 말하기",
    emoji: "🙋",
    place: "교실",
    intro: "모를 때, 아플 때, 화장실이 급할 때! 선생님께 말해 볼까?",
    calm: "모르는 걸 물어보는 건 정말 멋진 거야. 선생님은 도와주려고 여기 있어.",
    steps: [
      { say: "선생님 말이 너무 빨라서 못 들었어. 손을 위로 쭉 밀어 올려 봐.", praise: "손을 귀 옆으로 쭉! 멋져." },
      { say: "선생님이 이름을 불렀어. 뭐라고 말할까?", praise: "다시 알려 달라고 말했구나!" },
      { say: "수업 중인데 화장실이 급해. 손을 쭉 들어 봐.", praise: "참지 않고 손을 들었어!" },
      { say: "뭐라고 말하면 될까?", praise: "용감하게 말했어!" },
      { say: "친구가 내 지우개를 말없이 가져갔어. 먼저 친구에게 뭐라고 할까?", praise: "또박또박 내 마음을 말했어!" },
    ],
    done: "도와 달라고 말했구나. 그게 바로 1학년의 힘이야!",
    sticker: { emoji: "🙋", name: "말하기 용사" },
    parentTip: "식탁에서 '손 들고 이름 불리면 말하기' 놀이를 해 보세요. 아이가 '모르겠어'라고 말하면 크게 칭찬해 주세요.",
  },
];

/** 손바닥 나무 잎 차례(둘째 주 이야기에서 만나는 순서). 우유팩·손 씻기는 전부터 있던 놀이 */
export const TREE_IDS: readonly LifeId[] = [
  "milk", "chopstick", "tube", "yobottle", "yocup", "kiwi", "apple", "veggie", "spicy", "wipe", "urinal", "handwash", "tray", "spill",
  "hurt", "pencilcase", "sharpen", "grip", "trace", "draw", "scissors",
];
export const HAND_GAMES: LifeGame[] = [...EAT_GAMES, ...BODY_GAMES];
export const LIFE_BY_ID = new Map<LifeId, LifeGame>([...LIFE_GAMES, ...HAND_GAMES, ...SAY_GAMES, ...HEAR_GAMES].map((g) => [g.id, g]));

export function isLifeId(x: string): x is LifeId {
  return LIFE_BY_ID.has(x as LifeId);
}
