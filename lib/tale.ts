/**
 * 2부 「배고픈 호떡이와 열두 그릇 떡국」(docs/WORLD-V2.md 3장).
 * 가족이 보내 준 아이의 손그림책에서 출발한 이야기: 허락 구하기 → 사과 → 용서 → 아플 때 말하기 → 나누기 → 고마움 쓰기.
 *
 * 한 장 = 퀘스트 단계 여러 개(동물의 숲처럼 마을을 돌아다니며 하는 RPG 퀘스트):
 * - talk  : 마을에서 이웃에게 가서 이야기 듣기(머리 위 ! 표시)
 * - fetch : 마을 곳곳에 반짝이는 것 모으기(단서·잃어버린 물건)
 * - deliver: 이웃 여러 명에게 차례로 갖다주기(배달, 받을 이웃마다 느낌표)
 * - scene : 이야기 화면(대화·놀이·고르기 조각을 차례로)
 * 실패·시간 제한 없음. 고르기에서 다른 걸 골라도 다정한 설명 뒤 "다시 골라 볼까?".
 * 1부를 다 했거나 새해(1월)가 되면 열린다. 날짜로 잠그는 건 이것뿐이고, 열린 뒤엔 언제든 이어서·다시 할 수 있다.
 */
import type { CastId, VillageId } from "./cast";
import { at, DREAM, off, type Vec2 } from "./village";

export type TaleLine = { who: CastId | "pet"; text: string };
/** 장면에만 나오는 손님(마을에는 없다): 몽글이 = 입학 전날 밤의 걱정 구름 */
export type TaleGuest = "mongle";
export type SceneWho = CastId | "pet" | TaleGuest;
export const isGuest = (w: SceneWho): w is TaleGuest => w === "mongle";

export type TaleOption = { emoji: string; label: string; ok: boolean; reply: string };

/** 이야기 무대 배경 */
export type Stage = "village" | "snow" | "home" | "night" | "dream" | "train" | "school" | "classroom";

export type TaleBeat =
  /** calm: 몽글이가 얼마나 마음이 놓였는지(0 회색 먹구름 → 3 하얀 솜구름) · stage: 여기서부터 바뀌는 배경 */
  | { kind: "line"; who: SceneWho; text: string; calm?: number; stage?: Stage }
  /** content/minigames.json 의 id(area "life": 퀘스트 판에는 안 섞인다) */
  | { kind: "mini"; id: string }
  /** 고르기(3개까지). ok가 아닌 걸 고르면 reply를 들려주고 다시 고른다 */
  | { kind: "choose"; who: SceneWho; prompt: string; options: TaleOption[]; calm?: number; stage?: Stage };

export type TaleItemModel = "tuft" | "bowl" | "herb" | "rice" | "crayon" | "yarn" | "kit" | "letter" | "star";

export type TaleStep =
  | { kind: "talk"; npc: VillageId; hint: string; lines: TaleLine[] }
  | {
      kind: "fetch";
      hint: string;
      item: { emoji: string; name: string; model: TaleItemModel };
      spots: Vec2[];
      /** 하나씩 찾을 때마다(차례대로). perSpot이면 그 자리 물건의 말 */
      found: string[];
      perSpot?: boolean;
      /** 다 모았을 때 */
      done: TaleLine[];
    }
  | {
      kind: "deliver";
      hint: string;
      item: { emoji: string; name: string };
      npcs: VillageId[];
      /** 받은 이웃이 하는 말(npcs와 같은 차례) */
      thanks: string[];
      done: TaleLine[];
    }
  | { kind: "scene"; hint: string; beats: TaleBeat[] };

/** 모으기·배달 단계에서 채워야 할 개수 */
export function stepTotal(s: TaleStep): number {
  return s.kind === "fetch" ? s.spots.length : s.kind === "deliver" ? s.npcs.length : 0;
}

export const PART_TITLE: Record<TaleChapter["part"], string> = { 2: "배고픈 호떡이와 열두 그릇 떡국", 3: "빨간 실과 별빛 기차" };
/** "2부 3장" */
export const chapterLabel = (c: Pick<TaleChapter, "part" | "no">) => `${c.part}부 ${c.no}장`;

/** 단계 아이콘(안내 줄·알림) */
export function stepIcon(s: TaleStep): string {
  return s.kind === "talk" ? "💬" : s.kind === "fetch" || s.kind === "deliver" ? s.item.emoji : "🎬";
}

export type TaleChapter = {
  id: string;
  /** 몇 부인지(2부 호떡이 · 3부 빨간 실) */
  part: 2 | 3;
  no: number;
  title: string;
  emoji: string;
  steps: TaleStep[];
  /** 장면의 처음 배경(대사에서 stage로 바꿀 수 있다) */
  stage: Stage;
  stamp: { icon: string; label: string };
  /** 끝나면 마을에 생기는 것(한 줄) */
  change: string;
  /** 보호자에게(수첩·리포트) */
  parentTip: string;
};

