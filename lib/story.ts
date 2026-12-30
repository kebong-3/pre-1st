/**
 * 메인 이야기 「잠든 새싹 종」 (docs/STORY-BIBLE.md)
 * 장 8개 × 목표(step) 3~5개. 목표는 visit(건물 앞까지 걷기)·talk(이웃과 이야기)·play(생활 놀이) 세 가지뿐.
 * 실제 날짜와 무관: 하루에 몇 장을 해도, 며칠 쉬어도 된다.
 */
import type { CastId, VillageId } from "./cast";
import type { LifeId } from "./life";

export type BuildingId = "school" | "library" | "radio" | "quest" | "bus" | "heart" | "home";
/** who: 등장인물 / "note"(당근 쪽지) / "pet"(내 펫: 말 대신 몸짓) */
export type Line = { who: CastId | "note" | "pet"; text: string };

export type StoryStep =
  | { type: "visit"; building: BuildingId; hint: string; lines?: Line[] }
  | { type: "talk"; npc: VillageId; at: BuildingId; hint: string; lines: Line[] }
  | { type: "play"; game: LifeId; at: BuildingId; hint: string };

export type VillageFlag = "mailbox" | "sprout-road" | "crosswalk" | "school-door" | "class-windows" | "bubbles" | "lunch-steam" | "cherry-buds" | "banner" | "cherry-bloom";

export type Chapter = {
  id: string;
  no: number;
  title: string;
  game: LifeId;
  steps: StoryStep[];
  stamp: { icon: string; label: string };
  /** 끝났을 때 마을에 생기는 것 */
  flags: VillageFlag[];
  /** 마을 변화 한 줄 */
  change: string;
  /** 포포의 편지(장 끝 보상, 우체통) */
  letter: string;
  /** 당근 쪽지(비법) */
  note: string;
  parentTip: string;
};

