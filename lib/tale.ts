/**
 * 2부 「배고픈 호떡이와 열두 그릇 떡국」(docs/WORLD-V2.md 3장).
 * 가족이 보내 준 아이의 손그림책에서 출발한 이야기: 허락 구하기 → 사과 → 용서 → 아플 때 말하기 → 나누기 → 고마움 쓰기.
 *
 * 한 장 = 퀘스트 단계 여러 개(동물의 숲처럼 마을을 돌아다니며 하는 RPG 퀘스트):
 * - talk  : 마을에서 이웃에게 가서 이야기 듣기(머리 위 ! 표시)
 * - fetch : 마을 곳곳에 반짝이는 것 모으기(단서·잃어버린 물건)
 * - scene : 이야기 화면(대화·놀이·고르기 조각을 차례로)
 * 실패·시간 제한 없음. 고르기에서 다른 걸 골라도 다정한 설명 뒤 "다시 골라 볼까?".
 * 1부를 다 했거나 새해(1월)가 되면 열린다. 날짜로 잠그는 건 이것뿐이고, 열린 뒤엔 언제든 이어서·다시 할 수 있다.
 */
import type { CastId } from "./cast";
import type { Vec2 } from "./village";

export type TaleLine = { who: CastId | "pet"; text: string };

export type TaleOption = { emoji: string; label: string; ok: boolean; reply: string };

export type TaleBeat =
  | ({ kind: "line" } & TaleLine)
  /** content/minigames.json 의 id(area "life": 퀘스트 판에는 안 섞인다) */
  | { kind: "mini"; id: string }
  /** 고르기(3개까지). ok가 아닌 걸 고르면 reply를 들려주고 다시 고른다 */
  | { kind: "choose"; who: CastId | "pet"; prompt: string; options: TaleOption[] };

export type TaleItemModel = "tuft" | "bowl" | "herb" | "rice" | "letter";

export type TaleStep =
  | { kind: "talk"; npc: CastId; hint: string; lines: TaleLine[] }
  | {
      kind: "fetch";
      hint: string;
      item: { emoji: string; name: string; model: TaleItemModel };
      spots: Vec2[];
      /** 하나씩 찾을 때마다(차례대로) */
      found: string[];
      /** 다 모았을 때 */
      done: TaleLine[];
    }
  | { kind: "scene"; hint: string; beats: TaleBeat[] };

export type TaleChapter = {
  id: string;
  no: number;
  title: string;
  emoji: string;
  steps: TaleStep[];
  stamp: { icon: string; label: string };
  /** 끝나면 마을에 생기는 것(한 줄) */
  change: string;
  /** 보호자에게(수첩·리포트) */
  parentTip: string;
};

export const TALE: TaleChapter[] = [
  {
    id: "t1",
    no: 1,
    title: "눈 위의 커다란 발자국",
    emoji: "🐾",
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
          [-9.2, -1.9],
          [-11.9, -1.9],
          [-15.9, -2.0],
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
    no: 2,
    title: "열두 개의 빈 그릇",
    emoji: "🥣",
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
          [-12.2, 5.6],
          [6.6, 3.2],
          [10.4, -11.6],
          [-8.0, -14.4],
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
    no: 3,
    title: "미안해, 그리고 괜찮아",
    emoji: "🤝",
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
          [13.2, 9.4],
          [7.6, 22.4],
          [-10.6, 12.2],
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
];

export const TALE_BY_ID = new Map(TALE.map((c) => [c.id, c]));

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
export function taleBeats(c: TaleChapter): TaleBeat[] {
  return c.steps.flatMap((s) => (s.kind === "scene" ? s.beats : []));
}

/** 대화 조각에 나오는 등장인물 */
export function taleCast(c: TaleChapter): CastId[] {
  const lines: TaleLine[] = c.steps.flatMap((s) => (s.kind === "scene" ? s.beats.flatMap((b) => (b.kind === "line" ? [b] : [])) : s.kind === "talk" ? s.lines : s.done));
  return [...new Set(lines.flatMap((l) => (l.who === "pet" ? [] : [l.who])))];
}

/** 퀘스트 안내 줄(모으기는 몇 개 찾았는지까지) */
export function taleHint(p: TalePos, found: number): string {
  const s = p.step;
  if (s.kind === "fetch") return `${s.hint} (${Math.min(found, s.spots.length)}/${s.spots.length})`;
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
export function taleNpcVisible(id: CastId, open: boolean, taleDone: string[], taleStep = 0): boolean {
  if (id === "bangah") return open;
  if (id === "hotteok") return taleDone.includes("t2") || (open && nextTale(taleDone)?.id === "t2" && taleStep >= 3);
  return true;
}

/** 눈더미 뒤로 줄무늬 꼬리가 보이는 때: 1장을 끝내고, 호떡이가 아직 안 나왔을 때 */
export function tailPeeks(taleDone: string[], taleStep: number): boolean {
  return taleDone.includes("t1") && !taleNpcVisible("hotteok", true, taleDone, taleStep);
}