export const TALE: TaleChapter[] = [
  {
    id: "t1",
    part: 2,
    no: 1,
    title: "눈 위의 커다란 발자국",
    emoji: "🐾",
    stage: "snow",
    steps: [
      {
        kind: "talk",
        npc: "kkokkal",
        hint: "꼬깔이가 부르고 있어! 광장 트리로 가 보자",
        lines: [
          { who: "kkokkal", text: "포항항! 큰일 났어, 큰일!" },
          { who: "kkokkal", text: "밤사이 눈 위에 엄청 커다란 발자국이 생겼어. 내 얼굴보다 더 커!" },
          { who: "pet", text: "정말? 누구 발자국일까?" },
          { who: "kkokkal", text: "발자국 옆에 뭔가 떨어져 있었어. 우리 탐정처럼 단서를 찾아보자!" },
        ],
      },
      {
        kind: "fetch",
        hint: "발자국을 따라가며 반짝이는 단서 3개 찾기",
        item: { emoji: "🧡", name: "털 뭉치", model: "tuft" },
        spots: [
          at(-9.2, -1.9),
          at(-11.9, -1.9),
          at(-15.9, -2.0),
        ],
        found: ["주황색 털 뭉치를 찾았어! 보들보들해.", "또 찾았다! 이번엔 까만 줄무늬가 섞였어.", "마지막 단서! 털에서 고소한 떡 냄새가 나."],
        done: [
          { who: "pet", text: "단서를 다 모았어! 주황색에 까만 줄무늬…" },
          { who: "kkokkal", text: "발자국은 눈꽃 언덕 오두막 쪽으로 이어져 있어. 같이 가 보자!" },
        ],
      },
      {
        kind: "scene",
        hint: "발자국 끝, 오두막 앞에서 무슨 일이 생길까?",
        beats: [
          { kind: "line", who: "ttaeng", text: "땡! 단서를 모아 보니 발자국 주인이 보일 것 같아." },
          { kind: "mini", id: "mg-tale-paw" },
          { kind: "line", who: "kkokkal", text: "호랑이 발자국이라니! 깜짝이야. 그래도 우리 같이 가면 안 무서워." },
          { kind: "line", who: "ttaeng", text: "낯선 길은 꼭 친구랑 같이! 그런데 만약 길을 잃으면 어떻게 할까?" },
          {
            kind: "choose",
            who: "ttaeng",
            prompt: "길을 잃어버렸어. 어떻게 하면 좋을까?",
            options: [
              { emoji: "🏃", label: "혼자 막 뛰어다니며 찾기", ok: false, reply: "막 뛰어다니면 더 멀어질 수 있어. 찾으러 온 사람도 헷갈려. 다시 골라 볼까?" },
              { emoji: "🧍", label: "그 자리에 멈춰서 '도와주세요' 말하기", ok: true, reply: "맞아! 멈춰 서서 가까운 어른에게 '도와주세요' 하면 금방 찾을 수 있어." },
              { emoji: "🙈", label: "아무도 모르게 꼭꼭 숨기", ok: false, reply: "숨으면 아무도 나를 찾을 수 없어. 다시 골라 볼까?" },
            ],
          },
          { kind: "line", who: "pet", text: "(새끼손가락을 쭉! 약속하는 몸짓)" },
          { kind: "mini", id: "mg-tale-trail" },
          { kind: "line", who: "bangah", text: "어이구, 손님들이구나. 나는 방아 할머니란다. 설날에 이웃들이랑 먹으려고 떡국을 끓이고 있지." },
          { kind: "line", who: "bangah", text: "그런데 요 며칠 밤마다 부엌에서 쿵쿵 소리가 나지 뭐냐. 누가 왔다 가는 것 같아." },
          { kind: "line", who: "hotteok", text: "(눈더미 뒤에서) 꼬르르륵… 배고파앙…" },
          { kind: "line", who: "kkokkal", text: "누, 누구야? 눈더미 뒤에서 줄무늬 꼬리가 살랑살랑!" },
          { kind: "line", who: "ttaeng", text: "오늘은 여기까지 해도 좋아. 다음엔 방아 할머니를 도와 드리자!" },
        ],
      },
    ],
    stamp: { icon: "🐾", label: "발자국 도장" },
    change: "눈꽃 언덕 오두막에 방아 할머니가 계셔. 눈더미 뒤에 누가 숨어 있을까?",
    parentTip: "낯선 곳에서는 어른·친구와 같이 다니기, 길을 잃으면 그 자리에 멈춰 '도와주세요'라고 말하기를 함께 연습해 보세요. 하굣길 약속 장소를 정해 두면 더 든든해요.",
  },
  {
    id: "t2",
    part: 2,
    no: 2,
    title: "열두 개의 빈 그릇",
    emoji: "🥣",
    stage: "home",
    steps: [
      {
        kind: "talk",
        npc: "bangah",
        hint: "방아 할머니에게 걱정이 생겼대. 오두막으로 가 보자",
        lines: [
          { who: "bangah", text: "어서 오렴. 할머니한테 걱정이 하나 생겼단다." },
          { who: "bangah", text: "설날에 이웃들이랑 떡국을 나눠 먹으려고 그릇 열두 개를 꺼내 놨는데…" },
          { who: "bangah", text: "밤새 떡이 다 사라지고, 그릇 네 개는 데굴데굴 어디론가 굴러갔지 뭐냐." },
          { who: "pet", text: "걱정 마세요! 제가 찾아올게요." },
          { who: "bangah", text: "고맙구나. 그릇에는 빨간 꽃무늬가 그려져 있단다." },
        ],
      },
      {
        kind: "fetch",
        hint: "마을 곳곳에 굴러간 꽃무늬 그릇 4개 찾기",
        item: { emoji: "🥣", name: "꽃무늬 그릇", model: "bowl" },
        spots: [
          at(-12.2, 5.6),
          at(6.6, 3.2),
          at(10.4, -11.6),
          at(-8.0, -14.4),
        ],
        found: ["꽃무늬 그릇 찾았다! 깨지지 않았어.", "여기도 있다! 눈 속에 폭 파묻혀 있었네.", "찾았다! 그릇 안에 떡 부스러기가 묻어 있어.", "마지막 그릇! 옆에 커다란 발자국이 찍혀 있어."],
        done: [
          { who: "pet", text: "그릇을 다 찾았어! 할머니께 갖다 드리자." },
          { who: "ttaeng", text: "땡! 그릇에 묻은 떡 부스러기… 누가 먹었는지 알 것 같지 않아?" },
        ],
      },
      {
        kind: "scene",
        hint: "그릇을 들고 오두막으로! 무슨 일이 생길까?",
        beats: [
          { kind: "line", who: "bangah", text: "어이구, 다 찾아왔구나! 고마워라." },
          { kind: "mini", id: "mg-tale-bowls" },
          { kind: "line", who: "bangah", text: "열두 개 딱 맞구나! 그런데 떡이 없으니 떡국을 못 끓이겠네…" },
          { kind: "line", who: "hotteok", text: "(눈더미 뒤에서 살금살금) 꼬르르륵…" },
          { kind: "line", who: "kkokkal", text: "누구야? 나와 봐. 우리 안 무서워!" },
          { kind: "line", who: "hotteok", text: "(고개를 쏙 내밀며) 나… 호떡이야. 배가 너무 고파서… 떡을 먹어 버렸어." },
          { kind: "line", who: "hotteok", text: "맛있는 냄새가 나서 그만… 아무한테도 안 물어보고…" },
          {
            kind: "choose",
            who: "ttaeng",
            prompt: "호떡이는 배가 고팠대. 이럴 땐 어떻게 하면 좋았을까?",
            options: [
              { emoji: "🤫", label: "아무도 모르게 몰래 먹기", ok: false, reply: "몰래 먹으면 할머니가 깜짝 놀라고 속상해. 다시 생각해 볼까?" },
              { emoji: "😠", label: "떼쓰며 소리 지르기", ok: false, reply: "소리를 지르면 내 마음이 잘 전해지지 않아. 다시 골라 볼까?" },
              { emoji: "🙋", label: "'먹어도 돼요?' 하고 먼저 물어보기", ok: true, reply: "맞아! 먹고 싶을 땐 먼저 물어보는 거야. 그러면 모두 기분이 좋아." },
            ],
          },
          { kind: "line", who: "hotteok", text: "물어보면… 되는 거였어? 나는 몰랐어." },
          { kind: "line", who: "bangah", text: "그럼, 물어보면 할머니가 기꺼이 나눠 주지. 다음엔 꼭 물어보렴." },
          { kind: "mini", id: "mg-tale-ask" },
          { kind: "line", who: "hotteok", text: "어흥… 아니, 고맙습니다! 나 이제 꼭 먼저 물어볼게." },
          { kind: "line", who: "ttaeng", text: "땡! 호떡이가 눈더미에서 나왔어. 마을에서 호떡이에게 인사해 줄래?" },
        ],
      },
      {
        kind: "talk",
        npc: "hotteok",
        hint: "새 친구 호떡이에게 마을에서 인사하기",
        lines: [
          { who: "pet", text: "호떡아, 안녕! 우리 마을에 온 걸 환영해!" },
          { who: "hotteok", text: "히잉, 반겨 줘서 고마워. 나 사실 친구가 하나도 없었어." },
          { who: "hotteok", text: "그런데… 할머니 떡을 먹은 게 자꾸 마음에 걸려. 어떻게 하면 좋을까?" },
          { who: "kkokkal", text: "포항항! 그건 다음 이야기에서 같이 생각해 보자!" },
        ],
      },
    ],
    stamp: { icon: "🥣", label: "그릇 도장" },
    change: "호떡이가 눈꽃 언덕에 나와 살게 됐어! 마을에서 톡 하면 인사해 줘.",
    parentTip: "먹고 싶거나 빌리고 싶을 때 '해도 돼요?'라고 먼저 묻고, 대답을 기다린 뒤 '고맙습니다'라고 말하는 순서를 역할놀이로 연습해 보세요. 학교에서 친구 물건을 빌릴 때도 똑같이 쓸 수 있어요.",
  },
  {
    id: "t3",
    part: 2,
    no: 3,
    title: "미안해, 그리고 괜찮아",
    emoji: "🤝",
    stage: "home",
    steps: [
      {
        kind: "talk",
        npc: "hotteok",
        hint: "호떡이가 고민이 있대. 눈꽃 언덕으로 가 보자",
        lines: [
          { who: "hotteok", text: "있잖아… 할머니께 미안하다고 말하고 싶어." },
          { who: "hotteok", text: "그런데 생각만 해도 가슴이 콩닥콩닥, 말이 안 나와." },
          { who: "kkokkal", text: "포항항! 그럼 먼저 내가 먹은 떡을 다시 만들어 드리자. 망가뜨린 건 고쳐 주는 거래!" },
          { who: "ttaeng", text: "땡! 떡을 만들려면 쌀이 필요해. 마을 곳곳에 쌀자루가 있을 거야." },
        ],
      },
      {
        kind: "fetch",
        hint: "떡을 만들 쌀자루 3개 모으기",
        item: { emoji: "🌾", name: "쌀자루", model: "rice" },
        spots: [
          at(13.2, 9.4),
          at(7.6, 22.4),
          at(-10.6, 12.2),
        ],
        found: ["쌀자루 하나! 무거워서 영차영차.", "또 찾았다! 고소한 쌀 냄새가 나.", "마지막 쌀자루! 이제 떡을 만들 수 있어."],
        done: [
          { who: "pet", text: "쌀자루를 다 모았어! 호떡아, 오두막으로 가자." },
          { who: "hotteok", text: "고마워… 이제 용기를 내 볼게. 같이 있어 줄 거지?" },
        ],
      },
      {
        kind: "scene",
        hint: "쌀자루를 들고 오두막으로! 호떡이의 용기를 응원해 줘",
        beats: [
          { kind: "line", who: "hotteok", text: "(쌀자루를 꼭 안고) 할, 할머니…" },
          { kind: "line", who: "ttaeng", text: "땡! 미안할 때는 어떻게 말하면 마음이 잘 전해질까?" },
          {
            kind: "choose",
            who: "ttaeng",
            prompt: "호떡이가 할머니께 뭐라고 말하면 좋을까?",
            options: [
              { emoji: "🙇", label: "눈을 보고 '떡을 먹어서 미안해요' 말하기", ok: true, reply: "맞아! 무엇이 미안한지 또박또박 말하면 마음이 잘 전해져." },
              { emoji: "🙄", label: "'내가 뭘?' 하고 모르는 척하기", ok: false, reply: "모르는 척하면 할머니 마음이 더 속상해. 다시 골라 볼까?" },
              { emoji: "🏃", label: "아무 말 없이 도망가기", ok: false, reply: "도망가면 미안한 마음을 전할 수 없어. 다시 골라 볼까?" },
            ],
          },
          { kind: "mini", id: "mg-tale-sorry" },
          { kind: "line", who: "hotteok", text: "할머니, 몰래 떡을 먹어서 미안해요. 다음엔 꼭 먼저 물어볼게요." },
          { kind: "line", who: "bangah", text: "(빙그레) 용기 내서 말해 줘서 고맙구나. 괜찮다, 괜찮아." },
          { kind: "line", who: "bangah", text: "자, 그럼 우리 다 같이 떡을 찧어 볼까? 쿵덕, 쿵덕!" },
          { kind: "mini", id: "mg-tale-pound" },
          { kind: "line", who: "kkokkal", text: "(떡메를 휘두르다 호떡이 꼬리를 콩!) 앗! 호떡아, 미안해! 꼬리 아프지?" },
          {
            kind: "choose",
            who: "ttaeng",
            prompt: "친구가 '미안해' 하고 사과하면 뭐라고 하면 좋을까?",
            options: [
              { emoji: "😤", label: "'흥! 이제 너랑 안 놀아'", ok: false, reply: "친구가 용기 내서 사과했는데 그러면 둘 다 슬퍼져. 다시 골라 볼까?" },
              { emoji: "😊", label: "'괜찮아, 다음엔 조심해 줘'", ok: true, reply: "멋지다! '괜찮아' 한마디면 다시 사이좋게 놀 수 있어." },
              { emoji: "👊", label: "똑같이 콩 때려 주기", ok: false, reply: "똑같이 하면 또 아파져. 다시 골라 볼까?" },
            ],
          },
          { kind: "line", who: "hotteok", text: "괜찮아, 꼬깔아! 다음엔 살살 해 줘. 헤헤." },
          { kind: "line", who: "bangah", text: "떡이 아주 많이 생겼구나. 설날에 이웃들이랑 나눠 먹자꾸나." },
          { kind: "line", who: "ttaeng", text: "땡! 방아 할머니께 인사하고 가자. 할머니가 할 말이 있대!" },
        ],
      },
      {
        kind: "talk",
        npc: "bangah",
        hint: "방아 할머니에게 인사하기",
        lines: [
          { who: "bangah", text: "오늘 정말 고마웠다. 미안하다는 말도, 괜찮다는 말도 참 따뜻했어." },
          { who: "pet", text: "할머니, 떡 찧는 거 재밌었어요!" },
          { who: "bangah", text: "그런데 호떡이가 떡을 너무 많이 집어 먹는 것 같던데… 배탈이 나지 않아야 할 텐데." },
          { who: "hotteok", text: "(배를 쓰다듬으며) 꺼억~ 괜찮아요! …아마도." },
        ],
      },
    ],
    stamp: { icon: "🤝", label: "화해 도장" },
    change: "오두막 절구에서 쿵덕쿵덕 떡 찧는 소리가 나! 호떡이 배는 괜찮을까?",
    parentTip: "사과는 '눈 보기 → 무엇이 미안한지 말하기 → 다음엔 어떻게 할지 약속하기' 순서로, 사과를 받을 때는 '괜찮아, 다음엔 조심해 줘'라고 답하는 연습을 해 보세요. 집에서 어른이 먼저 아이에게 사과하는 모습을 보여 주면 가장 잘 배워요.",
  },
  {
    id: "t4",
    part: 2,
    no: 4,
    title: "배가 아파요",
    emoji: "🩹",
    stage: "classroom",
    steps: [
      {
        kind: "talk",
        npc: "hotteok",
        hint: "호떡이 목소리가 힘이 없대. 눈꽃 언덕으로 가 보자",
        lines: [
          { who: "hotteok", text: "(배를 감싸 안고) 끄응… 배가 콕콕 아파…" },
          { who: "pet", text: "호떡아! 떡을 너무 많이 먹었구나. 어떡하지?" },
          { who: "hotteok", text: "괜찮아… 꾹 참으면 돼… 끄응." },
          { who: "ttaeng", text: "땡! 아플 땐 참지 말고 어른께 말하는 거야. 학교에 계신 보리 선생님께 알리자!" },
        ],
      },
      {
        kind: "talk",
        npc: "bori",
        hint: "학교 앞 보리 선생님께 호떡이가 아프다고 알리기",
        lines: [
          { who: "pet", text: "선생님! 호떡이가 배가 아프대요." },
          { who: "bori", text: "알려 줘서 정말 고마워요. 아픈 걸 말하는 건 아주 용기 있는 일이에요." },
          { who: "bori", text: "선생님이 호떡이를 보건실에 데려갈게요. 학교에는 아플 때 쉬는 보건실이 있거든요." },
          { who: "bori", text: "그동안 배를 따뜻하게 해 줄 차 재료를 찾아 줄래요? 대추, 생강, 꿀이 필요해요." },
        ],
      },
      {
        kind: "fetch",
        hint: "배를 따뜻하게 해 줄 차 재료 3개 찾기",
        item: { emoji: "🍯", name: "차 재료", model: "herb" },
        spots: [
          at(-4.2, -15.6),
          at(9.4, 13.8),
          at(-2.6, 3.4),
        ],
        found: ["빨간 대추를 찾았어! 동글동글 달콤해.", "생강을 찾았어! 냄새가 톡 쏘네.", "꿀단지를 찾았어! 이제 차를 끓일 수 있어."],
        done: [
          { who: "pet", text: "차 재료를 다 모았어! 보건실로 가져가자." },
          { who: "ttaeng", text: "땡! 보건실에서는 조용조용 걸어가는 거 알지?" },
        ],
      },
      {
        kind: "scene",
        hint: "차 재료를 들고 보건실로! 호떡이는 괜찮을까?",
        beats: [
          { kind: "line", who: "bori", text: "어서 와요. 여기가 보건실이에요. 침대도 있고, 아플 때 도와주시는 보건 선생님도 계셔요." },
          { kind: "line", who: "hotteok", text: "(침대에 누워) 끄응… 어디가 아픈지 말해야 하는데…" },
          {
            kind: "choose",
            who: "ttaeng",
            prompt: "호떡이는 배를 감싸 안고 있어. 어디가 아픈 걸까?",
            options: [
              { emoji: "🦷", label: "이가 아파요", ok: false, reply: "호떡이는 이를 잡고 있지 않아. 어디를 감싸 안고 있는지 다시 볼까?" },
              { emoji: "🫃", label: "배가 아파요", ok: true, reply: "맞아! 아픈 곳을 손으로 짚으면서 말하면 더 잘 알 수 있어." },
              { emoji: "🤕", label: "머리가 아파요", ok: false, reply: "호떡이는 머리가 아니라 다른 곳을 잡고 있어. 다시 골라 볼까?" },
            ],
          },
          {
            kind: "choose",
            who: "ttaeng",
            prompt: "보건 선생님께 어떻게 말하면 좋을까?",
            options: [
              { emoji: "🤐", label: "아무 말 없이 꾹 참기", ok: false, reply: "참기만 하면 선생님이 모르셔서 도와주실 수가 없어. 다시 골라 볼까?" },
              { emoji: "😭", label: "울기만 하기", ok: false, reply: "울어도 괜찮아. 그래도 어디가 아픈지 말해 주면 더 빨리 도와주실 수 있어. 다시 골라 볼까?" },
              { emoji: "🗣️", label: "'배가 콕콕 아파요' 하고 말하기", ok: true, reply: "최고야! 어디가, 어떻게 아픈지 말하면 선생님이 딱 맞게 도와주셔." },
            ],
          },
          { kind: "line", who: "hotteok", text: "선생님… 배가 콕콕 아파요. 떡을 너무 빨리, 많이 먹었어요." },
          { kind: "line", who: "bori", text: "보건 선생님께서 배를 따뜻하게 하고 푹 쉬면 낫는대요. 차 재료를 가져와 줘서 고마워요!" },
          { kind: "mini", id: "mg-tale-nurse" },
          { kind: "line", who: "bangah", text: "(따끈한 차를 들고) 대추랑 생강이랑 꿀을 넣고 끓였단다. 호호 불어서 천천히 마시렴." },
          { kind: "line", who: "hotteok", text: "(후루룩) 아… 배가 따뜻해. 이제 안 아파!" },
          { kind: "line", who: "bori", text: "다음부터는 천천히, 꼭꼭 씹어 먹기로 해요. 우리 같이 연습해 볼까요?" },
          { kind: "mini", id: "mg-tale-chew" },
          { kind: "line", who: "hotteok", text: "꼭꼭 열 번! 이제 배탈 안 날 거야. 다들 고마워!" },
          { kind: "line", who: "ttaeng", text: "땡! 곧 설날이야. 방아 할머니가 큰 계획이 있대!" },
        ],
      },
    ],
    stamp: { icon: "🩹", label: "용기 도장" },
    change: "호떡이 배가 다 나았어! 이제 천천히 꼭꼭 씹어 먹는대. 곧 설날이야!",
    parentTip: "아플 때 '어디가, 어떻게 아파요'를 손으로 짚으며 말하는 연습을 해 보세요. 학교에는 보건실과 보건 선생님이 있고, 아프면 담임 선생님께 먼저 말하면 된다는 걸 알려 주면 안심해요.",
  },
  {
    id: "t5",
    part: 2,
    no: 5,
    title: "설날 떡국 나누기",
    emoji: "🍲",
    stage: "home",
    steps: [
      {
        kind: "talk",
        npc: "bangah",
        hint: "방아 할머니에게 큰 계획이 있대. 오두막으로 가 보자",
        lines: [
          { who: "bangah", text: "곧 설날이구나! 설날 아침엔 떡국을 끓여서 이웃들과 나눠 먹는단다." },
          { who: "bangah", text: "떡국 한 그릇을 먹으면 한 살 더 먹는다고들 하지. 호호." },
          { who: "hotteok", text: "그럼 나도 한 살 형님이 되는 거야? 어흥!" },
          { who: "bangah", text: "우리 같이 떡국을 끓여 볼까? 오두막으로 들어오렴." },
        ],
      },
      {
        kind: "scene",
        hint: "방아 할머니와 떡국 끓이기",
        beats: [
          { kind: "line", who: "bangah", text: "먼저 냄비에 맛있는 국물을 끓이고, 떡을 넣고, 고명을 올리는 거란다." },
          { kind: "mini", id: "mg-tale-tteokguk" },
          { kind: "line", who: "hotteok", text: "(코를 킁킁) 냄새 좋다! 할머니, 한 그릇 먹어도 돼요?" },
          { kind: "line", who: "bangah", text: "먼저 물어봐 줘서 고맙구나! 배달 다녀와서 다 같이 먹자꾸나." },
          { kind: "mini", id: "mg-tale-share" },
          { kind: "line", who: "ttaeng", text: "땡! 이제 떡국 배달 출발! 고마운 이웃들께 한 그릇씩 갖다 드리자." },
        ],
      },
      {
        kind: "deliver",
        hint: "고마운 이웃 4명에게 떡국 배달하기",
        item: { emoji: "🍲", name: "떡국" },
        npcs: ["tori", "nuri", "nabi", "kkokkal"],
        thanks: [
          "할머니 떡국이다! 우리 할머니 떡국이 세상에서 제일 맛있어. 고마워!",
          "허허, 따끈하구나. 학교 앞을 지키느라 꽁꽁 언 손이 사르르 녹는다.",
          "급식실에서 매일 밥을 짓는데, 받는 건 오랜만이네! 잘 먹을게.",
          "포항항! 떡국이다! 나도 이제 한 살 더 먹는 거야? 1학년이 되는 거야!",
        ],
        done: [
          { who: "pet", text: "배달 끝! 모두 웃으면서 받아 주셨어." },
          { who: "ttaeng", text: "땡! 오두막으로 돌아가자. 설날 인사를 배울 시간이야." },
        ],
      },
      {
        kind: "scene",
        hint: "오두막에서 설날 인사, 세배하기",
        beats: [
          { kind: "line", who: "bangah", text: "다들 고생했구나. 자, 이제 설날 인사, 세배를 해 볼까?" },
          { kind: "mini", id: "mg-tale-sebae" },
          {
            kind: "choose",
            who: "ttaeng",
            prompt: "세배를 하고 나서 뭐라고 인사할까?",
            options: [
              { emoji: "🙇", label: "'새해 복 많이 받으세요!'", ok: true, reply: "맞아! 좋은 일이 가득하길 바라는 마음을 담은 인사야." },
              { emoji: "💰", label: "'세뱃돈 주세요!'", ok: false, reply: "세뱃돈보다 마음을 담은 인사가 먼저야. 다시 골라 볼까?" },
              { emoji: "😶", label: "아무 말 없이 일어나기", ok: false, reply: "인사말을 하면 할머니가 더 기뻐하셔. 다시 골라 볼까?" },
            ],
          },
          { kind: "line", who: "bangah", text: "새해 복 많이 받거라. 올해 1학년이 되는 우리 아기들, 씩씩하게 학교 다니렴." },
          { kind: "line", who: "hotteok", text: "(자기 떡국에서 떡을 덜어 주며) 이거… 내 떡 나눠 줄게! 나눠 먹으니까 더 맛있다!" },
          { kind: "line", who: "kkokkal", text: "포항항! 처음엔 몰래 먹던 호떡이가 이제는 먼저 나눠 줘!" },
          { kind: "line", who: "bangah", text: "(복주머니를 하나씩 건네며) 이건 복주머니란다. 좋은 일이 가득 들어 있지." },
          { kind: "line", who: "ttaeng", text: "땡! 고마운 사람들에게 마음을 전하고 싶지 않아? 다음엔 고마워 편지를 써 보자!" },
        ],
      },
    ],
    stamp: { icon: "🤲", label: "나눔 도장" },
    change: "오두막 처마에 복주머니가 주렁주렁! 떡국 덕분에 이웃들 마음이 따뜻해졌대.",
    parentTip: "세배는 '두 손 모으기 → 천천히 절하기 → 새해 복 많이 받으세요' 순서로 연습해 보세요. 먹을 것을 먼저 나눠 주는 경험을 하면, 학교에서 친구와 나눠 쓰는 마음도 자연스럽게 자라요.",
  },
  {
    id: "t6",
    part: 2,
    no: 6,
    title: "고마워 편지",
    emoji: "💌",
    stage: "home",
    steps: [
      {
        kind: "talk",
        npc: "hotteok",
        hint: "호떡이가 할 말이 있대. 오두막 옆으로 가 보자",
        lines: [
          { who: "hotteok", text: "있잖아… 할머니는 나한테 떡국도 주고, 차도 끓여 주고, 미안하다고 했을 때 안아 주셨어." },
          { who: "hotteok", text: "나도 할머니께 고맙다고 말하고 싶어. 근데 말로 하려니까 부끄러워…" },
          { who: "pet", text: "그럼 편지를 쓰자! 편지는 마음을 꼭꼭 담아서 전할 수 있어." },
          { who: "hotteok", text: "좋아! 그런데 크레파스가 없어. 마을에 떨어진 크레파스를 같이 찾아 줄래?" },
        ],
      },
      {
        kind: "fetch",
        hint: "마을에 떨어진 크레파스 3개 찾기",
        item: { emoji: "🖍️", name: "크레파스", model: "crayon" },
        spots: [
          at(6.6, 3.2),
          at(7.6, 22.4),
          at(-4.2, -15.6),
        ],
        found: ["빨간 크레파스 찾았다! 하트 그리기 딱 좋아.", "노란 크레파스다! 해님을 그려야지.", "파란 크레파스까지! 이제 편지를 쓸 수 있어."],
        done: [
          { who: "hotteok", text: "크레파스 다 모았다! 어흥, 고마워!" },
          { who: "ttaeng", text: "땡! 몰래 편지를 써야 하니까, 할머니 몰래 이야기 속으로 들어가자." },
        ],
      },
      {
        kind: "scene",
        hint: "호떡이와 고마워 편지 쓰기",
        beats: [
          { kind: "line", who: "hotteok", text: "(크레파스를 꼭 쥐고) 그런데… 나 글씨 잘 못 쓰는데." },
          { kind: "line", who: "ttaeng", text: "괜찮아! 삐뚤빼뚤해도 마음이 담기면 최고의 편지야. 같이 천천히 따라 써 보자." },
          { kind: "mini", id: "mg-tale-write" },
          { kind: "line", who: "hotteok", text: "우와, 내가 '고마워'를 썼어! 글씨가 춤추는 것 같아. 헤헤." },
          {
            kind: "choose",
            who: "ttaeng",
            prompt: "편지 끝에는 무엇을 쓰면 좋을까?",
            options: [
              { emoji: "✍️", label: "보내는 사람 '호떡이가'", ok: true, reply: "맞아! 누가 보냈는지 알면 할머니가 더 기뻐하셔." },
              { emoji: "🍡", label: "'떡 더 주세요'", ok: false, reply: "고마운 마음을 먼저 담아 볼까? 다시 골라 볼까?" },
              { emoji: "⬜", label: "아무것도 안 쓰기", ok: false, reply: "누가 쓴 편지인지 궁금하실 거야. 다시 골라 볼까?" },
            ],
          },
          { kind: "line", who: "kkokkal", text: "포항항! 빈 곳엔 그림도 그리자! 빨간 하트, 노란 해님, 파란 떡국 그릇!" },
          { kind: "mini", id: "mg-tale-hearts" },
          { kind: "line", who: "pet", text: "편지를 전할 땐 어떻게 하면 좋을까? 연습해 보자!" },
          { kind: "mini", id: "mg-tale-give" },
          { kind: "line", who: "ttaeng", text: "땡! 편지 완성! 이제 오두막의 방아 할머니께 전해 드리러 가자." },
        ],
      },
      {
        kind: "talk",
        npc: "bangah",
        hint: "방아 할머니께 편지 전해 드리기",
        lines: [
          { who: "hotteok", text: "할머니… 이거요. (편지를 두 손으로 내밀며) 고맙습니다!" },
          { who: "bangah", text: "어머나, 편지구나! '할머니 고마워. 호떡이가'… 우리 호떡이가 글씨를 다 썼네." },
          { who: "bangah", text: "살면서 받은 선물 중에 제일 귀한 선물이야. 액자에 넣어 오두막 벽에 걸어 두마." },
          { who: "hotteok", text: "봄이 와도, 여름이 와도, 가을이 와도 또 놀러 올게요! 어흥!" },
          { who: "bangah", text: "참, 너희에게 줄 선물이 있단다. 호떡이랑 몰래 숲속에 놀이터를 만들고 있었거든." },
          { who: "kkokkal", text: "포항항! 놀이터? 나도 나도! 다 같이 파티하자!" },
          { who: "ttaeng", text: "땡! 숲속 놀이터가 곧 문을 연대. 무엇이 기다리고 있을까?" },
        ],
      },
    ],
    stamp: { icon: "💌", label: "고마워 도장" },
    change: "오두막 벽에 호떡이의 편지 액자가 걸렸어! 숲 쪽에서 뚝딱뚝딱 소리가 들려.",
    parentTip: "고마운 일이 있을 때 '고마워'를 말이나 그림 편지로 표현해 보게 해 주세요. 글씨가 삐뚤어도 괜찮아요. 마음을 전해 본 경험이 먼저예요. 받은 편지를 눈에 보이는 곳에 붙여 두면 아이가 뿌듯해해요.",
  },
  {
    id: "t7",
    part: 3,
    no: 1,
    title: "꿈 숲의 빨간 실",
    emoji: "🧶",
    stage: "dream",
    steps: [
      {
        kind: "talk",
        npc: "kkokkal",
        hint: "꿈 숲 섬의 꼬깔이가 뭔가를 발견했대!",
        lines: [
          { who: "kkokkal", text: "포항항! 큰일 났어. 아니, 신나는 일이야! 나무집 꼭대기에서 반짝이는 빨간 실을 봤어!" },
          { who: "kkokkal", text: "실이 하늘로, 구름 위로 쭉 이어져 있어. 그런데 실이 엉켜서 매듭이 떨어져 버렸대." },
          { who: "ttaeng", text: "땡! 꿈 숲 섬 곳곳에 빨간 실 매듭이 있을 거야. 같이 찾아볼까?" },
        ],
      },
      {
        kind: "fetch",
        hint: "꿈 숲 섬에서 빨간 실 매듭 3개 찾기",
        item: { emoji: "🧶", name: "실 매듭", model: "yarn" },
        spots: [
          off(DREAM.pos, 0.6, -4.7),
          off(DREAM.pos, 4.6, -0.1),
          off(DREAM.pos, -1.4, 2.1),
        ],
        found: ["빨간 실 매듭 하나 찾았다! 손에 쥐니까 따뜻해.", "또 하나! 살살 풀었더니 반짝 빛났어.", "마지막 매듭까지! 실이 하늘 쪽으로 쭉 당겨져!"],
        done: [
          { who: "pet", text: "매듭을 다 풀었더니 실이 하늘까지 반짝 이어졌어!" },
          { who: "ttaeng", text: "땡! 실 끝에 무엇이 있는지 이야기 속에서 알아보자." },
        ],
      },
      {
        kind: "scene",
        hint: "빨간 실의 비밀 알아보기",
        beats: [
          { kind: "line", who: "ttaeng", text: "이 빨간 실은 '기다림의 실'이야. 좋아하는 친구와 마음이 이어질 때마다 실이 길어져." },
          { kind: "line", who: "kkokkal", text: "그럼 우리가 만난 포포, 호떡이, 방아 할머니… 다 이 실로 이어진 거야?" },
          { kind: "line", who: "ttaeng", text: "맞아! 그리고 실 끝은 하늘 위 별빛 기차역까지 이어져 있어. 입학식 날 아침, 마지막 매듭이 풀리면 별빛 기차가 데리러 온대." },
          { kind: "mini", id: "mg-tale-thread" },
          { kind: "line", who: "kkokkal", text: "밤마다 매듭이 하나씩 풀린대. 입학식까지 남은 밤만큼!" },
          { kind: "mini", id: "mg-tale-knots" },
          {
            kind: "choose",
            who: "kkokkal",
            prompt: "입학식을 기다리는 동안 무엇을 하면 좋을까?",
            options: [
              { emoji: "🎒", label: "하루에 하나씩 학교 연습하기", ok: true, reply: "좋아! 조금씩 연습하면 학교 가는 날이 점점 기다려질 거야." },
              { emoji: "😟", label: "혼자 걱정만 하기", ok: false, reply: "걱정이 들면 말해도 돼. 그리고 같이 연습해 보자! 다시 골라 볼까?" },
              { emoji: "🙈", label: "입학식 날까지 숨어 있기", ok: false, reply: "숨지 않아도 괜찮아. 친구들이 기다리고 있어! 다시 골라 볼까?" },
            ],
          },
          { kind: "line", who: "ttaeng", text: "땡! 빨간 실로 팔찌를 만들어서 고마운 친구들 손목에 묶어 주자. 마음이 꼭 이어지게!" },
        ],
      },
      {
        kind: "deliver",
        hint: "빨간 실 팔찌를 친구 4명에게 묶어 주기",
        item: { emoji: "🧶", name: "빨간 실 팔찌" },
        npcs: ["popo", "hotteok", "nabi", "bori"],
        thanks: [
          "삐약! 나랑 너랑 이어졌다! 학교에서도 우리 같이 놀자.",
          "어흥, 팔찌 멋지다! 나도 한 살 더 먹었으니까 의젓하게 기다릴게!",
          "어머, 고마워! 급식실에서 맛있는 밥 해 놓고 기다릴게.",
          "고마워요! 선생님도 교실에서 여러분을 손꼽아 기다리고 있어요.",
        ],
        done: [
          { who: "kkokkal", text: "포항항! 다 같이 이어졌다! 실이 하늘까지 반짝반짝!" },
          { who: "ttaeng", text: "땡! 입학식까지 밤마다 매듭이 하나씩 풀린대. 다음 이야기도 기대해!" },
        ],
      },
    ],
    stamp: { icon: "🧶", label: "이어진 실 도장" },
    change: "꿈 숲 나무집 꼭대기에서 빨간 실이 하늘까지 이어졌어! 밤마다 매듭이 하나씩 풀린대.",
    parentTip: "입학까지 남은 날을 달력에 표시하며 하루에 한 가지씩 학교 준비 놀이를 해 보세요. 기다림을 걱정보다 설렘으로 느끼게 도와줘요. 고마운 이웃이나 친구에게 마음을 전해 보는 것도 좋아요.",
  },
  {
    id: "t8",
    part: 3,
    no: 2,
    title: "내일 준비, 오늘 밤에",
    emoji: "🌙",
    stage: "night",
    steps: [
      {
        kind: "talk",
        npc: "bori",
        hint: "보리 선생님이 입학식 준비를 알려 주신대",
        lines: [
          { who: "bori", text: "곧 입학식이에요! 전날 밤에 미리 준비해 두면, 아침이 아주 편해져요." },
          { who: "bori", text: "실내화 주머니, 이름표, 필통. 이 세 가지를 마을에서 찾아서 가방 옆에 모아 볼까요?" },
          { who: "kkokkal", text: "포항항! 준비물 찾기 대작전이다!" },
        ],
      },
      {
        kind: "fetch",
        hint: "입학 준비물 3개 찾기",
        item: { emoji: "🎒", name: "준비물", model: "kit" },
        spots: [
          at(-9.2, -1.9),
          at(13.2, 9.4),
          at(10.4, -11.6),
        ],
        perSpot: true,
        found: ["실내화 주머니 찾았다! 학교에서 신을 실내화가 쏙 들어 있어.", "이름표다! 가슴에 달면 선생님과 친구들이 금방 알아볼 거야.", "필통 찾았다! 연필 세 자루, 지우개 하나면 충분해."],
        done: [
          { who: "pet", text: "준비물을 다 모았어! 가방 옆에 나란히 놓아 두자." },
          { who: "ttaeng", text: "땡! 어느새 밤이 됐어. 입학식 전날 밤 이야기 속으로 들어가 보자." },
        ],
      },
      {
        kind: "scene",
        hint: "입학식 전날 밤, 잠자리 준비",
        beats: [
          { kind: "line", who: "ttaeng", text: "(창밖에 별이 총총) 오늘은 입학식 전날 밤! 준비물도 다 모았으니, 잠자리 준비를 해 볼까?" },
          { kind: "mini", id: "mg-tale-bedtime" },
          { kind: "line", who: "pet", text: "(창문이 똑똑) 어? 창밖에 작은 회색 구름이 동동 떠 있어." },
          { kind: "line", who: "mongle", calm: 0, text: "흑… 나는 몽글이야. 내일 학교 갈 생각을 하니까 걱정이 몽글몽글 생겨서 나왔어." },
          { kind: "line", who: "mongle", calm: 0, text: "내 걱정, 들어 줄래?" },
          {
            kind: "choose",
            who: "mongle",
            calm: 0,
            prompt: "걱정 하나: '친구가 한 명도 없으면 어떡해?' 뭐라고 말해 줄까?",
            options: [
              { emoji: "👋", label: "'안녕! 같이 놀래?' 먼저 말해 보기", ok: true, reply: "맞아! 옆자리 친구도 똑같이 떨리고 있을 거야. 먼저 인사하면 금방 친해져." },
              { emoji: "🙅", label: "친구 없이 혼자 있기", ok: false, reply: "혼자 있고 싶을 때도 있지. 그래도 인사 한마디면 친구가 생길 수 있어. 다시 골라 볼까?" },
              { emoji: "😭", label: "울면서 집에 가기", ok: false, reply: "울고 싶을 만큼 떨릴 수 있어. 그럴 땐 선생님께 말하면 도와주셔. 다시 골라 볼까?" },
            ],
          },
          { kind: "line", who: "mongle", calm: 1, text: "(몽글이가 조금 하얘졌다) 먼저 인사하기… 나도 해 볼 수 있을 것 같아." },
          {
            kind: "choose",
            who: "mongle",
            calm: 1,
            prompt: "걱정 둘: '수업 중에 화장실이 급하면 어떡해?'",
            options: [
              { emoji: "🙋", label: "손 들고 '화장실 다녀와도 돼요?' 묻기", ok: true, reply: "딩동댕! 선생님은 언제든 보내 주셔. 참지 않아도 돼." },
              { emoji: "🤐", label: "끝날 때까지 꾹 참기", ok: false, reply: "꾹 참으면 배가 아플 수 있어. 말해도 괜찮아! 다시 골라 볼까?" },
              { emoji: "🏃", label: "말없이 교실 밖으로 나가기", ok: false, reply: "말없이 나가면 선생님이 걱정하셔. 먼저 말씀드려 보자. 다시 골라 볼까?" },
            ],
          },
          { kind: "line", who: "mongle", calm: 2, text: "(몽글이가 더 하얗고 작아졌다) 말하면 되는구나. 마음이 가벼워졌어." },
          {
            kind: "choose",
            who: "mongle",
            calm: 2,
            prompt: "걱정 셋: '학교에서 엄마 아빠가 보고 싶으면 어떡해?'",
            options: [
              { emoji: "🤗", label: "'끝나면 만나!' 생각하며 숨 크게 쉬기", ok: true, reply: "맞아. 학교가 끝나면 꼭 다시 만나. 숨을 크게 후~ 쉬면 마음이 차분해져." },
              { emoji: "😢", label: "하루 종일 울기", ok: false, reply: "보고 싶은 마음은 당연해. 그럴 땐 선생님께 말해도 돼. 다시 골라 볼까?" },
              { emoji: "🚪", label: "몰래 집에 가기", ok: false, reply: "몰래 가면 모두 걱정해. 끝날 때까지 기다리면 꼭 만나! 다시 골라 볼까?" },
            ],
          },
          { kind: "line", who: "mongle", calm: 3, text: "(하얀 솜구름이 되었다) 고마워! 걱정을 말하니까 이렇게 작고 하얘졌어!" },
          { kind: "line", who: "kkokkal", text: "(이불 속에서 빼꼼) 저기… 사실 나도 떨려. 포항항이 아니라 콩닥콩닥." },
          { kind: "line", who: "pet", text: "나도 떨려! 우리 둘 다 떨리네. 그럼 내일 같이 가자!" },
          { kind: "line", who: "kkokkal", text: "같이 떨리니까 하나도 안 무섭다! 잠이 안 오면 양을 세어 볼까?" },
          { kind: "mini", id: "mg-tale-sheep" },
          { kind: "line", who: "ttaeng", text: "땡! 떨리는 건 설레는 거래. 이제 푹 자자. 내일 아침, 빨간 실의 마지막 매듭이 풀릴 거야." },
        ],
      },
    ],
    stamp: { icon: "🌙", label: "든든한 밤 도장" },
    change: "몽글이가 하얀 솜구름이 되어 꿈 숲 하늘에 동동 떠 있어. 이제 마지막 매듭만 남았대!",
    parentTip: "입학 전날엔 가방과 옷을 아이와 함께 미리 챙기고 평소보다 조금 일찍 재워 주세요. 아이가 걱정을 말하면 '그럴 수 있어'로 먼저 받아 주고, 먼저 인사하기·손 들고 화장실 말하기처럼 구체적인 방법을 같이 연습하면 든든해져요.",
  },
  {
    id: "t9",
    part: 3,
    no: 3,
    title: "별빛 기차 타고 입학식",
    emoji: "🚂",
    stage: "train",
    steps: [
      {
        kind: "talk",
        npc: "kkokkal",
        hint: "입학식 날 아침! 꿈 숲 섬의 꼬깔이에게 가 보자",
        lines: [
          { who: "kkokkal", text: "포항항! 드디어 입학식 날 아침이야! 밤새 마지막 매듭이 풀렸어!" },
          { who: "kkokkal", text: "그런데 별빛 기차가 달리려면 별 조각 3개가 있어야 한대. 마을 어딘가에 반짝이고 있을 거야!" },
          { who: "ttaeng", text: "땡! 별 조각을 모으고, 고마운 이웃들에게 '다녀오겠습니다' 인사도 하고 오자." },
        ],
      },
      {
        kind: "fetch",
        hint: "마을에서 반짝이는 별 조각 3개 찾기",
        item: { emoji: "⭐", name: "별 조각", model: "star" },
        perSpot: true,
        spots: [
          at(6.6, 3.2),
          at(7.6, 22.4),
          at(-4.2, -15.6),
        ],
        found: ["노란 별 조각! 겨울 내내 연습한 '혼자 해 보기'가 별이 됐대.", "분홍 별 조각! 친구랑 나눈 마음이 별이 됐대.", "하늘색 별 조각! 걱정을 말한 용기가 별이 됐대."],
        done: [
          { who: "pet", text: "별 조각 3개를 다 모았어! 손바닥 위에서 따뜻하게 반짝여." },
          { who: "ttaeng", text: "땡! 떠나기 전에 고마운 이웃들에게 인사하러 가자." },
        ],
      },
      {
        kind: "deliver",
        hint: "이웃 3명에게 '다녀오겠습니다!' 인사하기",
        item: { emoji: "👋", name: "다녀오겠습니다 인사" },
        npcs: ["bangah", "hotteok", "popo"],
        thanks: [
          "아이고, 씩씩하기도 하지! 잘 다녀오너라. 할미가 떡국 끓여 놓고 기다릴게.",
          "어흥! 잘 다녀와! 나도 너처럼 '다녀오겠습니다' 크게 말해 볼래.",
          "삐약! 학교에서 만나! 같은 반이면 좋겠다!",
        ],
        done: [
          { who: "pet", text: "인사를 다 하고 나니까 가슴이 콩닥콩닥, 그런데 기분 좋은 콩닥콩닥이야." },
          { who: "ttaeng", text: "땡! 빠아앙~ 별빛 기차가 왔어! 이야기 속으로 들어가 보자." },
        ],
      },
      {
        kind: "scene",
        hint: "별빛 기차 타고 입학식에 가기",
        beats: [
          { kind: "line", who: "ttaeng", text: "(빠아앙~ 하늘에서 별빛 기차가 반짝반짝 내려왔다) 입학식 날 아침이야!" },
          { kind: "line", who: "kkokkal", text: "짠! 오늘을 위해 아껴 둔 입학 꼬깔이야! 어때, 1학년 같아?" },
          { kind: "line", who: "mongle", calm: 3, text: "나도 배웅하러 왔어! 혹시 걱정이 생기면, 내가 솜구름으로 폭신하게 안아 줄게." },
          { kind: "mini", id: "mg-tale-morning" },
          { kind: "line", who: "ttaeng", stage: "school", text: "(칙칙폭폭) 기차가 학교 정문 앞에 멈췄어. 저기 보리 선생님이 손을 흔드셔!" },
          {
            kind: "choose",
            who: "bori",
            prompt: "교문 앞에서 엄마 아빠와 헤어질 때, 어떻게 할까?",
            options: [
              { emoji: "👋", label: "손 흔들며 '다녀오겠습니다!'", ok: true, reply: "멋지다! 끝나면 바로 여기서 다시 만나. 엄마 아빠도 손 흔들어 주실 거야." },
              { emoji: "🫣", label: "옷자락 꼭 잡고 안 놓기", ok: false, reply: "헤어지기 아쉬운 마음, 당연해. 끝나면 꼭 다시 만나니까 크게 손 흔들어 볼까? 다시 골라 볼까?" },
              { emoji: "🚂", label: "몰래 기차 타고 돌아가기", ok: false, reply: "기차는 끝나고 데리러 올 거야. 교실에서 친구들이 기다려! 다시 골라 볼까?" },
            ],
          },
          { kind: "line", who: "bori", stage: "classroom", text: "1학년 친구들, 반가워요! 첫날엔 이름표에 내 이름을 써 볼 거예요." },
          { kind: "mini", id: "mg-tale-hello" },
          { kind: "line", who: "pet", text: "나 해냈어! 겨울 내내 연습한 거, 하나도 안 잊어버렸어." },
          { kind: "line", who: "kkokkal", text: "(빨간 실이 반짝반짝) 봐! 우리가 만난 친구들이랑 실이 다 이어져 있어. 그러니까 혼자가 아니야." },
          { kind: "line", who: "ttaeng", text: "땡! 오늘은 끝이 아니라 시작이야. 씩씩한 1학년 이야기, 지금부터 시작!" },
        ],
      },
    ],
    stamp: { icon: "🎓", label: "1학년 도장" },
    change: "꿈 숲 섬 하늘에 별빛 기차역이 생겼어! 별빛 기차가 빙글빙글 하늘을 달려.",
    parentTip: "입학식 날엔 헤어질 때 짧고 밝게 인사하고 '끝나면 여기서 만나'처럼 다시 만날 곳을 꼭 말해 주세요. 첫 주는 아이가 피곤해할 수 있으니 저녁은 느긋하게, '오늘 제일 재밌던 것 하나'만 물어봐 주세요.",
  },
];