export const CHAPTERS: Chapter[] = [
  {
    id: "ch1",
    no: 1,
    title: "잠든 새싹 종과 책가방",
    game: "bag",
    steps: [
      {
        type: "talk",
        npc: "ttaeng",
        at: "school",
        hint: "학교 앞에서 반짝이는 친구를 만나 봐!",
        lines: [
          { who: "ttaeng", text: "땡! 안녕, 나는 새싹 종의 요정 땡글이야. 지붕 위 새싹 종이 겨울잠에 빠졌어." },
          { who: "ttaeng", text: "누가 '처음 해 보는 일'을 용기 내서 하면 종에 새싹 잎이 하나씩 돋아!" },
          { who: "ttaeng", text: "잎 여덟 장이 다 돋으면 종이 울리고, 입학식을 할 수 있어. 도와줄래?" },
          { who: "pet", text: "폴짝! 콩닥콩닥하지만… 나도 해 볼래!" },
          { who: "ttaeng", text: "고마워! 첫 번째는 책가방 싸기야. 우리 집으로 가 보자!" },
        ],
      },
      { type: "visit", building: "home", hint: "우리 집으로 가 볼까?" },
      { type: "play", game: "bag", at: "home", hint: "우리 집에서 책가방을 싸 보자!" },
      {
        type: "talk",
        npc: "popo",
        at: "home",
        hint: "우리 집 옆에 털모자 쓴 친구가 빼꼼! 톡 눌러 봐.",
        lines: [
          { who: "popo", text: "삐… 삐약. 아, 안녕…" },
          { who: "popo", text: "나는 포포야. 바다 건너에서 막 이사 왔어. 봄에 1학년이 돼." },
          { who: "popo", text: "나… 가방에 뭘 넣어야 할지 몰랐어. 근데 너 하는 거 봤어." },
          { who: "popo", text: "알림장을 보면 되는 거구나… 나도 해 볼 수 있을까?" },
          { who: "ttaeng", text: "땡! 잎이 한 장 돋았어! 포포, 우리랑 같이 다니자." },
        ],
      },
    ],
    stamp: { icon: "🎒", label: "책가방 도장" },
    flags: ["mailbox", "sprout-road"],
    change: "우리 집 앞에 빨간 우체통이 생기고, 학교 가는 길에 노란 새싹꽃이 피었어!",
    letter: "가방 싸는 거 보여 줘서 고마워. 나도 알림장 보고 쌌어! - 포포",
    note: "알림장에 있는 것만! 큰 책은 등 쪽으로.",
    parentTip: "처음 몇 주는 함께 싸다가, 나중엔 알림장 보는 것만 같이 해 주세요. 아이가 직접 넣어야 학교에서 물건 위치를 알아요.",
  },
  {
    id: "ch2",
    no: 2,
    title: "초록불, 손 번쩍!",
    game: "crosswalk",
    steps: [
      { type: "visit", building: "bus", hint: "버스 정류장 앞 길로 가 보자!" },
      {
        type: "talk",
        npc: "nuri",
        at: "bus",
        hint: "정류장 옆 할아버지께 인사해 봐!",
        lines: [
          { who: "nuri", text: "안녕, 탐험대원. 나는 학교 앞을 지키는 누리 할아버지란다." },
          { who: "nuri", text: "학교 가는 길에는 횡단보도가 있지. 건널 때 약속이 있단다." },
          { who: "nuri", text: "멈추고, 보고, 손 들고, 걷기! 서두를 것 없단다." },
          { who: "popo", text: "(정류장 뒤에서) 차가 무서워… 길 앞에서 발이 안 떨어져." },
          { who: "ttaeng", text: "우리가 먼저 순서를 보여 주자!" },
        ],
      },
      { type: "play", game: "crosswalk", at: "bus", hint: "정류장 앞 횡단보도를 건너 보자!" },
      {
        type: "talk",
        npc: "popo",
        at: "bus",
        hint: "포포에게 가 볼까?",
        lines: [
          { who: "popo", text: "멈추고, 보고, 손 들고… 걷기!" },
          { who: "popo", text: "나도 건넜어! 손 드니까 운전하는 분이 나를 봤어. 차가 멈춘 걸 보고 건넜어!" },
          { who: "nuri", text: "허허, 둘 다 멋지구나. 이제 학교 앞에서 매일 기다리마." },
        ],
      },
    ],
    stamp: { icon: "🚦", label: "안전 도장" },
    flags: ["crosswalk"],
    change: "학교 앞에 횡단보도와 신호등이 생겼어!",
    letter: "초록불에 손 번쩍! 이제 길이 덜 무서워. - 포포",
    note: "초록불이어도 왼쪽, 오른쪽 한 번 더!",
    parentTip: "등굣길을 미리 한두 번 같이 걸어 보세요. 아이가 '멈추고·보고·손 들고·걷기'를 어른에게 알려 주게 하면 더 잘 기억해요.",
  },
  {
    id: "ch3",
    no: 3,
    title: "실내화로 갈아신기",
    game: "shoes",
    steps: [
      { type: "visit", building: "school", hint: "새싹 초등학교 현관으로 가 보자!" },
      {
        type: "talk",
        npc: "tori",
        at: "school",
        hint: "학교 앞 토끼 선배에게 말을 걸어 봐!",
        lines: [
          { who: "tori", text: "안녕! 나는 6학년 토리야. 너희 짝꿍 선배!" },
          { who: "tori", text: "학교 안에서는 실내화를 신어. 운동화는 신발장에 쏙!" },
          { who: "popo", text: "내 신발장… 어디야? 다 똑같이 생겼어." },
          { who: "tori", text: "칸마다 그림 스티커가 붙어 있어. 내 그림을 찾으면 돼! 선배 비법이야." },
        ],
      },
      { type: "play", game: "shoes", at: "school", hint: "학교 현관에서 실내화로 갈아신어 보자!" },
      {
        type: "talk",
        npc: "popo",
        at: "school",
        hint: "현관 기둥 옆 포포에게 가 봐!",
        lines: [
          { who: "popo", text: "내 그림 찾았어! 노란 병아리 스티커!" },
          { who: "popo", text: "왼발, 오른발… 발 그림을 보니까 안 헷갈려." },
          { who: "ttaeng", text: "땡! 잎이 세 장이 됐어. 학교 문이 활짝 열렸다!" },
        ],
      },
    ],
    stamp: { icon: "👟", label: "실내화 도장" },
    flags: ["school-door"],
    change: "학교 현관에 환영 매트가 깔리고 문이 활짝 열렸어!",
    letter: "신발 친구들 나란히! 내 칸에 병아리 스티커 붙였어. - 포포",
    note: "내 그림 스티커를 찾아! 신발은 손잡고 나란히.",
    parentTip: "실내화를 미리 사서 집 안에서 며칠 신어 보게 해 주세요. 신발 안쪽에 아이만 아는 작은 그림을 그려 두면 짝 찾기가 쉬워요.",
  },
  {
    id: "ch4",
    no: 4,
    title: "내 자리, 내 사물함",
    game: "locker",
    steps: [
      {
        type: "talk",
        npc: "bori",
        at: "school",
        hint: "학교 앞 보리 선생님을 만나 봐!",
        lines: [
          { who: "bori", text: "어서 와요. 나는 1학년 담임 보리 선생님이에요." },
          { who: "bori", text: "교실에는 내 책상 서랍이랑 내 사물함이 있어요." },
          { who: "bori", text: "서랍과 사물함은 내 물건의 집이에요. 같이 정리해 볼까요?" },
          { who: "bori", text: "천천히 해도 괜찮아요." },
        ],
      },
      { type: "play", game: "locker", at: "school", hint: "교실에서 사물함을 정리해 보자!" },
      { type: "visit", building: "library", hint: "도서관에서 포포가 기다리고 있대!" },
      {
        type: "talk",
        npc: "popo",
        at: "library",
        hint: "도서관 옆 포포에게 가 봐!",
        lines: [
          { who: "popo", text: "물건이 섞이면 못 찾을 것 같아서 걱정했어." },
          { who: "popo", text: "근데 네가 정리하는 거 보니까… 큰 책은 큰 자리, 작은 책은 작은 자리!" },
          { who: "popo", text: "나도 해 볼래. 내 사물함에도 병아리 스티커 붙일래!" },
        ],
      },
    ],
    stamp: { icon: "🗄️", label: "정리 도장" },
    flags: ["class-windows"],
    change: "학교 창문마다 불이 켜지고 그림이 붙었어!",
    letter: "책들이 서서 쉬니까 금방 찾았어! - 포포",
    note: "책은 제목이 보이게 세워서!",
    parentTip: "집에 아이 전용 서랍 한 칸을 정하고 '학교 물건의 집'이라고 이름 붙여 주세요. 정리 방법은 아이가 정해도 괜찮아요.",
  },
  {
    id: "ch5",
    no: 5,
    title: "혼자서도 화장실, 뽀득뽀득",
    game: "handwash",
    steps: [
      { type: "visit", building: "heart", hint: "마음 정원에 가 볼까?" },
      {
        type: "talk",
        npc: "popo",
        at: "heart",
        hint: "벤치에 앉은 포포에게 가 봐!",
        lines: [
          { who: "popo", text: "(걱정 카드를 꼭 쥐고) 있잖아… 수업 중에 화장실 가고 싶으면 어떡해?" },
          { who: "popo", text: "말하면 혼날까 봐 무서워…" },
          { who: "ttaeng", text: "걱정이 생기면 말해도 돼. 보리 선생님께 같이 물어보자!" },
          { who: "bori", text: "(멀리서) 언제든 말해요. 참지 않아도 괜찮아요!" },
        ],
      },
      { type: "visit", building: "school", hint: "학교로 가서 화장실에 다녀와 보자!" },
      { type: "play", game: "handwash", at: "school", hint: "학교 화장실에서 손을 뽀득뽀득 씻어 보자!" },
    ],
    stamp: { icon: "🧼", label: "뽀득뽀득 도장" },
    flags: ["bubbles"],
    change: "광장 분수에서 비눗방울이 퐁퐁 올라와!",
    letter: "선생님이 하나도 안 혼냈어! 거품 뽀글뽀글 재밌다. - 포포",
    note: "쉬는 시간 종이 울리면 화장실 먼저!",
    parentTip: "'선생님, 화장실 다녀와도 돼요?'를 역할놀이로 해 보세요. 학교 개방일이 있으면 화장실 모양을 미리 보면 덜 낯설어요.",
  },
  {
    id: "ch6",
    no: 6,
    title: "차례차례 급식 줄",
    game: "lunch",
    steps: [
      { type: "visit", building: "school", hint: "점심시간! 학교 급식실로 가 보자." },
      {
        type: "talk",
        npc: "nabi",
        at: "school",
        hint: "급식실 나비 언니에게 인사해 봐!",
        lines: [
          { who: "nabi", text: "냠냠 꼭꼭! 냐옹! 급식실에 온 걸 환영해." },
          { who: "tori", text: "급식은 줄을 서서 받아. 앞 친구 등을 보고 서면 돼." },
          { who: "popo", text: "(뒤에서) 식판에 칸이 많아… 다 못 먹으면 어떡해?" },
          { who: "nabi", text: "먹을 만큼 말해 주면 돼. '조금만 주세요' 해도 언니는 좋아!" },
        ],
      },
      { type: "play", game: "lunch", at: "school", hint: "급식실에서 밥을 먹어 보자!" },
      {
        type: "talk",
        npc: "tori",
        at: "school",
        hint: "토리 선배에게 가 봐!",
        lines: [
          { who: "tori", text: "우와, 식판 정리까지 혼자 끝까지 했구나. 멋지다!" },
          { who: "popo", text: "나 '조금만 주세요' 말했어! 나비 언니가 웃어 줬어." },
          { who: "ttaeng", text: "땡그…! 잎이 여섯 장! 목소리가 점점 커지는 것 같아." },
        ],
      },
    ],
    stamp: { icon: "🍱", label: "차례차례 도장" },
    flags: ["lunch-steam"],
    change: "학교 굴뚝에서 맛있는 김이 모락모락!",
    letter: "처음 보는 나물을 콩알만큼 먹어 봤어. 생각보다 맛있었어! - 포포",
    note: "식판은 두 손으로, 국을 보면서 천천히.",
    parentTip: "칸이 나뉜 식판에 집밥을 담아 한 끼 먹어 보세요. 못 먹는 음식은 '조금만 주세요'라고 말해도 된다고 알려 주세요.",
  },
  {
    id: "ch7",
    no: 7,
    title: "우유팩 퐁!",
    game: "milk",
    steps: [
      {
        type: "visit",
        building: "radio",
        hint: "방송국에서 누군가의 사연이 나온대!",
        lines: [
          { who: "ttaeng", text: "(라디오에서) 다음 사연입니다~" },
          { who: "popo", text: "(라디오 속 목소리) 우유팩이 찢어질까 봐 무서워요. 친구들은 다 여는데…" },
          { who: "ttaeng", text: "포포 목소리야! 우리가 도와주자. 나비 언니한테 가 보자!" },
        ],
      },
      {
        type: "talk",
        npc: "nabi",
        at: "school",
        hint: "학교 앞 나비 언니에게 가 봐!",
        lines: [
          { who: "nabi", text: "오늘의 우유 도착! 냐옹!" },
          { who: "note", text: "(당근 쪽지) '여는 곳'을 찾고, 날개를 먼저 활짝! 그다음 가운데를 쏙!" },
          { who: "nabi", text: "찢어져도 괜찮아. 새 우유 줄게. 혼자 열어 볼래?" },
        ],
      },
      { type: "play", game: "milk", at: "school", hint: "교실에서 우유팩을 열어 보자!" },
      {
        type: "talk",
        npc: "popo",
        at: "school",
        hint: "포포에게 보여 주러 가자!",
        lines: [
          { who: "popo", text: "'여는 곳' 글자부터 찾는 거구나!" },
          { who: "popo", text: "찢어져도 새 우유를 주는구나… 그럼 나도 해 볼래!" },
          { who: "popo", text: "퐁! 열었어! 우유 수염 생겼다, 히히." },
        ],
      },
    ],
    stamp: { icon: "🥛", label: "우유팩 퐁 도장" },
    flags: ["cherry-buds"],
    change: "학교 둘레 벚꽃나무에 분홍 꽃봉오리가 맺혔어!",
    letter: "우유 수염 생겼어! 이제 아침 우유 시간이 기다려져. - 포포",
    note: "'여는 곳' 찾기 → 날개 펴기 → 가운데 쏙!",
    parentTip: "마트에서 200mL 지붕 모양 우유팩을 몇 개 사서 집에서 연습해 보세요. 처음엔 찢어지는 게 당연해요. '찢어지면 선생님께 말하면 돼'까지 알려 주면 충분해요.",
  },
  {
    id: "ch8",
    no: 8,
    title: "손 들고 말해요, 그리고 입학식",
    game: "raisehand",
    steps: [
      { type: "visit", building: "quest", hint: "공부 놀이터에서 포포가 연습 중이래!" },
      {
        type: "talk",
        npc: "popo",
        at: "quest",
        hint: "포포에게 가 봐!",
        lines: [
          { who: "popo", text: "학교에선 말하고 싶을 때 어떻게 해? 모를 때는?" },
          { who: "tori", text: "(지나가며) 손을 들고 기다리면 돼! 이름 불러 주면 말하는 거야." },
          { who: "popo", text: "모르는 걸 물어봐도 돼?" },
          { who: "ttaeng", text: "그럼! 우리 같이 교실에 가서 해 보자. 마지막 잎이야!" },
        ],
      },
      { type: "visit", building: "school", hint: "학교 교실로 가 보자!" },
      { type: "play", game: "raisehand", at: "school", hint: "교실에서 손 들고 말해 보자!" },
      {
        type: "talk",
        npc: "ttaeng",
        at: "school",
        hint: "땡글이가 부르고 있어! 학교 앞으로!",
        lines: [
          { who: "ttaeng", text: "땡…! 잎이 여덟 장 다 돋았어! 이제 종을 울릴 수 있어!" },
          { who: "tori", text: "잠깐! 사실… 당근 쪽지, 내가 남긴 거야." },
          { who: "tori", text: "나도 1학년 때 엄청 떨렸거든. 그래서 비법을 숨겨 뒀어." },
          { who: "popo", text: "나도 할 수 있었어. 네가 먼저 보여 줘서." },
          { who: "bori", text: "다 같이 운동장에 모여요. 입학식을 시작해요!" },
        ],
      },
    ],
    stamp: { icon: "🔔", label: "1학년 도장" },
    flags: ["banner", "cherry-bloom"],
    change: "새싹 종이 울리고 마을 가득 벚꽃이 활짝 피었어!",
    letter: "같이 가자! 너랑 짝꿍이라서 너무 좋아. - 포포",
    note: "모를 때는 손 들고 '다시 알려 주세요'!",
    parentTip: "저녁 식탁에서 '말하고 싶은 사람 손!' 놀이를 해 보세요. 입학 전날엔 수첩을 같이 넘기며 '이거 다 해 봤지?' 하고 짚어 주세요.",
  },
];

export const CHAPTER_BY_ID = new Map(CHAPTERS.map((c) => [c.id, c]));

export type StoryPos = { chapter: Chapter | null; index: number; step: StoryStep | null; leaves: number };

/** 지금 이야기 위치: 끝낸 장 다음 장의 step 번째 목표 */
export function storyPos(chapterDone: string[], storyStep: number): StoryPos {
  const leaves = CHAPTERS.filter((c) => chapterDone.includes(c.id)).length;
  const chapter = CHAPTERS.find((c) => !chapterDone.includes(c.id)) ?? null;
  if (!chapter) return { chapter: null, index: 0, step: null, leaves };
  const index = Math.min(Math.max(0, storyStep), chapter.steps.length - 1);
  return { chapter, index, step: chapter.steps[index], leaves };
}

/** 목표를 문자열 열쇠로(같은 목표에서만 진행되게) */
export function stepKey(s: StoryStep): string {
  return s.type === "visit" ? `visit:${s.building}` : s.type === "talk" ? `talk:${s.npc}` : `play:${s.game}`;
}

/** 목표가 일어나는 건물 */
export function stepPlace(s: StoryStep): BuildingId {
  return s.type === "visit" ? s.building : s.at;
}

/** 마을에 보일 것(끝낸 장의 변화 모음) */
export function villageFlags(chapterDone: string[]): Set<VillageFlag> {
  return new Set(CHAPTERS.filter((c) => chapterDone.includes(c.id)).flatMap((c) => c.flags));
}