export const TALE_BY_ID = new Map(TALE.map((c) => [c.id, c]));

/** 마지막 장(입학식). 이 장의 장면부터 꼬깔이가 입학 꼬깔을 쓰고, 다 하면 엔딩이 열린다 */
export const FINALE_ID = "t9";
export const FINALE_SCENE = 3;
export function schoolHatOn(taleDone: string[], tp: { chapter: { id: string }; index: number } | null): boolean {
  return taleDone.includes(FINALE_ID) || (tp?.chapter.id === FINALE_ID && tp.index >= FINALE_SCENE);
}

/** 1부 장 수(새싹 종 잎 8장) */
export const PART1_CHAPTERS = 8;

/** 2부가 열렸는지: 1부를 다 했거나, 새해(1월 1일)가 지났으면 */
export function taleOpen(part1Done: number, dateKey: string): boolean {
  return part1Done >= PART1_CHAPTERS || dateKey >= "2027-01-01";
}

/** 다음에 할 2부 장(다 했으면 null) */
export function nextTale(taleDone: string[]): TaleChapter | null {
  return TALE.find((c) => !taleDone.includes(c.id)) ?? null;
}

export type TalePos = { chapter: TaleChapter; index: number; step: TaleStep };

/** 지금 할 2부 퀘스트 단계(열리지 않았거나 다 했으면 null) */
export function talePos(open: boolean, taleDone: string[], taleStep: number): TalePos | null {
  if (!open) return null;
  const chapter = nextTale(taleDone);
  if (!chapter) return null;
  const index = Math.min(Math.max(0, taleStep), chapter.steps.length - 1);
  return { chapter, index, step: chapter.steps[index] };
}