/** 생활 미니게임이 끝나면 돌아갈 곳 */
/** 미니게임에서 돌아갈 곳: 수첩에서 왔으면 수첩, 아니면 마을 */
export function storyReturnFor(from?: string | null): string {
  return from === "notebook" ? "/notebook" : from === "tree" ? "/tree" : "/";
}

/* ---------- 이웃이 서 있는 곳 ---------- */

/** 이웃마다 평소 건물 */
const NPC_HOME: Record<VillageId, BuildingId> = { bori: "school", popo: "home", tori: "quest", nuri: "bus", nabi: "school", ttaeng: "school", kkokkal: "home", hotteok: "library", bangah: "library" };
/** 같은 건물 앞에서 겹치지 않게(문 기준 x, z) */
export const NPC_OFFSET: Record<VillageId, [number, number]> = {
  bori: [-2.6, 0.2],
  popo: [2.5, 0.8],
  tori: [3.6, -0.3],
  nuri: [-3.4, 0.9],
  nabi: [-4.2, -0.6],
  ttaeng: [1.6, -1.2],
  /** 꼬깔이는 집 문이 아니라 광장 전나무 옆에 선다(npcSpot) */
  kkokkal: [0, 0],
  /** 2부 둘은 눈꽃 언덕 오두막 앞(npcSpot) */
  hotteok: [0, 0],
  bangah: [0, 0],
};

/** 지금 이야기에서 이웃이 서 있을 건물(null이면 아직 안 나옴) */
export function npcBuilding(id: VillageId, pos: StoryPos): BuildingId | null {
  const s = pos.step;
  if (s?.type === "talk" && s.npc === id) return s.at;
  if (id === "popo") {
    // 포포는 1장 끝무렵 처음 나온다. 그 뒤로는 지금 목표 장소 가까이(점점 따라다님)
    if (pos.chapter?.no === 1 && pos.index < 3) return null;
    return s ? stepPlace(s) : "school";
  }
  if (id === "nuri" && pos.leaves >= 2) return "school";
  return NPC_HOME[id];
}

/* ---------- 미니게임 속 포포 ---------- */

/** 포포를 이미 만났는지: 1장은 포포와 대화하면 끝나므로, 끝낸 장이 하나라도 있으면 만난 것 */
export function metPopo(chapterDone: string[]): boolean {
  return chapterDone.length > 0;
}

/** 놀이를 마치면 포포가 따라 배운 한마디(아이가 '가르쳐 주는 사람'이 된다) */
export const POPO_AFTER: Record<string, string> = {
  milk: "우유 여는 곳, 나도 찾았어! 날개 펴고 꾹! 삐약!",
  shoes: "왼발 오른발, 나도 맞춰 신어 볼게!",
  bag: "알림장 보고 챙기는 거, 나도 따라 했어!",
  lunch: "'조금만 주세요', 나도 말해 볼래!",
  handwash: "손가락 사이도 뽀득뽀득, 나도 해 볼게!",
  crosswalk: "멈추고, 보고, 손 들고, 걷기! 나도 기억할게.",
  locker: "큰 책은 큰 자리! 내 서랍도 정리해 볼래.",
  raisehand: "나도 다음엔 손 들고 말해 볼게. 용기 삐약!",
};