/** 단계 열쇠(대화 창이 닫힐 때 이 단계를 끝낸다) */
export const taleKey = (p: TalePos) => `tale:${p.chapter.id}:${p.index}`;

export function parseTaleKey(key: string): { id: string; index: number } | null {
  const m = /^tale:([a-z0-9]+):(\d+)$/.exec(key);
  return m ? { id: m[1], index: Number(m[2]) } : null;
}

/** 한 장의 모든 장면 조각(다 한 장을 다시 볼 때) */
/** i번째 조각의 배경: 그 앞에서 마지막으로 정한 stage, 없으면 장의 배경 */
export function stageAt(beats: TaleBeat[], i: number, fallback: Stage): Stage {
  for (let k = Math.min(i, beats.length - 1); k >= 0; k--) {
    const b = beats[k];
    if (b.kind !== "mini" && b.stage) return b.stage;
  }
  return fallback;
}

/**
 * RPG 대화 무대에 설 두 인물: 말하는 이 + 바로 앞(없으면 바로 뒤)에 다른 말을 한 이.
 * 왼쪽엔 펫(내 편), 펫이 없으면 먼저 말한 이가 왼쪽.
 */
export function stagePair(beats: TaleBeat[], i: number): { left: SceneWho | null; right: SceneWho | null; speaker: SceneWho | null } {
  const whoAt = (k: number) => {
    const b = beats[k];
    return b && b.kind !== "mini" ? b.who : null;
  };
  const speaker = whoAt(i);
  if (!speaker) return { left: null, right: null, speaker: null };
  let partner: SceneWho | null = null;
  for (let k = i - 1; k >= 0 && !partner; k--) {
    const w = whoAt(k);
    if (w && w !== speaker) partner = w;
  }
  for (let k = i + 1; k < beats.length && !partner; k++) {
    const w = whoAt(k);
    if (w && w !== speaker) partner = w;
  }
  if (!partner) return speaker === "pet" ? { left: speaker, right: null, speaker } : { left: null, right: speaker, speaker };
  if (speaker === "pet") return { left: speaker, right: partner, speaker };
  if (partner === "pet") return { left: partner, right: speaker, speaker };
  return { left: partner, right: speaker, speaker };
}

export function taleBeats(c: TaleChapter): TaleBeat[] {
  return c.steps.flatMap((s) => (s.kind === "scene" ? s.beats : []));
}

/** 대화 조각에 나오는 등장인물 */
export function taleCast(c: TaleChapter): CastId[] {
  const lines = c.steps.flatMap<{ who: SceneWho }>((s) =>
    s.kind === "scene" ? s.beats.flatMap((b) => (b.kind === "line" ? [b] : [])) : s.kind === "talk" ? s.lines : s.kind === "deliver" ? [...s.done, ...s.npcs.map((who) => ({ who }))] : s.done,
  );
  return [...new Set(lines.flatMap((l) => (l.who === "pet" || isGuest(l.who) ? [] : [l.who])))];
}

/** 퀘스트 안내 줄(모으기는 몇 개 찾았는지까지) */
export function taleHint(p: TalePos, found: number): string {
  const s = p.step;
  const total = stepTotal(s);
  if (total) return `${s.hint} (${Math.min(found, total)}/${total})`;
  return s.hint;
}

/** 대화 단계 다음이 장면이면, 대화 끝에 그 장면으로 가는 버튼 */
export function sceneAfter(p: TalePos): boolean {
  return p.chapter.steps[p.index + 1]?.kind === "scene";
}

/**
 * 마을에 나와 있는 2부 이웃.
 * 방아 할머니는 2부가 열리면, 호떡이는 2장 장면(눈더미에서 나오는 장면)이 끝난 뒤부터.
 */
export function taleNpcVisible(id: VillageId, open: boolean, taleDone: string[], taleStep = 0): boolean {
  if (id === "bangah") return open;
  if (id === "hotteok") return taleDone.includes("t2") || (open && nextTale(taleDone)?.id === "t2" && taleStep >= 3);
  return true;
}

/** 눈더미 뒤로 줄무늬 꼬리가 보이는 때: 1장을 끝내고, 호떡이가 아직 안 나왔을 때 */
export function tailPeeks(taleDone: string[], taleStep: number): boolean {
  return taleDone.includes("t1") && !taleNpcVisible("hotteok", true, taleDone, taleStep);
}
